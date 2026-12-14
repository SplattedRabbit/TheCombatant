import { describe, it, expect, vi } from 'vitest';
import { SupabaseStorageAdapter } from '../services/storage/SupabaseStorageAdapter';

function createMockSupabaseClient(options: {
  loadedUpdatedAt?: string;
  updateReturnsNull?: boolean;
}) {
  const fromCalls: string[] = [];
  const updatePayloads: any[] = [];
  let updateReturnsNull = Boolean(options.updateReturnsNull);

  const mockClient: any = {
    from: vi.fn((table: string) => {
      fromCalls.push(table);
      const chain: any = {
        _filters: [] as Array<[string, any]>,
        select: vi.fn(() => chain),
        eq: vi.fn((col: string, val: any) => {
          chain._filters.push([col, val]);
          return chain;
        }),
        order: vi.fn(() => chain),
        limit: vi.fn(() => chain),
        single: vi.fn(async () => ({
          data: {
            character_data: { combatants: [{ id: 'pc-1', type: 'p', name: 'Hero' }] },
            active_encounter_state: { combatants: [], meta: { begegnung: 'Camp' } },
            updated_at: options.loadedUpdatedAt || '2026-12-07T08:00:00.000Z',
          },
          error: null,
        })),
        maybeSingle: vi.fn(async () => {
          if (updateReturnsNull) {
            return { data: null, error: null };
          }
          return {
            data: { updated_at: '2026-12-07T08:05:00.000Z' },
            error: null,
          };
        }),
        update: vi.fn((payload: any) => {
          updatePayloads.push(payload);
          return chain;
        }),
        upsert: vi.fn(() => chain),
      };
      return chain;
    }),
  };

  return {
    mockClient,
    fromCalls,
    updatePayloads,
    setUpdateReturnsNull: (val: boolean) => {
      updateReturnsNull = val;
    },
  };
}

