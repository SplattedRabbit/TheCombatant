/**
 * @module    RulesSkills
 * @summary   Skill-related rule helpers (isClassSkill, isClassSkillForClass, getPCMaxRanks, calculateTotalSkillPoints, calculateSpentSkillPoints)
 * @exports   isClassSkillForClass, isClassSkill, getPCMaxRanks, calculateTotalSkillPoints, calculateSpentSkillPoints
 * @reads     pc.classes, pc.skills, pc.skillTricks, pc.int, pc.race
 * @stateOps  keine
 * @depends   RulesData, skillTricks-data, RulesMath, RulesItems
 * @notHere   UI/Skill-Tab-Rendering -> SkillsTabContent.tsx, Step4Review.tsx | State-Mutationen -> PCGeneral.js
 */

import { CLASS_SKILLS, CLASS_BASE_SKILLS, CLASSES, DRAGON_TOTEMS } from './RulesData.js';
import { SKILL_TRICKS_REGISTRY } from '../data/skillTricks-data.js';
import { getPCDomains, getDomain } from '../data/domains-data.js';
import { getAblMod } from './RulesMath.js';
import { calculateEquippedItemEffects } from './RulesItems.js';

export function isClassSkillForClass(skillKey, classType, dragonTotem = null) {
  if (!classType) return false;
  if (classType === 'dragon_shaman' && dragonTotem) {
    const totem = DRAGON_TOTEMS?.[dragonTotem];
    if (totem && Array.isArray(totem.skills) && totem.skills.includes(skillKey)) {
      return true;
    }
  }
  const skills = CLASS_SKILLS[classType];
  if (Array.isArray(skills)) {
    if (skillKey.startsWith('knowledge_') && (classType === 'wizard' || classType === 'bard')) {
      return true;
    }
    return skills.includes(skillKey);
  }
  return false;
}

export function isClassSkill(skillKey, pc) {
  if (!pc || !Array.isArray(pc.classes) || pc.classes.length === 0) {
    return false;
  }
  if (pc.classes.some(c => isClassSkillForClass(skillKey, c.classType, pc.dragonTotem))) {
    return true;
  }
  const domains = getPCDomains(pc);
  for (const domId of domains) {
    const dom = getDomain(domId);
    const gp = dom?.grantedPower;
    if (!gp) continue;
    if (gp.type === 'bonus_class_skills_all_knowledge' && skillKey.startsWith('knowledge_')) {
      return true;
    }
    if (gp.type === 'bonus_class_skills' && Array.isArray(gp.classSkills) && gp.classSkills.includes(skillKey)) {
      return true;
    }
  }
  return false;
}

export function getPCMaxRanks(skillKey, pc) {
  if (!pc) return 0;
  const totalLevel = Array.isArray(pc.classes) ? pc.classes.reduce((sum, c) => sum + (c.level || 0), 0) : 1;
  const isClass = isClassSkill(skillKey, pc);
  return isClass ? (totalLevel + 3) : (totalLevel + 3) / 2;
}

export function calculateTotalSkillPoints(pc) {
  if (!pc || !Array.isArray(pc.classes) || pc.classes.length === 0) {
    return 0;
  }
  
  // Use permanent base INT for skill points (item/buff INT bonuses do not grant skill points in D&D 3.5e)
  let intMod = 0;
  if (pc.int && typeof pc.int === 'object' && pc.int.base !== undefined) {
    intMod = getAblMod(pc.int.base);
  } else if (typeof pc.int === 'number' || typeof pc.int === 'string') {
    intMod = getAblMod(pc.int);
  } else if (typeof pc.getAttributeMod === 'function') {
    intMod = pc.getAttributeMod('int');
  } else if (pc.int && typeof pc.int.getValue === 'function') {
    intMod = getAblMod(pc.int.getValue());
  } else {
    intMod = getAblMod(pc.int);
  }

  const raceStr = (pc.race || '').toLowerCase();
  const isHuman = pc.isHuman !== undefined ? !!pc.isHuman : (raceStr === 'human' || raceStr === 'mensch');

  let total = 0;
  pc.classes.forEach((c, idx) => {
    const base = CLASS_BASE_SKILLS[c.classType] ?? (Array.isArray(CLASSES) ? CLASSES.find(x => x.key === c.classType)?.skillBase : null) ?? 2;
    const level = c.level || 0;
    if (level <= 0) return;

    if (idx === 0) {
      // Level 1: (Base + IntMod) * 4 + Human bonus (+4)
      const firstLevelPoints = Math.max(1, base + intMod) * 4 + (isHuman ? 4 : 0);
      // Subsequent levels: (Base + IntMod) + Human bonus (+1) per level
      const restLevelPoints = (Math.max(1, base + intMod) + (isHuman ? 1 : 0)) * (level - 1);
      total += firstLevelPoints + restLevelPoints;
    } else {
      // Multiclass level: (Base + IntMod) + Human bonus (+1) per level
      total += (Math.max(1, base + intMod) + (isHuman ? 1 : 0)) * level;
    }
  });
  return total;
}

