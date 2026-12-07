/**
 * @module    RulesSpells
 * @summary   Spell slot lookups, eligibility checks, and known spell limits
 * @exports   getMaxSpellLevel, calculateMaxSpellSlots, checkSpellKnownLimit, getAllCompendiumSpells, isSpellEligibleForPC, getEligibleSpellLevelsForPC, getEffectiveCasterLevel
 */

import {
  WIZ_CLER_DRU_TABLE, SORCERER_TABLE, BARD_TABLE, PALADIN_RANGER_TABLE,
  ASSASSIN_TABLE, ASSASSIN_KNOWN_TABLE, SORCERER_KNOWN_TABLE, BARD_KNOWN_TABLE,
  DUSKBLADE_TABLE, BEGUILER_TABLE, CLASSES
} from './RulesData.js';
import { CombatSpells, getSpellSchoolCode, getSchoolCodeFromInput, getSchoolLabel } from '../spells.js';
import { getDomain, getSpellDomains, isDomainSpellForPC, getPCDomains, getDomainSpellsForPC } from '../data/domains-data.js';
import { getAblMod } from './RulesMath.js';

export function getSpellClassLevels(spell) {
  if (!spell) return [];
  if (Array.isArray(spell.classLevels) && spell.classLevels.length > 0) {
    return spell.classLevels;
  }
  if (Array.isArray(spell.classes) && spell.classes.length > 0) {
    const lvl = typeof spell.level === 'number' ? spell.level : 0;
    return spell.classes.map(cls => ({ class: cls, level: lvl }));
  }
  return [];
}

export function isWizardProhibitedSchool(spell, pc) {
  if (!pc?.classes?.some(c => c.classType === 'wizard') || !spell) return false;

  const schoolCode = getSpellSchoolCode(spell.school, spell.id, spell.nameDe || spell.nameEn);
  if (!schoolCode || schoolCode === 'univ') return false;

  const prob1 = getSchoolCodeFromInput(pc.wizardProhibited1);
  const prob2 = getSchoolCodeFromInput(pc.wizardProhibited2);
  return schoolCode === prob1 || schoolCode === prob2;
}

export function getEffectiveCasterLevel(pc, classType, spell = null) {
  if (!pc || !Array.isArray(pc.classes)) return 0;
  const baseClass = pc.classes.find(cls => cls.classType === classType);
  if (!baseClass) return 0;
  let effectiveLevel = baseClass.level;
  pc.classes.forEach(prcClass => {
    const clsDef = CLASSES.find(c => c.key === prcClass.classType);
    if (!clsDef || !clsDef.isPrestige || clsDef.spellcastingBonus === undefined || clsDef.spellcastingBonus === false) return;

    let isLinked = false;
    const links = pc.prestigeSpellLinks ? pc.prestigeSpellLinks[prcClass.classType] : null;

    if (links) {
      if (typeof links === 'string' && links === classType) {
        isLinked = true;
      } else if (typeof links === 'object' && links !== null && Object.values(links).includes(classType)) {
        isLinked = true;
      }
    } else {
      // Fallback for imported old characters: assume it progresses the requested classType
      const casters = pc.classes.filter(c => ['wizard', 'cleric', 'druid', 'sorcerer', 'bard', 'duskblade', 'beguiler'].includes(c.classType));
      if (casters.length === 1 && casters[0].classType === classType) {
        isLinked = true;
      } else if (classType === 'wizard' && casters.some(c => c.classType === 'wizard')) {
        isLinked = true;
      }
    }

    if (isLinked) {
      if (Array.isArray(clsDef.spellcastingBonus)) {
        const idx = Math.max(0, prcClass.level - 1);
        if (idx < clsDef.spellcastingBonus.length) {
          effectiveLevel += clsDef.spellcastingBonus[idx];
        } else {
          effectiveLevel += clsDef.spellcastingBonus[clsDef.spellcastingBonus.length - 1];
        }
      } else {
        effectiveLevel += prcClass.level;
      }
    }
  });

  // Apply Domain-specific Caster Level bonuses (e.g. Good, Healing domains)
  if (spell && classType === 'cleric' && Array.isArray(pc.clericDomains)) {
    const isHealingDomain = pc.clericDomains.includes('healing');
    const isGoodDomain = pc.clericDomains.includes('good');

    const isHealingSpell = spell.school && (spell.school.includes('(Healing)') || spell.school.includes('(healing)'));
    const isGoodSpell = (Array.isArray(spell.descriptors) && spell.descriptors.includes('Good')) || 
                        (spell.components && spell.components.includes('[Good]'));

    if (isHealingDomain && isHealingSpell) {
      effectiveLevel += 1;
    }
    if (isGoodDomain && isGoodSpell) {
      effectiveLevel += 1;
    }
  }

  return effectiveLevel;
}

