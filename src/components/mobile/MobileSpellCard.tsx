/**
 * @module    MobileSpellCard
 * @summary   Touch-friendly spell card for Mobile Cast view with RAW details tap and 1-tap Cast button.
 * @exports   MobileSpellCard
 * @reads     pc, item, lvl, remainingSlots
 * @stateOps  castPreparedSpell, castSpontaneousSpell
 * @depends   findSpell, showSpellDetailsDialog, getSpellSaveDC, grimoireActions
 */

import React from 'react';
import { findSpell } from '../player/spells/PCSpellbookTab';
import { getSpellSaveDC } from '@core/rules.js';
import { getSchoolLabel } from '@core/spells.js';
import {
  castPreparedSpell,
  castSpontaneousSpell,
} from '../player/spells/grimoire/grimoireActions';
import type { GrimoireSpellItem } from '../player/spells/grimoire/GrimoireSpellRow';
import type { MobileSpellSelection } from './MobileSpellDetailPage';
import type { Combatant } from '../../types/combat';

interface MobileSpellCardProps {
  pc: Combatant;
  item: GrimoireSpellItem;
  lvl: number;
  remainingSlots: number;
  hasPrepared: boolean;
  hasSpontaneous: boolean;
  onSelectSpell: (selection: MobileSpellSelection) => void;
}

export const MobileSpellCard: React.FC<MobileSpellCardProps> = ({
  pc,
  item,
  lvl,
  remainingSlots,
  hasPrepared,
  hasSpontaneous,
  onSelectSpell,
}) => {
  const sp = findSpell(pc, item.spellKey || item.id || '');
  if (!sp) return null;

  const isDomain = Boolean(item.isDomain);
  const preferredClass =
    typeof item.casterClass === 'string'
      ? item.casterClass
      : typeof item.classKey === 'string'
      ? item.classKey
      : isDomain
      ? 'cleric'
      : null;

  const dc = getSpellSaveDC(pc, sp, sp.level ?? lvl, preferredClass);
  const school = getSchoolLabel(sp.school || item.school || '');
  const metaParts = [school];
  if (sp.castingTime) metaParts.push(sp.castingTime);
  if (sp.range) metaParts.push(sp.range);
  if (sp.savingThrow && sp.savingThrow !== 'None') metaParts.push(`DC ${dc}`);

  const canCastPrepared = hasPrepared && Boolean(item.id);
  const canCastSpontaneous = !canCastPrepared && hasSpontaneous && remainingSlots > 0;

  const handleCast = () => {
    if (canCastPrepared && item.id) {
      castPreparedSpell(pc, item.id);
    } else if (hasSpontaneous) {
      castSpontaneousSpell(pc, item.spellKey || sp.id || '');
    }
  };

  const openDetail = () => {
    onSelectSpell({
      spellKey: item.spellKey || sp.id || '',
      lvl,
      prepId: item.id,
      isDomain,
      isUsed: Boolean(item.isUsed),
      remainingSlots,
    });
  };

  return (
    <div className={`mobile-spell-card ${isDomain ? 'is-domain' : ''}`}>
      <div
        className="mobile-spell-card-info"
        role="button"
        tabIndex={0}
        onClick={openDetail}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openDetail();
          }
        }}
      >
        <div className="mobile-spell-card-title">
          <span>{sp.name || item.spellKey}</span>
          {isDomain && <span className="mobile-domain-badge">✦ Domain</span>}
          {Array.isArray(item.metamagic) && item.metamagic.length > 0 && (
            <span className="mobile-domain-badge">+{item.metamagic.length} MM</span>
          )}
        </div>
        <div className="mobile-spell-card-meta">{metaParts.filter(Boolean).join(' · ')}</div>
        {sp.shortDesc && (
          <div className="mobile-spell-card-short">{sp.shortDesc}</div>
        )}
      </div>

      <button
        type="button"
        className="mobile-cast-btn"
        disabled={!canCastPrepared && !canCastSpontaneous}
        onClick={handleCast}
      >
        Cast
      </button>
    </div>
  );
};
