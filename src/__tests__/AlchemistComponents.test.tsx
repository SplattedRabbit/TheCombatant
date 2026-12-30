import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CombatState } from '@core/state.js';
import { Combatant } from '@core/models/Combatant.js';
import { CombatSpells } from '@core/spells.js';
import { checkSpellComponentAvailability } from '@core/rules.js';
import { PCSpellLibraryPanel } from '../components/player/spells/PCSpellLibraryPanel';
import { RulebookProvider } from '../context/RulebookContext';
import type { Combatant as CombatantType } from '../types/combat';

describe('Alchemist Savant Reagent Inventory Table', () => {
  beforeEach(() => {
    CombatState.clearState();
    CombatSpells.REGISTRY = {
      continual_flame: {
        id: 'continual_flame',
        name: 'Continual Flame',
        level: 2,
        school: 'Evocation',
        components: 'V, S, M',
        description: 'Material Component: You sprinkle ruby dust (worth 50 gp).',
        classLevels: [{ class: 'wizard', level: 2 }],
      },
      bless_water: {
        id: 'bless_water',
        name: 'Bless Water',
        level: 1,
        school: 'Transmutation',
        components: 'V, S, M',
        description: 'Material Component: 5 pounds of powdered silver (worth 25 gp).',
        classLevels: [{ class: 'cleric', level: 1 }],
      },
    };
  });

  it('hides the Reagents tab completely for non-Alchemist-Savant casters', () => {
    const wizard = new Combatant({
      name: 'Plain Wizard',
      classes: [{ classType: 'wizard', level: 6 }],
      int: 16,
      learnedSpells: ['continual_flame'],
    }) as unknown as CombatantType;

    render(
      <RulebookProvider pc={wizard}>
        <PCSpellLibraryPanel pc={wizard} />
      </RulebookProvider>
    );

    expect(screen.queryByRole('button', { name: /Reagents/i })).not.toBeInTheDocument();
  });

  it('shows the full reagent catalog table, filters by My Spells, and updates spell availability live', () => {
    const savant = new Combatant({
      name: 'Janmari',
      classes: [
        { classType: 'wizard', level: 5 },
        { classType: 'alchemist_savant', level: 3 },
      ],
      int: 16,
      learnedSpells: ['continual_flame'],
    }) as unknown as CombatantType;

    CombatState.applyLoadedState({ activePC: savant, combatants: [savant] });

    const { rerender } = render(
      <RulebookProvider pc={savant}>
        <PCSpellLibraryPanel pc={savant} />
      </RulebookProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Reagents/i }));

    // Full catalog is visible (deduplicated reagent rows, not spell rows)
    expect(screen.getByText(/Ruby Dust \(Fine\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Powdered Silver \/ Silver Dust/i)).toBeInTheDocument();
    expect(checkSpellComponentAvailability(savant, 'continual_flame').ready).toBe(false);

    // Filter to My Spells -> only Ruby Dust remains
    fireEvent.click(screen.getByRole('button', { name: /My Spells/i }));
    expect(screen.getByText(/Ruby Dust \(Fine\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/Powdered Silver \/ Silver Dust/i)).not.toBeInTheDocument();

    // Increment Ruby Dust -> Continual Flame becomes ready!
    fireEvent.click(screen.getByRole('button', { name: '+' }));
    const updated = CombatState.getActivePC() as unknown as CombatantType;
    expect(updated.alchemistComponents?.reagentStock?.ruby_dust_50).toBe(1);
    expect(checkSpellComponentAvailability(updated, 'continual_flame').ready).toBe(true);

    rerender(
      <RulebookProvider pc={updated}>
        <PCSpellLibraryPanel pc={updated} />
      </RulebookProvider>
    );
    expect(screen.getByText(/In Stock \(1\)/i)).toBeInTheDocument();
  });

  it('opens BrewItemModal and adds a crafted Spellvial directly into pc.items', () => {
    const savant = new Combatant({
      name: 'Janmari',
      classes: [
        { classType: 'wizard', level: 5 },
        { classType: 'alchemist_savant', level: 4 },
      ],
      int: 16,
      learnedSpells: ['continual_flame'],
      items: [],
    }) as unknown as CombatantType;

    CombatState.applyLoadedState({ activePC: savant, combatants: [savant] });

    render(
      <RulebookProvider pc={savant}>
        <PCSpellLibraryPanel pc={savant} />
      </RulebookProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Reagents/i }));
    fireEvent.click(screen.getByRole('button', { name: /Brew Item/i }));
    expect(screen.getByText(/Brew & Craft Item/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Add to Inventory/i }));
    const updated = CombatState.getActivePC() as unknown as CombatantType;
    expect(updated.items?.length).toBe(1);
    expect(updated.items?.[0].name).toMatch(/Spellvial of Continual Flame/i);
    expect(updated.items?.[0].charges?.max).toBe(1);
  });
});
