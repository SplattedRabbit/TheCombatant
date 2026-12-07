/**
 * @module    PCGeneral
 * @summary   Core stats calculations, batch mutations, synchronization, and general fields for Player Character.
 * @exports   recalculateDailyAbilities, recalculatePCStats, syncPCToHost, updatePCBatch, clearActivePC, updatePCField, updatePCNumber, togglePCDefensiveFighting, togglePCTotalDefense
 */

import { getState, getActivePC, StateEvents } from '../state-core.js';
import { saveToStorage } from '../StorageManager.js';
import { Stat, createCombatant } from '../../models/model-core.js';
import { BABCalculator } from '../../rules/BABCalculator.js';
import { SaveCalculator } from '../../rules/SaveCalculator.js';
import { SpellSlotCalculator } from '../../rules/SpellSlotCalculator.js';
import { getAblMod } from '../../rules/RulesMath.js';

// Import Class Rules
import { BarbarianRules } from '../../rules/classes/BarbarianRules.js';
import { PaladinRules } from '../../rules/classes/PaladinRules.js';
import { ClericRules } from '../../rules/classes/ClericRules.js';
import { BardRules } from '../../rules/classes/BardRules.js';
import { DruidRules } from '../../rules/classes/DruidRules.js';
import { MonkRules } from '../../rules/classes/MonkRules.js';
import { WizardRules } from '../../rules/classes/WizardRules.js';
import { SorcererRules } from '../../rules/classes/SorcererRules.js';
import { RangerRules } from '../../rules/classes/RangerRules.js';
import { RogueRules } from '../../rules/classes/RogueRules.js';
import { NinjaRules } from '../../rules/classes/NinjaRules.js';

function cleanupClassBleed(pc) {
  const activeClasses = Array.isArray(pc.classes) ? pc.classes.map(c => c.classType) : [];
  if (!activeClasses.includes('barbarian')) BarbarianRules.cleanup(pc);
  if (!activeClasses.includes('paladin')) PaladinRules.cleanup(pc);
  if (!activeClasses.includes('cleric')) ClericRules.cleanup(pc);
  if (!activeClasses.includes('bard')) BardRules.cleanup(pc);
  if (!activeClasses.includes('druid') && !activeClasses.includes('ranger')) DruidRules.cleanup(pc);
  if (!activeClasses.includes('wizard') && !activeClasses.includes('sorcerer')) WizardRules.cleanup(pc);
  if (!activeClasses.includes('monk')) MonkRules.cleanup(pc);
  if (!activeClasses.includes('ninja')) NinjaRules.cleanup(pc);
  if (!activeClasses.includes('rogue')) RogueRules.cleanup(pc);
  if (!activeClasses.includes('dragon_shaman')) {
    if (Array.isArray(pc.dailyAbilities)) {
      pc.dailyAbilities = pc.dailyAbilities.filter(a => a.name !== "Touch of Vitality" && a.name !== "Breath Weapon");
    }
    delete pc.touchOfVitalityMax;
  }
}

