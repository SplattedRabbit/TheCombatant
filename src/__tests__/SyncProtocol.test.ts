import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CombatState } from '@core/state.js';
import { Combatant } from '@core/models/Combatant.js';
import { applyIncomingDelta } from '../../js/network/SyncProtocol.js';
import { SupabaseStorageAdapter } from '../services/storage/SupabaseStorageAdapter';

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

    const updated = CombatState.getState().combatants.find((c: any) => c.id === 'pc-sync-1');
    expect(updated.level).toBe(4);
    expect(updated.int.getValue()).toBe(17);
    expect(updated.bab.getValue()).toBe(2);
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

    const active = CombatState.getActivePC();
    expect(active.hp).toBe(20); // Host combat HP update applied
    expect(active.skills.concentration.ranks).toBe(7); // Local PC skills preserved
  });

  it('skips cloud save scheduling when SupabaseStorageAdapter.saveState is called with localOnly: true', async () => {
    const fromMock = vi.fn();
    const adapter = new SupabaseStorageAdapter('user-1', {
      client: { from: fromMock } as any,
      activeCharacterId: 'char-1',
      debounceMs: 10,
    });

    const pc = new Combatant({ id: 'char-1', name: 'Merisiel', type: 'p' });
    adapter.saveState({ combatants: [pc], meta: {} }, { localOnly: true });

    await adapter.flushPendingSaves();
    expect(fromMock).not.toHaveBeenCalled();
  });
});
