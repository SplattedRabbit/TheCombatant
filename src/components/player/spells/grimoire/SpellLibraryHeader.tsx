/**
 * @module    SpellLibraryHeader
 * @summary   Quota banner, spell level filter pills, search input, and Compendium shortcut for SpellLibraryList.
 * @exports   SpellLibraryHeader
 * @reads     quotaStats, levelsToRender, activeLevelFilter, searchQuery, wizTooltip
 * @stateOps  Updates filter/search state and triggers compendium navigation
 * @depends   React
 * @notHere   Spell list rendering & spellbook mutations -> SpellLibraryList.tsx
 */

import React from 'react';
import type { WizardBudget } from '../wizardBudget';

interface SpellLibraryHeaderProps {
  quotaStats: {
    isWizard: boolean;
    isSpontaneous: boolean;
    maxWizLvl: number;
    totalCurrent: number;
    totalMaxSpontaneous: number;
    perLevel: Record<number, {
      count: number;
      maxKnown?: number;
      isSpontaneous: boolean;
      wizardCap?: number;
      isWizardOverCap?: boolean;
    }>;
    wizBudget: WizardBudget | null;
  };
  wizTooltip: string;
  levelsToRender: number[];
  activeLevelFilter: 'all' | number;
  setActiveLevelFilter: (val: 'all' | number) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  onOpenCompendium: () => void;
}

