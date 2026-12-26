/**
 * @module    LevelHeaderAndStats
 * @summary   Level Timeline Bar, Class Selector, HP input, Ability Increase, and Current Attributes preview card.
 */

import React from 'react';
import { SafeNumberInput } from '../../../shared/SafeNumberInput';
import { PrestigeSpellLinkSection } from './PrestigeSpellLinkSection';
import { ClassSelector } from './ClassSelector';
import { WizardSpecializationSection } from './WizardSpecializationSection';
import { DragonShamanTotemSection } from './DragonShamanTotemSection';
import { CLASS_KEY_ATTRIBUTES } from '../constants';
import { getAblMod } from '../../attributeHelper';
import type { LevelConfigDraft } from '../../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from '../helpers';

export interface LevelHeaderAndStatsProps {
  currentLevelIndex: number;
  currentConfig: LevelConfigDraft;
  currentDraft: DraftPCState | null;
  prevDraft: DraftPCState | null;
  completedDraft: DraftPCState | null;
  getClassHitDie: (cls: string) => number;
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
  allLevelConfigs?: LevelConfigDraft[];
  alignmentEthical?: string;
  setAlignmentEthical?: (val: string) => void;
  alignmentMoral?: string;
  setAlignmentMoral?: (val: string) => void;
}

