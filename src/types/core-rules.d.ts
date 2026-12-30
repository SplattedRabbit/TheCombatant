/**
 * @module    core-rules.d.ts
 * @summary   Ambient TypeScript module declarations for Rules & Spells (@core/rules*, @core/spells.js, *js/rules*).
 * @exports   Ambient module declarations for CombatRules, AttackEngine, SpellRules, BuffRules, EncounterRules, PrestigeClassEngine, RulesData
 * @notHere   State/Network, Models, Data registries, or UI dialog declarations (see core-state.d.ts, core-models.d.ts, core-data.d.ts, core-ui.d.ts)
 */

declare module '@core/rules.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  type SpellDef = Partial<import('./combat').SpellDefinition>;
  type StatVal = import('./combat').StatValue;
  type ItemSetBonus = import('./combat').ItemSetBonus;
  type ClassInfo = {
    key: string;
    name: string;
    hitDie?: number;
    hd?: number;
    bab?: string;
    skillBase?: number;
    saves?: { fort?: string; ref?: string; wil?: string; will?: string; [key: string]: unknown };
    [key: string]: unknown;
  };
  type ClassProfileDef = { fort?: string; ref?: string; wil?: string; bab?: string; hitDie?: number; skillBase?: number; [key: string]: unknown };
  type DomainDef = {
    id: string;
    name: string;
    desc?: string;
    grantedPower?: { name?: string; desc: string; [key: string]: unknown };
    spells: Record<number | string, string>;
    [key: string]: unknown;
  };
  type DeityDef = {
    id: string;
    name: string;
    alignment: string;
    domains: string[];
    validDomains?: string[];
    favoredWeapon?: string;
    title?: string;
    symbol?: string;
    desc?: string;
    [key: string]: unknown;
  };
  type ItemSetSummary = {
    activeSets: Array<{
      setId: string;
      setName: string;
      count: number;
      equippedCount: number;
      totalPieces: number;
      equippedPieces: string[];
      set?: { id: string; [key: string]: unknown };
      bonuses: ItemSetBonus[];
      activeBonuses: ItemSetBonus[];
      [key: string]: unknown;
    }>;
    setEffects: Array<Record<string, unknown>>;
  };

  export const CombatRules: {
    CLASSES: ClassInfo[];
    CLASSES_LIST: ClassInfo[];
    CLASS_PROFILES: Record<string, ClassProfileDef>;
    CLASS_SKILLS?: Record<string, string[]>;
    isClassSkill: (skillKey: string, pc: PC) => boolean;
    isClassSkillForClass: (skillKey: string, classType: string, dragonTotem?: string | null) => boolean;
    getPCMaxRanks: (skillKey: string, pc: PC) => number;
    calculateTotalSkillPoints: (pc: PC) => number;
    calculateSpentSkillPoints: (pc: PC) => number;
    getMaxSkillTricksLimit: (pc: PC) => number;
    checkSkillTrickPrerequisites: (trickId: string, pc: PC) => { met: boolean; details: Array<{ desc: string; met: boolean }> };
    calculateMaxSpellSlots: (pc: PC) => Record<number, number>;
    calculateSave: (progressionType: string | undefined, level: number) => number;
    calculateBab: (progressionType: string | undefined, level: number) => number;
    getEffectiveCasterLevel: (pc: PC, classType: string, spell?: SpellDef) => number;
    validatePrestigeClassPrereqs: (pc: PC, prcKey: string) => { success: boolean; metDetails?: Array<Record<string, unknown>>; [key: string]: unknown };
    isOnlySpecialTextUnmet: (res: { metDetails?: Array<Record<string, unknown>> }) => boolean;
    checkSpellKnownLimit: (pc: PC, spell: SpellDef, findSpellFn: (k: string) => SpellDef | null) => { success: boolean; message?: string };
    validateSpellLearnEligibility: (pc: PC, spell: SpellDef, findSpellFn: (k: string) => SpellDef | null) => { allowed: boolean; title?: string; reason?: string };
    getSpellSaveDC: (pc: PC, spell: SpellDef, level?: number, preferredClass?: string | null) => number;
    getCasterAbilityModForClass: (pc: PC, classType: string) => number;
    getMaxSpellLevel: (classType: string, casterLevel: number) => number;
    setWizardSpecialization: (pc: PC, school: string, prohibited: string[]) => void;
    [key: string]: unknown;
  };
  export const getAllCompendiumSpells: (pc?: PC) => SpellDef[];
  export const isSpellEligibleForPC: (spell: SpellDef, pc: PC) => boolean;
  export const getEligibleSpellLevelsForPC: (pc: PC) => number[];
  export const validateSpellLearnEligibility: (pc: PC, spell: SpellDef, findSpellFn: (k: string) => SpellDef | null) => { allowed: boolean; title?: string; reason?: string };
  export const getSpellClassLevels: (spell: SpellDef) => Array<{ class: string; level: number }>;
  export const isWizardProhibitedSchool: (spell: SpellDef, pc: PC) => boolean;
  export const getDomain: (domainId: string) => DomainDef | null;
  export const getSpellDomains: (spellKey: string) => Array<{ domainId: string; domainName: string; level: number }>;
  export const isDomainSpellForPC: (spellKey: string, pc: PC) => boolean;
  export const getPCDomains: (pc: PC) => string[];
  export const getDomainSpellsForPC: (pc: PC, maxSpellLevel?: number) => Array<{ spellId: string; domainId: string; level: number }>;
  export const DEITIES_REGISTRY: Record<string, DeityDef>;
  export const DOMAINS_REGISTRY: Record<string, DomainDef>;
  export const getDeitiesForAlignment: (alignment: string) => DeityDef[];
  export const getDeity: (deityId: string) => DeityDef | null;
  export const isAlignmentWithinOneStep: (clericAlign: string, deityAlign: string) => boolean;
  export const checkPrerequisites: (...args: unknown[]) => { met: boolean; details: Array<{ desc: string; met: boolean }>; unmetDescs?: string[]; missing?: string[] };
  export const validatePrestigeClassPrereqs: (pc: PC, classKey: string) => { success: boolean; metDetails: Array<Record<string, unknown>> };
  export const isOnlySpecialTextUnmet: (validation: { success: boolean; metDetails: Array<Record<string, unknown>> }) => boolean;
  export const getPrestigeClassFeatures: (pc: PC, classKey: string) => Record<string, unknown>;
  export const getPrestigeClassAblMod: (stat: StatVal) => number;
  export const getSneakAttackDiceFromPrestigeClasses: (pc: PC) => number;
  export const calculateEquippedItemEffects: (pc: PC) => Record<string, unknown>;
  export const getItemStackingBreakdown: (pc: PC) => Array<{
    itemIdx?: number;
    itemName?: string;
    source?: string;
    target?: string;
    bonusType?: string;
    value?: number;
    isActive?: boolean;
    suppressed?: boolean;
    [key: string]: unknown;
  }>;
  export const getAvailableEquipmentBuffs: (pc: PC) => Array<Record<string, unknown>>;
  export type RulebookSourceId = 'phb' | 'dmg' | 'phb2' | 'ca' | 'cs' | 'moe';
  export type RulebookSourceDef = { id: RulebookSourceId; label: string; shortLabel: string; required: boolean };
  export const RULEBOOK_SOURCES: RulebookSourceDef[];
  export const ALL_CHARACTER_SOURCES: RulebookSourceId[];
  export const normalizeSourceCode: (rawSource?: string | null) => RulebookSourceId;
  export const ensureValidAllowedSources: (sources?: unknown) => RulebookSourceId[];
  export const hasConfiguredAllowedSources: (pc: PC) => boolean;
  export const resolveAllowedSources: (pc: PC) => RulebookSourceId[];
  export const isSourceAllowed: (rawSource: string | undefined | null, allowedSources?: string[]) => boolean;
  export const getAlchemistSavantLevel: (pc: PC) => number;
  export const isAlchemistSavant: (pc: PC) => boolean;
  export const createDefaultAlchemistComponents: () => import('./combat').AlchemistComponentsState;
  export const checkSpellComponentAvailability: (
    pc: PC,
    spellKey: string,
    spell?: SpellDef | null
  ) => { ready: boolean; missingReason: string | null; entry: import('./combat').AlchemistComponentEntry | null };
  export const consumeSpellReagents: (
    pc: PC,
    spellKey: string
  ) => { ok: boolean; missing: Array<{ id: string; name: string; costGp: number; kind: string }>; consumed: Array<{ id: string; name: string; costGp: number; kind: string }> };
  export const getItemSetRegistry: (pc: PC) => Record<string, { id: string; name: string; description?: string; totalPieces?: number; items?: unknown[]; bonuses: ItemSetBonus[]; [key: string]: unknown }>;
  export const calculateItemSetBonuses: (pc: PC) => ItemSetSummary;
  export const PRESTIGE_CLASSES_REGISTRY: Record<string, Record<string, unknown>>;
  export const AssassinRules: Record<string, unknown>;
  export const ArcaneTricksterRules: Record<string, unknown>;
  export const ShadowbaneInquisitorRules: Record<string, unknown>;
  export const BattleTricksterRules: Record<string, unknown>;
  export const SpellwarpSniperRules: Record<string, unknown>;
  export const EldritchKnightRules: Record<string, unknown>;
  export const SORCERER_KNOWN_TABLE: Record<number, number[]>;
  export const BARD_KNOWN_TABLE: Record<number, number[]>;
  export const ASSASSIN_KNOWN_TABLE: Record<number, number[]>;
  export const getSpellSaveDC: (pc: PC, spell: SpellDef, level?: number, preferredClass?: string | null) => number;
  export const getCasterAbilityModForClass: (pc: PC, classType: string) => number;
  export const getEffectiveCasterLevel: (pc: PC, classType: string) => number;
  export const getMaxSpellLevel: (classType: string, casterLevel: number) => number;
  export const calculateMaxSpellSlots: (pc: PC, classType: string, casterLevel: number) => number[];
  export const checkSpellKnownLimit: (pc: PC, spell: SpellDef, findSpellFn: (k: string) => SpellDef | null) => { success: boolean; error?: string };
  export interface WizardBudget {
    wizCL: number;
    maxFromLevelUps: number;
    currentNonCantrip: number;
    currentCantrips: number;
    totalLearned: number;
    atCap: boolean;
    overCap: boolean;
    perLevelCaps: Record<number, number>;
    perLevelUsed: Record<number, number>;
    anyLevelOverCap: boolean;
    isLevelOverCap: (level: number) => boolean;
    isLevelAtCap: (level: number) => boolean;
    canAddSpell: (level: number) => { allowed: boolean; reason?: string };
  }
  export const computeWizardBudget: (pc: PC, resolvedLearnedSpells: SpellDef[]) => WizardBudget;
}

