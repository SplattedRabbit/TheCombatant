/**
 * @module    MobileCastTab
 * @summary   Primary tabletop Cast view for Mobile Spell Companion with swipeable level pills, search, and spent undo.
 * @exports   MobileCastTab
 * @reads     pc.preparedSpells, pc.learnedSpells, pc.spellSlots
 * @stateOps  restorePreparedSpell
 * @depends   MobileSpellCard, CasterProfile, SpellSlotCalculator, grimoireActions
 */

import React, { useMemo, useState } from 'react';
import { findSpell } from '../player/spells/PCSpellbookTab';
import { SpellSlotCalculator } from '@core/rules/SpellSlotCalculator.js';
import { restorePreparedSpell } from '../player/spells/grimoire/grimoireActions';
import { MobileSpellCard } from './MobileSpellCard';
import type { GrimoireSpellItem } from '../player/spells/grimoire/GrimoireSpellRow';
import type { MobileSpellSelection } from './MobileSpellDetailPage';
import type { CasterProfile } from './mobileSpellUtils';
import type { Combatant, PreparedSpell, SpellDefinition } from '../../types/combat';

interface MobileCastTabProps {
  pc: Combatant;
  profile: CasterProfile;
  onGoPrepare: () => void;
  onSelectSpell: (selection: MobileSpellSelection) => void;
}

export const MobileCastTab: React.FC<MobileCastTabProps> = ({
  pc,
  profile,
  onGoPrepare,
  onSelectSpell,
}) => {
  const [levelFilter, setLevelFilter] = useState<'all' | number>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSpent, setExpandedSpent] = useState<Record<number, boolean>>({});

  const preparedSpells: PreparedSpell[] = useMemo(
    () => (Array.isArray(pc.preparedSpells) ? pc.preparedSpells : []),
    [pc.preparedSpells]
  );

  const levelData = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return profile.allLevels.map((lvl) => {
      const max = pc.spellSlots?.[lvl]?.max || 0;
      const rawUsed = pc.spellSlots?.[lvl]?.used || 0;

      let ready: GrimoireSpellItem[] = [];
      let spent: PreparedSpell[] = [];

      if (profile.hasPrepared) {
        const atLvl = preparedSpells.filter((p) => {
          if (p.preparedLevel !== undefined && p.preparedLevel === lvl) return true;
          const sp = findSpell(pc, p.spellKey || p.id);
          if (!sp) return false;
          return SpellSlotCalculator.getAdjustedSpellLevel(sp, p.metamagic || [], pc) === lvl;
        });
        ready = atLvl.filter((p) => !p.isUsed);
        spent = atLvl.filter((p) => p.isUsed);
      } else if (profile.hasSpontaneous) {
        const learned = Array.isArray(pc.learnedSpells) ? pc.learnedSpells : [];
        ready = learned
          .map((k) => (typeof k === 'string' ? findSpell(pc, k) : k))
          .filter((s): s is SpellDefinition => Boolean(s && s.level === lvl));
      }

      const spentRegular = spent.filter((p) => !p.isDomain).length;
      const remaining = Math.max(
        0,
        max - (profile.hasPrepared && !profile.hasSpontaneous ? spentRegular : rawUsed)
      );

      if (query) {
        ready = ready.filter((item) => {
          const sp = findSpell(pc, item.spellKey || item.id || '');
          const name = (sp?.name || item.name || item.spellKey || '').toLowerCase();
          const school = (sp?.school || item.school || '').toLowerCase();
          return name.includes(query) || school.includes(query);
        });
      }

      return { lvl, max, remaining, ready, spent };
    });
  }, [pc, profile, preparedSpells, searchQuery]);

  const visibleLevels = useMemo(() => {
    const filtered =
      levelFilter === 'all' ? levelData : levelData.filter((d) => d.lvl === levelFilter);
    if (!searchQuery.trim()) return filtered;
    return filtered.filter((d) => d.ready.length > 0 || d.spent.length > 0);
  }, [levelData, levelFilter, searchQuery]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {/* Swipeable Level Pills */}
      <div className="mobile-level-pills" role="tablist" aria-label="Spell levels">
        <button
          type="button"
          className={`mobile-level-pill ${levelFilter === 'all' ? 'active' : ''}`}
          onClick={() => setLevelFilter('all')}
        >
          All
        </button>
        {levelData.map((d) => (
          <button
            key={d.lvl}
            type="button"
            className={`mobile-level-pill ${levelFilter === d.lvl ? 'active' : ''}`}
            onClick={() => setLevelFilter(d.lvl)}
          >
            <span>L{d.lvl}</span>
            {d.max > 0 && (
              <span style={{ opacity: 0.85, fontSize: '11px' }}>
                {d.remaining}/{d.max}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Quick Search */}
      <input
        type="search"
        className="mobile-search-input"
        placeholder="Search ready spells..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />

      {/* Level Sections */}
      {visibleLevels.map((d) => {
        const isSpentOpen = Boolean(expandedSpent[d.lvl]);
        return (
          <div key={d.lvl} className="mobile-level-section">
            <div className="mobile-level-header">
              <span>{d.lvl === 0 ? 'Cantrips (Level 0)' : `Level ${d.lvl}`}</span>
              <span className="mobile-level-meta">
                DC {10 + d.lvl + profile.casterMod} · {d.remaining}/{d.max} Slots
              </span>
            </div>

            {d.ready.length === 0 && d.spent.length === 0 ? (
              <button
                type="button"
                className="mobile-prepare-empty-btn"
                onClick={onGoPrepare}
              >
                No spells ready — Tap to Prepare
              </button>
            ) : (
              d.ready.map((item, idx) => (
                <MobileSpellCard
                  key={item.id || `${item.spellKey}-${idx}`}
                  pc={pc}
                  item={item}
                  lvl={d.lvl}
                  remainingSlots={d.remaining}
                  hasPrepared={profile.hasPrepared}
                  hasSpontaneous={profile.hasSpontaneous}
                  onSelectSpell={onSelectSpell}
                />
              ))
            )}

            {d.spent.length > 0 && (
              <div style={{ marginTop: '2px' }}>
                <button
                  type="button"
                  className="mobile-secondary-btn"
                  style={{ width: '100%', textAlign: 'left', fontSize: '12px', minHeight: '36px' }}
                  onClick={() =>
                    setExpandedSpent((prev) => ({ ...prev, [d.lvl]: !prev[d.lvl] }))
                  }
                >
                  {isSpentOpen ? '▾' : '▸'} Spent ({d.spent.length})
                </button>

                {isSpentOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '5px' }}>
                    {d.spent.map((p, sIdx) => {
                      const sp = findSpell(pc, p.spellKey || '');
                      return (
                        <div
                          key={p.id || `spent-${sIdx}`}
                          className="mobile-spell-card"
                          style={{ opacity: 0.72, minHeight: '46px' }}
                        >
                          <div className="mobile-spell-card-info">
                            <div className="mobile-spell-card-title" style={{ fontSize: '13.5px' }}>
                              <span style={{ textDecoration: 'line-through' }}>
                                {sp?.name || p.spellKey}
                              </span>
                              {p.isDomain && <span className="mobile-domain-badge">✦ Domain</span>}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="mobile-secondary-btn"
                            style={{ minHeight: '36px', padding: '4px 10px' }}
                            onClick={() => restorePreparedSpell(p.id, d.lvl)}
                          >
                            ↺ Restore
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
