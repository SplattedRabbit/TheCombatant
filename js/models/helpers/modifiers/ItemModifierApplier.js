/**
 * @module    ItemModifierApplier
 * @summary   Applies unconditional modifiers from equipped magic items and active item sets to Stats, Saves, and AC.
 * @exports   applyItemModifiers(pc)
 * @reads     pc.items, pc.customItemSets, pc.autoAC
 * @stateOps  none (mutates Stat instances on pc)
 * @depends   Stat, Item, RulesItems
 * @notHere   Spell bonuses -> SpellModifierApplier.js | Feat bonuses -> FeatModifierApplier.js
 */

import { Stat } from '../../Stat.js';
import { getDefaultBonusType } from '../../Item.js';
import { calculateItemSetBonuses } from '../../../rules/RulesItems.js';

function applySingleItemEffect(pc, eff, sourceName) {
  const val = parseInt(eff.value) || 0;
  if (val === 0) return;
  // Conditional effects (e.g. "vs. undead") are shown in UI breakdowns rather than added unconditionally
  if (eff.condition && String(eff.condition).trim()) return;

  const type = eff.type || 'attribute';
  const target = eff.target || 'str';
  const bType = eff.bonusType || getDefaultBonusType(type, target);

  if (type === 'attribute') {
    const stat = pc[target];
    if (stat instanceof Stat) {
      stat.addModifier(val, bType, sourceName);
      stat.modifiers[stat.modifiers.length - 1].isItem = true;
    }
  } else if (type === 'save') {
    if (target === 'fort' || target === 'all') {
      if (pc.za instanceof Stat) {
        pc.za.addModifier(val, bType, sourceName);
        pc.za.modifiers[pc.za.modifiers.length - 1].isItem = true;
      }
    }
    if (target === 'ref' || target === 'all') {
      if (pc.ref instanceof Stat) {
        pc.ref.addModifier(val, bType, sourceName);
        pc.ref.modifiers[pc.ref.modifiers.length - 1].isItem = true;
      }
    }
    if (target === 'wil' || target === 'all') {
      if (pc.wil instanceof Stat) {
        pc.wil.addModifier(val, bType, sourceName);
        pc.wil.modifiers[pc.wil.modifiers.length - 1].isItem = true;
      }
    }
  } else if (type === 'ac') {
    if (pc.autoAC) {
      if (target === 'deflection') {
        if (pc.ac instanceof Stat) { pc.ac.addModifier(val, bType, sourceName); pc.ac.modifiers[pc.ac.modifiers.length - 1].isItem = true; }
        if (pc.acTouch instanceof Stat) { pc.acTouch.addModifier(val, bType, sourceName); pc.acTouch.modifiers[pc.acTouch.modifiers.length - 1].isItem = true; }
        if (pc.acFlat instanceof Stat) { pc.acFlat.addModifier(val, bType, sourceName); pc.acFlat.modifiers[pc.acFlat.modifiers.length - 1].isItem = true; }
      } else if (target === 'natural') {
        if (pc.ac instanceof Stat) { pc.ac.addModifier(val, bType, sourceName); pc.ac.modifiers[pc.ac.modifiers.length - 1].isItem = true; }
        if (pc.acFlat instanceof Stat) { pc.acFlat.addModifier(val, bType, sourceName); pc.acFlat.modifiers[pc.acFlat.modifiers.length - 1].isItem = true; }
      } else if (target === 'armor' || target === 'shield') {
        if (pc.ac instanceof Stat) { pc.ac.addModifier(val, bType, sourceName); pc.ac.modifiers[pc.ac.modifiers.length - 1].isItem = true; }
        if (pc.acFlat instanceof Stat) { pc.acFlat.addModifier(val, bType, sourceName); pc.acFlat.modifiers[pc.acFlat.modifiers.length - 1].isItem = true; }
      } else if (target === 'dodge') {
        if (pc.ac instanceof Stat) { pc.ac.addModifier(val, 'dodge', sourceName); pc.ac.modifiers[pc.ac.modifiers.length - 1].isItem = true; }
        if (pc.acTouch instanceof Stat) { pc.acTouch.addModifier(val, 'dodge', sourceName); pc.acTouch.modifiers[pc.acTouch.modifiers.length - 1].isItem = true; }
      }
    }
  }
}

export function applyItemModifiers(pc) {
  if (!pc || !Array.isArray(pc.items)) return;

  pc.items.forEach(item => {
    if (!item || !item.isEquipped) return;
    const effects = Array.isArray(item.effects) ? item.effects : [];
    const sourceName = item.name || 'Magic Item';
    effects.forEach(eff => applySingleItemEffect(pc, eff, sourceName));
  });

  // Apply unconditional active Item Set bonuses
  const setBonusData = calculateItemSetBonuses(pc);
  if (Array.isArray(setBonusData.setEffects)) {
    setBonusData.setEffects.forEach(eff => {
      applySingleItemEffect(pc, eff, eff.source || 'Item Set Bonus');
    });
  }
}

