/**
 * @module    StepSpells
 * @summary   Step 4 of the Level-Up Wizard: RAW-compliant Spell Selection for Casters.
 */

import React, { useState, useMemo } from 'react';
import { getAllCompendiumSpells } from '@core/rules/RulesSpells.js';
import { LevelUpSpellQuota, getEligibleSpellsForLevelUp } from '../../../../services/levelup/levelUpSpellRules';
import { getSpellSchoolCode, getSchoolLabel } from '@core/spells.js';
import { SpellInspectorPanel } from './SpellInspectorPanel';
import { SelectedSpellsBar, type LevelUpSpellItem } from './SelectedSpellsBar';
import { SpellFilterControls } from './SpellFilterControls';
import { useRulebooks } from '../../../../context/RulebookContext';
import type { Combatant } from '../../../../types/combat';
import type { LevelConfigDraft } from '../../../../services/levelup/levelUpAdapter';

export interface StepSpellsProps {
  activePC: Combatant;
  currentConfig: LevelConfigDraft;
  currentLevelIndex: number;
  targetLevel: number;
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
  quota: LevelUpSpellQuota;
}

export const StepSpells: React.FC<StepSpellsProps> = ({
  activePC,
  currentConfig,
  currentLevelIndex,
  targetLevel: _targetLevel,
  updateLevelConfig,
  quota,
}) => {
  const { isSourceAllowed } = useRulebooks();
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [schoolFilter, setSchoolFilter] = useState<string>('all');
  const [previewSpell, setPreviewSpell] = useState<LevelUpSpellItem | null>(null);

  const chosenSpellKeys: string[] = useMemo(() => {
    return Array.isArray(currentConfig.spells) ? currentConfig.spells : [];
  }, [currentConfig.spells]);

  const allCompendiumSpells = useMemo(() => {
    return getAllCompendiumSpells(activePC) as LevelUpSpellItem[];
  }, [activePC]);

  const spellsByIdOrKey = useMemo(() => {
    const map = new Map<string, LevelUpSpellItem>();
    allCompendiumSpells.forEach(s => {
      if (s.id) map.set(s.id, s);
      if (s.key) map.set(s.key, s);
    });
    return map;
  }, [allCompendiumSpells]);

  const chosenSpells = useMemo((): LevelUpSpellItem[] => {
    return chosenSpellKeys.map(k => spellsByIdOrKey.get(k) || { id: k, key: k, name: k, level: 0, school: '' });
  }, [chosenSpellKeys, spellsByIdOrKey]);

  const eligibleSpells = useMemo(() => {
    return getEligibleSpellsForLevelUp(activePC, quota, allCompendiumSpells).filter((s) =>
      isSourceAllowed(s.source)
    );
  }, [activePC, quota, allCompendiumSpells, isSourceAllowed]);

  // Set initial preview spell to the first eligible spell
  React.useEffect(() => {
    if (!previewSpell && eligibleSpells.length > 0) {
      setPreviewSpell(eligibleSpells[0]);
    }
  }, [eligibleSpells, previewSpell]);

  // If user clears all spells while filtering by 'selected', fall back to 'all'
  React.useEffect(() => {
    if (chosenSpellKeys.length === 0 && levelFilter === 'selected') {
      setLevelFilter('all');
    }
  }, [chosenSpellKeys.length, levelFilter]);

  const filteredSpells = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return eligibleSpells.filter(spell => {
      if (levelFilter === 'selected') {
        const isChosen = Boolean((spell.id && chosenSpellKeys.includes(spell.id)) || (spell.key && chosenSpellKeys.includes(spell.key)));
        if (!isChosen) return false;
      } else if (levelFilter !== 'all') {
        const clMatch = Array.isArray(spell.classLevels)
          ? spell.classLevels.find((cl: { class: string; level: number }) => cl.class === quota.casterClass)
          : null;
        const spLvl = clMatch ? clMatch.level : spell.level;
        if (String(spLvl) !== levelFilter) return false;
      }

      if (schoolFilter !== 'all') {
        const scCode = getSpellSchoolCode(spell.school, spell.id, spell.name);
        if (scCode !== schoolFilter) return false;
      }

      if (q) {
        const spellName = (spell.name || '').toLowerCase();
        const desc = (spell.description || spell.desc || '').toLowerCase();
        if (!spellName.includes(q) && !desc.includes(q)) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => {
      const clA = (a.classLevels || []).find((c: { class: string; level: number }) => c.class === quota.casterClass)?.level ?? a.level ?? 0;
      const clB = (b.classLevels || []).find((c: { class: string; level: number }) => c.class === quota.casterClass)?.level ?? b.level ?? 0;
      if (clA !== clB) return clA - clB;
      const nameA = a.name || '';
      const nameB = b.name || '';
      return nameA.localeCompare(nameB);
    });
  }, [eligibleSpells, searchQuery, levelFilter, schoolFilter, quota.casterClass, chosenSpellKeys]);

  const alreadyLearnedKeys = useMemo(() => {
    return new Set<string>(Array.isArray(activePC.learnedSpells) ? activePC.learnedSpells : []);
  }, [activePC.learnedSpells]);

  const handleToggleSelectSpell = (spellKey: string, _spell?: LevelUpSpellItem) => {
    const next = [...chosenSpellKeys];
    const idx = next.indexOf(spellKey);
    if (idx !== -1) {
      next.splice(idx, 1);
      updateLevelConfig(currentLevelIndex, 'spells', next);
    } else {
      // Wizard limit check
      if (quota.mode === 'wizard' && next.length >= quota.totalSpellsToChoose) {
        // Replace oldest or prevent
        next.push(spellKey);
        if (next.length > quota.totalSpellsToChoose) {
          next.shift();
        }
        updateLevelConfig(currentLevelIndex, 'spells', next);
        return;
      }

      next.push(spellKey);
      updateLevelConfig(currentLevelIndex, 'spells', next);
    }
  };

  // Unique accessible levels for filter pills
  const availableLevels = useMemo(() => {
    const s = new Set<number>();
    eligibleSpells.forEach(sp => {
      const match = (sp.classLevels || []).find((c: { class: string; level: number }) => c.class === quota.casterClass);
      const lvl = match ? match.level : sp.level;
      if (typeof lvl === 'number') s.add(lvl);
    });
    return Array.from(s).sort((a, b) => a - b);
  }, [eligibleSpells, quota.casterClass]);

  // Info-only mode for Clerics, Druids, etc.
  if (quota.mode === 'info_only') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'left', minHeight: '380px' }}>
        <div
          style={{
            padding: '16px',
            borderRadius: '6px',
            border: '1px solid var(--pb)',
            background: 'linear-gradient(135deg, rgba(200, 169, 110, 0.15), rgba(200, 169, 110, 0.05))',
          }}
        >
          <h3 style={{ margin: '0 0 8px 0', fontFamily: 'var(--font-title)', color: 'var(--red)', fontSize: '15px' }}>
            ✨ Divine & Full-List Spellcasting: {quota.casterClass.toUpperCase()} (CL {quota.effectiveCasterLevel})
          </h3>
          <p style={{ margin: '0 0 10px 0', fontSize: '12px', color: 'var(--ink)' }}>
            As a <strong>{quota.casterClass}</strong>, you have access to the entire class spell list and do not need to choose individual spells known.
          </p>
          {quota.newlyUnlockedSpellLevel && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '4px',
                background: 'rgba(46, 125, 50, 0.12)',
                border: '1px solid #2e7d32',
                color: '#1b5e20',
                fontSize: '12.5px',
                fontWeight: 'bold',
              }}
            >
              🎉 Congratulations! You have unlocked Level {quota.newlyUnlockedSpellLevel} spells! They are immediately ready for preparation during your next rest.
            </div>
          )}
        </div>

        <div style={{ fontSize: '11px', color: 'var(--inkm)', fontStyle: 'italic' }}>
          You can proceed directly to the Review step.
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'left', minHeight: '420px', width: '100%' }}>
      {/* Quota Tracker Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          border: '1.5px solid var(--pb)',
          borderRadius: '5px',
          background: 'linear-gradient(90deg, rgba(200, 169, 110, 0.18), rgba(200, 169, 110, 0.06))',
          boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px' }}>📜</span>
          <div>
            <div style={{ fontFamily: 'var(--font-title)', fontSize: '13px', fontWeight: 'bold', color: 'var(--red)' }}>
              {quota.casterClass === 'wizard' ? 'Wizard Spellbook Advancement' : `${quota.casterClass.toUpperCase()} Spells Known`} (CL {quota.effectiveCasterLevel})
            </div>
            <div style={{ fontSize: '11px', color: 'var(--inkm)' }}>
              {quota.mode === 'wizard' ? (
                <div>
                  Choose 2 free spells of any level up to Level {quota.maxSpellLevel} for your Spellbook.
                  <span style={{ marginLeft: '6px', fontWeight: 'bold', color: 'var(--red)' }}>
                    {activePC.wizardSpecialization && activePC.wizardSpecialization !== 'none'
                      ? `• Specialist: ${getSchoolLabel(activePC.wizardSpecialization)}${[activePC.wizardProhibited1, activePC.wizardProhibited2].filter((c): c is string => Boolean(c)).length > 0 ? ` (Banned: ${[activePC.wizardProhibited1, activePC.wizardProhibited2].filter((c): c is string => Boolean(c)).map(getSchoolLabel).join(', ')})` : ''}`
                      : '• Universalist (All schools accessible)'}
                  </span>
                </div>
              ) : (
                'Select new spells known for your spellcaster progression.'
              )}
            </div>
          </div>
        </div>

        {/* Counter Badge */}
        <div
          style={{
            padding: '4px 12px',
            borderRadius: '14px',
            background: chosenSpellKeys.length === quota.totalSpellsToChoose ? 'rgba(46, 125, 50, 0.15)' : 'rgba(139, 26, 26, 0.12)',
            border: `1px solid ${chosenSpellKeys.length === quota.totalSpellsToChoose ? '#2e7d32' : 'var(--red)'}`,
            color: chosenSpellKeys.length === quota.totalSpellsToChoose ? '#1b5e20' : 'var(--red)',
            fontFamily: 'var(--font-title)',
            fontWeight: 'bold',
            fontSize: '12px',
          }}
        >
          {chosenSpellKeys.length} / {quota.totalSpellsToChoose} Spells Chosen
        </div>
      </div>

      {/* Persistent Selected Spells Bar */}
      <SelectedSpellsBar
        chosenSpells={chosenSpells}
        chosenSpellKeys={chosenSpellKeys}
        quota={quota}
        previewSpell={previewSpell}
        onPreview={setPreviewSpell}
        onRemove={handleToggleSelectSpell}
      />

      {/* Main Dual-Column: Left (Spell Picker) / Right (RAW Rules Inspector) */}
      <div className="levelup-spells-grid" style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '14px', minHeight: '380px' }}>
        {/* Left Column: Filter & List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* Search and Filters */}
          <SpellFilterControls
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            levelFilter={levelFilter}
            onLevelFilterChange={setLevelFilter}
            chosenCount={chosenSpellKeys.length}
            availableLevels={availableLevels}
            schoolFilter={schoolFilter}
            onSchoolFilterChange={setSchoolFilter}
          />

          {/* Spell Cards List */}
          <div
            className="custom-scrollbar"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              overflowY: 'auto',
              maxHeight: '380px',
              paddingRight: '6px',
              scrollbarGutter: 'stable',
            }}
          >
            {filteredSpells.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--inkl)', fontStyle: 'italic', fontSize: '11.5px' }}>
                No spells match the current filter.
              </div>
            ) : (
              filteredSpells.map(spell => {
                const sKey = spell.id || spell.key || '';
                const isSelected = chosenSpellKeys.includes(sKey);
                const isAlreadyLearned = alreadyLearnedKeys.has(sKey);
                const isPreview = previewSpell && (previewSpell.id === sKey || previewSpell.key === sKey);
                const clMatch = (spell.classLevels || []).find((c) => c.class === quota.casterClass);
                const displayLevel = clMatch ? clMatch.level : spell.level;

                return (
                  <div
                    key={sKey}
                    onClick={() => setPreviewSpell(spell)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      borderRadius: '4px',
                      border: isSelected
                        ? '1.5px solid #2e7d32'
                        : isPreview
                        ? '1.5px solid var(--red)'
                        : '1px solid var(--pb)',
                      background: isSelected
                        ? 'rgba(46, 125, 50, 0.1)'
                        : isPreview
                        ? 'rgba(139, 26, 26, 0.05)'
                        : 'rgba(200, 169, 110, 0.04)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minWidth: '22px',
                          height: '20px',
                          padding: '0 4px',
                          borderRadius: '3px',
                          background: 'rgba(139, 26, 26, 0.12)',
                          color: 'var(--red)',
                          fontFamily: 'var(--font-title)',
                          fontWeight: 'bold',
                          fontSize: '10.5px',
                        }}
                      >
                        {displayLevel}
                      </span>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: isSelected ? 'bold' : 'normal', fontSize: '12px', color: 'var(--ink)' }}>
                          {spell.name}
                        </div>
                        {spell.school && (
                          <div style={{ fontSize: '9.5px', color: 'var(--inkm)' }}>
                            {spell.school}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {isAlreadyLearned ? (
                        <span
                          style={{
                            fontSize: '9.5px',
                            color: 'var(--inkm)',
                            background: 'rgba(0,0,0,0.05)',
                            padding: '2px 6px',
                            borderRadius: '3px',
                            border: '0.5px solid rgba(0,0,0,0.1)',
                          }}
                        >
                          Known
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSelectSpell(sKey, spell);
                          }}
                          style={{
                            padding: '3px 9px',
                            borderRadius: '3px',
                            border: isSelected ? '1px solid #2e7d32' : '1px solid var(--pb)',
                            background: isSelected ? '#2e7d32' : 'var(--pb)',
                            color: '#fff',
                            fontFamily: 'var(--font-title)',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                          }}
                        >
                          {isSelected ? '✓ Selected' : '+ Learn'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: RAW Rules Inspector */}
        <SpellInspectorPanel
          previewSpell={previewSpell}
          chosenSpellKeys={chosenSpellKeys}
          alreadyLearnedKeys={alreadyLearnedKeys}
          onToggleSpell={handleToggleSelectSpell}
        />
      </div>
    </div>
  );
};
