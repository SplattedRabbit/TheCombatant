/**
 * @module    MobileLevelUpClassStep
 * @summary   Thumb-friendly single-column Step 1 (Class, Ability Milestone, HP Roll, Summary) for Mobile Level-Up Wizard.
 * @exports   MobileLevelUpClassStep
 * @reads     activePC, initialDraft, currentConfig, currentDraft, completedDraft
 * @stateOps  updateLevelConfig
 * @depends   CLASSES_LIST, CLASSES, CombatRules, validatePrestigeClassPrereqs, PrestigeSpellLinkSection, getAblMod
 * @notHere   Desktop layout -> Step1ClassAndStats.tsx
 */

import React, { useState } from 'react';
import { CLASSES_LIST } from '../../player/wizard/constants';
import { CLASSES } from '@core/rules/RulesData.js';
import { CombatRules, validatePrestigeClassPrereqs, isOnlySpecialTextUnmet } from '@core/rules.js';
import { showCustomAlert, showCustomConfirm } from '@core/ui/components/dialogs.js';
import { PrestigeSpellLinkSection } from '../../player/wizard/levelConfig/PrestigeSpellLinkSection';
import { getAblMod } from '../../player/attributeHelper';
import { SafeNumberInput } from '../../shared/SafeNumberInput';
import { useRulebooks } from '../../../context/RulebookContext';
import type { CharClass, Combatant } from '../../../types/combat';
import type { LevelConfigDraft, LevelUpDraftState } from '../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from '../../player/wizard/helpers';

export interface MobileLevelUpClassStepProps {
  activePC: Partial<Combatant>;
  initialDraft: LevelUpDraftState & { draftPC?: Combatant };
  currentConfig: LevelConfigDraft;
  currentLevelIndex: number;
  targetLevel: number;
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
  getClassHitDie: (cls: string) => number;
  currentDraft: DraftPCState | null;
  completedDraft: DraftPCState | null;
}

