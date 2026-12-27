import React, { useState, useMemo } from 'react';
import { CombatFeats } from '@core/data/feats-data.js';
import { PRESTIGE_PREREQS, CLASSES_LIST } from './constants';
import { DRAGON_TOTEMS } from '@core/rules/data/dragonTotems.js';
import type { DragonTotemDef } from '@core/rules/data/dragonTotems.js';
import { FeatOptionBanner } from './FeatOptionBanner';
import { WizardFeatRow } from './WizardFeatRow';
import {
  collectClassGrantedFeatIds,
  buildFeatTree,
  filterDisplayFeats,
  getOptionsForFeat,
} from './featTreeHelpers';
import type { LevelConfigDraft } from '../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from './helpers';
import type { FeatSlotDefinition } from './helpers.feats';
import type { FeatDefinition } from '../../../types/combat';
import { useRulebooks } from '../../../context/RulebookContext';

interface FeatsTabContentProps {
  currentConfig: LevelConfigDraft;
  currentDraft: DraftPCState | null;
  featSelectSlotIndex: number | null;
  featSearch: string;
  setFeatSearch: (val: string) => void;
  featFilter: string;
  setFeatFilter: (val: string) => void;
  activeFeatSlot: FeatSlotDefinition | null;
  filteredFeats: FeatDefinition[];
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
  currentLevelIndex: number;
  targetPrestigeClass?: string;
  levelConfigs?: LevelConfigDraft[];
  currentFeatSlots?: FeatSlotDefinition[];
}

