import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, render, waitFor } from '@testing-library/react';
import { CombatState } from '@core/state.js';
import { CombatRules } from '@core/rules.js';
import { Combatant } from '@core/models/Combatant.js';
import { createLevelUpDraft } from '../services/levelup/levelUpAdapter';
import { applyLevelUpToActivePC } from '../components/player/levelup/levelUpSaveHelper';
import { LevelUpDialog } from '../components/player/levelup/LevelUpDialog';
import { Step1ClassAndStats } from '../components/player/levelup/steps/Step1ClassAndStats';
import { FeatsTabContent } from '../components/player/wizard/FeatsTabContent';
import { getFeatSlotsAtLevel, getCompletedDraftPCState, getDraftPCState } from '../components/player/wizard/helpers';
import { applyWizardCharacterToState } from '../components/player/wizard/wizardSaveHelper';
import { CLASSES_LIST } from '../components/player/wizard/constants';
import { renderWithProviders } from '../test/test-utils';
import {
  calculateLevelUpSpellQuota,
  getEligibleSpellsForLevelUp,
  validateLevelUpSpellSelection,
} from '../services/levelup/levelUpSpellRules';

describe('Level-Up Assistant Suite', () => {
  beforeEach(() => {
    CombatState.clearState();
    vi.restoreAllMocks();
  });

  describe('1. createLevelUpDraft Adapter', () => {
    it('correctly derives target level, levelConfigs array, and default class', () => {
      const pc = new Combatant({
        name: 'Valerius',
        race: 'human',
        classes: [{ classType: 'fighter', level: 3 }],
        str: 16,
        dex: 14,
        con: 14,
        int: 10,
        wis: 12,
        cha: 8,
        hp: 30,
        maxHp: 30,
        skills: { jump: { ranks: 4, misc: 0 } },
        feats: [{ id: 'power_attack' }],
      });

      const draft = createLevelUpDraft(pc);

      expect(draft.totalCurrentLevel).toBe(3);
      expect(draft.newLevel).toBe(4);
      expect(draft.newLevelIndex).toBe(3);
      expect(draft.levelConfigs.length).toBe(4);
      expect(draft.levelConfigs[3].classType).toBe('fighter');
    });
  });

  describe('2. applyLevelUpToActivePC Save Helper', () => {
    it('transactionally increments class level, HP, ability score, and skills', () => {
      const pc = new Combatant({
        name: 'Ragnar',
        race: 'human',
        classes: [{ classType: 'barbarian', level: 3 }],
        str: 16,
        dex: 14,
        con: 14,
        int: 10,
        wis: 10,
        cha: 10,
        hp: 36,
        maxHp: 36,
        skills: { climb: { ranks: 4, misc: 0 } },
        feats: [{ id: 'power_attack' }],
      });

      CombatState.applyLoadedState({ activePC: pc, combatants: [pc] });

      const draft = createLevelUpDraft(pc);
      const newLevelIdx = draft.newLevelIndex;

      // Configure new level 4: Barbarian, roll 8 on d12, +1 STR, 4 skill points in climb
      draft.levelConfigs[newLevelIdx].classType = 'barbarian';
      draft.levelConfigs[newLevelIdx].hpRoll = 8;
      draft.levelConfigs[newLevelIdx].abilityIncrease = 'str';
      draft.levelConfigs[newLevelIdx].skills = { climb: 4 };

      applyLevelUpToActivePC(draft.levelConfigs, newLevelIdx, null);

      const updatedPC = CombatState.getActivePC()!;
      expect(updatedPC.classes[0].level).toBe(4);
      // 36 HP + (8 roll + 2 CON mod) = 46 HP
      expect(updatedPC.maxHp).toBe(46);
      expect(updatedPC.hp).toBe(46);
      expect(updatedPC.levelIncreases?.str).toBe(1);
      expect(updatedPC.skills?.climb.ranks).toBe(8);
      // Verify equipment and gear are fully preserved during Level-Up
      expect(updatedPC.weapons.length).toBeGreaterThan(0);
      expect(['Longsword', 'Langschwert']).toContain(updatedPC.weapons[0].name);
    });

    it('supports multiclassing into a new secondary class', () => {
      const pc = new Combatant({
        name: 'Lyra',
        race: 'elf',
        classes: [{ classType: 'wizard', level: 2 }],
        str: 10,
        dex: 16,
        con: 12,
        int: 16,
        wis: 12,
        cha: 10,
        hp: 12,
        maxHp: 12,
        skills: { concentration: { ranks: 5, misc: 0 } },
        feats: [{ id: 'scribe_scroll' }],
      });

      CombatState.applyLoadedState({ activePC: pc, combatants: [pc] });

      const draft = createLevelUpDraft(pc);
      const newLevelIdx = draft.newLevelIndex;

      // Multiclass into Rogue at Level 3
      draft.levelConfigs[newLevelIdx].classType = 'rogue';
      draft.levelConfigs[newLevelIdx].hpRoll = 5;
      draft.levelConfigs[newLevelIdx].feats = ['dodge'];

      applyLevelUpToActivePC(draft.levelConfigs, newLevelIdx, null);

      const updatedPC = CombatState.getActivePC()!;
      expect(updatedPC.classes.length).toBe(2);
      expect(updatedPC.classes[0].classType).toBe('wizard');
      expect(updatedPC.classes[0].level).toBe(2);
      expect(updatedPC.classes[1].classType).toBe('rogue');
      expect(updatedPC.classes[1].level).toBe(1);
      expect(updatedPC?.feats.some((f) => (typeof f === 'object' ? f.id === 'dodge' : f === 'dodge'))).toBe(true);
    });
  });

  describe('3. Step1ClassAndStats Component Features', () => {
    it('automatically switches to the first class of a rulebook filter tab when clicked', () => {
      const updateLevelConfig = vi.fn();
      const getClassHitDie = vi.fn((cls: string) => (cls === 'wizard' ? 4 : cls === 'duskblade' ? 8 : 10));

      const mockPC = new Combatant({
        classes: [{ classType: 'wizard', level: 4 }],
        con: 14,
        hp: 20,
        maxHp: 20,
      });

      const initialDraft = createLevelUpDraft(mockPC);
      const wizardDraft = getDraftPCState(
        4,
        initialDraft.baseStats,
        initialDraft.selectedRace,
        [...initialDraft.levelConfigs.slice(0, 4), { classType: 'wizard', hpRoll: 3 }]
      );

      render(
        <Step1ClassAndStats
          activePC={mockPC}
          initialDraft={initialDraft}
          currentConfig={{ classType: 'wizard', hpRoll: 3 }}
          currentLevelIndex={4}
          targetLevel={5}
          updateLevelConfig={updateLevelConfig}
          getClassHitDie={getClassHitDie}
          currentDraft={wizardDraft}
          prevDraft={wizardDraft}
          completedDraft={wizardDraft}
        />
      );

      // Verify current classes overview strip
      expect(screen.getByText(/Current Classes:/i)).toBeInTheDocument();
      expect(screen.getByText(/New Build:/i)).toBeInTheDocument();

      // Click PHB2 tab -> should auto switch to Duskblade (first PHB2 class)
      const phb2Btn = screen.getByRole('button', { name: /PHB2/i });
      fireEvent.click(phb2Btn);

      expect(updateLevelConfig).toHaveBeenCalledWith(4, 'classType', 'duskblade');
      // Hit Die average for d8 is Math.ceil(8 / 2) + 1 = 5
      expect(updateLevelConfig).toHaveBeenCalledWith(4, 'hpRoll', 5);
    });

    it('renders current class breakdown vs new target build', () => {
      const mockPC = new Combatant({
        classes: [{ classType: 'fighter', level: 3 }, { classType: 'rogue', level: 2 }],
        hp: 35,
        maxHp: 35,
      });

      const initialDraft = createLevelUpDraft(mockPC);
      const fighterDraft = getDraftPCState(
        5,
        initialDraft.baseStats,
        initialDraft.selectedRace,
        [...initialDraft.levelConfigs.slice(0, 5), { classType: 'fighter', hpRoll: 6 }]
      );

      render(
        <Step1ClassAndStats
          activePC={mockPC}
          initialDraft={initialDraft}
          currentConfig={{ classType: 'fighter', hpRoll: 6 }}
          currentLevelIndex={5}
          targetLevel={6}
          updateLevelConfig={vi.fn()}
          getClassHitDie={() => 10}
          currentDraft={fighterDraft}
          prevDraft={fighterDraft}
          completedDraft={fighterDraft}
        />
      );

      expect(screen.getByText(/Current Classes:/i)).toBeInTheDocument();
      expect(screen.getByText(/Fighter 3 \/ Rogue 2/i)).toBeInTheDocument();
      expect(screen.getByText(/Fighter 4 \/ Rogue 2/i)).toBeInTheDocument();
    });
  });

  describe('4. FeatsTabContent Defensive Rendering', () => {
    it('handles flat feat object arrays without throwing TypeError: feat is undefined', () => {
      const flatFeats = [
        {
          id: 'power_attack',
          name: 'Power Attack',
          category: 'General',
          source: 'PHB',
          prereq: 'Str 13',
          benefit: 'Trade BAB for damage bonus',
        },
        {
          id: 'cleave',
          name: 'Cleave',
          category: 'General',
          source: 'PHB',
          prereq: 'Power Attack',
          benefit: 'Extra melee attack on kill',
        },
      ];

      const updateLevelConfig = vi.fn();

      const draftForFeats = getDraftPCState(
        3,
        { str: 14, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        'human',
        [
          { classType: 'fighter', feats: [] },
          { classType: 'fighter', feats: [] },
          { classType: 'fighter', feats: [] },
          { classType: 'fighter', feats: [] },
        ]
      );

      render(
        <FeatsTabContent
          currentConfig={{ classType: 'fighter', feats: [] }}
          currentDraft={draftForFeats}
          featSelectSlotIndex={0}
          featSearch=""
          setFeatSearch={vi.fn()}
          featFilter="all"
          setFeatFilter={vi.fn()}
          activeFeatSlot={{ label: 'General Feat', allowedCategories: ['general', 'combat'] }}
          filteredFeats={flatFeats}
          updateLevelConfig={updateLevelConfig}
          currentLevelIndex={3}
        />
      );

      expect(screen.getByText(/Power Attack/i)).toBeInTheDocument();
      expect(screen.getByText(/Cleave/i)).toBeInTheDocument();
    });
  });

  describe('5. LevelUpDialog Component (4-Step Linear Wizard & Prereq Guard)', () => {
    it('renders the 4-step wizard and navigates through steps to completion', async () => {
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
      });

      const handleClose = vi.fn();

      renderWithProviders(
        <LevelUpDialog
          activePC={pc}
          isOpen={true}
          onClose={handleClose}
        />
      );

      // Verify Header & Breadcrumbs
      expect(screen.getByText(/Level-Up Assistant:/i)).toBeInTheDocument();
      expect(screen.getByText(/Gareth/i)).toBeInTheDocument();
      expect(screen.getByText(/Level 2 ➔ Level 3/i)).toBeInTheDocument();
      expect(screen.getByText(/1\. Class & Stats/i)).toBeInTheDocument();
      expect(screen.getByText(/2\. Skills & Tricks/i)).toBeInTheDocument();
      expect(screen.getByText(/3\. Feats & ACFs/i)).toBeInTheDocument();
      expect(screen.getByText(/4\. Review & Apply/i)).toBeInTheDocument();

      // Step 1 Content
      expect(screen.getByText(/Step 1\.1: Choose Class for Level 3/i)).toBeInTheDocument();
      expect(screen.getByText(/Step 1\.3: Hit Die HP Roll/i)).toBeInTheDocument();
      expect(screen.getByText(/Current Classes:/i)).toBeInTheDocument();

      // Navigate to Step 2: Skills & Tricks
      fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
      expect(screen.getByText(/Skills \(/i)).toBeInTheDocument();
      expect(screen.getByText(/Skill Tricks \(/i)).toBeInTheDocument();

      // Navigate to Step 3: Feats & ACFs
      fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
      expect(screen.getByText(/Feats \(/i)).toBeInTheDocument();
      expect(screen.getByText(/Alternative Class Features/i)).toBeInTheDocument();

      // Navigate to Step 4: Review & Apply
      fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
      expect(screen.getByText(/Review Level 3 Advancement/i)).toBeInTheDocument();
      expect(screen.getByText(/✦ Complete Level Up/i)).toBeInTheDocument();

      // Complete Level Up
      fireEvent.click(screen.getByText(/✦ Complete Level Up/i));
      await waitFor(() => expect(handleClose).toHaveBeenCalled());
    });

    it('requires an ability score increase on milestone levels (e.g. Level 4)', () => {
      const pc = new Combatant({
        name: 'Gareth',
        race: 'human',
        classes: [{ classType: 'fighter', level: 3 }],
        str: 16,
        dex: 14,
        con: 14,
        int: 10,
        wis: 10,
        cha: 8,
      });

      renderWithProviders(
        <LevelUpDialog
          activePC={pc}
          isOpen={true}
          onClose={vi.fn()}
        />
      );

      // Verify Level 3 -> Level 4 milestone banner
      expect(screen.getByText(/Level 3 ➔ Level 4/i)).toBeInTheDocument();
      expect(screen.getByText(/Step 1\.2: Ability Score Increase/i)).toBeInTheDocument();

      // Attempting to advance without picking an attribute stays on Step 1
      fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
      expect(screen.getByText(/Step 1\.1: Choose Class for Level 4/i)).toBeInTheDocument();

      // Select STR
      const strBtn = screen.getByRole('button', { name: /STR/i });
      fireEvent.click(strBtn);

      // Now Next Step advances to Step 2
      fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
      expect(screen.getByText(/Skills \(/i)).toBeInTheDocument();
    });

    it('renders Prestige Spell Link for Arcane Trickster without errors', () => {
      const pc = new Combatant({
        name: 'Shadow Caster',
        race: 'human',
        classes: [
          { classType: 'rogue', level: 3 },
          { classType: 'wizard', level: 5 },
          { classType: 'arcane_trickster', level: 1 }
        ],
        str: 10,
        dex: 16,
        con: 12,
        int: 16,
        wis: 12,
        cha: 10,
        skills: {
          decipher_script: { ranks: 7 },
          disable_device: { ranks: 7 },
          escape_artist: { ranks: 7 },
          knowledge_arcana: { ranks: 4 }
        }
      });

      renderWithProviders(
        <LevelUpDialog
          activePC={pc}
          isOpen={true}
          onClose={vi.fn()}
        />
      );

      expect(screen.getByText(/Arcane Trickster Spell Linking/i)).toBeInTheDocument();
      expect(screen.getByText(/Arcane Class \(\+1 Caster Level\)/i)).toBeInTheDocument();
    });
  });

  describe('6. Character Wizard & Level-Up Multiclass Feats & Default Feats', () => {
    it('correctly calculates feat slots and resolves class default feats (e.g. Scribe Scroll on Wizard 1)', () => {
      const levelConfigs = [
        { classType: 'fighter', hpRoll: 10, skills: {}, feats: ['power_attack', 'cleave'] },
        { classType: 'wizard', hpRoll: 4, skills: {}, feats: [] }, // Wizard 1 multiclass
        { classType: 'wizard', hpRoll: 4, skills: {}, feats: ['extend_spell'] }, // Level 3 Character Feat
        { classType: 'wizard', hpRoll: 4, skills: {}, feats: [], abilityIncrease: 'int' }
      ];

      // Level 1: Fighter (Non-human) -> 2 feat slots
      const lvl1Slots = getFeatSlotsAtLevel(0, 'fighter', 'elf', levelConfigs);
      expect(lvl1Slots.length).toBe(2);
      expect(lvl1Slots[0].defaultFeat).toBeUndefined();
      expect(lvl1Slots[1].defaultFeat).toBeUndefined();

      // Level 2: Wizard 1 multiclass -> 1 feat slot (Scribe Scroll defaultFeat)
      const lvl2Slots = getFeatSlotsAtLevel(1, 'wizard', 'elf', levelConfigs);
      expect(lvl2Slots.length).toBe(1);
      expect(lvl2Slots[0].defaultFeat).toBe('scribe_scroll');
      expect(lvl2Slots[0].label).toContain('Scribe Scroll');

      // Level 3: Character Feat Level 3
      const lvl3Slots = getFeatSlotsAtLevel(2, 'wizard', 'elf', levelConfigs);
      expect(lvl3Slots.length).toBe(1);
      expect(lvl3Slots[0].label).toBe('Character Feat (Level 3)');
      expect(lvl3Slots[0].defaultFeat).toBeUndefined();

      // Level 4: No feat slots
      const lvl4Slots = getFeatSlotsAtLevel(3, 'wizard', 'elf', levelConfigs);
      expect(lvl4Slots.length).toBe(0);

      // Completed draft state automatically includes scribe_scroll from Wizard 1 defaultFeat
      const baseStats = { str: 14, dex: 14, con: 14, int: 16, wis: 10, cha: 8 };
      const draft = getCompletedDraftPCState(3, baseStats, 'elf', levelConfigs);
      expect(draft.featsList).toContain('power_attack');
      expect(draft.featsList).toContain('cleave');
      expect(draft.featsList).toContain('scribe_scroll');
      expect(draft.featsList).toContain('extend_spell');

      // 7. Verify applyWizardCharacterToState executes cleanly and creates combatant in state
      expect(() => {
        applyWizardCharacterToState(
          'Mialee',
          'elf',
          'Neutral',
          'Good',
          baseStats,
          levelConfigs,
          draft
        );
      }).not.toThrow();

      const activePC = CombatState.getActivePC()!;
      expect(activePC).toBeDefined();
      expect(activePC.name).toBe('Mialee');
      expect(activePC.race).toBe('elf');
      expect(activePC.classes.length).toBe(2);
      expect(activePC?.classes.find((c) => c.classType === 'fighter')?.level).toBe(1);
      expect(activePC?.classes.find((c) => c.classType === 'wizard')?.level).toBe(3);
      expect(activePC?.feats.some((f) => (typeof f === 'object' ? f.id === 'scribe_scroll' : f === 'scribe_scroll'))).toBe(true);
      expect(activePC.weapons).toEqual([]);
      expect(activePC.armors).toEqual([]);
      expect(activePC.items).toEqual([]);
      expect(activePC.activeBuffs).toEqual([]);
      expect(activePC.dailyAbilities).toEqual([]);
    });

    it('correctly maps RAW Hit Dice for all base and prestige classes (Barbarian d12, Fighter d10, etc.)', () => {
      const getHitDie = (key: string) => {
        const listMatch = CLASSES_LIST.find((c) => c.key === key);
        if (listMatch?.hd) return listMatch.hd;
        const rulesMatch = CombatRules.CLASSES.find((c) => c.key === key);
        return rulesMatch?.hitDie || rulesMatch?.hd || 8;
      };

      expect(getHitDie('barbarian')).toBe(12);
      expect(getHitDie('knight')).toBe(12);
      expect(getHitDie('dragon_disciple')).toBe(12);
      expect(getHitDie('fighter')).toBe(10);
      expect(getHitDie('paladin')).toBe(10);
      expect(getHitDie('dragon_shaman')).toBe(10);
      expect(getHitDie('battle_trickster')).toBe(10);
      expect(getHitDie('shadowbane_inquisitor')).toBe(10);
      expect(getHitDie('cleric')).toBe(8);
      expect(getHitDie('druid')).toBe(8);
      expect(getHitDie('monk')).toBe(8);
      expect(getHitDie('ranger')).toBe(8);
      expect(getHitDie('duskblade')).toBe(8);
      expect(getHitDie('scout')).toBe(8);
      expect(getHitDie('rogue')).toBe(6);
      expect(getHitDie('bard')).toBe(6);
      expect(getHitDie('beguiler')).toBe(6);
      expect(getHitDie('ninja')).toBe(6);
      expect(getHitDie('spellthief')).toBe(6);
      expect(getHitDie('assassin')).toBe(6);
      expect(getHitDie('spellwarp_sniper')).toBe(6);
      expect(getHitDie('wizard')).toBe(4);
      expect(getHitDie('sorcerer')).toBe(4);
      expect(getHitDie('mystic_theurge')).toBe(4);
      expect(getHitDie('arcane_trickster')).toBe(4);
    });

    it('contains all Complete Adventurer feats including Expert Tactician, Brutal Throw, and Ascetic series', async () => {
      // @ts-expect-error untyped JS data module in test
      const { CombatFeats } = await import('../../js/data/feats-data.js');
      expect(CombatFeats.REGISTRY['expert_tactician']).toBeDefined();
      expect(CombatFeats.REGISTRY['expert_tactician'].source).toBe('ca');
      expect(CombatFeats.REGISTRY['brutal_throw']).toBeDefined();
      expect(CombatFeats.REGISTRY['power_throw']).toBeDefined();
      expect(CombatFeats.REGISTRY['dual_strike']).toBeDefined();
      expect(CombatFeats.REGISTRY['open_minded']).toBeDefined();
      expect(CombatFeats.REGISTRY['ascetic_hunter']).toBeDefined();
      expect(CombatFeats.REGISTRY['ascetic_mage']).toBeDefined();
      expect(CombatFeats.REGISTRY['ascetic_knight']).toBeDefined();
      expect(CombatFeats.REGISTRY['ascetic_rogue']).toBeDefined();
      expect(CombatFeats.REGISTRY['devoted_tracker']).toBeDefined();
    });

    it('correctly validates prerequisites for Spellwarp Sniper demo character in LevelUp draft', async () => {
      const { spellwarpSniperLvl10Sample } = await import('../../js/data/encounter-samples.js');
      // @ts-expect-error untyped JS rules module in test
      const { validatePrestigeClassPrereqs } = await import('../../js/rules/classValidation.js');
      const pc = new Combatant(spellwarpSniperLvl10Sample);
      const draft = createLevelUpDraft(pc);

      const currentDraft = getCompletedDraftPCState(
        draft.newLevelIndex,
        draft.baseStats,
        draft.selectedRace,
        draft.levelConfigs,
        pc.alignment
      );

      const validation = validatePrestigeClassPrereqs(currentDraft.draftPC, 'spellwarp_sniper');
      expect(validation.success).toBe(true);
      expect(validation.errors).toHaveLength(0);
      expect(currentDraft.draftPC.getSkillRanks('concentration')).toBe(13);
      expect(currentDraft.draftPC.getSkillRanks('spellcraft')).toBe(13);
    });
  });

  describe('6. Spell Selection Wizard & Rules Engine', () => {
    it('calculates correct RAW spell quotas for Wizard, Sorcerer, Divine, and Non-Casters', () => {
      // Wizard Level 1 -> 2: 2 free spells <= Level 1
      const wizardPC = new Combatant({
        name: 'Elminster',
        classes: [{ classType: 'wizard', level: 1 }],
        int: 16,
      });
      const draftLvl2 = {
        draftPC: new Combatant({
          name: 'Elminster',
          classes: [{ classType: 'wizard', level: 2 }],
          int: 16,
        }),
      };
      const wizQuotaLvl2 = calculateLevelUpSpellQuota(wizardPC, draftLvl2, { classType: 'wizard' });
      expect(wizQuotaLvl2.requiresSpellSelection).toBe(true);
      expect(wizQuotaLvl2.mode).toBe('wizard');
      expect(wizQuotaLvl2.totalSpellsToChoose).toBe(2);
      expect(wizQuotaLvl2.maxSpellLevel).toBe(1);
      expect(wizQuotaLvl2.effectiveCasterLevel).toBe(2);

      // Wizard Level 2 -> 3: 2 free spells <= Level 2
      const draftLvl3 = {
        draftPC: new Combatant({
          name: 'Elminster',
          classes: [{ classType: 'wizard', level: 3 }],
          int: 16,
        }),
      };
      const wizQuotaLvl3 = calculateLevelUpSpellQuota(wizardPC, draftLvl3, { classType: 'wizard' });
      expect(wizQuotaLvl3.maxSpellLevel).toBe(2);
      expect(wizQuotaLvl3.totalSpellsToChoose).toBe(2);

      // Sorcerer Level 1 -> 2: gains 1 cantrip and 1 1st-level spell
      const sorcPC = new Combatant({
        name: 'Vael',
        classes: [{ classType: 'sorcerer', level: 1 }],
        cha: 16,
      });
      const sorcDraft = {
        draftPC: new Combatant({
          name: 'Vael',
          classes: [{ classType: 'sorcerer', level: 2 }],
          cha: 16,
        }),
      };
      const sorcQuota = calculateLevelUpSpellQuota(sorcPC, sorcDraft, { classType: 'sorcerer' });
      expect(sorcQuota.requiresSpellSelection).toBe(true);
      expect(sorcQuota.mode).toBe('spontaneous');
      expect(sorcQuota.totalSpellsToChoose).toBe(1);
      expect(sorcQuota.spontaneousQuotaByLevel?.[0]).toBe(1);

      // Cleric Level 2 -> 3: Full-list prepared caster, informs about unlocking 2nd-level spells
      const clericPC = new Combatant({
        name: 'Joran',
        classes: [{ classType: 'cleric', level: 2 }],
        wis: 16,
      });
      const clericDraft = {
        draftPC: new Combatant({
          name: 'Joran',
          classes: [{ classType: 'cleric', level: 3 }],
          wis: 16,
        }),
      };
      const clericQuota = calculateLevelUpSpellQuota(clericPC, clericDraft, { classType: 'cleric' });
      expect(clericQuota.requiresSpellSelection).toBe(false);
      expect(clericQuota.mode).toBe('info_only');
      expect(clericQuota.newlyUnlockedSpellLevel).toBe(2);

      // Rogue: Non-caster
      const roguePC = new Combatant({
        name: 'Shadow',
        classes: [{ classType: 'rogue', level: 2 }],
      });
      const rogueDraft = {
        draftPC: new Combatant({
          name: 'Shadow',
          classes: [{ classType: 'rogue', level: 3 }],
        }),
      };
      const rogueQuota = calculateLevelUpSpellQuota(roguePC, rogueDraft, { classType: 'rogue' });
      expect(rogueQuota.requiresSpellSelection).toBe(false);
      expect(rogueQuota.mode).toBe('none');
    });

    it('advances base spellcaster progression via prestige class links (e.g. Spellwarp Sniper)', () => {
      const sniperPC = new Combatant({
        name: 'Valerius',
        classes: [
          { classType: 'rogue', level: 1 },
          { classType: 'wizard', level: 5 },
          { classType: 'spellwarp_sniper', level: 3 },
        ],
        prestigeSpellLinks: { spellwarp_sniper: 'wizard' },
      });

      const sniperDraft = {
        draftPC: new Combatant({
          name: 'Valerius',
          classes: [
            { classType: 'rogue', level: 1 },
            { classType: 'wizard', level: 5 },
            { classType: 'spellwarp_sniper', level: 4 },
          ],
          prestigeSpellLinks: { spellwarp_sniper: 'wizard' },
        }),
      };

      // Advance Spellwarp Sniper to Level 4 (character level 10)
      // Wizard CL goes from 8 (5 + 3) to 9 (5 + 4). At CL 9, max spell level is 5th level.
      const sniperQuota = calculateLevelUpSpellQuota(sniperPC, sniperDraft, {
        classType: 'spellwarp_sniper',
        prestigeSpellLinks: { spellwarp_sniper: 'wizard' },
      });
      expect(sniperQuota.requiresSpellSelection).toBe(true);
      expect(sniperQuota.mode).toBe('wizard');
      expect(sniperQuota.effectiveCasterLevel).toBe(9);
      expect(sniperQuota.maxSpellLevel).toBe(5);
      expect(sniperQuota.totalSpellsToChoose).toBe(2);
    });

    it('filters eligible spells by class, maxSpellLevel, already learned, and prohibited schools', () => {
      const specialistPC = new Combatant({
        name: 'Necromancer',
        classes: [{ classType: 'wizard', level: 3 }],
        wizardSpecialization: 'nec',
        wizardProhibited1: 'evo',
        wizardProhibited2: 'enc',
        learnedSpells: ['mage_armor'],
      });

      const mockSpells = [
        { id: 'mage_armor', name: 'Mage Armor', school: 'Abjuration', classLevels: [{ class: 'wizard', level: 1 }] },
        { id: 'fireball', name: 'Fireball', school: 'Evocation', classLevels: [{ class: 'wizard', level: 3 }] },
        { id: 'burning_hands', name: 'Burning Hands', school: 'Evocation', classLevels: [{ class: 'wizard', level: 1 }] },
        { id: 'blindness_deafness', name: 'Blindness/Deafness', school: 'Necromancy', classLevels: [{ class: 'wizard', level: 2 }] },
        { id: 'ice_storm', name: 'Ice Storm', school: 'Evocation', classLevels: [{ class: 'wizard', level: 4 }] },
        { id: 'cure_light_wounds', name: 'Cure Light Wounds', school: 'Conjuration', classLevels: [{ class: 'cleric', level: 1 }] },
      ];

      const draftLvl4 = {
        draftPC: new Combatant({
          name: 'Necromancer',
          classes: [{ classType: 'wizard', level: 4 }],
          wizardSpecialization: 'nec',
          wizardProhibited1: 'evo',
          wizardProhibited2: 'enc',
          learnedSpells: ['mage_armor'],
        }),
      };

      const quota = calculateLevelUpSpellQuota(specialistPC, draftLvl4, { classType: 'wizard' }); // CL 4 -> maxSpellLevel 2
      const eligible = getEligibleSpellsForLevelUp(specialistPC, quota, mockSpells);

      const eligibleIds = eligible.map(s => s.id);
      // Mage Armor is already learned -> excluded
      expect(eligibleIds).not.toContain('mage_armor');
      // Fireball is level 3 > maxSpellLevel 2 AND Evocation is prohibited -> excluded
      expect(eligibleIds).not.toContain('fireball');
      // Burning hands is Evocation (prohibited) -> excluded
      expect(eligibleIds).not.toContain('burning_hands');
      // Ice Storm is level 4 > maxSpellLevel 2 -> excluded
      expect(eligibleIds).not.toContain('ice_storm');
      // Cure Light Wounds is Cleric only -> excluded
      expect(eligibleIds).not.toContain('cure_light_wounds');
      // Blindness/Deafness is Wizard level 2 Necromancy -> ELIGIBLE!
      expect(eligibleIds).toContain('blindness_deafness');
    });

    it('validates wizard quota requirements strictly', () => {
      const quota = {
        requiresSpellSelection: true,
        mode: 'wizard' as const,
        casterClass: 'wizard',
        effectiveCasterLevel: 2,
        maxSpellLevel: 1,
        totalSpellsToChoose: 2,
      };

      const mockSpellsMap = {
        shield: { id: 'shield', level: 1 },
        grease: { id: 'grease', level: 1 },
        sleep: { id: 'sleep', level: 1 },
      };

      expect(validateLevelUpSpellSelection([], quota, mockSpellsMap).valid).toBe(false);
      expect(validateLevelUpSpellSelection(['shield'], quota, mockSpellsMap).valid).toBe(false);
      expect(validateLevelUpSpellSelection(['shield', 'grease'], quota, mockSpellsMap).valid).toBe(true);
      expect(validateLevelUpSpellSelection(['shield', 'grease', 'sleep'], quota, mockSpellsMap).valid).toBe(false);
    });

    it('persists selected spells into activePC.learnedSpells on level-up completion', () => {
      const wizardPC = new Combatant({
        name: 'Raistlin',
        classes: [{ classType: 'wizard', level: 2 }],
        int: 16,
        learnedSpells: ['mage_armor', 'magic_missile'],
      });

      CombatState.applyLoadedState({ activePC: wizardPC, combatants: [wizardPC] });

      const draft = createLevelUpDraft(wizardPC);
      const newLevelIdx = draft.newLevelIndex;
      draft.levelConfigs[newLevelIdx].classType = 'wizard';
      draft.levelConfigs[newLevelIdx].hpRoll = 4;
      draft.levelConfigs[newLevelIdx].spells = ['web', 'mirror_image'];

      applyLevelUpToActivePC(draft.levelConfigs, newLevelIdx, null);

      const updatedPC = CombatState.getActivePC()!;
      expect(updatedPC.classes[0].level).toBe(3);
      expect(updatedPC.learnedSpells).toContain('mage_armor');
      expect(updatedPC.learnedSpells).toContain('magic_missile');
      expect(updatedPC.learnedSpells).toContain('web');
      expect(updatedPC.learnedSpells).toContain('mirror_image');
      expect(updatedPC.spellSlots).toBeDefined();
    });
  });

  describe('7. Level-Up Persistence, levelIncreases & Multiclass Skill Costs', () => {
    it('serializes levelIncreases and characterId via toJSON() and applies levelIncreases via modifiers (suppressing physical in wildshape)', () => {
      const pc = new Combatant({
        id: 'pc-local-1',
        characterId: 'char-uuid-99',
        name: 'Kaelen',
        race: 'human',
        classes: [{ classType: 'druid', level: 3 }],
        str: 14,
        wis: 16,
      });

      CombatState.applyLoadedState({ activePC: pc, combatants: [pc] });
      const draft = createLevelUpDraft(pc);
      const idx = draft.newLevelIndex;
      draft.levelConfigs[idx].classType = 'druid';
      draft.levelConfigs[idx].hpRoll = 5;
      draft.levelConfigs[idx].abilityIncrease = 'str';

      applyLevelUpToActivePC(draft.levelConfigs, idx, null);
      const updated = CombatState.getActivePC()!;

      expect(updated.levelIncreases?.str).toBe(1);
      const strBlock = updated.str as { base?: number; getValue?: () => number };
      expect(strBlock.base).toBe(14);
      expect(strBlock.getValue?.()).toBe(15);

      const serialized = JSON.parse(JSON.stringify(updated));
      expect(serialized.levelIncreases).toEqual({ str: 1, dex: 0, con: 0, int: 0, wis: 0, cha: 0 });
      expect(serialized.characterId).toBe('char-uuid-99');

      // Rehydrating preserves levelIncreases modifier
      const rehydrated = new Combatant(serialized);
      expect(rehydrated.str.getValue()).toBe(15);

      // In Wildshape, physical levelIncreases are suppressed while base is replaced
      rehydrated.activeShape = 'bear';
      rehydrated.str.base = 27;
      rehydrated.rebuildStatModifiers();
      expect(rehydrated.str.getValue()).toBe(27);
    });

    it('preserves legacy cross-class spent skill points when multiclassing into a class where the skill becomes a class skill', () => {
      const fighterPC = new Combatant({
        name: 'Tordek',
        race: 'human',
        classes: [{ classType: 'fighter', level: 1 }],
        skills: {
          // Stealth/Hide was cross-class for Fighter (2 ranks = 4 SP spent), legacy object without .spent
          hide: { ranks: 2, misc: 0 },
        },
      });

      CombatState.applyLoadedState({ activePC: fighterPC, combatants: [fighterPC] });
      const draft = createLevelUpDraft(fighterPC);
      const idx = draft.newLevelIndex;
      draft.levelConfigs[idx].classType = 'rogue';
      draft.levelConfigs[idx].hpRoll = 4;
      draft.levelConfigs[idx].skills = { hide: 1 }; // 1 SP -> +1 rank as Rogue class skill

      applyLevelUpToActivePC(draft.levelConfigs, idx, null);
      const updated = CombatState.getActivePC()!;

      expect(updated.skills?.hide.ranks).toBe(3);
      expect(updated.skills?.hide.spent).toBe(5); // 4 legacy SP + 1 new SP
    });
  });
});


