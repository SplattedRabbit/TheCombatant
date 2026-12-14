import { describe, test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Combatant } from '../js/models/Combatant.js';
import { recalculatePCStats } from '../js/state/pc/PCGeneral.js';
import { calculateItemSetBonuses } from '../js/rules/RulesItems.js';
import { applyLoadedState, CombatState, getActivePC, importPCInventoryPackage, exportPCInventoryPackage } from '../js/state.js';
import { createInitialState } from '../js/models/model-core.js';

describe('Custom Item Sets & Set Effect Application', () => {
  beforeEach(() => {
    const fresh = createInitialState();
    fresh.combatants = [
      new Combatant({
        id: 'pc-cleric-1',
        name: 'Vane',
        type: 'pc',
        autoAC: true,
        baseBw: 30,
        wis: { base: 16 },
        classes: [{ type: 'cleric', level: 5 }],
      }).toJSON(),
    ];
    fresh.activeId = 'pc-cleric-1';
    applyLoadedState(fresh);
  });

  test('Combatant preserves customItemSets across toJSON and rehydration', () => {
    const pc = new Combatant({
      id: 'pc-test',
      name: 'Test',
      customItemSets: [
        {
          id: 'awakened_core',
          name: 'Armor of the Awakened Core',
          totalPieces: 4,
          bonuses: [{ requiredPieces: 2, description: 'Overflowing Life Essence', effects: [] }],
        },
      ],
    });
    const json = pc.toJSON();
    const rehydrated = new Combatant(json);
    assert.equal(rehydrated.customItemSets.length, 1);
    assert.equal(rehydrated.customItemSets[0].id, 'awakened_core');
    assert.equal(rehydrated.customItemSets[0].bonuses[0].requiredPieces, 2);
  });

  test('calculateItemSetBonuses shows 1/4 progress and activates 2/4 bonuses + applies unconditional Stat modifiers', () => {
    const pc = new Combatant({
      id: 'pc-set',
      name: 'Set Tester',
      autoAC: true,
      baseBw: 30,
      customItemSets: [
        {
          id: 'test_set',
          name: 'Test Relic Set',
          totalPieces: 4,
          bonuses: [
            {
              requiredPieces: 2,
              description: '+2 Resistance to all saves, +10 ft. speed, +2 vs. undead (conditional)',
              effects: [
                { type: 'save', target: 'all', value: 2, bonusType: 'resistance' },
                { type: 'speed', target: 'speed', value: 10, bonusType: 'enhancement' },
                { type: 'ac', target: 'deflection', value: 2, bonusType: 'deflection', condition: 'vs. undead' },
              ],
            },
          ],
        },
      ],
      items: [
        { name: 'Piece 1', slot: 'hands', isEquipped: true, setId: 'test_set', effects: [] },
        { name: 'Piece 2', slot: 'feet', isEquipped: false, setId: 'test_set', effects: [] },
      ],
    });

    // 1/4 equipped: appears in activeSets for progress, 0 activeBonuses
    const onePiece = calculateItemSetBonuses(pc);
    assert.equal(onePiece.activeSets.length, 1);
    assert.equal(onePiece.activeSets[0].equippedCount, 1);
    assert.equal(onePiece.activeSets[0].activeBonuses.length, 0);

    // 2/4 equipped: activates 2-piece bonus
    pc.items[1].isEquipped = true;
    recalculatePCStats(pc);

    const twoPieces = calculateItemSetBonuses(pc);
    assert.equal(twoPieces.activeSets[0].equippedCount, 2);
    assert.equal(twoPieces.activeSets[0].activeBonuses.length, 1);

    // Unconditional save (+2) & speed (+10) applied; conditional AC (+2 vs. undead) NOT applied
    assert.ok(pc.za.modifiers.some(m => m.source === 'Test Relic Set (2 Pieces)' && m.value === 2));
    assert.equal(pc.bw, 40);
    assert.ok(!pc.ac.modifiers.some(m => m.source === 'Test Relic Set (2 Pieces)'));
  });

  test('PCInventoryPackage imports and exports customItemSets cleanly (Armor of the Awakened Core)', () => {
    const pkg = {
      format: 'dnd35e-inventory-package',
      version: 1,
      packageName: 'Awakened Core Set',
      customItemSets: [
        {
          id: 'armor_of_the_awakened_core',
          name: 'Armor of the Awakened Core',
          totalPieces: 4,
          bonuses: [
            {
              requiredPieces: 2,
              description: 'Overflowing Life Essence: Gain 2x spell level temporary HP for 1 minute when healing an ally with a 1st-level or higher spell.',
              effects: [],
            },
          ],
        },
      ],
      items: [
        {
          name: 'Heart-Reliquary of the Awakened Core',
          slot: 'ring1',
          setId: 'armor_of_the_awakened_core',
          effects: [
            { type: 'attribute', target: 'wis', value: 2, bonusType: 'enhancement' },
            { type: 'skill', target: 'concentration', value: 2, bonusType: 'untyped' },
          ],
        },
        {
          name: 'Gauntlets of the Awakened Core',
          slot: 'hands',
          setId: 'armor_of_the_awakened_core',
          description: 'All cast healing spells heal +2 additional HP per spell level.',
          effects: [],
        },
      ],
    };

    const res = importPCInventoryPackage(pkg, { mode: 'merge', autoEquip: true });
    assert.equal(res.success, true);
    assert.equal(res.addedItems, 2);

    const pc = getActivePC();
    assert.equal(pc.customItemSets.length, 1);
    assert.equal(pc.wis.getValue(), pc.wis.base + 2); // +2 enhancement from Heart-Reliquary

    const setSummary = calculateItemSetBonuses(pc);
    assert.equal(setSummary.activeSets.length, 1);
    assert.equal(setSummary.activeSets[0].equippedCount, 2);
    assert.equal(setSummary.activeSets[0].activeBonuses.length, 1);

    const exported = exportPCInventoryPackage();
    assert.equal(exported.customItemSets.length, 1);
    assert.equal(exported.customItemSets[0].id, 'armor_of_the_awakened_core');
  });

  test('auto-discovers inline customSetDef on gifted single items without pc.customItemSets', () => {
    const pc = new Combatant({
      id: 'pc-gift',
      name: 'Gift Recipient',
      items: [
        {
          name: 'Gifted Set Ring',
          slot: 'ring1',
          isEquipped: true,
          setId: 'gifted_set',
          customSetDef: {
            id: 'gifted_set',
            name: 'Gifted Relic Set',
            totalPieces: 2,
            bonuses: [{ requiredPieces: 2, description: '+1 Luck to all saves', effects: [{ type: 'save', target: 'all', value: 1, bonusType: 'luck' }] }],
          },
          effects: [],
        },
        {
          name: 'Gifted Set Boots',
          slot: 'feet',
          isEquipped: true,
          setId: 'gifted_set',
          effects: [],
        },
      ],
    });

    recalculatePCStats(pc);
    const setSummary = calculateItemSetBonuses(pc);
    assert.equal(setSummary.activeSets.length, 1);
    assert.equal(setSummary.activeSets[0].set.name, 'Gifted Relic Set');
    assert.equal(setSummary.activeSets[0].activeBonuses.length, 1);
    assert.ok(pc.za.modifiers.some(m => m.source === 'Gifted Relic Set (2 Pieces)' && m.value === 1));
  });
});
