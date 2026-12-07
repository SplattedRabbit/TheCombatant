/**
 * @module    TableAudioDock
 * @summary   Portal-mounted corner dock for DM Table Audio Broadcast and Player Table Audio controls.
 *            Follows AGENT.md §6.2 portal and zoom scaling invariants (`createPortal` to `document.body`,
 *            `zoom: var(--app-scale, 1)`, `.no-print`, below modal z-index).
 * @exports   TableAudioDock
 * @reads     TableAudioContext
 * @stateOps  none
 * @depends   react-dom, TableAudioContext, DMAudioControls, PlayerAudioControls
 */

import React from 'react';
import { createPortal } from 'react-dom';
import { useOptionalTableAudio } from '../../context/TableAudioContext.tsx';
import { DMAudioControls } from './DMAudioControls.tsx';
import { PlayerAudioControls } from './PlayerAudioControls.tsx';

export const TableAudioDock: React.FC = () => {
  const audio = useOptionalTableAudio();
  if (!audio || typeof document === 'undefined') return null;

  const showHostDock =
    audio.role === 'host' &&
    audio.canBroadcastAudio &&
    audio.isDockOpen;

  const showPlayerDock =
    audio.role === 'player' &&
    audio.client.isTableConnected &&
    (audio.client.invitePending || audio.client.isListening);

  if (!showHostDock && !showPlayerDock) {
    return null;
  }

  return createPortal(
    <div
      className="no-print"
      style={{
        position: 'fixed',
        right: '14px',
        bottom: '14px',
        zIndex: 1500,
        zoom: 'var(--app-scale, 1)' as any,
      }}
    >
      {showHostDock ? <DMAudioControls /> : <PlayerAudioControls />}
    </div>,
    document.body
  );
};