declare module '*js/rules.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  type SpellDef = Partial<import('./combat').SpellDefinition>;
  type ClassInfo = {
    key: string;
    name: string;
    hitDie?: number;
    hd?: number;
    bab?: string;
    skillBase?: number;
    saves?: { fort?: string; ref?: string; wil?: string; will?: string; [key: string]: unknown };
    [key: string]: unknown;
  };
  type ClassProfileDef = { fort?: string; ref?: string; wil?: string; bab?: string; hitDie?: number; skillBase?: number; [key: string]: unknown };

  export const CombatRules: {
    CLASSES: ClassInfo[];
    CLASSES_LIST: ClassInfo[];
    CLASS_PROFILES: Record<string, ClassProfileDef>;
    CLASS_SKILLS?: Record<string, string[]>;
    isClassSkill: (skillKey: string, pc: PC) => boolean;
    isClassSkillForClass: (skillKey: string, classType: string, dragonTotem?: string | null) => boolean;
    getPCMaxRanks: (skillKey: string, pc: PC) => number;
    calculateTotalSkillPoints: (pc: PC) => number;
    calculateSpentSkillPoints: (pc: PC) => number;
    calculateMaxSpellSlots: (pc: PC) => Record<number, number>;
    calculateSave: (progressionType: string | undefined, level: number) => number;
    calculateBab: (progressionType: string | undefined, level: number) => number;
    getEffectiveCasterLevel: (pc: PC, classType: string, spell?: SpellDef) => number;
    validatePrestigeClassPrereqs: (pc: PC, prcKey: string) => { success: boolean; metDetails?: Array<Record<string, unknown>>; [key: string]: unknown };
    isOnlySpecialTextUnmet: (res: { metDetails?: Array<Record<string, unknown>> }) => boolean;
    checkSpellKnownLimit: (pc: PC, spell: SpellDef, findSpellFn: (k: string) => SpellDef | null) => { success: boolean; message?: string };
    validateSpellLearnEligibility: (pc: PC, spell: SpellDef, findSpellFn: (k: string) => SpellDef | null) => { allowed: boolean; title?: string; reason?: string };
    [key: string]: unknown;
  };
  export const getAllCompendiumSpells: (pc?: PC) => SpellDef[];
  export const getSpellSaveDC: (pc: PC, spell: SpellDef, level?: number, preferredClass?: string | null) => number;
  export const getCasterAbilityModForClass: (pc: PC, classType: string) => number;
  export const getEffectiveCasterLevel: (pc: PC, classType: string) => number;
  export const getMaxSpellLevel: (classType: string, casterLevel: number) => number;
  export const checkSpellKnownLimit: (pc: PC, spell: SpellDef, findSpellFn: (k: string) => SpellDef | null) => { success: boolean; error?: string };
  export const validateSpellLearnEligibility: (pc: PC, spell: SpellDef, findSpellFn: (k: string) => SpellDef | null) => { allowed: boolean; title?: string; reason?: string };
  export const getSpellClassLevels: (spell: SpellDef) => Array<{ class: string; level: number }>;
  export const isWizardProhibitedSchool: (spell: SpellDef, pc: PC) => boolean;
  export const CLASSES: Array<Record<string, unknown>>;
  export const SORCERER_KNOWN_TABLE: Record<number, number[]>;
  export const BARD_KNOWN_TABLE: Record<number, number[]>;
  export const ASSASSIN_TABLE: Array<Record<string, unknown>>;
  export const ASSASSIN_KNOWN_TABLE: Array<Record<string, unknown>>;
  export const computeWizardBudget: (pc: PC, resolvedLearnedSpells: SpellDef[]) => Record<string, unknown>;
  export const getDomain: (domainId: string) => Record<string, unknown> | null;
  export const getSpellDomains: (spellKey: string) => Array<{ domainId: string; domainName: string; level: number }>;
  export const isDomainSpellForPC: (spellKey: string, pc: PC) => boolean;
  export const getPCDomains: (pc: PC) => string[];
  export const getDomainSpellsForPC: (pc: PC, maxSpellLevel?: number) => Array<{ spellId: string; domainId: string; level: number }>;
}

