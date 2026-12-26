import { CombatFeats } from '@core/data/feats-data.js';
import { PRESTIGE_PREREQS } from './constants';
import { isSkillFeat, isTotemFeat } from '../feats/skillFeatsHelper';
import type { LevelConfigDraft } from '../../../services/levelup/levelUpAdapter';
import type { FeatSlotDefinition } from './helpers.feats';
import type { FeatDefinition } from '../../../types/combat';

interface FilterWizardFeatsParams {
  activeFeatSlot: FeatSlotDefinition | null;
  featSearch: string;
  featFilter: string;
  levelConfigs: LevelConfigDraft[];
  targetPrestigeClass: string;
  currentConfig?: LevelConfigDraft;
}

export function filterWizardFeats({
  activeFeatSlot,
  featSearch,
  featFilter,
  levelConfigs,
  targetPrestigeClass,
  currentConfig,
}: FilterWizardFeatsParams): FeatDefinition[] {
  if (!activeFeatSlot) return [];
  const q = featSearch.toLowerCase().trim();
  const reqFeats = targetPrestigeClass ? (PRESTIGE_PREREQS[targetPrestigeClass]?.feats || []) : [];
  const totemKey =
    activeFeatSlot?.totemKey ||
    currentConfig?.dragonTotem ||
    levelConfigs?.find((c: { dragonTotem?: string }) => c.dragonTotem)?.dragonTotem;

  return Object.values(CombatFeats.REGISTRY).filter((feat: FeatDefinition) => {
    if (featFilter === 'prc_target') {
      if (!reqFeats.includes(feat.id)) return false;
    } else if (featFilter === 'skill') {
      if (!isSkillFeat(feat)) return false;
    } else if (featFilter === 'totem') {
      if (!isTotemFeat(feat, totemKey)) return false;
    } else if (featFilter !== 'all' && feat.category !== featFilter) {
      return false;
    }
    if (activeFeatSlot.allowedCategories && !activeFeatSlot.allowedCategories.includes(feat.category)) return false;
    if (q) {
      const featName = (feat.name || '').toLowerCase();
      const benefit = (feat.benefit || '').toLowerCase();
      const isSkillQuery = q.includes('skill') || q.includes('fertigkeit');
      const matchesSkill = isSkillQuery && isSkillFeat(feat);
      if (!featName.includes(q) && !benefit.includes(q) && !matchesSkill) return false;
    }
    return true;
  });
}
