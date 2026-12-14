/**
 * @module    RealtimeSyncBridge
 * @summary   Bridge connecting the vanilla CombatState / SyncProtocol with
 *            the Supabase RealtimeManager service for bi-directional live updates.
 */

import { realtimeManager } from './RealtimeManager.ts';
import { storageService } from '../storage/StorageService.ts';
import { getState, StateEvents, getActivePC, onStateSave, saveToStorage, isHostSession } from '../../../js/state.js';
import * as EncounterManager from '../../../js/state/EncounterManager.js';
import { applyIncomingDelta, getEncounterStateDiff, getPCStateDiff, isProcessingNetworkIncoming, clearCachedEncounterState, clearCachedPCState, isAuthorizedPCSender } from '../../../js/network/SyncProtocol.js';
import { logger } from '../../utils/logger.ts';

import type { CombatStateSnapshot, Combatant } from '../../types/combat.ts';
import type { RealtimeDiffPayload, RealtimeTurnPayload } from '../../types/realtime.ts';

export function clearSyncCaches(): void {
  clearCachedEncounterState();
  clearCachedPCState();
}

let isBridgeInitialized = false;
let previousHostPresent = false;
const recentlyRequestedSync = new Map<string, number>();

function buildEncounterSnapshot(state: CombatStateSnapshot) {
  return {
    meta: state?.meta || {},
    combatants: Array.isArray(state?.combatants) ? state.combatants : [],
    turn: typeof state?.turn === 'number' ? state.turn : 0,
    round: typeof state?.round === 'number' ? state.round : 1,
    concentrations: Array.isArray(state?.concentrations) ? state.concentrations : [],
  };
}