declare module '@core/rules/AttackEngine.js' {
  type PC = Partial<import('./combat').Combatant>;
  type WeaponType = Partial<import('./combat').Weapon>;
  export interface AttackSequenceItem {
    atkTotal: number;
    dmgTotal: number;
    critRange?: number;
    critMult?: number;
    damageDice?: string;
    atkBreakdown?: Array<{ label: string; value: number }>;
    dmgBreakdown?: Array<{ label: string; value: number }>;
    extraDamage?: Array<{ dice: string; type: string; [key: string]: unknown }>;
    [key: string]: unknown;
  }
  export interface DamageRollResult {
    rolls?: number[];
    total?: number;
    formula?: string;
    damageType?: string;
    [key: string]: unknown;
  }
  export const AttackEngine: {
    calculateAttackSequence: (pc: PC, weapon: WeaponType, isFullAttack?: boolean, options?: Record<string, unknown>, allCombatants?: PC[]) => AttackSequenceItem[];
    rollAttack: (pc: PC, weapon: WeaponType, options?: Record<string, unknown>) => Record<string, unknown>;
    rollDamage: (pc: PC, weapon: WeaponType, options?: Record<string, unknown>) => DamageRollResult;
    [key: string]: unknown;
  };
}

declare module '@core/rules/SpellRules.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  export const cleanProhibitedSpells: (pc: PC) => string[];
}

