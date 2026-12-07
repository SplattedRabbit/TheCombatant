/**
 * @module    core-rules.d.ts
 * @summary   Ambient TypeScript module declarations for Rules & Spells (@core/rules*, @core/spells.js, *js/rules*).
 * @exports   Ambient module declarations for CombatRules, AttackEngine, SpellRules, BuffRules, EncounterRules, PrestigeClassEngine, RulesData
 * @notHere   State/Network, Models, Data registries, or UI dialog declarations (see core-state.d.ts, core-models.d.ts, core-data.d.ts, core-ui.d.ts)
 */

declare module '@core/rules.js' {
  export const CombatRules: any;
  export const getAllCompendiumSpells: (...args: any[]) => any[];
  export const isSpellEligibleForPC: (...args: any[]) => boolean;
  export const getEligibleSpellLevelsForPC: (...args: any[]) => number[];
  export const validateSpellLearnEligibility: (pc: any, spell: any, findSpellFn: (k: string) => any) => { allowed: boolean; title?: string; reason?: string };
  export const getSpellClassLevels: (spell: any) => Array<{ class: string; level: number }>;
  export const isWizardProhibitedSchool: (spell: any, pc: any) => boolean;
  export const getDomain: (domainId: string) => any;
  export const getSpellDomains: (spellKey: string) => Array<{ domainId: string; domainName: string; level: number }>;
  export const isDomainSpellForPC: (spellKey: string, pc: any) => boolean;
  export const getPCDomains: (pc: any) => string[];
  export const getDomainSpellsForPC: (pc: any, maxSpellLevel?: number) => Array<{ spellId: string; domainId: string; level: number }>;
  export const DEITIES_REGISTRY: Record<string, any>;
  export const DOMAINS_REGISTRY: Record<string, any>;
  export const getDeitiesForAlignment: (alignment: string) => any[];
  export const getDeity: (deityId: string) => any;
  export const isAlignmentWithinOneStep: (clericAlign: string, deityAlign: string) => boolean;
  export const checkPrerequisites: (...args: any[]) => any;
  export const validatePrestigeClassPrereqs: (...args: any[]) => any;
  export const isOnlySpecialTextUnmet: (validation: { success: boolean; metDetails: any[] }) => boolean;
  export const getPrestigeClassFeatures: (...args: any[]) => any;
  export const getPrestigeClassAblMod: (stat: any) => number;
  export const getSneakAttackDiceFromPrestigeClasses: (pc: any) => number;
  export const calculateEquippedItemEffects: (pc: any) => any;
  export const getItemStackingBreakdown: (pc: any) => any;
  export const getAvailableEquipmentBuffs: (pc: any) => any;
  export const calculateItemSetBonuses: (pc: any) => any;
  export const PRESTIGE_CLASSES_REGISTRY: Record<string, any>;
  export const AssassinRules: any;
  export const ArcaneTricksterRules: any;
  export const ShadowbaneInquisitorRules: any;
  export const BattleTricksterRules: any;
  export const SpellwarpSniperRules: any;
  export const EldritchKnightRules: any;
  export const SORCERER_KNOWN_TABLE: Record<number, number[]>;
  export const BARD_KNOWN_TABLE: Record<number, number[]>;
  export const ASSASSIN_KNOWN_TABLE: Record<number, number[]>;
  export const getSpellSaveDC: (pc: any, spell: any, level?: number, preferredClass?: string | null) => number;
  export const getCasterAbilityModForClass: (pc: any, classType: string) => number;
  export const getEffectiveCasterLevel: (pc: any, classType: string) => number;
  export const getMaxSpellLevel: (classType: string, casterLevel: number) => number;
  export const calculateMaxSpellSlots: (pc: any, classType: string, casterLevel: number) => number[];
  export const checkSpellKnownLimit: (pc: any, spell: any, findSpellFn: (k: string) => any) => { success: boolean; error?: string };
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
  export const computeWizardBudget: (pc: any, resolvedLearnedSpells: any[]) => WizardBudget;
}

