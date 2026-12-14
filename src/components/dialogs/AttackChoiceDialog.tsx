import React, { useState } from 'react';
import { AttackEngine } from '@core/rules/AttackEngine.js';
import { matchesFeatOption, getCritThreatDisplay } from '@core/models/Weapon.js';
import { CombatState } from '@core/state.js';
import type { CharClass, Combatant, DailyAbility, Feat, Weapon } from '../../types/combat';

export interface AttackDialogOptions {
  smite?: boolean;
  favoredEnemy?: boolean;
  targetCreatureType?: string;
  sneakAttack?: boolean;
  isOffhandAttack?: boolean;
  [key: string]: unknown;
}

interface AttackChoiceDialogProps {
  pc: Combatant & {
    getFavoredEnemyBonus?: (target?: string) => number;
  };
  weapon: Weapon;
  options?: AttackDialogOptions;
  onClose: () => void;
}

export const AttackChoiceDialog: React.FC<AttackChoiceDialogProps> = ({
  pc,
  weapon,
  options = {},
  onClose
}) => {
  const [currentView, setCurrentView] = useState<'grid' | 'std' | 'full'>('grid');
  const [smiteActive, setSmiteActive] = useState<boolean>(options.smite !== undefined ? !!options.smite : !!pc.isSmiteActive);
  const [favoredEnemyActive, setFavoredEnemyActive] = useState<boolean>(options.favoredEnemy !== undefined ? !!options.favoredEnemy : !!pc.isFavoredEnemyActive);
  const [selectedTarget, setSelectedTarget] = useState<string>(
    options.targetCreatureType || pc.activeFavoredEnemyTarget || (Array.isArray(pc.favoredEnemies) && pc.favoredEnemies[0]?.type) || pc.favoredEnemy || ''
  );
  const sneakActive = options.sneakAttack !== undefined ? !!options.sneakAttack : !!pc.isSneakAttacking;

  const hasPaladin = Array.isArray(pc.classes) && pc.classes.some((c: CharClass) => c.classType === 'paladin');
  const paladinClass = hasPaladin ? pc.classes.find((c: CharClass) => c.classType === 'paladin') : null;
  const hasInquisitor = Array.isArray(pc.classes) && pc.classes.some((c: CharClass) => c.classType === 'shadowbane_inquisitor' && c.level >= 2);
  const inquisitorClass = hasInquisitor ? pc.classes.find((c: CharClass) => c.classType === 'shadowbane_inquisitor') : null;
  const favoredEnemyBonus = typeof pc.getFavoredEnemyBonus === 'function' ? pc.getFavoredEnemyBonus(selectedTarget) : 0;

  const isRanged = weapon.grip === 'rng';
  const isMelee = !isRanged;

  const formatMod = (n: number) => (n >= 0 ? '+' : '') + n;

  // Calculate sequences based on current state
  const stdSeq = AttackEngine.calculateAttackSequence(pc, weapon, false, {
    ...options,
    smite: smiteActive,
    favoredEnemy: favoredEnemyActive,
    targetCreatureType: selectedTarget,
    sneakAttack: sneakActive,
  });

  const fullSeq = AttackEngine.calculateAttackSequence(pc, weapon, true, {
    ...options,
    smite: smiteActive,
    favoredEnemy: favoredEnemyActive,
    targetCreatureType: selectedTarget,
    sneakAttack: sneakActive,
  });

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

  const stdAtk = stdSeq[0] || { atkTotal: 0, atkBreakdown: [] };
  const doubleThreat = weapon.isKeen || (pc.feats && pc.feats.some((f: string | Feat) => 
    typeof f !== 'string' &&
    (f.id === 'improved_critical' || f.id === 'verbesserter_kritischer_treffer') && 
    matchesFeatOption(weapon, f.option)
  ));
  const doubledCritDisplay = getCritThreatDisplay(weapon.crit, doubleThreat);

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
          ⚔️ {weapon.name || 'Weapon'}
        </div>
        <div className="dialog-subtitle" style={{ fontSize: '10px', color: 'var(--inkl)', fontStyle: 'italic', marginBottom: '8px' }}>
          {currentView === 'grid' && 'Choose attack type'}
          {currentView === 'std' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span>Standard Attack selected</span>
              <span
                onClick={() => setCurrentView('grid')}
                style={{
                  fontSize: '9px',
                  cursor: 'pointer',
                  border: '0.5px solid var(--pb)',
                  borderRadius: '2.5px',
                  padding: '2px 7px',
                  color: 'var(--red)',
                  background: 'rgba(139,26,26,0.05)',
                  fontFamily: 'var(--font-title)',
                  fontWeight: 'bold'
                }}
              >
                ← Back
              </span>
            </div>
          )}
          {currentView === 'full' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span>Full Attack selected</span>
              <span
                onClick={() => setCurrentView('grid')}
                style={{
                  fontSize: '9px',
                  cursor: 'pointer',
                  border: '0.5px solid var(--pb)',
                  borderRadius: '2.5px',
                  padding: '2px 7px',
                  color: 'var(--red)',
                  background: 'rgba(139,26,26,0.05)',
                  fontFamily: 'var(--font-title)',
                  fontWeight: 'bold'
                }}
              >
                ← Back
              </span>
            </div>
          )}
        </div>
        <hr style={{ border: 'none', borderTop: '0.5px solid rgba(200, 169, 110, 0.4)', margin: '5px 0 12px' }} />

        {((hasPaladin || hasInquisitor) && isMelee || favoredEnemyBonus > 0) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginBottom: '12px', padding: '6px 10px', background: 'rgba(200,169,110,0.05)', border: '0.5px solid rgba(200,169,110,0.2)', borderRadius: '3px', textAlign: 'left', fontSize: '10px', fontFamily: 'var(--font-body)' }}>
            {(hasPaladin || hasInquisitor) && isMelee && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0, fontWeight: 'bold', color: 'var(--red)' }}>
                <input
                  type="checkbox"
                  checked={smiteActive}
                  onChange={handleSmiteChange}
                  style={{ margin: 0, width: '13px', height: '13px', cursor: 'pointer' }}
                />
                {hasInquisitor && !hasPaladin ? 'Smite Corrupt' : 'Smite Evil'} (+{Math.max(0, typeof pc.getAttributeMod === 'function' ? pc.getAttributeMod('cha') : 0)} Atk / +{(paladinClass?.level || 0) + (inquisitorClass?.level || 0)} Dmg)
              </label>
            )}
            {favoredEnemyBonus > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0, fontWeight: 'bold', color: '#1a4a1a' }}>
                  <input
                    type="checkbox"
                    checked={favoredEnemyActive}
                    onChange={(e) => {
                      setFavoredEnemyActive(e.target.checked);
                      CombatState.updatePCField('isFavoredEnemyActive', e.target.checked);
                    }}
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
          </div>
        )}

        <div className="dialog-content-area" style={{ display: 'flex', flexDirection: 'column', gap: '10px', minHeight: '120px' }}>
          {currentView === 'grid' && (
            <>
              {/* Standard Attack Choice Card */}
              <div
                onClick={() => setCurrentView('std')}
                style={{
                  background: 'rgba(200, 169, 110, 0.1)',
                  border: '1px solid var(--pb)',
                  borderRadius: '3px',
                  padding: '10px 12px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background-color 0.15s, border-color 0.15s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(139, 26, 26, 0.05)';
                  e.currentTarget.style.borderColor = 'var(--red)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(200, 169, 110, 0.1)';
                  e.currentTarget.style.borderColor = 'var(--pb)';
                }}
              >
                <div style={{ fontSize: '12.5px', fontWeight: 'bold', color: 'var(--ink)' }}>Standard Attack</div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '10.5px', color: 'var(--inkm)', lineHeight: 1.3, marginTop: '3px' }}>
                  A single attack with your full attack bonus.
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', borderTop: '0.5px dotted rgba(200,169,110,0.4)', paddingTop: '6px' }}>
                  <span style={{ fontSize: '9px', color: 'var(--inkl)' }}>Formula:</span>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--red)' }}>
                    1d20 {formatMod(stdAtk.atkTotal)}
                    {doubledCritDisplay && (
                      <span style={{ fontSize: '9.5px', color: 'var(--inkl)', fontWeight: 'normal', marginLeft: '4px' }}>
                        (Crit: {doubledCritDisplay})
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* Full Attack Choice Card */}
              <div
                onClick={() => setCurrentView('full')}
                style={{
                  background: 'rgba(200, 169, 110, 0.1)',
                  border: '1px solid var(--pb)',
                  borderRadius: '3px',
                  padding: '10px 12px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background-color 0.15s, border-color 0.15s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(139, 26, 26, 0.05)';
                  e.currentTarget.style.borderColor = 'var(--red)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(200, 169, 110, 0.1)';
                  e.currentTarget.style.borderColor = 'var(--pb)';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 'bold', color: 'var(--ink)' }}>Full Attack</span>
                  <span style={{ fontSize: '9px', background: 'rgba(139,26,26,0.1)', color: 'var(--red)', padding: '1px 5px', borderRadius: '1px', fontWeight: 'bold' }}>
                    {fullSeq.length}x
                  </span>
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '10.5px', color: 'var(--inkm)', lineHeight: 1.3, marginTop: '3px' }}>
                  Perform all available attacks.
                </div>
                <div style={{ marginTop: '6px', borderTop: '0.5px dotted rgba(200,169,110,0.4)', paddingTop: '6px', fontSize: '10.5px', color: 'var(--inkm)', fontFamily: 'var(--font-title)' }}>
                  {fullSeq.map((atk, idx: number) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '3px' }}>
                      <span>{String(atk.name || '')}:</span>
                      <span style={{ fontWeight: 'bold', color: 'var(--red)' }}>
                        1d20 {formatMod(atk.atkTotal)}
                        {doubledCritDisplay && (
                          <span style={{ fontSize: '9.5px', color: 'var(--inkl)', fontWeight: 'normal', marginLeft: '4px' }}>
                            (Crit: {doubledCritDisplay})
                          </span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {currentView === 'std' && (
            <div style={{ textAlign: 'left', background: 'rgba(200, 169, 110, 0.04)', border: '1px solid var(--pb)', borderRadius: '3px', padding: '12px', fontFamily: 'var(--font-body)' }}>
              <div style={{ fontFamily: 'var(--font-title)', fontSize: '13px', fontWeight: 'bold', color: 'var(--red)', marginBottom: '6px', borderBottom: '0.5px solid rgba(200,169,110,0.3)', paddingBottom: '4px' }}>
                Attack Modifiers
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: 'var(--inkm)' }}>
                {Array.isArray(stdAtk.atkBreakdown) && stdAtk.atkBreakdown.map((item, idx: number) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{item.label}:</span>
                    <span style={{ fontWeight: 'bold', color: 'var(--ink)' }}>{formatMod(item.value)}</span>
                  </div>
                ))}
                <hr style={{ border: 'none', borderTop: '0.5px dashed rgba(200,169,110,0.3)', margin: '5px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 'bold', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
                  <span>Total Modifier:</span>
                  <span>{formatMod(stdAtk.atkTotal)}</span>
                </div>
              </div>
              <hr style={{ border: 'none', borderTop: '0.5px solid rgba(200,169,110,0.3)', margin: '8px 0 5px' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--font-title)', fontSize: '13px', fontWeight: 'bold', color: 'var(--red)' }}>
                <span>ROLL FORMULA:</span>
                <span>1d20 {formatMod(stdAtk.atkTotal)}</span>
              </div>
            </div>
          )}

          {currentView === 'full' && (
            <div style={{ textAlign: 'left', background: 'rgba(200, 169, 110, 0.04)', border: '1px solid var(--pb)', borderRadius: '3px', padding: '10px 12px', maxHeight: '280px', overflowY: 'auto' }}>
              <div style={{ fontFamily: 'var(--font-title)', fontSize: '13px', fontWeight: 'bold', color: 'var(--red)', marginBottom: '4px', borderBottom: '0.5px solid rgba(200,169,110,0.3)', paddingBottom: '4px' }}>
                Attack Modifiers (Full Attack)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {fullSeq.map((atk, idx: number) => (
                  <div key={idx} style={{ marginTop: '5px', borderBottom: '0.5px dotted rgba(200, 169, 110, 0.2)', paddingBottom: '4px', fontFamily: 'var(--font-body)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', color: 'var(--red)', fontSize: '11.5px', fontFamily: 'var(--font-title)' }}>
                      <span>{String(atk.name || '')}:</span>
                      <span>1d20 {formatMod(atk.atkTotal)}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', fontSize: '9.5px', color: 'var(--inkm)', paddingLeft: '8px', marginTop: '2px' }}>
                      {Array.isArray(atk.atkBreakdown) && (atk.atkBreakdown as Array<{ label: string; value: number }>).map((item, bIdx: number) => (
                        <div key={bIdx} style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>{item.label}:</span>
                          <span>{formatMod(item.value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={onClose}
          className="btn btn-close-choice"
          style={{
            fontFamily: 'var(--font-title)',
            fontSize: '10px',
            padding: '4px 14px',
            marginTop: '12px',
            cursor: 'pointer',
            background: 'transparent',
            border: currentView === 'grid' ? '0.5px solid var(--pb)' : '0.5px solid var(--red)',
            borderRadius: '1px',
            color: currentView === 'grid' ? 'var(--inkl)' : 'var(--red)',
            fontWeight: currentView === 'grid' ? 'normal' : 'bold',
            outline: 'none',
            transition: 'color 0.15s, border-color 0.15s'
          }}
        >
          {currentView === 'grid' ? 'Cancel' : 'Done!'}
        </button>
      </div>
    </div>
  );
};
