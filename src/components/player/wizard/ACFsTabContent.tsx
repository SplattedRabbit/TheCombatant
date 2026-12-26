/**
 * @module    ACFsTabContent
 * @summary   Wizard sub-tab component for viewing, filtering, and selecting Alternative Class Features (ACFs).
 * @exports   ACFsTabContent
 * @depends   React, @core/data/acf-data.js, @core/ui/components/dialogs.js
 */

import React, { useState } from 'react';
import { ACF_REGISTRY, getConflictingACFs, getACF } from '@core/data/acf-data.js';
import type { LevelConfigDraft } from '../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from './helpers';
import type { CharClass } from '../../../types/combat';
import { useRulebooks } from '../../../context/RulebookContext';

interface ACFsTabContentProps {
  currentConfig: LevelConfigDraft;
  levelConfigs: LevelConfigDraft[];
  currentLevelIndex: number;
  currentDraft: DraftPCState | null;
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
}

export const ACFsTabContent: React.FC<ACFsTabContentProps> = ({
  currentConfig,
  levelConfigs,
  currentLevelIndex,
  currentDraft,
  updateLevelConfig
}) => {
  const { isSourceAllowed } = useRulebooks();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');

  // Collect all active classes in the draft up to current level
  const activeClassTypes = currentDraft?.classesList?.map((c: CharClass) => c.classType) || [];
  if (currentConfig.classType && !activeClassTypes.includes(currentConfig.classType)) {
    activeClassTypes.push(currentConfig.classType);
  }

  // ACFs selected at previous levels
  const priorSelectedACFs: string[] = [];
  for (let i = 0; i < currentLevelIndex; i++) {
    const cfg = levelConfigs[i];
    if (cfg && Array.isArray(cfg.acfs)) {
      cfg.acfs.forEach((id: string) => {
        if (!priorSelectedACFs.includes(id)) priorSelectedACFs.push(id);
      });
    }
  }

  const currentLevelACFs: string[] = Array.isArray(currentConfig.acfs) ? currentConfig.acfs : [];
  const allSelectedACFs = Array.from(new Set([...priorSelectedACFs, ...currentLevelACFs]));

  const handleToggleACF = (acfId: string) => {
    let next: string[];
    if (currentLevelACFs.includes(acfId)) {
      next = currentLevelACFs.filter(id => id !== acfId);
    } else {
      // Remove any conflicting ACFs that replace the same feature
      const conflicting = getConflictingACFs(acfId, currentLevelACFs);
      next = currentLevelACFs.filter(id => !conflicting.includes(id));
      next.push(acfId);
    }
    updateLevelConfig(currentLevelIndex, 'acfs', next);
  };

  const allACFEntries = Object.values(ACF_REGISTRY);

  // Filter ACFs by character classes and level requirement
  const filteredACFs = allACFEntries.filter(acf => {
    if (!isSourceAllowed(acf.source)) return false;
    // Class match: if classFilter is all, match any active class of PC
    if (classFilter === 'all') {
      if (activeClassTypes.length > 0 && !activeClassTypes.includes(acf.classKey)) return false;
    } else if (acf.classKey !== classFilter) {
      return false;
    }

    // Level requirement relative to current total character level
    const currentClassLevel = currentDraft?.classesList?.find((c: CharClass) => c.classType === acf.classKey)?.level || (currentConfig.classType === acf.classKey ? 1 : 0);
    if (currentClassLevel < acf.minLevel) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = (acf.name && acf.name.toLowerCase().includes(q)) ||
                        (acf.name && acf.name.toLowerCase().includes(q)) ||
                        (acf.name && acf.name.toLowerCase().includes(q));
      const matchDesc = (acf.description && acf.description.toLowerCase().includes(q)) ||
                        (typeof acf.desc === 'string' && acf.desc.toLowerCase().includes(q));
      const matchReplaces = acf.replaces && acf.replaces.toLowerCase().includes(q);
      return matchName || matchDesc || matchReplaces;
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minHeight: '420px' }}>
      {!currentConfig.classType ? (
        <div style={{ padding: '40px', fontSize: '12px', color: 'var(--inkl)', fontStyle: 'italic', textAlign: 'center' }}>
          Select a class on the left to configure Alternative Class Features.
        </div>
      ) : (
        <>
          {/* Search and Filter */}
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                type="text"
                placeholder="🔍 Search Alternative Class Features (ACFs)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="cinput"
                style={{ width: '100%', height: '24px', fontSize: '11px', padding: '2px 6px', boxSizing: 'border-box' }}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '11px', color: 'var(--inkm)' }}
                >
                  ✕
                </button>
              )}
            </div>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="cinput"
              style={{ width: '120px', height: '24px', fontSize: '10px', padding: '0 4px', boxSizing: 'border-box' }}
            >
              <option value="all">All My Classes</option>
              {activeClassTypes.map((cKey: string) => (
                <option key={cKey} value={cKey}>{cKey.charAt(0).toUpperCase() + cKey.slice(1)}</option>
              ))}
            </select>
          </div>

          {/* Educational Info Banner */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              background: 'rgba(200, 169, 110, 0.12)',
              border: '1px solid var(--pb)',
              borderRadius: '4px',
              padding: '6px 10px',
              fontSize: '9.5px',
              color: 'var(--inkm)',
              lineHeight: 1.35,
            }}
          >
            <span style={{ fontSize: '13px', lineHeight: 1 }}>💡</span>
            <div>
              <strong style={{ color: 'var(--ink)' }}>Optional Class Substitutions:</strong>{' '}
              Alternative Class Features (ACFs) allow you to swap standard class abilities for specialized options. You do not need to select any ACF to proceed with your standard class progression.
              <div style={{ marginTop: '2px', fontSize: '8.5px', color: 'var(--inkl)', fontStyle: 'italic' }}>
                Active on this character: <strong>{allSelectedACFs.length}</strong> | Available for your class: <strong>{filteredACFs.length}</strong>
              </div>
            </div>
          </div>

          {/* ACFs List */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              maxHeight: '380px',
              overflowY: 'auto',
              paddingRight: '2px'
            }}
            className="pc-scroll-features"
          >
            {filteredACFs.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--inkl)', fontSize: '11px', fontStyle: 'italic' }}>
                No Alternative Class Features available for your current class and level ({activeClassTypes.join(', ')}).
              </div>
            ) : (
              filteredACFs.map(acf => {
                const isSelected = allSelectedACFs.includes(acf.id);
                const conflicts = getConflictingACFs(acf.id, allSelectedACFs);
                const conflictingName = conflicts.length > 0 ? getACF(conflicts[0])?.name : null;

                return (
                  <div
                    key={acf.id}
                    style={{
                      border: isSelected ? '1px solid var(--red)' : '0.5px solid var(--pb)',
                      borderRadius: '4px',
                      padding: '8px 10px',
                      background: isSelected ? 'rgba(139, 26, 26, 0.06)' : 'rgba(200, 169, 110, 0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '12px' }}>🎭</span>
                        <div>
                          <strong style={{ fontSize: '11px', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
                            {acf.name}
                          </strong>
                          <span style={{ fontSize: '9px', color: 'var(--inkl)', marginLeft: '6px', fontFamily: 'var(--font-title)' }}>
                            ({acf.classKey.toUpperCase()} • Min Level {acf.minLevel} • {acf.source?.toUpperCase() || ''})
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleACF(acf.id)}
                        className={`xbtn ${isSelected ? 'xbtn-dmg' : ''}`}
                        style={{
                          fontSize: '8px',
                          padding: '2px 10px',
                          fontWeight: 'bold',
                          fontFamily: 'var(--font-title)',
                          cursor: 'pointer',
                          borderRadius: '2px',
                          border: isSelected ? '0.5px solid var(--red)' : '0.5px solid var(--pb)',
                          background: isSelected ? 'var(--red)' : 'rgba(200, 169, 110, 0.08)',
                          color: isSelected ? '#fff' : 'var(--ink)',
                          height: '20px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          lineHeight: 1
                        }}
                      >
                        {isSelected ? '✓ Selected' : (conflictingName ? '⇄ Swap' : '+ Select ACF')}
                      </button>
                    </div>

                    <div style={{ fontSize: '9px', color: '#b7950b', fontWeight: 'bold' }}>
                      ⚡ Replaces: <span style={{ color: 'var(--ink)' }}>{acf.replaces}</span>
                      {!isSelected && conflictingName && (
                        <span style={{ color: 'var(--red)', marginLeft: '6px' }}>
                          (Swaps out {conflictingName})
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '9.5px', color: 'var(--inkm)', lineHeight: 1.3, fontFamily: 'var(--font-body)' }}>
                      {acf.description || (typeof acf.desc === 'string' ? acf.desc : '')}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
};
