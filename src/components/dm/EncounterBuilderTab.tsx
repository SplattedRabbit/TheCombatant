/**
 * @module    EncounterBuilderTab
 * @summary   DM Encounter Builder & D&D 3.5e DMG CR/EL/XP calculator with 1-click spawn into active combat.
 * @exports   EncounterBuilderTab
 */

import React, { useState, useMemo, useEffect } from 'react';
import { CombatState } from '@core/state.js';
import { MONSTER_PRESETS, type MonsterPreset } from '@core/data/monsters-data.js';
import { calculatePartyMetrics, calculateEncounterSummary, parseCR } from '@core/rules/EncounterRules.js';
import type { Combatant } from '../../types/combat';

interface EncounterBuilderTabProps {
  combatants: Combatant[];
  onSwitchToCombat: () => void;
}

interface RosterEntry {
  preset: MonsterPreset;
  count: number;
}

export const EncounterBuilderTab: React.FC<EncounterBuilderTabProps> = ({
  combatants,
  onSwitchToCombat,
}) => {
  const autoParty = useMemo(() => calculatePartyMetrics(combatants), [combatants]);

  const [partySize, setPartySize] = useState<number>(autoParty.partySize);
  const [apl, setApl] = useState<number>(autoParty.apl);
  const [search, setSearch] = useState<string>('');
  const [crFilter, setCrFilter] = useState<string>('all');
  const [roster, setRoster] = useState<RosterEntry[]>([]);

  // Custom enemy quick builder state
  const [customName, setCustomName] = useState<string>('');
  const [customCR, setCustomCR] = useState<string>('1');
  const [customHP, setCustomHP] = useState<string>('15');
  const [customAC, setCustomAC] = useState<string>('15');
  const [customInit, setCustomInit] = useState<string>('1');

  // Keep defaults synced when players join/leave unless manually tweaked? Keep a Sync-from-Table button + initial sync
  useEffect(() => {
    if (combatants.some((c) => c.type === 'p')) {
      setPartySize(autoParty.partySize);
      setApl(autoParty.apl);
    }
  }, [autoParty.partySize, autoParty.apl]);

  const filteredPresets = useMemo(() => {
    const q = search.toLowerCase().trim();
    return MONSTER_PRESETS.filter((m) => {
      if (q && !m.name.toLowerCase().includes(q) && !m.creatureType.toLowerCase().includes(q)) {
        return false;
      }
      const crNum = parseCR(m.cr);
      if (crFilter === 'low' && crNum > 1) return false;
      if (crFilter === 'mid' && (crNum < 2 || crNum > 5)) return false;
      if (crFilter === 'high' && crNum < 6) return false;
      return true;
    });
  }, [search, crFilter]);

  const summary = useMemo(() => {
    const entries = roster.map((r) => ({ cr: r.preset.cr, count: r.count }));
    return calculateEncounterSummary(entries, partySize, apl);
  }, [roster, partySize, apl]);

  const addMonsterToRoster = (preset: MonsterPreset) => {
    setRoster((prev) => {
      const existing = prev.find((r) => r.preset.id === preset.id);
      if (existing) {
        return prev.map((r) => (r.preset.id === preset.id ? { ...r, count: r.count + 1 } : r));
      }
      return [...prev, { preset, count: 1 }];
    });
  };

  const updateCount = (id: string, delta: number) => {
    setRoster((prev) =>
      prev
        .map((r) => (r.preset.id === id ? { ...r, count: r.count + delta } : r))
        .filter((r) => r.count > 0)
    );
  };

  const handleAddCustomToRoster = () => {
    const name = customName.trim();
    if (!name) return;
    const hp = Math.max(1, parseInt(customHP, 10) || 10);
    const ac = Math.max(1, parseInt(customAC, 10) || 10);
    const init = parseInt(customInit, 10) || 0;
    const customPreset: MonsterPreset = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      cr: customCR.trim() || '1',
      size: 'Medium',
      creatureType: 'Custom',
      hp,
      ac,
      acTouch: ac,
      acFlat: ac,
      fort: 2,
      ref: 2,
      wil: 2,
      init,
      speed: 30,
      notes: 'Custom Encounter Entry',
    };
    addMonsterToRoster(customPreset);
    setCustomName('');
  };

  const handleSpawnIntoCombat = () => {
    if (roster.length === 0) return;

    roster.forEach((entry) => {
      const { preset, count } = entry;
      const existingCount = combatants.filter(
        (c) => c.type === 'e' && c.name.startsWith(preset.name)
      ).length;

      for (let i = 0; i < count; i++) {
        const displayName =
          count === 1 && existingCount === 0
            ? preset.name
            : `${preset.name} #${existingCount + i + 1}`;
        CombatState.addCombatant({
          name: displayName,
          type: 'e',
          hp: preset.hp,
          maxHP: preset.hp,
          ac: preset.ac,
          acTouch: preset.acTouch,
          acFlat: preset.acFlat,
          bw: preset.speed,
          za: preset.fort,
          ref: preset.ref,
          wil: preset.wil,
          iniMisc: preset.init,
          rawInit: 0,
        });
      }
    });

    if (summary.totalXP > 0) {
      CombatState.updateMeta('xpBudget', String(summary.totalXP));
    }
    setRoster([]);
    onSwitchToCombat();
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1.15fr) minmax(300px, 1fr)', gap: '12px', alignItems: 'start' }}>
      {/* Left Column: Party Settings, Presets & Custom Enemy */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div className="panel">
          <div className="phdr" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>👹 3.5e Monster Presets (RAW)</h2>
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center', fontSize: '9px' }}>
              <label>
                Party:{' '}
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={partySize}
                  onChange={(e) => setPartySize(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="cinput"
                  style={{ width: '32px', height: '16px', textAlign: 'center', fontSize: '9px' }}
                />
              </label>
              <label>
                APL:{' '}
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={apl}
                  onChange={(e) => setApl(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="cinput"
                  style={{ width: '32px', height: '16px', textAlign: 'center', fontSize: '9px' }}
                />
              </label>
            </div>
          </div>

          <div className="pbody" style={{ padding: '6px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
              <input
                type="text"
                className="cinput"
                placeholder="🔍 Search monster or type..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ flex: 1, height: '20px', fontSize: '9.5px', padding: '0 6px' }}
              />
              {(['all', 'low', 'mid', 'high'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={`btn ${crFilter === tier ? 'btn-p' : ''}`}
                  onClick={() => setCrFilter(tier)}
                  style={{ fontSize: '8.5px', padding: '2px 6px', height: '20px' }}
                >
                  {tier === 'all' ? 'All' : tier === 'low' ? 'CR ≤1' : tier === 'mid' ? 'CR 2–5' : 'CR 6+'}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', maxHeight: '380px', overflowY: 'auto' }}>
              {filteredPresets.map((m) => (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    padding: '4px 6px',
                    borderRadius: '3px',
                    border: '0.5px solid rgba(200, 169, 110, 0.35)',
                    background: 'rgba(200, 169, 110, 0.08)',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
                      {m.name}{' '}
                      <span style={{ fontSize: '8.5px', color: 'var(--inkm)', fontFamily: 'var(--font-body)' }}>
                        (CR {m.cr} • {m.size} {m.creatureType})
                      </span>
                    </div>
                    <div style={{ fontSize: '8px', color: 'var(--inkl)' }} title={m.notes}>
                      HP {m.hp} | AC {m.ac} (Tch {m.acTouch}, Flat {m.acFlat}) | Saves +{m.fort}/+{m.ref}/+{m.wil} | Init {m.init >= 0 ? `+${m.init}` : m.init}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-p"
                    onClick={() => addMonsterToRoster(m)}
                    style={{ fontSize: '8.5px', padding: '2px 8px', height: '20px', whiteSpace: 'nowrap' }}
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Encounter Summary & Custom Monster */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div className="panel">
        <div className="phdr" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>⚖️ Encounter Summary</h2>
          {roster.length > 0 && (
            <button
              type="button"
              className="xbtn xbtn-del"
              onClick={() => setRoster([])}
              style={{ fontSize: '8px', padding: '1px 5px' }}
            >
              Clear
            </button>
          )}
        </div>
        <div className="pbody" style={{ padding: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* Metrics Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', textAlign: 'center' }}>
            <div style={{ padding: '5px', border: '0.5px solid var(--pb)', borderRadius: '3px', background: 'rgba(200, 169, 110, 0.1)' }}>
              <div style={{ fontSize: '7.5px', color: 'var(--inkl)' }}>Encounter Level</div>
              <div style={{ fontSize: '14px', fontWeight: 'bold', fontFamily: 'var(--font-title)', color: 'var(--red)' }}>
                EL {summary.elLabel}
              </div>
            </div>
            <div style={{ padding: '5px', border: '0.5px solid var(--pb)', borderRadius: '3px', background: 'rgba(200, 169, 110, 0.1)' }}>
              <div style={{ fontSize: '7.5px', color: 'var(--inkl)' }}>Difficulty (APL {apl})</div>
              <div style={{ fontSize: '11px', fontWeight: 'bold', fontFamily: 'var(--font-title)', color: summary.difficulty.color, marginTop: '2px' }}>
                {summary.difficulty.label}
              </div>
            </div>
            <div style={{ padding: '5px', border: '0.5px solid var(--pb)', borderRadius: '3px', background: 'rgba(200, 169, 110, 0.1)' }}>
              <div style={{ fontSize: '7.5px', color: 'var(--inkl)' }}>Total XP</div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--ink)', marginTop: '1px' }}>
                {summary.totalXP.toLocaleString()}
              </div>
            </div>
            <div style={{ padding: '5px', border: '0.5px solid var(--pb)', borderRadius: '3px', background: 'rgba(200, 169, 110, 0.1)' }}>
              <div style={{ fontSize: '7.5px', color: 'var(--inkl)' }}>XP / Player ({partySize})</div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e8449', marginTop: '1px' }}>
                {summary.xpPerPlayer.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Selected Roster */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minHeight: '140px', maxHeight: '260px', overflowY: 'auto' }}>
            {roster.length === 0 ? (
              <div className="empty-msg" style={{ padding: '32px 0', fontSize: '9.5px', fontStyle: 'italic', color: 'var(--inkl)', textAlign: 'center' }}>
                Add monsters from the left to build your encounter and calculate EL / XP.
              </div>
            ) : (
              roster.map((entry) => (
                <div
                  key={entry.preset.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    padding: '4px 6px',
                    borderRadius: '3px',
                    border: '0.5px solid var(--pb)',
                    background: 'rgba(255, 255, 255, 0.35)',
                  }}
                >
                  <div style={{ textAlign: 'left' }}>
                    <strong style={{ fontSize: '9.5px', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
                      {entry.preset.name}
                    </strong>{' '}
                    <span style={{ fontSize: '8px', color: 'var(--inkm)' }}>
                      (CR {entry.preset.cr} • HP {entry.preset.hp} • AC {entry.preset.ac})
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <button type="button" className="xbtn" onClick={() => updateCount(entry.preset.id, -1)} style={{ padding: '0 6px' }}>
                      -
                    </button>
                    <span style={{ minWidth: '20px', textAlign: 'center', fontWeight: 'bold', fontSize: '10px' }}>
                      ×{entry.count}
                    </span>
                    <button type="button" className="xbtn" onClick={() => updateCount(entry.preset.id, 1)} style={{ padding: '0 6px' }}>
                      +
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            className="btn btn-p"
            disabled={roster.length === 0}
            onClick={handleSpawnIntoCombat}
            style={{
              width: '100%',
              padding: '6px 12px',
              fontFamily: 'var(--font-title)',
              fontSize: '11px',
              fontWeight: 'bold',
              opacity: roster.length === 0 ? 0.55 : 1,
              cursor: roster.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            ⚔️ Add {summary.totalMonsters} {summary.totalMonsters === 1 ? 'Enemy' : 'Enemies'} to Combat
          </button>
        </div>
      </div>

      {/* Custom Enemy / Non-SRD Monster */}
      <div className="panel">
        <div className="phdr">
          <h2>➕ Custom Enemy / Non-SRD Monster</h2>
        </div>
        <div className="pbody" style={{ padding: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 48px 54px 48px 50px auto', gap: '6px', alignItems: 'end' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '8px', color: 'var(--inkm)', fontWeight: 'bold', textAlign: 'left' }}>
              <span>Name</span>
              <input
                type="text"
                className="cinput"
                placeholder="e.g. Mind Flayer"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                style={{ width: '100%', height: '20px', fontSize: '9.5px', padding: '0 5px', boxSizing: 'border-box' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '8px', color: 'var(--inkm)', fontWeight: 'bold', textAlign: 'center' }}>
              <span>CR</span>
              <input
                type="text"
                className="cinput"
                value={customCR}
                onChange={(e) => setCustomCR(e.target.value)}
                title="Challenge Rating (e.g. 8 or 1/2)"
                style={{ width: '100%', height: '20px', fontSize: '9.5px', textAlign: 'center', boxSizing: 'border-box' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '8px', color: 'var(--inkm)', fontWeight: 'bold', textAlign: 'center' }}>
              <span>HP</span>
              <input
                type="number"
                className="cinput"
                value={customHP}
                onChange={(e) => setCustomHP(e.target.value)}
                title="Hit Points"
                style={{ width: '100%', height: '20px', fontSize: '9.5px', textAlign: 'center', boxSizing: 'border-box' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '8px', color: 'var(--inkm)', fontWeight: 'bold', textAlign: 'center' }}>
              <span>AC</span>
              <input
                type="number"
                className="cinput"
                value={customAC}
                onChange={(e) => setCustomAC(e.target.value)}
                title="Armor Class"
                style={{ width: '100%', height: '20px', fontSize: '9.5px', textAlign: 'center', boxSizing: 'border-box' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '8px', color: 'var(--inkm)', fontWeight: 'bold', textAlign: 'center' }}>
              <span>Init</span>
              <input
                type="number"
                className="cinput"
                value={customInit}
                onChange={(e) => setCustomInit(e.target.value)}
                title="Initiative Modifier"
                style={{ width: '100%', height: '20px', fontSize: '9.5px', textAlign: 'center', boxSizing: 'border-box' }}
              />
            </label>
            <button
              type="button"
              className="btn btn-p"
              onClick={handleAddCustomToRoster}
              style={{ fontSize: '9px', padding: '0 10px', height: '20px', whiteSpace: 'nowrap' }}
            >
              + Add
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};
