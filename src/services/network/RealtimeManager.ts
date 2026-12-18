/**
 * @module    RealtimeManager
 * @summary   Singleton service managing Supabase Realtime WebSocket channels,
 *            table presence, broadcast event delivery, and low-latency state diffs (<30ms).
 */

import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../supabase/database.types.ts';
import { supabase as defaultClient } from '../supabase/supabaseClient.ts';
import { getErrorMessage } from '../../utils/errorUtils.ts';
import { generateUUID } from '../../utils/uuid.ts';
import type {
  RealtimeConnectionStatus,
  RealtimeEventType,
  RealtimeEnvelope,
  RealtimeDiffPayload,
  RealtimeDicePayload,
  RealtimeTurnPayload,
  TablePresenceUser,
  RealtimePresenceListener,
  RealtimeEventListener,
  RealtimeStatusListener,
} from '../../types/realtime.ts';

import { clearCachedEncounterState, clearCachedPCState } from '../../../js/network/SyncProtocol.js';
import { logger } from '../../utils/logger.ts';

export interface RealtimeChannelLike {
  on: (type: string, filter: Record<string, unknown>, cb: (msg: { payload: RealtimeEnvelope }) => void) => RealtimeChannelLike;
  subscribe: (cb: (status: string, err?: Error) => void) => unknown;
  send?: (args: { type: string; event: string; payload: unknown }) => Promise<unknown>;
  track?: (payload: TablePresenceUser) => Promise<unknown>;
  untrack?: () => Promise<unknown>;
  unsubscribe?: () => Promise<unknown>;
  presenceState?: () => Record<string, unknown[]>;
}

export type RealtimeChannelClient =
  | Pick<SupabaseClient<Database>, 'channel'>
  | { channel: (name: string, opts?: Record<string, unknown>) => RealtimeChannelLike };

export interface RealtimeManagerOptions {
  client?: RealtimeChannelClient;
}

export class RealtimeManager {
  private static instance: RealtimeManager | null = null;

  private client: RealtimeChannelClient;
  private tabId: string = 'tab_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
  private activeChannel: RealtimeChannel | RealtimeChannelLike | null = null;
  private localBroadcastChannel: BroadcastChannel | null = null;
  private currentCampaignId: string | null = null;
  private currentUserId: string | null = null;
  private currentRole: 'host' | 'player' = 'player';
  private currentUserProfile: Partial<TablePresenceUser> = {};

  private status: RealtimeConnectionStatus = 'disconnected';
  private lastError: Error | null = null;
  private isManualLeave = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;

  private seqNumber = 0;
  private processedEventIds = new Set<string>();
  private presenceRoles = new Map<string, 'host' | 'player'>();

  private presenceListeners = new Set<RealtimePresenceListener>();
  private eventListeners = new Map<RealtimeEventType | '*', Set<RealtimeEventListener>>();
  private statusListeners = new Set<RealtimeStatusListener>();

  public constructor(options?: RealtimeManagerOptions) {
    this.client = options?.client || defaultClient;
  }

  public static getInstance(options?: RealtimeManagerOptions): RealtimeManager {
    if (!RealtimeManager.instance) {
      RealtimeManager.instance = new RealtimeManager(options);
    } else if (options?.client) {
      RealtimeManager.instance.client = options.client;
    }
    return RealtimeManager.instance;
  }

  /**
   * Returns current active connection status.
   */
  public getStatus(): RealtimeConnectionStatus {
    return this.status;
  }

  /**
   * Returns active campaign ID if connected.
   */
  public getActiveCampaignId(): string | null {
    return this.currentCampaignId;
  }

  /**
   * Returns current campaign ID.
   */
  public getCampaignId(): string | null {
    return this.currentCampaignId;
  }

  public getCurrentCampaignId(): string | null {
    return this.currentCampaignId;
  }

  /**
   * Alias to broadcast a generic event.
   */
  public async broadcastEvent<T = unknown>(eventType: RealtimeEventType, payload: T): Promise<boolean> {
    return this.broadcast(eventType, payload);
  }

  /**
   * Returns current assigned role in the active room.
   */
  public getCurrentRole(): 'host' | 'player' {
    return this.currentRole;
  }

  /**
   * Returns the user ID this client joined the room with, or null if not connected.
   */
  public getCurrentUserId(): string | null {
    return this.currentUserId;
  }

  /**
   * Returns the unique identifier of this browser tab instance.
   */
  public getTabId(): string {
    return this.tabId;
  }

  public getSenderRole(senderId: string): 'host' | 'player' | null {
    if (!senderId) return null;
    return this.presenceRoles.get(senderId) ?? null;
  }