export const FeatsTabContent: React.FC<FeatsTabContentProps> = ({
  currentConfig,
  currentDraft,
  featSelectSlotIndex,
  featSearch,
  setFeatSearch,
  featFilter,
  setFeatFilter,
  activeFeatSlot,
  filteredFeats,
  updateLevelConfig,
  currentLevelIndex,
  targetPrestigeClass,
  levelConfigs,
  currentFeatSlots
}) => {
  const { isSourceAllowed } = useRulebooks();
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set());

  const classGrantedFeatIds = useMemo(
    () => collectClassGrantedFeatIds(levelConfigs, currentFeatSlots),
    [levelConfigs, currentFeatSlots]
  );

  const reqFeats = useMemo(
    () => (targetPrestigeClass ? (PRESTIGE_PREREQS[targetPrestigeClass]?.feats || []) : []),
    [targetPrestigeClass]
  );
  const targetClassDef = targetPrestigeClass ? CLASSES_LIST.find(c => c.key === targetPrestigeClass) : null;

  const toggleParent = (featId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedParents(prev => {
      const next = new Set(prev);
      if (next.has(featId)) {
        next.delete(featId);
      } else {
        next.add(featId);
      }
      return next;
    });
  };

  // Build hierarchical tree identical to Playerscreen's CompendiumFeatsList
  const rulebookFeats = useMemo(
    () => filteredFeats.filter((f) => isSourceAllowed(f.source)),
    [filteredFeats, isSourceAllowed]
  );
  const treeList = useMemo(() => buildFeatTree(rulebookFeats), [rulebookFeats]);

  const totemKey: string | undefined = activeFeatSlot?.totemKey || currentConfig?.dragonTotem || (levelConfigs?.find((c: { dragonTotem?: string }) => c.dragonTotem)?.dragonTotem) || undefined;
  const totemDef: DragonTotemDef | undefined = totemKey ? DRAGON_TOTEMS[totemKey] : undefined;
  const totemName = totemDef ? (totemDef.name) : 'Totem';

  const displayFeats = useMemo(
    () =>
      filterDisplayFeats({
        treeList,
        featSearch,
        featFilter,
        expandedParents,
        reqFeats,
        activeFeatSlot,
        totemKey,
      }),
    [treeList, featSearch, featFilter, expandedParents, reqFeats, activeFeatSlot, totemKey]
  );

  const rawSlotVal = featSelectSlotIndex !== null ? (currentConfig?.feats?.[featSelectSlotIndex] || activeFeatSlot?.defaultFeat) : null;
  const currentSlotFeatId = typeof rawSlotVal === 'object' ? rawSlotVal?.id : rawSlotVal;
  const currentSlotOption = typeof rawSlotVal === 'object' ? rawSlotVal?.option : (featSelectSlotIndex !== null ? currentConfig?.featOptions?.[featSelectSlotIndex] : '');
  const currentSlotFeatDef = currentSlotFeatId ? CombatFeats.REGISTRY[currentSlotFeatId] : null;
  const needsOption = Boolean(activeFeatSlot?.hasOption || currentSlotFeatDef?.hasOption);

  const effectiveOptionType = currentSlotFeatDef?.optionType || activeFeatSlot?.optionType || (activeFeatSlot?.optionScope ? 'skill' : (activeFeatSlot?.defaultFeat === 'skill_focus' ? 'skill' : undefined));

  const availableOptionsForSlot = useMemo(() => {
    if (!needsOption) return [];
    return getOptionsForFeat(currentSlotFeatDef ?? undefined, activeFeatSlot, totemKey);
  }, [needsOption, currentSlotFeatDef, activeFeatSlot, totemKey]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minHeight: '420px' }}>
      {featSelectSlotIndex !== null && activeFeatSlot ? (
        <>
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder={`Search feat (${activeFeatSlot.label})...`}
              value={featSearch}
              onChange={(e) => setFeatSearch(e.target.value)}
              className="cinput"
              style={{
                flex: 1,
                padding: '4px 8px',
                fontSize: '11px',
                height: '24px',
                boxSizing: 'border-box'
              }}
            />
            
            <select
              value={featFilter}
              onChange={(e) => setFeatFilter(e.target.value)}
              className="cinput"
              style={{
                width: '130px',
                padding: '0 4px',
                fontSize: '11px',
                height: '24px',
                boxSizing: 'border-box'
              }}
            >
              <option value="all">All</option>
              {targetPrestigeClass && reqFeats.length > 0 && (
                <option value="prc_target">★ {targetClassDef?.name || 'Target Class'}</option>
              )}
              <option value="skill">Skill Feats</option>
              {totemKey && (
                <option value="totem">Totem Skills & Feats</option>
              )}
              {activeFeatSlot && activeFeatSlot.allowedCategories?.includes('combat') && (
                <option value="combat">Combat</option>
              )}
              {activeFeatSlot && activeFeatSlot.allowedCategories?.includes('metamagic') && (
                <option value="metamagic">Metamagic</option>
              )}
              {activeFeatSlot && activeFeatSlot.allowedCategories?.includes('item_creation') && (
                <option value="item_creation">Item Creation</option>
              )}
              {activeFeatSlot && activeFeatSlot.allowedCategories?.includes('general') && (
                <option value="general">General</option>
              )}
            </select>
          </div>

          {/* Dedicated Feat Option Selection Banner (e.g. Skill Focus, Weapon Focus) */}
          {needsOption && currentSlotFeatId && (
            <FeatOptionBanner
              currentConfig={currentConfig}
              currentLevelIndex={currentLevelIndex}
              featSelectSlotIndex={featSelectSlotIndex}
              currentSlotFeatId={currentSlotFeatId}
              currentSlotOption={currentSlotOption ?? ''}
              currentSlotFeatDef={currentSlotFeatDef ?? undefined}
              activeFeatSlot={activeFeatSlot}
              effectiveOptionType={effectiveOptionType}
              totemKey={totemKey}
              totemName={totemName}
              availableOptionsForSlot={availableOptionsForSlot}
              updateLevelConfig={updateLevelConfig}
            />
          )}

          <div
            style={{
              flex: 1,
              maxHeight: '420px',
              overflowY: 'auto',
              border: '1px solid var(--pb)',
              borderRadius: '3px',
              background: 'white',
              padding: '4px'
            }}
          >
            {displayFeats.length === 0 ? (
              <div style={{ padding: '20px', fontSize: '11px', fontStyle: 'italic', color: 'var(--inkl)', textAlign: 'center' }}>
                No matching feats found.
              </div>
            ) : (
              displayFeats.map((item) => {
                const feat = 'feat' in item ? item.feat : item;
                if (!feat || !feat.id) return null;
                return (
                  <WizardFeatRow
                    key={feat.id}
                    feat={feat}
                    depth={'depth' in item ? (item.depth || 0) : 0}
                    currentConfig={currentConfig}
                    currentDraft={currentDraft}
                    featSelectSlotIndex={featSelectSlotIndex}
                    activeFeatSlot={activeFeatSlot}
                    currentSlotFeatId={currentSlotFeatId ?? null}
                    currentSlotOption={currentSlotOption ?? ''}
                    reqFeats={reqFeats}
                    classGrantedFeatIds={classGrantedFeatIds}
                    expandedParents={expandedParents}
                    totemKey={totemKey}
                    totemName={totemName}
                    onToggleParent={toggleParent}
                    onSelectFeat={(featId) => {
                      const nextFeats = [...(currentConfig.feats || [])];
                      const featDef = CombatFeats.REGISTRY[featId];
                      if (featDef?.hasOption || activeFeatSlot?.hasOption) {
                        const options = getOptionsForFeat(featDef, activeFeatSlot, totemKey);
                        const defaultOpt = (currentSlotOption && options.includes(currentSlotOption)) ? currentSlotOption : (options[0] || '');
                        nextFeats[featSelectSlotIndex] = { id: featId, option: defaultOpt };
                        const nextOptions = { ...(currentConfig.featOptions || {}) };
                        nextOptions[featSelectSlotIndex] = defaultOpt;
                        updateLevelConfig(currentLevelIndex, 'featOptions', nextOptions);
                      } else {
                        nextFeats[featSelectSlotIndex] = featId;
                      }
                      updateLevelConfig(currentLevelIndex, 'feats', nextFeats);
                      setFeatSearch('');
                    }}
                    onDeselectFeat={() => {
                      const nextFeats = [...(currentConfig.feats || [])];
                      nextFeats[featSelectSlotIndex] = '';
                      updateLevelConfig(currentLevelIndex, 'feats', nextFeats);
                    }}
                  />
                );
              })
            )}
          </div>
        </>
      ) : (
        <div style={{ padding: '40px', fontSize: '12px', color: 'var(--inkl)', fontStyle: 'italic', textAlign: 'center' }}>
          Select a talentslot on the left to see available feats.
        </div>
      )}
    </div>
  );
};
