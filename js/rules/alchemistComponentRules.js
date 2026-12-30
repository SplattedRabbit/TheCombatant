/**
 * @module    alchemistComponentRules
 * @summary   Pure D&D 3.5e helper rules for the Alchemist Savant-exclusive Reagents Inventory
 *            (class gate, cast-time availability check, and consumption).
 * @exports   getAlchemistSavantLevel, isAlchemistSavant, createDefaultAlchemistComponents, checkSpellComponentAvailability, consumeSpellReagents
 * @reads     pc.classes, pc.alchemistComponents
 * @stateOps  none
 * @depends   reagents-data.js
 * @notHere   UI rendering -> AlchemistComponentsPanel.tsx | Brewing rules -> alchemistBrewRules.js
 */

import { getReagentsForSpell } from '../data/reagents-data.js';

/**
 * Returns the character's Alchemist Savant class level (0 if not an Alchemist Savant).
 */
export function getAlchemistSavantLevel(pc) {
  if (!pc || !Array.isArray(pc.classes)) return 0;
  const cls = pc.classes.find((c) => c && c.classType === 'alchemist_savant');
  return cls ? (Number(cls.level) || 0) : 0;
}

/**
 * Strict class gate: true only for characters with at least 1 level in Alchemist Savant.
 */
export function isAlchemistSavant(pc) {
  return getAlchemistSavantLevel(pc) >= 1;
}

/**
 * Returns a fresh default state object for pc.alchemistComponents.
 */
export function createDefaultAlchemistComponents() {
  return {
    reagentStock: {},
    entries: [],
  };
}

/**
 * Checks whether a spell's required expensive component or focus is available in the Alchemist Savant's stock.
 * Non-savants and spells without catalogued expensive/focus reagents are always considered ready.
 */
export function checkSpellComponentAvailability(pc, spellKey) {
  if (!isAlchemistSavant(pc)) {
    return { ready: true, missingReason: null, entry: null };
  }
  const stock = pc?.alchemistComponents?.reagentStock || {};
  const catalogReagents = getReagentsForSpell(spellKey);
  if (catalogReagents.length > 0) {
    const missing = catalogReagents.filter((r) => (Number(stock[r.id]) || 0) < 1);
    if (missing.length > 0) {
      return {
        ready: false,
        missingReason: `Missing ${missing.map((r) => `${r.name} (${r.costGp} gp)`).join(', ')}`,
        entry: null,
      };
    }
    return { ready: true, missingReason: null, entry: null };
  }
  return { ready: true, missingReason: null, entry: null };
}

/**
 * Pure helper invoked ONLY at cast time for Alchemist Savants.
 * - Immediately returns no-op for non-Alchemist-Savant characters.
 * - Checks all canonical expensive reagents/foci required by spellKey.
 * - If any is missing (qty < 1), returns { ok: false, missing, consumed: [] } without mutating stock.
 * - Otherwise decrements consumable material reagents by 1 (foci are reusable and untouched).
 */
export function consumeSpellReagents(pc, spellKey) {
  if (!isAlchemistSavant(pc)) {
    return { ok: true, missing: [], consumed: [] };
  }
  const catalogReagents = getReagentsForSpell(spellKey);
  if (catalogReagents.length === 0) {
    return { ok: true, missing: [], consumed: [] };
  }
  if (!pc.alchemistComponents) {
    pc.alchemistComponents = createDefaultAlchemistComponents();
  }
  if (!pc.alchemistComponents.reagentStock) {
    pc.alchemistComponents.reagentStock = {};
  }
  const stock = pc.alchemistComponents.reagentStock;
  const missing = catalogReagents.filter((r) => (Number(stock[r.id]) || 0) < 1);
  if (missing.length > 0) {
    return { ok: false, missing, consumed: [] };
  }
  const consumed = [];
  catalogReagents.forEach((r) => {
    if (r.kind === 'material') {
      const nextQty = Math.max(0, (Number(stock[r.id]) || 0) - 1);
      if (nextQty === 0) {
        delete stock[r.id];
      } else {
        stock[r.id] = nextQty;
      }
      consumed.push(r);
    }
  });
  return { ok: true, missing: [], consumed };
}
