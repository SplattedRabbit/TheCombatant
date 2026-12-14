/**
 * @module    FeatOptionBanner
 * @summary   Inline sub-option selector banner (e.g. Skill Focus skill, Weapon Focus weapon, School) for a wizard feat slot.
 * @exports   FeatOptionBanner
 * @reads     currentSlotFeatId, currentSlotOption, currentSlotFeatDef, activeFeatSlot, availableOptionsForSlot
 * @stateOps  Calls updateLevelConfig for feats and featOptions
 * @depends   skillFeatsHelper
 * @notHere   Feat list & prerequisites -> FeatsTabContent.tsx, WizardFeatRow.tsx
 */

import React from 'react';
import { getTotemSkills, formatSkillName } from '../feats/skillFeatsHelper';
import type { LevelConfigDraft } from '../../../services/levelup/levelUpAdapter';
import type { FeatDefinition } from '../../../types/combat';
import type { FeatSlotDefinition } from './helpers.feats';

interface FeatOptionBannerProps {
  currentConfig: LevelConfigDraft;
  currentLevelIndex: number;
  featSelectSlotIndex: number;
  currentSlotFeatId: string;
  currentSlotOption: string;
  currentSlotFeatDef?: FeatDefinition;
  activeFeatSlot: FeatSlotDefinition | null;
  effectiveOptionType?: string;
  totemKey?: string;
  totemName: string;
  availableOptionsForSlot: string[];
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
}

export const FeatOptionBanner: React.FC<FeatOptionBannerProps> = ({
  currentConfig,
  currentLevelIndex,
  featSelectSlotIndex,
  currentSlotFeatId,
  currentSlotOption,
  currentSlotFeatDef,
  activeFeatSlot,
  effectiveOptionType,
  totemKey,
  totemName,
  availableOptionsForSlot,
  updateLevelConfig,
}) => {
  const optionLabel =
    effectiveOptionType === 'weapon' ? 'Weapon' :
    effectiveOptionType === 'school' ? 'Magic School' :
    effectiveOptionType === 'armor' ? 'Armor Type' :
    effectiveOptionType === 'shield' ? 'Shield Type' : 'Option';

  const placeholderLabel =
    effectiveOptionType === 'weapon' ? 'Weapon' :
    effectiveOptionType === 'school' ? 'Magic School' :
    effectiveOptionType === 'armor' ? 'Armor Type' :
    effectiveOptionType === 'shield' ? 'Shield Type' : 'Skill / Option';

  return (
    <div
      style={{
        padding: '7px 10px',
        background: 'rgba(200, 169, 110, 0.16)',
        border: '1px solid var(--red)',
        borderRadius: '3px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        fontSize: '11px',
        boxSizing: 'border-box'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ color: 'var(--red)', fontFamily: 'var(--font-title)', fontSize: '11.5px' }}>
          🎯 Select {optionLabel} for {currentSlotFeatDef?.name || currentSlotFeatId}:
        </strong>
        {effectiveOptionType === 'skill' && activeFeatSlot?.optionScope === 'totem' && (
          <span style={{ fontSize: '9px', color: 'var(--red)', fontWeight: 'bold' }}>Totem Class Skills</span>
        )}
        {effectiveOptionType === 'skill' && activeFeatSlot?.optionScope === 'class' && (
          <span style={{ fontSize: '9px', color: 'var(--inkm)' }}>Dragon Shaman Class Skills</span>
        )}
      </div>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <select
          value={currentSlotOption || ''}
          onChange={(e) => {
            const opt = e.target.value;
            const nextFeats = [...(currentConfig.feats || [])];
            nextFeats[featSelectSlotIndex] = { id: currentSlotFeatId, option: opt };
            updateLevelConfig(currentLevelIndex, 'feats', nextFeats);
            const nextOptions = { ...(currentConfig.featOptions || {}) };
            nextOptions[featSelectSlotIndex] = opt;
            updateLevelConfig(currentLevelIndex, 'featOptions', nextOptions);
          }}
          className="cinput"
          style={{ flex: 1, height: '24px', fontSize: '11px', padding: '0 6px', boxSizing: 'border-box' }}
        >
          <option value="" disabled>-- Select a {placeholderLabel} --</option>
          {effectiveOptionType === 'skill' && totemKey && activeFeatSlot?.optionScope === 'class' ? (
            <>
              <optgroup label={`Totem Skills (${totemName})`}>
                {getTotemSkills(totemKey).map(formatSkillName).map((opt: string) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </optgroup>
              <optgroup label="Dragon Shaman Class Skills">
                {availableOptionsForSlot
                  .filter(opt => !getTotemSkills(totemKey).map(formatSkillName).includes(opt))
                  .map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
              </optgroup>
            </>
          ) : (
            availableOptionsForSlot.map((opt: string) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))
          )}
        </select>
        {currentSlotOption && (
          <span style={{ color: '#2e7d32', fontWeight: 'bold', fontSize: '12px' }} title="Option selected">
            ✓ Saved
          </span>
        )}
      </div>
    </div>
  );
};