export function recalculateDailyAbilities(pc) {
  if (!pc) return;
  if (!Array.isArray(pc.dailyAbilities)) {
    pc.dailyAbilities = [];
  }
  const hasClasses = Array.isArray(pc.classes) && pc.classes.length > 0;
  if (hasClasses) {
    pc.classes.forEach(c => {
      if (c.classType === 'barbarian') BarbarianRules.recalculateDailyAbilities(pc, c.level);
      if (c.classType === 'paladin') PaladinRules.recalculateDailyAbilities(pc, c.level);
      if (c.classType === 'cleric') ClericRules.recalculateDailyAbilities(pc, c.level);
      if (c.classType === 'bard') BardRules.recalculateDailyAbilities(pc, c.level);
      if (c.classType === 'druid') DruidRules.recalculateDailyAbilities(pc, c.level);
      if (c.classType === 'monk') MonkRules.recalculateDailyAbilities(pc, c.level);
      if (c.classType === 'ninja') NinjaRules.recalculateDailyAbilities(pc, c.level);
    });

    const ds = pc.classes.find(c => c.classType === 'dragon_shaman');
    if (ds && ds.level >= 6) {
      const chaScore = pc.cha ? (typeof pc.cha.getValue === 'function' ? pc.cha.getValue() : pc.cha) : 10;
      const chaMod = getAblMod(chaScore);
      const tovMax = Math.max(0, 2 * ds.level * Math.max(0, chaMod));
      pc.touchOfVitalityMax = tovMax;
      const existingTov = pc.dailyAbilities.find(a => a.name === "Touch of Vitality");
      if (existingTov) {
        existingTov.max = tovMax;
      } else if (tovMax > 0) {
        pc.dailyAbilities.push({ name: "Touch of Vitality", max: tovMax, used: 0 });
      }
    } else {
      pc.dailyAbilities = pc.dailyAbilities.filter(a => a.name !== "Touch of Vitality");
      delete pc.touchOfVitalityMax;
    }
    // Clean up any legacy breath weapon daily usage
    pc.dailyAbilities = pc.dailyAbilities.filter(a => a.name !== "Breath Weapon");
  }

  if (hasClasses) {
    const sw = pc.classes.find(c => c.classType === 'spellwarp_sniper');
    if (sw && sw.level >= 5) {
      const hasEmpower = pc.dailyAbilities.some(a => a.name === "Ray Mastery: Empower");
      if (!hasEmpower) {
        pc.dailyAbilities.push({ name: "Ray Mastery: Empower", max: 1, used: 0 });
      }
    }

    const sbi = pc.classes.find(c => c.classType === 'shadowbane_inquisitor');
    if (sbi && sbi.level >= 2) {
      const sbiSmiteMax = sbi.level >= 10 ? 3 : (sbi.level >= 6 ? 2 : 1);
      const existingSmite = pc.dailyAbilities.find(a => a.name === "Smite (Inquisitor)" || a.name === "Smite Corrupt");
      if (existingSmite) {
        existingSmite.max = sbiSmiteMax;
      } else {
        pc.dailyAbilities.push({ name: "Smite (Inquisitor)", max: sbiSmiteMax, used: 0 });
      }
    }
    if (sbi && sbi.level >= 4 && !pc.classes.some(c => c.classType === 'paladin')) {
      const chaScore = pc.cha ? (typeof pc.cha.getValue === 'function' ? pc.cha.getValue() : pc.cha) : 10;
      const chaMod = getAblMod(chaScore);
      const turnMax = Math.max(1, 3 + chaMod);
      const turnAbility = pc.dailyAbilities.find(a => a.name === "Untote vertreiben" || a.name === "Turn Undead");
      if (!turnAbility) {
        pc.dailyAbilities.push({ name: "Turn Undead", max: turnMax, used: 0 });
      } else {
        turnAbility.max = Math.max(turnAbility.max, turnMax);
        turnAbility.name = "Turn Undead";
      }
    }
  }

  // Apply feats modifications on daily resources
  if (Array.isArray(pc.feats)) {
    const extraTurningCount = pc.feats.filter(f => f.id === 'extra_turning').length;
    if (extraTurningCount > 0) {
      let turnAbility = pc.dailyAbilities.find(a => a.name === "Untote vertreiben" || a.name === "Turn Undead");
      if (turnAbility) {
        turnAbility.max += extraTurningCount * 4;
      }
    }

    const extraMusicCount = pc.feats.filter(f => f.id === 'extra_music').length;
    if (extraMusicCount > 0) {
      let musicAbility = pc.dailyAbilities.find(a => a.name === "Bardisches Lied" || a.name === "Bardic Music");
      if (musicAbility) {
        musicAbility.max += extraMusicCount * 4;
      }
    }
  }
}