describe('SupabaseStorageAdapter Security & Optimistic Locking', () => {
  it('skips DM cloud save when activeCampaignId is not set (no blind auto-bind)', async () => {
    const { mockClient, fromCalls } = createMockSupabaseClient({});
    const adapter = new SupabaseStorageAdapter('dm-user-1', {
      client: mockClient,
      activeCampaignId: null,
    });

    adapter.saveState({
      session: { role: 'host', active: true, roomCode: 'R1' },
      mode: 'dm',
      meta: { begegnung: 'Default Encounter' },
      combatants: [],
    });

    await adapter.flushPendingSaves();
    expect(fromCalls).toEqual([]);
  });

  it('emits conflict status when optimistic locking detects a newer cloud updated_at', async () => {
    const { mockClient } = createMockSupabaseClient({
      loadedUpdatedAt: '2026-12-07T08:00:00.000Z',
      updateReturnsNull: true,
    });
    const adapter = new SupabaseStorageAdapter('player-1', {
      client: mockClient,
      activeCharacterId: 'char-1',
    });

    const statuses: string[] = [];
    adapter.onSyncStatusChange((ev) => statuses.push(ev.status));

    await adapter.loadCharacter('char-1');

    adapter.saveState({
      session: { role: 'player', active: false, roomCode: '' },
      mode: 'player',
      combatants: [{ id: 'char-1', type: 'p', name: 'Valeros', level: 5 }],
    });

    await adapter.flushPendingSaves();
    expect(statuses).toContain('conflict');
  });

  it('skips cloud write when saveState is called with localOnly: true', async () => {
    const { mockClient, fromCalls } = createMockSupabaseClient({});
    const adapter = new SupabaseStorageAdapter('player-1', {
      client: mockClient,
      activeCharacterId: 'char-1',
    });

    adapter.saveState(
      {
        session: { role: 'player', active: true, roomCode: 'R1' },
        mode: 'player',
        combatants: [{ id: 'char-1', type: 'p', name: 'Valeros', level: 5 }],
      },
      { localOnly: true }
    );

    await adapter.flushPendingSaves();
    expect(fromCalls).toEqual([]);
  });

  it('recovers from optimistic locking conflict via forceFlushPendingSaves', async () => {
    const { mockClient, setUpdateReturnsNull } = createMockSupabaseClient({
      loadedUpdatedAt: '2026-12-07T08:00:00.000Z',
      updateReturnsNull: true,
    });
    const adapter = new SupabaseStorageAdapter('player-1', {
      client: mockClient,
      activeCharacterId: 'char-1',
    });

    const statuses: string[] = [];
    adapter.onSyncStatusChange((ev) => statuses.push(ev.status));

    await adapter.loadCharacter('char-1');

    adapter.saveState({
      session: { role: 'player', active: false, roomCode: '' },
      mode: 'player',
      combatants: [{ id: 'char-1', type: 'p', name: 'Valeros', level: 6 }],
    });

    await adapter.flushPendingSaves();
    expect(statuses).toContain('conflict');

    setUpdateReturnsNull(false);
    await adapter.forceFlushPendingSaves();
    expect(statuses[statuses.length - 1]).toBe('saved');
  });

  it('batches rapid saveState calls into a single debounced cloud save with latest state', async () => {
    vi.useFakeTimers();
    try {
      const { mockClient, updatePayloads } = createMockSupabaseClient({});
      const adapter = new SupabaseStorageAdapter('player-1', {
        client: mockClient,
        activeCharacterId: 'char-1',
        debounceMs: 200,
      });

      adapter.saveState({
        session: { role: 'player', active: false, roomCode: '' },
        mode: 'player',
        combatants: [{ id: 'char-1', type: 'p', name: 'Valeros', level: 5 }],
      });
      adapter.saveState({
        session: { role: 'player', active: false, roomCode: '' },
        mode: 'player',
        combatants: [{ id: 'char-1', type: 'p', name: 'Valeros', level: 6 }],
      });

      expect(updatePayloads).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(250);
      expect(updatePayloads).toHaveLength(1);
      expect(updatePayloads[0].level).toBe(6);
    } finally {
      vi.useRealTimers();
    }
  });

  it('isolates local PC when saving in multiplayer player mode', async () => {
    const { mockClient, updatePayloads } = createMockSupabaseClient({});
    const adapter = new SupabaseStorageAdapter('player-1', {
      client: mockClient,
      activeCharacterId: 'char-1',
    });

    adapter.saveState({
      session: { role: 'player', active: true, roomCode: 'ROOM1' },
      mode: 'player',
      combatants: [
        { id: 'other-pc', type: 'p', name: 'Merisiel', level: 5 },
        { id: 'char-1', type: 'p', name: 'Valeros', level: 5 },
      ],
    });

    await adapter.flushPendingSaves();
    expect(updatePayloads).toHaveLength(1);
    expect(updatePayloads[0].name).toBe('Valeros');
    expect(updatePayloads[0].character_data.combatants).toHaveLength(1);
    expect(updatePayloads[0].character_data.combatants[0].id).toBe('char-1');
  });

  it('loadState loads active campaign from campaigns table (not characters) when DM cache and activeCampaignId exist', async () => {
    const { mockClient, fromCalls } = createMockSupabaseClient({});
    const adapter = new SupabaseStorageAdapter('dm-user-1', {
      client: mockClient,
      activeCampaignId: 'camp-1',
    });

    adapter.saveState(
      {
        session: { role: 'host', active: true, roomCode: 'QUEST-1' },
        mode: 'dm',
        meta: { begegnung: 'Camp' },
        combatants: [{ id: 'pc-1', type: 'p', name: 'Hero' }],
      },
      { localOnly: true }
    );

    const loaded = await adapter.loadState();
    expect(fromCalls).toEqual(['campaigns']);
    expect(loaded?.meta?.begegnung).toBe('Camp');
  });

  it('detects and recovers from optimistic locking conflict on DM campaign via forceFlushPendingSaves', async () => {
    const { mockClient, setUpdateReturnsNull } = createMockSupabaseClient({
      loadedUpdatedAt: '2026-12-07T08:00:00.000Z',
      updateReturnsNull: true,
    });
    const adapter = new SupabaseStorageAdapter('dm-user-1', {
      client: mockClient,
      activeCampaignId: 'camp-1',
    });

    const statuses: string[] = [];
    adapter.onSyncStatusChange((ev) => statuses.push(ev.status));

    await adapter.loadCampaign('camp-1');

    adapter.saveState({
      session: { role: 'host', active: true, roomCode: 'QUEST-1' },
      mode: 'dm',
      meta: { begegnung: 'Dragon Lair' },
      combatants: [{ id: 'pc-1', type: 'p', name: 'Hero' }],
    });

    await adapter.flushPendingSaves();
    expect(statuses).toContain('conflict');

    setUpdateReturnsNull(false);
    await adapter.forceFlushPendingSaves();
    expect(statuses[statuses.length - 1]).toBe('saved');
  });

  it('listCampaigns selects only metadata columns (no active_encounter_state) with limit(50)', async () => {
    let capturedSelect = '';
    let capturedLimit = 0;

    const mockClient: any = {
      from: () => ({
        select: (cols: string) => {
          capturedSelect = cols;
          const chain: any = {
            eq: () => chain,
            order: () => chain,
            limit: async (n: number) => {
              capturedLimit = n;
              return {
                data: [
                  {
                    id: 'camp-1',
                    dm_user_id: 'dm-user-1',
                    name: 'Curse of Strahd',
                    description: 'Barovia',
                    invite_code: 'CURSE-7K9P2M',
                    is_active: true,
                    created_at: '2026-12-01T10:00:00Z',
                    updated_at: '2026-12-10T10:00:00Z',
                  },
                ],
                error: null,
              };
            },
          };
          return chain;
        },
      }),
    };

    const adapter = new SupabaseStorageAdapter('dm-user-1', {
      client: mockClient,
      activeCampaignId: 'camp-1',
    });

    const list = await adapter.listCampaigns();
    expect(capturedSelect).not.toContain('active_encounter_state');
    expect(capturedLimit).toBe(50);
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('Curse of Strahd');
    expect(list[0].isCurrentActive).toBe(true);
  });

  it('listCharacters selects only metadata columns (no character_data) with limit(100)', async () => {
    let capturedSelect = '';
    let capturedLimit = 0;

    const mockClient: any = {
      from: () => ({
        select: (cols: string) => {
          capturedSelect = cols;
          const chain: any = {
            eq: () => chain,
            order: () => chain,
            limit: async (n: number) => {
              capturedLimit = n;
              return {
                data: [
                  {
                    id: 'char-1',
                    user_id: 'player-1',
                    name: 'Kaelen',
                    class_summary: 'Fighter 6 / Rogue 4',
                    level: 10,
                    is_active: true,
                    created_at: '2026-12-01T10:00:00Z',
                    updated_at: '2026-12-10T10:00:00Z',
                  },
                ],
                error: null,
              };
            },
          };
          return chain;
        },
      }),
    };

    const adapter = new SupabaseStorageAdapter('player-1', {
      client: mockClient,
      activeCharacterId: 'char-1',
    });

    const list = await adapter.listCharacters();
    expect(capturedSelect).not.toContain('character_data');
    expect(capturedLimit).toBe(100);
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('Kaelen');
    expect(list[0].level).toBe(10);
    expect(list[0].isCurrentActive).toBe(true);
  });
});
