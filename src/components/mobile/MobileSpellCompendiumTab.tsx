/**
 * @module    MobileSpellCompendiumTab
 * @summary   Touch-friendly spell lookup & prepare/learn browser for Mobile Spell Companion.
 * @exports   MobileSpellCompendiumTab
 * @reads     pc.classes, pc.learnedSpells, pc.customSpells
 * @stateOps  showPrepareSpellDialog, CombatState.updatePCBatch
 * @depends   @core/rules.js, @core/spells.js, @core/ui/components/dialogs.js
 */

import React, { useMemo, useState } from 'react';
import {
  getAllCompendiumSpells,
  getEligibleSpellLevelsForPC,
  isDomainSpellForPC,
  isSpellEligibleForPC,
} from '@core/rules.js';
import { getSchoolLabel } from '@core/spells.js';
import { showPrepareSpellDialog } from '@core/ui/components/dialogs.js';
import type { CasterProfile } from './mobileSpellUtils';
import type { MobileSpellSelection } from './MobileSpellDetailPage';
import type { Combatant, SpellDefinition } from '../../types/combat';

interface MobileSpellCompendiumTabProps {
  pc: Combatant;
  profile: CasterProfile;
  onSelectSpell: (selection: MobileSpellSelection) => void;
}

export const MobileSpellCompendiumTab: React.FC<MobileSpellCompendiumTabProps> = ({
  pc,
  profile,
  onSelectSpell,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | number>('all');
  const [showAllSpells, setShowAllSpells] = useState(false);
  const [limit, setLimit] = useState(40);

  const eligibleLevels = useMemo(() => {
    if (showAllSpells || !profile.hasCasterClass) {
      return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    }
    return getEligibleSpellLevelsForPC(pc);
  }, [pc, showAllSpells, profile.hasCasterClass]);
  const allSpells = useMemo(
    () => getAllCompendiumSpells(pc) as SpellDefinition[],
    [pc]
  );

  const filteredSpells = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allSpells.filter((s) => {
      if (!showAllSpells && profile.hasCasterClass && !isSpellEligibleForPC(s, pc)) return false;
      if (levelFilter !== 'all' && s.level !== levelFilter) return false;
      if (q) {
        const nameMatch = (s.name || '').toLowerCase().includes(q);
        const schoolMatch = (s.school || '').toLowerCase().includes(q);
        if (!nameMatch && !schoolMatch) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if ((a.level ?? 0) !== (b.level ?? 0)) return (a.level ?? 0) - (b.level ?? 0);
      return (a.name || '').localeCompare(b.name || '');
    });
    return list;
  }, [allSpells, showAllSpells, profile.hasCasterClass, pc, levelFilter, searchQuery]);

  const visibleSpells = filteredSpells.slice(0, limit);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <input
        type="search"
        className="mobile-search-input"
        placeholder={
          showAllSpells
            ? 'Search full compendium (all classes)...'
            : 'Search your class spells...'
        }
        value={searchQuery}
        onChange={(e) => {
          setSearchQuery(e.target.value);
          setLimit(40);
        }}
      />

      {profile.hasCasterClass && (
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            className={`mobile-level-pill ${!showAllSpells ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => {
              setShowAllSpells(false);
              setLevelFilter('all');
              setLimit(40);
            }}
          >
            ✨ My Class
          </button>
          <button
            type="button"
            className={`mobile-level-pill ${showAllSpells ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => {
              setShowAllSpells(true);
              setLimit(40);
            }}
          >
            🌐 All Spells
          </button>
        </div>
      )}

      <div className="mobile-level-pills">
        <button
          type="button"
          className={`mobile-level-pill ${levelFilter === 'all' ? 'active' : ''}`}
          onClick={() => setLevelFilter('all')}
        >
          All
        </button>
        {eligibleLevels.map((lvl) => (
          <button
            key={lvl}
            type="button"
            className={`mobile-level-pill ${levelFilter === lvl ? 'active' : ''}`}
            onClick={() => setLevelFilter(lvl)}
          >
            L{lvl}
          </button>
        ))}
      </div>

      {visibleSpells.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--inkm)', fontSize: '13.5px' }}>
          No matching spells found.
        </div>
      ) : (
        visibleSpells.map((sp, idx) => {
          const spellKey = sp.id || sp.name || `spell-${idx}`;
          const isDomain = isDomainSpellForPC(spellKey, pc);
          const isEligible = !profile.hasCasterClass || isSpellEligibleForPC(sp, pc);
          return (
            <div key={spellKey} className={`mobile-spell-card ${isDomain ? 'is-domain' : ''}`}>
              <div
                className="mobile-spell-card-info"
                role="button"
                tabIndex={0}
                onClick={() =>
                  onSelectSpell({
                    spellKey,
                    lvl: sp.level ?? 0,
                    isDomain,
                  })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSpell({
                      spellKey,
                      lvl: sp.level ?? 0,
                      isDomain,
                    });
                  }
                }}
              >
                <div className="mobile-spell-card-title">
                  <span>{sp.name}</span>
                  {isDomain && <span className="mobile-domain-badge">✦ Domain</span>}
                </div>
                <div className="mobile-spell-card-meta">
                  L{sp.level ?? 0} · {getSchoolLabel(sp.school || '')}
                  {sp.castingTime ? ` · ${sp.castingTime}` : ''}
                </div>
              </div>

              {profile.hasPrepared && isEligible && (
                <button
                  type="button"
                  className="mobile-secondary-btn"
                  onClick={() => showPrepareSpellDialog(pc, spellKey, () => {})}
                >
                  + Prep
                </button>
              )}
            </div>
          );
        })
      )}

      {filteredSpells.length > limit && (
        <button
          type="button"
          className="mobile-secondary-btn"
          style={{ width: '100%' }}
          onClick={() => setLimit((prev) => prev + 40)}
        >
          Show More ({filteredSpells.length - limit} remaining)
        </button>
      )}
    </div>
  );
};
