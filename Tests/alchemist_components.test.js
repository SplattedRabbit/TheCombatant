import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Combatant } from '../js/models/Combatant.js';
import {
  getAlchemistSavantLevel,
  isAlchemistSavant,
  checkSpellComponentAvailability,
  consumeSpellReagents,
} from '../js/rules/alchemistComponentRules.js';

test('isAlchemistSavant and getAlchemistSavantLevel gate strictly on alchemist_savant', () => {
  const wizardOnly = new Combatant({
    name: 'Plain Wizard',
    classes: [{ classType: 'wizard', level: 8 }],
  });
  assert.equal(isAlchemistSavant(wizardOnly), false);
  assert.equal(getAlchemistSavantLevel(wizardOnly), 0);

  const savant = new Combatant({
    name: 'Janmari',
    classes: [
      { classType: 'wizard', level: 5 },
      { classType: 'alchemist_savant', level: 3 },
    ],
  });
  assert.equal(isAlchemistSavant(savant), true);
  assert.equal(getAlchemistSavantLevel(savant), 3);
});

test('consumeSpellReagents strictly ignores non-savants, blocks missing reagents, consumes materials, and keeps foci', () => {
  const wizardOnly = new Combatant({
    name: 'Plain Wizard',
    classes: [{ classType: 'wizard', level: 8 }],
  });
  assert.deepEqual(consumeSpellReagents(wizardOnly, 'continual_flame'), { ok: true, missing: [], consumed: [] });

  const savant = new Combatant({
    name: 'Janmari',
    classes: [
      { classType: 'wizard', level: 5 },
      { classType: 'alchemist_savant', level: 3 },
    ],
    alchemistComponents: {
      reagentStock: { platinum_rings_50: 1 },
      entries: [],
    },
  });

  // Missing material component blocks cast
  assert.equal(checkSpellComponentAvailability(savant, 'continual_flame').ready, false);
  const blocked = consumeSpellReagents(savant, 'continual_flame');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.missing[0].id, 'ruby_dust_50');

  // Focus is required but NOT consumed
  const focusRes = consumeSpellReagents(savant, 'shield_other');
  assert.equal(focusRes.ok, true);
  assert.equal(focusRes.consumed.length, 0);
  assert.equal(savant.alchemistComponents.reagentStock.platinum_rings_50, 1);

  // Material component IS consumed on cast
  savant.alchemistComponents.reagentStock.ruby_dust_50 = 2;
  assert.equal(checkSpellComponentAvailability(savant, 'continual_flame').ready, true);
  const matRes = consumeSpellReagents(savant, 'continual_flame');
  assert.equal(matRes.ok, true);
  assert.equal(matRes.consumed.length, 1);
  assert.equal(savant.alchemistComponents.reagentStock.ruby_dust_50, 1);

  // JSON roundtrip preserves reagentStock
  const reloaded = new Combatant(JSON.parse(JSON.stringify(savant)));
  assert.equal(reloaded.alchemistComponents.reagentStock.ruby_dust_50, 1);
});
