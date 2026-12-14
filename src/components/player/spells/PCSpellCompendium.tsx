/**
 * @module    PCSpellCompendium
 * @summary   Renders the spell compendium (right column): search function, level and class filtering, details display and "Learn" action for the spellbook.
 * @exports   PCSpellCompendium
 * @reads     pc.classes, pc.learnedSpells, pc.customSpells, pc.wizardProhibited1, pc.wizardProhibited2
 * @stateOps  updatePCBatch
 * @depends   React, @core/state.js, @core/spells.js, @core/rules.js, @core/ui/components/dialogs.js
 */

import React, { useState, useMemo } from 'react';
import { CombatState } from '@core/state.js';
import {
  getEligibleSpellLevelsForPC,
  isSpellEligibleForPC,
  getAllCompendiumSpells,
  validateSpellLearnEligibility,
  getSpellDomains,
  isDomainSpellForPC,
  SORCERER_KNOWN_TABLE,
  BARD_KNOWN_TABLE,
  ASSASSIN_KNOWN_TABLE,
  getEffectiveCasterLevel,
} from '@core/rules.js';
import { showCustomConfirm, showCustomAlert, showSpellDetailsDialog, showSpellCreatorWizard } from '@core/ui/components/dialogs.js';
import { findSpell } from './PCSpellbookTab';
import { computeWizardBudget } from './wizardBudget';
import type { CharClass, Combatant, SpellDefinition } from '../../../types/combat';

interface PCSpellCompendiumProps {
  pc: Partial<Combatant>;
  customLearnedSpells?: string[];
  onLearnSpell?: (key: string) => void;
}

