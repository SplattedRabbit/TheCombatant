/**
 * @module    levelUpSaveHelper
 * @summary   Normalizes feat collections (`normalizeFeatsList`) and commits Level-Up wizard changes atomically to CombatState & Storage.
 * @exports   normalizeFeatsList, applyLevelUpToActivePC
 * @reads     CombatState (activePC), LevelUpDraft
 * @stateOps  CombatState.updatePCBatch, storageService.flushPendingSaves
 * @depends   @core/state.js, @core/rules.js, wizard/helpers.ts
 * @notHere   Wizard UI -> LevelUpDialog.tsx, Step4Review.tsx
 */

import { CombatState } from '@core/state.js';
import { CombatRules } from '@core/rules.js';
import { getFeatSlotsAtLevel } from '../wizard/helpers.ts';
import type { LevelConfigDraft } from '../../../services/levelup/levelUpAdapter';
import type { CharClass, Combatant } from '../../../types/combat';

export type DraftStateSnapshot = {
  statMods?: Record<string, number>;
  classes?: CharClass[];
  classesList?: CharClass[];
  [key: string]: unknown;
} | null;

export function normalizeFeatsList(rawFeats: unknown): string[] {
  if (Array.isArray(rawFeats)) {
    return rawFeats.filter((fid): fid is string => typeof fid === 'string' && fid.length > 0);
  }
  if (rawFeats && typeof rawFeats === 'object') {
    return Object.values(rawFeats).filter((fid): fid is string => typeof fid === 'string' && fid.length > 0);
  }
  return [];
}

