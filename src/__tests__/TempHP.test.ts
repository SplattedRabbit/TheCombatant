import { describe, it, expect, beforeEach } from 'vitest';
import { CombatState } from '@core/state.js';
import { Combatant } from '@core/models/Combatant.js';
import type { Combatant as CombatantType, CombatantCondition } from '../types/combat';

const findTempHP = (pc: CombatantType | null) =>
  pc?.conditions.find(
    (c): c is Exclude<CombatantCondition, string> =>
      typeof c === 'object' && c !== null && c.n === 'Temp-HP'
  );

describe('Temp-HP & Damage Mechanics (D&D 3.5e RAW)', () => {
  beforeEach(() => {
    const pc = new Combatant({
      id: 'pc-temp-1',
      name: 'Valeros',
      type: 'p',
      maxHP: 30,
      hp: 25,
      conditions: [],
    });
    CombatState.applyLoadedState({ activePC: pc, combatants: [pc] });
  });

  it('does not inflate maxHP or hp when applying Temp-HP', () => {
    CombatState.applyTempHP('pc-temp-1', 10);
    const pc = CombatState.getActivePC()!;

    expect(pc.maxHP).toBe(30);
    expect(pc.hp).toBe(25);
    const tempCond = findTempHP(pc);
    expect(tempCond).toBeDefined();
    expect(tempCond?.tmpVal).toBe(10);
  });

  it('keeps the higher Temp-HP value when applied multiple times (non-stacking RAW)', () => {
    CombatState.applyTempHP('pc-temp-1', 10);
    CombatState.applyTempHP('pc-temp-1', 6);
    let pc = CombatState.getActivePC()!;
    expect(findTempHP(pc)?.tmpVal).toBe(10);

    CombatState.applyTempHP('pc-temp-1', 14);
    pc = CombatState.getActivePC()!;
    expect(findTempHP(pc)?.tmpVal).toBe(14);
    expect(pc.maxHP).toBe(30);
    expect(pc.hp).toBe(25);
  });

  it('absorbs partial damage in Temp-HP without reducing real hp or inflating maxHP', () => {
    CombatState.applyTempHP('pc-temp-1', 10);
    CombatState.applyDamage('pc-temp-1', 4, false);
    const pc = CombatState.getActivePC()!;

    expect(pc.maxHP).toBe(30);
    expect(pc.hp).toBe(25);
    expect(findTempHP(pc)?.tmpVal).toBe(6);
  });

  it('spills overflow damage into real hp and removes Temp-HP condition', () => {
    CombatState.applyTempHP('pc-temp-1', 10);
    CombatState.applyDamage('pc-temp-1', 15, false);
    const pc = CombatState.getActivePC()!;

    expect(pc.maxHP).toBe(30);
    expect(pc.hp).toBe(20);
    expect(findTempHP(pc)).toBeUndefined();
  });

  it('caps healing at real maxHP without restoring lost Temp-HP', () => {
    CombatState.applyTempHP('pc-temp-1', 10);
    CombatState.applyDamage('pc-temp-1', 4, false); // 6 Temp-HP left, 25/30 real HP
    CombatState.applyDamage('pc-temp-1', 20, true); // Heal 20 -> capped at 30
    const pc = CombatState.getActivePC()!;

    expect(pc.maxHP).toBe(30);
    expect(pc.hp).toBe(30);
    expect(findTempHP(pc)?.tmpVal).toBe(6);
  });

  it('removes Temp-HP cleanly via toggleCondition without altering hp or maxHP', () => {
    CombatState.applyTempHP('pc-temp-1', 10);
    CombatState.applyDamage('pc-temp-1', 4, false);
    CombatState.toggleCondition('pc-temp-1', 'Temp-HP');
    const pc = CombatState.getActivePC()!;

    expect(pc.maxHP).toBe(30);
    expect(pc.hp).toBe(25);
    expect(findTempHP(pc)).toBeUndefined();
  });
});
