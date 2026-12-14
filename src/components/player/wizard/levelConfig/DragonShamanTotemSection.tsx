/**
 * @module    DragonShamanTotemSection
 * @summary   Dragon Shaman totem dragon selector with PHB2 alignment validation and quick-sync buttons.
 * @exports   DragonShamanTotemSection
 * @reads     currentConfig.dragonTotem, alignmentEthical, alignmentMoral, DRAGON_TOTEMS
 * @stateOps  Calls updateLevelConfig (across all dragon_shaman levels) and alignment setters
 * @depends   @core/rules/data/dragonTotems.js
 * @notHere   Class selection & HP/Attributes -> LevelHeaderAndStats.tsx
 */

import React from 'react';
import { DRAGON_TOTEMS, isTotemAllowedForAlignment } from '@core/rules/data/dragonTotems.js';

const ALIGNMENT_MAP: Record<string, { ethical: string; moral: string; label: string }> = {
  LG: { ethical: 'Lawful', moral: 'Good', label: 'Lawful Good' },
  LN: { ethical: 'Lawful', moral: 'Neutral', label: 'Lawful Neutral' },
  LE: { ethical: 'Lawful', moral: 'Evil', label: 'Lawful Evil' },
  NG: { ethical: 'Neutral', moral: 'Good', label: 'Neutral Good' },
  N:  { ethical: 'Neutral', moral: 'Neutral', label: 'True Neutral' },
  NE: { ethical: 'Neutral', moral: 'Evil', label: 'Neutral Evil' },
  CG: { ethical: 'Chaotic', moral: 'Good', label: 'Chaotic Good' },
  CN: { ethical: 'Chaotic', moral: 'Neutral', label: 'Chaotic Neutral' },
  CE: { ethical: 'Chaotic', moral: 'Evil', label: 'Chaotic Evil' },
};

const getAlignmentAbbr = (eth?: string, mor?: string) => {
  const e = (eth || 'Neutral').toLowerCase();
  const m = (mor || 'Neutral').toLowerCase();
  if (e === 'neutral' && m === 'neutral') return 'N';
  const eLetter = e === 'lawful' ? 'L' : (e === 'chaotic' ? 'C' : 'N');
  const mLetter = m === 'good' ? 'G' : (m === 'evil' ? 'E' : 'N');
  return `${eLetter}${mLetter}`;
};

import type { LevelConfigDraft } from '../../../../services/levelup/levelUpAdapter';

interface DragonShamanTotemSectionProps {
  currentLevelIndex: number;
  currentConfig: LevelConfigDraft;
  allLevelConfigs: LevelConfigDraft[];
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
  alignmentEthical?: string;
  setAlignmentEthical?: (val: string) => void;
  alignmentMoral?: string;
  setAlignmentMoral?: (val: string) => void;
}