/** Declarative caster class config: spell slot table + key casting ability. */
const CASTER_CLASS_CONFIG = {
  wizard:    { table: WIZ_CLER_DRU_TABLE,     keyAbility: 'int' },
  cleric:    { table: WIZ_CLER_DRU_TABLE,     keyAbility: 'wis' },
  druid:     { table: WIZ_CLER_DRU_TABLE,     keyAbility: 'wis' },
  sorcerer:  { table: SORCERER_TABLE,         keyAbility: 'cha' },
  bard:      { table: BARD_TABLE,             keyAbility: 'cha' },
  paladin:   { table: PALADIN_RANGER_TABLE,   keyAbility: 'wis' },
  ranger:    { table: PALADIN_RANGER_TABLE,   keyAbility: 'wis' },
  assassin:  { table: ASSASSIN_TABLE,         keyAbility: 'int' },
  duskblade: { table: DUSKBLADE_TABLE,        keyAbility: 'int' },
  beguiler:  { table: BEGUILER_TABLE,         keyAbility: 'int' }
};

export function getMaxSpellLevel(classType, classLevel) {
  const config = CASTER_CLASS_CONFIG[classType];
  if (!config) return -1;
  const slots = config.table[classLevel];
  return slots ? slots.length - 1 : -1;
}