declare module '*js/rules/RulesSpells.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  type SpellDef = Partial<import('./combat').SpellDefinition>;
  type DomainDef = {
    id: string;
    name: string;
    desc?: string;
    grantedPower?: { name?: string; desc: string; [key: string]: unknown };
    spells: Record<number | string, string>;
    [key: string]: unknown;
  };
  export const getSpellSaveDC: (pc: PC, spell: SpellDef, level?: number, preferredClass?: string | null) => number;
  export const getCasterAbilityModForClass: (pc: PC, classType: string) => number;
  export const getEffectiveCasterLevel: (pc: PC, classType: string) => number;
  export const getMaxSpellLevel: (classType: string, casterLevel: number) => number;
  export const calculateMaxSpellSlots: (pc: PC, classType: string, casterLevel: number) => number[];
  export const checkSpellKnownLimit: (pc: PC, spell: SpellDef, findSpellFn: (k: string) => SpellDef | null) => { success: boolean; error?: string };
  export const isSpellEligibleForPC: (spell: SpellDef, pc: PC) => boolean;
  export const getEligibleSpellLevelsForPC: (pc: PC) => number[];
  export const validateSpellLearnEligibility: (pc: PC, spell: SpellDef, findSpellFn: (k: string) => SpellDef | null) => { allowed: boolean; title?: string; reason?: string };
  export const getSpellClassLevels: (spell: SpellDef) => Array<{ class: string; level: number }>;
  export const isWizardProhibitedSchool: (spell: SpellDef, pc: PC) => boolean;
  export const computeWizardBudget: (pc: PC, resolvedLearnedSpells: SpellDef[]) => Record<string, unknown>;
  export const getDomain: (domainId: string) => DomainDef | null;
  export const getSpellDomains: (spellKey: string) => Array<{ domainId: string; domainName: string; level: number }>;
  export const isDomainSpellForPC: (spellKey: string, pc: PC) => boolean;
  export const getPCDomains: (pc: PC) => string[];
  export const getDomainSpellsForPC: (pc: PC, maxSpellLevel?: number) => Array<{ spellId: string; domainId: string; level: number }>;
}

