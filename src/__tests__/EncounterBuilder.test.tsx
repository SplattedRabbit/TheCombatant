import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { CombatState } from '@core/state.js';
import { Combatant } from '@core/models/Combatant.js';
import {
  parseCR,
  calculatePartyMetrics,
  calculateEncounterLevel,
  getEncounterDifficulty,
  getMonsterXPForAPL,
  calculateEncounterSummary,
} from '@core/rules/EncounterRules.js';
import { EncounterBuilderTab } from '../components/dm/EncounterBuilderTab';
import { renderWithProviders } from '../test/test-utils';

describe('Encounter Builder & D&D 3.5e DMG Rules', () => {
  beforeEach(() => {
    CombatState.applyLoadedState({ combatants: [], meta: {} });
  });

  it('parses fractional and integer CRs accurately', () => {
    expect(parseCR('1/3')).toBeCloseTo(1 / 3);
    expect(parseCR('1/2')).toBe(0.5);
    expect(parseCR('5')).toBe(5);
  });

  it('derives party size and APL from active PC combatants', () => {
    const pcs = [
      new Combatant({ id: 'p1', name: 'A', type: 'p', classes: [{ classType: 'fighter', level: 4 }] }),
      new Combatant({ id: 'p2', name: 'B', type: 'p', classes: [{ classType: 'wizard', level: 4 }] }),
      new Combatant({ id: 'p3', name: 'C', type: 'p', classes: [{ classType: 'cleric', level: 6 }] }),
      new Combatant({ id: 'e1', name: 'Goblin', type: 'e' }),
    ];
    expect(calculatePartyMetrics(pcs)).toEqual({ partySize: 3, apl: 5 });
  });

  it('calculates Encounter Level (EL) per DMG Table 3-1 for equal and fractional CR groups', () => {
    expect(calculateEncounterLevel([{ cr: 3, count: 1 }])).toBe(3);
    expect(calculateEncounterLevel([{ cr: 1, count: 2 }])).toBe(3);
    expect(calculateEncounterLevel([{ cr: 1, count: 4 }])).toBe(5);
    expect(calculateEncounterLevel([{ cr: '1/2', count: 2 }])).toBe(1);
    expect(calculateEncounterLevel([{ cr: '1/4', count: 4 }])).toBe(1);
  });

  it('calculates DMG XP awards and difficulty tiers accurately', () => {
    expect(getMonsterXPForAPL(1, 1)).toBe(300);
    expect(getMonsterXPForAPL('1/3', 1)).toBe(100);
    expect(getMonsterXPForAPL(5, 5)).toBe(1500);

    expect(getEncounterDifficulty(3, 5).label).toBe('Easy');
    expect(getEncounterDifficulty(5, 5).label).toBe('Challenging');
    expect(getEncounterDifficulty(7, 5).label).toBe('Very Difficult');
    expect(getEncounterDifficulty(8, 5).label).toBe('Overpowering');

    const summary = calculateEncounterSummary([{ cr: 3, count: 2 }], 4, 5);
    expect(summary.elLabel).toBe('5');
    expect(summary.difficulty.label).toBe('Challenging');
    expect(summary.totalXP).toBe(1500);
    expect(summary.xpPerPlayer).toBe(375);
  });

  it('allows adding presets in EncounterBuilderTab and spawning numbered enemies into CombatState', () => {
    const pc = new Combatant({ id: 'p1', name: 'Valeros', type: 'p', classes: [{ classType: 'fighter', level: 1 }] });
    CombatState.applyLoadedState({ combatants: [pc], meta: {} });
    const onSwitch = vi.fn();

    renderWithProviders(
      <EncounterBuilderTab combatants={[pc]} onSwitchToCombat={onSwitch} />
    );

    const addButtons = screen.getAllByRole('button', { name: '+ Add' });
    // Add Goblin (2nd preset) twice
    fireEvent.click(addButtons[1]);
    fireEvent.click(addButtons[1]);

    const spawnBtn = screen.getByRole('button', { name: /Add 2 Enemies to Combat/i });
    fireEvent.click(spawnBtn);

    const enemies = CombatState.getState().combatants.filter((c: any) => c.type === 'e');
    expect(enemies).toHaveLength(2);
    expect(enemies[0].name).toBe('Goblin #1');
    expect(enemies[1].name).toBe('Goblin #2');
    expect(onSwitch).toHaveBeenCalled();
  });
});
