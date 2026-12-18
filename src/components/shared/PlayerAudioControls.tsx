/**
 * @module    PlayerAudioControls
 * @summary   Spoiler-free Player-side Table Audio opt-in invitation card and compact volume/status bar.
 *            Never displays track titles, URLs, or thumbnails.
 * @exports   PlayerAudioControls
 * @reads     TableAudioContext (client snapshot, isIOS)
 * @stateOps  none (invokes TableAudioContext client actions)
 * @depends   TableAudioContext
 */

import React, { useEffect, useState } from 'react';
import { useTableAudio } from '../../context/TableAudioContext.tsx';
import type { ClientAudioDiagnostics } from '../../types/audio.ts';

export const PlayerAudioControls: React.FC = () => {
  const {
    client,
    isIOS,
    joinAudio,
    leaveAudio,
    reconnectAudio,
    resumeClientPlayback,
    dismissInvite,
    setClientVolume,
    toggleClientMute,
    getClientAudioDiagnostics,
  } = useTableAudio();

  const [showDiag, setShowDiag] = useState(false);
  const [diag, setDiag] = useState<ClientAudioDiagnostics | null>(null);

  useEffect(() => {
    if (!showDiag || !client.isListening) return;
    let active = true;
    const poll = async () => {
      const next = await getClientAudioDiagnostics();
      if (active) setDiag(next);
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 1000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [showDiag, client.isListening, getClientAudioDiagnostics]);

  // 1. One-click Autoplay Opt-In invitation card (100% spoiler-free)
  if (client.invitePending) {
    return (
      <div
        style={{
          width: '272px',
          background: 'linear-gradient(180deg, #fdf8eb 0%, #f1e4c4 100%)',
          border: '1.5px solid #b45309',
          borderRadius: '6px',
          padding: '9px 11px',
          boxShadow: '0 6px 20px rgba(0, 0, 0, 0.28)',
          fontFamily: 'var(--font-body)',
          color: 'var(--ink)',
          display: 'flex',
          flexDirection: 'column',
          gap: '7px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '15px' }}>🎵</span>
          <div>
            <div style={{ fontFamily: 'var(--font-title)', fontSize: '11px', fontWeight: 'bold', color: 'var(--red)' }}>
              Live Table Audio Started
            </div>
            <div style={{ fontSize: '9.5px', color: 'var(--inkm)' }}>
              The DM is streaming ambient music for this session.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn"
            onClick={dismissInvite}
            style={{ fontSize: '10px', padding: '3px 8px' }}
          >
            Not now
          </button>
          <button
            type="button"
            className="btn btn-p"
            onClick={() => void joinAudio()}
            style={{ fontSize: '10px', padding: '3px 10px', fontWeight: 'bold' }}
          >
            🔊 Join Audio
          </button>
        </div>
      </div>
    );
  }

  // 2. Active compact listening bar
  if (!client.isListening) return null;

  const statusDotColor =
    client.connectionState === 'connected'
      ? '#16a34a'
      : client.connectionState === 'failed'
        ? '#dc2626'
        : '#d97706';

  const statusTooltip =
    client.connectionState === 'connected'
      ? 'Connected to DM Table Audio'
      : client.connectionState === 'failed'
        ? 'Connection failed — click Reconnect'
        : 'Connecting to DM Table Audio…';

  return (
    <div
      style={{
        background: 'linear-gradient(180deg, #fdf8eb 0%, #efe1be 100%)',
        border: '1.5px solid var(--pb)',
        borderRadius: '6px',
        padding: '7px 10px',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)',
        fontFamily: 'var(--font-body)',
        color: 'var(--ink)',
        display: 'flex',
        flexDirection: 'column',
        gap: '5px',
        width: 'max-content',
        minWidth: '292px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
        <span
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: statusDotColor,
            flexShrink: 0,
          }}
          title={statusTooltip}
        />
        <span
          style={{
            fontFamily: 'var(--font-title)',
            fontSize: '10.5px',
            fontWeight: 'bold',
            color: 'var(--red)',
            whiteSpace: 'nowrap',
          }}
        >
          {client.muted ? '🔇' : '🔊'} Table Audio
        </span>

        {isIOS ? (
          <span
            style={{ fontSize: '9px', color: 'var(--inkl)', fontStyle: 'italic', flex: 1 }}
            title="iOS controls audio volume via device hardware buttons"
          >
            Use device volume
          </span>
        ) : (
          <input
            type="range"
            min={0}
            max={100}
            value={client.muted ? 0 : client.volume}
            onChange={(e) => setClientVolume(Number(e.target.value))}
            style={{ flex: 1, minWidth: '72px', cursor: 'pointer', accentColor: 'var(--red)' }}
            aria-label="Table audio volume"
            title={`Volume: ${client.muted ? 0 : client.volume}%`}
          />
        )}

        <button
          type="button"
          className="btn"
          onClick={toggleClientMute}
          style={{ fontSize: '10px', padding: '2px 5px' }}
          title={client.muted ? 'Unmute Table Audio' : 'Mute Table Audio'}
        >
          {client.muted ? '🔇' : '🔊'}
        </button>

        <button
          type="button"
          className="btn"
          onClick={() => void reconnectAudio()}
          style={{ fontSize: '10px', padding: '2px 5px' }}
          title="Reconnect Table Audio stream"
        >
          🔄
        </button>

        <button
          type="button"
          className="btn"
          onClick={() => setShowDiag((v) => !v)}
          style={{
            fontSize: '10px',
            padding: '2px 5px',
            ...(showDiag ? { borderColor: 'var(--gold)', background: 'rgba(180, 83, 9, 0.12)' } : {}),
          }}
          title="Toggle live WebRTC audio diagnostics"
        >
          🩺
        </button>

        <button
          type="button"
          className="btn"
          onClick={() => void leaveAudio()}
          style={{ fontSize: '10px', padding: '2px 5px', color: 'var(--inkm)' }}
          title="Leave Table Audio"
        >
          ✕
        </button>
      </div>

      {showDiag && diag && (
        <div
          style={{
            fontSize: '9px',
            fontFamily: 'monospace',
            background: 'rgba(0, 0, 0, 0.06)',
            border: '1px solid rgba(139, 105, 20, 0.25)',
            borderRadius: '4px',
            padding: '4px 6px',
            lineHeight: 1.4,
            color: 'var(--ink)',
          }}
        >
          <div>
            ICE: {diag.iceState} | Session: {diag.audioSessionType ?? 'n/a'} | Ctx:{' '}
            {diag.audioContextState ?? 'none'} ({diag.webAudioActive ? 'on' : 'off'})
          </div>
          <div>
            RTP: {diag.bytesReceived} B / {diag.packetsReceived} pkts
            {diag.audioLevel !== null ? ` | Lvl: ${diag.audioLevel.toFixed(3)}` : ''}
          </div>
          <div>
            Track: {diag.trackReadyState ?? 'none'} (muted={String(diag.trackMuted)}) | El: paused=
            {String(diag.audioElPaused)} rs={diag.audioElReadyState ?? 'n/a'}
          </div>
          {diag.eventLog.length > 0 && (
            <div style={{ marginTop: '3px', maxHeight: '90px', overflowY: 'auto', opacity: 0.85 }}>
              {diag.eventLog.slice(-12).map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {client.needsPlaybackUnlock && (
        <button
          type="button"
          className="btn btn-p"
          onClick={() => void resumeClientPlayback()}
          style={{
            width: '100%',
            fontSize: '10px',
            padding: '4px 8px',
            fontWeight: 'bold',
            justifyContent: 'center',
          }}
        >
          ▶ Tap to Enable Sound
        </button>
      )}

      {client.error && !client.needsPlaybackUnlock && (
        <div style={{ fontSize: '9.5px', color: '#991b1b', lineHeight: 1.3 }}>
          ⚠️ {client.error}
        </div>
      )}
    </div>
  );
};