export function getItemModForSkill(pc, skillKey) {
  if (!pc) return 0;
  let totalMod = 0;

  // 1. Armory 2.0 equipped items (pc.items) via authoritative stacking engine
  if (Array.isArray(pc.items) && pc.items.length > 0) {
    const itemEffects = calculateEquippedItemEffects(pc);
    if (itemEffects && itemEffects.skills) {
      if (typeof itemEffects.skills[skillKey] === 'number') {
        totalMod += itemEffects.skills[skillKey];
      }
      if (typeof itemEffects.skills['all'] === 'number') {
        totalMod += itemEffects.skills['all'];
      }
    }
  }

  // 2. Fallback for legacy pc.equipment (if pc.items was not populated)
  if (totalMod === 0 && pc.equipment) {
    const checkModifiers = (modifiers) => {
      if (!Array.isArray(modifiers)) return;
      modifiers.forEach(mod => {
        if (mod.type === 'skill' && (mod.target === skillKey || mod.target === 'all') && typeof mod.value === 'number') {
          totalMod += mod.value;
        }
      });
    };

    if (Array.isArray(pc.equipment.worn)) {
      pc.equipment.worn.forEach(item => {
        if (item && item.modifiers) checkModifiers(item.modifiers);
      });
    }

    if (pc.equipment.mainHand && pc.equipment.mainHand.modifiers) checkModifiers(pc.equipment.mainHand.modifiers);
    if (pc.equipment.offHand && pc.equipment.offHand.modifiers) checkModifiers(pc.equipment.offHand.modifiers);
  }

  return totalMod;
}

export function calculateSpentSkillPoints(pc) {
  if (!pc) return 0;
  let spent = 0;
  if (pc.skills) {
    for (const key of Object.keys(pc.skills)) {
      const skillObj = pc.skills[key];
      if (typeof skillObj === 'object' && skillObj !== null && skillObj.spent !== undefined && !isNaN(skillObj.spent)) {
        spent += parseFloat(skillObj.spent) || 0;
      } else {
        const ranks = parseFloat(typeof skillObj === 'object' ? skillObj?.ranks : skillObj) || 0;
        if (ranks > 0) {
          const isClass = isClassSkill(key, pc);
          spent += ranks * (isClass ? 1 : 2);
        }
      }
    }
  }
  if (Array.isArray(pc.skillTricks)) {
    pc.skillTricks.forEach(trick => {
      const isBonus = typeof trick === 'object' ? !!trick.isBonus : false;
      if (!isBonus) {
        spent += 2;
      }
    });
  }
  return spent;
}

export function getMaxSkillTricksLimit(pc) {
  if (!pc) return 0;
  const totalLevel = Array.isArray(pc.classes) ? pc.classes.reduce((sum, c) => sum + (c.level || 0), 0) : 1;
  let limit = Math.ceil(totalLevel / 2);
  
  if (Array.isArray(pc.classes)) {
    const bt = pc.classes.find(c => c.classType === 'battle_trickster');
    if (bt) {
      if (bt.level >= 1) limit += 1;
      if (bt.level >= 3) limit += 1;
    }
  }
  return limit;
}

export function checkSkillTrickPrerequisites(trickId, pc) {
  const details = [];
  let met = true;

  if (!pc) return { met: false, details };
  const trick = typeof trickId === 'string' ? SKILL_TRICKS_REGISTRY[trickId] : trickId;
  if (!trick) return { met: false, details };

  const getSkillRanks = (key) => {
    if (typeof pc.getSkillRanks === 'function') {
      return pc.getSkillRanks(key);
    }
    return (pc.skills && pc.skills[key]) ? parseFloat(pc.skills[key].ranks) || 0 : 0;
  };

  const hasFeat = (featId) => {
    if (typeof pc.hasFeat === 'function') {
      return pc.hasFeat(featId);
    }
    return Array.isArray(pc.feats) && pc.feats.some(f => (typeof f === 'string' ? f === featId : f?.id === featId));
  };

  const prereqs = trick.prerequisites || {};

  if (prereqs.skills) {
    Object.entries(prereqs.skills).forEach(([skillKey, requiredRanks]) => {
      const ranks = getSkillRanks(skillKey);
      const req = requiredRanks;
      const skillName = skillKey.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const isMet = ranks >= req;
      details.push({
        desc: `${skillName}: ${ranks} / ${req} ranks`,
        met: isMet
      });
      if (!isMet) met = false;
    });
  }

  if (prereqs.feats) {
    prereqs.feats.forEach(featId => {
      const isMet = hasFeat(featId);
      const featName = featId.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      details.push({
        desc: `Feat: ${featName}`,
        met: isMet
      });
      if (!isMet) met = false;
    });
  }

  if (prereqs.special) {
    const spec = prereqs.special;
    if (spec.or_skills && spec.ranks) {
      const ranks1 = getSkillRanks(spec.or_skills[0]);
      const ranks2 = getSkillRanks(spec.or_skills[1]);
      const isMet = ranks1 >= spec.ranks || ranks2 >= spec.ranks;
      const name1 = spec.or_skills[0].split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const name2 = spec.or_skills[1].split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      details.push({
        desc: `${name1} or ${name2}: ${spec.ranks} ranks`,
        met: isMet
      });
      if (!isMet) met = false;
    }
    if (spec.any_knowledge) {
      const knowledgeKeys = ['knowledge_arcana', 'knowledge_dungeons', 'knowledge_history', 'knowledge_local', 'knowledge_nature', 'knowledge_planes', 'knowledge_religion', 'knowledge_other'];
      const maxRanks = Math.max(...knowledgeKeys.map(k => getSkillRanks(k)));
      const isMet = maxRanks >= spec.any_knowledge;
      details.push({
        desc: `Knowledge (any): ${maxRanks} / ${spec.any_knowledge} ranks`,
        met: isMet
      });
      if (!isMet) met = false;
    }
  }

  return { met, details };
}

