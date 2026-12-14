/**
 * @module    StrikeCardSpecialViews
 * @summary   Visual card renderers for Scout Skirmish, Ninja Sudden Strike, Ranger Favored Enemy, and Dragon Shaman Breath Weapon.
 */

import React from 'react';
import { showCustomAlert } from '@core/ui/components/dialogs.js';
import type { StrikeAttackPreview, StrikeCardBaseProps } from './StrikeCardBasicViews';
import type { Combatant } from '../../../../types/combat';

export const ScoutStrikeCard: React.FC<StrikeCardBaseProps & {
  skirmishDice: number;
  skirmishAC: number;
  stdSkir: StrikeAttackPreview;
  baseDmgDice: string;
}> = ({
  pc,
  w,
  formatMod,
  selectorDropdown,
  handleRollAttack,
  handleRollDamage,
  skirmishDice,
  skirmishAC,
  stdSkir,
  baseDmgDice,
}) => (
  <div
    className="arpg-slot class-ability-slot"
    style={{
      position: 'relative',
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: '88px',
      border: '0.5px solid #8c734b',
      borderRadius: '4px',
      padding: '5px 6px',
      textAlign: 'center',
      background: 'rgba(140, 115, 75, 0.05)',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
      <div style={{ fontSize: '6.5px', color: '#6d5734', fontWeight: 'bold', textTransform: 'uppercase', fontFamily: 'var(--font-title)', opacity: 0.9 }}>
        🏃 Scout Strike
      </div>
      {selectorDropdown}
    </div>
    <div style={{ fontFamily: 'var(--font-title)', fontSize: '9px', fontWeight: 'bold', color: '#6d5734', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', width: '100%' }}>
      Skirmish Attack
    </div>
    <div style={{ fontSize: '7px', color: 'var(--inkm)', lineHeight: 1.1 }}>
      +{skirmishDice}d6 Dmg / +{skirmishAC} AC (10ft+)
    </div>
    <div style={{ display: 'flex', gap: '3px', width: '100%' }}>
      <button
        className="xbtn xbtn-atk"
        disabled={pc.isTotalDefense}
        onClick={(e) => handleRollAttack(w, false, e, { sneakAttack: true, skirmish: true })}
        style={{ flex: 1, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
      >
        ATK {formatMod(stdSkir.atkTotal)}
      </button>
      <button
        className="xbtn xbtn-dmg"
        disabled={pc.isTotalDefense}
        onClick={(e) => handleRollDamage(w, false, e, { sneakAttack: true, skirmish: true })}
        style={{ flex: 1.2, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
        title={`Roll Skirmish Damage (${baseDmgDice}+${skirmishDice}d6 ${formatMod(stdSkir.dmgTotal)})`}
      >
        DMG +{skirmishDice}d6
      </button>
    </div>
  </div>
);

export const NinjaStrikeCard: React.FC<StrikeCardBaseProps & {
  ninjaDice: number;
  stdSud: StrikeAttackPreview;
  baseDmgDice: string;
}> = ({
  pc,
  w,
  formatMod,
  selectorDropdown,
  handleRollAttack,
  handleRollDamage,
  ninjaDice,
  stdSud,
  baseDmgDice,
}) => (
  <div
    className="arpg-slot class-ability-slot"
    style={{
      position: 'relative',
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: '88px',
      border: '0.5px solid #5a6b7c',
      borderRadius: '4px',
      padding: '5px 6px',
      textAlign: 'center',
      background: 'rgba(90, 107, 124, 0.05)',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
      <div style={{ fontSize: '6.5px', color: '#4a5b6c', fontWeight: 'bold', textTransform: 'uppercase', fontFamily: 'var(--font-title)', opacity: 0.9 }}>
        🥷 Ninja Strike
      </div>
      {selectorDropdown}
    </div>
    <div style={{ fontFamily: 'var(--font-title)', fontSize: '9px', fontWeight: 'bold', color: '#4a5b6c', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', width: '100%' }}>
      Sudden Strike
    </div>
    <div style={{ fontSize: '7px', color: 'var(--inkm)', lineHeight: 1.1 }}>
      +{ninjaDice}d6 (Denied Dex)
    </div>
    <div style={{ display: 'flex', gap: '3px', width: '100%' }}>
      <button
        className="xbtn xbtn-atk"
        disabled={pc.isTotalDefense}
        onClick={(e) => handleRollAttack(w, false, e, { sneakAttack: true, suddenStrike: true })}
        style={{ flex: 1, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
      >
        ATK {formatMod(stdSud.atkTotal)}
      </button>
      <button
        className="xbtn xbtn-dmg"
        disabled={pc.isTotalDefense}
        onClick={(e) => handleRollDamage(w, false, e, { sneakAttack: true, suddenStrike: true })}
        style={{ flex: 1.2, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
        title={`Roll Sudden Strike (${baseDmgDice}+${ninjaDice}d6 ${formatMod(stdSud.dmgTotal)})`}
      >
        DMG +{ninjaDice}d6
      </button>
    </div>
  </div>
);

export const RangerStrikeCard: React.FC<StrikeCardBaseProps & {
  hasDistractingAttack: boolean;
  favoredEnemyBonus: number;
  stdFE: StrikeAttackPreview;
}> = ({
  pc,
  w,
  formatMod,
  selectorDropdown,
  handleRollAttack,
  handleRollDamage,
  hasDistractingAttack,
  favoredEnemyBonus,
  stdFE,
}) => {
  const baseDmgDice = typeof pc.getWeaponDamageDice === 'function' ? pc.getWeaponDamageDice(w) : w.damage || '1w6';
  const activeTarget = pc.activeFavoredEnemyTarget || (Array.isArray(pc.favoredEnemies) && pc.favoredEnemies[0]?.type) || pc.favoredEnemy || 'Enemy';

  return (
    <div
      className="arpg-slot class-ability-slot"
      style={{
        position: 'relative',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: '88px',
        border: '1px solid #4a6274',
        borderRadius: '4px',
        padding: '5px 6px',
        textAlign: 'center',
        background: 'rgba(74, 98, 116, 0.08)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <div style={{ fontSize: '6.5px', color: '#4a6274', fontWeight: 'bold', textTransform: 'uppercase', fontFamily: 'var(--font-title)', opacity: 0.9 }}>
          {hasDistractingAttack ? '⚡ ACF Ranger' : '🏹 Ranger'}
        </div>
        {selectorDropdown}
      </div>
      <div style={{ fontFamily: 'var(--font-title)', fontSize: '9.5px', fontWeight: 'bold', color: '#4a6274', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', width: '100%' }}>
        Favored Enemy
      </div>
      <div style={{ fontSize: '7px', color: 'var(--inkm)', lineHeight: 1.1 }}>
        +{favoredEnemyBonus} Damage {hasDistractingAttack ? '(Flanks)' : `vs ${activeTarget}`}
      </div>
      <div style={{ display: 'flex', gap: '3px', width: '100%' }}>
        <button
          className="xbtn xbtn-atk"
          disabled={pc.isTotalDefense}
          onClick={(e) => handleRollAttack(w, false, e, { favoredEnemy: true, targetCreatureType: activeTarget })}
          style={{ flex: 1, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
          title={`Roll Attack (${formatMod(stdFE.atkTotal)})`}
        >
          ATK {formatMod(stdFE.atkTotal)}
        </button>
        <button
          className="xbtn xbtn-dmg"
          disabled={pc.isTotalDefense}
          onClick={(e) => handleRollDamage(w, false, e, { favoredEnemy: true, targetCreatureType: activeTarget })}
          style={{ flex: 1.2, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
          title={`Roll Favored Enemy Damage (${baseDmgDice} ${formatMod(stdFE.dmgTotal)})`}
        >
          DMG {formatMod(stdFE.dmgTotal)}
        </button>
      </div>
    </div>
  );
};

export const DragonBreathStrikeCard: React.FC<{
  pc: Combatant;
  selectorDropdown?: React.ReactNode;
  totem?: { name?: string; shape?: string; energy?: string; breathName?: string };
  breathDice: string;
  breathDC: number;
  rangeText: string;
}> = ({
  pc: _pc,
  selectorDropdown,
  totem,
  breathDice,
  breathDC,
  rangeText,
}) => {
  const energyUpper = totem?.energy ? totem.energy.toUpperCase() : 'FIRE';
  const shapeText = totem?.shape === 'cone' ? 'Cone' : 'Line';

  const handleShowBreathInfo = (e: React.MouseEvent) => {
    e.stopPropagation();
    const msg = `<div style="text-align:center; line-height:1.5;">
      <div style="font-size:20px; font-weight:bold; color:var(--red); margin-bottom:6px;">${breathDice} ${energyUpper}</div>
      <div><strong>Saving Throw:</strong> Reflex DC <strong>${breathDC}</strong> (Half)</div>
      <div><strong>Area:</strong> ${rangeText} (${shapeText})</div>
      <div style="margin-top:8px; font-size:11px; color:var(--inkm);">Recharge: <strong>1d4 rounds</strong> (roll at the table)</div>
    </div>`;
    showCustomAlert(`${totem?.name || 'Dragon Shaman'} Breath Weapon`, msg, 'Got it', '🔥');
  };

  return (
    <div
      className="arpg-slot class-ability-slot rarity-epic"
      style={{
        position: 'relative',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: '88px',
        border: '1px solid var(--red)',
        borderRadius: '4px',
        padding: '5px 6px',
        textAlign: 'center',
        background: 'rgba(139, 26, 26, 0.08)',
        boxShadow: '0 0 8px rgba(139, 26, 26, 0.2)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <div style={{ fontSize: '6.5px', color: 'var(--red)', fontWeight: 'bold', textTransform: 'uppercase', fontFamily: 'var(--font-title)', opacity: 0.9 }}>
          Breath Strike
        </div>
        {selectorDropdown}
      </div>
      <div
        style={{
          fontFamily: 'var(--font-title)',
          fontSize: '9.5px',
          fontWeight: 'bold',
          color: 'var(--red)',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          textOverflow: 'ellipsis',
          width: '100%',
        }}
        title={`${totem?.name || 'Dragon Shaman'} Breath Weapon`}
      >
        {totem?.breathName || 'Dragon\'s Breath'}
      </div>
      <div style={{ fontSize: '7px', color: 'var(--inkm)', lineHeight: 1.1 }}>
        DC {breathDC} Ref • {rangeText}
      </div>

      <div style={{ width: '100%' }}>
        <button
          className="xbtn xbtn-dmg"
          onClick={handleShowBreathInfo}
          style={{ width: '100%', padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
          title={`Atemwaffe Details (${breathDice} ${energyUpper}, DC ${breathDC})`}
        >
          BREATH {breathDice} {energyUpper}
        </button>
      </div>
    </div>
  );
};
