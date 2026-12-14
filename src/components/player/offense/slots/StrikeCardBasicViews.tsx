/**
 * @module    StrikeCardBasicViews
 * @summary   Visual card renderers for Smite, Sneak/Sudden Strike, and Duskblade Arcane Channeling.
 */

import React from 'react';
import type { Combatant, Weapon } from '../../../../types/combat';
import type { AttackDialogOptions } from '../../../dialogs/AttackChoiceDialog';

export interface StrikeAttackPreview {
  atkTotal: number;
  dmgTotal: number;
  damageDice?: string;
  [key: string]: unknown;
}

export interface StrikeCardBaseProps {
  pc: Combatant;
  w: Weapon;
  formatMod: (val: number) => string;
  selectorDropdown?: React.ReactNode;
  handleRollAttack: (w: Weapon | null, isOffhand: boolean, e: React.MouseEvent, customOptions?: AttackDialogOptions) => void;
  handleRollDamage: (w: Weapon | null, isOffhand: boolean, e: React.MouseEvent, customOptions?: AttackDialogOptions) => void;
}

export const SmiteStrikeCard: React.FC<StrikeCardBaseProps & {
  smiteTitle: string;
  hasChargingSmite?: boolean;
  stdSmite: StrikeAttackPreview;
  chaMod: number;
  smiteDmgText: string;
  smiteMax: number;
  smiteUsed: number;
  smiteSource?: 'paladin' | 'inquisitor';
}> = ({
  pc,
  w,
  formatMod,
  selectorDropdown,
  handleRollAttack,
  handleRollDamage,
  smiteTitle,
  hasChargingSmite = false,
  stdSmite,
  chaMod,
  smiteDmgText,
  smiteMax,
  smiteUsed,
  smiteSource,
}) => (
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
        {hasChargingSmite ? '⚡ ACF Strike' : '🌟 Class Strike'}
      </div>
      {selectorDropdown}
    </div>
    <div style={{ fontFamily: 'var(--font-title)', fontSize: '9.5px', fontWeight: 'bold', color: 'var(--red)', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', width: '100%' }} title={smiteTitle}>
      {smiteTitle}
    </div>
    <div style={{ fontSize: '7px', color: 'var(--inkm)', lineHeight: 1.1 }}>
      +{Math.max(0, chaMod)} Atk / {smiteDmgText} Dmg
    </div>

    {/* Charge Bubbles */}
    <div style={{ display: 'flex', gap: '2px', margin: '1px 0' }}>
      {Array.from({ length: Math.min(6, smiteMax) }).map((_, i) => (
        <span
          key={i}
          style={{
            display: 'inline-block',
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            border: '1px solid var(--red)',
            background: i < smiteUsed ? 'var(--red)' : 'transparent',
          }}
          title={i < smiteUsed ? 'Expended' : 'Ready'}
        />
      ))}
    </div>

    <div style={{ display: 'flex', gap: '3px', width: '100%' }}>
      <button
        className="xbtn xbtn-atk"
        disabled={pc.isTotalDefense}
        onClick={(e) => handleRollAttack(w, false, e, { smite: true, smiteSource })}
        style={{ flex: 1, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
        title={`Roll Smite Attack (${formatMod(stdSmite.atkTotal)})`}
      >
        ATK {formatMod(stdSmite.atkTotal)}
      </button>
      <button
        className="xbtn xbtn-dmg"
        disabled={pc.isTotalDefense}
        onClick={(e) => handleRollDamage(w, false, e, { smite: true, smiteSource })}
        style={{ flex: 1, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
        title={`Roll Smite Damage (${stdSmite.damageDice} ${formatMod(stdSmite.dmgTotal)})`}
      >
        DMG {formatMod(stdSmite.dmgTotal)}
      </button>
    </div>
  </div>
);

export const SneakStrikeCard: React.FC<StrikeCardBaseProps & {
  sneakAttackDice: number;
  stdSneak: StrikeAttackPreview;
  baseDmgDice: string;
  cardTitle?: string;
  categoryLabel?: string;
  badgeLabel?: string;
}> = ({
  pc,
  w,
  formatMod,
  selectorDropdown,
  handleRollAttack,
  handleRollDamage,
  sneakAttackDice,
  stdSneak,
  baseDmgDice,
  cardTitle,
  categoryLabel,
  badgeLabel,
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
      border: '0.5px solid #5a8a54',
      borderRadius: '4px',
      padding: '5px 6px',
      textAlign: 'center',
      background: 'rgba(70, 105, 65, 0.04)',
      boxShadow: '0 0 6px rgba(70, 105, 65, 0.15)',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
      <div style={{ fontSize: '6.5px', color: '#3b5e38', fontWeight: 'bold', textTransform: 'uppercase', fontFamily: 'var(--font-title)', opacity: 0.9 }}>
        {categoryLabel || '🗡️ Class Strike'}
      </div>
      {selectorDropdown}
    </div>
    <div style={{ fontFamily: 'var(--font-title)', fontSize: '9.5px', fontWeight: 'bold', color: 'var(--red)', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', width: '100%' }}>
      {cardTitle || 'Sneak Attack'}
    </div>
    <div style={{ fontSize: '7px', color: 'var(--inkm)', lineHeight: 1.1 }}>
      +{sneakAttackDice}d6 (Flank / Denied Dex)
    </div>
    <div style={{ fontSize: '6.5px', color: '#3b5e38', fontStyle: 'italic' }}>
      {badgeLabel || 'Precision Strike'}
    </div>
    <div style={{ display: 'flex', gap: '3px', width: '100%' }}>
      <button
        className="xbtn xbtn-atk"
        disabled={pc.isTotalDefense}
        onClick={(e) => handleRollAttack(w, false, e, { sneakAttack: true })}
        style={{ flex: 1, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
        title={`Roll ${cardTitle || 'Sneak Attack'} (${formatMod(stdSneak.atkTotal)})`}
      >
        ATK {formatMod(stdSneak.atkTotal)}
      </button>
      <button
        className="xbtn xbtn-dmg"
        disabled={pc.isTotalDefense}
        onClick={(e) => handleRollDamage(w, false, e, { sneakAttack: true })}
        style={{ flex: 1.2, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
        title={`Roll ${cardTitle || 'Sneak'} Damage (${baseDmgDice}+${sneakAttackDice}d6 ${formatMod(stdSneak.dmgTotal)})`}
      >
        DMG +{sneakAttackDice}d6
      </button>
    </div>
  </div>
);

export const DuskbladeStrikeCard: React.FC<StrikeCardBaseProps & { stdDusk: StrikeAttackPreview }> = ({
  pc,
  w,
  formatMod,
  selectorDropdown,
  handleRollAttack,
  handleRollDamage,
  stdDusk,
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
      border: '0.5px solid #8e44ad',
      borderRadius: '4px',
      padding: '5px 6px',
      textAlign: 'center',
      background: 'rgba(142, 68, 173, 0.05)',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
      <div style={{ fontSize: '6.5px', color: '#8e44ad', fontWeight: 'bold', textTransform: 'uppercase', fontFamily: 'var(--font-title)', opacity: 0.9 }}>
        ⚡ Duskblade Strike
      </div>
      {selectorDropdown}
    </div>
    <div style={{ fontFamily: 'var(--font-title)', fontSize: '9px', fontWeight: 'bold', color: '#8e44ad', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', width: '100%' }}>
      Arcane Channeling
    </div>
    <div style={{ fontSize: '7px', color: 'var(--inkm)', lineHeight: 1.1 }}>
      Channel spell through strike
    </div>
    <div style={{ display: 'flex', gap: '3px', width: '100%' }}>
      <button
        className="xbtn xbtn-atk"
        disabled={pc.isTotalDefense}
        onClick={(e) => handleRollAttack(w, false, e, { arcaneChanneling: true })}
        style={{ flex: 1, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
      >
        ATK {formatMod(stdDusk.atkTotal)}
      </button>
      <button
        className="xbtn xbtn-dmg"
        disabled={pc.isTotalDefense}
        onClick={(e) => handleRollDamage(w, false, e, { arcaneChanneling: true })}
        style={{ flex: 1, padding: '2px 0', fontSize: '7.5px', fontWeight: 'bold', height: '18px', lineHeight: 1 }}
      >
        DMG+Spell
      </button>
    </div>
  </div>
);