declare module '*js/rules.js' {
  export const CombatRules: any;
  export const getAllCompendiumSpells: (pc?: any) => any[];
  export const getSpellSaveDC: (pc: any, spell: any, level?: number, preferredClass?: string | null) => number;
  export const getCasterAbilityModForClass: (pc: any, classType: string) => number;
  export const getEffectiveCasterLevel: (pc: any, classType: string) => number;
  export const getMaxSpellLevel: (classType: string, casterLevel: number) => number;
  export const checkSpellKnownLimit: (pc: any, spell: any, findSpellFn: (k: string) => any) => { success: boolean; error?: string };
  export const validateSpellLearnEligibility: (pc: any, spell: any, findSpellFn: (k: string) => any) => { allowed: boolean; title?: string; reason?: string };
  export const getSpellClassLevels: (spell: any) => Array<{ class: string; level: number }>;
  export const isWizardProhibitedSchool: (spell: any, pc: any) => boolean;
  export const CLASSES: any[];
  export const SORCERER_KNOWN_TABLE: Record<number, number[]>;
  export const BARD_KNOWN_TABLE: Record<number, number[]>;
  export const ASSASSIN_TABLE: any[];
  export const ASSASSIN_KNOWN_TABLE: any[];
  export const computeWizardBudget: (pc: any, resolvedLearnedSpells: any[]) => any;
  export const getDomain: (domainId: string) => any;
  export const getSpellDomains: (spellKey: string) => Array<{ domainId: string; domainName: string; level: number }>;
  export const isDomainSpellForPC: (spellKey: string, pc: any) => boolean;
  export const getPCDomains: (pc: any) => string[];
  export const getDomainSpellsForPC: (pc: any, maxSpellLevel?: number) => Array<{ spellId: string; domainId: string; level: number }>;
}

declare module '@core/rules/AttackEngine.js' {
  export const AttackEngine: {
    calculateAttackSequence: (pc: any, weapon: any, isFullAttack?: boolean, options?: any, allCombatants?: any[]) => any[];
    rollAttack: (pc: any, weapon: any, options?: any) => any;
    rollDamage: (pc: any, weapon: any, options?: any) => any;
    [key: string]: any;
  };
}

declare module '@core/rules/SpellRules.js' {
  export const cleanProhibitedSpells: (pc: any) => string[];
  export const calculateSpellDC: (...args: any[]) => number;
  export const calculateCasterLevel: (...args: any[]) => number;
}

declare module '*js/rules/RulesSpells.js' {
  export const getSpellSaveDC: (pc: any, spell: any, level?: number, preferredClass?: string | null) => number;
  export const getCasterAbilityModForClass: (pc: any, classType: string) => number;
  export const getEffectiveCasterLevel: (pc: any, classType: string) => number;
  export const getMaxSpellLevel: (classType: string, casterLevel: number) => number;
  export const calculateMaxSpellSlots: (pc: any, classType: string, casterLevel: number) => number[];
  export const checkSpellKnownLimit: (pc: any, spell: any, findSpellFn: (k: string) => any) => { success: boolean; error?: string };
  export const isSpellEligibleForPC: (pc: any, spell: any) => boolean;
  export const getEligibleSpellLevelsForPC: (pc: any) => number[];
  export const validateSpellLearnEligibility: (pc: any, spell: any, findSpellFn: (k: string) => any) => { allowed: boolean; title?: string; reason?: string };
  export const getSpellClassLevels: (spell: any) => Array<{ class: string; level: number }>;
  export const isWizardProhibitedSchool: (spell: any, pc: any) => boolean;
  export const computeWizardBudget: (pc: any, resolvedLearnedSpells: any[]) => any;
  export const getDomain: (domainId: string) => any;
  export const getSpellDomains: (spellKey: string) => Array<{ domainId: string; domainName: string; level: number }>;
  export const isDomainSpellForPC: (spellKey: string, pc: any) => boolean;
  export const getPCDomains: (pc: any) => string[];
  export const getDomainSpellsForPC: (pc: any, maxSpellLevel?: number) => Array<{ spellId: string; domainId: string; level: number }>;
}

declare module '@core/rules/SpellSlotCalculator.js' {
  export const SpellSlotCalculator: {
    calculateSpellSlots: (pc: any) => Record<number, number>;
    countPreparedDomainSpellsAtLevel: (pc: any, level: number) => number;
    countPreparedSpellsAtLevel: (pc: any, level: number) => number;
    getAdjustedSpellLevel: (spell: any, metamagic: any[], pc?: any) => number;
    [key: string]: any;
  };
}

declare module '@core/spells.js' {
  export const CombatSpells: {
    REGISTRY: Record<string, any>;
    loadSpells: () => Promise<boolean>;
    [key: string]: any;
  };
  export const SpellsRegistry: Record<string, any>;
  export const getSpellById: (id: string) => any;
  export const getSpellSchoolCode: (schoolStr?: string, id?: string, name?: string) => string | null;
  export const getSchoolCodeFromInput: (inputStr?: string) => string | null;
  export const getSchoolLabel: (code: string) => string;
  export const findSpell: (pc: any, key: string) => any;
}

declare module '@core/rules/classValidation.js' {
  export const validatePrestigeClassPrereqs: (pc: any, classKey: string) => { success: boolean; metDetails: any[] };
  export const isOnlySpecialTextUnmet: (validation: { success: boolean; metDetails: any[] }) => boolean;
}

