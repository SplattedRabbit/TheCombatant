import React from 'react';
import { DRAGON_TOTEMS } from '@core/rules/data/dragonTotems.js';
import type { LevelConfigDraft, PrestigeSpellLinkEntry } from '../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from './helpers';
import type { FeatSlotDefinition } from './helpers.feats';
import type { CharClass } from '../../../types/combat';

interface UseLevelConfigSyncParams {
  currentConfig: LevelConfigDraft;
  currentDraft: DraftPCState | null;
  currentFeatSlots: FeatSlotDefinition[];
  currentLevelIndex: number;
  updateLevelConfig: <K extends keyof LevelConfigDraft>(lvlIdx: number, key: K, value: LevelConfigDraft[K]) => void;
}

export function useLevelConfigSync({
  currentConfig,
  currentDraft,
  currentFeatSlots,
  currentLevelIndex,
  updateLevelConfig,
}: UseLevelConfigSyncParams): void {
  // Sync prestige spell progression links if single arcane/divine class is available
  React.useEffect(() => {
    if (!currentConfig || !currentDraft) return;

    const classes: CharClass[] = currentDraft.classesList || currentDraft.draftPC?.classes || [];

    if (currentConfig.classType === 'mystic_theurge') {
      const arcaneOptions = classes.filter((cl: CharClass) => ['wizard', 'sorcerer', 'bard'].includes(cl.classType));
      const divineOptions = classes.filter((cl: CharClass) => ['cleric', 'druid', 'paladin', 'ranger'].includes(cl.classType));

      const rawMt = currentConfig.prestigeSpellLinks?.mystic_theurge;
      const links: PrestigeSpellLinkEntry = typeof rawMt === 'object' && rawMt !== null ? { ...rawMt } : {};
      let changed = false;

      if (arcaneOptions.length === 1 && links.arcane !== arcaneOptions[0].classType) {
        links.arcane = arcaneOptions[0].classType;
        changed = true;
      }
      if (divineOptions.length === 1 && links.divine !== divineOptions[0].classType) {
        links.divine = divineOptions[0].classType;
        changed = true;
      }

      if (changed) {
        updateLevelConfig(currentLevelIndex, 'prestigeSpellLinks', {
          ...currentConfig.prestigeSpellLinks,
          mystic_theurge: links,
        });
      }
    } else if (currentConfig.classType === 'arcane_trickster') {
      const arcaneOptions = classes.filter((cl: CharClass) => ['wizard', 'sorcerer', 'bard'].includes(cl.classType));

      const currentLink = currentConfig.prestigeSpellLinks?.arcane_trickster;
      if (arcaneOptions.length === 1 && currentLink !== arcaneOptions[0].classType) {
        updateLevelConfig(currentLevelIndex, 'prestigeSpellLinks', {
          ...currentConfig.prestigeSpellLinks,
          arcane_trickster: arcaneOptions[0].classType,
        });
      }
    }
  }, [currentConfig, currentDraft, currentLevelIndex, updateLevelConfig]);

  // Auto-populate fixed/class-granted default feats (e.g. Scribe Scroll for Wizard 1, Skill Focus for Dragon Shaman 2)
  React.useEffect(() => {
    if (!currentConfig || !currentFeatSlots || currentFeatSlots.length === 0) return;
    let changed = false;
    const nextFeats = Array.isArray(currentConfig.feats) ? [...currentConfig.feats] : [];
    const nextOptions: Record<number, string> = Array.isArray(currentConfig.featOptions)
      ? Object.fromEntries(currentConfig.featOptions.map((v, i) => [i, v]))
      : { ...(currentConfig.featOptions || {}) };
    currentFeatSlots.forEach((slot, sIdx) => {
      const existing = nextFeats[sIdx];
      const existingId = typeof existing === 'object' ? existing?.id : existing;
      if (slot.defaultFeat) {
        if (slot.hasOption) {
          if (!existingId || existingId !== slot.defaultFeat) {
            const totemKey = slot.totemKey || currentConfig.dragonTotem || 'red';
            const totem = DRAGON_TOTEMS[totemKey] || DRAGON_TOTEMS.red;
            const defaultOpt = slot.optionScope === 'totem' && totem.skills?.[0]
              ? totem.skills[0].split('_').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
              : 'Jump';
            const chosenOpt = (typeof existing === 'object' && existing?.option) || nextOptions[sIdx] || defaultOpt;
            nextFeats[sIdx] = { id: slot.defaultFeat, option: chosenOpt };
            nextOptions[sIdx] = chosenOpt;
            changed = true;
          }
        } else if (existingId !== slot.defaultFeat) {
          nextFeats[sIdx] = slot.defaultFeat;
          changed = true;
        }
      }
    });
    if (changed) {
      updateLevelConfig(currentLevelIndex, 'feats', nextFeats);
      updateLevelConfig(currentLevelIndex, 'featOptions', nextOptions);
    }
  }, [currentConfig, currentFeatSlots, currentLevelIndex, updateLevelConfig]);
}