export const LevelHeaderAndStats: React.FC<LevelHeaderAndStatsProps> = ({
  currentLevelIndex,
  currentConfig,
  currentDraft,
  prevDraft,
  completedDraft,
  getClassHitDie,
  updateLevelConfig,
  allLevelConfigs = [],
  alignmentEthical,
  setAlignmentEthical,
  alignmentMoral,
  setAlignmentMoral,
}) => {
  // Auto-sync Wizard school specialization across Wizard levels
  React.useEffect(() => {
    if (currentConfig?.classType === 'wizard') {
      const firstWizardConfig = allLevelConfigs.find(
        (c) => c.classType === 'wizard' && c.wizardSpecialization !== undefined
      );
      if (firstWizardConfig && currentConfig.wizardSpecialization === undefined) {
        updateLevelConfig(currentLevelIndex, 'wizardSpecialization', firstWizardConfig.wizardSpecialization);
        updateLevelConfig(currentLevelIndex, 'wizardProhibited1', firstWizardConfig.wizardProhibited1 || '');
        updateLevelConfig(currentLevelIndex, 'wizardProhibited2', firstWizardConfig.wizardProhibited2 || '');
      }
    } else if (currentConfig?.classType === 'dragon_shaman') {
      const firstDSConfig = allLevelConfigs.find(
        (c) => c.classType === 'dragon_shaman' && c.dragonTotem !== undefined
      );
      if (firstDSConfig && currentConfig.dragonTotem === undefined) {
        updateLevelConfig(currentLevelIndex, 'dragonTotem', firstDSConfig.dragonTotem);
      }
    }
  }, [
    currentConfig?.classType,
    currentConfig?.dragonTotem,
    currentConfig?.wizardSpecialization,
    currentLevelIndex,
    allLevelConfigs,
    updateLevelConfig,
  ]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0, width: '100%' }}>
      <ClassSelector
        currentLevelIndex={currentLevelIndex}
        currentConfig={currentConfig}
        prevDraft={prevDraft}
        completedDraft={completedDraft}
        getClassHitDie={getClassHitDie}
        updateLevelConfig={updateLevelConfig}
      />

      {/* Linked Spellcaster selection for Prestige Classes */}
      <PrestigeSpellLinkSection
        currentConfig={currentConfig}
        currentDraft={currentDraft}
        currentLevelIndex={currentLevelIndex}
        updateLevelConfig={updateLevelConfig}
      />

      {/* Wizard School Specialization (Mandatory on Level 1 / Wizard builds) */}
      {currentConfig.classType === 'wizard' && (
        <WizardSpecializationSection
          currentLevelIndex={currentLevelIndex}
          currentConfig={currentConfig}
          allLevelConfigs={allLevelConfigs}
          updateLevelConfig={updateLevelConfig}
        />
      )}

      {/* Dragon Shaman Totem Dragon Selection */}
      {currentConfig.classType === 'dragon_shaman' && (
        <DragonShamanTotemSection
          currentLevelIndex={currentLevelIndex}
          currentConfig={currentConfig}
          allLevelConfigs={allLevelConfigs}
          updateLevelConfig={updateLevelConfig}
          alignmentEthical={alignmentEthical}
          setAlignmentEthical={setAlignmentEthical}
          alignmentMoral={alignmentMoral}
          setAlignmentMoral={setAlignmentMoral}
        />
      )}

      {/* HP Config */}
      {currentConfig.classType && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
          <label style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--ink)' }}>
            Hit Points (Hit Die: d{getClassHitDie(currentConfig.classType)})
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <SafeNumberInput
              min={1}
              max={getClassHitDie(currentConfig.classType)}
              fallback={currentLevelIndex === 0 ? getClassHitDie(currentConfig.classType) : Math.ceil(getClassHitDie(currentConfig.classType) / 2) + 1}
              value={currentConfig.hpRoll || ''}
              onValueChange={(val) => updateLevelConfig(currentLevelIndex, 'hpRoll', val)}
              className="cinput"
              style={{ width: '80px', padding: '5px', fontSize: '13px', textAlign: 'center' }}
            />
            <span style={{ fontSize: '11px', color: 'var(--inkl)', fontStyle: 'italic' }}>
              {currentLevelIndex === 0 ? 'Maximum value pre-selected' : `Allowed: 1 to ${getClassHitDie(currentConfig.classType)}`}
            </span>
          </div>
        </div>
      )}

      {/* Ability Increase */}
      {(currentLevelIndex + 1) % 4 === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px' }}>
          <label style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--red)' }}>
            ✦ Ability Score Increase (+1)
          </label>
          <select
            value={currentConfig.abilityIncrease || ''}
            onChange={(e) => updateLevelConfig(currentLevelIndex, 'abilityIncrease', e.target.value)}
            className="cinput"
            style={{ width: '100%', padding: '0 8px', fontSize: '12px', height: '32px', boxSizing: 'border-box' }}
          >
            <option value="" disabled>
              -- Select Ability --
            </option>
            {([
              { key: 'str', label: 'Strength (STR)' },
              { key: 'dex', label: 'Dexterity (DEX)' },
              { key: 'con', label: 'Constitution (CON)' },
              { key: 'int', label: 'Intelligence (INT)' },
              { key: 'wis', label: 'Wisdom (WIS)' },
              { key: 'cha', label: 'Charisma (CHA)' },
            ] as const).map((opt) => {
              const currentClass = currentConfig.classType;
              const isKey = currentClass ? CLASS_KEY_ATTRIBUTES[currentClass]?.includes(opt.key) : false;
              return (
                <option
                  key={opt.key}
                  value={opt.key}
                  style={{
                    color: isKey ? 'green' : 'inherit',
                    fontWeight: isKey ? 'bold' : 'normal',
                  }}
                >
                  {opt.label} {isKey ? '★ (Key)' : ''}
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Current Attributes Card */}
      {currentDraft && (
        <div
          style={{
            padding: '10px',
            border: '1px solid var(--pb)',
            background: 'rgba(244,232,193,0.3)',
            borderRadius: '4px',
            marginTop: '6px',
          }}
        >
          <strong
            style={{
              display: 'block',
              fontSize: '11px',
              color: 'var(--red)',
              marginBottom: '6px',
              borderBottom: '0.5px dashed rgba(200, 169, 110, 0.4)',
              paddingBottom: '2px',
            }}
          >
            Current Ability Scores (Lvl {currentLevelIndex + 1})
          </strong>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '11px' }}>
            {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map((k) => {
              const rawStat = currentDraft.stats ? currentDraft.stats[k] : currentDraft.draftPC[k];
              const score = typeof rawStat === 'number'
                ? rawStat
                : (typeof rawStat?.getValue === 'function' ? rawStat.getValue() : (rawStat?.base ?? 10));
              const mod = getAblMod(score);
              const sign = mod >= 0 ? '+' : '';
              return (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '1px 4px' }}>
                  <span style={{ textTransform: 'uppercase', color: 'var(--inkm)', fontWeight: 'bold' }}>{k}:</span>
                  <span style={{ fontWeight: 'bold', color: 'var(--ink)' }}>
                    {score} ({sign}
                    {mod})
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
