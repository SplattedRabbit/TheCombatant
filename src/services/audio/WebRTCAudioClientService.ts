/**
 * @module    WebRTCAudioClientService
 * @summary   Player-side receive-only WebRTC audio client. Enforces host-only signaling security,
 *            handles 1-click autoplay opt-in, manages HTML5 <audio> playback, local volume/mute
 *            persistence, late-join probing, and automatic 1x reconnect on ICE failure.
 * @exports   WebRTCAudioClientService, ClientAudioSnapshot
 * @reads     RealtimeManager (status, tabId, userId, presenceRoles), localStorage (dd_table_audio_prefs)
 * @stateOps  none (sends rtc_audio_probe/join/leave/answer/ice envelopes via RealtimeManager)
 * @depends   RealtimeManager, sdpUtils, src/types/audio.ts
 * @notHere   DM-side tab capture -> WebRTCAudioHostService.ts | React state -> TableAudioContext.tsx
 */

import { realtimeManager as defaultRealtimeManager } from '../network/RealtimeManager.ts';
import {
  getRtcIceServers,
  tuneOpusMusicSdp,
  isEnvelopeTargetedToMe,
} from './sdpUtils.ts';
import type {
  RealtimeConnectionStatus,
  RealtimeEnvelope,
  RealtimeEventType,
} from '../../types/realtime.ts';
import type {
  AudioConnectionState,
  ClientAudioPrefs,
  RtcAudioAnswerPayload,
  RtcAudioIcePayload,
  RtcAudioJoinPayload,
  RtcAudioLeavePayload,
  RtcAudioOfferPayload,
  RtcAudioStatusPayload,
} from '../../types/audio.ts';

const PREFS_STORAGE_KEY = 'dd_table_audio_prefs';

export interface ClientAudioSnapshot {
  isTableConnected: boolean;
  hostLive: boolean;
  streamId: string | null;
  invitePending: boolean;
  isListening: boolean;
  connectionState: AudioConnectionState;
  volume: number; // 0..100
  muted: boolean;
  error: string | null;
}

type ClientSnapshotListener = (snapshot: ClientAudioSnapshot) => void;

export interface ClientRealtimeTransport {
  getStatus: () => RealtimeConnectionStatus;
  getCurrentUserId: () => string | null;
  getTabId: () => string;
  getSenderRole: (senderId: string) => 'host' | 'player' | null;
  hasPresenceHost: () => boolean;
  broadcast: <T>(eventType: RealtimeEventType, payload: T) => Promise<boolean>;
  onEvent: <T = any>(eventType: RealtimeEventType, listener: (env: RealtimeEnvelope<T>) => void) => () => void;
  onStatusChange: (listener: (status: RealtimeConnectionStatus) => void) => () => void;
}

export interface WebRTCAudioClientOptions {
  realtime?: ClientRealtimeTransport;
  createPeerConnection?: (config: RTCConfiguration) => RTCPeerConnection;
  createAudioElement?: () => HTMLAudioElement;
  iceServersProvider?: () => RTCIceServer[];
}

function loadSavedPrefs(): ClientAudioPrefs {
  try {
    const storage =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : typeof globalThis !== 'undefined' && (globalThis as any).localStorage
          ? (globalThis as any).localStorage
          : null;
    if (!storage) return { volume: 70, muted: false };
    const raw = storage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { volume: 70, muted: false };
    const parsed = JSON.parse(raw);
    const volume =
      typeof parsed?.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(100, Math.round(parsed.volume)))
        : 70;
    const muted = Boolean(parsed?.muted);
    return { volume, muted };
  } catch {
    return { volume: 70, muted: false };
  }
}

function savePrefs(prefs: ClientAudioPrefs): void {
  try {
    const storage =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : typeof globalThis !== 'undefined' && (globalThis as any).localStorage
          ? (globalThis as any).localStorage
          : null;
    if (storage) {
      storage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    }
  } catch {
    // ignore storage errors
  }
}

export class WebRTCAudioClientService {
  private realtime: ClientRealtimeTransport;
  private createPeerConnection: (config: RTCConfiguration) => RTCPeerConnection;
  private createAudioElement: () => HTMLAudioElement;
  private iceServersProvider: () => RTCIceServer[];

