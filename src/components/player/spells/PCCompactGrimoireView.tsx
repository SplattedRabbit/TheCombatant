/**
 * @module    PCCompactGrimoireView
 * @summary   High-density tablet-optimized Grimoire view (modular orchestrator):
 *            - Glanceable slot pips tracker (GrimoireSlotBar)
 *            - Quick level filter pills, search & template menu (GrimoireTemplateMenu)
 *            - Modular level grouping (GrimoireLevelGroup) with tabular spell rows (~22px)
 */

import React, { useState, useMemo } from 'react';
import { GrimoireTemplateMenu } from './grimoire/GrimoireTemplateMenu';
import { GrimoireLevelGroup } from './grimoire/GrimoireLevelGroup';
import { getAblMod } from '../attributeHelper';
import { findSpell } from './PCSpellbookTab';
import {
  SORCERER_KNOWN_TABLE,
  BARD_KNOWN_TABLE,
  getEffectiveCasterLevel,
  getDomain,
  getPCDomains,
} from '@core/rules.js';
import { SpellSlotCalculator } from '@core/rules/SpellSlotCalculator.js';
import type { CharClass, Combatant, PreparedSpell } from '../../../types/combat';

interface PCCompactGrimoireViewProps {
  pc: Combatant;
  onOpenCompendium: () => void;
}