  public hasPresenceHost(): boolean {
    for (const role of this.presenceRoles.values()) {
      if (role === 'host') return true;
    }
    return false;
  }

  /**
   * Joins a campaign WebSocket room via Supabase Realtime Channels.
   */
  public async joinCampaign(
    campaignId: string,
    role: 'host' | 'player',
    userProfile: {
      userId: string;
      userName: string;
      userAvatarUrl?: string;
      characterId?: string;
      characterName?: string;
    }
  ): Promise<boolean> {
    if (!campaignId) {
      logger.warn('[RealtimeManager] Cannot join empty campaignId');
      return false;
    }

    this.isManualLeave = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    // Leave existing channel if switching rooms, roles, or reconnecting
    if (
      this.activeChannel && 
      this.currentCampaignId === campaignId && 
      this.currentRole === role && 
      this.status === 'connected'
    ) {
      return true; // Already joined with same role and connected
    } else if (this.activeChannel) {
      await this.leaveCampaign(false);
    }

    const cleanCampaignId = campaignId.trim();
    const roomTopic = cleanCampaignId.toUpperCase().replace(/\s+/g, '-');
    this.currentCampaignId = cleanCampaignId;
    this.currentUserId = userProfile.userId;
    this.currentRole = role;
    this.currentUserProfile = userProfile;
    this.updateStatus('connecting');

    // Initialize local cross-tab BroadcastChannel for zero-latency local sync
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        if (this.localBroadcastChannel) {
          this.localBroadcastChannel.close();
        }
        this.localBroadcastChannel = new BroadcastChannel(`dnd_combat_room_${roomTopic}`);
        const bcWithUnref = this.localBroadcastChannel as BroadcastChannel & { unref?: () => void };
        if (typeof bcWithUnref.unref === 'function') {
          bcWithUnref.unref();
        }
        this.localBroadcastChannel.onmessage = (event) => {
          if (event?.data?.type === 'combat_event' && event.data.payload) {
            this.handleIncomingEnvelope(event.data.payload);
          }
        };
      } catch (bcErr) {
        logger.warn('[RealtimeManager] BroadcastChannel init skipped:', bcErr);
      }
    }

    try {
      if (!this.client || typeof this.client.channel !== 'function') {
        logger.warn('[RealtimeManager] No Realtime client available, fallback to local BroadcastChannel');
        if (this.localBroadcastChannel) {
          this.updateStatus('connected');
          return true;
        }
        this.updateStatus('disconnected');
        return false;
      }

      const channelName = `campaign:${cleanCampaignId}`;
      const channel = this.client.channel(channelName, {
        config: {
          presence: {
            key: userProfile.userId,
          },
        },
      }) as RealtimeChannelLike;
      this.activeChannel = channel;

      // 1. Broadcast Listener
      channel.on(
        'broadcast',
        { event: 'combat_event' },
        ({ payload }) => {
          this.handleIncomingEnvelope(payload);
        }
      );

      // 2. Presence Listeners
      channel.on('presence', { event: 'sync' }, () => {
        this.handlePresenceSync(channel);
      });

      channel.on('presence', { event: 'join' }, () => {
        this.handlePresenceSync(channel);
      });

      channel.on('presence', { event: 'leave' }, () => {
        this.handlePresenceSync(channel);
      });

      // 3. Subscribe & Track
      await new Promise<void>((resolve, reject) => {
        channel.subscribe(async (status: string, err?: Error) => {
          if (this.activeChannel !== channel) {
            return;
          }
          if (status === 'SUBSCRIBED') {
            const wasReconnect = this.reconnectAttempt > 0;
            this.reconnectAttempt = 0;
            this.updateStatus('connected');
            if (wasReconnect) {
              clearCachedEncounterState();
              clearCachedPCState();
            }

            // Track presence
            const presencePayload: TablePresenceUser = {
              userId: userProfile.userId,
              userName: userProfile.userName,
              userAvatarUrl: userProfile.userAvatarUrl,
              role,
              characterId: userProfile.characterId,
              characterName: userProfile.characterName,
              joinedAt: new Date().toISOString(),
              lastSeenAt: new Date().toISOString(),
            };

            try {
              if (typeof channel.track === 'function') {
                await channel.track(presencePayload);
              }
            } catch (trackErr) {
              logger.warn('[RealtimeManager] Presence track warning:', trackErr);
            }

            resolve();
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            const error = err instanceof Error ? err : new Error(`Subscription failed: ${status}`);
            this.lastError = error;
            this.updateStatus('error', error);
            this.scheduleReconnect();
            reject(error);
          } else if (status === 'CLOSED') {
            this.updateStatus('disconnected');
            this.scheduleReconnect();
          }
        });
      });

      return true;
    } catch (err: unknown) {
      logger.error('[RealtimeManager] Failed to join campaign channel:', err);
      this.updateStatus('error', err instanceof Error ? err : new Error(getErrorMessage(err)));
      return false;
    }
  }

  /**
   * Leaves active campaign channel and clears presence.
   */
  public async leaveCampaign(manual: boolean = true): Promise<void> {
    if (manual) {
      this.isManualLeave = true;
      this.reconnectAttempt = 0;
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
    }
    const channelToClose = this.activeChannel;
    this.activeChannel = null;
    if (channelToClose) {
      try {
        if (typeof channelToClose.untrack === 'function') {
          await channelToClose.untrack();
        }
        if (typeof channelToClose.unsubscribe === 'function') {
          await channelToClose.unsubscribe();
        }
      } catch (err) {
        logger.warn('[RealtimeManager] Error while leaving channel:', err);
      }
    }

    if (this.localBroadcastChannel) {
      try {
        this.localBroadcastChannel.close();
      } catch (err) {
        logger.warn('[RealtimeManager] Error while closing local BroadcastChannel:', err);
      }
      this.localBroadcastChannel = null;
    }

    this.currentCampaignId = null;
    this.presenceRoles.clear();
    this.updateStatus('disconnected');
    this.notifyPresence([]);
    clearCachedEncounterState();
    clearCachedPCState();
  }

  /**
   * Broadcasts an incremental state diff to all peers at the table.
   */
  public async broadcastDiff(diff: Record<string, unknown>): Promise<boolean> {
    const payload: RealtimeDiffPayload = {
      diff,
      seq: ++this.seqNumber,
    };
    return this.broadcast('diff', payload);
  }

  /**
   * Broadcasts a live dice roll event.
   */
  public async broadcastDiceRoll(roll: Omit<RealtimeDicePayload, 'rollerId'>): Promise<boolean> {
    const payload: RealtimeDicePayload = {
      ...roll,
      rollerId: this.currentUserId || 'local',
    };
    return this.broadcast('dice_roll', payload);
  }

  /**
   * Broadcasts a turn/round advancement event.
   */
  public async broadcastTurnChange(turn: RealtimeTurnPayload): Promise<boolean> {
    return this.broadcast('turn_change', turn);
  }

  /**
   * Low-level envelope broadcaster.
   */
  public async broadcast<T>(eventType: RealtimeEventType, payload: T): Promise<boolean> {
    if (this.status !== 'connected') {
      return false;
    }

    const envelope: RealtimeEnvelope<T> = {
      eventId: generateUUID(),
      eventType,
      senderId: this.currentUserId || 'local',
      senderName: this.currentUserProfile.userName || 'Abenteurer',
      tabId: this.tabId,
      campaignId: this.currentCampaignId || '',
      timestamp: Date.now(),
      payload,
    };

    // Mark our own event as processed to prevent local echo
    this.processedEventIds.add(envelope.eventId);
    this.pruneEventCache();

    // Mirror to local BroadcastChannel for instant local cross-tab sync
    if (this.localBroadcastChannel) {
      try {
        this.localBroadcastChannel.postMessage({
          type: 'combat_event',
          payload: envelope,
        });
      } catch (_bcErr) {
        // ignore
      }
    }

    if (!this.activeChannel) {
      return Boolean(this.localBroadcastChannel);
    }

    try {
      if (typeof this.activeChannel.send === 'function') {
        await this.activeChannel.send({
          type: 'broadcast',
          event: 'combat_event',
          payload: envelope,
        });
        return true;
      }
      return false;
    } catch (err) {
      logger.error(`[RealtimeManager] Failed to broadcast event ${eventType}:`, err);
      return false;
    }
  }

  /**
   * Subscribes to table presence changes (connected players).
   */
  public onPresenceChange(listener: RealtimePresenceListener): () => void {
    this.presenceListeners.add(listener);
    return () => {
      this.presenceListeners.delete(listener);
    };
  }

  /**
   * Subscribes to specific broadcast events (or '*' for all).
   */
  public onEvent<T = unknown>(
    eventType: RealtimeEventType | '*',
    listener: RealtimeEventListener<T>
  ): () => void {
    if (!this.eventListeners.has(eventType)) {
      this.eventListeners.set(eventType, new Set());
    }
    const set = this.eventListeners.get(eventType)!;
    set.add(listener as RealtimeEventListener);

    return () => {
      set.delete(listener as RealtimeEventListener);
    };
  }

  /**
   * Subscribes to connection status changes.
   */
  public onStatusChange(listener: RealtimeStatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status, this.lastError);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  // --- Internal Handlers ---

  private handleIncomingEnvelope(envelope: RealtimeEnvelope): void {
    if (!envelope || !envelope.eventId) return;

    // Echo prevention: Ignore events sent by our own tab instance or already processed
    const isSelfTab = envelope.tabId ? envelope.tabId === this.tabId : envelope.senderId === this.currentUserId;
    if (isSelfTab || this.processedEventIds.has(envelope.eventId)) {
      return;
    }

    this.processedEventIds.add(envelope.eventId);
    this.pruneEventCache();

    // Dispatch to specific listeners
    const specific = this.eventListeners.get(envelope.eventType);
    if (specific) {
      for (const listener of specific) {
        try {
          listener(envelope);
        } catch (err) {
          logger.error(`[RealtimeManager] Error in event listener (${envelope.eventType}):`, err);
        }
      }
    }

    // Dispatch to catch-all '*' listeners
    const wildcard = this.eventListeners.get('*');
    if (wildcard) {
      for (const listener of wildcard) {
        try {
          listener(envelope);
        } catch (err) {
          logger.error('[RealtimeManager] Error in wildcard event listener:', err);
        }
      }
    }
  }

  private handlePresenceSync(channel: RealtimeChannel | RealtimeChannelLike): void {
    if (!channel || typeof channel.presenceState !== 'function') return;

    try {
      const state = channel.presenceState() as Record<string, TablePresenceUser[]>;
      const users: TablePresenceUser[] = [];
      this.presenceRoles.clear();

      for (const key of Object.keys(state)) {
        const presences = state[key];
        if (Array.isArray(presences) && presences.length > 0) {
          const hostEntry = presences.find((entry: TablePresenceUser) => entry?.role === 'host') as
            | TablePresenceUser
            | undefined;
          const p = (hostEntry || presences[0]) as TablePresenceUser;
          const userId = p.userId || key;
          const role = hostEntry ? 'host' : p.role === 'host' ? 'host' : 'player';
          this.presenceRoles.set(userId, role);
          users.push({
            userId,
            userName: p.userName || 'Abenteurer',
            userAvatarUrl: p.userAvatarUrl,
            role,
            characterId: p.characterId,
            characterName: p.characterName,
            joinedAt: p.joinedAt || new Date().toISOString(),
            lastSeenAt: new Date().toISOString(),
            isOnline: true,
          });
        }
      }

      this.notifyPresence(users);
    } catch (err) {
      logger.warn('[RealtimeManager] Error parsing presence state:', err);
    }
  }

  private notifyPresence(users: TablePresenceUser[]): void {
    for (const listener of this.presenceListeners) {
      try {
        listener(users);
      } catch (err) {
        logger.error('[RealtimeManager] Error in presence listener:', err);
      }
    }
  }

  private updateStatus(newStatus: RealtimeConnectionStatus, error: Error | null = null): void {
    this.status = newStatus;
    this.lastError = error;
    for (const listener of this.statusListeners) {
      try {
        listener(newStatus, error);
      } catch (err) {
        logger.error('[RealtimeManager] Error in status listener:', err);
      }
    }
  }

  private scheduleReconnect(): void {
    if (this.isManualLeave || !this.currentCampaignId || !this.currentUserId) return;
    if (this.reconnectAttempt >= 5 || this.reconnectTimer) return;

    const delayMs = Math.min(15000, 1500 * Math.pow(2, this.reconnectAttempt));
    this.reconnectAttempt += 1;
    this.updateStatus('reconnecting');

    const campId = this.currentCampaignId;
    const role = this.currentRole;
    const profile = {
      userId: this.currentUserId,
      userName: this.currentUserProfile.userName || 'Abenteurer',
      userAvatarUrl: this.currentUserProfile.userAvatarUrl,
      characterId: this.currentUserProfile.characterId,
      characterName: this.currentUserProfile.characterName,
    };

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.isManualLeave || !this.currentCampaignId) return;
      this.joinCampaign(campId, role, profile).catch(() => {});
    }, delayMs);
  }

  private pruneEventCache(): void {
    if (this.processedEventIds.size > 200) {
      const arr = Array.from(this.processedEventIds);
      this.processedEventIds = new Set(arr.slice(-100));
    }
  }
}

export const realtimeManager = RealtimeManager.getInstance();