export function calculateMaxSpellSlots(pc) {
  if (!Array.isArray(pc.classes) || pc.classes.length === 0) {
    return null;
  }

  const slots = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  let hasCaster = false;

  pc.classes.forEach(c => {
    const config = CASTER_CLASS_CONFIG[c.classType];
    if (!config) return; // Non-caster
    const { table, keyAbility } = config;

    hasCaster = true;
    const level = getEffectiveCasterLevel(pc, c.classType);

    for (let lvl = 0; lvl <= 9; lvl++) {
      const base = table[level]?.[lvl];
      if (base !== undefined) {
        let classSlots = base;

        // D&D 3.5e RAW: Bonus spell slots ONLY apply to spell levels 1-9 (not level 0 spells!)
        if (lvl > 0) {
          const scoreStat = pc[keyAbility];
          const score = scoreStat instanceof Object && typeof scoreStat.getValue === 'function' ? scoreStat.getValue() : (parseInt(scoreStat) || 10);
          if (score >= 10 + lvl) {
            const modifier = getAblMod(score);
            const bonus = (modifier - lvl >= 0) ? Math.ceil((modifier - lvl + 1) / 4) : 0;
            classSlots += bonus;
          }
        }

        // Specialist Wizard bonus (+1 slot per level) - also ONLY applies to spell levels 1-9
        const isSpecialist = Boolean(pc.wizardSpecialization && pc.wizardSpecialization !== 'none');
        if (c.classType === 'wizard' && isSpecialist && lvl > 0 && base > 0) {
          classSlots += 1;
        }



        slots[lvl] += classSlots;
      }
    }
  });

  return hasCaster ? slots : { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
}

function isSpellAllowedByUnlimitedClass(pc, spell) {
  const activeClasses = Array.isArray(pc?.classes) ? pc.classes : [];
  const classLevels = getSpellClassLevels(spell);

  const isClassMatch = activeClasses.some(c => {
    const cType = (c.classType || '').toLowerCase();
    if (!['wizard', 'cleric', 'druid', 'paladin', 'ranger'].includes(cType)) return false;
    if (['paladin', 'ranger'].includes(cType) && getEffectiveCasterLevel(pc, cType) < 4) return false;
    const clMatch = classLevels.find(cl => (cl.class || '').toLowerCase() === cType);
    if (!clMatch) return false;
    const maxLvl = getMaxSpellLevel(cType, getEffectiveCasterLevel(pc, cType));
    return clMatch.level <= maxLvl;
  });

  if (isClassMatch) return true;

  // D&D 3.5e RAW: Cleric Domain spells from chosen domains are also granted without counting toward spontaneous known limits
  const clericClass = activeClasses.find(c => (c.classType || '').toLowerCase() === 'cleric');
  if (clericClass) {
    const domains = getPCDomains(pc);
    if (domains.length > 0) {
      const clericMaxLvl = getMaxSpellLevel('cleric', getEffectiveCasterLevel(pc, 'cleric'));
      const spellId = spell.id || spell.spellKey;
      return domains.some(domId => {
        const dom = getDomain(domId);
        if (!dom) return false;
        for (const [lvlStr, sid] of Object.entries(dom.spells)) {
          if (sid === spellId && Number(lvlStr) <= clericMaxLvl) return true;
        }
        return false;
      });
    }
  }

  return false;
}

function countLearnedSpellsForClass(pc, classType, targetLevel, findSpellFn) {
  const learnedKeys = Array.isArray(pc?.learnedSpells) ? pc.learnedSpells : [];
  let count = 0;

  for (const key of learnedKeys) {
    const s = findSpellFn(key);
    if (!s) continue;
    if (isSpellAllowedByUnlimitedClass(pc, s)) continue;

    const match = getSpellClassLevels(s).find(cl => cl.class === classType && cl.level === targetLevel);
    if (match) count++;
  }

  return count;
}

export function checkSpellKnownLimit(pc, spell, findSpellFn) {
  if (!pc || !spell) return { success: true };

  // If spell is already learned, unlearning it is always allowed
  if (Array.isArray(pc.learnedSpells) && pc.learnedSpells.includes(spell.id)) {
    return { success: true };
  }

  const activeClasses = Array.isArray(pc.classes) ? pc.classes : [];
  const sorcClass = activeClasses.find(c => c.classType === 'sorcerer');
  const bardClass = activeClasses.find(c => c.classType === 'bard');
  const beguilerClass = activeClasses.find(c => c.classType === 'beguiler');
  const assassinClass = activeClasses.find(c => c.classType === 'assassin');

  if (!sorcClass && !bardClass && !beguilerClass && !assassinClass) {
    return { success: true };
  }

  if (isSpellAllowedByUnlimitedClass(pc, spell)) {
    return { success: true };
  }

  const classLevels = getSpellClassLevels(spell);
  const sorcMatch = classLevels.find(cl => cl.class === 'sorcerer');
  const bardMatch = classLevels.find(cl => cl.class === 'bard');
  const assassinMatch = classLevels.find(cl => cl.class === 'assassin');

  let sorcAllowed = false;
  let bardAllowed = false;
  let assassinAllowed = false;
  let sorcLvl = -1, maxSorc = 0, currentSorc = 0;
  let bardLvl = -1, maxBard = 0, currentBard = 0;
  let assassinLvl = -1, maxAssassin = 0, currentAssassin = 0;

  if (sorcClass && sorcMatch) {
    sorcLvl = sorcMatch.level;
    const maxCastLvl = getMaxSpellLevel('sorcerer', getEffectiveCasterLevel(pc, 'sorcerer'));
    if (sorcLvl <= maxCastLvl) {
      const row = SORCERER_KNOWN_TABLE[Math.max(1, Math.min(20, getEffectiveCasterLevel(pc, 'sorcerer')))];
      maxSorc = row ? (row[sorcLvl] || 0) : 0;
      currentSorc = countLearnedSpellsForClass(pc, 'sorcerer', sorcLvl, findSpellFn);
      if (currentSorc < maxSorc) sorcAllowed = true;
    }
  }

  if (bardClass && bardMatch) {
    bardLvl = bardMatch.level;
    const maxCastLvl = getMaxSpellLevel('bard', getEffectiveCasterLevel(pc, 'bard'));
    if (bardLvl <= maxCastLvl) {
      const row = BARD_KNOWN_TABLE[Math.max(1, Math.min(20, getEffectiveCasterLevel(pc, 'bard')))];
      maxBard = row ? (row[bardLvl] || 0) : 0;
      currentBard = countLearnedSpellsForClass(pc, 'bard', bardLvl, findSpellFn);
      if (currentBard < maxBard) bardAllowed = true;
    }
  }

  if (assassinClass && assassinMatch) {
    assassinLvl = assassinMatch.level;
    const effLevel = getEffectiveCasterLevel(pc, 'assassin') || assassinClass.level;
    const maxCastLvl = getMaxSpellLevel('assassin', effLevel);
    if (assassinLvl <= maxCastLvl) {
      const row = ASSASSIN_KNOWN_TABLE[Math.max(1, Math.min(10, effLevel))];
      maxAssassin = row ? (row[assassinLvl] || 0) : 0;
      currentAssassin = countLearnedSpellsForClass(pc, 'assassin', assassinLvl, findSpellFn);
      if (currentAssassin < maxAssassin) assassinAllowed = true;
    }
  }

  if ((sorcClass && sorcMatch) || (bardClass && bardMatch) || (assassinClass && assassinMatch)) {
    if (sorcAllowed || bardAllowed || assassinAllowed) return { success: true };

    const errors = [];
    if (sorcClass && sorcMatch) {
      errors.push(`Grad ${sorcLvl} (Hexenmeister: ${currentSorc}/${maxSorc})`);
    }
    if (bardClass && bardMatch) {
      errors.push(`Grad ${bardLvl} (Barde: ${currentBard}/${maxBard})`);
    }
    if (assassinClass && assassinMatch) {
      errors.push(`Grad ${assassinLvl} (Assassine: ${currentAssassin}/${maxAssassin})`);
    }

    return {
      success: false,
      error: `Limit für bekannte Zauber überschritten! (${errors.join(', ')})`
    };
  }

  return { success: false, error: "Dieser Zauber befindet sich nicht auf deiner Klassenliste." };
}

export function getAllCompendiumSpells(pc) {
  const list = [];
  for (const [key, value] of Object.entries(CombatSpells.REGISTRY)) {
    list.push({ ...value, id: key });
  }
  if (pc && Array.isArray(pc.customSpells)) {
    pc.customSpells.forEach(s => {
      list.push(s);
    });
  }
  return list;
}

export function isSpellEligibleForPC(spell, pc) {
  if (!spell || !pc || !Array.isArray(pc.classes) || pc.classes.length === 0) {
    return false;
  }

  if (isWizardProhibitedSchool(spell, pc)) {
    return false;
  }

  const classLevels = getSpellClassLevels(spell);
  if (classLevels.length === 0) {
    return false;
  }

  // 1. Check standard class lists
  const isClassMatch = classLevels.some(cl => {
    const clClass = (cl.class || '').toLowerCase();
    const pcClass = pc.classes.find(c => (c.classType || '').toLowerCase() === clClass);
    if (!pcClass) return false;

    if (['paladin', 'ranger'].includes(clClass) && getEffectiveCasterLevel(pc, clClass) < 4) {
      return false;
    }

    const maxLvl = getMaxSpellLevel(clClass, getEffectiveCasterLevel(pc, clClass));
    return cl.level <= maxLvl;
  });

  if (isClassMatch) return true;

  // 2. D&D 3.5e RAW: Clerics gain access to domain spells from their chosen domains
  const clericClass = pc.classes.find(c => (c.classType || '').toLowerCase() === 'cleric');
  if (clericClass) {
    const domains = getPCDomains(pc);
    if (domains.length > 0) {
      const clericMaxLvl = getMaxSpellLevel('cleric', getEffectiveCasterLevel(pc, 'cleric'));
      const spellId = spell.id || spell.spellKey;
      return domains.some(domId => {
        const dom = getDomain(domId);
        if (!dom) return false;
        for (const [lvlStr, sid] of Object.entries(dom.spells)) {
          if (sid === spellId && Number(lvlStr) <= clericMaxLvl) return true;
        }
        return false;
      });
    }
  }

  return false;
}

export function validateSpellLearnEligibility(pc, spell, findSpellFn) {
  if (!pc || !spell) {
    return { allowed: false, title: 'Ungültige Anfrage', reason: 'Zauber- oder Charakterdaten fehlen.' };
  }

  const activeClasses = Array.isArray(pc.classes) ? pc.classes : [];
  if (activeClasses.length === 0) {
    return { allowed: false, title: 'No Class', reason: 'Your character does not have any class levels yet.' };
  }

  const CASTER_CLASSES = ['cleric', 'wizard', 'sorcerer', 'bard', 'druid', 'paladin', 'ranger', 'duskblade', 'beguiler', 'assassin'];
  const hasCasterClass = activeClasses.some(c => CASTER_CLASSES.includes(c.classType));
  if (!hasCasterClass) {
    return {
      allowed: false,
      title: 'Not a Spellcaster',
      reason: 'Your class does not use a spellbook and cannot learn spells.'
    };
  }

  if (isWizardProhibitedSchool(spell, pc)) {
    const schoolCode = getSpellSchoolCode(spell.school, spell.id, spell.name || spell.nameEn);
    const label = getSchoolLabel ? getSchoolLabel(schoolCode) : schoolCode;
    return {
      allowed: false,
      title: 'Prohibited School',
      reason: `You cannot learn "${spell.name || spell.nameEn}" because it belongs to your prohibited school "${label}"!`
    };
  }

  if (!isSpellEligibleForPC(spell, pc)) {
    return {
      allowed: false,
      title: 'Cannot Learn Spell',
      reason: `"${spell.name || spell.nameEn}" is not on your class spell list or exceeds your maximum available spell level!`
    };
  }

  const knownCheck = checkSpellKnownLimit(pc, spell, findSpellFn);
  if (!knownCheck.success) {
    return {
      allowed: false,
      title: 'Spell Limit Reached',
      reason: knownCheck.error || 'You cannot learn any more known spells of this level.'
    };
  }

  return { allowed: true };
}

export function getEligibleSpellLevelsForPC(pc) {
  if (!pc || !Array.isArray(pc.classes) || pc.classes.length === 0) {
    return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  }
  
  const levels = new Set();
  pc.classes.forEach(c => {
    let table;
    if (['wizard', 'cleric', 'druid'].includes(c.classType)) {
      table = WIZ_CLER_DRU_TABLE;
    } else if (c.classType === 'sorcerer') {
      table = SORCERER_TABLE;
    } else if (c.classType === 'bard') {
      table = BARD_TABLE;
    } else if (['paladin', 'ranger'].includes(c.classType)) {
      table = PALADIN_RANGER_TABLE;
    } else if (c.classType === 'assassin') {
      table = ASSASSIN_TABLE;
    } else if (c.classType === 'duskblade') {
      table = DUSKBLADE_TABLE;
    } else if (c.classType === 'beguiler') {
      table = BEGUILER_TABLE;
    } else {
      return;
    }
    
    const row = table[getEffectiveCasterLevel(pc, c.classType)];
    if (Array.isArray(row)) {
      row.forEach((val, lvl) => {
        if (['paladin', 'ranger', 'assassin'].includes(c.classType) && lvl === 0) {
          return;
        }
        levels.add(lvl);
      });
    }
  });
  
  return Array.from(levels).sort((a, b) => a - b);
}

/**
 * Computes D&D 3.5e RAW wizard spellbook budget and organic leveling per-level caps.
 * Rule (PHB p.52-57):
 *   Level 1: (3 + INT mod, min 1) 1st-level spells + ALL cantrips
 *   Each subsequent level: +2 non-cantrip spells (free from research)
 *   Per-level cap for level G > 1: (wizCL - (2*G - 1) + 1) * 2
 */
export function computeWizardBudget(pc, resolvedLearnedSpells) {
  const wizCL = getEffectiveCasterLevel(pc, 'wizard');
  const intScore =
    typeof pc?.int?.getValue === 'function' ? pc.int.getValue() : (Number(pc?.int) || 10);
  const intMod = getAblMod(intScore);

  const startingSpells = Math.max(1, 3 + intMod);
  const maxFromLevelUps = wizCL >= 1 ? startingSpells + 2 * (wizCL - 1) : 0;

  const spells = Array.isArray(resolvedLearnedSpells) ? resolvedLearnedSpells : [];
  const perLevelUsed = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  let currentCantrips = 0;
  let currentNonCantrip = 0;
  let totalLearned = 0;

  for (const s of spells) {
    if (!s) continue;
    totalLearned++;
    const lvl = typeof s.level === 'number' ? s.level : 0;
    perLevelUsed[lvl] = (perLevelUsed[lvl] || 0) + 1;
    if (lvl === 0) {
      currentCantrips++;
    } else {
      currentNonCantrip++;
    }
  }

  // Calculate per-level caps
  const perLevelCaps = {
    0: Infinity,
    1: maxFromLevelUps,
  };

  for (let g = 2; g <= 9; g++) {
    const unlockLevel = 2 * g - 1;
    if (wizCL < unlockLevel) {
      perLevelCaps[g] = 0;
    } else {
      perLevelCaps[g] = (wizCL - unlockLevel + 1) * 2;
    }
  }

  const isLevelOverCap = (level) => {
    if (level === 0) return false;
    const cap = perLevelCaps[level] ?? 0;
    const used = perLevelUsed[level] ?? 0;
    return used > cap;
  };

  const isLevelAtCap = (level) => {
    if (level === 0) return false;
    const cap = perLevelCaps[level] ?? 0;
    const used = perLevelUsed[level] ?? 0;
    return used >= cap;
  };

  let anyLevelOverCap = currentNonCantrip > maxFromLevelUps;
  if (!anyLevelOverCap) {
    for (let g = 1; g <= 9; g++) {
      if (isLevelOverCap(g)) {
        anyLevelOverCap = true;
        break;
      }
    }
  }

  const canAddSpell = (level) => {
    if (level === 0) {
      return { allowed: true };
    }
    if (wizCL < 1) {
      return { allowed: false, reason: 'Keine Zaubererstufen vorhanden.' };
    }
    const unlockLevel = 2 * level - 1;
    if (wizCL < unlockLevel) {
      return {
        allowed: false,
        reason: `Zaubergrad ${level} wird erst ab Zaubererstufe ${unlockLevel} freigeschaltet (aktuell: ${wizCL}).`,
      };
    }
    const cap = perLevelCaps[level] ?? 0;
    const used = perLevelUsed[level] ?? 0;
    if (used >= cap) {
      return {
        allowed: false,
        reason: `Limit für Grad ${level} erreicht (${used}/${cap} Zauber aus Levelups erlaubt).`,
      };
    }
    if (currentNonCantrip >= maxFromLevelUps) {
      return {
        allowed: false,
        reason: `Gesamtbudget für Zauber erreicht (${currentNonCantrip}/${maxFromLevelUps} Zauber aus Levelups).`,
      };
    }
    return { allowed: true };
  };

  return {
    wizCL,
    maxFromLevelUps,
    currentNonCantrip,
    currentCantrips,
    totalLearned,
    atCap: currentNonCantrip >= maxFromLevelUps,
    overCap: currentNonCantrip > maxFromLevelUps,
    perLevelCaps,
    perLevelUsed,
    anyLevelOverCap,
    isLevelOverCap,
    isLevelAtCap,
    canAddSpell,
  };
}

const CLASS_CASTING_STAT = {
  wizard: 'int',
  duskblade: 'int',
  beguiler: 'int',
  assassin: 'int',
  cleric: 'wis',
  druid: 'wis',
  paladin: 'wis',
  ranger: 'wis',
  sorcerer: 'cha',
  bard: 'cha',
};

export function getCasterAbilityModForClass(pc, classType) {
  const statKey = CLASS_CASTING_STAT[String(classType || '').toLowerCase()];
  if (!statKey || !pc) return 0;
  const rawStat = pc[statKey];
  const score = typeof rawStat?.getValue === 'function'
    ? rawStat.getValue()
    : (typeof rawStat?.base === 'number' ? rawStat.base : (typeof rawStat === 'number' ? rawStat : 10));
  return getAblMod(score);
}

export function getSpellSaveDC(pc, spell, level = 0, preferredClass = null) {
  const spellLvl = typeof level === 'number' ? level : (typeof spell?.level === 'number' ? spell.level : 0);
  if (!pc) return 10 + spellLvl;

  const pcClasses = Array.isArray(pc.classes) ? pc.classes.map(c => String(c.classType || '').toLowerCase()) : [];
  const activeCasters = pcClasses.filter(cls => Boolean(CLASS_CASTING_STAT[cls]));

  // Include prestige-linked base classes
  if (pc.prestigeSpellLinks && typeof pc.prestigeSpellLinks === 'object') {
    for (const linked of Object.values(pc.prestigeSpellLinks)) {
      const norm = String(linked || '').toLowerCase();
      if (CLASS_CASTING_STAT[norm] && !activeCasters.includes(norm)) {
        activeCasters.push(norm);
      }
    }
  }

  let resolvedClass = preferredClass ? String(preferredClass).toLowerCase() : null;
  if (resolvedClass && !CLASS_CASTING_STAT[resolvedClass]) {
    resolvedClass = null;
  }

  if (!resolvedClass && spell) {
    const classLevels = getSpellClassLevels(spell);
    const matchingCasters = activeCasters.filter(cls =>
      classLevels.some(cl => String(cl.class || '').toLowerCase() === cls && cl.level === spellLvl)
    );
    const fallbackMatching = matchingCasters.length > 0
      ? matchingCasters
      : activeCasters.filter(cls => classLevels.some(cl => String(cl.class || '').toLowerCase() === cls));

    if (fallbackMatching.length > 0) {
      resolvedClass = fallbackMatching.reduce((best, cur) =>
        getCasterAbilityModForClass(pc, cur) > getCasterAbilityModForClass(pc, best) ? cur : best
      , fallbackMatching[0]);
    } else if (activeCasters.includes('cleric') && isDomainSpellForPC(pc, spell)) {
      resolvedClass = 'cleric';
    }
  }

  let casterMod = 0;
  if (resolvedClass) {
    casterMod = getCasterAbilityModForClass(pc, resolvedClass);
  } else if (activeCasters.length > 0) {
    casterMod = getCasterAbilityModForClass(pc, activeCasters[0]);
  } else {
    casterMod = Math.max(
      getCasterAbilityModForClass(pc, 'wizard'),
      getCasterAbilityModForClass(pc, 'cleric'),
      getCasterAbilityModForClass(pc, 'sorcerer')
    );
  }

  // Spell Focus (+1) & Greater Spell Focus (+1 stacking) per school
  let focusBonus = 0;
  if (spell && Array.isArray(pc.feats)) {
    const spellSchool = getSpellSchoolCode(spell.school, spell.id, spell.nameDe || spell.nameEn);
    if (spellSchool && spellSchool !== 'univ') {
      const hasSF = pc.feats.some(f =>
        typeof f === 'object' && f !== null && f.id === 'spell_focus' && getSchoolCodeFromInput(f.option) === spellSchool
      );
      const hasGSF = pc.feats.some(f =>
        typeof f === 'object' && f !== null && f.id === 'greater_spell_focus' && getSchoolCodeFromInput(f.option) === spellSchool
      );
      if (hasSF) focusBonus += 1;
      if (hasGSF) focusBonus += 1;
    }
  }

  return 10 + spellLvl + casterMod + focusBonus;
}

export { getDomain, getSpellDomains, isDomainSpellForPC, getPCDomains, getDomainSpellsForPC };
