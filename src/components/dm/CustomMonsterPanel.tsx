/**
 * @module    CustomMonsterPanel
 * @summary   Quick-entry form for custom or non-SRD monsters (with CR, HP, AC, Init, Saves, Speed) in the Encounter Builder.
 * @exports   CustomMonsterPanel
 */

import React, { useState } from 'react';
import type { MonsterPreset } from '@core/data/monsters-data.js';

interface CustomMonsterPanelProps {
  onAddCustom: (preset: MonsterPreset) => void;
}

export const CustomMonsterPanel: React.FC<CustomMonsterPanelProps> = ({ onAddCustom }) => {
  const [name, setName] = useState<string>('');
  const [cr, setCr] = useState<string>('1');
  const [hp, setHp] = useState<string>('15');
  const [ac, setAc] = useState<string>('15');
  const [init, setInit] = useState<string>('1');
  const [fort, setFort] = useState<string>('2');
  const [ref, setRef] = useState<string>('2');
  const [wil, setWil] = useState<string>('2');
  const [speed, setSpeed] = useState<string>('30');

  const handleAdd = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const parsedHp = Math.max(1, parseInt(hp, 10) || 10);
    const parsedAc = Math.max(1, parseInt(ac, 10) || 10);
    const parsedInit = parseInt(init, 10) || 0;
    const parsedFort = parseInt(fort, 10) || 0;
    const parsedRef = parseInt(ref, 10) || 0;
    const parsedWil = parseInt(wil, 10) || 0;
    const parsedSpeed = Math.max(0, parseInt(speed, 10) || 30);

    onAddCustom({
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      cr: cr.trim() || '1',
      size: 'Medium',
      creatureType: 'Custom',
      hp: parsedHp,
      ac: parsedAc,
      acTouch: parsedAc,
      acFlat: parsedAc,
      fort: parsedFort,
      ref: parsedRef,
      wil: parsedWil,
      init: parsedInit,
      speed: parsedSpeed,
      notes: 'Custom Encounter Entry',
    });
    setName('');
  };

  const labelStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    fontSize: '8px',
    color: 'var(--inkm)',
    fontWeight: 'bold',
    textAlign: 'center',
  };

  const numInputStyle: React.CSSProperties = {
    width: '100%',
    height: '20px',
    fontSize: '9.5px',
    textAlign: 'center',
    boxSizing: 'border-box',
  };

  return (
    <div className="panel">
      <div className="phdr">
        <h2>➕ Custom Enemy / Non-SRD Monster</h2>
      </div>
      <div className="pbody" style={{ padding: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {/* Row 1: Name, CR, HP, AC, Init */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 48px 54px 48px 50px', gap: '6px', alignItems: 'end' }}>
          <label style={{ ...labelStyle, textAlign: 'left' }}>
            <span>Name</span>
            <input
              type="text"
              className="cinput"
              placeholder="e.g. Mind Flayer"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ width: '100%', height: '20px', fontSize: '9.5px', padding: '0 5px', boxSizing: 'border-box' }}
            />
          </label>
          <label style={labelStyle}>
            <span>CR</span>
            <input
              type="text"
              className="cinput"
              value={cr}
              onChange={(e) => setCr(e.target.value)}
              title="Challenge Rating (e.g. 8 or 1/2)"
              style={numInputStyle}
            />
          </label>
          <label style={labelStyle}>
            <span>HP</span>
            <input
              type="number"
              className="cinput"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              title="Hit Points"
              style={numInputStyle}
            />
          </label>
          <label style={labelStyle}>
            <span>AC</span>
            <input
              type="number"
              className="cinput"
              value={ac}
              onChange={(e) => setAc(e.target.value)}
              title="Armor Class"
              style={numInputStyle}
            />
          </label>
          <label style={labelStyle}>
            <span>Init</span>
            <input
              type="number"
              className="cinput"
              value={init}
              onChange={(e) => setInit(e.target.value)}
              title="Initiative Modifier"
              style={numInputStyle}
            />
          </label>
        </div>

        {/* Row 2: Fort, Ref, Will, Speed, + Add */}
        <div style={{ display: 'grid', gridTemplateColumns: '54px 54px 54px 60px 1fr', gap: '6px', alignItems: 'end' }}>
          <label style={labelStyle}>
            <span>Fort</span>
            <input
              type="number"
              className="cinput"
              value={fort}
              onChange={(e) => setFort(e.target.value)}
              title="Fortitude Save"
              style={numInputStyle}
            />
          </label>
          <label style={labelStyle}>
            <span>Ref</span>
            <input
              type="number"
              className="cinput"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              title="Reflex Save"
              style={numInputStyle}
            />
          </label>
          <label style={labelStyle}>
            <span>Will</span>
            <input
              type="number"
              className="cinput"
              value={wil}
              onChange={(e) => setWil(e.target.value)}
              title="Will Save"
              style={numInputStyle}
            />
          </label>
          <label style={labelStyle}>
            <span>Speed</span>
            <input
              type="number"
              className="cinput"
              value={speed}
              onChange={(e) => setSpeed(e.target.value)}
              title="Movement Speed (ft)"
              style={numInputStyle}
            />
          </label>
          <button
            type="button"
            className="btn btn-p"
            onClick={handleAdd}
            disabled={!name.trim()}
            style={{
              fontSize: '9.5px',
              padding: '0 10px',
              height: '20px',
              whiteSpace: 'nowrap',
              opacity: name.trim() ? 1 : 0.6,
            }}
          >
            + Add Custom
          </button>
        </div>
      </div>
    </div>
  );
};
