import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CombatState } from '@core/state.js';
import { Combatant } from '@core/models/Combatant.js';
import { CombatSpells } from '@core/spells.js';
import { RulebookProvider, useRulebooks } from '../context/RulebookContext';
import { RulebookSelectionModal } from '../components/dialogs/RulebookSelectionModal';
import { MobileLevelUpClassStep } from '../components/mobile/levelup/MobileLevelUpClassStep';
import { PCSpellCompendium } from '../components/player/spells/PCSpellCompendium';
import { ACFsTabContent } from '../components/player/wizard/ACFsTabContent';
import { PlayerSheet } from '../components/player/PlayerSheet';
import { createLevelUpDraft } from '../services/levelup/levelUpAdapter';
import { renderWithProviders } from '../test/test-utils';
import type { Combatant as CombatantType } from '../types/combat';

const ContextProbe = () => {
  const { allowedSources, needsSelection, isSourceAllowed, saveAllowedSources } = useRulebooks();
  return (
    <div>
      <span data-testid="needs">{String(needsSelection)}</span>
      <span data-testid="sources">{allowedSources.join(',')}</span>
      <span data-testid="phb2">{String(isSourceAllowed('PHB2 p.33'))}</span>
      <span data-testid="dmg">{String(isSourceAllowed('DMG'))}</span>
      <button type="button" onClick={() => saveAllowedSources(['phb', 'dmg'])}>
        Save Core
      </button>
    </div>
  );
};

