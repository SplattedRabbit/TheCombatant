/**
 * @module    rules
 * @summary   Facade for D&D 3.5e rules engine. Re-exports constants and functions from modular sub-files.
 * @exports   CombatRules, getAllCompendiumSpells, isSpellEligibleForPC, getEligibleSpellLevelsForPC, checkPrerequisites, validatePrestigeClassPrereqs, getPrestigeClassFeatures
 */


import {
  CONDITIONS,
  CLASSES,
  CLASS_SKILLS,
  CLASS_PROFILES,
  CLASS_BASE_SKILLS,
  WIZ_CLER_DRU_TABLE,
  SORCERER_TABLE,
  BARD_TABLE,
  PALADIN_RANGER_TABLE,
  SORCERER_KNOWN_TABLE,
  BARD_KNOWN_TABLE,
  ASSASSIN_TABLE,
  ASSASSIN_KNOWN_TABLE,
  DRAGON_TOTEMS,
  isTotemAllowedForAlignment
} from './rules/RulesData.js';



import {
  calculateBab,
  calculateSave
} from './rules/RulesMath.js';

import {
  isClassSkill,
  isClassSkillForClass,
  getPCMaxRanks,
  calculateTotalSkillPoints,
  calculateSpentSkillPoints,
  getMaxSkillTricksLimit,
  checkSkillTrickPrerequisites,
  getItemModForSkill
} from './rules/RulesSkills.js';

import {
  getEffectiveCasterLevel,
  getMaxSpellLevel,
  calculateMaxSpellSlots,
  checkSpellKnownLimit,
  isSpellEligibleForPC,
  getEligibleSpellLevelsForPC,
  validateSpellLearnEligibility,
  getSpellClassLevels,
  isWizardProhibitedSchool,
  computeWizardBudget,
  getDomain,
  getSpellDomains,
  isDomainSpellForPC,
  getPCDomains,
  getDomainSpellsForPC,
  getCasterAbilityModForClass,
  getSpellSaveDC
} from './rules/RulesSpells.js';

import {
  DEITIES_REGISTRY,
  getDeitiesForAlignment,
  getDeity,
  isAlignmentWithinOneStep
} from './data/deities-data.js';

import {
  DOMAINS_REGISTRY
} from './data/domains-data.js';

import {
  calculateMaxFeats,
  validateFeatsAssignment
} from './rules/RulesFeats.js';

import {
  validatePrestigeClassPrereqs,
  isOnlySpecialTextUnmet
} from './rules/classValidation.js';

import {
  getPrestigeClassFeatures,
  getSneakAttackDiceFromPrestigeClasses
} from './rules/prestigeClassEngine.js';

import {
  PRESTIGE_CLASSES_REGISTRY
} from './data/prestigeClasses-data.js';

import {
  calculateEquippedItemEffects,
  getItemStackingBreakdown,
  getAvailableEquipmentBuffs,
  getItemSetRegistry,
  calculateItemSetBonuses
} from './rules/RulesItems.js';

