import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { CombatState } from '@core/state.js';
import { Combatant } from '@core/models/Combatant.js';
import type { Combatant as CombatantType } from '../types/combat';
import { MobileLevelUpView } from '../components/mobile/levelup/MobileLevelUpView';
import { MobileSpellView } from '../components/mobile/MobileSpellView';
import { LevelUpDialog } from '../components/player/levelup/LevelUpDialog';
import { renderWithProviders } from '../test/test-utils';

describe('Mobile Level-Up Wizard UI', () => {
  beforeEach(() => {
    CombatState.clearState();
    vi.restoreAllMocks();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  it('renders mobile shell, toggles body class, navigates steps, and completes level-up', async () => {
    const pc = new Combatant({
      name: 'Gareth',
      race: 'human',
      classes: [{ classType: 'fighter', level: 2 }],
      str: 16,
      dex: 14,
      con: 14,
      int: 10,
      wis: 10,
      cha: 8,
      hp: 20,
      maxHp: 20,
    });
    CombatState.applyLoadedState({ activePC: pc, combatants: [pc] });

    const onClose = vi.fn();
    const { unmount } = renderWithProviders(
      <MobileLevelUpView pc={pc} onClose={onClose} />
    );

    expect(document.body.classList.contains('mobile-levelup-mode')).toBe(true);
    expect(screen.getByText(/Level Up: Gareth/i)).toBeInTheDocument();
    expect(screen.getByText(/Level 2 ➔ Level 3/i)).toBeInTheDocument();
    expect(screen.getByText(/Choose Class for Level 3/i)).toBeInTheDocument();

    // Step 1 -> Step 2 (Skills)
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
    expect(screen.getByText(/Skills \(/i)).toBeInTheDocument();

    // Step 2 -> Step 3 (Feats)
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
    expect(screen.getByText(/Feats \(/i)).toBeInTheDocument();

    // Step 3 -> Step 4 (Review)
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
    expect(screen.getByText(/Review Level 3 Advancement/i)).toBeInTheDocument();

    // Complete Level Up
    fireEvent.click(screen.getByRole('button', { name: /Complete Level Up/i }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));

    const updated = CombatState.getActivePC()!;
    expect(updated.classes[0].level).toBe(3);

    unmount();
    expect(document.body.classList.contains('mobile-levelup-mode')).toBe(false);
  });

  it('requires ability score milestone choice on Level 4 before advancing', () => {
    const pc = new Combatant({
      name: 'Lyra',
      race: 'human',
      classes: [{ classType: 'fighter', level: 3 }],
      str: 16,
      dex: 14,
      con: 14,
      int: 10,
      wis: 10,
      cha: 8,
    });

    renderWithProviders(<MobileLevelUpView pc={pc} onClose={vi.fn()} />);

    expect(screen.getByText(/Ability Score Increase \(\+1\)/i)).toBeInTheDocument();

    // Stay on Step 1 if no stat chosen
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
    expect(screen.getByText(/Choose Class for Level 4/i)).toBeInTheDocument();

    // Pick STR and advance
    fireEvent.click(screen.getByRole('button', { name: /STR/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
    expect(screen.getByText(/Skills \(/i)).toBeInTheDocument();
  });

  it('renders Lvl button in MobileSpellView header when callback is provided', () => {
    const mockCleric = {
      id: 'cleric-1',
      name: 'Aeloria',
      wis: 18,
      int: 10,
      cha: 12,
      classes: [{ classType: 'cleric', level: 5 }],
      spellSlots: { 1: { max: 4, used: 0 } },
      preparedSpells: [],
      learnedSpells: [],
      spellTemplates: {},
    } as unknown as CombatantType;

    const onOpenMobileLevelUp = vi.fn();
    renderWithProviders(
      <MobileSpellView
        pc={mockCleric}
        onExitMobile={vi.fn()}
        onOpenMobileLevelUp={onOpenMobileLevelUp}
      />
    );

    const lvlBtn = screen.getByRole('button', { name: /Lvl/i });
    fireEvent.click(lvlBtn);
    expect(onOpenMobileLevelUp).toHaveBeenCalledTimes(1);
  });

  it('renders Mobile View switch button inside LevelUpDialog header', () => {
    const pc = new Combatant({
      name: 'Gareth',
      race: 'human',
      classes: [{ classType: 'fighter', level: 2 }],
    });
    const onClose = vi.fn();
    const onSwitchToMobile = vi.fn();

    renderWithProviders(
      <LevelUpDialog
        activePC={pc}
        isOpen={true}
        onClose={onClose}
        onSwitchToMobile={onSwitchToMobile}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Mobile View/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSwitchToMobile).toHaveBeenCalledTimes(1);
  });
});
