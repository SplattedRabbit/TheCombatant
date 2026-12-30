/**
 * @module    alchemistBrewRules
 * @summary   Pure D&D 3.5e brewing rules and Item payload builders for Alchemist Savant consumables:
 *            Potions (Lv. 1), Spellvials (Lv. 2, 150% cost), Alchemical Mixtures (Lv. 4),
 *            and Universal Potions (Lv. 5). Zero DOM/State imports.
 * @exports   getAlchemistMaxPotionsPerDay, calculatePotionPricing, getBrewableSpells, buildCraftedAlchemistItem
 * @reads     pc.classes, pc.learnedSpells
 * @stateOps  none
 * @depends   alchemistComponentRules.js
 * @notHere   UI modal -> BrewItemModal.tsx | State mutation -> CombatState.updatePCBatch
 */

import { getAlchemistSavantLevel } from './alchemistComponentRules.js';

export const SPLASH_WEAPON_OPTIONS = [
  { key: 'alchemists_fire', name: "Alchemist's Fire", effect: '1d6 fire on hit (+1d6 next round unless extinguished); 1 fire splash' },
  { key: 'acid', name: 'Acid Flask', effect: '1d6 acid on hit; 1 acid splash' },
];

/**
 * Returns Efficient Alchemy potions/spellvials per day limit (1 -> 2 at lv3 -> 3 at lv5).
 */
export function getAlchemistMaxPotionsPerDay(pc) {
  const savantLvl = getAlchemistSavantLevel(pc);
  if (savantLvl >= 5) return 3;
  if (savantLvl >= 3) return 2;
  return 1;
}

/**
 * Computes D&D 3.5e RAW market price, crafting gp cost, and RAW XP cost (for Milestone reference).
 */
export function calculatePotionPricing({ craftType, spellLevel = 1, casterLevel = 1, quantity = 1 }) {
  const qty = Math.max(1, Math.floor(Number(quantity) || 1));

  if (craftType === 'universal_potion') {
    const table = {
      1: { gp: 100, xp: 8 },
      2: { gp: 600, xp: 48 },
      3: { gp: 1500, xp: 120 },
    };
    const row = table[Math.min(3, Math.max(1, Math.floor(Number(spellLevel) || 1)))] || table[1];
    return {
      marketUnitGp: 0,
      craftUnitGp: row.gp,
      craftUnitXp: row.xp,
      totalMarketGp: 0,
      totalCraftGp: row.gp * qty,
      totalCraftXp: row.xp * qty,
      quantity: qty,
    };
  }

  const lvl = Math.max(0, Math.min(3, Math.floor(Number(spellLevel) || 0)));
  const minCl = lvl === 0 ? 1 : lvl === 1 ? 1 : lvl === 2 ? 3 : 5;
  const cl = Math.max(minCl, Math.floor(Number(casterLevel) || minCl));
  const baseMarket = lvl === 0 ? 25 * cl : lvl * cl * 50;
  const marketUnitGp = craftType === 'spellvial' ? Math.round(baseMarket * 1.5) : baseMarket;
  const craftUnitGp = marketUnitGp * 0.5;
  const craftUnitXp = Math.ceil(marketUnitGp / 25);

  return {
    marketUnitGp,
    craftUnitGp,
    craftUnitXp,
    totalMarketGp: marketUnitGp * qty,
    totalCraftGp: craftUnitGp * qty,
    totalCraftXp: craftUnitXp * qty,
    quantity: qty,
  };
}

/**
 * Filters a character's learned spells to those eligible for potions/spellvials (level <= 3).
 */
export function getBrewableSpells(pc, registry = {}) {
  const learned = Array.isArray(pc?.learnedSpells) ? pc.learnedSpells : [];
  const custom = Array.isArray(pc?.customSpells) ? pc.customSpells : [];
  const customMap = new Map(custom.map((s) => [s.id || s.name, s]));

  return learned
    .map((key) => {
      const sp = registry[key] || customMap.get(key);
      if (!sp) return null;
      const lvl = Number(sp.level ?? 0);
      if (lvl > 3) return null;
      return { key, spell: sp, level: lvl };
    })
    .filter(Boolean)
    .sort((a, b) => a.level - b.level || String(a.spell.name || a.key).localeCompare(String(b.spell.name || b.key)));
}

