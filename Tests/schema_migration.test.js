import test from 'node:test';
import assert from 'node:assert';
import { applyLoadedState, migrateLoadedState } from '../js/state/StorageManager.js';
import { CURRENT_SCHEMA_VERSION } from '../js/models/model-core.js';
import { getState } from '../js/state/state-core.js';

test('Phase C: migrateLoadedState upgrades legacy saves to CURRENT_SCHEMA_VERSION and populates prestigeSpellLinks', () => {
  const legacySave = {
    round: 1,
    combatants: [
      {
        id: 'pc-sw-1',
        name: 'Sniper',
        type: 'p',
        classes: [
          { classType: 'rogue', level: 3 },
          { classType: 'wizard', level: 5 },
          { classType: 'spellwarp_sniper', level: 2 },
        ],
      },
    ],
  };

  migrateLoadedState(legacySave);
  assert.strictEqual(legacySave.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.strictEqual(legacySave.combatants[0].prestigeSpellLinks.spellwarp_sniper, 'wizard');

  const ok = applyLoadedState(legacySave);
  assert.strictEqual(ok, true);
  assert.strictEqual(getState().schemaVersion, CURRENT_SCHEMA_VERSION);
});

test('Phase C2: migrateLoadedState normalizes legacy DE/EN fields on customSpells, items, dailyAbilities, and dmStash', () => {
  const legacySave = {
    round: 1,
    meta: {
      dmStash: {
        items: [{ id: 'stash-1', nameEn: 'Cloak of Resistance +2', nameDe: 'Umhang des Widerstands +2' }],
      },
    },
    combatants: [
      {
        id: 'pc-legacy-1',
        name: 'Aldric',
        type: 'p',
        customSpells: [
          { id: 'custom_1', nameEn: 'Arcane Bolt', nameDe: 'Arkaner Bolzen', descDe: 'Legacy desc' },
        ],
        items: [
          { id: 'item-1', nameDe: 'Ring of Protection +1', benefitDe: '+1 deflection' },
        ],
        dailyAbilities: [
          { name: 'Böses niederstrecken', max: 2, used: 1 },
          { name: 'Hände auflegen', max: 15, used: 0 },
          { name: 'Unbefleckter Körper (Empty Body)', max: 1, used: 0 },
        ],
      },
    ],
  };

  migrateLoadedState(legacySave);

  const pc = legacySave.combatants[0];
  assert.strictEqual(pc.customSpells[0].name, 'Arcane Bolt');
  assert.strictEqual('nameDe' in pc.customSpells[0], false);
  assert.strictEqual('nameEn' in pc.customSpells[0], false);
  assert.strictEqual(pc.customSpells[0].description, 'Legacy desc');

  assert.strictEqual(pc.items[0].name, 'Ring of Protection +1');
  assert.strictEqual(pc.items[0].benefit, '+1 deflection');
  assert.strictEqual('nameDe' in pc.items[0], false);
  assert.strictEqual('benefitDe' in pc.items[0], false);

  assert.strictEqual(pc.dailyAbilities[0].name, 'Smite Evil');
  assert.strictEqual(pc.dailyAbilities[1].name, 'Lay on Hands');
  assert.strictEqual(pc.dailyAbilities[2].name, 'Empty Body');

  assert.strictEqual(legacySave.meta.dmStash.items[0].name, 'Cloak of Resistance +2');
  assert.strictEqual('nameEn' in legacySave.meta.dmStash.items[0], false);
});