export const DragonShamanTotemSection: React.FC<DragonShamanTotemSectionProps> = ({
  currentLevelIndex,
  currentConfig,
  allLevelConfigs,
  updateLevelConfig,
  alignmentEthical,
  setAlignmentEthical,
  alignmentMoral,
  setAlignmentMoral,
}) => {
  const currentAlignmentAbbr = getAlignmentAbbr(alignmentEthical, alignmentMoral);
  const isCurrentTrueNeutral = currentAlignmentAbbr === 'N';
  const selectedTotem = currentConfig.dragonTotem ? DRAGON_TOTEMS[currentConfig.dragonTotem] : null;
  const isSelectedTotemAllowed = selectedTotem && currentConfig.dragonTotem
    ? (!isCurrentTrueNeutral && isTotemAllowedForAlignment(currentConfig.dragonTotem, currentAlignmentAbbr))
    : true;

  return (
    <div
      style={{
        padding: '8px 10px',
        borderRadius: '3px',
        border: '1px solid var(--pb)',
        background: 'rgba(200, 169, 110, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        marginTop: '2px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
          Totem Dragon Selection
        </span>
        <span style={{ fontSize: '8.5px', color: isCurrentTrueNeutral || !isSelectedTotemAllowed ? 'var(--red)' : 'var(--inkm)' }}>
          Alignment: <strong>{ALIGNMENT_MAP[currentAlignmentAbbr]?.label || currentAlignmentAbbr}</strong>
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10px' }}>
        <span style={{ fontWeight: 'bold' }}>Totem:</span>
        <select
          value={currentConfig.dragonTotem || ''}
          onChange={(e) => {
            const newTotem = e.target.value;
            updateLevelConfig(currentLevelIndex, 'dragonTotem', newTotem);
            allLevelConfigs.forEach((cfg, idx) => {
              if (cfg.classType === 'dragon_shaman') {
                updateLevelConfig(idx, 'dragonTotem', newTotem);
              }
            });
          }}
          className="cinput"
          style={{ width: '170px', fontSize: '10px', height: '22px', padding: '0 4px', boxSizing: 'border-box' }}
        >
          <option value="" disabled>-- Select Totem Dragon --</option>
          {Object.values(DRAGON_TOTEMS).map((totem) => {
            const isMatch = !isCurrentTrueNeutral && isTotemAllowedForAlignment(totem.id, currentAlignmentAbbr);
            return (
              <option key={totem.id} value={totem.id}>
                {totem.name} ({totem.energy.toUpperCase()}, {totem.alignments.join('/')}) {!isMatch ? '⚠️' : ''}
              </option>
            );
          })}
        </select>
      </div>

      {selectedTotem && !isSelectedTotemAllowed && (
        <div
          style={{
            padding: '6px 8px',
            background: 'rgba(211, 47, 47, 0.08)',
            border: '1px solid var(--red)',
            borderRadius: '3px',
            fontSize: '9.5px',
            lineHeight: 1.35,
          }}
        >
          <div style={{ color: 'var(--red)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>⚠️</span>
            <span>
              {isCurrentTrueNeutral
                ? 'True Neutral characters cannot be Dragon Shamans (PHB2 p. 11).'
                : `Alignment Mismatch: ${selectedTotem.name} requires ${selectedTotem.alignments.join(' or ')} (Current: ${ALIGNMENT_MAP[currentAlignmentAbbr]?.label || currentAlignmentAbbr}).`}
            </span>
          </div>
          <div style={{ marginTop: '5px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '9px', color: 'var(--inkm)', fontWeight: 'bold' }}>Quick-Sync Alignment:</span>
            {selectedTotem.alignments.map((code: string) => {
              const def = ALIGNMENT_MAP[code];
              if (!def) return null;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    if (setAlignmentEthical) setAlignmentEthical(def.ethical);
                    if (setAlignmentMoral) setAlignmentMoral(def.moral);
                  }}
                  className="btn"
                  style={{
                    fontSize: '8.5px',
                    padding: '2px 6px',
                    background: 'var(--card-bg)',
                    border: '0.5px solid var(--red)',
                    color: 'var(--red)',
                    borderRadius: '2px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                  }}
                  title={`Change character alignment to ${def.label}`}
                >
                  {def.label} ({code})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedTotem && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
            padding: '6px 8px',
            background: 'rgba(0, 0, 0, 0.03)',
            borderRadius: '3px',
            border: '1px dashed var(--pb)',
            fontSize: '9.5px',
            marginTop: '2px',
          }}
        >
          <div>
            <strong>Breath:</strong> {selectedTotem.breathName} ({selectedTotem.energy})
          </div>
          <div>
            <strong>Bonus Class Skills:</strong>{' '}
            <span style={{ color: 'var(--red)', fontWeight: 'bold' }}>
              {selectedTotem.skills.map((s: string) => s.replace(/_/g, ' ')).join(', ')}
            </span>
          </div>
          <div>
            <strong>Adaptation (Lv.3):</strong> <span style={{ color: 'var(--red)', fontWeight: 'bold' }}>{selectedTotem.adaptation}</span>
            <div style={{ fontSize: '8.5px', color: 'var(--inkm)', marginTop: '1px' }}>
              {selectedTotem.adaptationDesc}
            </div>
          </div>
          <div>
            <strong>Acceptable Alignments:</strong> {selectedTotem.alignments.join(', ')}
          </div>
        </div>
      )}
    </div>
  );
};
