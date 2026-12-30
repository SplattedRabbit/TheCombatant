import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  RULEBOOK_SOURCES,
  ALL_CHARACTER_SOURCES,
  normalizeSourceCode,
  ensureValidAllowedSources,
  hasConfiguredAllowedSources,
  resolveAllowedSources,
  isSourceAllowed
} from '../js/rules/sourceRegistry.js';
import { Combatant } from '../js/models/Combatant.js';

test('RULEBOOK_SOURCES contains exactly the 6 character books with PHB required', () => {
  assert.deepEqual(ALL_CHARACTER_SOURCES, ['phb', 'dmg', 'phb2', 'ca', 'cs', 'moe']);
  const phb = RULEBOOK_SOURCES.find((s) => s.id === 'phb');
  assert.equal(phb?.required, true);
  assert.equal(RULEBOOK_SOURCES.some((s) => s.id === 'mic'), false);
});

test('normalizeSourceCode maps page citations and book variants cleanly', () => {
  assert.equal(normalizeSourceCode('PHB2 p.33'), 'phb2');
  assert.equal(normalizeSourceCode('phb ii'), 'phb2');
  assert.equal(normalizeSourceCode('CS p.35'), 'cs');
  assert.equal(normalizeSourceCode('Complete Scoundrel'), 'cs');
  assert.equal(normalizeSourceCode('CAd'), 'ca');
  assert.equal(normalizeSourceCode('CA p.8'), 'ca');
  assert.equal(normalizeSourceCode('DMG'), 'dmg');
  assert.equal(normalizeSourceCode('MoE p.53'), 'moe');
  assert.equal(normalizeSourceCode('Magic of Eberron'), 'moe');
  assert.equal(normalizeSourceCode(''), 'phb');
  assert.equal(normalizeSourceCode(undefined), 'phb');
  assert.equal(normalizeSourceCode('unknown_source'), 'phb');
});

test('ensureValidAllowedSources always keeps phb and strips invalid IDs', () => {
  assert.deepEqual(ensureValidAllowedSources(['ca', 'invalid', 'mic', 'ca']), ['phb', 'ca']);
  assert.deepEqual(ensureValidAllowedSources([]), ['phb']);
});

test('hasConfiguredAllowedSources and resolveAllowedSources handle unset Combatant settings', () => {
  const unset = new Combatant({ name: 'Legacy Hero' });
  assert.equal(hasConfiguredAllowedSources(unset), false);
  assert.deepEqual(resolveAllowedSources(unset), ['phb', 'dmg', 'phb2', 'ca', 'cs', 'moe']);
  assert.equal(unset.toJSON().settings, undefined);

  const configured = new Combatant({
    name: 'Core Hero',
    settings: { allowedSources: ['phb', 'dmg'] }
  });
  assert.equal(hasConfiguredAllowedSources(configured), true);
  assert.deepEqual(resolveAllowedSources(configured), ['phb', 'dmg']);
  assert.deepEqual(configured.toJSON().settings, { allowedSources: ['phb', 'dmg'] });
});

test('isSourceAllowed filters disallowed sources while keeping homebrew/custom', () => {
  const allowed = ['phb', 'dmg'];
  assert.equal(isSourceAllowed('phb', allowed), true);
  assert.equal(isSourceAllowed('DMG', allowed), true);
  assert.equal(isSourceAllowed('PHB2 p.33', allowed), false);
  assert.equal(isSourceAllowed('CS p.35', allowed), false);
  assert.equal(isSourceAllowed('ca', allowed), false);
  assert.equal(isSourceAllowed('homebrew', allowed), true);
  assert.equal(isSourceAllowed('custom', allowed), true);
});
