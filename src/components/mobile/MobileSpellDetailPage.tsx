/**
 * @module    MobileSpellDetailPage
 * @summary   Full-page, large-typography spell reader and action view for Mobile Spell Companion.
 * @exports   MobileSpellDetailPage, MobileSpellSelection
 * @reads     pc, selection
 * @stateOps  castPreparedSpell, castSpontaneousSpell, showPrepareSpellDialog
 * @depends   findSpell, CombatRules, getSpellSaveDC, getSpellDomains, grimoireActions
 */

import React, { useEffect, useState } from 'react';
import { findSpell } from '../player/spells/PCSpellbookTab';
import {
  CombatRules,
  checkSpellComponentAvailability,
  getSpellDomains,
  getSpellSaveDC,
  isDomainSpellForPC,
} from '@core/rules.js';
import { getSchoolLabel } from '@core/spells.js';
import { showPrepareSpellDialog } from '@core/ui/components/dialogs.js';
import {
  castPreparedSpell,
  castSpontaneousSpell,
} from '../player/spells/grimoire/grimoireActions';
import type { CasterProfile } from './mobileSpellUtils';
import type { CharClass, Combatant } from '../../types/combat';

export interface MobileSpellSelection {
  spellKey: string;
  lvl?: number;
  prepId?: string;
  isDomain?: boolean;
  isUsed?: boolean;
  remainingSlots?: number;
}

interface MobileSpellDetailPageProps {
  pc: Combatant;
  profile: CasterProfile;
  selection: MobileSpellSelection;
  onBack: () => void;
}

export const MobileSpellDetailPage: React.FC<MobileSpellDetailPageProps> = ({
  pc,
  profile,
  selection,
  onBack,
}) => {
  const [showFullDesc, setShowFullDesc] = useState(false);

  useEffect(() => {
    setShowFullDesc(false);
  }, [selection.spellKey]);

  const sp = findSpell(pc, selection.spellKey);

  if (!sp) {
    return (
      <div className="mobile-detail-page">
        <div className="mobile-detail-topbar">
          <button type="button" className="mobile-detail-back-btn" onClick={onBack}>
            ← Back
          </button>
        </div>
        <div className="mobile-detail-desc">Spell not found ({selection.spellKey}).</div>
      </div>
    );
  }

  const spellId = sp.id || selection.spellKey;
  const effectiveLvl = selection.lvl ?? sp.level ?? 0;
  const isDomain = selection.isDomain ?? isDomainSpellForPC(spellId, pc);
  const school = getSchoolLabel(sp.school || '');
  const dc = getSpellSaveDC(pc, sp, effectiveLvl, isDomain ? 'cleric' : null);

  let bestCL = 0;
  if (Array.isArray(pc.classes)) {
    pc.classes.forEach((cls: CharClass) => {
      const classMatch = (sp.classLevels || []).find((c) => c.class === cls.classType);
      const domainMatch = cls.classType === 'cleric' && isDomain;
      if (classMatch || domainMatch) {
        const cl = CombatRules.getEffectiveCasterLevel(pc, cls.classType, sp);
        if (cl > bestCL) bestCL = cl;
      }
    });
  }

  const spellDomains = getSpellDomains(spellId);
  const compCheck = checkSpellComponentAvailability(pc, spellId, sp);
  const canCastPrepared = Boolean(selection.prepId && !selection.isUsed);
  const canCastSpontaneous =
    !canCastPrepared &&
    profile.hasSpontaneous &&
    (selection.remainingSlots ?? 0) > 0;

  const handlePrimaryAction = () => {
    if (canCastPrepared && selection.prepId) {
      if (castPreparedSpell(pc, selection.prepId)) {
        onBack();
      }
    } else if (canCastSpontaneous) {
      castSpontaneousSpell(pc, selection.spellKey);
      onBack();
    } else if (profile.hasPrepared) {
      showPrepareSpellDialog(pc, spellId, () => {});
    }
  };

  return (
    <div className="mobile-detail-page">
      <div className="mobile-detail-topbar">
        <button type="button" className="mobile-detail-back-btn" onClick={onBack}>
          ← Back
        </button>
        {isDomain && <span className="mobile-domain-badge">✦ Domain Spell</span>}
      </div>

      <div className="mobile-detail-title-box">
        <h2 className="mobile-detail-title">{sp.name}</h2>
        {!compCheck.ready && (
          <div
            style={{
              marginTop: '4px',
              fontSize: '12px',
              fontWeight: 700,
              color: '#b71c1c',
              background: 'rgba(198, 40, 40, 0.1)',
              border: '1px solid rgba(198, 40, 40, 0.35)',
              borderRadius: '4px',
              padding: '4px 8px',
            }}
          >
            ⚠ {compCheck.missingReason}
          </div>
        )}
        <div className="mobile-detail-subtitle">
          <span>
            Level {effectiveLvl} · {school}
          </span>
          {bestCL > 0 && <span>· CL {bestCL}</span>}
          {sp.savingThrow && sp.savingThrow !== 'None' && <span>· Save DC {dc}</span>}
        </div>
      </div>

      <div className="mobile-detail-stats">
        <div className="mobile-detail-stat-row">
          <strong>Casting Time:</strong>
          <span>{sp.castingTime || '1 standard action'}</span>
        </div>
        <div className="mobile-detail-stat-row">
          <strong>Components:</strong>
          <span>{sp.components || 'V, S'}</span>
        </div>
        <div className="mobile-detail-stat-row">
          <strong>Range:</strong>
          <span>{sp.range || 'Touch'}</span>
        </div>
        {typeof sp.targetOrEffectOrArea === 'string' && sp.targetOrEffectOrArea && (
          <div className="mobile-detail-stat-row">
            <strong>Target / Area:</strong>
            <span>{sp.targetOrEffectOrArea}</span>
          </div>
        )}
        <div className="mobile-detail-stat-row">
          <strong>Duration:</strong>
          <span>{sp.duration || 'Instantaneous'}</span>
        </div>
        <div className="mobile-detail-stat-row">
          <strong>Saving Throw:</strong>
          <span>{sp.savingThrow || 'None'}</span>
        </div>
        <div className="mobile-detail-stat-row">
          <strong>Spell Resistance:</strong>
          <span>{sp.spellResistance || 'No'}</span>
        </div>
        {spellDomains.length > 0 && (
          <div className="mobile-detail-stat-row">
            <strong>Domains:</strong>
            <span>{spellDomains.map((d) => `${d.domainName} ${d.level}`).join(', ')}</span>
          </div>
        )}
      </div>

      <div className="mobile-detail-desc">
        {sp.shortDesc && !showFullDesc
          ? sp.shortDesc
          : sp.description || sp.shortDesc || 'No description available.'}
        {sp.shortDesc && sp.description && sp.description !== sp.shortDesc && (
          <div style={{ marginTop: '12px' }}>
            <button
              type="button"
              className="mobile-secondary-btn"
              style={{ width: '100%' }}
              onClick={() => setShowFullDesc((prev) => !prev)}
            >
              {showFullDesc ? 'Hide full description' : 'Show full description'}
            </button>
          </div>
        )}
      </div>

      {(canCastPrepared || canCastSpontaneous || profile.hasPrepared) && (
        <button
          type="button"
          className="mobile-detail-action-btn"
          onClick={handlePrimaryAction}
        >
          {canCastPrepared || canCastSpontaneous
            ? '⚡ Cast Spell'
            : '📝 Prepare Spell'}
        </button>
      )}
    </div>
  );
};
