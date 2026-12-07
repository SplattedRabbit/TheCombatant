/**
 * @module    DMToolbox
 * @summary   DM Side Panel Toolbox component managing concentrations, message broadcasts, and quick rules reference.
 * @exports   DMToolbox
 * @reads     state.concentrations, CombatRules.CONDITIONS, state.combatants
 * @stateOps  CombatState.addConcentration, CombatState.updateConcentrationField, CombatState.removeConcentration
 * @depends   React, @core/state.js, @core/rules.js, @core/network/NetworkManager.js, @core/ui/dialogs/BaseDialogs.js
 */

import React, { useState } from 'react';
import { CombatState } from '@core/state.js';
import { realtimeManager } from '../../services/network/RealtimeManager.ts';
import { showCustomAlert } from '@core/ui/components/dialogs.js';
import type { Combatant, CombatLogEntry } from '../../types/combat';

interface ConcentrationSpell {
  id: string;
  who: string;
  spell: string;
  dur: number;
}

interface DMToolboxProps {
  concentrations: ConcentrationSpell[];
  combatants: Combatant[];
  combatLog?: CombatLogEntry[];
}

export const DMToolbox: React.FC<DMToolboxProps> = ({ concentrations, combatants, combatLog = [] }) => {
  const [trackerTab, setTrackerTab] = useState<'tracker' | 'log'>('tracker');
  // Concentration inputs
  const [cWho, setCWho] = useState('');
  const [cSpell, setCSpell] = useState('');
  const [cDur, setCDur] = useState('');

  // Message inputs
  const [messageTarget, setMessageTarget] = useState('all');
  const [messageText, setMessageText] = useState('');

  // Add concentration spell
  const handleAddConc = () => {
    if (!cWho.trim() || !cSpell.trim()) return;
    const durVal = parseInt(cDur) || 0;
    CombatState.addConcentration(cWho.trim(), cSpell.trim(), durVal);
    setCWho('');
    setCSpell('');
    setCDur('');
  };

  // Update concentration spell
  const handleUpdateConcField = (id: string, key: 'spell' | 'dur', value: string) => {
    const val = key === 'dur' ? (parseInt(value) || 0) : value;
    CombatState.updateConcentrationField(id, key, val);
  };

  // Remove concentration spell
  const handleRemoveConc = (id: string) => {
    CombatState.removeConcentration(id);
  };

  const players = combatants.filter(c => c.type === 'p');

  // Send Spielleiter message
  const handleSendMessage = async () => {
    const text = messageText.trim();
    if (!text) return;

    if (realtimeManager.getStatus() !== 'connected') {
      showCustomAlert('Nicht verbunden', 'Du bist aktuell mit keinem Live-Spieltisch verbunden. Bitte überprüfe den Raum-Code.', 'OK', '⚠️');
      return;
    }

    const selectedPlayer = players.find(p => p.id === messageTarget);

    const packet = {
      type: 'dm_message',
      text: text,
      targetPCId: messageTarget,
      targetPCName: selectedPlayer ? selectedPlayer.name : undefined,
      sender: 'Dungeon Master'
    };

    const success = await realtimeManager.broadcastDiff(packet);
    if (success) {
      setMessageText('');
      showCustomAlert('Nachricht gesendet', 'Die Nachricht wurde erfolgreich übermittelt.', 'OK', '✉️');
    } else {
      showCustomAlert('Übertragungsfehler', 'Die Nachricht konnte nicht übermittelt werden. Bitte Verbindung prüfen.', 'OK', '⚠️');
    }
  };

  return (
    <div className="dm-side-col" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      
      {/* 1. Concentration Spells & Combat Event Log Panel */}
      <div className="panel">
        <div
          className="phdr"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', paddingRight: '6px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              type="button"
              onClick={() => setTrackerTab('tracker')}
              style={{
                background: trackerTab === 'tracker' ? 'rgba(139, 26, 26, 0.14)' : 'transparent',
                border: trackerTab === 'tracker' ? '0.5px solid var(--red)' : '0.5px solid transparent',
                borderRadius: '2px',
                color: trackerTab === 'tracker' ? 'var(--red)' : 'var(--inkm)',
                fontFamily: 'var(--font-title)',
                fontSize: '8.5px',
                fontWeight: 'bold',
                padding: '1px 5px',
                cursor: 'pointer',
              }}
            >
              🔮 Tracker ({concentrations.length})
            </button>
            <button
              type="button"
              onClick={() => setTrackerTab('log')}
              style={{
                background: trackerTab === 'log' ? 'rgba(139, 26, 26, 0.14)' : 'transparent',
                border: trackerTab === 'log' ? '0.5px solid var(--red)' : '0.5px solid transparent',
                borderRadius: '2px',
                color: trackerTab === 'log' ? 'var(--red)' : 'var(--inkm)',
                fontFamily: 'var(--font-title)',
                fontSize: '8.5px',
                fontWeight: 'bold',
                padding: '1px 5px',
                cursor: 'pointer',
              }}
            >
              📜 Event Log ({combatLog.length})
            </button>
          </div>
          {trackerTab === 'log' && combatLog.length > 0 && (
            <button
              type="button"
              onClick={() => CombatState.clearCombatLog()}
              className="xbtn xbtn-del no-print"
              style={{ fontSize: '7.5px', padding: '0 4px', height: '14px' }}
              title="Clear Combat Event Log"
            >
              Clear
            </button>
          )}
        </div>
        <div className="pbody" style={{ padding: '4px 5px' }}>
          {trackerTab === 'log' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', maxHeight: '190px', overflowY: 'auto' }}>
              {combatLog.length === 0 ? (
                <div className="empty-msg" style={{ padding: '8px 0', fontSize: '8.5px', fontStyle: 'italic', color: 'var(--inkl)', textAlign: 'center' }}>
                  No combat events yet
                </div>
              ) : (
                combatLog.map((entry) => {
                  const badgeColor =
                    entry.category === 'damage'
                      ? '#a93226'
                      : entry.category === 'heal'
                      ? '#1e8449'
                      : entry.category === 'buff'
                      ? '#7d3c98'
                      : entry.category === 'round'
                      ? 'var(--red)'
                      : 'var(--inkm)';
                  return (
                    <div
                      key={entry.id}
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: '4px',
                        fontSize: '8.5px',
                        lineHeight: 1.25,
                        padding: '2px 3px',
                        borderBottom: '0.5px dashed rgba(200, 169, 110, 0.25)',
                        textAlign: 'left',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-title)',
                          fontWeight: 'bold',
                          fontSize: '7.5px',
                          color: badgeColor,
                          minWidth: '22px',
                        }}
                      >
                        R{entry.round}
                      </span>
                      <span style={{ color: 'var(--ink)', flex: 1 }}>{entry.text}</span>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '58px 1fr 26px 18px',
                gap: '2px',
                fontFamily: 'var(--font-title)',
                fontSize: '7.5px',
                color: 'var(--inkl)',
                padding: '1px 0 3px',
                letterSpacing: '0.3px'
              }}>
                <span>Caster</span>
                <span>Spell</span>
                <span>Rounds</span>
                <span>✕</span>
              </div>

          <div id="concRows" style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {concentrations.length === 0 ? (
              <div className="empty-msg" style={{ padding: '3px 0', fontSize: '8.5px', fontStyle: 'italic', color: 'var(--inkl)', textAlign: 'center' }}>
                No active concentration spells
              </div>
            ) : (
              concentrations.map(c => (
                <div key={c.id} className="conc-row" style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
                  <span style={{ width: '58px', color: 'var(--inkm)', fontStyle: 'italic', fontSize: '9px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.who}>
                    {c.who}
                  </span>
                  <input
                    type="text"
                    className="conc-in spell-input"
                    value={c.spell}
                    onChange={(e) => handleUpdateConcField(c.id, 'spell', e.target.value)}
                    style={{ flex: 1, fontSize: '8.5px', height: '14px', padding: '0 2px' }}
                  />
                  <input
                    type="number"
                    className="conc-in spell-dur"
                    value={c.dur || ''}
                    placeholder="∞"
                    onChange={(e) => handleUpdateConcField(c.id, 'dur', e.target.value)}
                    style={{ width: '26px', textAlign: 'center', fontSize: '8.5px', height: '14px', padding: '0' }}
                    title="Rounds"
                  />
                  <button
                    className="xbtn xbtn-del delete-spell-btn"
                    onClick={() => handleRemoveConc(c.id)}
                    style={{ padding: '1px 4px', height: '14px', fontSize: '8.5px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add form */}
          <div className="no-print" style={{ marginTop: '5px', display: 'flex', gap: '3px', alignItems: 'center' }}>
            <input
              className="conc-in"
              type="text"
              value={cWho}
              onChange={(e) => setCWho(e.target.value)}
              style={{ width: '55px', height: '15px', fontSize: '8.5px', padding: '0 2px' }}
              placeholder="Name"
            />
            <input
              className="conc-in"
              type="text"
              value={cSpell}
              onChange={(e) => setCSpell(e.target.value)}
              style={{ flex: 1, minWidth: '55px', height: '15px', fontSize: '8.5px', padding: '0 2px' }}
              placeholder="Spell..."
            />
            <input
              className="conc-in"
              type="number"
              value={cDur}
              onChange={(e) => setCDur(e.target.value)}
              style={{ width: '26px', height: '15px', fontSize: '8.5px', padding: '0', textAlign: 'center' }}
              placeholder="Rds"
            />
            <button
              className="btn btn-p"
              onClick={handleAddConc}
              style={{ fontSize: '8px', padding: '2px 7px', height: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              +
            </button>
          </div>
          </>
          )}
        </div>
      </div>

      {/* 2. DM Message Panel */}
      <div className="panel no-print">
        <div className="phdr"><h2>📜 Message to Players</h2></div>
        <div className="pbody" style={{ padding: '5px 6px' }}>
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center', marginBottom: '4px' }}>
            <label style={{ fontSize: '8.5px', fontWeight: 'bold', color: 'var(--inkm)' }}>Recipient:</label>
            <select
              className="cinput"
              value={messageTarget}
              onChange={(e) => setMessageTarget(e.target.value)}
              style={{ flex: 1, height: '16px', fontSize: '8px', padding: '0 2px' }}
            >
              <option value="all">All Players</option>
              {players.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <textarea
            className="cinput"
            rows={2}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            style={{ width: '100%', fontFamily: 'var(--font-body)', fontSize: '9px', resize: 'vertical', marginBottom: '4px', boxSizing: 'border-box' }}
            placeholder="Write a message to players (e.g. secret discoveries)..."
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              className="btn btn-p"
              onClick={handleSendMessage}
              style={{ fontSize: '8px', padding: '2px 8px', height: '16px', lineHeight: '10px' }}
            >
              Send ✉️
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