declare module '@core/rules/SpellSlotCalculator.js' {
  type PC = Partial<import('./combat').Combatant>;
  type SpellDef = Partial<import('./combat').SpellDefinition>;
  export const SpellSlotCalculator: {
    calculateSpellSlots: (pc: PC) => Record<number, number>;
    countPreparedDomainSpellsAtLevel: (pc: PC, level: number) => number;
    countPreparedSpellsAtLevel: (pc: PC, level: number) => number;
    getAdjustedSpellLevel: (spell: SpellDef, metamagic: string[], pc?: PC) => number;
    [key: string]: unknown;
  };
}

declare module '@core/spells.js' {
  type PC = Partial<import('./combat').Combatant>;
  type SpellDef = import('./combat').SpellDefinition;
  export const CombatSpells: {
    REGISTRY: Record<string, SpellDef>;
    loadSpells: () => Promise<boolean>;
    [key: string]: unknown;
  };
  export const SpellsRegistry: Record<string, SpellDef>;
  export const getSpellById: (id: string) => SpellDef | null;
  export const getSpellSchoolCode: (schoolStr?: string, id?: string, name?: string) => string | null;
  export const getSchoolCodeFromInput: (inputStr?: string) => string | null;
  export const getSchoolLabel: (code: string) => string;
  export const findSpell: (pc: PC, key: string) => SpellDef | null;
}

declare module '@core/rules/classValidation.js' {
  type PC = Partial<import('./combat').Combatant>;
  export const validatePrestigeClassPrereqs: (pc: PC, classKey: string) => { success: boolean; metDetails: Array<Record<string, unknown>> };
  export const isOnlySpecialTextUnmet: (validation: { success: boolean; metDetails: Array<Record<string, unknown>> }) => boolean;
}

declare module '@core/rules/prestigeClassEngine.js' {
  type PC = Partial<import('./combat').Combatant>;
  type StatVal = import('./combat').StatValue;
  export const PrestigeClassEngine: Record<string, unknown>;
  export const getPrestigeClassFeatures: (pc: PC, classKey: string) => Record<string, unknown>;
  export const getAblMod: (stat: StatVal) => number;
  export const getSneakAttackDiceFromPrestigeClasses: (pc: PC) => number;
}