export function initRealtimeSyncBridge(): void {
  if (isBridgeInitialized) return;
  isBridgeInitialized = true;

  // Automatically broadcast local mutations to connected peers
  onStateSave(() => {
    broadcastStateChanges();
  });

  // 1. Listen for incoming Realtime diffs from remote peers
  realtimeManager.onEvent<RealtimeDiffPayload>('diff', (envelope) => {
    if (!envelope || !envelope.payload || !envelope.payload.diff) return;

    try {
      const state = getState();
      const role = isHostSession(state) ? 'host' : 'client';
      const packet = envelope.payload.diff;
      if (packet.type === 'dm_message') {
        logger.log('%c[RealtimeSyncBridge] Received dm_message:', 'color: #d97706;', packet.text, 'target:', packet.targetPCId, packet.targetPCName);
      }

      applyIncomingDelta(packet, role, {
        senderId: envelope.senderId,
        senderRole: realtimeManager.getSenderRole(envelope.senderId),
        hasPresenceHost: realtimeManager.hasPresenceHost(),
      });
      StateEvents.emit('pc_changed', getActivePC());
      StateEvents.emit('state_changed', getState());
    } catch (err) {
      logger.error('[RealtimeSyncBridge] Error applying incoming diff:', err);
    }
  });

  // 2. Listen for incoming turn / round advancements
  realtimeManager.onEvent<RealtimeTurnPayload>('turn_change', (envelope) => {
    if (!envelope || !envelope.payload) return;
    if (realtimeManager.hasPresenceHost() && realtimeManager.getSenderRole(envelope.senderId) !== 'host') {
      logger.warn('[RealtimeSyncBridge] Rejected turn_change from non-host sender:', envelope.senderId);
      return;
    }

    try {
      const state = getState();
      if (typeof envelope.payload.round === 'number') {
        state.round = envelope.payload.round;
      }
      if (typeof envelope.payload.activeIdx === 'number') {
        state.turn = envelope.payload.activeIdx;
      }
      StateEvents.emit('state_changed', state);
    } catch (err) {
      logger.error('[RealtimeSyncBridge] Error applying turn change:', err);
    }
  });

  // 3. Listen for direct PC sync payloads (DM side receives full PC sheet)
  realtimeManager.onEvent<{ pc?: Partial<Combatant> }>('pc_sync', (envelope) => {
    if (!envelope || !envelope.payload || !envelope.payload.pc) return;

    try {
      const state = getState();
      if (isHostSession(state)) {
        if (!isAuthorizedPCSender(envelope.payload.pc?.id, envelope.senderId)) {
          logger.warn('[RealtimeSyncBridge] Rejected pc_sync for foreign PC:', envelope.payload.pc?.id, 'from:', envelope.senderId);
          return;
        }
        logger.log('%c[RealtimeSyncBridge] Received pc_sync on DM for player:', 'color: #059669;', envelope.payload.pc?.name);
        EncounterManager.mergeIncomingPC(envelope.payload.pc);
        saveToStorage();
        storageService.flushPendingSaves().catch((err) => {
          logger.warn('[RealtimeSyncBridge] Immediate pc_sync flush failed:', err);
        });
        StateEvents.emit('state_changed', getState());
        StateEvents.emit('combatants_changed', getState().combatants);
      }
    } catch (err) {
      logger.error('[RealtimeSyncBridge] Error handling incoming pc_sync:', err);
    }
  });

  // 4. Listen for sync requests from host
  realtimeManager.onEvent<{ targetUserId?: string }>('request_pc_sync', (envelope) => {
    const state = getState();
    if (!isHostSession(state)) {
      const targetUserId = envelope?.payload?.targetUserId;
      const myUserId = realtimeManager.getCurrentUserId();
      if (!targetUserId || targetUserId === myUserId) {
        logger.log('[RealtimeSyncBridge] Host requested PC sync, broadcasting active character...');
        broadcastActivePC();
      }
    }
  });

  // 4b. Host responds to full_sync_request with a full encounter snapshot for the requesting player only
  realtimeManager.onEvent<{ targetUserId?: string }>('full_sync_request', (envelope) => {
    const state = getState();
    if (isHostSession(state)) {
      realtimeManager.broadcastEvent('full_sync_response', {
        state: buildEncounterSnapshot(state),
        targetUserId: envelope?.payload?.targetUserId ?? envelope?.senderId ?? null,
      });
    }
  });

  // 4c. Client applies full_sync_response only if it was addressed to this client
  realtimeManager.onEvent<{ state?: Partial<CombatStateSnapshot>; targetUserId?: string | null }>('full_sync_response', (envelope) => {
    const state = getState();
    if (isHostSession(state) || !envelope?.payload?.state) return;

    const targetUserId = envelope.payload.targetUserId;
    if (targetUserId && targetUserId !== realtimeManager.getCurrentUserId()) return;

    applyIncomingDelta(
      { type: 'full_sync_response', state: envelope.payload.state },
      'client',
      {
        senderId: envelope.senderId,
        senderRole: realtimeManager.getSenderRole(envelope.senderId),
        hasPresenceHost: realtimeManager.hasPresenceHost(),
      }
    );
    StateEvents.emit('pc_changed', getActivePC());
    StateEvents.emit('state_changed', getState());
  });

  // 5. Presence change: bidirectional presence handshake
  realtimeManager.onPresenceChange((users) => {
    const state = getState();
    const isHost = isHostSession(state);

    if (isHost) {
      // Check if any player at the table is missing from DM combatants
      const now = Date.now();
      const missingPlayers = users.filter((u) => {
        if (u.role !== 'player') return false;
        const alreadyPresent = state.combatants.some(
          (c) =>
            c.id === u.characterId ||
            c.characterId === u.characterId ||
            c.id === u.userId ||
            (u.characterName && c.name === u.characterName) ||
            (u.userName && c.name === u.userName)
        );
        if (alreadyPresent) return false;
        const lastReq = recentlyRequestedSync.get(u.userId) || 0;
        return now - lastReq > 5000;
      });
      missingPlayers.forEach((missingPlayer) => {
        recentlyRequestedSync.set(missingPlayer.userId, now);
        logger.log('[RealtimeSyncBridge] Detected connected player missing in combatants, requesting PC sheet:', missingPlayer.characterName || missingPlayer.userName);
        realtimeManager.broadcastEvent('request_pc_sync', { targetUserId: missingPlayer.userId });
      });
    } else {
      const hasHost = users.some((u) => u.role === 'host');
      if (hasHost && !previousHostPresent) {
        broadcastActivePC();
        realtimeManager.broadcastEvent('full_sync_request', {
          targetUserId: realtimeManager.getCurrentUserId(),
        });
      }
      previousHostPresent = hasHost;
    }
  });
}

/**
 * Broadcasts the active PC to the host table (used upon joining or changing character).
 */
export function broadcastActivePC(): void {
  const tryBroadcast = () => {
    try {
      const pc = getActivePC();
      if (pc) {
        realtimeManager.broadcastEvent('pc_sync', { pc });
        logger.log('%c[RealtimeSyncBridge] Broadcasted active PC to host:', 'color: #059669;', pc.name);
      }
    } catch (err) {
      logger.error('[RealtimeSyncBridge] Error broadcasting active PC:', err);
    }
  };

  if (realtimeManager.getStatus() === 'connected') {
    tryBroadcast();
  } else {
    // Wait for connection to establish and then broadcast once
    const unsubscribe = realtimeManager.onStatusChange((status) => {
      if (status === 'connected') {
        tryBroadcast();
        unsubscribe();
      }
    });
  }
}

/**
 * Broadcasts local state differences to all connected peers if currently connected to a Realtime room.
 */
export function broadcastStateChanges(): void {
  if (isProcessingNetworkIncoming || realtimeManager.getStatus() !== 'connected') {
    return;
  }

  try {
    const state = getState();
    const packet = isHostSession(state) ? getEncounterStateDiff() : getPCStateDiff();

    if (packet) {
      realtimeManager.broadcastDiff(packet);
    }
  } catch (err) {
    console.error('[RealtimeSyncBridge] Failed to broadcast local state changes:', err);
  }
}
