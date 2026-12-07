/**
 * @module    DMAudioControls
 * @summary   DM-side WebRTC Tab-Audio Broadcast dock panel (collapsed pill and expanded control card)
 *            with live VU meter, smooth party ducking, mute-all, source switcher, and listener status list.
 * @exports   DMAudioControls
 * @reads     TableAudioContext (host snapshot, tabCaptureSupport, isDockCollapsed)
 * @stateOps  none (invokes TableAudioContext host actions)
 * @depends   TableAudioContext
 */

import React, { useEffect, useState } from 'react';
import { useTableAudio } from '../../context/TableAudioContext.tsx';
import { AudioVuMeter } from './AudioVuMeter.tsx';
import type { AudioConnectionState } from '../../types/audio.ts';

function getListenerDot(state: AudioConnectionState): { color: string; label: string } {
  if (state === 'connected') return { color: '#16a34a', label: 'Connected' };
  if (state === 'connecting') return { color: '#d97706', label: 'Connecting…' };
  if (state === 'reconnecting') return { color: '#d97706', label: 'Reconnecting…' };
  if (state === 'failed') return { color: '#dc2626', label: 'Failed' };
  return { color: '#6b7280', label: 'Idle' };
}

export const DMAudioControls: React.FC = () => {
  const {
    host,
    tabCaptureSupport,
    isDockCollapsed,
    setDockCollapsed,
    setDockOpen,
    startBroadcast,
    switchTabSource,
    stopBroadcast,
    setHostMasterGain,
    toggleHostDucking,
    toggleHostMuteAll,
    clearHostError,
    getHostAudioLevel,
  } = useTableAudio();

  const [vuLevel, setVuLevel] = useState(0);

  useEffect(() => {
    if (!host.isLive) {
      setVuLevel(0);
      return;
    }
    const timer = window.setInterval(() => {
      setVuLevel(getHostAudioLevel());
    }, 90);
    return () => window.clearInterval(timer);
  }, [host.isLive, getHostAudioLevel]);

  const connectedCount = host.listeners.filter((l) => l.state === 'connected').length;

  // Collapsed compact bar when live
  if (isDockCollapsed && host.isLive) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'linear-gradient(180deg, #fcf7e8 0%, #efe1be 100%)',
          border: '1.5px solid #991b1b',
          borderRadius: '6px',
          padding: '5px 10px',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.28)',
          fontFamily: 'var(--font-body)',
          fontSize: '11px',
          color: 'var(--ink)',
        }}
      >
        <span style={{ fontWeight: 'bold', color: '#991b1b', fontFamily: 'var(--font-title)', fontSize: '10.5px' }}>
          🔴 Live · {connectedCount} 🎧
        </span>
        <AudioVuMeter level={vuLevel} compact />
        <button
          type="button"
          className="btn"
          onClick={toggleHostDucking}
          style={{
            fontSize: '9.5px',
            padding: '2px 6px',
            background: host.isDucked ? '#fef3c7' : undefined,
            borderColor: host.isDucked ? '#b45309' : undefined,
          }}
          title="Duck party stream volume to 25% for announcements"
        >
          🗣️ {host.isDucked ? '25%' : 'Duck'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={toggleHostMuteAll}
          style={{ fontSize: '10px', padding: '2px 6px' }}
          title={host.isMutedAll ? 'Unmute stream for players' : 'Mute stream for all players'}
        >
          {host.isMutedAll ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => void stopBroadcast()}
          style={{ fontSize: '10px', padding: '2px 6px', color: '#991b1b' }}
          title="Stop Table Audio broadcast"
        >
          ⏹
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => setDockCollapsed(false)}
          style={{ fontSize: '10px', padding: '2px 6px' }}
          title="Expand audio controls"
        >
          ▲
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        width: '286px',
        background: 'linear-gradient(180deg, #fdf8eb 0%, #f1e4c4 100%)',
        border: `1.5px solid ${host.isLive ? '#991b1b' : 'var(--pb)'}`,
        borderRadius: '6px',
        boxShadow: '0 6px 22px rgba(0, 0, 0, 0.3)',
        overflow: 'hidden',
        fontFamily: 'var(--font-body)',
        color: 'var(--ink)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 10px',
          background: host.isLive
            ? 'linear-gradient(90deg, rgba(153, 27, 27, 0.14), rgba(200, 169, 110, 0.2))'
            : 'rgba(200, 169, 110, 0.2)',
          borderBottom: '1px solid var(--pb)',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-title)',
            fontSize: '11px',
            fontWeight: 'bold',
            color: host.isLive ? '#991b1b' : 'var(--red)',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          <span>{host.isLive ? '🔴 LIVE' : '🎵'}</span>
          <span>Table Audio (DM)</span>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {host.isLive && (
            <button
              type="button"
              onClick={() => setDockCollapsed(true)}
              style={{
                background: 'transparent',
                border: '1px solid var(--pb)',
                borderRadius: '3px',
                cursor: 'pointer',
                fontSize: '10px',
                padding: '1px 6px',
                color: 'var(--inkm)',
              }}
              title="Minimize to compact bar"
            >
              —
            </button>
          )}
          <button
            type="button"
            onClick={() => setDockOpen(false)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: '12px',
              padding: '1px 4px',
              color: 'var(--inkm)',
            }}
            title={host.isLive ? 'Hide panel (stream stays live)' : 'Close panel'}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {host.error && (
          <div
            style={{
              background: 'rgba(220, 38, 38, 0.1)',
              border: '1px solid rgba(220, 38, 38, 0.35)',
              borderRadius: '4px',
              padding: '6px 8px',
              fontSize: '10px',
              color: '#991b1b',
              display: 'flex',
              justifyContent: 'space-between',
              gap: '6px',
            }}
          >
            <span>⚠️ {host.error}</span>
            <button
              type="button"
              onClick={clearHostError}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: '#991b1b',
                fontWeight: 'bold',
                padding: 0,
              }}
            >
              ✕
            </button>
          </div>
        )}

        {!host.isLive ? (
          <>
            <p style={{ margin: 0, fontSize: '10.5px', color: 'var(--inkm)', lineHeight: 1.4 }}>
              Stream ad-free, spoiler-free stereo audio directly from any browser tab (YouTube
              Premium, Spotify, Syrinscape) to all players at your table.
            </p>

            {!tabCaptureSupport.supported ? (
              <div
                style={{
                  background: 'rgba(180, 83, 9, 0.1)',
                  border: '1px solid rgba(180, 83, 9, 0.35)',
                  borderRadius: '4px',
                  padding: '6px 8px',
                  fontSize: '10px',
                  color: '#92400e',
                  lineHeight: 1.35,
                }}
              >
                ⚠️ {tabCaptureSupport.reason}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-p"
                  onClick={() => void startBroadcast()}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    justifyContent: 'center',
                  }}
                >
                  🎙️ Select Browser Tab &amp; Go Live
                </button>
                <div style={{ fontSize: '9.5px', color: 'var(--inkl)', fontStyle: 'italic', lineHeight: 1.35 }}>
                  ℹ️ Tip: Choose a single music tab and check <strong>&ldquo;Share tab audio&rdquo;</strong>{' '}
                  (avoid System Audio so Discord voice won&apos;t echo).
                </div>
              </>
            )}
          </>
        ) : (
          <>
            {/* Active Source & Live VU Meter */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.55)',
                border: '1px solid var(--pb)',
                borderRadius: '4px',
                padding: '6px 8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 'bold',
                    color: 'var(--ink)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={host.sourceLabel}
                >
                  Source: {host.sourceLabel || 'Browser Tab'}
                </span>
                <AudioVuMeter level={vuLevel} />
              </div>
              <div style={{ fontSize: '9px', color: 'var(--inkl)' }}>
                Opus Stereo · 128 kbps · Ad-Free &amp; Spoiler-Free
              </div>
            </div>

            {/* Stream Gain & Ducking */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px' }}>
                <span style={{ whiteSpace: 'nowrap', fontWeight: 'bold' }}>📢 Gain</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={host.masterGain}
                  onChange={(e) => setHostMasterGain(Number(e.target.value))}
                  style={{ flex: 1, cursor: 'pointer', accentColor: 'var(--red)' }}
                  aria-label="Party stream gain"
                />
                <span style={{ width: '30px', textAlign: 'right', fontFamily: 'monospace', fontSize: '10px' }}>
                  {host.masterGain}%
                </span>
              </div>

              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={toggleHostDucking}
                  style={{
                    flex: 1,
                    fontSize: '10px',
                    padding: '4px 6px',
                    background: host.isDucked ? '#fef3c7' : undefined,
                    borderColor: host.isDucked ? '#b45309' : undefined,
                    fontWeight: host.isDucked ? 'bold' : 'normal',
                  }}
                  title="Smoothly duck music to 25% while speaking"
                >
                  🗣️ {host.isDucked ? 'Ducked (25%)' : 'Duck 25%'}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={toggleHostMuteAll}
                  style={{
                    flex: 1,
                    fontSize: '10px',
                    padding: '4px 6px',
                    background: host.isMutedAll ? 'rgba(220, 38, 38, 0.12)' : undefined,
                    borderColor: host.isMutedAll ? '#dc2626' : undefined,
                    color: host.isMutedAll ? '#991b1b' : undefined,
                  }}
                >
                  {host.isMutedAll ? '🔇 Muted All' : '🔊 Mute All'}
                </button>
              </div>
            </div>

            {/* Listeners List */}
            <div
              style={{
                borderTop: '0.5px solid var(--pb)',
                paddingTop: '6px',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
              }}
            >
              <div style={{ fontSize: '9.5px', fontWeight: 'bold', color: 'var(--inkm)', fontFamily: 'var(--font-title)' }}>
                Listeners ({connectedCount}/{host.listeners.length})
              </div>
              {host.listeners.length === 0 ? (
                <div style={{ fontSize: '9.5px', color: 'var(--inkl)', fontStyle: 'italic' }}>
                  Waiting for players to click &ldquo;Join Audio&rdquo;…
                </div>
              ) : (
                <div style={{ maxHeight: '84px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  {host.listeners.map((listener) => {
                    const dot = getListenerDot(listener.state);
                    return (
                      <div
                        key={listener.peerKey}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: '10px',
                          padding: '1px 2px',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <span
                            style={{
                              width: '7px',
                              height: '7px',
                              borderRadius: '50%',
                              background: dot.color,
                              display: 'inline-block',
                            }}
                          />
                          <span>{listener.name}</span>
                        </span>
                        <span style={{ fontSize: '9px', color: 'var(--inkl)' }}>{dot.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div style={{ display: 'flex', gap: '6px', borderTop: '0.5px solid var(--pb)', paddingTop: '6px' }}>
              <button
                type="button"
                className="btn"
                onClick={() => void switchTabSource()}
                style={{ flex: 1, fontSize: '10px', padding: '4px 6px' }}
                title="Switch to a different music tab without disconnecting players"
              >
                🔄 Change Tab
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void stopBroadcast()}
                style={{
                  flex: 1,
                  fontSize: '10px',
                  padding: '4px 6px',
                  color: '#991b1b',
                  borderColor: 'rgba(153, 27, 27, 0.4)',
                }}
              >
                ⏹ Stop Stream
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
