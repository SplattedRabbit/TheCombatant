import test from 'node:test';
import assert from 'node:assert';
import { createCombatant } from '../js/models/model-core.js';
import { getSpellSaveDC } from '../js/rules/RulesSpells.js';
import { recalculatePCStats } from '../js/state/pc/PCGeneral.js';
import { BattleTricksterRules } from '../js/rules/classes/BattleTricksterRules.js';
import { calculateSpentSkillPoints } from '../js/rules/RulesSkills.js';

test('Bug #1.1: getSpellSaveDC resolves class-specific attribute for multiclass casters and adds Spell Focus / Greater Spell Focus', () => {
  const pc = createCombatant({
    name: 'Mystic Theurge',
    type: 'p',
    int: 20, // +5
    wis: 14, // +2
    cha: 10, // +0
    classes: [
      { classType: 'wizard', level: 5 },
      { classType: 'cleric', level: 5 },
    ],
    feats: [
      { id: 'spell_focus', option: 'Evocation' },
      { id: 'greater_spell_focus', option: 'Evocation' },
      { id: 'spell_focus', option: 'Necromancy' },
    ],
  });

  const fireball = {
    id: 'fireball',
    school: 'Evocation',
    classLevels: [{ class: 'wizard', level: 3 }, { class: 'sorcerer', level: 3 }],
  };
  const holdPersonCleric = {
    id: 'hold_person',
    school: 'Enchantment',
    classLevels: [{ class: 'cleric', level: 2 }],
  };
  const inflictWounds = {
    id: 'inflict_moderate_wounds',
    school: 'Necromancy',
    classLevels: [{ class: 'cleric', level: 2 }],
  };

  // Wizard spell: 10 + 3 + INT (+5) + Spell Focus (+1) + Greater Spell Focus (+1) = 20
  assert.strictEqual(getSpellSaveDC(pc, fireball, 3), 20);
  // Cleric spell: 10 + 2 + WIS (+2) = 14 (NOT INT +5!)
  assert.strictEqual(getSpellSaveDC(pc, holdPersonCleric, 2), 14);
  // Cleric Necromancy spell with Spell Focus (Necromancy): 10 + 2 + WIS (+2) + 1 = 15
  assert.strictEqual(getSpellSaveDC(pc, inflictWounds, 2), 15);
});

test('Bug #1.2: Paladin + Shadowbane Inquisitor levels stack for Turn Undead (Complete Adventurer p. 69)', () => {
  const pc = createCombatant({
    name: 'Inquisitor',
    type: 'p',
    cha: 14, // +2 => 5 Turn Undead / day
    classes: [
      { classType: 'paladin', level: 2 },
      { classType: 'rogue', level: 1 },
      { classType: 'shadowbane_inquisitor', level: 2 }, // Effective Paladin Turn level = 4!
    ],
  });

  recalculatePCStats(pc);
  const turn = pc.dailyAbilities.find(a => a.name === 'Turn Undead');
  assert.ok(turn, 'Paladin 2 / Shadowbane Inquisitor 2 must unlock Turn Undead');
  assert.strictEqual(turn.max, 5);

  // Pure Rogue 5 / Shadowbane Inquisitor 4 (no Paladin) also unlocks Turn Undead
  const pureSbi = createCombatant({
    name: 'Pure SBI',
    type: 'p',
    cha: 12, // +1 => 4 Turn Undead / day
    classes: [
      { classType: 'rogue', level: 5 },
      { classType: 'shadowbane_inquisitor', level: 4 },
    ],
  });
  recalculatePCStats(pureSbi);
  const sbiTurn = pureSbi.dailyAbilities.find(a => a.name === 'Turn Undead');
  assert.ok(sbiTurn, 'Shadowbane Inquisitor 4+ without Paladin must unlock Turn Undead');
  assert.strictEqual(sbiTurn.max, 4);
});

test('Bug #1.3: Battle Trickster Tricky Fighting unlocks at level 3 and bonus tricks cost 0 skill points', () => {
  assert.strictEqual(BattleTricksterRules.getTrickyFightingBonus(1), 0);
  assert.strictEqual(BattleTricksterRules.getTrickyFightingBonus(2), 0);
  assert.strictEqual(BattleTricksterRules.getTrickyFightingBonus(3), 1);

  const pc = createCombatant({
    name: 'Trickster',
    type: 'p',
    classes: [
      { classType: 'rogue', level: 5 },
      { classType: 'battle_trickster', level: 3 },
    ],
    skillTricks: [
      { id: 'acrobatic_backstab', isBonus: true },
      { id: 'nimble_stand', isBonus: true },
      { id: 'spot_the_weak_point', isBonus: false },
    ],
  });

  // Only the 1 non-bonus trick costs 2 skill points
  assert.strictEqual(calculateSpentSkillPoints(pc), 2);
});