export const SpellLibraryHeader: React.FC<SpellLibraryHeaderProps> = ({
  quotaStats,
  wizTooltip,
  levelsToRender,
  activeLevelFilter,
  setActiveLevelFilter,
  searchQuery,
  setSearchQuery,
  onOpenCompendium,
}) => {
  return (
    <>
      {/* Spell Capacity & Quota Info Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(200, 169, 110, 0.12)',
          border: '0.5px solid var(--pb)',
          borderRadius: '3px',
          padding: '3px 6px',
          fontSize: '8px',
          fontFamily: 'var(--font-title)',
          color: 'var(--ink)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {quotaStats.isSpontaneous ? (
            <span>
              ✨ <strong>Known Spells:</strong> {quotaStats.totalCurrent} / {quotaStats.totalMaxSpontaneous}
            </span>
          ) : quotaStats.isWizard && quotaStats.wizBudget ? (
            <span title={wizTooltip} style={{ cursor: 'help' }}>
              📖 <strong>Spellbook:</strong>{' '}
              <strong style={{
                color: (quotaStats.wizBudget.overCap || quotaStats.wizBudget.anyLevelOverCap) ? '#c0392b'
                  : quotaStats.wizBudget.atCap ? '#1a6b1a'
                  : 'var(--red)',
              }}>
                {quotaStats.wizBudget.currentNonCantrip}
              </strong>{' '}/ {quotaStats.wizBudget.maxFromLevelUps}{' '}
              <span style={{ fontWeight: 'normal', color: 'var(--inkm)', fontSize: '7px' }}>Spells</span>
              {quotaStats.wizBudget.currentCantrips > 0 && (
                <span style={{ marginLeft: '5px', fontSize: '7px', color: 'var(--inkl)', fontWeight: 'normal' }}>
                  +{quotaStats.wizBudget.currentCantrips} Cantrips
                </span>
              )}
              {(quotaStats.wizBudget.overCap || quotaStats.wizBudget.anyLevelOverCap) && (
                <span style={{ marginLeft: '4px', color: '#c0392b', fontWeight: 'bold' }} title="Limit exceeded!">
                  ⚠️
                </span>
              )}
            </span>
          ) : (
            <span>
              📜 <strong>Spellbook:</strong> {quotaStats.totalCurrent} Spells
            </span>
          )}
        </div>

        {quotaStats.isWizard && quotaStats.maxWizLvl >= 0 && (
          <div style={{ fontSize: '7.5px', color: 'var(--inkm)' }}>
            Max Level {quotaStats.maxWizLvl}
          </div>
        )}
      </div>

      {/* Controls: Filter Pills and Search */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
        <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setActiveLevelFilter('all')}
            style={{
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1.1,
              padding: '2px 6px',
              minHeight: '26px',
              borderRadius: '3px',
              fontFamily: 'var(--font-title)',
              fontWeight: 'bold',
              background: activeLevelFilter === 'all' ? 'var(--red)' : 'rgba(200, 169, 110, 0.1)',
              border: activeLevelFilter === 'all' ? '0.5px solid var(--red)' : '0.5px solid var(--pb)',
              color: activeLevelFilter === 'all' ? '#ffffff' : 'var(--inkm)',
              cursor: 'pointer',
            }}
            title={`All Levels: ${quotaStats.totalCurrent} spells in spellbook`}
          >
            <span style={{ fontSize: '7.5px' }}>All</span>
            <span style={{ fontSize: '7px', opacity: 0.85, fontFamily: 'var(--font-body)' }}>
              {quotaStats.totalCurrent}
            </span>
          </button>
          {levelsToRender.map((lvl) => {
            const stat = quotaStats.perLevel[lvl];
            const countAtLvl = stat?.count || 0;
            const isSpont = stat?.isSpontaneous && stat.maxKnown !== undefined;
            const isFull = isSpont && countAtLvl >= (stat.maxKnown || 0);
            const isWizCap = quotaStats.isWizard && lvl > 0 && stat?.wizardCap !== undefined;
            const isWizOver = stat?.isWizardOverCap || false;
            const isWizAt = isWizCap && countAtLvl >= (stat?.wizardCap || 0);

            const subLabel = isSpont
              ? `${countAtLvl}/${stat.maxKnown}`
              : isWizCap
              ? `${countAtLvl}/${stat.wizardCap}`
              : countAtLvl === 1
              ? '1 Spell'
              : `${countAtLvl} Spells`;

            const isWarning = isWizOver || (isSpont && countAtLvl > (stat.maxKnown || 0));
            const isSelected = activeLevelFilter === lvl;

            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setActiveLevelFilter(lvl)}
                style={{
                  display: 'inline-flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  lineHeight: 1.1,
                  padding: '2px 5px',
                  minHeight: '26px',
                  minWidth: '34px',
                  borderRadius: '3px',
                  fontFamily: 'var(--font-title)',
                  fontWeight: 'bold',
                  background: isSelected
                    ? 'var(--red)'
                    : isWarning
                    ? 'rgba(192, 57, 43, 0.15)'
                    : 'rgba(200, 169, 110, 0.1)',
                  border: isSelected
                    ? '0.5px solid var(--red)'
                    : isWarning
                    ? '0.5px solid #c0392b'
                    : isFull || isWizAt
                    ? '0.5px solid rgba(139, 26, 26, 0.4)'
                    : '0.5px solid var(--pb)',
                  color: isSelected
                    ? '#ffffff'
                    : isWarning
                    ? '#c0392b'
                    : 'var(--inkm)',
                  cursor: 'pointer',
                  opacity: countAtLvl === 0 && !isSpont && !isWizCap && !isSelected ? 0.6 : 1,
                }}
                title={
                  isWarning
                    ? `Level ${lvl} limit exceeded (${countAtLvl}/${isWizCap ? stat.wizardCap : stat?.maxKnown})!`
                    : isWizCap
                    ? `Level ${lvl}: ${countAtLvl} / ${stat.wizardCap} spells in spellbook`
                    : isSpont
                    ? `Level ${lvl}: ${countAtLvl} / ${stat?.maxKnown} spells known`
                    : `Level ${lvl}: ${countAtLvl} spells in spellbook`
                }
              >
                <span style={{ fontSize: '7.5px' }}>Lvl {lvl}</span>
                <span style={{ fontSize: '7px', fontFamily: 'var(--font-body)', opacity: isSelected ? 0.95 : 0.85 }}>
                  {subLabel}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '4px' }}>
          <input
            type="text"
            placeholder="🔍 Search spellbook..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="cinput"
            style={{
              fontSize: '8.5px',
              height: '19px',
              padding: '0 6px',
              borderRadius: '2px',
              borderColor: 'var(--pb)',
              flex: 1,
            }}
          />
          <button
            type="button"
            onClick={onOpenCompendium}
            className="btn"
            style={{
              fontSize: '7.5px',
              padding: '1px 6px',
              height: '19px',
              fontFamily: 'var(--font-title)',
              fontWeight: 'bold',
              color: 'var(--red)',
              cursor: 'pointer',
              flexShrink: 0,
              whiteSpace: 'nowrap',
            }}
            title="Browse the complete D&D 3.5e spell compendium to learn new spells"
          >
            + Add Spells
          </button>
        </div>
      </div>
    </>
  );
};
