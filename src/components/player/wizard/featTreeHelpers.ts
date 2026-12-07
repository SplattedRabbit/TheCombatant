import { CombatFeats } from '@core/data/feats-data.js';
import { SKILLS_REGISTRY } from '@core/data/skills-data.js';
import { WeaponRegistry } from '@core/models/Weapon.js';
import { getFeatSlotsAtLevel } from './helpers';
import { isSkillFeat, isTotemFeat, getTotemSkills, getDragonShamanClassSkills, formatSkillName } from '../feats/skillFeatsHelper';

export interface FeatTreeNode {
  feat: any;
  depth: number;
}

export function collectClassGrantedFeatIds(levelConfigs?: any[], currentFeatSlots?: any[]): Set<string> {
  const ids = new Set<string>();
  if (Array.isArray(levelConfigs)) {
    levelConfigs.forEach((cfg, lvl) => {
      if (cfg?.classType) {
        const slots = getFeatSlotsAtLevel(lvl, cfg.classType, '', levelConfigs);
        slots.forEach(s => {
          if (s.defaultFeat) ids.add(s.defaultFeat);
        });
      }
    });
  }
  if (Array.isArray(currentFeatSlots)) {
    currentFeatSlots.forEach(s => {
      if (s.defaultFeat) ids.add(s.defaultFeat);
    });
  }
  return ids;
}

export function buildFeatTree(filteredFeats: any[]): FeatTreeNode[] {
  const list: FeatTreeNode[] = [];
  const visited = new Set<string>();

  const featsMap = new Map<string, any>();
  filteredFeats.forEach((item: any) => {
    const f = item?.feat || item;
    if (f?.id) featsMap.set(f.id, f);
  });

  const addFeatWithChildren = (featId: string, depth: number) => {
    if (visited.has(featId)) return;
    visited.add(featId);

    const feat = featsMap.get(featId) || CombatFeats.REGISTRY[featId];
    if (!feat) return;

    list.push({ feat, depth });

    Object.keys(CombatFeats.REGISTRY).forEach((childId) => {
      const child = CombatFeats.REGISTRY[childId];
      if (child.parent === featId && featsMap.has(childId)) {
        addFeatWithChildren(childId, depth + 1);
      }
    });
  };

  featsMap.forEach((feat, featId) => {
    if (!feat.parent || !featsMap.has(feat.parent)) {
      addFeatWithChildren(featId, 0);
    }
  });

  featsMap.forEach((_feat, featId) => {
    if (!visited.has(featId)) {
      addFeatWithChildren(featId, 0);
    }
  });

  return list;
}

export function filterDisplayFeats(params: {
  treeList: FeatTreeNode[];
  featSearch: string;
  featFilter: string;
  expandedParents: Set<string>;
  reqFeats: string[];
  activeFeatSlot: any;
  totemKey?: string;
}): FeatTreeNode[] {
  const { treeList, featSearch, featFilter, expandedParents, reqFeats, activeFeatSlot, totemKey } = params;
  const isSearching = featSearch.trim().length > 0;
  const isTargetPrCFilter = featFilter === 'prc_target';

  const visibleList: FeatTreeNode[] = [];
  treeList.forEach(item => {
    const feat = item.feat;
    let showItem = true;

    if (!isSearching && !isTargetPrCFilter && item.depth > 0) {
      let currentParentId = feat.parent;
      while (currentParentId) {
        if (!expandedParents.has(currentParentId)) {
          showItem = false;
          break;
        }
        const parentFeat = CombatFeats.REGISTRY[currentParentId];
        currentParentId = parentFeat ? parentFeat.parent : null;
      }
    }

    if (showItem) visibleList.push(item);
  });

  if (isTargetPrCFilter) {
    return visibleList.filter(item => reqFeats.includes(item.feat.id));
  }
  if (activeFeatSlot?.allowedFeats && activeFeatSlot.allowedFeats.length > 0) {
    return visibleList.filter(item => activeFeatSlot.allowedFeats.includes(item.feat.id));
  }
  if (featFilter === 'skill') {
    return visibleList.filter(item => isSkillFeat(item.feat));
  }
  if (featFilter === 'totem') {
    return visibleList.filter(item => isTotemFeat(item.feat, totemKey));
  }
  if (featFilter !== 'all' && ['combat', 'metamagic', 'item_creation', 'general'].includes(featFilter)) {
    return visibleList.filter(item => item.feat.category === featFilter);
  }
  return visibleList;
}

export function getOptionsForFeat(featDef: any, slotDef?: any, totemKey?: string): string[] {
  const optType = featDef?.optionType || slotDef?.optionType || (slotDef?.optionScope ? 'skill' : (slotDef?.defaultFeat === 'skill_focus' ? 'skill' : undefined));
  if (optType === 'weapon') {
    const weaponNames = Object.values(WeaponRegistry)
      .filter((w: any) => !w.key?.startsWith('other_'))
      .map((w: any) => w.nameEn || w.name);
    return Array.from(new Set(weaponNames)).sort((a: string, b: string) => a.localeCompare(b));
  }
  if (optType === 'school') {
    return [
      'Abjuration', 'Conjuration', 'Divination', 'Enchantment',
      'Evocation', 'Illusion', 'Necromancy', 'Transmutation'
    ];
  }
  if (optType === 'armor') {
    return ['Light Armor', 'Medium Armor', 'Heavy Armor', 'Shield', 'Tower Shield'];
  }
  if (optType === 'shield') {
    return ['Buckler', 'Heavy shield', 'Light shield', 'Tower shield'];
  }
  const tKey = totemKey || 'red';
  if (slotDef?.optionScope === 'totem') {
    return getTotemSkills(tKey).map(formatSkillName);
  }
  if (slotDef?.optionScope === 'class') {
    return getDragonShamanClassSkills(tKey).map(formatSkillName).sort((a: string, b: string) => a.localeCompare(b));
  }
  return Object.keys(SKILLS_REGISTRY).map(formatSkillName).sort((a, b) => a.localeCompare(b));
}
