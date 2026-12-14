import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PCFeaturesTab } from '../components/player/features/PCFeaturesTab';
import { PCProvider } from '../context/PCContext';
import { RangerFeaturesCard } from '../components/player/features/RangerFeaturesCard';
import { DruidFeaturesCard } from '../components/player/features/DruidFeaturesCard';
import { BarbarianFeaturesCard } from '../components/player/features/BarbarianFeaturesCard';
import type { Combatant } from '../types/combat';

const makeMockPC = (overrides: Partial<Combatant>): Combatant => ({
  id: 'mock_pc',
  name: 'Mock Hero',
  type: 'p',
  hp: 10,
  maxHp: 10,
  maxHP: 10,
  init: 0,
  initiative: 0,
  totalLevel: 1,
  race: 'human',
  activeShape: 'none',
  str: 10,
  dex: 10,
  con: 10,
  int: 10,
  wis: 10,
  cha: 10,
  ac: 10,
  bab: 0,
  classes: [],
  skills: {},
  feats: [],
  conditions: [],
  weapons: [],
  armors: [],
  items: [],
  dailyAbilities: [],
  ...overrides,
});

describe('ACF UI Restrictions & Overrides', () => {
  it('hides animal companion column in PCFeaturesTab when Ranger has Distracting Attack ACF active', () => {
    const pc = makeMockPC({
      id: 'ranger_pc',
      name: 'Ranger Hero',
      classes: [{ classType: 'ranger', level: 6 }],
      companionType: 'none',
      acfs: ['ranger_spiritual_guide'],
      dailyAbilities: [],
    });

    render(
      <PCProvider pc={pc}>
        <PCFeaturesTab />
      </PCProvider>
    );
    expect(screen.queryByText(/Companions & Familiars/i)).not.toBeInTheDocument();
  });

  it('shows animal companion column in PCFeaturesTab when Ranger has no replacement ACF', () => {
    const pc = makeMockPC({
      id: 'ranger_pc_standard',
      name: 'Ranger Standard',
      classes: [{ classType: 'ranger', level: 6 }],
      companionType: 'none',
      acfs: [],
      dailyAbilities: [],
    });

    render(
      <PCProvider pc={pc}>
        <PCFeaturesTab />
      </PCProvider>
    );
    expect(screen.getByText(/Companions & Familiars/i)).toBeInTheDocument();
  });

  it('renders Distracting Attack status and Replaced by ACF in RangerFeaturesCard', () => {
    const pc = makeMockPC({
      id: 'ranger_pc',
      name: 'Ranger Hero',
      classes: [{ classType: 'ranger', level: 6 }],
      favoredEnemy: 'Undead',
      acfs: ['ranger_distracting_attack'],
      dailyAbilities: [],
    });

    render(<RangerFeaturesCard pc={pc} level={6} />);
    const header = screen.getByText(/🎭 Ranger/i);
    fireEvent.click(header);

    expect(screen.getByText(/Distracting Attack \(Active\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Replaced by ACF/i)).toBeInTheDocument();
  });

  it('renders Shapeshift panel in DruidFeaturesCard when Shapeshift ACF is active', () => {
    const pc = makeMockPC({
      id: 'druid_pc',
      name: 'Druid Shapeshifter',
      classes: [{ classType: 'druid', level: 8 }],
      acfs: ['druid_shapeshift'],
      activeShape: 'none',
      dailyAbilities: [],
    });

    render(<DruidFeaturesCard pc={pc} level={8} />);
    const header = screen.getByText(/🎭 Druid/i);
    fireEvent.click(header);

    expect(screen.getByText(/Shapeshift \(Replaces Wild Shape & Animal Companion\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Predator Form/i).length).toBeGreaterThan(0);
  });

  it('renders Berserker Strength status in BarbarianFeaturesCard when Berserker Strength ACF is active', () => {
    const pc = makeMockPC({
      id: 'barb_pc',
      name: 'Berserker Hero',
      classes: [{ classType: 'barbarian', level: 5 }],
      acfs: ['barbarian_berserker_strength'],
      isRaging: false,
      dailyAbilities: [],
    });

    render(<BarbarianFeaturesCard pc={pc} level={5} />);
    const header = screen.getByText(/🎭 Barbarian/i);
    fireEvent.click(header);

    expect(screen.getByText(/Berserker Strength \(Replaces Rage\)/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Activate Rage/i })).not.toBeInTheDocument();
  });

  it('shows swap warning for conflicting ACFs in RangerFeaturesCard', () => {
    const pc = makeMockPC({
      id: 'ranger_pc',
      name: 'Ranger Hero',
      classes: [{ classType: 'ranger', level: 6 }],
      acfs: ['ranger_distracting_attack'],
      dailyAbilities: [],
    });

    render(<RangerFeaturesCard pc={pc} level={6} />);
    const header = screen.getByText(/🎭 Ranger/i);
    fireEvent.click(header);

    expect(screen.getByText(/Swaps out Distracting Attack/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /⇄ Swap/i })).toBeInTheDocument();
  });
});