  private isTableConnected = false;
  private hostLive = false;
  private streamId: string | null = null;
  private inviteDismissed = false;
  private isListening = false;
  private connectionState: AudioConnectionState = 'idle';
  private error: string | null = null;
  private prefs: ClientAudioPrefs = loadSavedPrefs();
  private lastPeerName = 'Player';
  private hasAttemptedAutoRetry = false;

  private pc: RTCPeerConnection | null = null;
  private remoteDescriptionSet = false;
  private pendingIce: RTCIceCandidateInit[] = [];
  private audioEl: HTMLAudioElement | null = null;

  private snapshotListeners = new Set<ClientSnapshotListener>();
  private unsubscribers: Array<() => void> = [];
  private isBound = false;

  public constructor(options: WebRTCAudioClientOptions = {}) {
    this.realtime = options.realtime || defaultRealtimeManager;
    this.createPeerConnection =
      options.createPeerConnection || ((cfg) => new RTCPeerConnection(cfg));
    this.createAudioElement =
      options.createAudioElement ||
      (() => {
        const el = document.createElement('audio');
        el.autoplay = true;
        (el as any).playsInline = true;
        return el;
      });
    this.iceServersProvider = options.iceServersProvider || (() => getRtcIceServers());
  }

  public bindSignaling(): void {
    if (this.isBound) return;
    this.isBound = true;

    this.unsubscribers.push(
      this.realtime.onStatusChange((status) => {
        const connected = status === 'connected';
        const changed = connected !== this.isTableConnected;
        this.isTableConnected = connected;
        if (connected && changed) {
          void this.probeHostStatus();
        } else if (!connected && status === 'disconnected') {
          this.handleHostStopped();
        }
        this.emitSnapshot();
      }),
      this.realtime.onEvent<RtcAudioStatusPayload>('rtc_audio_status', (env) =>
        this.handleStatus(env)
      ),
      this.realtime.onEvent<RtcAudioOfferPayload>('rtc_audio_offer', (env) =>
        this.handleOffer(env)
      ),
      this.realtime.onEvent<RtcAudioIcePayload>('rtc_audio_ice', (env) => this.handleIce(env))
    );
  }

  public unbindSignaling(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    this.isBound = false;
  }

