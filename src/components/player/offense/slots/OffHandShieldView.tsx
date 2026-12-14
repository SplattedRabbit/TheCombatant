/**
 * @module    OffHandShieldView
 * @summary   Renders the Off-Hand tactical slot when a shield (including Animated or Bash-capable shields) is equipped.
 */

import React from 'react';
import { CombatState } from '@core/state.js';
import { AttackEngine } from '@core/rules/AttackEngine.js';
import { ARMOR_REGISTRY } from '@core/data/armor-data.js';
import { isAnimatedShield } from '@core/models/model-core.js';
import type { Armor, Combatant, Weapon } from '../../../../types/combat';
import type { AttackDialogOptions } from '../../../dialogs/AttackChoiceDialog';

interface OffHandShieldViewProps {
  pc: Combatant;
  sh: Armor;
  rStyle: {
    glowClass: string;
    border: string;
    background: string;
    boxShadow: string;
  };
  formatMod: (val: number) => string;
  handleRollAttack: (w: Weapon | null, isOffhand: boolean, e: React.MouseEvent, customOptions?: AttackDialogOptions) => void;
  handleRollDamage: (w: Weapon | null, isOffhand: boolean, e: React.MouseEvent, customOptions?: AttackDialogOptions) => void;
}

export const OffHandShieldView: React.FC<OffHandShieldViewProps> = ({
  pc,
  sh,
  rStyle,
  formatMod,
  handleRollAttack,
  handleRollDamage,
}) => {
  const typeDef = (typeof sh.type === 'string' ? ARMOR_REGISTRY[sh.type] : undefined) || { name: undefined, armorBonus: 0, maxDex: undefined, checkPenalty: 0, spellFailure: 0 };
  const baseName = sh.name || typeDef.name || 'Shield';
  const totalAC = (sh.armorBonus !== undefined ? Number(sh.armorBonus) : (typeDef.armorBonus || 0)) + (parseInt(String(sh.enhancement || 0), 10) || 0);
  const maxDex = sh.maxDex !== undefined ? sh.maxDex : typeDef.maxDex;
  const checkPenalty = sh.checkPenalty !== undefined ? sh.checkPenalty : (typeDef.checkPenalty || 0);
  const spellFailure = sh.spellFailure !== undefined ? sh.spellFailure : (typeDef.spellFailure || 0);

  const shTypeStr = String(sh.type || '');
  const isHeavy = shTypeStr.includes('heavy') || (sh.name || '').toLowerCase().includes('heavy') || (sh.name || '').toLowerCase().includes('schwer');
  const isLight = shTypeStr.includes('light') || (sh.name || '').toLowerCase().includes('light') || (sh.name || '').toLowerCase().includes('leicht');
  const isSpiked = (sh.name || '').toLowerCase().includes('spike') || shTypeStr.toLowerCase().includes('spike');
  const canBash = isHeavy || isLight;

  const isSmall = pc.race === 'halfling' || pc.race === 'gnome' || pc.race === 'deep_halfling' || pc.size === 'small';
  const bashDice = isHeavy
    ? (isSpiked ? (isSmall ? '1d4' : '1d6') : (isSmall ? '1d3' : '1d4'))
    : (isSpiked ? (isSmall ? '1d3' : '1d4') : (isSmall ? '1d2' : '1d3'));
  const bashGrip = isLight ? 'light' : '1h';

  let stdBashObj = { atkTotal: 0, dmgTotal: 0 };
  let bashWeapon: Weapon | null = null;

  if (canBash) {
    bashWeapon = {
      id: 'shield_bash_' + (sh.id || 'sh'),
      name: `${baseName} (Bash)`,
      type: 'martial',
      grip: bashGrip,
      hand: 'off',
      damageDice: bashDice,
      damage: bashDice,
      damageType: isSpiked ? 'Piercing' : 'Bludgeoning',
      crit: '20 / x2',
      enhancement: 0,
      isEquipped: true,
    };
    const bashSeq = AttackEngine.calculateAttackSequence(pc, bashWeapon, false, {
      isOffhandAttack: true,
      smite: pc.isSmiteActive,
      favoredEnemy: pc.isFavoredEnemyActive,
      targetCreatureType: pc.activeFavoredEnemyTarget,
      sneakAttack: pc.isSneakAttacking,
    });
    stdBashObj = bashSeq[0] || { atkTotal: 0, dmgTotal: 0 };
  }

  return (
    <div
      className={`arpg-slot off-hand-slot ${rStyle.glowClass}`}
      style={{
        position: 'relative',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: '88px',
        border: rStyle.border,
        borderRadius: '4px',
        padding: '5px 6px',
        textAlign: 'center',
        background: rStyle.background,
        boxShadow: rStyle.boxShadow,
      }}
    >
      <button
        className="unequip-slot-btn"
        onClick={() => CombatState.togglePCArmorEquip((pc.armors || []).indexOf(sh))}
        style={{
          position: 'absolute',
          top: '2px',
          right: '4px',
          border: 'none',
          background: 'transparent',
          fontSize: '7.5px',
          cursor: 'pointer',
          color: 'var(--red)',
          padding: 0,
        }}
        title="Unequip shield"
      >
        ✕
      </button>

      {/* Zone 1: Slot Label */}
      <div style={{ fontSize: '6.5px', color: 'var(--inkl)', fontWeight: 'bold', textTransform: 'uppercase', fontFamily: 'var(--font-title)', opacity: 0.9 }}>
        🛡️ Off-Hand {isAnimatedShield(sh) && <span style={{ color: '#6b21a8' }}>(✨ Animated)</span>}
      </div>

      {/* Zone 2: Title */}
      <div
        style={{
          fontFamily: 'var(--font-title)',
          fontSize: '9.5px',
          fontWeight: 'bold',
          color: 'var(--red)',
          textShadow: '0 0 1px rgba(139,26,26,0.1)',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          textOverflow: 'ellipsis',
          width: '100%',
        }}
        title={baseName}
      >
        {baseName}
        {(sh.enhancement ?? 0) > 0 && (
          <span style={{ fontSize: '7px', fontWeight: 'bold', marginLeft: '3px', color: 'var(--red)' }}>
            +{sh.enhancement}
          </span>
        )}
      </div>

      {/* Zone 3: Badges */}
      <div style={{ display: 'flex', gap: '3px', alignItems: 'center', justifyContent: 'center', margin: '1px 0' }}>
        <span
          style={{
            fontSize: '7.5px',
            fontFamily: 'var(--font-title)',
            fontWeight: 'bold',
            color: 'var(--ink)',
            background: 'rgba(200, 169, 110, 0.2)',
            border: '0.5px solid var(--pb)',
            borderRadius: '2px',
            padding: '0 4px',
          }}
        >
          +{totalAC} AC
        </span>
        <span
          style={{
            fontSize: '6.5px',
            fontFamily: 'var(--font-title)',
            textTransform: 'uppercase',
            color: 'var(--inkm)',
            background: 'rgba(0,0,0,0.04)',
            borderRadius: '2px',
            padding: '0 3px',
          }}
        >
          Shield
        </span>
      </div>

      {/* Zone 4: Middle Tactical Details */}
      <div style={{ fontSize: '6px', color: 'var(--inkm)', padding: '1px 0', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
        <span>{maxDex !== null && maxDex !== undefined ? `MaxDex +${maxDex} • ` : ''}Flat: +{totalAC} • ACP {checkPenalty > 0 ? `-${checkPenalty}` : '0'}{spellFailure > 0 ? ` • Fail ${spellFailure}%` : ''}</span>
      </div>

      {/* Zone 5: Bottom Action Row (18px aligned) */}
      <div style={{ display: 'flex', gap: '3px', width: '100%' }}>
        {canBash ? (
          <>
            <button
              type="button"
              className="xbtn xbtn-atk"
              disabled={pc.isTotalDefense}
              onClick={(e) => handleRollAttack(bashWeapon, true, e)}
              style={{
                flex: 1,
                padding: '2px 0',
                fontSize: '7.5px',
                fontWeight: 'bold',
                height: '18px',
                lineHeight: 1,
                opacity: pc.isTotalDefense ? 0.4 : 1,
                cursor: pc.isTotalDefense ? 'not-allowed' : 'pointer',
              }}
              title={`Roll Shield Bash Attack (${formatMod(stdBashObj.atkTotal)})`}
            >
              BASH {formatMod(stdBashObj.atkTotal)}
            </button>
            <button
              type="button"
              className="xbtn xbtn-dmg"
              disabled={pc.isTotalDefense}
              onClick={(e) => handleRollDamage(bashWeapon, true, e)}
              style={{
                flex: 1,
                padding: '2px 0',
                fontSize: '7.5px',
                fontWeight: 'bold',
                height: '18px',
                lineHeight: 1,
                opacity: pc.isTotalDefense ? 0.4 : 1,
                cursor: pc.isTotalDefense ? 'not-allowed' : 'pointer',
              }}
              title={`Roll Shield Bash Damage (${bashDice} ${formatMod(stdBashObj.dmgTotal)})`}
            >
              DMG {formatMod(stdBashObj.dmgTotal)}
            </button>
          </>
        ) : (
          <div
            style={{
              flex: 1,
              height: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '7px',
              fontWeight: 'bold',
              color: 'var(--inkl)',
              background: 'rgba(0,0,0,0.03)',
              border: '0.5px solid var(--pb)',
              borderRadius: '2px',
              lineHeight: 1,
            }}
          >
            🛡️ Guarding (+{totalAC} AC)
          </div>
        )}
      </div>
    </div>
  );
};
