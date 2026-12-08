/**
 * @module    HeaderAudioButton
 * @summary   Header action button and anchored popover for DM Table Audio Broadcast and Player Table Audio.
 *            Includes live VU meter & 1-click Duck button for DM hosts, auto-open invite popover
 *            and 1-tap playback unlock for players, plus viewport-aware dropdown alignment.
 * @exports   HeaderAudioButton
 * @reads     TableAudioContext
 * @stateOps  none (invokes TableAudioContext actions)
 * @depends   TableAudioContext, AudioVuMeter, DMAudioControls, PlayerAudioControls
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useOptionalTableAudio } from '../../context/TableAudioContext.tsx';
import { AudioVuMeter } from './AudioVuMeter.tsx';
import { DMAudioControls } from './DMAudioControls.tsx';
import { PlayerAudioControls } from './PlayerAudioControls.tsx';

const HOST_POPOVER_WIDTH = 286;
const PLAYER_POPOVER_WIDTH = 305;
const VIEWPORT_MARGIN = 8;

export const HeaderAudioButton: React.FC = () => {
  const audio = useOptionalTableAudio();
  const containerRef = useRef<HTMLDivElement>(null);
  const [align, setAlign] = useState<'left' | 'right'>('right');
  const [vuLevel, setVuLevel] = useState(0);
  const prevInviteRef = useRef(false);

  const isHost = audio?.role === 'host' && audio.canBroadcastAudio;
  const isPlayer = audio?.role === 'player' && audio.client.isTableConnected && audio.client.hostLive;
  const isHostLive = Boolean(isHost && audio?.host.isLive);
  const isOpen = Boolean(audio?.isDockOpen && (isHost || isPlayer));
  const popoverWidth = isHost ? HOST_POPOVER_WIDTH : PLAYER_POPOVER_WIDTH;

  // Poll host VU meter only while live
  useEffect(() => {
    if (!isHostLive || !audio) {
      setVuLevel(0);
      return;
    }
    const timer = window.setInterval(() => {
      setVuLevel(audio.getHostAudioLevel());
    }, 90);
    return () => window.clearInterval(timer);
  }, [isHostLive, audio]);

  // Auto-open player popover once when a new DM stream invite arrives
  useEffect(() => {
    if (!audio || audio.role !== 'player') {
      prevInviteRef.current = false;
      return;
    }
    const inviteNow = audio.client.isTableConnected && audio.client.invitePending;
    if (inviteNow && !prevInviteRef.current) {
      audio.setDockOpen(true);
    }
    prevInviteRef.current = inviteNow;
  }, [audio, audio?.role, audio?.client.isTableConnected, audio?.client.invitePending]);

  // Close popover on outside click
  useEffect(() => {
    if (!isOpen || !audio) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        audio.setDockOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen, audio]);

  // Keep popover within viewport bounds (mirrors TablePresenceBar alignment)
  useLayoutEffect(() => {
    if (!isOpen || !containerRef.current) return;

    const updateAlignment = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const rawScale = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--app-scale')
      );
      const scale = Number.isFinite(rawScale) && rawScale > 0 ? rawScale : 1;
      const scaledWidth = popoverWidth * scale;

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
  }, [isOpen, popoverWidth]);

  if (!audio) return null;

  // DM Header Controls — strictly visible only when `canBroadcastAudio` is enabled
  if (audio.role === 'host') {
    if (!audio.canBroadcastAudio) return null;

    const connectedCount = audio.host.listeners.filter((l) => l.state === 'connected').length;
    const totalListeners = audio.host.listeners.length;

    return (
      <div ref={containerRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <button
          type="button"
          onClick={audio.toggleDockOpen}
          className="hdr-action-btn"
          style={
            audio.host.isLive
              ? {
                  background: 'linear-gradient(180deg, #fee2e2 0%, #fecaca 100%)',
                  borderColor: '#b91c1c',
                  color: '#7f1d1d',
                  fontWeight: 'bold',
                }
              : audio.isDockOpen
                ? {
                    background: 'linear-gradient(180deg, #fdf6e2 0%, #d8be7e 100%)',
                    borderColor: 'var(--gold)',
                  }
                : undefined
          }
          title={
            audio.host.isLive
              ? `Live Table Audio active (${connectedCount}/${totalListeners} listeners connected). Click to toggle controls.`
              : 'Open DM Table Audio Broadcast controls'
          }
        >
          <span>{audio.host.isLive ? '🔴' : '🎵'}</span>
          <span>
            {audio.host.isLive ? `Live · ${connectedCount} 🎧` : 'Stream Audio'}
          </span>
          {audio.host.isLive && <AudioVuMeter level={vuLevel} compact />}
          <span style={{ fontSize: '8px', opacity: 0.7 }}>{isOpen ? '▲' : '▼'}</span>
        </button>

        {audio.host.isLive && (
          <button
            type="button"
            onClick={audio.toggleHostDucking}
            className="hdr-action-btn"
            style={
              audio.host.isDucked
                ? {
                    background: 'linear-gradient(180deg, #fef3c7 0%, #fde68a 100%)',
                    borderColor: '#b45309',
                    color: '#78350f',
                    fontWeight: 'bold',
                  }
                : undefined
            }
            title={
              audio.host.isDucked
                ? 'Table Audio ducked to 25% — click to restore 100%'
                : 'Duck Table Audio to 25% for DM announcements'
            }
          >
            <span>🗣️</span>
            {audio.host.isDucked && <span>25%</span>}
          </button>
        )}

        {isOpen && (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              ...(align === 'left' ? { left: 0 } : { right: 0 }),
              zIndex: 1000,
              textAlign: 'left',
            }}
          >
            <DMAudioControls />
          </div>
        )}
      </div>
    );
  }

  // Player Header Controls — only visible when connected to a table and DM is streaming
  if (audio.role === 'player') {
    if (!audio.client.isTableConnected || !audio.client.hostLive) {
      return null;
    }

    const renderPlayerButton = () => {
      if (audio.client.needsPlaybackUnlock) {
        return (
          <button
            type="button"
            onClick={() => void audio.resumeClientPlayback()}
            className="hdr-action-btn"
            style={{
              background: 'linear-gradient(180deg, #fef3c7 0%, #fde68a 100%)',
              borderColor: '#b45309',
              color: '#78350f',
              fontWeight: 'bold',
            }}
            title="Tap to unlock Table Audio playback on this device"
          >
            <span>▶</span>
            <span>Enable Sound</span>
          </button>
        );
      }

      if (audio.client.invitePending) {
        return (
          <button
            type="button"
            onClick={audio.toggleDockOpen}
            className="hdr-action-btn"
            style={{
              background: 'linear-gradient(180deg, #fef3c7 0%, #fde68a 100%)',
              borderColor: '#b45309',
              color: '#78350f',
              fontWeight: 'bold',
            }}
            title="The DM is streaming Table Audio. Click to open audio invite."
          >
            <span>🎵</span>
            <span>Join Audio</span>
            <span style={{ fontSize: '8px', opacity: 0.7 }}>{isOpen ? '▲' : '▼'}</span>
          </button>
        );
      }

      if (!audio.client.isListening) {
        return (
          <button
            type="button"
            onClick={() => {
              audio.setDockOpen(true);
              void audio.joinAudio();
            }}
            className="hdr-action-btn"
            style={{
              background: 'linear-gradient(180deg, #fef3c7 0%, #fde68a 100%)',
              borderColor: '#b45309',
              color: '#78350f',
              fontWeight: 'bold',
            }}
            title="The DM is streaming Table Audio. Click to join live audio."
          >
            <span>🔇</span>
            <span>Join Audio</span>
          </button>
        );
      }

      return (
        <button
          type="button"
          onClick={audio.toggleDockOpen}
          className="hdr-action-btn"
          style={
            audio.client.muted
              ? { opacity: 0.85 }
              : isOpen
                ? {
                    background: 'linear-gradient(180deg, #fdf6e2 0%, #d8be7e 100%)',
                    borderColor: 'var(--gold)',
                    fontWeight: 'bold',
                  }
                : {
                    background: 'linear-gradient(180deg, #ecfdf5 0%, #d1fae5 100%)',
                    borderColor: '#059669',
                    color: '#065f46',
                    fontWeight: 'bold',
                  }
          }
          title="Open Table Audio volume & connection controls"
        >
          <span>{audio.client.muted ? '🔇' : '🔊'}</span>
          <span>{audio.client.muted ? 'Muted' : 'Table Audio'}</span>
          <span style={{ fontSize: '8px', opacity: 0.7 }}>{isOpen ? '▲' : '▼'}</span>
        </button>
      );
    };

    return (
      <div ref={containerRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
        {renderPlayerButton()}

        {isOpen && (audio.client.invitePending || audio.client.isListening) && (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              ...(align === 'left' ? { left: 0 } : { right: 0 }),
              zIndex: 1000,
              textAlign: 'left',
            }}
          >
            <PlayerAudioControls />
          </div>
        )}
      </div>
    );
  }

  return null;
};