export function applyLevelUpToActivePC(
  levelConfigs: LevelConfigDraft[],
  newLevelIndex: number,
  completedDraft: DraftStateSnapshot
) {
  const newLevelConfig = levelConfigs[newLevelIndex];
  if (!newLevelConfig || !newLevelConfig.classType) return;

  CombatState.updatePCBatch((pc: Combatant) => {
    // 1. Update Classes list (preserve previous classes for legacy skill-cost fallback)
    const prevClasses: CharClass[] = Array.isArray(pc.classes) ? pc.classes.map((c: CharClass) => ({ ...c })) : [];
    const currentClasses: CharClass[] = prevClasses.map((c: CharClass) => ({ ...c }));
    const targetClass = currentClasses.find((c: CharClass) => c.classType === newLevelConfig.classType);
    if (targetClass) {
      targetClass.level = (targetClass.level || 1) + 1;
    } else {
      currentClasses.push({ classType: newLevelConfig.classType, level: 1 });
    }
    pc.classes = currentClasses;

    // Initialize Deity and Domains if gaining Cleric
    if (newLevelConfig.classType === 'cleric' && (!Array.isArray(pc.clericDomains) || pc.clericDomains.length === 0)) {
      if (!pc.deity) pc.deity = 'none';
      pc.clericDomains = ['good', 'healing'];
    }

    // Initialize Dragon Totem if gaining Dragon Shaman
    if (newLevelConfig.classType === 'dragon_shaman' && newLevelConfig.dragonTotem && !pc.dragonTotem) {
      pc.dragonTotem = newLevelConfig.dragonTotem;
    }

    // 2. Add HP roll (+ CON mod)
    const pcConMod = typeof pc.con === 'object' && pc.con !== null ? (pc.con.mod ?? 0) : 0;
    const conMod = completedDraft?.statMods?.con ?? pcConMod;
    const roll = Number(newLevelConfig.hpRoll) || 1;
    const gainedHP = Math.max(1, roll + conMod);
    const curMax = pc.maxHP || pc.maxHp || 10;
    const curHp = pc.hp !== undefined ? pc.hp : curMax;
    pc.maxHP = curMax + gainedHP;
    pc.maxHp = curMax + gainedHP;
    pc.hp = curHp + gainedHP;

    // 3. Ability increase (if any)
    if (newLevelConfig.abilityIncrease) {
      if (!pc.levelIncreases) {
        pc.levelIncreases = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
      }
      const attr = newLevelConfig.abilityIncrease as keyof NonNullable<Combatant['levelIncreases']>;
      if (pc.levelIncreases[attr] !== undefined) {
        pc.levelIncreases[attr] = (pc.levelIncreases[attr] || 0) + 1;
      }
    }

    // 4. Skills additions
    const skills = pc.skills ?? (pc.skills = {});
    const newSkills = newLevelConfig.skills || {};
    const clsType = newLevelConfig.classType;

    Object.entries(newSkills).forEach(([sKey, clicks]) => {
      const clickCount = parseInt(String(clicks)) || 0;
      if (clickCount <= 0) return;

      if (!skills[sKey]) {
        skills[sKey] = { ranks: 0, misc: 0 };
      }

      const activeTotem = pc.dragonTotem || newLevelConfig.dragonTotem;
      const isClassSkill = CombatRules.isClassSkillForClass(sKey, clsType, activeTotem);

      const rankInc = isClassSkill ? 1.0 * clickCount : 0.5 * clickCount;
      const curRanks = typeof skills[sKey] === 'object' ? (skills[sKey].ranks || 0) : (Number(skills[sKey]) || 0);
      const wasClassSkill = CombatRules.isClassSkill(sKey, { ...pc, classes: prevClasses });
      const curSpent = typeof skills[sKey] === 'object' && skills[sKey].spent !== undefined
        ? skills[sKey].spent
        : (curRanks * (wasClassSkill ? 1 : 2));

      skills[sKey] = {
        ranks: curRanks + rankInc,
        misc: skills[sKey].misc || 0,
        spent: curSpent + clickCount,
        ...(skills[sKey].specialty ? { specialty: skills[sKey].specialty } : {}),
      };
    });

    if (newLevelConfig.craftSpecialty !== undefined) {
      const trimmed = newLevelConfig.craftSpecialty.trim();
      if (!skills.craft && trimmed) {
        skills.craft = { ranks: 0, misc: 0, specialty: trimmed };
      } else if (skills.craft) {
        if (trimmed) {
          skills.craft.specialty = trimmed;
        } else {
          delete skills.craft.specialty;
        }
      }
    }

    // 5. Skill Tricks additions
    if (Array.isArray(newLevelConfig.skillTricks) && newLevelConfig.skillTricks.length > 0) {
      const curTricks = Array.isArray(pc.skillTricks) ? [...pc.skillTricks] : [];
      let btLevel = 0;
      if (newLevelConfig.classType === 'battle_trickster') {
        for (let i = 0; i <= newLevelIndex; i++) {
          if (levelConfigs[i]?.classType === 'battle_trickster') btLevel++;
        }
      }
      const grantsBonusTrick = newLevelConfig.classType === 'battle_trickster' && (btLevel === 1 || btLevel === 3);
      newLevelConfig.skillTricks.forEach((trickKey: string, tIdx: number) => {
        if (!curTricks.some(t => (typeof t === 'object' ? t.id === trickKey : t === trickKey))) {
          curTricks.push(grantsBonusTrick && tIdx === 0 ? { id: trickKey, isBonus: true } : { id: trickKey });
        }
      });
      pc.skillTricks = curTricks;
    }

    // 6. Feats additions
    const featSlots = getFeatSlotsAtLevel(newLevelIndex, newLevelConfig.classType, pc.race, levelConfigs);
    const curFeats = Array.isArray(pc.feats) ? [...pc.feats] : [];
    featSlots.forEach((slot, sIdx) => {
      const rawFid = newLevelConfig.feats?.[sIdx] || slot.defaultFeat;
      const fid = typeof rawFid === 'object' && rawFid !== null ? rawFid.id : rawFid;
      if (fid && !curFeats.some(f => (typeof f === 'object' ? f.id === fid : f === fid))) {
        curFeats.push({ id: fid });
      }
    });
    normalizeFeatsList(newLevelConfig.feats).forEach((fid) => {
      if (!curFeats.some(f => (typeof f === 'object' ? f.id === fid : f === fid))) {
        curFeats.push({ id: fid });
      }
    });
    pc.feats = curFeats;

    // 7. ACFs additions
    if (Array.isArray(newLevelConfig.acfs) && newLevelConfig.acfs.length > 0) {
      const curACFs = Array.isArray(pc.acfs) ? [...pc.acfs] : [];
      newLevelConfig.acfs.forEach((acfKey: string) => {
        if (acfKey && !curACFs.includes(acfKey)) {
          curACFs.push(acfKey);
        }
      });
      pc.acfs = curACFs;

      if (curACFs.some(a => ['ranger_distracting_attack', 'ranger_spiritual_guide', 'druid_shapeshift'].includes(a))) {
        pc.companionType = 'none';
      }
      if (curACFs.some(a => ['wizard_immediate_magic', 'sorcerer_metamagic_specialist', 'hexblade_dark_companion'].includes(a))) {
        pc.familiarType = 'none';
      }
      if (curACFs.includes('barbarian_berserker_strength') && pc.isRaging) {
        if (typeof pc.exitRage === 'function') pc.exitRage();
      }
      if (curACFs.includes('druid_shapeshift') && pc.activeShape && pc.activeShape !== 'none') {
        if (typeof pc.exitShape === 'function') pc.exitShape();
      }
    }

    // 8. Prestige spell links
    if (newLevelConfig.prestigeSpellLinks) {
      pc.prestigeSpellLinks = {
        ...(pc.prestigeSpellLinks || {}),
        ...newLevelConfig.prestigeSpellLinks
      };
    }

    // 9. Spells additions
    if (Array.isArray(newLevelConfig.spells) && newLevelConfig.spells.length > 0) {
      const learned = pc.learnedSpells ?? (pc.learnedSpells = []);
      newLevelConfig.spells.forEach((spKey: string) => {
        if (!learned.includes(spKey)) {
          learned.push(spKey);
        }
      });
    }

    // 10. Recalculate spell slots
    const updatedSlots = CombatRules.calculateMaxSpellSlots(pc);
    if (updatedSlots) {
      if (!pc.spellSlots) pc.spellSlots = {};
      for (let lvl = 0; lvl <= 9; lvl++) {
        pc.spellSlots[lvl] = {
          max: updatedSlots[lvl] || 0,
          used: pc.spellSlots[lvl]?.used || 0
        };
      }
    }

    // 11. Rebuild all calculations
    pc.rebuildStatModifiers?.();
  });
}