declare module '*js/rules/prestigeClassEngine.js' {
  type PC = Partial<import('./combat').Combatant>;
  type StatVal = import('./combat').StatValue;
  export const PrestigeClassEngine: Record<string, unknown>;
  export const getPrestigeClassFeatures: (pc: PC, classKey: string) => Record<string, unknown>;
  export const getAblMod: (stat: StatVal) => number;
  export const getSneakAttackDiceFromPrestigeClasses: (pc: PC) => number;
}

declare module '@core/rules/CompanionRules.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  export interface CompanionAttackDef {
    name: string;
    bonus: number;
    damage: string;
    note?: string;
    [key: string]: unknown;
  }
  export interface CompanionStatsDef {
    name?: string;
    hd: number;
    hp: number;
    maxHP?: number;
    ac: number;
    bw?: number;
    init?: number;
    speed: string | number;
    bab: number;
    fort: number;
    ref: number;
    will: number;
    str: number;
    dex: number;
    con: number;
    int: number;
    wis: number;
    cha: number;
    naturalArmor?: number;
    tricks?: number;
    specials?: string;
    specialQualities?: string;
    attack?: string;
    attacks: CompanionAttackDef[];
    [key: string]: unknown;
  }
  export const CompanionRules: {
    calculateEffectiveDruidLevel: (pc: PC) => number;
    getCompanionBaseStats: (type: string, level?: number) => CompanionStatsDef | null;
    [key: string]: unknown;
  };
}

declare module '@core/rules/FamiliarRules.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  export interface FamiliarStatsDef {
    name?: string;
    hp?: number;
    maxHP?: number;
    ac: number;
    bw?: number;
    init?: number;
    naturalArmor: number;
    speed: string | number;
    int: number;
    str: number;
    dex: number;
    con: number;
    wis: number;
    cha: number;
    specials?: string;
    specialQualities?: string;
    skillBonus?: string;
    bonus?: string;
    attack?: string;
    attacks?: FamiliarAttackDef[];
    [key: string]: unknown;
  }
  export interface FamiliarAttackDef {
    name: string;
    bonus: number;
    damage: string;
    note?: string;
    [key: string]: unknown;
  }
  export const FamiliarRules: {
    calculateEffectiveFamiliarLevel: (pc: PC) => number;
    getFamiliarBaseStats: (type: string, levelOrPc?: number | PC) => FamiliarStatsDef | null;
    getFamiliarAttacks: (type: string, masterBab: number, str: number, dex: number) => FamiliarAttackDef[];
    [key: string]: unknown;
  };
}

declare module '@core/rules/classes/RogueRules.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  export const RogueRules: {
    cleanup: (pc: PC) => void;
    recalculateDailyAbilities: (pc: PC, level: number) => void;
    getSneakAttackDiceCount: (level: number) => number;
  };
}

declare module '*js/rules/classes/RogueRules.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  export const RogueRules: {
    cleanup: (pc: PC) => void;
    recalculateDailyAbilities: (pc: PC, level: number) => void;
    getSneakAttackDiceCount: (level: number) => number;
  };
}

declare module '@core/rules/RulesFeats.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  type FeatDef = Partial<import('./combat').FeatDefinition>;
  type Feat = import('./combat').Feat;
  export const checkPrerequisites: (feat: FeatDef, pc: PC) => { met: boolean; details: Array<{ desc: string; met: boolean }>; unmetDescs?: string[]; missing?: string[] };
  export const calculateMaxFeats: (pc: PC) => number;
  export const validateFeatsAssignment: (pc: PC, featsList: Feat[]) => { valid: boolean; errors?: string[]; [key: string]: unknown };
}

