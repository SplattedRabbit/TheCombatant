import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const SPELL_FILES = [
  'data/spells-phb.json',
  'data/spells-phb2.json',
  'data/spells-ca.json',
  'data/spells-cs.json',
];

test('All spells across all 4 spellbooks have sp.level equal to min(classLevels)', () => {
  for (const relPath of SPELL_FILES) {
    const spells = JSON.parse(fs.readFileSync(path.join(rootDir, relPath), 'utf8'));
    for (const [key, sp] of Object.entries(spells)) {
      if (Array.isArray(sp.classLevels) && sp.classLevels.length > 0) {
        const minLvl = Math.min(...sp.classLevels.map(c => c.level));
        assert.strictEqual(
          sp.level,
          minLvl,
          `${relPath} -> ${key}: sp.level (${sp.level}) must equal min(classLevels) (${minLvl})`
        );
      }
    }
  }
});

test('PHB & PHB2 RAW spell levels regression checks', () => {
  const phb = JSON.parse(fs.readFileSync(path.join(rootDir, 'data/spells-phb.json'), 'utf8'));
  const phb2 = JSON.parse(fs.readFileSync(path.join(rootDir, 'data/spells-phb2.json'), 'utf8'));

  const getClsLvl = (sp, cls) => sp.classLevels.find(c => c.class === cls)?.level;

  // Level 0 cantrips/orisons that were previously misclassified as level 1
  assert.strictEqual(phb.know_direction.level, 0);
  assert.strictEqual(getClsLvl(phb.know_direction, 'bard'), 0);
  assert.strictEqual(getClsLvl(phb.know_direction, 'druid'), 0);

  assert.strictEqual(phb.create_water.level, 0);
  assert.strictEqual(phb.virtue.level, 0);
  assert.strictEqual(phb.detect_poison.level, 0);
  assert.strictEqual(getClsLvl(phb.detect_poison, 'wizard'), 0);
  assert.strictEqual(getClsLvl(phb.detect_poison, 'sorcerer'), 0);
  assert.strictEqual(getClsLvl(phb.resistance, 'wizard'), 0);
  assert.strictEqual(getClsLvl(phb.resistance, 'sorcerer'), 0);

  // PHB class level fixes
  assert.strictEqual(getClsLvl(phb.cure_serious_wounds, 'cleric'), 3);
  assert.strictEqual(getClsLvl(phb.stone_shape, 'wizard'), 4);
  assert.strictEqual(getClsLvl(phb.stone_shape, 'sorcerer'), 4);
  assert.strictEqual(getClsLvl(phb.dispel_magic, 'wizard'), 3);
  assert.strictEqual(getClsLvl(phb.antimagic_field, 'wizard'), 6);
  assert.strictEqual(getClsLvl(phb.cure_light_wounds, 'ranger'), 2);

  // PHB2 Duskblade & Beguiler additions
  assert.strictEqual(getClsLvl(phb2.kelgores_fire_bolt, 'duskblade'), 1);
  assert.strictEqual(getClsLvl(phb2.dimension_hop, 'duskblade'), 2);
  assert.strictEqual(getClsLvl(phb2.energy_aegis, 'duskblade'), 3);
  assert.strictEqual(getClsLvl(phb2.legion_of_sentinels, 'beguiler'), 3);
  assert.strictEqual(getClsLvl(phb2.vertigo_field, 'beguiler'), 3);
});