/**
 * Builds a real Armory `Item` payload (compatible with Item.js, charges, activation, and Daily Reset protection).
 */
export function buildCraftedAlchemistItem({
  craftType,
  spellKey = '',
  spellName = '',
  spellLevel = 1,
  casterLevel = 1,
  quantity = 1,
  splashKey = 'alchemists_fire',
  secondaryLabel = '',
  isPoisonMixture = false,
  idFactory = null,
}) {
  const qty = Math.max(1, Math.floor(Number(quantity) || 1));
  const pricing = calculatePotionPricing({ craftType, spellLevel, casterLevel, quantity: qty });
  const id = typeof idFactory === 'function' ? idFactory() : `item_alc_${Date.now()}`;

  if (craftType === 'universal_potion') {
    const maxLvl = Math.min(3, Math.max(1, Math.floor(Number(spellLevel) || 1)));
    return {
      id,
      name: `Universal Potion (Max Lv. ${maxLvl})`,
      category: 'potion',
      slot: 'slotless',
      isEquipped: false,
      charges: { current: qty, max: qty },
      activation: {
        actionType: 'move',
        costType: 'charges',
        cost: 1,
        effectDescription: `Uncharged Universal Potion (max ${maxLvl}${maxLvl === 1 ? 'st' : maxLvl === 2 ? 'nd' : 'rd'}-level arcane spell, ≤ 1 min casting time). Shake as a Move Action to imbue any known eligible arcane spell without spending a spell slot. Cost: ${pricing.craftUnitGp} gp (RAW: ${pricing.craftUnitXp} XP, Milestone: check DM).`,
        appliedBuffKey: '',
      },
      effects: [],
    };
  }

  if (craftType === 'mixture') {
    const splash = SPLASH_WEAPON_OPTIONS.find((s) => s.key === splashKey) || SPLASH_WEAPON_OPTIONS[0];
    const second = secondaryLabel.trim() || spellName || 'Spellvial';
    const poisonNote = isPoisonMixture
      ? ' Poison substitution requires Craft (poisonmaking) 4 ranks; injury poison triggers only if the splash weapon deals damage.'
      : '';
    return {
      id,
      name: `Alchemical Mixture: ${splash.name} + ${second}`,
      category: 'consumable',
      slot: 'slotless',
      isEquipped: false,
      charges: { current: qty, max: qty },
      activation: {
        actionType: 'standard',
        costType: 'charges',
        cost: 1,
        effectDescription: `Thrown ranged touch attack (10 ft. increment). Direct hit applies BOTH effects simultaneously: (1) ${splash.name}: ${splash.effect}; (2) ${second}.${poisonNote}`,
        appliedBuffKey: '',
      },
      effects: [],
    };
  }

  const label = spellName || spellKey || 'Unknown Spell';
  const minCl = spellLevel === 0 ? 1 : spellLevel === 1 ? 1 : spellLevel === 2 ? 3 : 5;
  const effCl = Math.max(minCl, Math.floor(Number(casterLevel) || minCl));

  if (craftType === 'spellvial') {
    return {
      id,
      name: `Spellvial of ${label} (CL ${effCl})`,
      category: 'consumable',
      slot: 'slotless',
      isEquipped: false,
      charges: { current: qty, max: qty },
      activation: {
        actionType: 'standard',
        costType: 'charges',
        cost: 1,
        effectDescription: `Thrown ranged touch attack (10 ft. increment, no splash). Hit affects target as ${label} (CL ${effCl}; normal saves & SR apply). Drinking has no effect. Market: ${pricing.marketUnitGp} gp (150% potion), Craft: ${pricing.craftUnitGp} gp (RAW: ${pricing.craftUnitXp} XP).`,
        appliedBuffKey: '',
      },
      effects: [],
    };
  }

  // Standard Potion
  return {
    id,
    name: `Potion of ${label} (CL ${effCl})`,
    category: 'potion',
    slot: 'slotless',
    isEquipped: false,
    charges: { current: qty, max: qty },
    activation: {
      actionType: 'standard',
      costType: 'charges',
      cost: 1,
      effectDescription: `Drink to gain the effect of ${label} (CL ${effCl}). Market: ${pricing.marketUnitGp} gp, Craft: ${pricing.craftUnitGp} gp (RAW: ${pricing.craftUnitXp} XP).`,
      appliedBuffKey: spellKey || '',
    },
    effects: [],
  };
}
