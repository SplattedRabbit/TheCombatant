/**
 * @module    mobileSpellUtils
 * @summary   Shared caster profile and level derivation helper for the Mobile Spell Companion.
 * @exports   getCasterProfile, CasterProfile
 * @reads     pc.classes, pc.spellSlots, pc.int, pc.wis, pc.cha
 * @depends   attributeHelper
 */

import { getAblMod } from '../player/attributeHelper';
import type { CharClass, Combatant } from '../../types/combat';

const CASTER_CLASSES = [
  'cleric',
  'wizard',
  'sorcerer',
  'bard',
  'druid',
  'paladin',
  'ranger',
  'duskblade',
  'beguiler',
  'assassin',
];

const PREPARED_CLASSES = ['wizard', 'cleric', 'druid', 'paladin', 'ranger', 'duskblade'];
const SPONTANEOUS_CLASSES = ['sorcerer', 'bard', 'beguiler', 'assassin'];
const CANTRIP_CLASSES = ['cleric', 'wizard', 'sorcerer', 'bard', 'druid'];

export interface CasterProfile {
  activeCasters: CharClass[];
  hasCasterClass: boolean;
  hasPrepared: boolean;
  hasSpontaneous: boolean;
  allLevels: number[];
  casterMod: number;
  casterSummary: string;
}

export function getCasterProfile(pc: Combatant): CasterProfile {
  const classes = Array.isArray(pc.classes) ? pc.classes : [];
  const activeCasters = classes.filter((c) => CASTER_CLASSES.includes(c.classType));
  const hasCasterClass = activeCasters.length > 0;
  const hasPrepared = activeCasters.some((c) => PREPARED_CLASSES.includes(c.classType));
  const hasSpontaneous = activeCasters.some((c) => SPONTANEOUS_CLASSES.includes(c.classType));
  const hasCantrips =
    !hasCasterClass || classes.some((c) => CANTRIP_CLASSES.includes(c.classType));

  const minLvl = hasCantrips ? 0 : 1;
  let maxLvl = 9;
  if (activeCasters.length === 1 && ['paladin', 'ranger'].includes(activeCasters[0].classType)) {
    maxLvl = 4;
  } else if (activeCasters.length === 1 && activeCasters[0].classType === 'bard') {
    maxLvl = 6;
  } else if (
    activeCasters.length === 1 &&
    ['duskblade', 'beguiler'].includes(activeCasters[0].classType)
  ) {
    maxLvl = 5;
  }

  const allLevels: number[] = [];
  for (let i = minLvl; i <= maxLvl; i++) {
    const slot = pc.spellSlots?.[i];
    if (slot && (slot.max > 0 || slot.used > 0 || i <= 3)) {
      allLevels.push(i);
    }
  }
  if (allLevels.length === 0) {
    for (let i = minLvl; i <= Math.min(3, maxLvl); i++) allLevels.push(i);
  }

  const intMod = getAblMod(typeof pc.int === 'number' ? pc.int : 10);
  const wisMod = getAblMod(typeof pc.wis === 'number' ? pc.wis : 10);
  const chaMod = getAblMod(typeof pc.cha === 'number' ? pc.cha : 10);

  let casterMod = Math.max(intMod, wisMod, chaMod);
  if (activeCasters.some((c) => ['wizard', 'duskblade', 'beguiler', 'assassin'].includes(c.classType))) {
    casterMod = intMod;
  } else if (activeCasters.some((c) => ['cleric', 'druid', 'paladin', 'ranger'].includes(c.classType))) {
    casterMod = wisMod;
  } else if (activeCasters.some((c) => ['sorcerer', 'bard'].includes(c.classType))) {
    casterMod = chaMod;
  }

  const casterSummary = activeCasters
    .map((c) => `${c.classType.charAt(0).toUpperCase()}${c.classType.slice(1)} ${c.level}`)
    .join(' / ');

  return {
    activeCasters,
    hasCasterClass,
    hasPrepared,
    hasSpontaneous,
    allLevels,
    casterMod,
    casterSummary: casterSummary || 'Spellcaster',
  };
}