export const PCSpellCompendium: React.FC<PCSpellCompendiumProps> = ({ pc, customLearnedSpells, onLearnSpell }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [filterClassAndLevel, setFilterClassAndLevel] = useState(true);
  const [visibleLimit, setVisibleLimit] = useState(30);

  React.useEffect(() => {
    setVisibleLimit(30);
  }, [searchQuery, levelFilter, sourceFilter, filterClassAndLevel]);

  const hasClasses = Array.isArray(pc.classes) && pc.classes.length > 0;
  const isCaster = hasClasses && (pc.classes ?? []).some((c: CharClass) =>
    ['cleric', 'wizard', 'sorcerer', 'bard', 'druid', 'paladin', 'ranger', 'duskblade', 'beguiler', 'assassin'].includes(c.classType)
  );

  const eligibleLevels = useMemo<number[]>(() => {
    if (!filterClassAndLevel && isCaster) {
      return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    }
    return getEligibleSpellLevelsForPC(pc);
  }, [pc, filterClassAndLevel, isCaster]);

  const allSpells = useMemo((): SpellDefinition[] => {
    return getAllCompendiumSpells(pc) as SpellDefinition[];
  }, [pc]);

  const filteredSpells = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const showAll = !filterClassAndLevel;

    const list = allSpells.filter(s => {
      const matchName = (s.name || '').toLowerCase().includes(q);
      const matchLevel = levelFilter === 'all' || String(s.level) === levelFilter;
      const matchClass = showAll || !isCaster || isSpellEligibleForPC(s, pc);
      const matchSource = sourceFilter === 'all' || s.source === sourceFilter;
      return matchName && matchLevel && matchClass && matchSource;
    });

    list.sort((a, b) => {
      if ((a.level ?? 0) !== (b.level ?? 0)) return (a.level ?? 0) - (b.level ?? 0);
      const nameA = a.name || '';
      const nameB = b.name || '';
      return nameA.localeCompare(nameB);
    });

    return list;
  }, [allSpells, searchQuery, levelFilter, sourceFilter, filterClassAndLevel, isCaster, pc]);

  const handleLearnSpell = (key: string) => {
    if (onLearnSpell) {
      onLearnSpell(key);
      return;
    }

    const spell = findSpell(pc, key);
    if (spell) {
      const isWiz = pc.classes?.some((c: CharClass) => c.classType === 'wizard');
      if (isWiz) {
        const learnedKeys: string[] = Array.isArray(pc.learnedSpells) ? pc.learnedSpells : [];
        const resolved = learnedKeys.map(k => findSpell(pc, k));
        const budget = computeWizardBudget(pc, resolved);
        const check = budget.canAddSpell(spell.level ?? 0);
        if (!check.allowed) {
          showCustomAlert("Spellbook Limit Reached", check.reason || "You cannot learn another spell of this level.");
          return;
        }
      }

      const validation = validateSpellLearnEligibility(pc, spell, (k: string) => findSpell(pc, k));
      if (!validation.allowed) {
        showCustomAlert(validation.title || "Spell Not Eligible", validation.reason || "You cannot learn this spell.");
        return;
      }
    }

    CombatState.updatePCBatch((freshPc: Combatant) => {
      if (!Array.isArray(freshPc.learnedSpells)) freshPc.learnedSpells = [];
      if (!freshPc.learnedSpells.includes(key)) {
        freshPc.learnedSpells.push(key);
      }
    });
  };

  const handleDeleteCustomSpell = (key: string) => {
    const spell = findSpell(pc, key);
    if (!spell) return;

    showCustomConfirm("Delete Spell?", `Do you want to permanently delete your custom spell "${spell.name}" from the database?`, () => {
      CombatState.updatePCBatch((freshPc: Combatant) => {
        if (Array.isArray(freshPc.customSpells)) {
          freshPc.customSpells = freshPc.customSpells.filter((s: SpellDefinition) => s.id !== key);
        }
        if (Array.isArray(freshPc.learnedSpells)) {
          freshPc.learnedSpells = freshPc.learnedSpells.filter((k: string) => k !== key);
        }
      });
    });
  };

  const handleOpenCreatorWizard = () => {
    showSpellCreatorWizard(pc);
  };

  const handleShowDetails = (s: SpellDefinition) => {
    showSpellDetailsDialog(s, s.id || s.name || '', pc);
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (target.scrollHeight - target.scrollTop <= target.clientHeight + 40) {
      setVisibleLimit(prev => Math.min(prev + 30, filteredSpells.length));
    }
  };

  const learnedSpellsSet = new Set(Array.isArray(customLearnedSpells || pc.learnedSpells) ? (customLearnedSpells || pc.learnedSpells) : []);

  const quotaInfo = useMemo(() => {
    if (!isCaster) return null;
    const targetLvl = levelFilter === 'all' ? null : Number(levelFilter);

    const isSorc = pc.classes?.some((c: CharClass) => c.classType === 'sorcerer');
    const isBard = pc.classes?.some((c: CharClass) => c.classType === 'bard');
    const isAssassin = pc.classes?.some((c: CharClass) => c.classType === 'assassin');
    const isWiz = pc.classes?.some((c: CharClass) => c.classType === 'wizard');

    const learnedKeys: string[] = Array.isArray(pc.learnedSpells) ? pc.learnedSpells : [];

    if (isSorc || isBard || isAssassin) {
      if (targetLvl === null) return null;
      const countAtLvl = learnedKeys
        .map((k) => findSpell(pc, k))
        .filter((s): s is NonNullable<typeof s> => s !== null && s !== undefined && s.level === targetLvl).length;
      let maxKnown = 0;
      if (isSorc) {
        const cl = getEffectiveCasterLevel(pc, 'sorcerer');
        const row = SORCERER_KNOWN_TABLE[Math.max(1, Math.min(20, cl))] || [];
        maxKnown += row[targetLvl] || 0;
      }
      if (isBard) {
        const cl = getEffectiveCasterLevel(pc, 'bard');
        const row = BARD_KNOWN_TABLE[Math.max(1, Math.min(20, cl))] || [];
        maxKnown += row[targetLvl] || 0;
      }
      if (isAssassin) {
        const cl = getEffectiveCasterLevel(pc, 'assassin') || pc.classes?.find((c: CharClass) => c.classType === 'assassin')?.level || 0;
        const row = ASSASSIN_KNOWN_TABLE[Math.max(1, Math.min(10, cl))] || [];
        maxKnown += row[targetLvl] || 0;
      }
      return {
        type: 'spontaneous' as const,
        count: countAtLvl,
        maxKnown,
        full: countAtLvl >= maxKnown,
        wizBudget: null,
        targetLvl,
        isCantrip: false,
      };
    }

    if (isWiz) {
      const resolved = learnedKeys.map(k => findSpell(pc, k));
      const budget = computeWizardBudget(pc, resolved);

      if (targetLvl !== null) {
        if (targetLvl === 0) {
          return {
            type: 'wizard' as const,
            count: budget.currentCantrips,
            maxKnown: budget.currentCantrips,
            full: false,
            wizBudget: budget,
            targetLvl: 0,
            isCantrip: true,
          };
        }
        const capForLvl = budget.perLevelCaps[targetLvl] ?? 0;
        const countForLvl = budget.perLevelUsed[targetLvl] ?? 0;
        const isFull = countForLvl >= capForLvl || budget.atCap;
        return {
          type: 'wizard' as const,
          count: countForLvl,
          maxKnown: capForLvl,
          full: isFull,
          wizBudget: budget,
          targetLvl,
          isCantrip: false,
        };
      }

      return {
        type: 'wizard' as const,
        count: budget.currentNonCantrip,
        maxKnown: budget.maxFromLevelUps,
        full: budget.atCap,
        wizBudget: budget,
        targetLvl: null,
        isCantrip: false,
      };
    }

    return null;
  }, [pc, isCaster, levelFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div style={{ display: 'flex', gap: '3px', alignItems: 'center', marginBottom: '4px' }}>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search spell..."
          className="cinput comp-search-input"
          style={{ flex: 1, fontSize: '9px', height: '18px', padding: '0 4px' }}
        />
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="cinput comp-level-select"
          style={{ width: '50px', fontSize: '9px', height: '18px', padding: 0, outline: 'none', cursor: 'pointer' }}
        >
          <option value="all">Levels</option>
          {eligibleLevels.map(i => (
            <option key={i} value={String(i)}>Lvl {i}</option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="cinput comp-source-select"
          style={{ width: '55px', fontSize: '9px', height: '18px', padding: 0, outline: 'none', cursor: 'pointer' }}
        >
          <option value="all">Books</option>
          <option value="phb">PHB</option>
          <option value="phb2">PHB2</option>
          <option value="ca">CA</option>
          <option value="cs">CS</option>
        </select>
        <button
          onClick={handleOpenCreatorWizard}
          className="btn btn-p wizard-open-btn"
          style={{ fontSize: '9px', padding: '2px 6px', height: '18px', lineHeight: '12px', fontFamily: 'var(--font-title)', cursor: 'pointer' }}
        >
          ✦ Create
        </button>
      </div>

      {isCaster && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px', padding: '0 2px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '8px', color: 'var(--inkl)', cursor: 'pointer', userSelect: 'none' }}>
            <input
              type="checkbox"
              className="comp-filter-class-chk"
              checked={filterClassAndLevel}
              onChange={(e) => setFilterClassAndLevel(e.target.checked)}
              style={{ width: '10px', height: '10px', cursor: 'pointer', margin: 0 }}
            />
            <span>Only show spells matching my class &amp; level</span>
          </label>

          {quotaInfo && (
            <div
              style={{
                fontSize: '7.5px',
                padding: '1px 5px',
                borderRadius: '2px',
                background: quotaInfo.full ? 'rgba(139, 26, 26, 0.12)' : 'rgba(200, 169, 110, 0.15)',
                border: '0.5px solid var(--pb)',
                color: quotaInfo.full ? 'var(--red)' : 'var(--ink)',
                fontFamily: 'var(--font-title)',
                fontWeight: 'bold',
              }}
            >
              {quotaInfo.type === 'spontaneous' ? (
                <span>
                  Lvl {levelFilter}: {quotaInfo.count} / {quotaInfo.maxKnown} known
                  {quotaInfo.full ? ' — full!' : ''}
                </span>
              ) : quotaInfo.type === 'wizard' && quotaInfo.wizBudget ? (
                quotaInfo.targetLvl !== null ? (
                  quotaInfo.isCantrip ? (
                    <span>Cantrips: {quotaInfo.count} in book (no limit)</span>
                  ) : (
                    <span title={`Level ${quotaInfo.targetLvl}: ${quotaInfo.count} / ${quotaInfo.maxKnown} spells from level-ups (Total: ${quotaInfo.wizBudget.currentNonCantrip}/${quotaInfo.wizBudget.maxFromLevelUps})`}>
                      Lvl {quotaInfo.targetLvl}: {quotaInfo.count} / {quotaInfo.maxKnown} in spellbook
                      {quotaInfo.full ? ' — full!' : ''}
                    </span>
                  )
                ) : (
                  <span title={`Spells from level-ups: (3+INT) at Level 1, +2 per level. Total: ${quotaInfo.wizBudget.currentNonCantrip}/${quotaInfo.wizBudget.maxFromLevelUps}`}>
                    Spellbook: {quotaInfo.wizBudget.currentNonCantrip} / {quotaInfo.wizBudget.maxFromLevelUps} spells
                    {quotaInfo.full ? ' — budget full!' : ''}
                  </span>
                )
              ) : null}
            </div>
          )}
        </div>
      )}

      {/* Spells List */}
      <div
        onScroll={handleScroll}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          maxHeight: '300px',
          overflowY: 'auto',
          paddingRight: '4px',
          scrollbarGutter: 'stable',
        }}
        className="pc-scroll-compendium custom-scrollbar"
      >
        {filteredSpells.length === 0 ? (
          <div style={{ fontSize: '9px', color: 'var(--inkl)', fontStyle: 'italic', textAlign: 'center', padding: '35px 0', background: 'rgba(0,0,0,0.01)', border: '0.5px dashed rgba(200, 169, 110, 0.2)', borderRadius: '2px' }}>
            No matching spells found in the compendium.
          </div>
        ) : (
          filteredSpells.slice(0, visibleLimit).map(s => {
            const spellId = s.id || s.name || '';
            const isLearned = learnedSpellsSet.has(spellId);
            const isCustom = String(spellId).startsWith('custom_');
            const isEligible = isSpellEligibleForPC(s, pc);
            const domains = getSpellDomains(spellId);
            const isPCDomain = isDomainSpellForPC(spellId, pc);

            return (
              <div key={s.id} className="compendium-spell-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(200, 169, 110, 0.08)', border: '0.5px solid rgba(200, 169, 110, 0.2)', borderRadius: '2px', padding: '2px 5px', fontSize: '9px', minHeight: '22px' }}>
                <div
                  onClick={() => handleShowDetails(s)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    flexWrap: 'wrap',
                    cursor: 'pointer',
                    flex: 1,
                    minWidth: 0,
                    marginRight: '6px',
                    lineHeight: 1.25,
                  }}
                >
                  <span style={{ fontWeight: 600, color: 'var(--red)', fontFamily: 'var(--font-body)', fontSize: '9.5px', whiteSpace: 'nowrap' }}>
                    📜 {s.name}
                  </span>
                  <span style={{ fontSize: '8px', fontWeight: 'normal', color: 'var(--inkl)', fontStyle: 'italic', whiteSpace: 'nowrap' }}>
                    [Level {s.level} - {s.school}]
                  </span>
                  {domains.length > 0 && (
                    <span
                      style={{
                        fontSize: '7px',
                        padding: '0.5px 3px',
                        borderRadius: '2px',
                        background: isPCDomain ? 'rgba(46, 125, 50, 0.12)' : 'rgba(139, 26, 26, 0.08)',
                        border: `0.5px solid ${isPCDomain ? 'rgba(46, 125, 50, 0.35)' : 'rgba(139, 26, 26, 0.2)'}`,
                        color: isPCDomain ? '#1b5e20' : '#8b1a1a',
                        fontWeight: isPCDomain ? 'bold' : 'normal',
                        whiteSpace: 'nowrap',
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                      title={domains.map(d => `${d.domainName} ${d.level}`).join(', ')}
                    >
                      {isPCDomain ? '✓ ' : ''}Domain: {domains.map(d => d.domainName).join(', ')}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '2.5px', alignItems: 'center' }}>
                  {isLearned ? (
                    <span style={{ fontSize: '8px', color: '#1a5c1a', fontWeight: 'bold', padding: '1px 4px' }}>In Book ✓</span>
                  ) : (() => {
                    // Wizard: check canAddSpell per level and total budget
                    const wizCheck = quotaInfo?.type === 'wizard' && quotaInfo.wizBudget
                      ? quotaInfo.wizBudget.canAddSpell(s.level ?? 0)
                      : { allowed: true };
                    const isWizBlocked = !wizCheck.allowed;
                    const blocked = !isEligible || isWizBlocked;
                    return (
                      <button
                        onClick={() => !blocked && handleLearnSpell(spellId)}
                        className="btn learn-spell-btn"
                        style={{
                          fontSize: '7.5px',
                          padding: '1px 4px',
                          borderColor: blocked ? 'rgba(160, 140, 110, 0.3)' : '#c8a96e',
                          color: blocked ? 'var(--inkl)' : '#c8a96e',
                          opacity: blocked ? 0.5 : 1,
                          fontWeight: 'bold',
                          cursor: blocked ? 'not-allowed' : 'pointer',
                        }}
                        title={
                          !isEligible ? 'Not on your class spell list'
                          : isWizBlocked ? (wizCheck.reason || 'Spellbook budget reached')
                          : 'Add to spellbook'
                        }
                        disabled={blocked}
                      >
                        + Book
                      </button>
                    );
                  })()}
                  {isCustom && (
                    <button
                      onClick={() => handleDeleteCustomSpell(spellId)}
                      className="btn delete-custom-spell-btn"
                      style={{ fontSize: '8px', padding: '1px 3px', borderColor: 'transparent', color: 'var(--inkl)', cursor: 'pointer' }}
                      title="Permanently delete this custom spell"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
