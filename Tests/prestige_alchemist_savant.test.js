import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Combatant } from '../js/models/Combatant.js';
import { validatePrestigeClassPrereqs } from '../js/rules/classValidation.js';
import { getPrestigeClassFeatures } from '../js/rules/prestigeClassEngine.js';
import { getEffectiveCasterLevel } from '../js/rules/RulesSpells.js';
import { PRESTIGE_CLASSES_REGISTRY } from '../js/data/prestigeClasses-data.js';
import { isClassSkillForClass } from '../js/rules/RulesSkills.js';

test('Alchemist Savant prerequisites validate craft ranks, Brew Potion, Skill Focus, and 3rd-level arcane spells', () => {
  const missing = new Combatant({
    name: 'Novice Mage',
    classes: [{ classType: 'wizard', level: 3 }],
    skills: { craft: { ranks: 4, misc: 0, specialty: 'Alchemy' } },
    feats: [{ id: 'brew_potion' }]
  });

  const failRes = validatePrestigeClassPrereqs(missing, 'alchemist_savant');
  assert.equal(failRes.success, false);
  assert.equal(failRes.errors.length, 3); // craft 8, skill_focus, arcane 3

  const wrongSkillFocus = new Combatant({
    name: 'Wrong Focus',
    classes: [{ classType: 'wizard', level: 5 }],
    skills: { craft: { ranks: 8, misc: 0, specialty: 'Alchemy' } },
    feats: [{ id: 'brew_potion' }, { id: 'skill_focus', option: 'hide' }]
  });
  const wrongRes = validatePrestigeClassPrereqs(wrongSkillFocus, 'alchemist_savant');
  assert.equal(wrongRes.success, false);
  assert.equal(wrongRes.errors.length, 1);
  assert.match(wrongRes.errors[0], /Skill Focus \(Craft\)/i);

  const qualified = new Combatant({
    name: 'Janmari',
    classes: [{ classType: 'wizard', level: 5 }],
    skills: { craft: { ranks: 8, misc: 0, specialty: 'Alchemy' } },
    feats: [{ id: 'brew_potion' }, { id: 'skill_focus', option: 'craft' }]
  });

  const passRes = validatePrestigeClassPrereqs(qualified, 'alchemist_savant');
  assert.equal(passRes.success, true);
  assert.equal(passRes.errors.length, 0);

  const qualifiedVariant = new Combatant({
    name: 'Janmari Variant',
    classes: [{ classType: 'wizard', level: 5 }],
    skills: { craft: { ranks: 8, misc: 0, specialty: 'Alchemy' } },
    feats: [{ id: 'brew_potion' }, { id: 'skill_focus', option: 'Craft (alchemy)' }]
  });
  assert.equal(validatePrestigeClassPrereqs(qualifiedVariant, 'alchemist_savant').success, true);
});

test('Alchemist Savant progression unlocks features on the right levels and excludes infusions', () => {
  const expectedPotions = [1, 1, 2, 2, 3];
  for (let lvl = 1; lvl <= 5; lvl++) {
    const pc = new Combatant({
      name: `Savant ${lvl}`,
      classes: [
        { classType: 'wizard', level: 5 },
        { classType: 'alchemist_savant', level: lvl }
      ],
      prestigeSpellLinks: { alchemist_savant: 'wizard' }
    });

    const f = getPrestigeClassFeatures(pc, 'alchemist_savant');
    assert.equal(f.efficientAlchemyPotionsPerDay, expectedPotions[lvl - 1]);
    assert.equal(f.poisonUse, true);
    assert.equal(f.brewSpellvial, lvl >= 2);
    assert.equal(f.createAlchemicalMixture, lvl >= 4);
    assert.equal(f.brewUniversalPotion, lvl >= 5);
    assert.equal(f.spellLink, 'wizard');
    assert.equal(getEffectiveCasterLevel(pc, 'wizard'), 5 + lvl);
  }

  const rawText = PRESTIGE_CLASSES_REGISTRY.alchemist_savant?.ui?.rawText || '';
  assert.equal(/infusion/i.test(rawText), false);
});

test('Alchemist Savant class skills and craft specialty persist across JSON roundtrip', () => {
  assert.equal(isClassSkillForClass('craft', 'alchemist_savant'), true);
  assert.equal(isClassSkillForClass('appraise', 'alchemist_savant'), true);
  assert.equal(isClassSkillForClass('heal', 'alchemist_savant'), true);
  assert.equal(isClassSkillForClass('spellcraft', 'alchemist_savant'), true);
  assert.equal(isClassSkillForClass('hide', 'alchemist_savant'), false);

  const pc = new Combatant({
    name: 'Brewer',
    skills: { craft: { ranks: 8, misc: 0, specialty: 'Alchemy' } }
  });
  const reloaded = new Combatant(JSON.parse(JSON.stringify(pc)));
  assert.equal(reloaded.skills.craft.specialty, 'Alchemy');
});