declare module '@core/rules/prestigeClassEngine.js' {
  export const PrestigeClassEngine: any;
  export const getPrestigeClassFeatures: (pc: any, classKey: string) => Record<string, any>;
  export const getAblMod: (stat: any) => number;
  export const getSneakAttackDiceFromPrestigeClasses: (pc: any) => number;
}

declare module '*js/rules/prestigeClassEngine.js' {
  export const PrestigeClassEngine: any;
  export const getPrestigeClassFeatures: (pc: any, classKey: string) => Record<string, any>;
  export const getAblMod: (stat: any) => number;
  export const getSneakAttackDiceFromPrestigeClasses: (pc: any) => number;
}

declare module '@core/rules/CompanionRules.js' {
  export const CompanionRules: any;
}

declare module '@core/rules/FamiliarRules.js' {
  export const FamiliarRules: any;
}

declare module '@core/rules/classes/RogueRules.js' {
  export const RogueRules: any;
}

declare module '*js/rules/classes/RogueRules.js' {
  export const RogueRules: any;
}

declare module '@core/rules/RulesFeats.js' {
  export const checkPrerequisites: (feat: any, pc: any) => any;
  export const calculateMaxFeats: (...args: any[]) => any;
  export const validateFeatsAssignment: (...args: any[]) => any;
}

declare module '@core/rules/RulesData.js' {
  export const CONDITIONS: any[];
  export const CLASSES: any[];
  export const CLASSES_LIST: any[];
  export const CLASS_SKILLS: Record<string, string[]>;
  export const CLASS_PROFILES: Record<string, any>;
  export const CLASS_BASE_SKILLS: Record<string, number>;
  export const WIZ_CLER_DRU_TABLE: any[];
  export const SORCERER_TABLE: any[];
  export const BARD_TABLE: any[];
  export const PALADIN_RANGER_TABLE: any[];
  export const SORCERER_KNOWN_TABLE: any[];
  export const BARD_KNOWN_TABLE: any[];
  export const ASSASSIN_TABLE: any[];
  export const ASSASSIN_KNOWN_TABLE: any[];
  export interface DragonTotemDef {
    id: string;
    name: string;
    nameDe: string;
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
  export const CONDITIONS: any[];
  export const CLASSES: any[];
  export const CLASSES_LIST: any[];
  export const CLASS_SKILLS: Record<string, string[]>;
  export const CLASS_PROFILES: Record<string, any>;
  export const CLASS_BASE_SKILLS: Record<string, number>;
  export const WIZ_CLER_DRU_TABLE: any[];
  export const SORCERER_TABLE: any[];
  export const BARD_TABLE: any[];
  export const PALADIN_RANGER_TABLE: any[];
  export const SORCERER_KNOWN_TABLE: Record<number, number[]>;
  export const BARD_KNOWN_TABLE: Record<number, number[]>;
  export const ASSASSIN_TABLE: any[];
  export const ASSASSIN_KNOWN_TABLE: any[];
}

declare module '@core/rules/data/dragonTotems.js' {
  export interface DragonTotemDef {
    id: string;
    name: string;
    nameDe: string;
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
    nameDe: string;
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
    nameDe: string;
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
  export function translateTarget(target: string): string;
  export function translateType(type: string): string;
  export function resolveSpellEffectValue(formula: string, casterLevel: any, defaultValue?: any): any;
  export function calculateDurationRounds(durationStr: string, casterLevel: any): number | null;
  export function checkBuffConflict(pc: any, spellKey?: string | null, customEffects?: any): any;
  export function isBuffEligible(pc: any, key: string, isClass: boolean): boolean;
  export function isBuffSuppressed(pc: any, buff: any): boolean;
  export function activateBuffByKey(pc: any, key: string, isClass: boolean, dialogs?: any): void;
}

declare module '*BuffRules.js' {
  export function translateTarget(target: string): string;
  export function translateType(type: string): string;
  export function resolveSpellEffectValue(formula: string, casterLevel: any, defaultValue?: any): any;
  export function calculateDurationRounds(durationStr: string, casterLevel: any): number | null;
  export function checkBuffConflict(pc: any, spellKey?: string | null, customEffects?: any): any;
  export function isBuffEligible(pc: any, key: string, isClass: boolean): boolean;
  export function isBuffSuppressed(pc: any, buff: any): boolean;
  export function activateBuffByKey(pc: any, key: string, isClass: boolean, dialogs?: any): void;
}

declare module '@core/rules/EncounterRules.js' {
  export function parseCR(cr: string | number): number;
  export function formatCR(val: number): string;
  export function calculatePartyMetrics(combatants: any[]): { partySize: number; apl: number };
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
