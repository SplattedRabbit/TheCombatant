/**
 * @module    MobilePrepareTab
 * @summary   Touch-friendly spell preparation and template management for Mobile Spell Companion.
 * @exports   MobilePrepareTab
 * @reads     pc.preparedSpells, pc.spellSlots, pc.spellTemplates
 * @stateOps  unprepareSpell, openPrepareSlotDialog, saveCurrentTemplate, loadTemplate, handleSlotBubbleToggle
 * @depends   grimoireActions, findSpell, SpellSlotCalculator, CasterProfile
 */

import React, { useMemo } from 'react';
import { findSpell } from '../player/spells/PCSpellbookTab';
import { SpellSlotCalculator } from '@core/rules/SpellSlotCalculator.js';
import {
  handleSlotBubbleToggle,
  loadTemplate,
  openPrepareSlotDialog,
  saveCurrentTemplate,
  unprepareSpell,
} from '../player/spells/grimoire/grimoireActions';
import type { CasterProfile } from './mobileSpellUtils';
import type { MobileSpellSelection } from './MobileSpellDetailPage';
import type { Combatant, PreparedSpell } from '../../types/combat';

interface MobilePrepareTabProps {
  pc: Combatant;
  profile: CasterProfile;
  onOpenSpells: () => void;
  onSelectSpell: (selection: MobileSpellSelection) => void;
}

export const MobilePrepareTab: React.FC<MobilePrepareTabProps> = ({
  pc,
  profile,
  onOpenSpells,
  onSelectSpell,
}) => {
  const preparedSpells: PreparedSpell[] = useMemo(
    () => (Array.isArray(pc.preparedSpells) ? pc.preparedSpells : []),
    [pc.preparedSpells]
  );

  const templateNames = useMemo(
    () => Object.keys(pc.spellTemplates || {}),
    [pc.spellTemplates]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {/* Template Bar for Prepared Casters */}
      {profile.hasPrepared && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 10px',
            background: 'rgba(200, 169, 110, 0.14)',
            border: '1px solid var(--pb)',
            borderRadius: '6px',
          }}
        >
          <select
            aria-label="Load spell template"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                loadTemplate(e.target.value);
                e.target.value = '';
              }
            }}
            style={{
              flex: 1,
              minHeight: '38px',
              padding: '4px 8px',
              fontFamily: 'var(--font-body)',
              fontSize: '13px',
              borderRadius: '5px',
              border: '1px solid var(--pb)',
              background: '#fdf6e2',
              color: 'var(--ink)',
            }}
          >
            <option value="" disabled>
              {templateNames.length > 0 ? 'Apply Template...' : 'No saved templates'}
            </option>
            {templateNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="mobile-secondary-btn"
            style={{ minHeight: '38px' }}
            onClick={() => saveCurrentTemplate(pc)}
          >
            💾 Save
          </button>
        </div>
      )}

      {/* Level Groups */}
      {profile.allLevels.map((lvl) => {
        const max = pc.spellSlots?.[lvl]?.max || 0;
        const used = pc.spellSlots?.[lvl]?.used || 0;

        if (!profile.hasPrepared && profile.hasSpontaneous) {
          if (max <= 0) return null;
          return (
            <div key={lvl} className="mobile-level-section">
              <div className="mobile-level-header">
                <span>{lvl === 0 ? 'Cantrips (Level 0)' : `Level ${lvl}`}</span>
                <span className="mobile-level-meta">
                  {Math.max(0, max - used)}/{max} Remaining
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '4px 2px' }}>
                {Array.from({ length: max }).map((_, idx) => {
                  const bubbleIdx = idx + 1;
                  const isSpent = bubbleIdx <= used;
                  return (
                    <button
                      key={bubbleIdx}
                      type="button"
                      className={isSpent ? 'mobile-secondary-btn' : 'mobile-cast-btn'}
                      style={{ minWidth: '42px', minHeight: '42px', padding: '4px' }}
                      onClick={() => handleSlotBubbleToggle(pc, lvl, bubbleIdx)}
                      aria-label={`Toggle level ${lvl} slot ${bubbleIdx}`}
                    >
                      {isSpent ? '✕' : '●'}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }

        const prepsAtLvl = preparedSpells.filter((p) => {
          if (p.preparedLevel !== undefined && p.preparedLevel === lvl) return true;
          const sp = findSpell(pc, p.spellKey || p.id);
          if (!sp) return false;
          return SpellSlotCalculator.getAdjustedSpellLevel(sp, p.metamagic || [], pc) === lvl;
        });

        const regularCount = prepsAtLvl.filter((p) => !p.isDomain).length;
        const emptySlots = Math.max(0, max - regularCount);

        return (
          <div key={lvl} className="mobile-level-section">
            <div className="mobile-level-header">
              <span>{lvl === 0 ? 'Cantrips (Level 0)' : `Level ${lvl}`}</span>
              <span className="mobile-level-meta">
                {regularCount}/{max} Prepared
              </span>
            </div>

            {prepsAtLvl.map((p, idx) => {
              const sp = findSpell(pc, p.spellKey || '');
              return (
                <div
                  key={p.id || `prep-${idx}`}
                  className={`mobile-spell-card ${p.isDomain ? 'is-domain' : ''}`}
                  style={{ minHeight: '48px', opacity: p.isUsed ? 0.65 : 1 }}
                >
                  <div
                    className="mobile-spell-card-info"
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      onSelectSpell({
                        spellKey: p.spellKey || '',
                        lvl,
                        prepId: p.id,
                        isDomain: Boolean(p.isDomain),
                        isUsed: Boolean(p.isUsed),
                      })
                    }
                  >
                    <div className="mobile-spell-card-title" style={{ fontSize: '14px' }}>
                      <span style={{ textDecoration: p.isUsed ? 'line-through' : 'none' }}>
                        {sp?.name || p.spellKey}
                      </span>
                      {p.isDomain && <span className="mobile-domain-badge">✦ Domain</span>}
                    </div>
                    {sp?.shortDesc && (
                      <div className="mobile-spell-card-short">{sp.shortDesc}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="mobile-secondary-btn"
                    style={{ minHeight: '38px', padding: '4px 10px' }}
                    onClick={() => unprepareSpell(p.id)}
                    aria-label={`Remove ${sp?.name || p.spellKey}`}
                  >
                    ✕
                  </button>
                </div>
              );
            })}

            {emptySlots > 0 && (
              <button
                type="button"
                className="mobile-prepare-empty-btn"
                onClick={() => openPrepareSlotDialog(pc, lvl, onOpenSpells)}
              >
                + Prepare Level {lvl} Spell ({emptySlots} open)
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};