export const MobileLevelUpClassStep: React.FC<MobileLevelUpClassStepProps> = ({
  activePC,
  initialDraft,
  currentConfig,
  currentLevelIndex,
  targetLevel,
  updateLevelConfig,
  getClassHitDie,
  currentDraft,
  completedDraft,
}) => {
  const { isSourceAllowed } = useRulebooks();
  const [sourceTab, setSourceTab] = useState<'all' | 'phb' | 'phb2' | 'ca' | 'prestige'>('all');

  const startedClassKeys = new Set((activePC?.classes || []).map((c: CharClass) => c.classType));
  const filteredClasses = CLASSES_LIST.filter((c) => {
    if (!isSourceAllowed(c.source) && !startedClassKeys.has(c.key)) return false;
    if (sourceTab === 'prestige' && !c.isPrestige) return false;
    if (sourceTab === 'phb' && (c.isPrestige || c.source !== 'phb')) return false;
    if (sourceTab === 'phb2' && (c.isPrestige || c.source !== 'phb2')) return false;
    if (sourceTab === 'ca' && (c.isPrestige || c.source !== 'ca')) return false;
    return true;
  });

  const isAbilityMilestone = targetLevel % 4 === 0;
  const currentHitDie = getClassHitDie(currentConfig.classType);
  const avgRoll = Math.ceil(currentHitDie / 2) + 1;

  const conMod = completedDraft?.statMods?.con ?? currentDraft?.statMods?.con ?? 0;
  const currentRoll = Number(currentConfig.hpRoll) || 0;
  const gainedHp = Math.max(1, currentRoll + conMod);

  const baseHp = activePC?.maxHP ?? activePC?.maxHp ?? activePC?.hp ?? 10;
  const oldCon = typeof activePC?.con === 'number' ? activePC.con : 10;
  const conDiff = conMod - getAblMod(oldCon);
  const retroactiveConHp = conDiff > 0 ? (initialDraft?.totalCurrentLevel || targetLevel - 1) * conDiff : 0;
  const targetTotalHp = baseHp + gainedHp + retroactiveConHp;
  const targetBab = completedDraft?.babVal ?? currentDraft?.babVal ?? 0;

  let totalFort = 0;
  let totalRef = 0;
  let totalWill = 0;
  const classesList = completedDraft?.classesList ?? currentDraft?.classesList ?? [];
  classesList.forEach((c: CharClass) => {
    const clsDef = CLASSES.find((x) => x.key === c.classType);
    if (clsDef?.saves) {
      totalFort += CombatRules.calculateSave(clsDef.saves.fort, c.level);
      totalRef += CombatRules.calculateSave(clsDef.saves.ref, c.level);
      totalWill += CombatRules.calculateSave(clsDef.saves.wil || clsDef.saves.will || 'poor', c.level);
    }
  });

  const handleClassChange = (newClsKey: string) => {
    const clsDef = CLASSES_LIST.find((c) => c.key === newClsKey);
    if (!clsDef) return;

    if (clsDef.isPrestige) {
      const currentClassLevel =
        (initialDraft?.draftPC?.classes || []).find((c: CharClass) => c.classType === newClsKey)?.level || 0;
      const maxAllowedLevel = 'maxLevel' in clsDef ? clsDef.maxLevel : undefined;
      if (maxAllowedLevel && currentClassLevel >= maxAllowedLevel) {
        showCustomAlert(
          `Class Level Cap: ${clsDef.name || clsDef.key}`,
          `<p style="color: var(--ink);">This prestige class has a maximum progression of <strong>${maxAllowedLevel} levels</strong> (currently level ${currentClassLevel}).</p>`,
          'OK',
          '⚠️'
        );
        return;
      }

      if (currentDraft?.draftPC) {
        const validation = validatePrestigeClassPrereqs(currentDraft.draftPC, newClsKey);
        if (!validation.success) {
          const lines = (validation.metDetails || [])
            .map((req) => {
              const color = req.met ? '#2e7d32' : '#d32f2f';
              return `<div style="color: ${color}; margin-bottom: 8px;"><strong>${req.label}</strong><br/>[Current: ${req.current} / Required: ${req.required}]</div>`;
            })
            .join('');

          if (isOnlySpecialTextUnmet(validation)) {
            showCustomConfirm(
              `Prerequisites for ${clsDef.name || clsDef.key}`,
              `<div style="text-align: left; max-height: 250px; overflow-y: auto;"><p style="margin-bottom: 10px; color: var(--ink);">Prerequisites are met except for special condition:</p>${lines}<p style="margin-top: 10px; color: var(--ink);">Do you confirm this condition is met?</p></div>`,
              () => {
                updateLevelConfig(currentLevelIndex, 'classType', newClsKey);
                updateLevelConfig(currentLevelIndex, 'hpRoll', Math.ceil((clsDef.hd || 8) / 2) + 1);
              }
            );
          } else {
            showCustomAlert(
              `Prerequisites for ${clsDef.name || clsDef.key}`,
              `<div style="text-align: left; max-height: 250px; overflow-y: auto;"><p style="margin-bottom: 10px; color: var(--ink);">You do not yet meet the prerequisites for this prestige class:</p>${lines}</div>`,
              'OK',
              '🔒'
            );
          }
          return;
        }
      }
    }

    updateLevelConfig(currentLevelIndex, 'classType', newClsKey);
    updateLevelConfig(currentLevelIndex, 'hpRoll', Math.ceil((clsDef.hd || 8) / 2) + 1);
  };

  const handleTabChange = (tab: 'all' | 'phb' | 'phb2' | 'ca' | 'prestige') => {
    setSourceTab(tab);
    if (tab === 'all') return;
    const tabClasses = CLASSES_LIST.filter((c) => {
      if (!isSourceAllowed(c.source) && !startedClassKeys.has(c.key)) return false;
      if (tab === 'prestige') return c.isPrestige;
      if (tab === 'phb') return !c.isPrestige && c.source === 'phb';
      if (tab === 'phb2') return !c.isPrestige && c.source === 'phb2';
      if (tab === 'ca') return !c.isPrestige && c.source === 'ca';
      return true;
    });
    const isCurrentInTab = tabClasses.some((c) => c.key === currentConfig.classType);
    if (!isCurrentInTab && tabClasses.length > 0) {
      if (tab === 'prestige') {
        const qualifiedPrc = tabClasses.find((c) =>
          currentDraft?.draftPC ? validatePrestigeClassPrereqs(currentDraft.draftPC, c.key).success : false
        );
        handleClassChange((qualifiedPrc || tabClasses[0]).key);
      } else {
        handleClassChange(tabClasses[0].key);
      }
    }
  };

  const formatBuild = (list: CharClass[]) =>
    list
      .map((c) => `${CLASSES_LIST.find((x) => x.key === c.classType)?.name || c.classType} ${c.level}`)
      .join(' / ') || 'None';

  return (
    <div className="mobile-lu-stack">
      {/* 1. Class Picker */}
      <section className="mobile-lu-card">
        <div className="mobile-lu-card-title">⚔️ Choose Class for Level {targetLevel}</div>
        <div className="mobile-lu-source-pills">
          {(['all', 'phb', 'phb2', 'ca', 'prestige'] as const)
            .filter(
              (tab) =>
                tab === 'all' ||
                tab === 'prestige' ||
                isSourceAllowed(tab) ||
                CLASSES_LIST.some((c) => !c.isPrestige && c.source === tab && startedClassKeys.has(c.key))
            )
            .map((tab) => (
            <button
              key={tab}
              type="button"
              className={`mobile-lu-source-pill ${sourceTab === tab ? 'active' : ''}`}
              onClick={() => handleTabChange(tab)}
            >
              {tab === 'all' ? 'All' : tab.toUpperCase()}
            </button>
          ))}
        </div>
        <select
          aria-label="Select class for new level"
          className="mobile-lu-select"
          value={currentConfig.classType || ''}
          onChange={(e) => handleClassChange(e.target.value)}
        >
          <option value="" disabled>-- Select a class --</option>
          {[
            { label: 'Core Classes (PHB)', items: filteredClasses.filter((c) => !c.isPrestige && c.source === 'phb') },
            { label: "Player's Handbook II (PHB2)", items: filteredClasses.filter((c) => !c.isPrestige && c.source === 'phb2') },
            { label: 'Complete Adventurer (CA)', items: filteredClasses.filter((c) => !c.isPrestige && c.source === 'ca') },
            { label: 'Prestige Classes', items: filteredClasses.filter((c) => c.isPrestige) },
          ]
            .filter((g) => g.items.length > 0)
            .map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.items.map((cls) => (
                  <option key={cls.key} value={cls.key}>
                    {cls.isPrestige ? '⭐ ' : ''}{cls.name || cls.key} (d{cls.hd || 8})
                  </option>
                ))}
              </optgroup>
            ))}
        </select>

        <PrestigeSpellLinkSection
          currentConfig={currentConfig}
          currentDraft={currentDraft}
          currentLevelIndex={currentLevelIndex}
          updateLevelConfig={updateLevelConfig}
        />
      </section>

      {/* 2. Ability Score Milestone (+1 every 4 levels) */}
      {isAbilityMilestone && (
        <section className="mobile-lu-card mobile-lu-card-accent">
          <div className="mobile-lu-card-title">✨ Ability Score Increase (+1)</div>
          <div className="mobile-lu-hint">
            Level {targetLevel} milestone: tap one ability score to permanently increase it by +1.
          </div>
          <div className="mobile-lu-ability-grid">
            {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map((stat) => {
              const isSelected = currentConfig.abilityIncrease === stat;
              const baseVal = completedDraft?.stats?.[stat] ?? currentDraft?.stats?.[stat] ?? 10;
              const curMod = getAblMod(baseVal);
              return (
                <button
                  key={stat}
                  type="button"
                  className={`mobile-lu-ability-btn ${isSelected ? 'active' : ''}`}
                  onClick={() => updateLevelConfig(currentLevelIndex, 'abilityIncrease', stat)}
                >
                  <span className="mobile-lu-ability-name">{stat.toUpperCase()}</span>
                  <span className="mobile-lu-ability-val">{baseVal}</span>
                  <span className="mobile-lu-ability-mod">({curMod >= 0 ? `+${curMod}` : curMod})</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Hit Die HP Roll */}
      <section className="mobile-lu-card">
        <div className="mobile-lu-card-title">🎲 Hit Die HP Roll (d{currentHitDie})</div>
        <div className="mobile-lu-hp-row">
          <SafeNumberInput
            aria-label="Hit Die HP Roll"
            inputMode="numeric"
            min={1}
            max={currentHitDie}
            fallback={avgRoll}
            value={currentConfig.hpRoll || ''}
            onValueChange={(val) => updateLevelConfig(currentLevelIndex, 'hpRoll', val)}
            className="mobile-lu-hp-input"
          />
          <button
            type="button"
            className="mobile-secondary-btn mobile-lu-hp-preset"
            onClick={() => updateLevelConfig(currentLevelIndex, 'hpRoll', avgRoll)}
          >
            Avg ({avgRoll})
          </button>
          <button
            type="button"
            className="mobile-secondary-btn mobile-lu-hp-preset"
            onClick={() => updateLevelConfig(currentLevelIndex, 'hpRoll', currentHitDie)}
          >
            Max ({currentHitDie})
          </button>
        </div>
        <div className="mobile-lu-hp-gain">
          Gain: <strong>+{gainedHp} HP</strong>{' '}
          <span>({currentRoll} roll {conMod >= 0 ? `+ ${conMod}` : `- ${Math.abs(conMod)}`} CON)</span>
        </div>
      </section>

      {/* 4. Progression Preview */}
      <section className="mobile-lu-card">
        <div className="mobile-lu-summary-grid">
          <div className="mobile-lu-stat-tile">
            <span>Target Level</span>
            <strong className="is-red">Level {targetLevel}</strong>
          </div>
          <div className="mobile-lu-stat-tile">
            <span>Total HP</span>
            <strong>{targetTotalHp} HP</strong>
          </div>
          <div className="mobile-lu-stat-tile">
            <span>Target BAB</span>
            <strong>+{targetBab}</strong>
          </div>
          <div className="mobile-lu-stat-tile">
            <span>Base Saves</span>
            <strong>+{totalFort} / +{totalRef} / +{totalWill}</strong>
          </div>
        </div>
        <div className="mobile-lu-build-row">
          <div>
            <span className="mobile-lu-label">Current:</span> {formatBuild(activePC?.classes || [])}
          </div>
          <div className="mobile-lu-build-new">
            <span className="mobile-lu-label">New:</span> <strong>{formatBuild(classesList)}</strong>
          </div>
        </div>
      </section>
    </div>
  );
};
