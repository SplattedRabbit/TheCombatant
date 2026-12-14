import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import { Step1RaceName } from '../components/player/wizard/Step1RaceName';
import { Step2Attributes } from '../components/player/wizard/Step2Attributes';
import { PrestigePrereqTrackerCard } from '../components/player/wizard/levelConfig/PrestigePrereqTrackerCard';
import { FeatsTabContent } from '../components/player/wizard/FeatsTabContent';
import { getDraftPCState } from '../components/player/wizard/helpers';
import type { LevelConfigDraft } from '../services/levelup/levelUpAdapter';
import { Combatant } from '@core/models/Combatant.js';
import { CombatFeats } from '@core/data/feats-data.js';

describe('Prestige Class Guidance UI Integration', () => {
  it('Step1RaceName displays guidance warning when alignment conflicts with target PrC', () => {
    const TestComponent = () => {
      const [name, setName] = useState('Gideon');
      const [race, setRace] = useState('human');
      const [ethical, setEthical] = useState('Chaotic');
      const [moral, setMoral] = useState('Good');
      const [targetPrC, setTargetPrC] = useState('shadowbane_inquisitor');

      return (
        <Step1RaceName
          name={name}
          setName={setName}
          selectedRace={race}
          setSelectedRace={setRace}
          alignmentEthical={ethical}
          setAlignmentEthical={setEthical}
          alignmentMoral={moral}
          setAlignmentMoral={setMoral}
          targetPrestigeClass={targetPrC}
          setTargetPrestigeClass={setTargetPrC}
        />
      );
    };

    render(<TestComponent />);

    // Check that alignment guidance banner indicates conflict with Chaotic Good
    const banner = screen.getByTestId('alignment-guidance-banner');
    expect(banner).toBeInTheDocument();
    expect(banner.textContent).toContain('Warning');
    expect(banner.textContent).toContain('Lawful Good');

    // Change ethical to Lawful
    const selects = screen.getAllByRole('combobox');
    const ethicalSelect = selects[1]; // first is PrC, second is ethical, third is moral
    fireEvent.change(ethicalSelect, { target: { value: 'Lawful' } });

    // Now it should be compatible
    expect(screen.getByTestId('alignment-guidance-banner').textContent).toContain('Alignment compatible');
  });

  it('Step2Attributes renders prestige classes in optgroups and shows prerequisite hints', () => {
    const TestComponent = () => {
      const [stats, setStats] = useState({ str: 14, dex: 12, con: 12, int: 10, wis: 14, cha: 12 });
      const [highlight, setHighlight] = useState('shadowbane_inquisitor');

      return (
        <Step2Attributes
          baseStats={stats}
          setBaseStats={setStats}
          selectedRace="human"
          highlightClass={highlight}
          setHighlightClass={setHighlight}
          totalStatsSpent={74}
          targetPrestigeClass="shadowbane_inquisitor"
        />
      );
    };

    render(<TestComponent />);

    const hintsBox = screen.getByTestId('attribute-prereq-hints');
    expect(hintsBox).toBeInTheDocument();
    expect(hintsBox.textContent).toContain('Power Attack');

    // Attribute requirement badge for STR 13+
    const strBadge = screen.getByTestId('attr-req-badge-str');
    expect(strBadge).toBeInTheDocument();
    expect(strBadge.textContent).toContain('Req: 13+');
  });

  it('PrestigePrereqTrackerCard shows criteria status and live progress', () => {
    const pc = new Combatant({
      name: 'Gideon',
      alignment: 'Lawful Good',
      classes: [{ classType: 'paladin', level: 4 }],
      skills: {
        gather_information: { ranks: 4, misc: 0 },
        knowledge_religion: { ranks: 2, misc: 0 },
        sense_motive: { ranks: 4, misc: 0 }
      },
      feats: [{ id: 'power_attack' }]
    });

    const draft = {
      ...getDraftPCState(
        3,
        { str: 12, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        'human',
        [{ classType: 'paladin' }, { classType: 'paladin' }, { classType: 'paladin' }, { classType: 'paladin' }]
      ),
      draftPC: pc,
    };

    render(
      <PrestigePrereqTrackerCard
        targetPrestigeClass="shadowbane_inquisitor"
        currentDraft={draft}
        currentLevelIndex={3}
      />
    );

    const tracker = screen.getByTestId('prestige-prereq-tracker');
    expect(tracker).toBeInTheDocument();
    expect(tracker.textContent).toContain('Target: Shadowbane Inquisitor');
    expect(tracker.textContent).toContain('In Progress');
    expect(tracker.textContent).toContain('Strength (STR): 13+');
  });

  it('FeatsTabContent filters and displays required feats when target prestige class filter is selected', () => {
    const powerAttackFeat = CombatFeats.REGISTRY['power_attack'];
    const dodgeFeat = CombatFeats.REGISTRY['dodge'];

    const TestFeatsComponent = () => {
      const [filter, setFilter] = useState('prc_target');
      const [search, setSearch] = useState('');
      const [cfg] = useState<LevelConfigDraft>({ classType: 'fighter', feats: [] });
      const emptyDraft = getDraftPCState(
        0,
        { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        'human',
        [{ classType: 'fighter', feats: [] }]
      );

      return (
        <FeatsTabContent
          currentConfig={cfg}
          currentDraft={emptyDraft}
          featSelectSlotIndex={0}
          featSearch={search}
          setFeatSearch={setSearch}
          featFilter={filter}
          setFeatFilter={setFilter}
          activeFeatSlot={{ label: 'General Feat', allowedCategories: ['general', 'combat'] }}
          filteredFeats={[powerAttackFeat, dodgeFeat]}
          updateLevelConfig={() => {}}
          currentLevelIndex={0}
          targetPrestigeClass="shadowbane_inquisitor"
        />
      );
    };

    render(<TestFeatsComponent />);

    // Power Attack must be shown with target badge
    expect(screen.getByTestId('feat-target-badge-power_attack')).toBeInTheDocument();
    // Dodge should be filtered out by prc_target
    expect(screen.queryByText('Dodge')).toBeNull();
  });

  it('FeatsTabContent renders weapon options for weapon feats like Weapon Focus and skill options for Skill Focus', () => {
    const weaponFocusFeat = CombatFeats.REGISTRY['weapon_focus'];

    const TestFeatsComponent = () => {
      const [filter, setFilter] = useState('all');
      const [search, setSearch] = useState('');
      const [cfg, setCfg] = useState<LevelConfigDraft>({ classType: 'fighter', feats: [{ id: 'weapon_focus', option: 'Longsword' }] });
      const wfDraft = getDraftPCState(
        0,
        { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        'human',
        [{ classType: 'fighter', feats: [{ id: 'weapon_focus', option: 'Longsword' }] }]
      );

      return (
        <FeatsTabContent
          currentConfig={cfg}
          currentDraft={wfDraft}
          featSelectSlotIndex={0}
          featSearch={search}
          setFeatSearch={setSearch}
          featFilter={filter}
          setFeatFilter={setFilter}
          activeFeatSlot={{ label: 'Fighter Bonus Feat', allowedCategories: ['combat'] }}
          filteredFeats={[weaponFocusFeat]}
          updateLevelConfig={(_idx, key, val) => setCfg((prev) => ({ ...prev, [key]: val }))}
          currentLevelIndex={0}
        />
      );
    };

    render(<TestFeatsComponent />);

    // Must show banner asking for weapon selection
    expect(screen.getByText(/Select Weapon for Weapon Focus:/i)).toBeInTheDocument();
    // Must contain weapon options like Longsword, Greatsword, Dagger
    expect(screen.getByRole('option', { name: 'Longsword' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Greatsword' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Dagger' })).toBeInTheDocument();
  });
});

