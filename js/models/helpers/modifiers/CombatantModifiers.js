/**
 * @module    CombatantModifiers
 * @summary   Orchestriert das Leeren und Neuberechnen aller temporären Modifikatoren auf den Stat-Instanzen des Charakters.
 * @exports   rebuildCombatantModifiers(pc, allCombatants)
 * @reads     pc.str, pc.dex, pc.con, pc.int, pc.wis, pc.cha, pc.baseZa, pc.baseRef, pc.baseWil, pc.bab, pc.ac, pc.acTouch, pc.acFlat, pc.za, pc.ref, pc.wil, allCombatants (optionaler Parameter für geteilte Verbündeten-Buffs)
 * @stateOps  keine (kein State-Import)
 * @depends   ItemModifierApplier, BaseSavingThrowModifierApplier, SpellModifierApplier, ClassModifierApplier, FeatModifierApplier, SpeedRecalculator
 * @notHere   Konkrete Boni-Berechnungen -> Sub-Helper Dateien (ItemModifierApplier etc.) | State-Zugriff -> js/state/
 */

import { applyItemModifiers } from './ItemModifierApplier.js';
import { applyBaseSavingThrowModifiers } from './BaseSavingThrowModifierApplier.js';
import { applySpellModifiers } from './SpellModifierApplier.js';
import { applyClassModifiers } from './ClassModifierApplier.js';
import { applyFeatModifiers } from './FeatModifierApplier.js';
import { recalculateSpeed } from './SpeedRecalculator.js';

export function rebuildCombatantModifiers(pc, allCombatants = []) {
  const statsList = [
    pc.str, pc.dex, pc.con, pc.int, pc.wis, pc.cha,
    pc.baseZa, pc.baseRef, pc.baseWil, pc.bab,
    pc.ac, pc.acTouch, pc.acFlat,
    pc.za, pc.ref, pc.wil
  ];
  
  // Clear all previously active spell/buff, class, feat, item, race and level-increase modifiers
  statsList.forEach(s => {
    s.modifiers = s.modifiers.filter(
      m => !m.isSpell && !m.isClass && !m.isFeat && !m.isItem && !m.isRace && !m.isLevelIncrease
    );
  });

  // Apply Race Modifiers and Level Increases first (so attributes are updated before items/feats/saves are recalculated)
  applyRaceModifiers(pc);
  applyLevelIncreases(pc);

  // Apply Magic Items Modifiers first (so attributes are updated for saves/AC calculations)
  applyItemModifiers(pc);

  // Sync current saves bases to class-level base saving throws
  pc.za.base = pc.baseZa.getValue();
  pc.ref.base = pc.baseRef.getValue();
  pc.wil.base = pc.baseWil.getValue();

  // RAW D&D 3.5e ability modifier formula: floor((score - 10) / 2), applies universally to all
  // scores including values below 10 (verified against PHB Chapter 1, "Average Ability Scores"
  // tables; matches Combatant.js#getAttributeMod). No cross-layer import here — Models must not
  // depend on js/rules/, so the formula is kept local rather than pulled from RulesMath.js.
  const getMod = (score) => {
    const s = parseInt(score) || 10;
    return Math.floor((s - 10) / 2);
  };

  const combatantsList = Array.isArray(allCombatants) ? allCombatants : [];
  applySpellModifiers(pc, combatantsList);
  applyClassModifiers(pc, getMod);
  applyFeatModifiers(pc, getMod);
  applyBaseSavingThrowModifiers(pc, getMod);
  recalculateSpeed(pc);
}

function addRaceModifier(stat, value, type, source) {
  stat.addModifier(value, type, source);
  if (stat.modifiers.length > 0) {
    stat.modifiers[stat.modifiers.length - 1].isRace = true;
  }
}

function applyLevelIncreases(pc) {
  if (!pc?.levelIncreases || typeof pc.levelIncreases !== 'object') return;
  const inWildShape = pc.activeShape && pc.activeShape !== 'none';
  const physicalAttrs = new Set(['str', 'dex', 'con']);
  const attrs = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

  attrs.forEach(attr => {
    if (inWildShape && physicalAttrs.has(attr)) return;
    const bonus = parseInt(pc.levelIncreases[attr], 10) || 0;
    if (bonus > 0 && pc[attr] && typeof pc[attr].addModifier === 'function') {
      pc[attr].addModifier(bonus, 'level', 'Stufenanstieg');
      if (pc[attr].modifiers.length > 0) {
        pc[attr].modifiers[pc[attr].modifiers.length - 1].isLevelIncrease = true;
      }
    }
  });
}

