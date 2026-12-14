/**
 * @module    Step3LevelConfig
 * @summary   Step 3 of character creation/leveling wizard: Level Timeline, Class & HP, Prestige Spell Links, and Tabs for Skills, Tricks, Feats & ACFs.
 *            Modularized with dedicated sub-components in ./levelConfig/
 */

import React from 'react';
import { CombatRules } from '@core/rules.js';
import { CLASSES_LIST } from './constants';
import { SkillsTabContent } from './SkillsTabContent';
import { SkillTricksTabContent } from './SkillTricksTabContent';
import { FeatsTabContent } from './FeatsTabContent';
import { ACFsTabContent } from './ACFsTabContent';
import { LevelHeaderAndStats } from './levelConfig/LevelHeaderAndStats';
import { FeatSlotsSidebar } from './levelConfig/FeatSlotsSidebar';
import { PrestigePrereqTrackerCard } from './levelConfig/PrestigePrereqTrackerCard';
import { DRAGON_TOTEMS } from '@core/rules/data/dragonTotems.js';
import type { LevelConfigDraft, PrestigeSpellLinkEntry } from '../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from './helpers';
import type { FeatSlotDefinition } from './helpers.feats';
import type { CharClass, FeatDefinition } from '../../../types/combat';

export interface Step3LevelConfigProps {
  levelConfigs: LevelConfigDraft[];
  currentLevelIndex: number;
  setCurrentLevelIndex: (idx: number) => void;
  currentConfig: LevelConfigDraft;
  currentDraft: DraftPCState | null;
  prevDraft: DraftPCState | null;
  completedDraft: DraftPCState | null;
  getClassHitDie: (cls: string) => number;
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
  activeTab: 'skills' | 'tricks' | 'feats' | 'acfs';
  setActiveTab: (tab: 'skills' | 'tricks' | 'feats' | 'acfs') => void;
  currentLevelRemainingSkillPoints: number;
  currentLevelMaxSkillPoints: number;
  skillSearch: string;
  setSkillSearch: (val: string) => void;
  featSelectSlotIndex: number | null;
  setFeatSelectSlotIndex: (idx: number | null) => void;
  featSearch: string;
  setFeatSearch: (val: string) => void;
  featFilter: string;
  setFeatFilter: (val: string) => void;
  currentFeatSlots: FeatSlotDefinition[];
  activeFeatSlot: FeatSlotDefinition | null;
  filteredFeats: FeatDefinition[];
  targetPrestigeClass?: string;
  alignmentEthical?: string;
  setAlignmentEthical?: (val: string) => void;
  alignmentMoral?: string;
  setAlignmentMoral?: (val: string) => void;
}