export function recalculatePCStats(pc) {
  if (!pc) return;
  
  cleanupClassBleed(pc);

  if (Array.isArray(pc.classes) && pc.classes.length > 0) {
    const babVal = BABCalculator.calculateBab(pc.classes);
    const saves = SaveCalculator.calculateSaves(pc.classes);
    let totalLevel = 0;
    
    pc.classes.forEach(c => {
      totalLevel += c.level;
    });
    
    if (pc.classes.length === 1) {
      pc.classType = pc.classes[0].classType;
    } else {
      pc.classType = 'multiclass';
    }
    pc.level = totalLevel || 1;
    
    if (pc.bab instanceof Stat) pc.bab.base = babVal;
    else pc.bab = new Stat(babVal);

    if (pc.baseZa instanceof Stat) pc.baseZa.base = saves.fort;
    else pc.baseZa = new Stat(saves.fort);
    pc.baseFort = pc.baseZa;

    if (pc.baseRef instanceof Stat) pc.baseRef.base = saves.ref;
    else pc.baseRef = new Stat(saves.ref);

    if (pc.baseWil instanceof Stat) pc.baseWil.base = saves.wil;
    else pc.baseWil = new Stat(saves.wil);
    pc.baseWill = pc.baseWil;
    
    const calculatedSlots = SpellSlotCalculator.calculateSpellSlots(pc);
    if (calculatedSlots) {
      for (let lvl = 0; lvl <= 9; lvl++) {
        if (!pc.spellSlots[lvl]) {
          pc.spellSlots[lvl] = { max: 0, used: 0 };
        }
        pc.spellSlots[lvl].max = calculatedSlots[lvl] || 0;
        const currentUsed = typeof pc.spellSlots[lvl].used === 'number' && !isNaN(pc.spellSlots[lvl].used)
          ? pc.spellSlots[lvl].used
          : 0;
        pc.spellSlots[lvl].used = Math.min(pc.spellSlots[lvl].max, Math.max(0, currentUsed));
      }
    } else {
      for (let lvl = 0; lvl <= 9; lvl++) {
        if (!pc.spellSlots[lvl]) {
          pc.spellSlots[lvl] = { max: 0, used: 0 };
        }
        pc.spellSlots[lvl].max = 0;
        pc.spellSlots[lvl].used = 0;
      }
    }
  } else {
    pc.classType = 'custom';
  }

  if (typeof pc.rebuildStatModifiers === 'function') {
    pc.rebuildStatModifiers(getState()?.combatants || []);
  }

  recalculateDailyAbilities(pc);

  const dexMod = pc.dex instanceof Stat ? pc.dex.mod : getAblMod(pc.dex);
  let buffIni = 0;
  if (Array.isArray(pc.activeBuffs)) {
    pc.activeBuffs.forEach(b => {
      if (Array.isArray(b.effects)) {
        b.effects.forEach(eff => {
          if (eff.target === 'init' || eff.target === 'ini') {
            buffIni += parseInt(eff.value) || 0;
          }
        });
      }
    });
  }

  const hasImprovedInit = typeof pc.hasFeat === 'function' ? pc.hasFeat('improved_initiative') : (Array.isArray(pc.feats) && pc.feats.some(f => (typeof f === 'string' ? f === 'improved_initiative' : f?.id === 'improved_initiative')));
  const totIni = dexMod + (parseInt(pc.iniMisc) || 0) + (hasImprovedInit ? 4 : 0) + buffIni;

  if (pc.rawInit && pc.rawInit > 0) {
    pc.init = pc.rawInit + totIni;
  } else {
    pc.init = 0;
  }
}

export function syncPCToHost() {
  StateEvents.emit('pc_changed', getActivePC());
}

export function updatePCBatch(updaterFn) {
  const pc = getActivePC();
  if (pc) {
    updaterFn(pc);
    recalculatePCStats(pc);
    saveToStorage();
    syncPCToHost();
  }
}

export function clearActivePC() {
  const pc = getActivePC();
  if (!pc) return;
  
  const blankPC = createCombatant({ id: pc.id, name: 'Held', type: 'p' });
  
  Object.keys(blankPC).forEach(key => {
    pc[key] = blankPC[key];
  });
  
  recalculatePCStats(pc);
  saveToStorage();
  syncPCToHost();
}

export function updatePCField(field, val) {
  const pc = getActivePC();
  if (pc) {
    pc[field] = val;
    recalculatePCStats(pc);
    saveToStorage();
    syncPCToHost();
  }
}

export function updatePCNumber(field, val) {
  const pc = getActivePC();
  if (pc) {
    const num = val === '' ? 0 : (parseInt(val, 10) || 0);
    if (pc[field] instanceof Stat) {
      const modifiers = pc[field].getValue() - pc[field].base;
      pc[field].base = num - modifiers;
    } else if (field === 'bw') {
      pc.baseBw = num - ((pc.bw || 30) - (pc.baseBw || 30));
      pc.bw = num;
    } else {
      pc[field] = num;
    }
    recalculatePCStats(pc);
    saveToStorage();
    syncPCToHost();
  }
}

export function togglePCDefensiveFighting(active) {
  updatePCBatch(pc => {
    pc.isDefensiveFighting = !!active;
    if (pc.isDefensiveFighting) {
      pc.isTotalDefense = false;
    }
  });
}

export function togglePCTotalDefense(active) {
  updatePCBatch(pc => {
    pc.isTotalDefense = !!active;
    if (pc.isTotalDefense) {
      pc.isDefensiveFighting = false;
    }
  });
}
