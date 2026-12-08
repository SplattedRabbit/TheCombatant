/**
 * @module    PCHeaderStatsWidget
 * @summary   Full-width inline HP bar & Initiative pill with click-to-open Damage/Heal/Temp-HP interaction popover.
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Combatant } from '../../../types/combat';
import { CombatState } from '@core/state.js';

interface PCHeaderStatsWidgetProps {
  pc: Combatant;
  finalIni: string | number;
}

const POPOVER_WIDTH = 288;
const VIEWPORT_MARGIN = 8;

export const PCHeaderStatsWidget: React.FC<PCHeaderStatsWidgetProps> = ({ pc, finalIni }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [align, setAlign] = useState<'left' | 'right'>('right');
  const [dmgValue, setDmgValue] = useState<string>('');
  const [isHalf, setIsHalf] = useState<boolean>(false);
  const [isDouble, setIsDouble] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close popover on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  // Keep popover within viewport bounds
  useLayoutEffect(() => {
    if (!isOpen || !containerRef.current) return;
    const updateAlignment = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const rawScale = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--app-scale')
      );
      const scale = Number.isFinite(rawScale) && rawScale > 0 ? rawScale : 1;
      const scaledWidth = POPOVER_WIDTH * scale;

      const fitsRightAligned = rect.right - scaledWidth >= VIEWPORT_MARGIN;
      const fitsLeftAligned = rect.left + scaledWidth <= window.innerWidth - VIEWPORT_MARGIN;

      if (!fitsRightAligned && fitsLeftAligned) {
        setAlign('left');
      } else if (fitsRightAligned) {
        setAlign('right');
      } else {
        const spaceIfLeftAligned = window.innerWidth - rect.left;
        setAlign(spaceIfLeftAligned > rect.right ? 'left' : 'right');
      }
    };
    updateAlignment();
    window.addEventListener('resize', updateAlignment);
    return () => window.removeEventListener('resize', updateAlignment);
  }, [isOpen]);

  // Temp HP
  const tempHPObj = pc.conditions.find((c: any) => c === 'Temp-HP' || (c && c.n === 'Temp-HP'));
  const tempHP = tempHPObj ? (parseInt((tempHPObj as any).tmpVal) || 0) : 0;

  const baseMaxHP = Math.max(1, pc.maxHP || 1);
  const baseHP = Math.max(0, pc.hp || 0);
  const basePct = Math.max(0, Math.min(100, Math.floor((baseHP / baseMaxHP) * 100)));
  const tempPct = Math.max(0, Math.min(100, Math.floor((tempHP / baseMaxHP) * 100)));

  const getFillCls = (pct: number, hp: number) => {
    if (hp <= 0) return 'fill-dead';
    if (pct <= 25) return 'fill-crit';
    if (pct <= 50) return 'fill-warn';
    return 'fill-ok';
  };
  const fc = getFillCls(basePct, pc.hp);

  const getCalculatedValue = () => {
    let val = parseInt(dmgValue) || 0;
    if (val > 0) {
      if (isHalf) val = Math.floor(val / 2);
      if (isDouble) val = val * 2;
    }
    return val;
  };

  const handleApplyDamage = () => {
    const val = getCalculatedValue();
    if (val > 0) {
      CombatState.applyDamage(pc.id, val, false);
      setDmgValue('');
    }
  };

  const handleApplyHeal = () => {
    const val = getCalculatedValue();
    if (val > 0) {
      CombatState.applyDamage(pc.id, val, true);
      setDmgValue('');
    }
  };

  const handleApplyTempHP = () => {
    const val = getCalculatedValue();
    if (val > 0) {
      CombatState.applyTempHP(pc.id, val);
      setDmgValue('');
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        width: '100%',
      }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="hdr-action-btn"
        style={{
          width: '100%',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '3px 8px',
          ...(isOpen
            ? {
                background: 'linear-gradient(180deg, #fdf6e2 0%, #d8be7e 100%)',
                borderColor: 'var(--gold)',
                color: 'var(--ink)',
              }
            : {}),
        }}
        title="Click to apply Damage, Healing, Temp HP or edit HP"
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
          <span style={{ fontSize: '10px' }}>❤️</span>
          <span style={{ color: 'var(--red)', fontWeight: 'bold' }}>
            {pc.hp}/{pc.maxHP}
          </span>
          {tempHP > 0 && (
            <span style={{ color: '#0369a1', fontWeight: 'bold' }}>+{tempHP}</span>
          )}
        </span>

        {/* Inline Double-Layered Health Bar */}
        <div
          className="hp-bar-wrap"
          style={{
            flex: 1,
            minWidth: '72px',
            height: '9px',
            background: 'rgba(0, 0, 0, 0.18)',
            borderRadius: '999px',
            overflow: 'hidden',
            position: 'relative',
            border: '0.5px solid var(--pb)',
            boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.2)',
          }}
        >
          <div
            className={`hp-bar-fill ${fc}`}
            style={{
              width: `${basePct}%`,
              height: '100%',
              transition: 'width 0.25s',
            }}
          />
          {tempHP > 0 && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: `${basePct}%`,
                width: `${tempPct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #1f3d7a, #00b8f0)',
                boxShadow: '0 0 5px #00b8f0',
                transition: 'left 0.25s, width 0.25s',
                opacity: 0.85,
              }}
            />
          )}
        </div>

        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
          <span style={{ color: 'var(--inkm)', fontSize: '9.5px' }}>Init {finalIni}</span>
          <span style={{ fontSize: '8px', opacity: 0.7 }}>{isOpen ? '▲' : '▼'}</span>
        </span>
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            ...(align === 'left' ? { left: 0 } : { right: 0 }),
            width: `${POPOVER_WIDTH}px`,
            background: 'linear-gradient(180deg, #fdf8eb 0%, #f1e4c4 100%)',
            border: '1.5px solid var(--pb)',
            borderRadius: '6px',
            boxShadow: '0 6px 22px rgba(0, 0, 0, 0.3)',
            padding: '8px 10px',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            textAlign: 'left',
          }}
        >
          {/* Direct HP / MaxHP edit */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '0.5px solid rgba(200, 169, 110, 0.45)', paddingBottom: '5px' }}>
            <span style={{ fontFamily: 'var(--font-title)', fontSize: '10.5px', fontWeight: 'bold', color: 'var(--red)' }}>
              Quick Combat HP
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <input
                type="number"
                value={pc.hp}
                onChange={(e) => CombatState.updatePCNumber('hp', e.target.value)}
                style={{
                  width: '40px',
                  textAlign: 'center',
                  background: 'rgba(255,255,255,0.6)',
                  border: '0.5px solid var(--pb)',
                  borderRadius: '2px',
                  fontFamily: 'var(--font-title)',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  color: 'var(--red)',
                  padding: '1px 2px',
                }}
                title="Edit current HP directly"
              />
              <span style={{ color: 'var(--inkl)', fontSize: '10px' }}>/</span>
              <input
                type="number"
                value={pc.maxHP}
                onChange={(e) => CombatState.updatePCNumber('maxHP', e.target.value)}
                style={{
                  width: '40px',
                  textAlign: 'center',
                  background: 'rgba(255,255,255,0.6)',
                  border: '0.5px solid var(--pb)',
                  borderRadius: '2px',
                  fontFamily: 'var(--font-body)',
                  fontSize: '11px',
                  color: 'var(--ink)',
                  padding: '1px 2px',
                }}
                title="Edit max HP directly"
              />
            </div>
          </div>

          {/* Damage / Healing / Temp HP Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <input
              type="number"
              placeholder="Val"
              value={dmgValue}
              onChange={(e) => setDmgValue(e.target.value)}
              style={{
                width: '46px',
                height: '24px',
                textAlign: 'center',
                borderRadius: '3px',
                border: '0.5px solid var(--pb)',
                fontFamily: 'var(--font-body)',
                fontSize: '11px',
                outline: 'none',
                background: 'rgba(255,255,255,0.7)',
              }}
            />
            <button
              type="button"
              className="xbtn xbtn-dmg pc-dmg-btn"
              style={{ flex: 1, height: '24px', padding: '0 6px', fontSize: '9px', fontWeight: 'bold', fontFamily: 'var(--font-title)', margin: 0 }}
              onClick={handleApplyDamage}
              title="Subtract damage"
            >
              - Damage
            </button>
            <button
              type="button"
              className="xbtn xbtn-heal pc-heal-btn"
              style={{ flex: 1, height: '24px', padding: '0 6px', fontSize: '9px', fontWeight: 'bold', fontFamily: 'var(--font-title)', margin: 0 }}
              onClick={handleApplyHeal}
              title="Apply healing"
            >
              + Heal
            </button>
            <button
              type="button"
              className="xbtn xbtn-temp-hp pc-temp-hp-btn"
              style={{
                height: '24px',
                padding: '0 7px',
                fontSize: '9px',
                fontWeight: 'bold',
                fontFamily: 'var(--font-title)',
                background: 'rgba(42,74,138,0.08)',
                borderColor: '#2a4a8a',
                color: '#1a2a6a',
                margin: 0,
              }}
              onClick={handleApplyTempHP}
              title="Add temporary HP"
            >
              + Temp
            </button>
          </div>

          <div style={{ display: 'flex', gap: '12px', fontSize: '9px', color: 'var(--inkl)', fontWeight: 600 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', userSelect: 'none' }}>
              <input
                type="checkbox"
                checked={isHalf}
                onChange={(e) => {
                  setIsHalf(e.target.checked);
                  if (e.target.checked) setIsDouble(false);
                }}
                style={{ width: '11px', height: '11px', cursor: 'pointer', margin: 0 }}
              />
              <span>Half (Reflex)</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', userSelect: 'none' }}>
              <input
                type="checkbox"
                checked={isDouble}
                onChange={(e) => {
                  setIsDouble(e.target.checked);
                  if (e.target.checked) setIsHalf(false);
                }}
                style={{ width: '11px', height: '11px', cursor: 'pointer', margin: 0 }}
              />
              <span>Double (Crit)</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