declare module '@core/rules/RulesData.js' {
  export interface ClassProfileDef {
    fort?: string;
    ref?: string;
    wil?: string;
    bab?: string;
    hitDie?: number;
    skillBase?: number;
    [key: string]: unknown;
  }
  export const CONDITIONS: Array<Record<string, unknown>>;
  export const CLASSES: Array<{
    key: string;
    name: string;
    hitDie?: number;
    hd?: number;
    bab?: string;
    skillBase?: number;
    saves?: { fort?: string; ref?: string; wil?: string; will?: string; [key: string]: unknown };
    [key: string]: unknown;
  }>;
  export const CLASSES_LIST: Array<{
    key: string;
    name: string;
    hitDie?: number;
    hd?: number;
    bab?: string;
    skillBase?: number;
    saves?: { fort?: string; ref?: string; wil?: string; will?: string; [key: string]: unknown };
    [key: string]: unknown;
  }>;
  export const CLASS_SKILLS: Record<string, string[]>;
  export const CLASS_PROFILES: Record<string, ClassProfileDef>;
  export const CLASS_BASE_SKILLS: Record<string, number>;
  export const WIZ_CLER_DRU_TABLE: Array<Record<string, unknown>>;
  export const SORCERER_TABLE: Array<Record<string, unknown>>;
  export const BARD_TABLE: Array<Record<string, unknown>>;
  export const PALADIN_RANGER_TABLE: Array<Record<string, unknown>>;
  export const SORCERER_KNOWN_TABLE: Record<number, number[]>;
  export const BARD_KNOWN_TABLE: Record<number, number[]>;
  export const ASSASSIN_TABLE: Array<Record<string, unknown>>;
  export const ASSASSIN_KNOWN_TABLE: Record<number, number[]>;
  export interface DragonTotemDef {
    id: string;
    name: string;
    alignments: string[];
    energy: string;
    shape: string;
    breathName: string;
    breathDesc: string;
    skills: string[];
    adaptation: string;
    adaptationType: string;
    adaptationDesc: string;
  }
  export const DRAGON_TOTEMS: Record<string, DragonTotemDef>;
  export const isTotemAllowedForAlignment: (totemKey: string, alignment: string) => boolean;
}

declare module '*js/rules/RulesData.js' {
  export interface ClassProfileDef {
    fort?: string;
    ref?: string;
    wil?: string;
    bab?: string;
    hitDie?: number;
    skillBase?: number;
    [key: string]: unknown;
  }
  export const CONDITIONS: Array<Record<string, unknown>>;
  export const CLASSES: Array<{
    key: string;
    name: string;
    hitDie?: number;
    hd?: number;
    bab?: string;
    skillBase?: number;
    saves?: { fort?: string; ref?: string; wil?: string; will?: string; [key: string]: unknown };
    [key: string]: unknown;
  }>;
  export const CLASSES_LIST: Array<{
    key: string;
    name: string;
    hitDie?: number;
    hd?: number;
    bab?: string;
    skillBase?: number;
    saves?: { fort?: string; ref?: string; wil?: string; will?: string; [key: string]: unknown };
    [key: string]: unknown;
  }>;
  export const CLASS_SKILLS: Record<string, string[]>;
  export const CLASS_PROFILES: Record<string, ClassProfileDef>;
  export const CLASS_BASE_SKILLS: Record<string, number>;
  export const WIZ_CLER_DRU_TABLE: Array<Record<string, unknown>>;
  export const SORCERER_TABLE: Array<Record<string, unknown>>;
  export const BARD_TABLE: Array<Record<string, unknown>>;
  export const PALADIN_RANGER_TABLE: Array<Record<string, unknown>>;
  export const SORCERER_KNOWN_TABLE: Record<number, number[]>;
  export const BARD_KNOWN_TABLE: Record<number, number[]>;
  export const ASSASSIN_TABLE: Array<Record<string, unknown>>;
  export const ASSASSIN_KNOWN_TABLE: Record<number, number[]>;
}

declare module '@core/rules/data/dragonTotems.js' {
  export interface DragonTotemDef {
    id: string;
    name: string;
    alignments: string[];
    energy: string;
    shape: string;
    breathName: string;
    breathDesc: string;
    skills: string[];
    adaptation: string;
    adaptationType: string;
    adaptationDesc: string;
  }
  export const DRAGON_TOTEMS: Record<string, DragonTotemDef>;
  export const isTotemAllowedForAlignment: (totemKey: string, alignment: string) => boolean;
}

