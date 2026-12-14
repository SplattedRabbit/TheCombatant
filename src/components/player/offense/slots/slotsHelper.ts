/**
 * @module    slotsHelper
 * @summary   Helper functions for active equipment slot rendering and two-handed detection.
 */

import { WeaponRegistry } from '@core/models/Weapon.js';
import type { Weapon } from '../../../../types/combat';

export function isWeaponTwoHanded(w: Weapon | null | undefined): boolean {
  if (!w) return false;
  const def = (w.type ? WeaponRegistry[w.type] : undefined) || { isBow: false, isComposite: false };
  const isTwoHandedRanged =
    w.grip === 'rng' &&
    (def.isBow || def.isComposite || w.type === 'light_crossbow' || w.type === 'heavy_crossbow' || w.type === 'other_ranged');
  return w.grip === '2h' || w.grip === '2H' || isTwoHandedRanged;
}