  public subscribe(listener: ClientSnapshotListener): () => void {
    this.snapshotListeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.snapshotListeners.delete(listener);
    };
  }

  public getSnapshot(): ClientAudioSnapshot {
    return {
      isTableConnected: this.isTableConnected,
      hostLive: this.hostLive,
      streamId: this.streamId,
      invitePending: this.hostLive && !this.isListening && !this.inviteDismissed,
      isListening: this.isListening,
      connectionState: this.connectionState,
      volume: this.prefs.volume,
      muted: this.prefs.muted,
      error: this.error,
    };
  }

  public async probeHostStatus(): Promise<void> {
    if (this.realtime.getStatus() !== 'connected') return;
    await this.realtime.broadcast('rtc_audio_probe', {});
  }

  /**
   * Must be called inside a user click/tap handler so mobile/desktop browsers unlock audio playback.
   */
  public async joinAudio(peerName = 'Player'): Promise<void> {
    this.lastPeerName = peerName || 'Player';
    this.inviteDismissed = false;
    this.isListening = true;
    this.error = null;
    this.hasAttemptedAutoRetry = false;
    this.connectionState = 'connecting';

    this.ensureAudioElement();
    this.applyVolumeToElement();
    this.emitSnapshot();

    const payload: RtcAudioJoinPayload = {
      streamId: this.streamId,
      peerName: this.lastPeerName,
    };
    await this.realtime.broadcast('rtc_audio_join', payload);
  }

  public async reconnectAudio(): Promise<void> {
    this.closePeer();
    this.hasAttemptedAutoRetry = false;
    await this.joinAudio(this.lastPeerName);
  }

  public async leaveAudio(): Promise<void> {
    const wasListening = this.isListening;
    const prevStreamId = this.streamId;

    this.isListening = false;
    this.inviteDismissed = true;
    this.connectionState = 'idle';
    this.error = null;
    this.closePeer();
    this.emitSnapshot();

    if (wasListening) {
      const payload: RtcAudioLeavePayload = { streamId: prevStreamId };
      await this.realtime.broadcast('rtc_audio_leave', payload);
    }
  }

  public dismissInvite(): void {
    this.inviteDismissed = true;
    this.emitSnapshot();
  }

  public setVolume(percent: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    this.prefs = { ...this.prefs, volume: clamped, muted: clamped === 0 ? true : this.prefs.muted };
    savePrefs(this.prefs);
    this.applyVolumeToElement();
    this.emitSnapshot();
  }

  public toggleMute(): void {
    this.prefs = { ...this.prefs, muted: !this.prefs.muted };
    savePrefs(this.prefs);
    this.applyVolumeToElement();
    this.emitSnapshot();
  }

  public dispose(): void {
    this.closePeer();
    this.unbindSignaling();
    this.snapshotListeners.clear();
  }

  // --- Internal Signaling Handlers ---

  private isAuthorizedHostSender(env: RealtimeEnvelope): boolean {
    if (!env || !env.senderId) return false;
    // Allow when no presence host is tracked (e.g. local cross-tab test without Supabase presence)
    if (!this.realtime.hasPresenceHost()) {
      return true;
    }
    return this.realtime.getSenderRole(env.senderId) === 'host';
  }

  private handleStatus(env: RealtimeEnvelope<RtcAudioStatusPayload>): void {
    if (!env.payload || !this.isAuthorizedHostSender(env)) return;

    if (
      (env.payload.targetUserId || env.payload.targetTabId) &&
      !isEnvelopeTargetedToMe(
        env.payload,
        this.realtime.getCurrentUserId(),
        this.realtime.getTabId()
      )
    ) {
      return;
    }

    if (env.payload.live && env.payload.streamId) {
      const isNewStream = this.streamId !== env.payload.streamId;
      this.hostLive = true;
      this.streamId = env.payload.streamId;
      if (isNewStream) {
        this.inviteDismissed = false;
        if (this.isListening) {
          // Automatically re-join the DM's new broadcast stream
          void this.joinAudio(this.lastPeerName);
          return;
        }
      }
      this.emitSnapshot();
    } else {
      this.handleHostStopped();
    }
  }

  private handleHostStopped(): void {
    this.hostLive = false;
    this.streamId = null;
    this.inviteDismissed = false;
    this.isListening = false;
    this.connectionState = 'idle';
    this.error = null;
    this.closePeer();
    this.emitSnapshot();
  }

  private async handleOffer(env: RealtimeEnvelope<RtcAudioOfferPayload>): Promise<void> {
    if (!env.payload || !this.isListening) return;
    if (!this.isAuthorizedHostSender(env)) return;
    if (
      !isEnvelopeTargetedToMe(
        env.payload,
        this.realtime.getCurrentUserId(),
        this.realtime.getTabId()
      )
    ) {
      return;
    }

    this.closePeer();
    this.streamId = env.payload.streamId;
    this.connectionState = 'connecting';
    this.error = null;
    this.emitSnapshot();

    const pc = this.createPeerConnection({
      iceServers: this.iceServersProvider(),
    });
    this.pc = pc;
    this.remoteDescriptionSet = false;
    this.pendingIce = [];

    const currentStreamId = env.payload.streamId;
    const targetUserId = env.senderId;
    const targetTabId = env.tabId || 'default';

    pc.ontrack = (ev) => {
      const el = this.ensureAudioElement();
      const mediaStream =
        ev.streams && ev.streams[0]
          ? ev.streams[0]
          : typeof MediaStream !== 'undefined'
            ? new MediaStream([ev.track])
            : null;
      if (mediaStream) {
        (el as any).srcObject = mediaStream;
      }
      this.applyVolumeToElement();
      if (typeof el.play === 'function') {
        void Promise.resolve(el.play()).catch(() => {
          this.error = 'Playback blocked by browser — click Resync to start audio.';
          this.emitSnapshot();
        });
      }
    };

    pc.onicecandidate = (ev) => {
      if (!ev.candidate || this.pc !== pc) return;
      const candInit =
        typeof ev.candidate.toJSON === 'function' ? ev.candidate.toJSON() : ev.candidate;
      const icePayload: RtcAudioIcePayload = {
        targetUserId,
        targetTabId,
        streamId: currentStreamId,
        candidate: candInit,
      };
      void this.realtime.broadcast('rtc_audio_ice', icePayload);
    };

    pc.oniceconnectionstatechange = () => {
      if (this.pc !== pc) return;
      const iceState = pc.iceConnectionState;
      if (iceState === 'connected' || iceState === 'completed') {
        this.connectionState = 'connected';
        this.error = null;
        this.hasAttemptedAutoRetry = false;
        this.emitSnapshot();
      } else if (iceState === 'disconnected') {
        this.connectionState = 'reconnecting';
        this.emitSnapshot();
      } else if (iceState === 'failed') {
        if (!this.hasAttemptedAutoRetry && this.isListening && this.hostLive) {
          this.hasAttemptedAutoRetry = true;
          this.connectionState = 'reconnecting';
          this.emitSnapshot();
          void this.realtime.broadcast('rtc_audio_join', {
            streamId: this.streamId,
            peerName: this.lastPeerName,
          } satisfies RtcAudioJoinPayload);
        } else {
          this.connectionState = 'failed';
          this.error = 'Audio connection blocked by network/firewall. Click Reconnect to retry.';
          this.emitSnapshot();
        }
      }
    };

    try {
      const tunedOffer: RTCSessionDescriptionInit = {
        type: env.payload.sdp.type,
        sdp: env.payload.sdp.sdp ? tuneOpusMusicSdp(env.payload.sdp.sdp) : env.payload.sdp.sdp,
      };
      await pc.setRemoteDescription(tunedOffer);
      this.remoteDescriptionSet = true;

      for (const cand of this.pendingIce) {
        try {
          await pc.addIceCandidate(cand);
        } catch {
          // ignore stale candidate
        }
      }
      this.pendingIce = [];

      const answer = await pc.createAnswer();
      const tunedAnswer: RTCSessionDescriptionInit = {
        type: answer.type,
        sdp: answer.sdp ? tuneOpusMusicSdp(answer.sdp) : answer.sdp,
      };
      await pc.setLocalDescription(tunedAnswer);

      const answerPayload: RtcAudioAnswerPayload = {
        targetUserId,
        targetTabId,
        streamId: currentStreamId,
        sdp: tunedAnswer,
      };
      await this.realtime.broadcast('rtc_audio_answer', answerPayload);
    } catch (err) {
      console.warn('[WebRTCAudioClient] Failed to process offer:', err);
      this.connectionState = 'failed';
      this.error = 'Failed to establish audio stream.';
      this.emitSnapshot();
    }
  }

  private async handleIce(env: RealtimeEnvelope<RtcAudioIcePayload>): Promise<void> {
    if (!env.payload || !env.payload.candidate || !this.pc) return;
    if (
      !isEnvelopeTargetedToMe(
        env.payload,
        this.realtime.getCurrentUserId(),
        this.realtime.getTabId()
      )
    ) {
      return;
    }
    if (this.streamId && env.payload.streamId !== this.streamId) return;

    if (!this.remoteDescriptionSet) {
      this.pendingIce.push(env.payload.candidate);
      return;
    }

    try {
      await this.pc.addIceCandidate(env.payload.candidate);
    } catch {
      // ignore invalid ICE candidate
    }
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (!this.audioEl) {
      this.audioEl = this.createAudioElement();
    }
    return this.audioEl;
  }

  private applyVolumeToElement(): void {
    if (!this.audioEl) return;
    this.audioEl.muted = this.prefs.muted;
    this.audioEl.volume = Math.max(0, Math.min(1, this.prefs.volume / 100));
  }

  private closePeer(): void {
    if (this.pc) {
      this.pc.ontrack = null;
      this.pc.onicecandidate = null;
      this.pc.oniceconnectionstatechange = null;
      try {
        this.pc.close();
      } catch {
        // ignore
      }
      this.pc = null;
    }
    this.remoteDescriptionSet = false;
    this.pendingIce = [];
    if (this.audioEl) {
      try {
        this.audioEl.pause?.();
        (this.audioEl as any).srcObject = null;
      } catch {
        // ignore
      }
    }
  }

  private emitSnapshot(): void {
    const snap = this.getSnapshot();
    for (const listener of this.snapshotListeners) {
      try {
        listener(snap);
      } catch {
        // ignore UI listener error
      }
    }
  }
}