export const PCCompactGrimoireView: React.FC<PCCompactGrimoireViewProps> = ({
  pc,
  onOpenCompendium,
}) => {
  const [activeLevelFilter, setActiveLevelFilter] = useState<'all' | number>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);

  const hasClasses = Array.isArray(pc.classes) && pc.classes.length > 0;
  const isWizard = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'wizard');
  const wizardSpecialization = pc.wizardSpecialization || 'none';
  const hasSpecSlot = isWizard && wizardSpecialization !== 'none';

  const activeCasters = useMemo(() => {
    if (!hasClasses) return [];
    return pc.classes.filter((c: CharClass) =>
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
    );
  }, [pc.classes, hasClasses]);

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
  if (activeCasters.length === 1 && ['paladin', 'ranger'].includes(activeCasters[0].classType)) {
    maxLvl = 4;
  } else if (activeCasters.length === 1 && activeCasters[0].classType === 'bard') {
    maxLvl = 6;
  } else if (activeCasters.length === 1 && ['duskblade', 'beguiler'].includes(activeCasters[0].classType)) {
    maxLvl = 5;
  }

  // Active spell levels
  const allLevels = useMemo(() => {
    const list: number[] = [];
    for (let i = minLvl; i <= maxLvl; i++) {
      const slot = pc.spellSlots?.[i];
      if (slot && (slot.max > 0 || slot.used > 0 || i <= 3)) {
        list.push(i);
      }
    }
    if (list.length === 0) {
      for (let i = minLvl; i <= Math.min(3, maxLvl); i++) list.push(i);
    }
    return list;
  }, [pc.spellSlots, minLvl, maxLvl]);

  // Caster Modifier for Save DC
  const casterMod = useMemo(() => {
    const intScore = typeof pc.int === 'number' ? pc.int : 10;
    const wisScore = typeof pc.wis === 'number' ? pc.wis : 10;
    const chaScore = typeof pc.cha === 'number' ? pc.cha : 10;

    const intMod = getAblMod(intScore);
    const wisMod = getAblMod(wisScore);
    const chaMod = getAblMod(chaScore);

    if (activeCasters.some((c) => ['wizard', 'duskblade', 'beguiler', 'assassin'].includes(c.classType))) {
      return intMod;
    }
    if (activeCasters.some((c) => ['cleric', 'druid', 'paladin', 'ranger'].includes(c.classType))) {
      return wisMod;
    }
    if (activeCasters.some((c) => ['sorcerer', 'bard'].includes(c.classType))) {
      return chaMod;
    }
    return Math.max(intMod, wisMod, chaMod);
  }, [pc, activeCasters]);

  // Filter levels for main list
  const displayedLevels = useMemo(() => {
    if (activeLevelFilter === 'all') return allLevels;
    return allLevels.filter((lvl) => lvl === activeLevelFilter);
  }, [activeLevelFilter, allLevels]);

  const levelStats = useMemo(() => {
    const isSorc = activeCasters.some((c: CharClass) => c.classType === 'sorcerer');
    const isBard = activeCasters.some((c: CharClass) => c.classType === 'bard');
    const sorcCL = isSorc ? getEffectiveCasterLevel(pc, 'sorcerer') : 0;
    const bardCL = isBard ? getEffectiveCasterLevel(pc, 'bard') : 0;
    const sorcRow = isSorc ? (SORCERER_KNOWN_TABLE[Math.max(1, Math.min(20, sorcCL))] || []) : [];
    const bardRow = isBard ? (BARD_KNOWN_TABLE[Math.max(1, Math.min(20, bardCL))] || []) : [];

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

    const learnedSpells = Array.from(learnedKeysSet)
      .map((k) => findSpell(pc, k))
      .filter((s): s is NonNullable<typeof s> => s !== null && s !== undefined);

    const stats: Record<
      number,
      {
        count: number;
        maxKnown?: number;
        isSpontaneous: boolean;
        maxSlots: number;
        remainingSlots: number;
        activePrepCount: number;
        spentPrepCount: number;
        emptySlots: number;
      }
    > = {};
    const preparedSpellsList: PreparedSpell[] = Array.isArray(pc.preparedSpells) ? pc.preparedSpells : [];
    let totalMaxSlots = 0;
    let totalRemainingSlots = 0;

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

      const slot = pc.spellSlots?.[lvl] || { max: 0, used: 0 };
      const maxSlots = slot.max || 0;
      let usedSlots = slot.used || 0;

      let activePrepCount = 0;
      let spentPrepCount = 0;
      let emptySlots = 0;
      if (hasPrepared) {
        const levelPreps = preparedSpellsList.filter((p: PreparedSpell) => {
          if (p.preparedLevel !== undefined) return p.preparedLevel === lvl;
          const sp = findSpell(pc, p.spellKey || p.id);
          if (!sp) return false;
          return SpellSlotCalculator.getAdjustedSpellLevel(sp, p.metamagic || [], pc) === lvl;
        });
        const activePreps = levelPreps.filter((p: PreparedSpell) => !p.isUsed);
        const spentPreps = levelPreps.filter((p: PreparedSpell) => p.isUsed);
        activePrepCount = activePreps.length;
        spentPrepCount = spentPreps.length;
        const spentRegularCount = spentPreps.filter((p: PreparedSpell) => !p.isDomain).length;
        const regularPreparedCount =
          activePreps.filter((p: PreparedSpell) => !p.isDomain).length + spentRegularCount;
        emptySlots = Math.max(0, maxSlots - regularPreparedCount);
        if (!hasSpontaneous) {
          usedSlots = spentRegularCount;
        }
      }

      const remainingSlots = Math.max(0, maxSlots - usedSlots);
      totalMaxSlots += maxSlots;
      totalRemainingSlots += remainingSlots;

      stats[lvl] = {
        count: countAtLvl,
        maxKnown,
        isSpontaneous,
        maxSlots,
        remainingSlots,
        activePrepCount,
        spentPrepCount,
        emptySlots,
      };
    }
    return {
      totalCount: learnedSpells.length,
      totalMaxSlots,
      totalRemainingSlots,
      stats,
    };
  }, [pc, activeCasters, minLvl, maxLvl, hasPrepared]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%', minWidth: 0 }}>
      {/* 1. Sub-Bar: Quick Level Filters, Search & Templates */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '4px',
          flexWrap: 'wrap',
        }}
      >
        {/* Level Filters Pills */}
        <div style={{ display: 'flex', gap: '3px', alignItems: 'center', flexWrap: 'wrap' }}>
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
              fontFamily: 'var(--font-title)',
              fontWeight: 'bold',
              borderRadius: '3px',
              background: activeLevelFilter === 'all' ? 'var(--red)' : 'rgba(200, 169, 110, 0.1)',
              border: activeLevelFilter === 'all' ? '0.5px solid var(--red)' : '0.5px solid var(--pb)',
              color: activeLevelFilter === 'all' ? '#ffffff' : 'var(--inkm)',
              cursor: 'pointer',
            }}
            title={
              levelStats.totalMaxSlots > 0
                ? `All Levels: ${levelStats.totalRemainingSlots} of ${levelStats.totalMaxSlots} slots available`
                : `All Levels (${levelStats.totalCount} spells)`
            }
          >
            <span style={{ fontSize: '7.5px' }}>All</span>
            <span style={{ fontSize: '7px', opacity: 0.85, fontFamily: 'var(--font-body)' }}>
              {levelStats.totalMaxSlots > 0
                ? `${levelStats.totalRemainingSlots}/${levelStats.totalMaxSlots}`
                : `${levelStats.totalCount}`}
            </span>
          </button>
          {allLevels.map((lvl) => {
            const st = levelStats.stats[lvl];
            const countAtLvl = st?.count || 0;
            const maxSlots = st?.maxSlots || 0;
            const remainingSlots = st?.remainingSlots || 0;
            const emptySlots = st?.emptySlots || 0;
            const isSelected = activeLevelFilter === lvl;
            const isOutOfSlots = maxSlots > 0 && remainingSlots === 0;
            const hasUnprepared = hasPrepared && maxSlots > 0 && emptySlots > 0 && remainingSlots > 0;

            const subLabel =
              maxSlots > 0
                ? `${remainingSlots}/${maxSlots}`
                : countAtLvl > 0
                ? `${countAtLvl} Sp.`
                : '0/0';

            const tooltip =
              maxSlots > 0
                ? hasPrepared
                  ? `Level ${lvl}: ${remainingSlots}/${maxSlots} slots available (${st?.activePrepCount || 0} prepared, ${emptySlots} empty, ${st?.spentPrepCount || 0} cast)`
                  : `Level ${lvl}: ${remainingSlots}/${maxSlots} slots available`
                : `Level ${lvl}: ${countAtLvl} spells in spellbook`;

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
                  fontFamily: 'var(--font-title)',
                  fontWeight: 'bold',
                  borderRadius: '3px',
                  background: isSelected
                    ? 'var(--red)'
                    : isOutOfSlots
                    ? 'rgba(192, 57, 43, 0.08)'
                    : 'rgba(200, 169, 110, 0.1)',
                  border: isSelected
                    ? '0.5px solid var(--red)'
                    : isOutOfSlots
                    ? '0.5px solid rgba(192, 57, 43, 0.35)'
                    : '0.5px solid var(--pb)',
                  color: isSelected
                    ? '#ffffff'
                    : isOutOfSlots
                    ? '#a93226'
                    : 'var(--inkm)',
                  cursor: 'pointer',
                  opacity: maxSlots === 0 && countAtLvl === 0 && !isSelected ? 0.6 : 1,
                }}
                title={tooltip}
              >
                <span style={{ fontSize: '7.5px' }}>Lvl {lvl}</span>
                <span
                  style={{
                    fontSize: '7px',
                    fontFamily: 'var(--font-body)',
                    opacity: isSelected ? 0.95 : 0.85,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '2px',
                  }}
                >
                  <span>{subLabel}</span>
                  {hasUnprepared && (
                    <span
                      style={{
                        color: isSelected ? '#fde68a' : '#d97706',
                        fontSize: '8px',
                        lineHeight: 1,
                      }}
                    >
                      •
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Action Controls: Search & Templates */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
          {/* Quick Search */}
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="🔍 Filter..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="cinput"
              style={{
                fontSize: '7.5px',
                height: '17px',
                width: '75px',
                padding: '0 4px',
                borderRadius: '2px',
                borderColor: 'var(--pb)',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '2px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--inkl)',
                  fontSize: '7px',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            )}
          </div>

          {/* Template Menu Popover */}
          {hasPrepared && (
            <GrimoireTemplateMenu
              pc={pc}
              isOpen={isTemplateMenuOpen}
              onToggle={() => setIsTemplateMenuOpen(!isTemplateMenuOpen)}
              onClose={() => setIsTemplateMenuOpen(false)}
            />
          )}
        </div>
      </div>

      {/* 3. Spell List by Level */}
      <div
        className="pc-grimoire-scroll custom-scrollbar"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '3px',
          overflowY: 'auto',
          maxHeight: '480px',
          paddingRight: '4px',
          scrollbarGutter: 'stable',
        }}
      >
        {displayedLevels.map((lvl) => (
          <GrimoireLevelGroup
            key={lvl}
            pc={pc}
            lvl={lvl}
            casterMod={casterMod}
            hasPrepared={hasPrepared}
            hasSpontaneous={hasSpontaneous}
            hasSpecSlot={hasSpecSlot}
            wizardSpecialization={wizardSpecialization}
            searchQuery={searchQuery}
            onOpenCompendium={onOpenCompendium}
          />
        ))}
      </div>
    </div>
  );
};
