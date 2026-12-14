/**
 * @module    CombatantRow
 * @summary   Single combatant row in DM screen table: initiative, HP bar, AC triple box, saving throws, damage controls, effects.
 */

import React, { useState } from 'react';
import { CombatState } from '@core/state.js';
import { CombatRules } from '@core/rules.js';
import { isBuffTargetingCombatant } from '@core/models/helpers/modifiers/SpellModifierApplier.js';
import { CompanionRules } from '@core/rules/CompanionRules.js';
import { FamiliarRules } from '@core/rules/FamiliarRules.js';
// @ts-expect-error legacy JS rules module without full TS declarations
import { resolveModifierStacking } from '../../../../js/rules/RulesStacking.js';
import type { ActiveBuff, Combatant, StatModifier, StatValue } from '../../../types/combat';
import { CombatantInput } from './CombatantInput.tsx';

export type CombatantNumericField =
  | StatValue
  | string
  | null
  | undefined
  | {
      base?: number | string;
      modifiers?: StatModifier[];
      getValue?: () => number;
    };

export const getVal = (field: CombatantNumericField): number => {
  if (field === null || field === undefined) return 0;
  if (typeof field === 'number') return field;
  if (typeof field === 'string') {
    const parsed = parseInt(field, 10);
    return isNaN(parsed) ? 0 : parsed;
  }
  if (typeof field.getValue === 'function') {
    return field.getValue();
  }
  if (typeof field === 'object') {
    const base = typeof field.base === 'number' ? field.base : (parseInt(String(field.base ?? 0), 10) || 0);
    const modifiers = Array.isArray(field.modifiers) ? field.modifiers : [];
    const { total } = resolveModifierStacking(modifiers);
    return base + total;
  }
  return 0;
};

export interface CombatantRowProps {
  c: Combatant;
  combatantsList: Combatant[];
}

