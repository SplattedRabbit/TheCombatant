import { describe, it, expect, vi } from 'vitest';
import { SupabaseStorageAdapter } from '../services/storage/SupabaseStorageAdapter';

function createMockSupabaseClient(options: {
  loadedUpdatedAt?: string;
  updateReturnsNull?: boolean;
}) {
  const fromCalls: string[] = [];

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
          if (options.updateReturnsNull) {
            return { data: null, error: null };
          }
          return {
            data: { updated_at: '2026-12-07T08:05:00.000Z' },
            error: null,
          };
        }),
        update: vi.fn(() => chain),
        upsert: vi.fn(() => chain),
      };
      return chain;
    }),
  };

  return { mockClient, fromCalls };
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
});