declare module '*js/rules/data/dragonTotems.js' {
  export interface DragonTotemDef {
    id: string;
    name: string;
    alignments: string[];
    energy: string;
    shape: string;
    breathName: string;
    breathDesc: string;
    skills: string[];
    adaptation: string;
    adaptationType: string;
    adaptationDesc: string;
  }
  export const DRAGON_TOTEMS: Record<string, DragonTotemDef>;
  export const isTotemAllowedForAlignment: (totemKey: string, alignment: string) => boolean;
}

declare module '*/dragonTotems.js' {
  export interface DragonTotemDef {
    id: string;
    name: string;
    alignments: string[];
    energy: string;
    shape: string;
    breathName: string;
    breathDesc: string;
    skills: string[];
    adaptation: string;
    adaptationType: string;
    adaptationDesc: string;
  }
  export const DRAGON_TOTEMS: Record<string, DragonTotemDef>;
  export const isTotemAllowedForAlignment: (totemKey: string, alignment: string) => boolean;
}

declare module '@core/rules/BuffRules.js' {
  type PC = Partial<import('./combat').Combatant>;
  type Buff = Partial<import('./combat').ActiveBuff>;
  export interface BuffConflictInfo {
    hasConflict: boolean;
    existingBuff?: Record<string, unknown>;
    activeValue: number;
    newValue: number;
    bonusType?: string;
    target?: string;
    [key: string]: unknown;
  }
  export function translateTarget(target: string): string;
  export function translateType(type: string): string;
  export function resolveSpellEffectValue(formula: string, casterLevel: number, defaultValue?: number): number;
  export function calculateDurationRounds(durationStr: string, casterLevel: number): number | null;
  export function checkBuffConflict(pc: PC, spellKey?: string | null, customEffects?: Array<Record<string, unknown>>): BuffConflictInfo;
  export function isBuffEligible(pc: PC, key: string, isClass: boolean): boolean;
  export function isBuffSuppressed(pc: PC, buff: Buff): boolean;
  export function activateBuffByKey(pc: PC, key: string, isClass: boolean, dialogs?: Record<string, unknown>): void;
}

declare module '*BuffRules.js' {
  type PC = Partial<import('./combat').Combatant>;
  type Buff = Partial<import('./combat').ActiveBuff>;
  export interface BuffConflictInfo {
    hasConflict: boolean;
    existingBuff?: Record<string, unknown>;
    activeValue: number;
    newValue: number;
    bonusType?: string;
    target?: string;
    [key: string]: unknown;
  }
  export function translateTarget(target: string): string;
  export function translateType(type: string): string;
  export function resolveSpellEffectValue(formula: string, casterLevel: number, defaultValue?: number): number;
  export function calculateDurationRounds(durationStr: string, casterLevel: number): number | null;
  export function checkBuffConflict(pc: PC, spellKey?: string | null, customEffects?: Array<Record<string, unknown>>): BuffConflictInfo;
  export function isBuffEligible(pc: PC, key: string, isClass: boolean): boolean;
  export function isBuffSuppressed(pc: PC, buff: Buff): boolean;
  export function activateBuffByKey(pc: PC, key: string, isClass: boolean, dialogs?: Record<string, unknown>): void;
}

declare module '@core/rules/EncounterRules.js' {
  type PC = Partial<import('./combat').Combatant>;
  export function parseCR(cr: string | number): number;
  export function formatCR(val: number): string;
  export function calculatePartyMetrics(combatants: PC[]): { partySize: number; apl: number };
  export function calculateEncounterLevel(entries: Array<{ cr: string | number; count: number }>): number;
  export function getEncounterDifficulty(el: number, apl: number): { label: string; color: string };
  export function getMonsterXPForAPL(cr: string | number, apl: number): number;
  export function calculateEncounterSummary(
    entries: Array<{ cr: string | number; count: number }>,
    partySize?: number,
    apl?: number
  ): {
    el: number;
    elLabel: string;
    difficulty: { label: string; color: string };
    totalMonsters: number;
    totalXP: number;
    xpPerPlayer: number;
  };
}
