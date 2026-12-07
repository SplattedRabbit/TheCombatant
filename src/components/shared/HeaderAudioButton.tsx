/**
 * @module    HeaderAudioButton
 * @summary   Compact parchment header button for DMHeader and PCHeaderInfo.
 *            Hidden completely for unauthorized DM accounts and offline/idle players.
 * @exports   HeaderAudioButton
 * @reads     TableAudioContext
 * @stateOps  none
 * @depends   TableAudioContext
 */

import React from 'react';
import { useOptionalTableAudio } from '../../context/TableAudioContext.tsx';

export const HeaderAudioButton: React.FC = () => {
  const audio = useOptionalTableAudio();
  if (!audio) return null;

  // DM Header Button — strictly visible only when `canBroadcastAudio` is enabled for this account
  if (audio.role === 'host') {
    if (!audio.canBroadcastAudio) return null;

    const connectedCount = audio.host.listeners.filter((l) => l.state === 'connected').length;
    const totalListeners = audio.host.listeners.length;

    return (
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
          {audio.host.isLive
            ? `Live · ${connectedCount} 🎧`
            : 'Stream Audio'}
        </span>
      </button>
    );
  }

  // Player Header Button — only visible when connected to a table and DM is streaming
  if (audio.role === 'player') {
    if (!audio.client.isTableConnected || !audio.client.hostLive) {
      return null;
    }

    if (!audio.client.isListening) {
      return (
        <button
          type="button"
          onClick={() => void audio.joinAudio()}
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
        onClick={audio.toggleClientMute}
        className="hdr-action-btn"
        style={
          audio.client.muted
            ? { opacity: 0.8 }
            : {
                background: 'linear-gradient(180deg, #ecfdf5 0%, #d1fae5 100%)',
                borderColor: '#059669',
                color: '#065f46',
                fontWeight: 'bold',
              }
        }
        title={
          audio.client.muted
            ? 'Table Audio muted — click to unmute'
            : 'Listening to DM Table Audio — click to mute'
        }
      >
        <span>{audio.client.muted ? '🔇' : '🔊'}</span>
        <span>{audio.client.muted ? 'Muted' : 'Table Audio'}</span>
      </button>
    );
  }

  return null;
};