export const CombatantRow: React.FC<CombatantRowProps> = ({ c, combatantsList }) => {
  const [dmgInput, setDmgInput] = useState('');

  const pct = c.maxHp > 0 ? Math.max(0, Math.min(100, c.hp / c.maxHp * 100)) : 0;
  
  const fillCls = (percentage: number, hp: number) => {
    if (hp <= 0) return 'fill-dead';
    if (percentage > 50) return 'fill-ok';
    if (percentage > 25) return 'fill-warn';
    return 'fill-crit';
  };

  const dotCls = (t: string) => {
    return t === 'p' ? 'dot-p' : t === 'n' ? 'dot-n' : 'dot-e';
  };

  const hpColor = c.hp < 0 ? { color: 'var(--red)' } : {};
  const tempHPObj = Array.isArray(c.conditions) 
    ? c.conditions.find((x): x is import('../../../types/combat').CombatantCondition => typeof x === 'object' && x !== null && x.n === 'Temp-HP')
    : null;
  const tempHP = tempHPObj ? (parseInt(String(tempHPObj.tmpVal ?? 0), 10) || 0) : 0;

  // Class Description for player character
  let classBadge = null;
  if (c.type === 'p' && Array.isArray(c.classes) && c.classes.length > 0) {
    const classStr = c.classes.map(cl => {
      const matched = CombatRules.CLASSES.find((x) => x.key === cl.classType);
      const name = matched ? (matched.name) : cl.classType;
      return `${name} ${cl.level}`;
    }).join(' / ');
    classBadge = (
      <div 
        style={{
          fontSize: '7px', 
          color: 'var(--red)', 
          fontStyle: 'italic', 
          marginTop: '1px', 
          maxWidth: '110px', 
          overflow: 'hidden', 
          textOverflow: 'ellipsis', 
          whiteSpace: 'nowrap', 
          lineHeight: '1'
        }} 
        title={classStr}
      >
        {classStr}
      </div>
    );
  }

  // Active shape badge
  let shapeBadge = null;
  if (c.activeShape && c.activeShape !== 'none') {
    let shapeLabel = c.activeShape;
    if (c.activeShape === 'wolf') shapeLabel = 'Wolf';
    if (c.activeShape === 'bear') shapeLabel = 'Bear';
    if (c.activeShape === 'leopard') shapeLabel = 'Leopard';
    shapeBadge = <span className="dm-effect-badge badge-shape">🐾 Shape: {shapeLabel}</span>;
  }

  // Active buffs badges
  let buffBadges = null;
  if (Array.isArray(c.activeBuffs) && c.activeBuffs.length > 0) {
    buffBadges = c.activeBuffs.map(b => {
      const auraPrefix = (b.sharedWithAllies || (Array.isArray(b.sharedWith) && b.sharedWith.length > 0)) ? '✦ ' : '';
      return (
        <span key={b.id} className="dm-effect-badge badge-buff">
          {auraPrefix}{b.name}{' '}
          <span 
            className="remove-effect-btn" 
            onClick={(e) => {
              e.stopPropagation();
              const state = CombatState.getState();
              const found = state.combatants.find((x: { id?: string }) => x.id === c.id);
              if (found) {
                found.activeBuffs = (found.activeBuffs || []).filter((x: ActiveBuff) => x.id !== b.id);
                CombatState.saveToStorage();
                CombatState.updateMeta('sitzung', state.meta.sitzung);
              }
            }}
            style={{ marginLeft: '3px', cursor: 'pointer' }}
          >
            ✕
          </span>
        </span>
      );
    });
  }

  // Recall companion/familiar buttons
  let recallButton = null;
  if (c.type === 'p') {
    const companionId = `${c.id}-companion`;
    const familiarId = `${c.id}-familiar`;
    const companionExists = combatantsList.some(x => x.id === companionId);
    const familiarExists = combatantsList.some(x => x.id === familiarId);

    if (c.companionType && c.companionType !== 'none' && !companionExists) {
      recallButton = (
        <button 
          className="recall-btn companion-recall-btn" 
          style={{ fontSize: '7px', padding: '1px 3px', marginLeft: '3px', cursor: 'pointer' }} 
          title="Summon animal companion"
          onClick={() => {
            const companionType = c.companionType;
            const level = c.totalLevel || 1;
            const rangerClass = c.classes?.find(cl => cl.classType === 'ranger');
            const druidClass = c.classes?.find(cl => cl.classType === 'druid');
            let companionLevel = level;
            if (rangerClass) {
              companionLevel = Math.max(1, Math.floor(rangerClass.level / 2));
            } else if (druidClass) {
              companionLevel = druidClass.level;
            }

            const companionStats = CompanionRules.getCompanionBaseStats(companionType || '', companionLevel);
            const finalAC = companionStats?.ac || 15;

            CombatState.addCombatant({
              id: companionId,
              name: c.companionName || companionStats?.name || 'Animal Companion',
              type: 'n',
              hp: c.companionHP || companionStats?.maxHP || 10,
              maxHP: c.companionMaxHP || companionStats?.maxHP || 10,
              init: c.init || 0,
              ac: finalAC,
              bw: companionStats?.bw || 30,
              za: getVal(c.za),
              ref: getVal(c.ref),
              wil: getVal(c.wil)
            });
          }}
        >
          🐾 {c.companionName || 'Companion'}
        </button>
      );
    } else if (c.familiarType && c.familiarType !== 'none' && !familiarExists) {
      recallButton = (
        <button 
          className="recall-btn familiar-recall-btn" 
          style={{ fontSize: '7px', padding: '1px 3px', marginLeft: '3px', cursor: 'pointer' }} 
          title="Summon familiar"
          onClick={() => {
            const familiarType = c.familiarType || '';
            const familiarStats = FamiliarRules.getFamiliarBaseStats(familiarType);
            const finalAC = familiarStats?.ac || 15;
            const maxHP = Math.floor(c.maxHp / 2);
            const curHP = c.familiarHP !== undefined ? Math.min(maxHP, c.familiarHP) : maxHP;

            CombatState.addCombatant({
              id: familiarId,
              name: c.familiarName || familiarStats?.name || 'Familiar',
              type: 'n',
              hp: curHP,
              maxHP: maxHP,
              init: c.init || 0,
              ac: finalAC,
              bw: familiarStats?.bw || 30,
              za: getVal(c.za),
              ref: getVal(c.ref),
              wil: getVal(c.wil)
            });
          }}
        >
          🐾 {c.familiarName || 'Familiar'}
        </button>
      );
    }
  }

  // Incoming party/shared aura badges from allies
  const incomingAuraBadges: React.ReactNode[] = [];
  if (Array.isArray(combatantsList)) {
    combatantsList.forEach((other: Combatant) => {
      if (!other || other.id === c.id || !Array.isArray(other.activeBuffs)) return;
      other.activeBuffs.forEach((b) => {
        if (isBuffTargetingCombatant(b, other, c)) {
          incomingAuraBadges.push(
            <span
              key={`aura-${other.id}-${b.id}`}
              className="dm-effect-badge badge-buff"
              style={{ opacity: 0.85, borderStyle: 'dashed' }}
              title={`Active Aura from ${other.name}`}
            >
              ✦ {b.name} ({other.name})
            </span>
          );
        }
      });
    });
  }

  const isCompanionOrFamiliar = c.id.endsWith('-companion') || c.id.endsWith('-familiar');
  const hasEffects = shapeBadge || buffBadges || incomingAuraBadges.length > 0;

  // Damage & Healing actions
  const handleApplyDamage = () => {
    const val = parseInt(dmgInput) || 0;
    if (val > 0) {
      CombatState.applyDamage(c.id, val, false);
      setDmgInput('');
    }
  };

  const handleApplyHealing = () => {
    const val = parseInt(dmgInput) || 0;
    if (val > 0) {
      CombatState.applyDamage(c.id, val, true);
      setDmgInput('');
    }
  };

  const handleApplyTempHP = () => {
    const val = parseInt(dmgInput) || 0;
    if (val > 0) {
      CombatState.applyTempHP(c.id, val);
      setDmgInput('');
    }
  };

  const handleDelete = () => {
    CombatState.removeCombatant(c.id);
  };

  return (
    <div className="crow" id={`crow-${c.id}`}>
      <div className="crow-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', width: '100%', minWidth: 0, boxSizing: 'border-box', paddingLeft: isCompanionOrFamiliar ? '14px' : '0px' }}>
          <div className={`init-dot ${dotCls(c.type)}`} style={{ flexShrink: 0 }} />
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px', width: '100%' }}>
              <CombatantInput 
                value={c.name} 
                onChange={(val) => CombatState.updateCombatantField(c.id, 'name', val)}
                className="cinput char-name-input"
                style={{ flex: 1, minWidth: 0, height: '12px', fontSize: '8.5px', padding: '0 2px' }}
              />
              {recallButton}
            </div>
            {classBadge}
          </div>
        </div>

        <CombatantInput 
          type="number"
          value={c.init}
          onChange={(val) => {
            CombatState.updateCombatantNumber(c.id, 'init', val);
            CombatState.sortCombatants();
          }}
          className="cinput cinput-c char-init-input"
          title="Initiative"
        />

        <div className="hp-wrap">
          <div className="hp-nums">
            <CombatantInput 
              type="number"
              value={c.hp}
              onChange={(val) => CombatState.updateCombatantNumber(c.id, 'hp', val)}
              className="cinput cinput-c hp-cur-in"
              style={hpColor}
              title="Current HP"
            />
            <span className="hp-sep">/</span>
            <span className="hp-max-txt" title="Max HP">{c.maxHp}</span>
            {tempHP > 0 && (
              <span className="hp-temp-txt" style={{ color: '#00b8f0', fontSize: '7.5px', fontWeight: 'bold', marginLeft: '2px' }}>
                (+{tempHP})
              </span>
            )}
          </div>
          <div className="hp-bar-wrap">
            <div className={`hp-bar-fill ${fillCls(pct, c.hp)}`} style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="ac-triple-box" title="AC: Standard / Touch / Flat-footed">
          <div className="ac-sub-box standard">
            <span className="ac-sub-lbl">AC</span>
            <span className="ac-sub-val">{getVal(c.ac)}</span>
          </div>
          <div className="ac-sub-box touch">
            <span className="ac-sub-lbl">Tch</span>
            <span className="ac-sub-val">{getVal(c.acTouch)}</span>
          </div>
          <div className="ac-sub-box flat">
            <span className="ac-sub-lbl">Flat</span>
            <span className="ac-sub-val">{getVal(c.acFlat)}</span>
          </div>
        </div>

        <CombatantInput 
          type="number"
          value={getVal(c.bw)}
          onChange={(val) => CombatState.updateCombatantNumber(c.id, 'bw', val)}
          className="cinput cinput-c char-stat-input"
          title="Speed (ft)"
        />
        <CombatantInput 
          type="number"
          value={getVal(c.za)}
          onChange={(val) => CombatState.updateCombatantNumber(c.id, 'za', val)}
          className="cinput cinput-c char-stat-input"
          title="Fortitude"
        />
        <CombatantInput 
          type="number"
          value={getVal(c.ref)}
          onChange={(val) => CombatState.updateCombatantNumber(c.id, 'ref', val)}
          className="cinput cinput-c char-stat-input"
          title="Reflex"
        />
        <CombatantInput 
          type="number"
          value={getVal(c.wil)}
          onChange={(val) => CombatState.updateCombatantNumber(c.id, 'wil', val)}
          className="cinput cinput-c char-stat-input"
          title="Will"
        />

        <div className="action-col">
          <div className="dmg-row">
            <input 
              type="number" 
              value={dmgInput}
              onChange={(e) => setDmgInput(e.target.value)}
              className="small-in dmg-val-input" 
              placeholder="0" 
              title="Damage value" 
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleApplyDamage();
              }}
            />
            <button className="xbtn xbtn-dmg deal-dmg-btn" onClick={handleApplyDamage}>Damage</button>
            <button className="xbtn xbtn-heal deal-heal-btn" onClick={handleApplyHealing}>Heal</button>
            <button 
              className="xbtn xbtn-temp-hp deal-temp-btn" 
              style={{ background: 'rgba(42,74,138,0.06)', borderColor: '#2a4a8a', color: '#1a2a6a' }}
              onClick={handleApplyTempHP}
            >
              +Temp
            </button>
            <button className="xbtn xbtn-del delete-char-btn no-print" title="Remove" onClick={handleDelete}>✕</button>
          </div>
        </div>
      </div>

      {hasEffects && (
        <div className="crow-effects-row">
          {shapeBadge}
          {buffBadges}
          {incomingAuraBadges}
        </div>
      )}
    </div>
  );
};