export const Step3LevelConfig: React.FC<Step3LevelConfigProps> = ({
  levelConfigs,
  currentLevelIndex,
  setCurrentLevelIndex,
  currentConfig,
  currentDraft,
  prevDraft,
  completedDraft,
  getClassHitDie,
  updateLevelConfig,
  activeTab,
  setActiveTab,
  currentLevelRemainingSkillPoints,
  currentLevelMaxSkillPoints,
  skillSearch,
  setSkillSearch,
  featSelectSlotIndex,
  setFeatSelectSlotIndex,
  featSearch,
  setFeatSearch,
  featFilter,
  setFeatFilter,
  currentFeatSlots,
  activeFeatSlot,
  filteredFeats,
  targetPrestigeClass,
  alignmentEthical,
  setAlignmentEthical,
  alignmentMoral,
  setAlignmentMoral,
}) => {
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
  }, [currentConfig.classType, currentDraft, currentLevelIndex]);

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
  }, [currentConfig?.classType, currentConfig?.dragonTotem, currentFeatSlots, currentLevelIndex]);

  const totalLearnedTricksCount = levelConfigs
    .slice(0, currentLevelIndex + 1)
    .reduce((sum, cfg) => sum + (cfg.skillTricks?.length || 0), 0);
  const maxTricksLimit = currentDraft?.draftPC
    ? CombatRules.getMaxSkillTricksLimit(currentDraft.draftPC)
    : Math.floor((currentLevelIndex + 1) / 2);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'left', marginTop: '10px', width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}>
      {/* Full-width Level Timeline Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '5px',
          paddingBottom: '8px',
          borderBottom: '0.5px solid rgba(200,169,110,0.3)',
          marginBottom: '4px',
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
        }}
      >
        {levelConfigs.map((cfg, idx) => {
          const isCurrent = idx === currentLevelIndex;
          const isConfigured = Boolean(cfg.classType);
          const isSelectable = isConfigured || idx <= currentLevelIndex;
          const matched = CLASSES_LIST.find((c) => c.key === cfg.classType);
          const clsName = matched
            ? matched.name
            : cfg.classType
            ? cfg.classType
                .split('_')
                .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ')
            : 'No Class';

          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (isSelectable) {
                  setCurrentLevelIndex(idx);
                }
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 9px',
                background: isCurrent
                  ? 'linear-gradient(180deg, rgba(155, 44, 44, 0.18) 0%, rgba(123, 24, 24, 0.28) 100%)'
                  : isConfigured
                  ? 'rgba(200, 169, 110, 0.15)'
                  : 'rgba(0, 0, 0, 0.03)',
                border: isCurrent
                  ? '1.5px solid var(--red)'
                  : isConfigured
                  ? '1px solid var(--pb)'
                  : '1px dashed rgba(200, 169, 110, 0.4)',
                borderRadius: '3px',
                fontSize: '11px',
                fontFamily: 'var(--font-title)',
                color: isCurrent ? 'var(--red)' : isConfigured ? 'var(--ink)' : 'var(--inkl)',
                fontWeight: isCurrent ? 'bold' : 'normal',
                cursor: isSelectable ? 'pointer' : 'default',
                opacity: isSelectable ? 1 : 0.45,
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              <span>Level {cfg.level}</span>
              <span style={{ fontSize: '9.5px', opacity: 0.85 }}>({clsName})</span>
            </button>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1.3fr)', gap: '24px', width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}>
        {/* Left Column: Class, HP, Ability Increase, Preview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0, maxWidth: '100%' }}>
          <LevelHeaderAndStats
            currentLevelIndex={currentLevelIndex}
            currentConfig={currentConfig}
            currentDraft={currentDraft}
            prevDraft={prevDraft}
            completedDraft={completedDraft}
            getClassHitDie={getClassHitDie}
            updateLevelConfig={updateLevelConfig}
            allLevelConfigs={levelConfigs}
            alignmentEthical={alignmentEthical}
            setAlignmentEthical={setAlignmentEthical}
            alignmentMoral={alignmentMoral}
            setAlignmentMoral={setAlignmentMoral}
          />

          {/* Target Prestige Class Live Prerequisite Tracker */}
          {targetPrestigeClass && CLASSES_LIST.find(c => c.key === targetPrestigeClass)?.isPrestige && (
            <PrestigePrereqTrackerCard
              targetPrestigeClass={targetPrestigeClass}
              currentDraft={currentDraft}
              currentLevelIndex={currentLevelIndex}
            />
          )}

          {/* Feat Slots sidebar tiles (when Feats tab is active) */}
          {activeTab === 'feats' && (
            <FeatSlotsSidebar
              currentFeatSlots={currentFeatSlots}
              currentConfig={currentConfig}
              featSelectSlotIndex={featSelectSlotIndex}
              setFeatSelectSlotIndex={setFeatSelectSlotIndex}
            />
          )}
        </div>

        {/* Right Column: Tab Navigation & Tab Content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0, maxWidth: '100%' }}>
          {/* Tabs Header */}
          <div
            style={{
              display: 'flex',
              gap: '4px',
              height: '30px',
              borderBottom: '1.5px solid var(--pb)',
              paddingBottom: '2px',
              marginBottom: '4px',
              boxSizing: 'border-box',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('skills')}
              style={{
                flex: 1.2,
                padding: '4px 6px',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: activeTab === 'skills' ? 'rgba(139, 26, 26, 0.08)' : 'transparent',
                border: 'none',
                borderBottom: activeTab === 'skills' ? '2px solid var(--red)' : '2px solid transparent',
                color: activeTab === 'skills' ? 'var(--red)' : 'var(--inkm)',
                fontWeight: activeTab === 'skills' ? 'bold' : 'normal',
                fontSize: '11.5px',
                cursor: 'pointer',
                fontFamily: 'var(--font-title)',
                boxSizing: 'border-box',
                whiteSpace: 'nowrap',
              }}
            >
              📝 Skills ({currentLevelRemainingSkillPoints} / {currentLevelMaxSkillPoints})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tricks')}
              style={{
                flex: 1,
                padding: '4px 6px',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: activeTab === 'tricks' ? 'rgba(139, 26, 26, 0.08)' : 'transparent',
                border: 'none',
                borderBottom: activeTab === 'tricks' ? '2px solid var(--red)' : '2px solid transparent',
                color: activeTab === 'tricks' ? 'var(--red)' : 'var(--inkm)',
                fontWeight: activeTab === 'tricks' ? 'bold' : 'normal',
                fontSize: '11.5px',
                cursor: 'pointer',
                fontFamily: 'var(--font-title)',
                boxSizing: 'border-box',
                whiteSpace: 'nowrap',
              }}
            >
              🎭 Tricks ({totalLearnedTricksCount} / {maxTricksLimit})
            </button>
            <button
              type="button"
              onClick={() => {
                if (currentFeatSlots.length > 0) {
                  setActiveTab('feats');
                }
              }}
              disabled={currentFeatSlots.length === 0}
              style={{
                flex: 1,
                padding: '4px 6px',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: activeTab === 'feats' ? 'rgba(139, 26, 26, 0.08)' : 'transparent',
                border: 'none',
                borderBottom: activeTab === 'feats' ? '2px solid var(--red)' : '2px solid transparent',
                color: currentFeatSlots.length === 0 ? 'var(--inkl)' : activeTab === 'feats' ? 'var(--red)' : 'var(--inkm)',
                fontWeight: activeTab === 'feats' ? 'bold' : 'normal',
                fontSize: '11.5px',
                cursor: currentFeatSlots.length === 0 ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font-title)',
                opacity: currentFeatSlots.length === 0 ? 0.5 : 1,
                boxSizing: 'border-box',
                whiteSpace: 'nowrap',
              }}
              title={currentFeatSlots.length === 0 ? 'No feat slots available at this level' : ''}
            >
              🛡️ Feats ({currentFeatSlots.filter((_, idx) => !currentConfig.feats?.[idx]).length} open)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('acfs')}
              style={{
                flex: 1,
                padding: '4px 6px',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: activeTab === 'acfs' ? 'rgba(139, 26, 26, 0.08)' : 'transparent',
                border: 'none',
                borderBottom: activeTab === 'acfs' ? '2px solid var(--red)' : '2px solid transparent',
                color: activeTab === 'acfs' ? 'var(--red)' : (currentConfig.acfs?.length ? 'var(--red)' : 'var(--inkm)'),
                fontWeight: activeTab === 'acfs' || currentConfig.acfs?.length ? 'bold' : 'normal',
                fontSize: '11.5px',
                cursor: 'pointer',
                fontFamily: 'var(--font-title)',
                boxSizing: 'border-box',
                whiteSpace: 'nowrap',
              }}
              title="Alternative Class Features (ACFs) - Optional substitutions for standard class features."
            >
              ⚡ ACFs ({currentConfig.acfs?.length ? `${currentConfig.acfs.length} active` : 'Optional'})
            </button>
          </div>

          {/* Active Tab Panel */}
          {activeTab === 'skills' && (
            <SkillsTabContent
              levelConfigs={levelConfigs}
              currentLevelIndex={currentLevelIndex}
              currentConfig={currentConfig}
              currentDraft={currentDraft}
              skillSearch={skillSearch}
              setSkillSearch={setSkillSearch}
              currentLevelRemainingSkillPoints={currentLevelRemainingSkillPoints}
              currentLevelMaxSkillPoints={currentLevelMaxSkillPoints}
              updateLevelConfig={updateLevelConfig}
              targetPrestigeClass={targetPrestigeClass}
            />
          )}

          {activeTab === 'tricks' && (
            <SkillTricksTabContent
              currentConfig={currentConfig}
              levelConfigs={levelConfigs}
              currentLevelIndex={currentLevelIndex}
              currentDraft={currentDraft}
              currentLevelRemainingSkillPoints={currentLevelRemainingSkillPoints}
              updateLevelConfig={updateLevelConfig}
            />
          )}

          {activeTab === 'feats' && (
            <FeatsTabContent
              currentConfig={currentConfig}
              currentDraft={currentDraft}
              featSelectSlotIndex={featSelectSlotIndex}
              featSearch={featSearch}
              setFeatSearch={setFeatSearch}
              featFilter={featFilter}
              setFeatFilter={setFeatFilter}
              activeFeatSlot={activeFeatSlot}
              filteredFeats={filteredFeats}
              updateLevelConfig={updateLevelConfig}
              currentLevelIndex={currentLevelIndex}
              targetPrestigeClass={targetPrestigeClass}
              levelConfigs={levelConfigs}
              currentFeatSlots={currentFeatSlots}
            />
          )}

          {activeTab === 'acfs' && (
            <ACFsTabContent
              currentConfig={currentConfig}
              levelConfigs={levelConfigs}
              currentLevelIndex={currentLevelIndex}
              currentDraft={currentDraft}
              updateLevelConfig={updateLevelConfig}
            />
          )}
        </div>
      </div>
    </div>
  );
};
