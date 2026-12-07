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