function applyRaceModifiers(pc) {
  const race = (pc.race || 'human').toLowerCase();
  const inWildShape = pc.activeShape !== 'none';

  // @feature:wildshape — Physische Rassenmodifikatoren in Tiergestalt ignorieren (RAW)
  // 1. Attribute Modifiers
  if (race === 'dwarf') {
    if (!inWildShape) addRaceModifier(pc.con, 2, 'racial', 'Volk (Zwerg)');
    addRaceModifier(pc.cha, -2, 'racial', 'Volk (Zwerg)');
  } else if (race === 'elf') {
    if (!inWildShape) {
      addRaceModifier(pc.dex, 2, 'racial', 'Volk (Elf)');
      addRaceModifier(pc.con, -2, 'racial', 'Volk (Elf)');
    }
  } else if (race === 'gnome') {
    if (!inWildShape) {
      addRaceModifier(pc.con, 2, 'racial', 'Volk (Gnom)');
      addRaceModifier(pc.str, -2, 'racial', 'Volk (Gnom)');
    }
  } else if (race === 'halfling') {
    if (!inWildShape) {
      addRaceModifier(pc.dex, 2, 'racial', 'Volk (Halbling)');
      addRaceModifier(pc.str, -2, 'racial', 'Volk (Halbling)');
    }
  } else if (race === 'deep_halfling') {
    if (!inWildShape) {
      addRaceModifier(pc.dex, 2, 'racial', 'Volk (Tiefen-Halbling)');
      addRaceModifier(pc.str, -2, 'racial', 'Volk (Tiefen-Halbling)');
    }
  } else if (race === 'half_orc') {
    if (!inWildShape) addRaceModifier(pc.str, 2, 'racial', 'Volk (Halbork)');
    addRaceModifier(pc.int, -2, 'racial', 'Volk (Halbork)');
    addRaceModifier(pc.cha, -2, 'racial', 'Volk (Halbork)');
  } else if (race === 'tiefling') {
    if (!inWildShape) {
      addRaceModifier(pc.dex, 2, 'racial', 'Volk (Tiefling)');
      addRaceModifier(pc.int, 2, 'racial', 'Volk (Tiefling)');
    }
    addRaceModifier(pc.cha, -2, 'racial', 'Volk (Tiefling)');
  } else if (race === 'lizardfolk') {
    if (!inWildShape) {
      addRaceModifier(pc.str, 2, 'racial', 'Volk (Echsenmensch)');
      addRaceModifier(pc.con, 2, 'racial', 'Volk (Echsenmensch)');
      addRaceModifier(pc.ac, 5, 'natural', 'Volk (Echsenmensch)');
      addRaceModifier(pc.acFlat, 5, 'natural', 'Volk (Echsenmensch)');
    }
    addRaceModifier(pc.int, -2, 'racial', 'Volk (Echsenmensch)');
  } else if (race === 'anima_construct') {
    if (!inWildShape) {
      addRaceModifier(pc.con, 2, 'racial', 'Volk (Anima-Konstrukt)');
      addRaceModifier(pc.ac, 1, 'natural', 'Volk (Anima-Konstrukt)');
      addRaceModifier(pc.acFlat, 1, 'natural', 'Volk (Anima-Konstrukt)');
    }
    addRaceModifier(pc.cha, -2, 'racial', 'Volk (Anima-Konstrukt)');
  }

  // 3. Saving Throw Modifiers
  if (race === 'halfling' || race === 'deep_halfling') {
    const label = race === 'deep_halfling' ? 'Volk (Tiefen-Halbling)' : 'Volk (Halbling)';
    addRaceModifier(pc.za, 1, 'racial', label);
    addRaceModifier(pc.ref, 1, 'racial', label);
    addRaceModifier(pc.wil, 1, 'racial', label);
  }
}
