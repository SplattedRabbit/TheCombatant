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
import { useRulebooks } from '../../context/RulebookContext';

interface MobileSpellCompendiumTabProps {
  pc: Combatant;
  profile: CasterProfile;
  onSelectSpell: (selection: MobileSpellSelection) => void;
}

const COMPENDIUM_CLASSES: { key: string; label: string; minLvl: number; maxLvl: number }[] = [
  { key: 'all', label: 'All Classes', minLvl: 0, maxLvl: 9 },
  { key: 'cleric', label: 'Cleric', minLvl: 0, maxLvl: 9 },
  { key: 'wizard', label: 'Wizard', minLvl: 0, maxLvl: 9 },
  { key: 'sorcerer', label: 'Sorcerer', minLvl: 0, maxLvl: 9 },
  { key: 'druid', label: 'Druid', minLvl: 0, maxLvl: 9 },
  { key: 'bard', label: 'Bard', minLvl: 0, maxLvl: 6 },
  { key: 'paladin', label: 'Paladin', minLvl: 1, maxLvl: 4 },
  { key: 'ranger', label: 'Ranger', minLvl: 1, maxLvl: 4 },
  { key: 'duskblade', label: 'Duskblade', minLvl: 0, maxLvl: 5 },
  { key: 'beguiler', label: 'Beguiler', minLvl: 0, maxLvl: 9 },
  { key: 'assassin', label: 'Assassin', minLvl: 1, maxLvl: 4 },
];

function getSpellLevelForClass(spell: SpellDefinition, classKey: string): number | null {
  if (!Array.isArray(spell.classLevels)) return null;
  const entry = spell.classLevels.find((c) => c.class === classKey);
  return entry ? entry.level : null;
}

export const MobileSpellCompendiumTab: React.FC<MobileSpellCompendiumTabProps> = ({
  pc,
  profile,
  onSelectSpell,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const { isSourceAllowed } = useRulebooks();
  const [levelFilter, setLevelFilter] = useState<'all' | number>('all');
  const [showAllSpells, setShowAllSpells] = useState(false);
  const [classFilter, setClassFilter] = useState<string>('all');
  const [limit, setLimit] = useState(40);

  const eligibleLevels = useMemo(() => {
    if (showAllSpells || !profile.hasCasterClass) {
      const clsCfg = COMPENDIUM_CLASSES.find((c) => c.key === classFilter) || COMPENDIUM_CLASSES[0];
      const levels: number[] = [];
      for (let i = clsCfg.minLvl; i <= clsCfg.maxLvl; i++) levels.push(i);
      return levels;
    }
    return getEligibleSpellLevelsForPC(pc);
  }, [pc, showAllSpells, profile.hasCasterClass, classFilter]);
  const allSpells = useMemo(
    () => getAllCompendiumSpells(pc) as SpellDefinition[],
    [pc]
  );

  const filteredSpells = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const useClassFilter = showAllSpells && classFilter !== 'all';

    const list = allSpells.filter((s) => {
      if (!isSourceAllowed(s.source)) return false;
      if (!showAllSpells && profile.hasCasterClass && !isSpellEligibleForPC(s, pc)) return false;

      let effectiveLvl = s.level ?? 0;
      if (useClassFilter) {
        const clsLvl = getSpellLevelForClass(s, classFilter);
        if (clsLvl === null) return false;
        effectiveLvl = clsLvl;
      }

      if (levelFilter !== 'all' && effectiveLvl !== levelFilter) return false;
      if (q) {
        const nameMatch = (s.name || '').toLowerCase().includes(q);
        const schoolMatch = (s.school || '').toLowerCase().includes(q);
        if (!nameMatch && !schoolMatch) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const lvlA = useClassFilter ? (getSpellLevelForClass(a, classFilter) ?? a.level ?? 0) : (a.level ?? 0);
      const lvlB = useClassFilter ? (getSpellLevelForClass(b, classFilter) ?? b.level ?? 0) : (b.level ?? 0);
      if (lvlA !== lvlB) return lvlA - lvlB;
      return (a.name || '').localeCompare(b.name || '');
    });
    return list;
  }, [allSpells, showAllSpells, classFilter, profile.hasCasterClass, pc, levelFilter, searchQuery, isSourceAllowed]);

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
              setClassFilter('all');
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
              setLevelFilter('all');
              setLimit(40);
            }}
          >
            🌐 All Spells
          </button>
        </div>
      )}

      {(showAllSpells || !profile.hasCasterClass) && (
        <select
          aria-label="Filter compendium by class"
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setLevelFilter('all');
            setLimit(40);
          }}
          style={{
            width: '100%',
            minHeight: '40px',
            padding: '6px 10px',
            fontFamily: 'var(--font-body)',
            fontSize: '14.5px',
            borderRadius: '6px',
            border: '1px solid var(--pb)',
            background: '#fdf6e2',
            color: 'var(--ink)',
          }}
        >
          {COMPENDIUM_CLASSES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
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
          const activeClassCfg =
            showAllSpells && classFilter !== 'all'
              ? COMPENDIUM_CLASSES.find((c) => c.key === classFilter)
              : undefined;
          const displayLvl =
            activeClassCfg
              ? (getSpellLevelForClass(sp, activeClassCfg.key) ?? sp.level ?? 0)
              : (sp.level ?? 0);

          return (
            <div key={spellKey} className={`mobile-spell-card ${isDomain ? 'is-domain' : ''}`}>
              <div
                className="mobile-spell-card-info"
                role="button"
                tabIndex={0}
                onClick={() =>
                  onSelectSpell({
                    spellKey,
                    lvl: displayLvl,
                    isDomain,
                  })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSpell({
                      spellKey,
                      lvl: displayLvl,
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
                  {activeClassCfg ? `${activeClassCfg.label} ${displayLvl}` : `L${displayLvl}`} · {getSchoolLabel(sp.school || '')}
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
