import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getAlchemistMaxPotionsPerDay,
  calculatePotionPricing,
  buildCraftedAlchemistItem,
} from '../js/rules/alchemistBrewRules.js';
import { Combatant } from '../js/models/Combatant.js';
import { CombatState } from '../js/state.js';
import { resetDailyResources } from '../js/state/pc/PCFeatsSpells.js';

test('getAlchemistMaxPotionsPerDay scales 1 -> 2 -> 3 at levels 1, 3, and 5', () => {
  assert.equal(getAlchemistMaxPotionsPerDay({ classes: [{ classType: 'alchemist_savant', level: 1 }] }), 1);
  assert.equal(getAlchemistMaxPotionsPerDay({ classes: [{ classType: 'alchemist_savant', level: 2 }] }), 1);
  assert.equal(getAlchemistMaxPotionsPerDay({ classes: [{ classType: 'alchemist_savant', level: 3 }] }), 2);
  assert.equal(getAlchemistMaxPotionsPerDay({ classes: [{ classType: 'alchemist_savant', level: 5 }] }), 3);
});

test('calculatePotionPricing computes RAW potion, 150% spellvial, and universal potion costs', () => {
  const holdPotion = calculatePotionPricing({ craftType: 'potion', spellLevel: 3, casterLevel: 5, quantity: 1 });
  assert.equal(holdPotion.marketUnitGp, 750);
  assert.equal(holdPotion.craftUnitGp, 375);

  const holdSpellvial = calculatePotionPricing({ craftType: 'spellvial', spellLevel: 3, casterLevel: 5, quantity: 2 });
  assert.equal(holdSpellvial.marketUnitGp, 1125);
  assert.equal(holdSpellvial.totalMarketGp, 2250);

  const univ2 = calculatePotionPricing({ craftType: 'universal_potion', spellLevel: 2, quantity: 1 });
  assert.equal(univ2.craftUnitGp, 600);
  assert.equal(univ2.craftUnitXp, 48);
});

test('crafted items land as finite consumables and are NOT refilled on resetDailyResources', () => {
  const vial = buildCraftedAlchemistItem({
    craftType: 'spellvial',
    spellKey: 'hold_person',
    spellName: 'Hold Person',
    spellLevel: 3,
    casterLevel: 5,
    quantity: 2,
  });
  vial.charges.current = 0;

  const mixture = buildCraftedAlchemistItem({
    craftType: 'mixture',
    splashKey: 'alchemists_fire',
    secondaryLabel: 'Spellvial of Hold Person',
    quantity: 1,
  });
  mixture.charges.current = 0;

  const pc = new Combatant({
    name: 'Janmari',
    classes: [{ classType: 'wizard', level: 5 }, { classType: 'alchemist_savant', level: 4 }],
    items: [vial, mixture],
  });

  CombatState.applyLoadedState({ activePC: pc, combatants: [pc] });
  resetDailyResources();

  const updated = CombatState.getActivePC();
  assert.equal(updated.items[0].charges.current, 0);
  assert.equal(updated.items[1].charges.current, 0);
});
