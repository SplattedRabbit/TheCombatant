/**
 * @module    registry
 * @summary   Centralized, modular collector for all character features (Base Classes, Prestige Classes, Racial Heritage).
 */

import type { UnifiedFeature } from './types.ts';
import type { CharClass, Combatant } from '../../../../types/combat.ts';
import { formatClassName } from './formatters.ts';
import { getCumulativeFeatures } from './cumulativeFeatures.ts';
import { getPHBCoreMartialFeatures } from './classes/phbCoreMartial.ts';
import { getPHBCoreCasterFeatures } from './classes/phbCoreCaster.ts';
import { getPHB2ClassFeatures } from './classes/phb2Classes.ts';
import { getCAClassFeatures } from './classes/caClasses.ts';
import { getCSPrestigeFeatures } from './prestige/csPrestige.ts';
import { getDMGPrestigeFeatures } from './prestige/dmgPrestige.ts';
import { getCAPrestigeFeatures } from './prestige/caPrestige.ts';
import { getMOEPrestigeFeatures } from './prestige/moePrestige.ts';
import { getRacialTraits } from './races/racialTraits.ts';
import { getGenericActiveACFFeatures } from './acfFeatures.ts';
import { PRESTIGE_CLASSES_REGISTRY } from '../../../../../js/data/prestigeClasses-data.js';
import { getPrestigeClassFeatures } from '../../../../../js/rules/prestigeClassEngine.js';

export * from './types.ts';
export * from './formatters.ts';

export function getAllUnifiedFeatures(pc: Combatant | null | undefined): UnifiedFeature[] {
  if (!pc) return [];

  const features: UnifiedFeature[] = [];
  const activeClasses = Array.isArray(pc.classes) ? pc.classes : [];
  const classMap = new Map<string, number>();
  activeClasses.forEach((c: CharClass) => {
    if (c?.classType) classMap.set(c.classType, c.level || 1);
  });

  // 1. Cumulative Multi-Source Features (Sneak Attack, Smite, Turn Undead, Lay on Hands)
  features.push(...getCumulativeFeatures(pc, classMap));

  // 2. Base Classes (PHB Core Martial & Caster, PHB2, Complete Adventurer)
  features.push(...getPHBCoreMartialFeatures(pc, classMap));
  features.push(...getPHBCoreCasterFeatures(pc, classMap));
  features.push(...getPHB2ClassFeatures(pc, classMap));
  features.push(...getCAClassFeatures(pc, classMap));

  // 3. Prestige Classes
  activeClasses.forEach((cls: CharClass) => {
    const prcType = cls.classType;
    if (!prcType) return;
    const prcLevel = cls.level || 1;
    const prcDef = PRESTIGE_CLASSES_REGISTRY[prcType];
    if (!prcDef) return;

    const computed = getPrestigeClassFeatures(pc, prcType);

    // Complete Scoundrel PrCs (Spellwarp Sniper, Battle Trickster)
    if (prcType === 'spellwarp_sniper' || prcType === 'battle_trickster') {
      features.push(...getCSPrestigeFeatures(pc, prcType, prcLevel, computed));
    }
    // DMG PrCs (Assassin, Arcane Trickster, Dragon Disciple, Mystic Theurge)
    else if (prcType === 'assassin' || prcType === 'arcane_trickster' || prcType === 'dragon_disciple' || prcType === 'mystic_theurge') {
      features.push(...getDMGPrestigeFeatures(pc, prcType, prcLevel, computed));
    }
    // Complete Adventurer PrCs (Shadowbane Inquisitor)
    else if (prcType === 'shadowbane_inquisitor') {
      features.push(...getCAPrestigeFeatures(pc, prcType, prcLevel, computed));
    }
    // Magic of Eberron PrCs (Alchemist Savant only)
    else if (prcType === 'alchemist_savant') {
      features.push(...getMOEPrestigeFeatures(pc, prcType, prcLevel, computed));
    }
    // Fallback for custom or newly added PrCs
    else {
      interface PrcUiRow {
        key?: string;
        featureKey?: string;
        label: string;
        format?: string;
        showIf?: (computedState: Record<string, unknown>) => boolean;
      }
      (prcDef.ui?.rows || []).forEach((row: PrcUiRow) => {
        if (row.showIf && !row.showIf(computed)) return;
        const featKey = row.key || row.featureKey;
        if (!featKey) return;
        const val = computed[featKey];
        if (val === undefined || val === null || val === false) return;

        const displayName = prcDef.name || formatClassName(prcType);
        features.push({
          id: `${prcType}_${featKey}`,
          name: row.label,
          source: `${displayName} Lv.${prcLevel}`,
          category: row.format === 'perDay' ? 'daily' : 'passive',
          typeLabel: row.format === 'perDay' ? 'Daily' : 'Passive',
          summary: `${row.label}: ${val}`,
          rawRules: `${row.label} is granted by ${displayName} at level ${prcLevel}.`,
          actionType: 'Passive',
        });
      });
    }
  });

  // 4. Racial Traits
  features.push(...getRacialTraits(pc));

  // 5. Active Alternative Class Features (ACFs) not already inlined
  const genericACFs = getGenericActiveACFFeatures(pc);
  genericACFs.forEach((acfFeat) => {
    if (!features.some((f) => f.id === acfFeat.id)) {
      features.push(acfFeat);
    }
  });

  // 6. Prioritize Specialist School / Arcane Specialization & Dragon Totem to ALWAYS be at the very top
  const totemIndex = features.findIndex((f) => f.id === 'dragon_shaman_totem_dragon');
  if (totemIndex > 0) {
    const [totemFeat] = features.splice(totemIndex, 1);
    features.unshift(totemFeat);
  }

  const specIndex = features.findIndex((f) => f.id === 'wizard_specialization');
  if (specIndex > 0) {
    const [specFeat] = features.splice(specIndex, 1);
    features.unshift(specFeat);
  }

  return features;
}
