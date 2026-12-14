import React, { useState } from 'react';
import { AttackEngine } from '@core/rules/AttackEngine.js';
import { CombatState } from '@core/state.js';
import type { CharClass, Combatant, DailyAbility, Weapon } from '../../types/combat';
import type { AttackDialogOptions } from './AttackChoiceDialog';

interface DamageChoiceDialogProps {
  pc: Combatant & {
    getFavoredEnemyBonus?: (target?: string) => number;
    getSneakAttackDiceCount?: () => number;
  };
  weapon: Weapon;
  options?: AttackDialogOptions;
  onClose: () => void;
}

export const DamageChoiceDialog: React.FC<DamageChoiceDialogProps> = ({
  pc,
  weapon,
  options = {},
  onClose
}) => {
  const [smiteActive, setSmiteActive] = useState<boolean>(options.smite !== undefined ? !!options.smite : !!pc.isSmiteActive);
  const [favoredEnemyActive, setFavoredEnemyActive] = useState<boolean>(options.favoredEnemy !== undefined ? !!options.favoredEnemy : !!pc.isFavoredEnemyActive);
  const [selectedTarget, setSelectedTarget] = useState<string>(
    options.targetCreatureType || pc.activeFavoredEnemyTarget || (Array.isArray(pc.favoredEnemies) && pc.favoredEnemies[0]?.type) || pc.favoredEnemy || ''
  );
  const [sneakActive, setSneakActive] = useState<boolean>(options.sneakAttack !== undefined ? !!options.sneakAttack : !!pc.isSneakAttacking);

  const hasPaladin = Array.isArray(pc.classes) && pc.classes.some((c: CharClass) => c.classType === 'paladin');
  const paladinClass = hasPaladin ? pc.classes.find((c: CharClass) => c.classType === 'paladin') : null;
  const hasInquisitor = Array.isArray(pc.classes) && pc.classes.some((c: CharClass) => c.classType === 'shadowbane_inquisitor' && c.level >= 2);
  const inquisitorClass = hasInquisitor ? pc.classes.find((c: CharClass) => c.classType === 'shadowbane_inquisitor') : null;
  const favoredEnemyBonus = typeof pc.getFavoredEnemyBonus === 'function' ? pc.getFavoredEnemyBonus(selectedTarget) : 0;
  const sneakAttackDice = typeof pc.getSneakAttackDiceCount === 'function' ? pc.getSneakAttackDiceCount() : 0;

  const isRanged = weapon.grip === 'rng';
  const isMelee = !isRanged;

  const smiteRemaining = Array.isArray(pc.dailyAbilities)
    ? pc.dailyAbilities
        .filter((a: DailyAbility) => a.name === "Böses niederstrecken" || a.name === "Smite Evil" || a.name === "Smite (Inquisitor)" || a.name === "Smite Corrupt")
        .reduce((sum: number, a: DailyAbility) => sum + Math.max(0, (a.max || 0) - (a.used || 0)), 0)
    : 0;

  const handleSmiteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.checked;
    if (val && smiteRemaining <= 0) {
      return;
    }
    setSmiteActive(val);
    CombatState.updatePCField('isSmiteActive', val);
  };

  const handleFavoredEnemyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.checked;
    setFavoredEnemyActive(val);
    CombatState.updatePCField('isFavoredEnemyActive', val);
  };

  const handleSneakChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.checked;
    setSneakActive(val);
    CombatState.updatePCField('isSneakAttacking', val);
  };

  const seq = AttackEngine.calculateAttackSequence(pc, weapon, false, {
    isOffhandAttack: !!options.isOffhandAttack,
    ...options,
    smite: smiteActive,
    favoredEnemy: favoredEnemyActive,
    targetCreatureType: selectedTarget,
    sneakAttack: sneakActive,
  });

  const stdAtkObj = seq[0] || {
    atkTotal: 0,
    dmgTotal: 0,
    dmgBreakdown: [],
    atkBreakdown: [],
    damageDice: '1d6'
  };

  let modsSum = 0;
  const rows = (stdAtkObj.dmgBreakdown || []).map((item) => {
    const val = parseInt(String(item.value), 10) || 0;
    modsSum += val;
    return {
      label: item.label,
      value: val,
      sign: val >= 0 ? '+' : ''
    };
  });

  const modsFormatted = modsSum >= 0 ? `+${modsSum}` : `${modsSum}`;
  const rawDice = stdAtkObj.damageDice ? stdAtkObj.damageDice.toLowerCase().replace('w', 'd') : '1d6';
  const formulaFormatted = modsSum === 0 ? rawDice : `${rawDice} ${modsFormatted}`;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(18, 11, 5, 0.55)',
        backdropFilter: 'blur(2px)',
        zIndex: 2400,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <div
        className="custom-alert-box"
        style={{
          background: 'var(--p)',
          border: '2px solid var(--pb)',
          borderRadius: '4px',
          padding: '18px 26px',
          width: '400px',
          maxWidth: '92vw',
          maxHeight: '88vh',
          overflowY: 'auto',
          boxSizing: 'border-box',
          boxShadow: '0 10px 30px rgba(0,0,0,0.4), inset 0 0 15px rgba(200,169,110,0.08)',
          fontFamily: 'var(--font-title)',
          textAlign: 'center',
          position: 'relative',
          transform: 'scale(1)',
          transition: 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
        }}
      >
        <div style={{ position: 'absolute', inset: '3px', border: '0.5px dashed rgba(200, 169, 110, 0.3)', pointerEvents: 'none', borderRadius: '2px' }} />

        <div style={{ fontSize: '16px', color: 'var(--red)', fontWeight: 'bold', marginBottom: '3px' }}>
          ⚔️ {weapon.name || 'Weapon'} (Damage)
        </div>
        <div className="dialog-subtitle" style={{ fontSize: '10px', color: 'var(--inkl)', fontStyle: 'italic', marginBottom: '8px' }}>
          Choose damage options
        </div>
        <hr style={{ border: 'none', borderTop: '0.5px solid rgba(200, 169, 110, 0.4)', margin: '5px 0 12px' }} />

        {((hasPaladin || hasInquisitor) && isMelee || favoredEnemyBonus > 0 || sneakAttackDice > 0) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginBottom: '12px', padding: '6px 10px', background: 'rgba(200,169,110,0.05)', border: '0.5px solid rgba(200,169,110,0.2)', borderRadius: '3px', textAlign: 'left', fontSize: '10px', fontFamily: 'var(--font-body)' }}>
            {(hasPaladin || hasInquisitor) && isMelee && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0, fontWeight: 'bold', color: 'var(--red)' }}>
                <input
                  type="checkbox"
                  checked={smiteActive}
                  onChange={handleSmiteChange}
                  style={{ margin: 0, width: '13px', height: '13px', cursor: 'pointer' }}
                />
                {hasInquisitor && !hasPaladin ? 'Smite Corrupt' : 'Smite Evil'} (+{(paladinClass?.level || 0) + (inquisitorClass?.level || 0)} Damage)
              </label>
            )}
            {favoredEnemyBonus > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0, fontWeight: 'bold', color: '#1a4a1a' }}>
                  <input
                    type="checkbox"
                    checked={favoredEnemyActive}
                    onChange={handleFavoredEnemyChange}
                    style={{ margin: 0, width: '13px', height: '13px', cursor: 'pointer' }}
                  />
                  Vs Favored Enemy (+{favoredEnemyBonus} Damage)
                </label>
                {Array.isArray(pc.favoredEnemies) && pc.favoredEnemies.length > 1 && (
                  <select
                    value={selectedTarget}
                    onChange={(e) => {
                      setSelectedTarget(e.target.value);
                      CombatState.updatePCBatch((freshPC: Combatant) => {
                        freshPC.activeFavoredEnemyTarget = e.target.value;
                        freshPC.isFavoredEnemyActive = true;
                      });
                    }}
                    className="cinput"
                    style={{ fontSize: '8.5px', padding: '1px 4px', height: '18px', cursor: 'pointer' }}
                  >
                    {(pc.favoredEnemies || []).map((fe, idx: number) => (
                      <option key={idx} value={fe.type}>
                        {fe.type} (+{fe.bonus || 2})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
            {sneakAttackDice > 0 && (() => {
              const hasNinja = Array.isArray(pc?.classes) && pc.classes.some((c: CharClass) => c.classType === 'ninja');
              const hasOtherSA = Array.isArray(pc?.classes) && pc.classes.some((c: CharClass) =>
                ['rogue', 'spellthief', 'assassin', 'arcane_trickster', 'shadowbane_inquisitor', 'spellwarp_sniper'].includes(c.classType)
              );
              const precisionLabel = hasNinja && hasOtherSA
                ? `Sneak Attack & Sudden Strike (+${sneakAttackDice}d6 Damage)`
                : hasNinja
                  ? `Sudden Strike (+${sneakAttackDice}d6 Damage)`
                  : `Sneak Attack (+${sneakAttackDice}d6 Damage)`;

              return (
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0, fontWeight: 'bold', color: '#a0522d' }}>
                  <input
                    type="checkbox"
                    checked={sneakActive}
                    onChange={handleSneakChange}
                    style={{ margin: 0, width: '13px', height: '13px', cursor: 'pointer' }}
                  />
                  {precisionLabel}
                </label>
              );
            })()}
          </div>
        )}

        <div className="dialog-content-area" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ textAlign: 'left', background: 'rgba(200, 169, 110, 0.04)', border: '1px solid var(--pb)', borderRadius: '3px', padding: '12px', fontFamily: 'var(--font-body)' }}>
            <div style={{ fontFamily: 'var(--font-title)', fontSize: '13px', fontWeight: 'bold', color: 'var(--red)', marginBottom: '6px', borderBottom: '0.5px solid rgba(200,169,110,0.3)', paddingBottom: '4px' }}>
              Damage Modifiers
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: 'var(--inkm)' }}>
              {rows.map((row, idx: number) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '1px 0' }}>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: '11px', color: 'var(--inkm)' }}>{row.label}:</span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: '11px', fontWeight: 'bold', color: 'var(--ink)' }}>{row.sign}{row.value}</span>
                </div>
              ))}
              <hr style={{ border: 'none', borderTop: '0.5px dashed rgba(200,169,110,0.3)', margin: '5px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 'bold', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
                <span>Total Modifier:</span>
                <span>{modsFormatted}</span>
              </div>
            </div>
            <hr style={{ border: 'none', borderTop: '0.5px solid rgba(200,169,110,0.3)', margin: '8px 0 5px' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--font-title)', fontSize: '13px', fontWeight: 'bold', color: 'var(--red)' }}>
              <span>ROLL FORMULA:</span>
              <span>{formulaFormatted}</span>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="btn-close-choice"
          style={{
            fontFamily: 'var(--font-title)',
            fontSize: '10px',
            padding: '4px 14px',
            marginTop: '12px',
            cursor: 'pointer',
            background: 'transparent',
            border: '0.5px solid var(--red)',
            borderRadius: '1px',
            color: 'var(--red)',
            fontWeight: 'bold',
            outline: 'none',
            transition: 'color 0.15s, border-color 0.15s'
          }}
        >
          Done!
        </button>
      </div>
    </div>
  );
};
