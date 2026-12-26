/**
 * @module    PCSpellsHeaderBar
 * @summary   Unified, compact status bar for the spells view: Arcane Specialization, transparent ASF breakdown, and Daily Reset.
 */

import React, { useMemo } from 'react';
import { getSchoolLabel } from '@core/spells.js';
import { getArcaneSpellFailureBreakdown } from './spellFailureHelper';
import { findSpell } from './PCSpellbookTab';
import { computeWizardBudget } from './wizardBudget';
import {
  SORCERER_KNOWN_TABLE,
  BARD_KNOWN_TABLE,
  ASSASSIN_KNOWN_TABLE,
  getEffectiveCasterLevel,
  getMaxSpellLevel,
} from '@core/rules.js';

import type { CharClass, Combatant, PreparedSpell } from '../../../types/combat';

interface PCSpellsHeaderBarProps {
  pc: Combatant;
  onOpenSpecializationDialog?: () => void;
  onNewDayReset: () => void;
  onEnterMobileSpells?: () => void;
}

export const PCSpellsHeaderBar: React.FC<PCSpellsHeaderBarProps> = ({
  pc,
  onOpenSpecializationDialog,
  onNewDayReset,
  onEnterMobileSpells,
}) => {
  const hasClasses = Array.isArray(pc.classes) && pc.classes.length > 0;
  const isWizard = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'wizard');

  const asfBreakdown = useMemo(() => {
    return getArcaneSpellFailureBreakdown(pc);
  }, [pc]);

  // Quota and capacity calculations
  const quotaStats = useMemo(() => {
    const isSorc = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'sorcerer');
    const isBard = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'bard');
    const isAssassin = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'assassin');
    const isWiz = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'wizard');

    const learnedKeys: string[] = Array.isArray(pc.learnedSpells) ? pc.learnedSpells : [];
    const totalLearned = learnedKeys.length;

    const sorcCL = isSorc ? getEffectiveCasterLevel(pc, 'sorcerer') : 0;
    const bardCL = isBard ? getEffectiveCasterLevel(pc, 'bard') : 0;
    const assassinCL = isAssassin ? (getEffectiveCasterLevel(pc, 'assassin') || pc.classes.find((c: CharClass) => c.classType === 'assassin')?.level || 0) : 0;

    const sorcRow = isSorc ? (SORCERER_KNOWN_TABLE[Math.max(1, Math.min(20, sorcCL))] || []) : [];
    const bardRow = isBard ? (BARD_KNOWN_TABLE[Math.max(1, Math.min(20, bardCL))] || []) : [];
    const assassinRow = isAssassin ? (ASSASSIN_KNOWN_TABLE[Math.max(1, Math.min(10, assassinCL))] || []) : [];

    let totalMaxSpontaneous = 0;
    for (let lvl = 0; lvl <= 9; lvl++) {
      if (isSorc && sorcRow[lvl] !== undefined) totalMaxSpontaneous += sorcRow[lvl];
      if (isBard && bardRow[lvl] !== undefined) totalMaxSpontaneous += bardRow[lvl];
      if (isAssassin && assassinRow[lvl] !== undefined) totalMaxSpontaneous += assassinRow[lvl];
    }

    // Wizard: level-up budget via shared helper
    const wizBudget = isWiz
      ? computeWizardBudget(pc, learnedKeys.map(k => findSpell(pc, k)))
      : null;

    return {
      isWizard: isWiz,
      isSpontaneous: isSorc || isBard || isAssassin,
      maxWizLvl: isWiz ? getMaxSpellLevel('wizard', wizBudget!.wizCL) : -1,
      totalLearned,
      totalMaxSpontaneous,
      wizBudget,
    };
  }, [pc, hasClasses]);

  // Calculate total slot usage across all levels
  const slotStats = useMemo(() => {
    const casters = hasClasses
      ? pc.classes.filter((c: CharClass) =>
          ['cleric', 'wizard', 'sorcerer', 'bard', 'druid', 'paladin', 'ranger', 'duskblade', 'beguiler', 'assassin'].includes(c.classType)
        )
      : [];
    const hasPrepared = casters.some((c: CharClass) =>
      ['wizard', 'cleric', 'druid', 'paladin', 'ranger', 'duskblade'].includes(c.classType)
    );
    const hasSpontaneous = casters.some((c: CharClass) =>
      ['sorcerer', 'bard', 'beguiler', 'assassin'].includes(c.classType)
    );

    let maxTotal = 0;
    let usedTotal = 0;
    for (let lvl = 0; lvl <= 9; lvl++) {
      const slot = pc.spellSlots?.[lvl];
      if (slot) {
        maxTotal += slot.max || 0;
        if (hasPrepared && !hasSpontaneous) {
          const preps = Array.isArray(pc.preparedSpells) ? pc.preparedSpells : [];
          const spentAtLvl = preps.filter((p: PreparedSpell) => {
            if (!p.isUsed || p.isDomain) return false;
            if (p.preparedLevel !== undefined) return p.preparedLevel === lvl;
            const sp = findSpell(pc, p.spellKey || p.id || '');
            return sp ? sp.level === lvl : false;
          }).length;
          usedTotal += Math.min(slot.max || 0, spentAtLvl);
        } else {
          usedTotal += slot.used || 0;
        }
      }
    }
    const remaining = Math.max(0, maxTotal - usedTotal);
    return { maxTotal, usedTotal, remaining };
  }, [pc, hasClasses]);

  const prohibitedList = useMemo(() => {
    return [pc.wizardProhibited1, pc.wizardProhibited2]
      .filter((code): code is string => Boolean(code))
      .map(getSchoolLabel);
  }, [pc.wizardProhibited1, pc.wizardProhibited2]);

  const wizTooltip = useMemo(() => {
    if (!quotaStats.wizBudget) return '';
    const wb = quotaStats.wizBudget;
    const lines = [
      `Spellbook (D&D 3.5e RAW):`,
      `• Total: ${wb.currentNonCantrip} / ${wb.maxFromLevelUps} spells (Level-ups: 3+INT at Lvl 1, +2 per level)`,
      `• Cantrips: ${wb.currentCantrips} (do not count toward budget)`,
      `• Max Spell Level: ${quotaStats.maxWizLvl >= 0 ? quotaStats.maxWizLvl : '-'}`,
      `--- Breakdown by Level ---`,
    ];
    for (let g = 1; g <= Math.max(1, quotaStats.maxWizLvl); g++) {
      const used = wb.perLevelUsed[g] || 0;
      const cap = wb.perLevelCaps[g];
      const isOver = wb.isLevelOverCap(g);
      const capStr = cap !== undefined && cap !== Infinity ? ` / ${cap}` : '';
      lines.push(`• Level ${g}: ${used}${capStr} spells${isOver ? ' ⚠️ Limit exceeded!' : ''}`);
    }
    return lines.join('\n');
  }, [quotaStats.wizBudget, quotaStats.maxWizLvl]);

  const asfTooltip = useMemo(() => {
    if (asfBreakdown.items.length === 0) return 'No Arcane Spell Failure penalty.';
    const parts = asfBreakdown.items.map(
      (item) => `${item.name}: ${item.asf}%${item.note ? ` (${item.note})` : ''}`
    );
    return `Arcane Spell Failure Breakdown:\n${parts.join('\n')}\nTotal Penalty: ${asfBreakdown.totalASF}%`;
  }, [asfBreakdown]);

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '6px',
        padding: '5px 8px',
        background: 'linear-gradient(90deg, rgba(200, 169, 110, 0.16) 0%, rgba(200, 169, 110, 0.06) 100%)',
        border: '0.5px solid var(--pb)',
        borderRadius: '4px',
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)',
      }}
    >
      {/* Left side: Wizard Specialization / ASF Badge + Quota Badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flexWrap: 'wrap' }}>
        {isWizard && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '2px 6px',
              background: 'rgba(200, 169, 110, 0.12)',
              border: '0.5px solid rgba(139, 26, 26, 0.35)',
              borderLeft: '3px solid var(--red)',
              borderRadius: '3px',
              fontSize: '9.5px',
            }}
          >
            <span style={{ fontSize: '11px' }}>🏛️</span>
            <span style={{ fontFamily: 'var(--font-title)', fontWeight: 'bold', color: 'var(--red)' }}>
              {pc.wizardSpecialization && pc.wizardSpecialization !== 'none'
                ? `Specialist: ${getSchoolLabel(pc.wizardSpecialization)}`
                : 'Universalist'}
            </span>

            {pc.wizardSpecialization && pc.wizardSpecialization !== 'none' ? (
              <span style={{ fontSize: '8px', color: 'var(--inkm)' }}>
                (<span style={{ color: '#2e7d32', fontWeight: 600 }}>+1 Slot</span>
                {prohibitedList.length > 0 && (
                  <span style={{ color: 'var(--red)', marginLeft: '3px' }}>
                    • Banned: {prohibitedList.join(', ')}
                  </span>
                )}
                )
              </span>
            ) : (
              <span style={{ fontSize: '8px', color: 'var(--inkl)', fontStyle: 'italic' }}>
                (All Schools)
              </span>
            )}

            {onOpenSpecializationDialog && (
              <button
                type="button"
                onClick={onOpenSpecializationDialog}
                className="btn"
                style={{
                  fontSize: '7.5px',
                  padding: '1px 5px',
                  height: '16px',
                  lineHeight: 1,
                  fontFamily: 'var(--font-title)',
                  fontWeight: 'bold',
                  marginLeft: '2px',
                  cursor: 'pointer',
                  border: '0.5px solid var(--pb)',
                  background: 'rgba(200, 169, 110, 0.2)',
                  color: 'var(--ink)',
                }}
                title="Configure Wizard Specialization & Prohibited Schools"
              >
                ⚙️ {pc.wizardSpecialization && pc.wizardSpecialization !== 'none' ? 'Change' : 'Specialize'}
              </button>
            )}
          </div>
        )}

        {/* ASF Status Pill - only shown when there is an actual spell failure penalty */}
        {asfBreakdown.isArcaneCaster && asfBreakdown.totalASF > 0 && (
          <div
            title={asfTooltip}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 6px',
              background:
                asfBreakdown.totalASF > 0 ? 'rgba(139, 26, 26, 0.08)' : 'rgba(46, 125, 50, 0.08)',
              border:
                asfBreakdown.totalASF > 0
                  ? '0.5px solid rgba(139, 26, 26, 0.4)'
                  : '0.5px solid rgba(46, 125, 50, 0.3)',
              borderRadius: '3px',
              fontSize: '8.5px',
              cursor: 'help',
              fontFamily: 'var(--font-title)',
              fontWeight: 600,
              color: asfBreakdown.totalASF > 0 ? 'var(--red)' : '#2e7d32',
            }}
          >
            <span>{asfBreakdown.totalASF > 0 ? '⚠️' : '🛡️'}</span>
            <span>
              ASF: <strong>{asfBreakdown.totalASF}%</strong>
            </span>
            {asfBreakdown.items.length > 0 && (
              <span
                style={{
                  fontSize: '7.5px',
                  color: 'var(--inkl)',
                  fontWeight: 'normal',
                  maxWidth: '180px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                ({asfBreakdown.items.map((it) => `${it.name} ${it.asf}%`).join(', ')})
              </span>
            )}
          </div>
        )}
        {/* Learned / Known Spells Quota Badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '2px 8px',
            background: 'rgba(200, 169, 110, 0.12)',
            border: '0.5px solid var(--pb)',
            borderRadius: '3px',
            fontSize: '9px',
            fontFamily: 'var(--font-title)',
            color: 'var(--ink)',
          }}
        >
          {quotaStats.isSpontaneous ? (
            <span>
              ✨ <strong>Known Spells:</strong>{' '}
              <strong style={{ color: 'var(--red)' }}>{quotaStats.totalLearned}</strong> / {quotaStats.totalMaxSpontaneous}
            </span>
          ) : quotaStats.isWizard && quotaStats.wizBudget ? (
            <span
              title={wizTooltip}
              style={{ cursor: 'help' }}
            >
              📖 <strong>Spellbook:</strong>{' '}
              <strong style={{
                color: (quotaStats.wizBudget.overCap || quotaStats.wizBudget.anyLevelOverCap) ? '#c0392b'
                  : quotaStats.wizBudget.atCap ? '#1a6b1a'
                  : 'var(--red)',
              }}>
                {quotaStats.wizBudget.currentNonCantrip}
              </strong>{' '}/ {quotaStats.wizBudget.maxFromLevelUps}{' '}
              <span style={{ fontWeight: 'normal', color: 'var(--inkm)' }}>Spells</span>
              {quotaStats.wizBudget.currentCantrips > 0 && (
                <span style={{ marginLeft: '5px', fontSize: '7.5px', color: 'var(--inkl)', fontWeight: 'normal' }}>
                  +{quotaStats.wizBudget.currentCantrips} Cantrips
                </span>
              )}
              {(quotaStats.wizBudget.overCap || quotaStats.wizBudget.anyLevelOverCap) && (
                <span style={{ marginLeft: '4px', color: '#c0392b', fontWeight: 'bold' }} title="One or more spell levels or the total spellbook budget exceed the RAW limit!">
                  ⚠️
                </span>
              )}
            </span>
          ) : (
            <span>
              📜 <strong>Spellbook:</strong>{' '}
              <strong style={{ color: 'var(--red)' }}>{quotaStats.totalLearned}</strong> Spells
            </span>
          )}
        </div>
      </div>

      {/* Right side: Slot counter + Daily Reset button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        {slotStats.maxTotal > 0 && (
          <div
            style={{
              fontSize: '8.5px',
              color: 'var(--inkm)',
              fontFamily: 'var(--font-title)',
              background: 'rgba(200, 169, 110, 0.1)',
              border: '0.5px solid var(--pb)',
              padding: '2px 5px',
              borderRadius: '3px',
            }}
            title={`${slotStats.remaining} of ${slotStats.maxTotal} spell slots available`}
          >
            🔮 <strong>{slotStats.remaining}</strong>/{slotStats.maxTotal} Slots
          </div>
        )}

        <button
          type="button"
          onClick={onNewDayReset}
          className="btn btn-new-day"
          style={{
            fontSize: '8px',
            padding: '2px 6px',
            height: '18px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            fontWeight: 'bold',
            fontFamily: 'var(--font-title)',
            cursor: 'pointer',
          }}
          title="Restore spent spell slots and daily abilities (Rest / New Day)"
        >
          <span>🌅</span> Daily Reset
        </button>

        {onEnterMobileSpells && (
          <button
            type="button"
            onClick={onEnterMobileSpells}
            className="btn"
            style={{
              fontSize: '8px',
              padding: '2px 6px',
              height: '18px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              fontWeight: 'bold',
              fontFamily: 'var(--font-title)',
              cursor: 'pointer',
            }}
            title="Switch to Mobile Spell Companion view"
          >
            <span>📱</span> Mobile View
          </button>
        )}
      </div>
    </div>
  );
};