describe('Dynamic Rulebook Selection (§3.4)', () => {
  beforeEach(() => {
    CombatState.clearState();
    vi.restoreAllMocks();
  });

  it('RulebookSelectionModal keeps PHB required and supports Core Only preset', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <RulebookSelectionModal
        isOpen={true}
        characterName="Valerius"
        initialSources={['phb', 'dmg', 'phb2', 'ca', 'cs', 'moe']}
        onSave={onSave}
        onClose={onClose}
      />
    );

    const checkboxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(checkboxes.length).toBe(6);
    expect(checkboxes[0].disabled).toBe(true); // PHB required
    expect(checkboxes[0].checked).toBe(true);

    expect(screen.getByRole('button', { name: /All Books \(6\)/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Core Only/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save Rulebooks/i }));

    expect(onSave).toHaveBeenCalledWith(['phb', 'dmg']);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('RulebookProvider flags unset characters with needsSelection=true and filters configured ones', () => {
    const unsetPC = new Combatant({ name: 'Legacy' }) as unknown as CombatantType;
    const { rerender } = render(
      <RulebookProvider pc={unsetPC}>
        <ContextProbe />
      </RulebookProvider>
    );
    expect(screen.getByTestId('needs').textContent).toBe('true');
    expect(screen.getByTestId('sources').textContent).toBe('phb,dmg,phb2,ca,cs,moe');

    const corePC = new Combatant({
      name: 'Core Hero',
      settings: { allowedSources: ['phb', 'dmg'] },
    }) as unknown as CombatantType;

    rerender(
      <RulebookProvider pc={corePC}>
        <ContextProbe />
      </RulebookProvider>
    );
    expect(screen.getByTestId('needs').textContent).toBe('false');
    expect(screen.getByTestId('phb2').textContent).toBe('false');
    expect(screen.getByTestId('dmg').textContent).toBe('true');
  });

  it('soft-locks classes in MobileLevelUpClassStep: hides unstarted PHB2 classes but keeps started ones', () => {
    const pc = new Combatant({
      name: 'Galahad',
      race: 'human',
      classes: [{ classType: 'duskblade', level: 2 }],
      settings: { allowedSources: ['phb', 'dmg'] },
    }) as unknown as CombatantType;

    const draft = createLevelUpDraft(pc);
    render(
      <RulebookProvider pc={pc}>
        <MobileLevelUpClassStep
          activePC={pc}
          initialDraft={draft}
          currentConfig={draft.levelConfigs[draft.newLevelIndex]}
          currentLevelIndex={draft.newLevelIndex}
          targetLevel={3}
          updateLevelConfig={vi.fn()}
          getClassHitDie={() => 8}
          currentDraft={null}
          completedDraft={null}
        />
      </RulebookProvider>
    );

    const select = screen.getByLabelText('Select class for new level') as HTMLSelectElement;
    const optionValues = Array.from(select.options).map((o) => o.value);
    expect(optionValues).toContain('fighter');
    expect(optionValues).toContain('duskblade'); // started class kept (soft-lock)
    expect(optionValues).not.toContain('beguiler'); // unstarted PHB2 hidden
    expect(optionValues).not.toContain('ninja'); // unstarted CA hidden
  });

  it('filters disallowed book spells in PCSpellCompendium while keeping PHB and homebrew spells', () => {
    CombatSpells.REGISTRY = {
      fireball: {
        id: 'fireball',
        name: 'Fireball',
        level: 3,
        school: 'Evocation',
        source: 'phb',
        classLevels: [{ class: 'wizard', level: 3 }],
      },
      celerity: {
        id: 'celerity',
        name: 'Celerity',
        level: 4,
        school: 'Transmutation',
        source: 'phb2',
        classLevels: [{ class: 'wizard', level: 4 }],
      },
      wraithstrike: {
        id: 'wraithstrike',
        name: 'Wraithstrike',
        level: 2,
        school: 'Transmutation',
        source: 'ca',
        classLevels: [{ class: 'wizard', level: 2 }],
      },
    };

    const pc = new Combatant({
      name: 'Core Wizard',
      classes: [{ classType: 'wizard', level: 8 }],
      int: 18,
      settings: { allowedSources: ['phb', 'dmg'] },
      customSpells: [
        {
          id: 'custom_spark',
          name: 'Custom Spark',
          level: 1,
          school: 'Evocation',
          source: 'homebrew',
          classLevels: [{ class: 'wizard', level: 1 }],
        },
      ],
    }) as unknown as CombatantType;

    render(
      <RulebookProvider pc={pc}>
        <PCSpellCompendium pc={pc} />
      </RulebookProvider>
    );

    expect(screen.getByText(/Fireball/i)).toBeInTheDocument();
    expect(screen.getByText(/Custom Spark/i)).toBeInTheDocument();
    expect(screen.queryByText(/Celerity/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Wraithstrike/i)).not.toBeInTheDocument();
  });

  it('filters PHB2/CS ACFs in ACFsTabContent when those books are disabled', () => {
    const corePC = new Combatant({
      name: 'Core Barbarian',
      classes: [{ classType: 'barbarian', level: 1 }],
      settings: { allowedSources: ['phb', 'dmg'] },
    }) as unknown as CombatantType;

    const draft = createLevelUpDraft(corePC);
    const { rerender } = render(
      <RulebookProvider pc={corePC}>
        <ACFsTabContent
          currentConfig={{ classType: 'barbarian', hpRoll: 12, acfs: [] }}
          levelConfigs={draft.levelConfigs}
          currentLevelIndex={0}
          currentDraft={{ classesList: [{ classType: 'barbarian', level: 1 }] } as never}
          updateLevelConfig={vi.fn()}
        />
      </RulebookProvider>
    );

    expect(screen.queryByText(/Berserker Strength/i)).not.toBeInTheDocument();

    const phb2PC = new Combatant({
      name: 'PHB2 Barbarian',
      classes: [{ classType: 'barbarian', level: 1 }],
      settings: { allowedSources: ['phb', 'dmg', 'phb2'] },
    }) as unknown as CombatantType;

    rerender(
      <RulebookProvider pc={phb2PC}>
        <ACFsTabContent
          currentConfig={{ classType: 'barbarian', hpRoll: 12, acfs: [] }}
          levelConfigs={draft.levelConfigs}
          currentLevelIndex={0}
          currentDraft={{ classesList: [{ classType: 'barbarian', level: 1 }] } as never}
          updateLevelConfig={vi.fn()}
        />
      </RulebookProvider>
    );

    expect(screen.getByText(/Berserker Strength/i)).toBeInTheDocument();
  });

  it('persists allowedSources through CombatState save and JSON reload roundtrip', () => {
    const pc = new Combatant({ name: 'Roundtrip Hero', race: 'human', classes: [{ classType: 'fighter', level: 1 }] });
    CombatState.applyLoadedState({ activePC: pc, combatants: [pc] });

    render(
      <RulebookProvider pc={pc as unknown as CombatantType}>
        <ContextProbe />
      </RulebookProvider>
    );
    expect(screen.getByTestId('needs').textContent).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Save Core' }));

    const saved = CombatState.getActivePC()!;
    const json = JSON.parse(JSON.stringify(saved));
    const reloaded = new Combatant(json) as unknown as CombatantType;

    expect(reloaded.settings?.allowedSources).toEqual(['phb', 'dmg']);

    render(
      <RulebookProvider pc={reloaded}>
        <div data-testid="reloaded-check">
          <ContextProbe />
        </div>
      </RulebookProvider>
    );
    const needsNodes = screen.getAllByTestId('needs');
    expect(needsNodes[needsNodes.length - 1].textContent).toBe('false');
  });

  it('opens RulebookSelectionModal from PlayerSheet System dropdown', () => {
    const pc = new Combatant({
      name: 'Valerius',
      race: 'human',
      classes: [{ classType: 'fighter', level: 1 }],
      settings: { allowedSources: ['phb', 'dmg'] },
    }) as unknown as CombatantType;

    CombatState.applyLoadedState({ activePC: pc, combatants: [pc] });

    renderWithProviders(
      <RulebookProvider pc={pc}>
        <PlayerSheet pc={pc} />
      </RulebookProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /System/i }));
    fireEvent.click(screen.getByRole('button', { name: /Rulebooks/i }));

    expect(screen.getByText(/Allowed Rulebooks/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save Rulebooks/i })).toBeInTheDocument();
  });
});
