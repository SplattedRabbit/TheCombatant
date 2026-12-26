/**
 * @module    SpellLibraryList
 * @summary   High-density tabular list of learned spells with level filters, search, and preparation actions.
 */

import React, { useState, useMemo } from 'react';
import { CombatState } from '@core/state.js';
import { findSpell } from '../PCSpellbookTab';
import { SpellLibraryItemRow } from './SpellLibraryItemRow';
import { SpellLibraryHeader } from './SpellLibraryHeader';
import {
  showCustomConfirm,
  showPrepareSpellDialog,
  showCastSpontaneousSpellDialog,
} from '@core/ui/components/dialogs.js';
import { SORCERER_KNOWN_TABLE, BARD_KNOWN_TABLE, ASSASSIN_KNOWN_TABLE } from '@core/rules/RulesData.js';
import { getEffectiveCasterLevel, getMaxSpellLevel, getDomain, getPCDomains } from '@core/rules/RulesSpells.js';
import { SpellSlotCalculator } from '@core/rules/SpellSlotCalculator.js';
import { computeWizardBudget } from '../wizardBudget';
import type { CharClass, Combatant } from '../../../../types/combat';

interface SpellLibraryListProps {
  pc: Combatant;
  onOpenCompendium: () => void;
}

export const SpellLibraryList: React.FC<SpellLibraryListProps> = ({ pc, onOpenCompendium }) => {
  const [activeLevelFilter, setActiveLevelFilter] = useState<'all' | number>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const hasClasses = Array.isArray(pc.classes) && pc.classes.length > 0;
  const activeCasters = useMemo(
    () =>
      hasClasses
        ? pc.classes.filter((c: CharClass) =>
            [
              'cleric',
              'wizard',
              'sorcerer',
              'bard',
              'druid',
              'paladin',
              'ranger',
              'duskblade',
              'beguiler',
              'assassin',
            ].includes(c.classType)
          )
        : [],
    [hasClasses, pc.classes]
  );

  const hasPrepared = activeCasters.some((c: CharClass) =>
    ['wizard', 'cleric', 'druid', 'paladin', 'ranger', 'duskblade'].includes(c.classType)
  );
  const hasSpontaneous = activeCasters.some((c: CharClass) =>
    ['sorcerer', 'bard', 'beguiler'].includes(c.classType)
  );

  const hasCantrips =
    !hasClasses ||
    pc.classes.some((c: CharClass) =>
      ['cleric', 'wizard', 'sorcerer', 'bard', 'druid'].includes(c.classType)
    );

  const minLvl = hasCantrips ? 0 : 1;
  let maxLvl = 9;
  if (activeCasters.length === 1 && ['paladin', 'ranger', 'assassin'].includes(activeCasters[0].classType)) {
    maxLvl = 4;
  } else if (activeCasters.length === 1 && activeCasters[0].classType === 'bard') {
    maxLvl = 6;
  } else if (activeCasters.length === 1 && ['duskblade', 'beguiler'].includes(activeCasters[0].classType)) {
    maxLvl = 5;
  }

  const levelsToRender: number[] = [];
  for (let i = minLvl; i <= maxLvl; i++) {
    levelsToRender.push(i);
  }

  // Learned Spells (including domain spells for clerics)
  const learnedSpells = useMemo(() => {
    const learnedKeysSet = new Set<string>(Array.isArray(pc.learnedSpells) ? pc.learnedSpells : []);
    const isCleric = Array.isArray(pc.classes) && pc.classes.some((c: CharClass) => c.classType === 'cleric');
    if (isCleric) {
      const domains = getPCDomains(pc);
      domains.forEach((domId: string) => {
        const domain = getDomain(domId);
        if (domain && domain.spells) {
          Object.values(domain.spells).forEach((sKey) => learnedKeysSet.add(String(sKey)));
        }
      });
    }

    return Array.from(learnedKeysSet)
      .map((k) => {
        const s = findSpell(pc, k);
        return s ? { ...s, id: k } : null;
      })
      .filter((s): s is NonNullable<typeof s> => s !== null && s !== undefined);
  }, [pc]);

  // Quota and capacity calculations (D&D 3.5e RAW)
  const quotaStats = useMemo(() => {
    const isSorc = activeCasters.some((c: CharClass) => c.classType === 'sorcerer');
    const isBard = activeCasters.some((c: CharClass) => c.classType === 'bard');
    const isAssassin = activeCasters.some((c: CharClass) => c.classType === 'assassin');
    const isWiz = activeCasters.some((c: CharClass) => c.classType === 'wizard');

    const sorcCL = isSorc ? getEffectiveCasterLevel(pc, 'sorcerer') : 0;
    const bardCL = isBard ? getEffectiveCasterLevel(pc, 'bard') : 0;
    const assassinCL = isAssassin ? (getEffectiveCasterLevel(pc, 'assassin') || activeCasters.find((c: CharClass) => c.classType === 'assassin')?.level || 0) : 0;
    const wizCL = isWiz ? getEffectiveCasterLevel(pc, 'wizard') : 0;

    const sorcRow = isSorc ? (SORCERER_KNOWN_TABLE[Math.max(1, Math.min(20, sorcCL))] || []) : [];
    const bardRow = isBard ? (BARD_KNOWN_TABLE[Math.max(1, Math.min(20, bardCL))] || []) : [];
    const assassinRow = isAssassin ? (ASSASSIN_KNOWN_TABLE[Math.max(1, Math.min(10, assassinCL))] || []) : [];

    // Wizard budget via shared helper
    const wizBudget = isWiz ? computeWizardBudget(pc, learnedSpells) : null;

    const perLevel: Record<number, {
      count: number;
      maxKnown?: number;
      isSpontaneous: boolean;
      wizardCap?: number;
      isWizardOverCap?: boolean;
    }> = {};
    let totalCurrent = 0;
    let totalMaxSpontaneous = 0;

    for (let lvl = minLvl; lvl <= maxLvl; lvl++) {
      const countAtLvl = learnedSpells.filter((s) => {
        const sLvl = SpellSlotCalculator.getAdjustedSpellLevel(s, [], pc);
        return sLvl === lvl;
      }).length;
      let maxKnown: number | undefined = undefined;
      let isSpontaneous = false;

      if (isSorc && sorcRow[lvl] !== undefined) {
        maxKnown = (maxKnown || 0) + sorcRow[lvl];
        isSpontaneous = true;
      }
      if (isBard && bardRow[lvl] !== undefined) {
        maxKnown = (maxKnown || 0) + bardRow[lvl];
        isSpontaneous = true;
      }
      if (isAssassin && assassinRow[lvl] !== undefined) {
        maxKnown = (maxKnown || 0) + assassinRow[lvl];
        isSpontaneous = true;
      }

      if (maxKnown !== undefined) {
        totalMaxSpontaneous += maxKnown;
      }
      totalCurrent += countAtLvl;

      const wizardCap = isWiz && lvl > 0 ? wizBudget?.perLevelCaps[lvl] : undefined;
      const isWizardOverCap = isWiz && lvl > 0 ? (wizBudget?.isLevelOverCap(lvl) ?? false) : false;

      perLevel[lvl] = { count: countAtLvl, maxKnown, isSpontaneous, wizardCap, isWizardOverCap };
    }

    return {
      isWizard: isWiz,
      isSpontaneous: isSorc || isBard || isAssassin,
      wizCL,
      maxWizLvl: isWiz ? getMaxSpellLevel('wizard', wizCL) : -1,
      totalCurrent,
      totalMaxSpontaneous,
      perLevel,
      wizBudget,
    };
  }, [pc, activeCasters, learnedSpells, minLvl, maxLvl]);

  const sortedSpells = useMemo(() => {
    return [...learnedSpells].sort((a, b) => {
      const lvlA = SpellSlotCalculator.getAdjustedSpellLevel(a, [], pc);
      const lvlB = SpellSlotCalculator.getAdjustedSpellLevel(b, [], pc);
      if (lvlA !== lvlB) {
        return lvlA - lvlB;
      }
      const nameA = a.name || '';
      const nameB = b.name || '';
      return nameA.localeCompare(nameB);
    });
  }, [learnedSpells, pc]);

  const filteredSpells = useMemo(() => {
    let list = sortedSpells;
    if (activeLevelFilter !== 'all') {
      list = list.filter((s) => SpellSlotCalculator.getAdjustedSpellLevel(s, [], pc) === activeLevelFilter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((s) => {
        const name = (s.name || '').toLowerCase();
        const school = (s.school || '').toLowerCase();
        return name.includes(q) || school.includes(q);
      });
    }
    return list;
  }, [sortedSpells, activeLevelFilter, searchQuery, pc]);

  // Actions
  const handlePrepareSpell = (spellKey: string) => {
    showPrepareSpellDialog(pc, spellKey, () => {});
  };

  const handleCastSpontaneous = (spellKey: string) => {
    showCastSpontaneousSpellDialog(pc, spellKey, () => {});
  };

  const handleRemoveSpell = (key: string) => {
    showCustomConfirm(
      'Remove Spell?',
      'Do you really want to remove this spell from your spellbook / learned spells?',
      () => {
        CombatState.updatePCBatch((freshPc: Combatant) => {
          if (Array.isArray(freshPc.learnedSpells)) {
            freshPc.learnedSpells = freshPc.learnedSpells.filter((k: string) => k !== key);
          }
        });
      }
    );
  };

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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <SpellLibraryHeader
        quotaStats={quotaStats}
        wizTooltip={wizTooltip}
        levelsToRender={levelsToRender}
        activeLevelFilter={activeLevelFilter}
        setActiveLevelFilter={setActiveLevelFilter}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onOpenCompendium={onOpenCompendium}
      />

      {/* Spell List (Compact Rows ~22px) */}
      <div
        className="pc-library-scroll custom-scrollbar"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
          overflowY: 'auto',
          maxHeight: 'clamp(220px, calc(100vh / var(--app-scale, 1) - 290px), 460px)',
          paddingRight: '4px',
          scrollbarGutter: 'stable',
        }}
      >
        {filteredSpells.length === 0 ? (
          <div
            style={{
              fontSize: '8.5px',
              color: 'var(--inkl)',
              fontStyle: 'italic',
              textAlign: 'center',
              padding: '30px 10px',
              background: 'rgba(0, 0, 0, 0.02)',
              border: '0.5px dashed var(--pb)',
              borderRadius: '2px',
            }}
          >
            {learnedSpells.length === 0 ? (
              <span>
                Your spellbook is empty.{' '}
                <span
                  onClick={onOpenCompendium}
                  style={{ color: 'var(--red)', textDecoration: 'underline', cursor: 'pointer' }}
                >
                  Click here to add spells from the Compendium!
                </span>
              </span>
            ) : (
              'No spells match the current filter.'
            )}
          </div>
        ) : (
          filteredSpells.map((s, idx) => {
            const isWizOver = quotaStats.isWizard && s.level > 0 && quotaStats.wizBudget ? (
              quotaStats.wizBudget.isLevelOverCap(s.level) || quotaStats.wizBudget.overCap
            ) : false;
            let overCapReason: string | undefined;
            if (isWizOver && quotaStats.wizBudget) {
              if (quotaStats.wizBudget.isLevelOverCap(s.level)) {
                overCapReason = `Level ${s.level} limit exceeded (${quotaStats.wizBudget.perLevelUsed[s.level]}/${quotaStats.wizBudget.perLevelCaps[s.level]} spells from level-ups)!`;
              } else {
                overCapReason = `Total spellbook budget exceeded (${quotaStats.wizBudget.currentNonCantrip}/${quotaStats.wizBudget.maxFromLevelUps} spells from level-ups)!`;
              }
            }

            return (
              <SpellLibraryItemRow
                key={s.id}
                pc={pc}
                s={s}
                idx={idx}
                hasPrepared={hasPrepared}
                hasSpontaneous={hasSpontaneous}
                isOverCap={isWizOver}
                overCapReason={overCapReason}
                onPrepare={handlePrepareSpell}
                onCastSpontaneous={handleCastSpontaneous}
                onRemove={handleRemoveSpell}
              />
            );
          })
        )}
      </div>
    </div>
  );
};
