import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MobileSpellView } from '../components/mobile/MobileSpellView';
import { PCSpellsHeaderBar } from '../components/player/spells/PCSpellsHeaderBar';
import { CombatSpells } from '@core/spells.js';
import type { Combatant } from '../types/combat';

describe('Mobile Spell Companion UI', () => {
  const mockCleric = {
    id: 'cleric-1',
    name: 'Aeloria',
    wis: 18,
    int: 10,
    cha: 12,
    classes: [{ classType: 'cleric', level: 5 }],
    spellSlots: {
      0: { max: 5, used: 0 },
      1: { max: 4, used: 1 },
      2: { max: 3, used: 0 },
    },
    preparedSpells: [
      {
        id: 'prep-bless',
        spellKey: 'bless',
        preparedLevel: 1,
        metamagic: [],
        isSpecialist: false,
        isDomain: false,
        isUsed: false,
      },
      {
        id: 'prep-clw-dom',
        spellKey: 'cure_light_wounds',
        preparedLevel: 1,
        metamagic: [],
        isSpecialist: false,
        isDomain: true,
        isUsed: false,
      },
      {
        id: 'prep-spent-cmd',
        spellKey: 'command',
        preparedLevel: 1,
        metamagic: [],
        isSpecialist: false,
        isDomain: false,
        isUsed: true,
      },
    ],
    learnedSpells: [],
    spellTemplates: { Dungeon: [] },
  } as unknown as Combatant;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    CombatSpells.REGISTRY = {
      bless: {
        id: 'bless',
        name: 'Bless',
        level: 1,
        school: 'Enchantment',
        castingTime: '1 standard action',
        range: '50 ft.',
        savingThrow: 'None',
        shortDesc: 'Allies gain +1 on attacks and saves against fear.',
        description: 'Bless fills your allies with courage.',
      },
      cure_light_wounds: {
        id: 'cure_light_wounds',
        name: 'Cure Light Wounds',
        level: 1,
        school: 'Conjuration',
        castingTime: '1 standard action',
        range: 'Touch',
        savingThrow: 'Will half (harmless)',
      },
      command: {
        id: 'command',
        name: 'Command',
        level: 1,
        school: 'Enchantment',
      },
      fireball: {
        id: 'fireball',
        name: 'Fireball',
        level: 3,
        school: 'Evocation',
        classLevels: [{ class: 'wizard', level: 3 }],
      },
    };
  });

  it('renders Cleric header, Domain badge, ready spells, and exits cleanly to Full Sheet', () => {
    const onExitMobile = vi.fn();
    const { unmount } = render(
      <MobileSpellView pc={mockCleric} onExitMobile={onExitMobile} />
    );

    expect(document.body.classList.contains('mobile-spell-mode')).toBe(true);
    expect(screen.getByText('Aeloria')).toBeInTheDocument();
    expect(screen.getByText('Cleric 5')).toBeInTheDocument();
    expect(screen.getByText('Bless')).toBeInTheDocument();
    expect(screen.queryByText('Allies gain +1 on attacks and saves against fear.')).not.toBeInTheDocument();
    expect(screen.getByText('Cure Light Wounds')).toBeInTheDocument();
    expect(screen.getByText('✦ Domain')).toBeInTheDocument();
    expect(screen.getByText(/Spent \(1\)/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Full/i }));
    expect(onExitMobile).toHaveBeenCalledTimes(1);

    unmount();
    expect(document.body.classList.contains('mobile-spell-mode')).toBe(false);
  });

  it('switches between Cast, Prepare, and Spells tabs', () => {
    render(<MobileSpellView pc={mockCleric} onExitMobile={vi.fn()} />);

    const nav = screen.getByRole('navigation', { name: 'Mobile Spell Navigation' });
    fireEvent.click(within(nav).getByRole('button', { name: /Prepare/i }));
    expect(screen.getByLabelText('Load spell template')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /\+ Prepare Level 1 Spell/i })).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: /Spells/i }));
    expect(screen.getByPlaceholderText(/Search your class spells/i)).toBeInTheDocument();

    expect(screen.queryByText('Fireball')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /All Spells/i }));
    expect(screen.getByPlaceholderText(/Search full compendium/i)).toBeInTheDocument();
    expect(screen.getByText('Fireball')).toBeInTheDocument();

    const classSelect = screen.getByLabelText('Filter compendium by class');
    fireEvent.change(classSelect, { target: { value: 'cleric' } });
    expect(screen.queryByText('Fireball')).not.toBeInTheDocument();

    fireEvent.change(classSelect, { target: { value: 'wizard' } });
    expect(screen.getByText('Fireball')).toBeInTheDocument();
    expect(screen.getByText(/Wizard 3 · Evocation/)).toBeInTheDocument();
  });

  it('opens full-page spell detail view on spell tap, scrolls to top, and closes on browser back (popstate)', () => {
    const pushStateSpy = vi.spyOn(window.history, 'pushState');
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(<MobileSpellView pc={mockCleric} onExitMobile={vi.fn()} />);

    fireEvent.click(screen.getByText('Bless'));
    expect(screen.getByRole('button', { name: /← Back/i })).toBeInTheDocument();
    expect(screen.getByText('Allies gain +1 on attacks and saves against fear.')).toBeInTheDocument();
    expect(screen.queryByText('Bless fills your allies with courage.')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Show full description/i }));
    expect(screen.getByText('Bless fills your allies with courage.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Hide full description/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /⚡ Cast Spell/i })).toBeInTheDocument();
    expect(pushStateSpy).toHaveBeenCalledWith({ mobileSpellDetail: true }, '');
    expect(scrollToSpy).toHaveBeenCalledWith(0, 0);

    fireEvent(window, new PopStateEvent('popstate'));
    expect(screen.getByText('Cure Light Wounds')).toBeInTheDocument();
  });

  it('PCSpellsHeaderBar renders Mobile View trigger when provided', () => {
    const onEnterMobileSpells = vi.fn();
    render(
      <PCSpellsHeaderBar
        pc={mockCleric}
        onNewDayReset={vi.fn()}
        onEnterMobileSpells={onEnterMobileSpells}
      />
    );

    const mobileBtn = screen.getByRole('button', { name: /Mobile View/i });
    fireEvent.click(mobileBtn);
    expect(onEnterMobileSpells).toHaveBeenCalledTimes(1);
  });
});
