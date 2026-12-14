import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CombatState } from '@core/state.js';
import { Combatant } from '@core/models/Combatant.js';
import { applyIncomingDelta } from '../../js/network/SyncProtocol.js';
import { SupabaseStorageAdapter } from '../services/storage/SupabaseStorageAdapter';
import { StorageService } from '../services/storage/StorageService';
import { RealtimeManager, realtimeManager } from '../services/network/RealtimeManager';
import { campaignService } from '../services/campaign/CampaignService';
import { storageService } from '../services/storage/StorageService';

describe('Table-Session Sync Hardening', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('recalculates PC stats on host when receiving structural pc_diff (classes, levelIncreases)', () => {
    const hostPC = new Combatant({
      id: 'pc-sync-1',
      name: 'Ezren',
      type: 'p',
      classes: [{ classType: 'wizard', level: 3 }],
      int: 16,
      maxHP: 14,
      hp: 14,
    });

    CombatState.applyLoadedState({ combatants: [hostPC] });

    applyIncomingDelta(
      {
        type: 'pc_diff',
        id: 'pc-sync-1',
        diff: {
          classes: [{ classType: 'wizard', level: 4 }],
          levelIncreases: { str: 0, dex: 0, con: 0, int: 1, wis: 0, cha: 0 },
          maxHP: 18,
        },
      },
      'host'
    );

    const updated = CombatState.getState().combatants.find((c) => c.id === 'pc-sync-1');
    expect(updated?.level).toBe(4);
    const updatedInt = typeof updated?.int === 'object' && updated.int !== null ? updated.int.getValue?.() : updated?.int;
    const updatedBab = typeof updated?.bab === 'object' && updated.bab !== null ? updated.bab.getValue?.() : updated?.bab;
    expect(updatedInt).toBe(17);
    expect(updatedBab).toBe(2);
  });

  it('keeps host-owned initiative, hp and conditions when a structural pc_diff triggers a recalculation', () => {
    const hostPC = new Combatant({
      id: 'pc-init-1',
      name: 'Valeros',
      type: 'p',
      classes: [{ classType: 'fighter', level: 3 }],
      maxHP: 30,
      hp: 22,
      init: 12,
      conditions: [{ n: 'Shaken', dur: '' }],
    });

    CombatState.applyLoadedState({ combatants: [hostPC] });

    // applyLoadedState re-hydrates and recalculates (init becomes 0 without rawInit),
    // so set the host-owned values on the object that actually lives in the state
    const inState = CombatState.getState().combatants.find((c) => c.id === 'pc-init-1')!;
    inState.init = 12;
    inState.hp = 22;
    inState.conditions = [{ n: 'Shaken', dur: 0 }];

    applyIncomingDelta(
      {
        type: 'pc_diff',
        id: 'pc-init-1',
        diff: { classes: [{ classType: 'fighter', level: 4 }] },
      },
      'host'
    );

    const updated = CombatState.getState().combatants.find((c) => c.id === 'pc-init-1');
    expect(updated?.level).toBe(4);
    expect(updated?.init).toBe(12);
    expect(updated?.hp).toBe(22);
    expect(updated?.conditions.some((c) => typeof c === 'object' && c !== null && c.n === 'Shaken')).toBe(true);
  });

  it('protects local client activePC fields when receiving path-based state_diff from host', () => {
    const localPC = new Combatant({
      id: 'pc-client-1',
      name: 'Lini',
      type: 'p',
      classes: [{ classType: 'druid', level: 4 }],
      skills: { concentration: { ranks: 7, misc: 0, spent: 7 } },
      maxHP: 28,
      hp: 28,
    });

    CombatState.applyLoadedState({ activePC: localPC, combatants: [localPC] });

    applyIncomingDelta(
      {
        type: 'state_diff',
        diff: {
          'combatants.0.hp': 20,
          'combatants.0.skills': { concentration: { ranks: 1, misc: 0, spent: 1 } },
        },
      },
      'client'
    );

    const active = CombatState.getActivePC()!;
    expect(active.hp).toBe(20); // Host combat HP update applied
    expect(active.skills?.concentration.ranks).toBe(7); // Local PC skills preserved
  });

  describe.each(['client', 'player'] as const)('full-sync snapshot on a %s instance', (role) => {
    it('keeps the local PC sheet instead of replacing it with the stale host copy', () => {
      const localPC = new Combatant({
        id: 'pc-local-sync',
        name: 'Kyra',
        type: 'p',
        classes: [{ classType: 'cleric', level: 4 }], // freshly leveled locally
        maxHP: 36,
        hp: 36,
      });

      CombatState.applyLoadedState({ activePC: localPC, combatants: [localPC] });
      CombatState.setLocalPCId('pc-local-sync');
      // applyLoadedState re-hydrates combatants, so take the instance that lives in the state
      const localInState = CombatState.getActivePC();
      const s = CombatState.getState();
      s.session = { active: true, role, roomCode: 'TABLE' };
      s.mode = 'player';

      const staleHostCopy = {
        id: 'pc-local-sync',
        name: 'Kyra',
        type: 'p',
        classes: [{ classType: 'cleric', level: 3 }], // older level on the host
        maxHP: 28,
        hp: 11,
        init: 15,
        conditions: [{ n: 'Temp-HP', dur: '', tmpVal: 5 }],
      };
      const otherPlayer = { id: 'pc-other', name: 'Seoni', type: 'p', maxHP: 20, hp: 20 };

      CombatState.importEncounterState(
        { meta: {}, combatants: [staleHostCopy, otherPlayer], turn: 1, round: 2, concentrations: [] },
        true
      );

      const after = CombatState.getState();
      const kyra = after.combatants.find((c) => c.id === 'pc-local-sync');

      expect(kyra).toBe(localInState); // same object, not replaced
      expect(kyra?.classes?.[0].level).toBe(4); // local level-up survives
      expect(kyra?.maxHP).toBe(36);
      expect(kyra?.hp).toBe(11); // host-owned combat state adopted
      expect(kyra?.init).toBe(15);
      expect(kyra?.conditions.some((c) => typeof c === 'object' && c !== null && c.n === 'Temp-HP')).toBe(true);
      expect(after.combatants.some((c) => c.id === 'pc-other')).toBe(true);
      expect(after.round).toBe(2);
    });
  });

  describe('localOnly saves', () => {
    it('forwards SaveStateOptions through StorageService to the active adapter', () => {
      const saveState = vi.fn();
      const adapter: Parameters<StorageService['setAdapter']>[0] = {
        name: 'mock',
        saveState,
        loadState: vi.fn(),
        clearState: vi.fn(),
        flushPendingSaves: vi.fn(async () => {}),
      };
      const service = new StorageService(adapter);

      service.saveState({ combatants: [] }, { localOnly: true });
      expect(saveState).toHaveBeenCalledWith({ combatants: [] }, { localOnly: true });
    });

    it('SupabaseStorageAdapter writes to the cloud normally but skips the cloud with localOnly', async () => {
      interface UpdateChainMock {
        eq: ReturnType<typeof vi.fn>;
        select: ReturnType<typeof vi.fn>;
        maybeSingle: ReturnType<typeof vi.fn>;
        then: (resolve: (val: { error: null }) => void) => void;
      }
      const updateChain: UpdateChainMock = {
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: { updated_at: 'x' }, error: null }),
        then: (resolve) => resolve({ error: null }),
      };
      const fromMock = vi.fn(() => ({ update: vi.fn(() => updateChain) }));
      const adapter = new SupabaseStorageAdapter('user-1', {
        client: { from: fromMock } as unknown as NonNullable<ConstructorParameters<typeof SupabaseStorageAdapter>[1]>['client'],
        activeCharacterId: 'char-1',
        debounceMs: 10,
      });
      const pc = new Combatant({ id: 'char-1', name: 'Merisiel', type: 'p' });
      const state = { combatants: [pc], meta: {} };

      adapter.saveState(state, { localOnly: true });
      await adapter.flushPendingSaves();
      expect(fromMock).not.toHaveBeenCalled();

      adapter.saveState(state);
      await adapter.flushPendingSaves();
      expect(fromMock).toHaveBeenCalledWith('characters');
    });
  });

  describe('Party Auras (sharedWithAllies) & Host Rebuild', () => {
    it('applies sharedWithAllies AC buff to all ally PCs on host when caster sends pc_diff', () => {
      const caster = new Combatant({ id: 'pc-caster', name: 'Kyra', type: 'p', autoAC: true });
      const ally = new Combatant({ id: 'pc-ally', name: 'Valeros', type: 'p', autoAC: true });
      const enemy = new Combatant({ id: 'npc-goblin', name: 'Goblin', type: 'e', autoAC: true });

      CombatState.applyLoadedState({ combatants: [caster, ally, enemy] });
      const getAcNum = (cId: string) => {
        const found = CombatState.getState().combatants.find((c) => c.id === cId);
        const acVal: unknown = found?.ac;
        return typeof acVal === 'object' && acVal !== null && 'getValue' in acVal
          ? ((acVal as { getValue?: () => number }).getValue?.() ?? 0)
          : Number(acVal ?? 0);
      };
      const baseCasterAC = getAcNum('pc-caster');
      const baseAllyAC = getAcNum('pc-ally');
      const baseEnemyAC = getAcNum('npc-goblin');

      applyIncomingDelta(
        {
          type: 'pc_diff',
          id: 'pc-caster',
          diff: {
            activeBuffs: [
              {
                id: 'aura-1',
                name: 'Magic Circle',
                sharedWithAllies: true,
                effects: [{ target: 'acDeflection', value: 2, type: 'deflection', source: 'Magic Circle' }],
              },
            ],
          },
        },
        'host'
      );

      const combatants = CombatState.getState().combatants;
      const getAcFromList = (cId: string) => {
        const found = combatants.find((c) => c.id === cId);
        const acVal: unknown = found?.ac;
        return typeof acVal === 'object' && acVal !== null && 'getValue' in acVal
          ? ((acVal as { getValue?: () => number }).getValue?.() ?? 0)
          : Number(acVal ?? 0);
      };
      expect(getAcFromList('pc-caster')).toBe(baseCasterAC + 2);
      expect(getAcFromList('pc-ally')).toBe(baseAllyAC + 2);
      expect(getAcFromList('npc-goblin')).toBe(baseEnemyAC);
    });
  });

  describe('Combat Event Log', () => {
    it('logs round/turn changes, damage, temp-hp, and aura activations, and clears cleanly', () => {
      const pc = new Combatant({ id: 'pc-log-1', name: 'Seoni', type: 'p', maxHP: 24, hp: 24 });
      CombatState.applyLoadedState({ combatants: [pc], round: 1, turn: 0, combatLog: [] });

      CombatState.applyTempHP('pc-log-1', 6);
      CombatState.applyDamage('pc-log-1', 4, false);
      CombatState.nextRound();

      const log = CombatState.getState().combatLog ?? [];
      expect(log.length).toBeGreaterThanOrEqual(3);
      expect(log[0].text).toContain('Round 2 started');
      expect(log.some((e) => e.text.includes('Seoni: -4 HP (4 Temp absorbed)'))).toBe(true);
      expect(log.some((e) => e.text.includes('Seoni: +6 Temp-HP'))).toBe(true);

      CombatState.clearCombatLog();
      expect(CombatState.getState().combatLog).toEqual([]);
    });
  });

  describe('RealtimeManager Reconnect Guard', () => {
    it('ignores CLOSED events from a superseded channel after leaveCampaign', async () => {
      let subscribeCb: ((status: string) => void) | null = null;
      const fakeChannel = {
        on: vi.fn().mockReturnThis(),
        subscribe: vi.fn((cb: (status: string) => void) => {
          subscribeCb = cb;
          cb('SUBSCRIBED');
        }),
        track: vi.fn().mockResolvedValue(undefined),
        untrack: vi.fn().mockResolvedValue(undefined),
        unsubscribe: vi.fn().mockResolvedValue(undefined),
      };
      const fakeClient = { channel: vi.fn(() => fakeChannel) };
      const rm = new RealtimeManager({ client: fakeClient });

      await rm.joinCampaign('ROOM-1', 'player', { userId: 'u1', userName: 'Tester' });
      expect(rm.getStatus()).toBe('connected');

      await rm.leaveCampaign(true);
      expect(rm.getStatus()).toBe('disconnected');

      // Stale channel firing CLOSED after leaveCampaign must NOT transition to reconnecting
      (subscribeCb as ((status: string) => void) | null)?.('CLOSED');
      expect(rm.getStatus()).toBe('disconnected');
    });

    it('CampaignService.switchActiveCampaign joins realtime channel with inviteCode instead of UUID', async () => {
      const campId = '11111111-2222-3333-4444-555555555555';
      const inviteCode = 'QUEST-99';

      const loadCampaignSpy = vi.fn(async () => ({
        combatants: [
          { id: 'pc-0', type: 'p', name: 'Salogel' },
          { id: 'enemy-1', type: 'e', name: 'Kommandantin Vaelia' },
          { id: 'pc-2', type: 'p', name: 'HOPE' },
          { id: 'pc-3', type: 'p', name: 'Yu' },
        ],
        meta: { begegnung: 'Dragon Lair' },
        round: 1,
        turn: 0,
      }));
      const listCampaignsSpy = vi.fn(async () => [
        {
          id: campId,
          dmUserId: 'dm-1',
          name: 'Dragon Lair',
          description: '',
          inviteCode,
          combatantCount: 1,
          round: 1,
          turn: 0,
          encounterName: 'Dragon Lair',
          location: 'Dungeon',
          memberCount: 1,
          isActive: true,
          createdAt: '',
          updatedAt: '',
        },
      ]);

      const origAdapter = storageService.getAdapter();
      storageService.setAdapter({
        name: 'mock-campaign-adapter',
        saveState: vi.fn(),
        loadState: vi.fn(async () => null),
        clearState: vi.fn(),
        flushPendingSaves: vi.fn(async () => {}),
        loadCampaign: loadCampaignSpy,
        listCampaigns: listCampaignsSpy,
        setActiveCampaignId: vi.fn(),
      } as unknown as Parameters<StorageService['setAdapter']>[0]);

      const joinSpy = vi.spyOn(realtimeManager, 'joinCampaign').mockResolvedValue(true);
      const statusSpy = vi.spyOn(realtimeManager, 'getStatus').mockReturnValue('connected');

      try {
        const ok = await campaignService.switchActiveCampaign(campId);
        expect(ok).toBe(true);
        expect(joinSpy).toHaveBeenCalledTimes(1);
        expect(joinSpy.mock.calls[0][0]).toBe(inviteCode);
        expect(joinSpy.mock.calls[0][1]).toBe('host');
        expect(CombatState.getState().session.roomCode).toBe(inviteCode);
        expect(CombatState.getState().combatants).toHaveLength(4);
        expect(CombatState.getState().combatants[0].id).toBe('pc-0');
        expect(CombatState.getState().combatants[0].name).toBe('Salogel');
      } finally {
        joinSpy.mockRestore();
        statusSpy.mockRestore();
        storageService.setAdapter(origAdapter);
      }
    });
  });
});