export const CombatRules = {
  CONDITIONS,
  CLASSES,
  CLASS_SKILLS,
  CLASS_PROFILES,
  CLASS_BASE_SKILLS,
  WIZ_CLER_DRU_TABLE,
  SORCERER_TABLE,
  BARD_TABLE,
  PALADIN_RANGER_TABLE,
  SORCERER_KNOWN_TABLE,
  BARD_KNOWN_TABLE,
  ASSASSIN_TABLE,
  ASSASSIN_KNOWN_TABLE,
  DRAGON_TOTEMS,
  isTotemAllowedForAlignment,
  calculateBab,
  calculateSave,
  isClassSkill,
  isClassSkillForClass,
  getPCMaxRanks,
  calculateTotalSkillPoints,
  calculateSpentSkillPoints,
  getMaxSkillTricksLimit,
  checkSkillTrickPrerequisites,
  getItemModForSkill,
  getEffectiveCasterLevel,
  getMaxSpellLevel,
  calculateMaxSpellSlots,
  checkSpellKnownLimit,
  isSpellEligibleForPC,
  getEligibleSpellLevelsForPC,
  validateSpellLearnEligibility,
  getSpellClassLevels,
  isWizardProhibitedSchool,
  computeWizardBudget,
  getDomain,
  getSpellDomains,
  isDomainSpellForPC,
  DEITIES_REGISTRY,
  DOMAINS_REGISTRY,
  getDeitiesForAlignment,
  getDeity,
  isAlignmentWithinOneStep,
  calculateMaxFeats,
  validateFeatsAssignment,
  validatePrestigeClassPrereqs,
  isOnlySpecialTextUnmet,
  getPrestigeClassFeatures,
  getSneakAttackDiceFromPrestigeClasses,
  calculateEquippedItemEffects,
  getItemStackingBreakdown,
  getAvailableEquipmentBuffs,
  getItemSetRegistry,
  calculateItemSetBonuses,
  PRESTIGE_CLASSES_REGISTRY
};

export {
  SORCERER_KNOWN_TABLE,
  BARD_KNOWN_TABLE,
  ASSASSIN_TABLE,
  ASSASSIN_KNOWN_TABLE
} from './rules/RulesData.js';

export {
  calculateEquippedItemEffects,
  getItemStackingBreakdown,
  getAvailableEquipmentBuffs,
  getItemSetRegistry,
  calculateItemSetBonuses
} from './rules/RulesItems.js';

export {
  getAllCompendiumSpells,
  calculateMaxSpellSlots,
  isSpellEligibleForPC,
  getEligibleSpellLevelsForPC,
  validateSpellLearnEligibility,
  getSpellClassLevels,
  isWizardProhibitedSchool,
  getDomain,
  getSpellDomains,
  isDomainSpellForPC,
  getPCDomains,
  getDomainSpellsForPC,
  getCasterAbilityModForClass,
  getSpellSaveDC,
  getEffectiveCasterLevel,
  getMaxSpellLevel,
  checkSpellKnownLimit,
  computeWizardBudget
} from './rules/RulesSpells.js';

export {
  DEITIES_REGISTRY,
  getDeitiesForAlignment,
  getDeity,
  isAlignmentWithinOneStep
} from './data/deities-data.js';

export {
  DOMAINS_REGISTRY
} from './data/domains-data.js';

export {
  checkPrerequisites
} from './rules/RulesFeats.js';

export {
  validatePrestigeClassPrereqs,
  isOnlySpecialTextUnmet
} from './rules/classValidation.js';

export {
  getPrestigeClassFeatures,
  getAblMod as getPrestigeClassAblMod,
  getSneakAttackDiceFromPrestigeClasses
} from './rules/prestigeClassEngine.js';

export {
  PRESTIGE_CLASSES_REGISTRY
} from './data/prestigeClasses-data.js';

export { AssassinRules } from './rules/classes/AssassinRules.js';
export { ArcaneTricksterRules } from './rules/classes/ArcaneTricksterRules.js';
export { ShadowbaneInquisitorRules } from './rules/classes/ShadowbaneInquisitorRules.js';
export { BattleTricksterRules } from './rules/classes/BattleTricksterRules.js';
export { SpellwarpSniperRules } from './rules/classes/SpellwarpSniperRules.js';
export { EldritchKnightRules } from './rules/classes/EldritchKnightRules.js';
export { getItemModForSkill } from './rules/RulesSkills.js';

export {
  RULEBOOK_SOURCES,
  ALL_CHARACTER_SOURCES,
  normalizeSourceCode,
  ensureValidAllowedSources,
  hasConfiguredAllowedSources,
  resolveAllowedSources,
  isSourceAllowed
} from './rules/sourceRegistry.js';

export {
  getAlchemistSavantLevel,
  isAlchemistSavant,
  createDefaultAlchemistComponents,
  checkSpellComponentAvailability,
  consumeSpellReagents
} from './rules/alchemistComponentRules.js';


