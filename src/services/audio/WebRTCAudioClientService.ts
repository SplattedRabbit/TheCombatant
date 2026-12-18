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
  ClientAudioDiagnostics,
  ClientAudioPrefs,
  RtcAudioAnswerPayload,
  RtcAudioIcePayload,
  RtcAudioJoinPayload,
  RtcAudioLeavePayload,
  RtcAudioOfferPayload,
  RtcAudioStatusPayload,
} from '../../types/audio.ts';
import { logger } from '../../utils/logger.ts';

const PREFS_STORAGE_KEY = 'dd_table_audio_prefs';
// 1-sample silent PCM WAV used to unlock HTMLAudioElement playback synchronously on mobile tap
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
const PROBE_RETRY_DELAY_MS = 1500;
// If the <audio> element is still paused this long after a track arrived, surface "Enable Sound"
const PLAYBACK_WATCHDOG_MS = 1500;
const EVENT_LOG_LIMIT = 24;
const ELEMENT_LOG_EVENTS = [
  'play',
  'playing',
  'pause',
  'waiting',
  'stalled',
  'emptied',
  'suspend',
  'error',
  'volumechange',
] as const;

function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  // iPadOS reports as Macintosh but has touch support
  return /Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1;
}

export interface ClientAudioSnapshot {
  isTableConnected: boolean;
  hostLive: boolean;
  streamId: string | null;
  invitePending: boolean;
  isListening: boolean;
  connectionState: AudioConnectionState;
  needsPlaybackUnlock: boolean;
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
  onEvent: <T = unknown>(eventType: RealtimeEventType, listener: (env: RealtimeEnvelope<T>) => void) => () => void;
  onStatusChange: (listener: (status: RealtimeConnectionStatus) => void) => () => void;
  onPresenceChange?: (listener: (users: Array<{ role?: string }>) => void) => () => void;
}

export interface WebRTCAudioClientOptions {
  realtime?: ClientRealtimeTransport;
  createPeerConnection?: (config: RTCConfiguration) => RTCPeerConnection;
  createAudioElement?: () => HTMLAudioElement;
  iceServersProvider?: () => RTCIceServer[];
  createMediaStream?: () => MediaStream;
  /** Route playback through Web Audio GainNode (iOS needs it, since <audio>.volume is ignored). Default: iOS only. */
  useWebAudio?: boolean;
}

function loadSavedPrefs(): ClientAudioPrefs {
  try {
    const storage =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage
          ? globalThis.localStorage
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
        : typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage
          ? globalThis.localStorage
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
  private needsPlaybackUnlock = false;
  private error: string | null = null;
  private prefs: ClientAudioPrefs = loadSavedPrefs();
  private lastPeerName = 'Player';
  private hasAttemptedAutoRetry = false;

  private pc: RTCPeerConnection | null = null;
  private remoteDescriptionSet = false;
  private pendingIce: RTCIceCandidateInit[] = [];
  private remoteStream: MediaStream | null = null;
  private remoteTrack: MediaStreamTrack | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private wakeupAudioCtx: AudioContext | null = null;
  private webAudioSource: MediaStreamAudioSourceNode | null = null;
  private webAudioGain: GainNode | null = null;
  private webAudioStream: MediaStream | null = null;
  private ownsAudioElement = false;
  private probeRetryTimer: ReturnType<typeof setTimeout> | null = null;
  private playbackStream: MediaStream | null = null;
  private createMediaStream: (() => MediaStream) | null;
  private useWebAudio: boolean;
  private watchdogTimer: ReturnType<typeof setTimeout> | null = null;
  private eventLog: string[] = [];
  private boundElements = new WeakSet<object>();
  private elementCleanups: Array<() => void> = [];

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
        el.id = 'combatant-table-audio-el';
        el.autoplay = true;
        (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
        el.setAttribute?.('playsinline', '');
        el.setAttribute?.('webkit-playsinline', '');
        el.setAttribute?.('preload', 'auto');
        el.setAttribute?.('aria-hidden', 'true');
        if (el.style) {
          el.style.position = 'fixed';
          el.style.width = '1px';
          el.style.height = '1px';
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          el.style.overflow = 'hidden';
        }
        if (typeof document !== 'undefined' && document.body) {
          document.body.appendChild(el);
        }
        this.ownsAudioElement = true;
        return el;
      });
    this.iceServersProvider = options.iceServersProvider || (() => getRtcIceServers());
    this.createMediaStream =
      options.createMediaStream ||
      (typeof MediaStream !== 'undefined' ? () => new MediaStream() : null);
    this.useWebAudio = options.useWebAudio ?? isIOSDevice();
  }

  private logEvent(message: string): void {
    const stamp = new Date().toISOString().slice(11, 23);
    this.eventLog.push(`${stamp} ${message}`);
    if (this.eventLog.length > EVENT_LOG_LIMIT) {
      this.eventLog.splice(0, this.eventLog.length - EVENT_LOG_LIMIT);
    }
  }

  public bindSignaling(): void {
    if (this.isBound) return;
    this.isBound = true;

    // Register event listeners BEFORE onStatusChange (which invokes synchronously if already connected)
    this.unsubscribers.push(
      this.realtime.onEvent<RtcAudioStatusPayload>('rtc_audio_status', (env) =>
        this.handleStatus(env)
      ),
      this.realtime.onEvent<RtcAudioOfferPayload>('rtc_audio_offer', (env) =>
        this.handleOffer(env)
      ),
      this.realtime.onEvent<RtcAudioIcePayload>('rtc_audio_ice', (env) => this.handleIce(env)),
      this.realtime.onStatusChange((status) => {
        const connected = status === 'connected';
        const changed = connected !== this.isTableConnected;
        this.isTableConnected = connected;
        if (connected && changed) {
          void this.probeHostStatus();
          this.scheduleProbeRetry();
        } else if (!connected && status === 'disconnected') {
          this.clearProbeRetry();
          this.handleHostStopped();
        }
        this.emitSnapshot();
      })
    );

    if (typeof this.realtime.onPresenceChange === 'function') {
      this.unsubscribers.push(
        this.realtime.onPresenceChange((users) => {
          if (
            this.isTableConnected &&
            !this.hostLive &&
            Array.isArray(users) &&
            users.some((u) => u?.role === 'host')
          ) {
            void this.probeHostStatus();
          }
        })
      );
    }
  }

  public unbindSignaling(): void {
    this.clearProbeRetry();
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
      needsPlaybackUnlock: this.needsPlaybackUnlock,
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
    this.needsPlaybackUnlock = false;
    this.error = null;
    this.hasAttemptedAutoRetry = false;
    this.connectionState = 'connecting';

    // Synchronously configure iOS audioSession & unlock playback inside the tap/click gesture
    this.configureMobileAudioSession();
    this.unlockAudioInGesture();
    this.emitSnapshot();

    const payload: RtcAudioJoinPayload = {
      streamId: this.streamId,
      peerName: this.lastPeerName,
    };
    await this.realtime.broadcast('rtc_audio_join', payload);
  }

  /**
   * Explicit user-gesture resume handler for mobile browsers that require a tap after stream arrival.
   */
  public async resumePlayback(): Promise<void> {
    if (this.prefs.muted) {
      this.prefs = { ...this.prefs, muted: false };
      savePrefs(this.prefs);
    }
    this.configureMobileAudioSession();
    this.wakeupAudioContext();
    const el = this.ensureAudioElement();
    if (this.remoteStream) {
      if (el.srcObject !== this.remoteStream) {
        if (el.hasAttribute?.('src')) {
          el.removeAttribute('src');
          el.load?.();
        }
        el.srcObject = this.remoteStream;
      }
      this.attachWebAudioPlayback(this.remoteStream);
    }
    this.applyVolumeToElement();
    if (typeof el.play === 'function') {
      try {
        this.logEvent('play() in gesture (Enable Sound)');
        await el.play();
        this.logEvent('play() ok');
        this.needsPlaybackUnlock = false;
        this.error = null;
      } catch (err) {
        this.logEvent(`play() rejected: ${(err as Error)?.name ?? 'error'}`);
        this.needsPlaybackUnlock = true;
        this.error = 'Tap "Enable Sound" to start audio playback.';
      }
    } else {
      this.needsPlaybackUnlock = false;
      this.error = null;
    }
    this.emitSnapshot();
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
    this.prefs = { ...this.prefs, volume: clamped, muted: clamped === 0 };
    savePrefs(this.prefs);
    this.applyVolumeToElement();
    if (clamped > 0 && this.remoteStream && this.audioEl && this.audioEl.paused === true) {
      this.attemptAudioPlay();
    }
    this.emitSnapshot();
  }

  public toggleMute(): void {
    this.prefs = { ...this.prefs, muted: !this.prefs.muted };
    savePrefs(this.prefs);
    this.applyVolumeToElement();
    if (!this.prefs.muted && this.remoteStream && this.audioEl && this.audioEl.paused !== false) {
      this.attemptAudioPlay();
    }
    this.emitSnapshot();
  }

  public dispose(): void {
    this.clearProbeRetry();
    this.clearWatchdog();
    this.closePeer();
    for (const cleanup of this.elementCleanups) {
      try {
        cleanup();
      } catch {
        // ignore
      }
    }
    this.elementCleanups = [];
    this.unbindSignaling();
    if (this.wakeupAudioCtx) {
      try {
        void this.wakeupAudioCtx.close().catch(() => {});
      } catch {
        // ignore
      }
      this.wakeupAudioCtx = null;
    }
    if (this.audioEl && this.ownsAudioElement) {
      try {
        this.audioEl.remove?.();
      } catch {
        // ignore
      }
    }
    this.audioEl = null;
    this.ownsAudioElement = false;
    this.snapshotListeners.clear();
  }

  public async getDiagnostics(): Promise<ClientAudioDiagnostics> {
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { audioSession?: { type?: string } }) : null;
    const audioSessionType =
      nav?.audioSession && typeof nav.audioSession.type === 'string'
        ? nav.audioSession.type
        : null;

    let bytesReceived = 0;
    let packetsReceived = 0;
    let audioLevel: number | null = null;

    if (this.pc && typeof this.pc.getStats === 'function') {
      try {
        const stats = await this.pc.getStats();
        stats?.forEach?.((report: { type?: string; kind?: string; mediaType?: string; bytesReceived?: number; packetsReceived?: number; audioLevel?: number }) => {
          if (
            report?.type === 'inbound-rtp' &&
            (report.kind === 'audio' || report.mediaType === 'audio')
          ) {
            if (typeof report.bytesReceived === 'number') {
              bytesReceived = report.bytesReceived;
            }
            if (typeof report.packetsReceived === 'number') {
              packetsReceived = report.packetsReceived;
            }
            if (typeof report.audioLevel === 'number') {
              audioLevel = report.audioLevel;
            }
          }
        });
      } catch {
        // ignore getStats errors
      }
    }

    return {
      iceState: this.pc?.iceConnectionState ?? 'none',
      bytesReceived,
      packetsReceived,
      audioLevel,
      trackMuted: this.remoteTrack ? Boolean(this.remoteTrack.muted) : null,
      trackReadyState: this.remoteTrack?.readyState ?? null,
      audioElPaused: this.audioEl ? Boolean(this.audioEl.paused) : null,
      audioElReadyState:
        this.audioEl && typeof this.audioEl.readyState === 'number'
          ? this.audioEl.readyState
          : null,
      audioSessionType,
      audioContextState: this.wakeupAudioCtx?.state ?? null,
      webAudioActive: Boolean(this.webAudioGain && this.wakeupAudioCtx?.state === 'running'),
      eventLog: [...this.eventLog],
    };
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
      this.clearProbeRetry();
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
    this.needsPlaybackUnlock = false;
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

    // Preserve the synchronous tap-gesture <audio> unlock from joinAudio()
    this.closePeer(true);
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
      // Prefer the stream that was unlocked inside the join tap: adding the track to it avoids a
      // srcObject swap (= media element load algorithm = paused reset + AbortError on mobile).
      const unlockedStream = ev.track ? this.ensurePlaybackStream() : null;
      let mediaStream: MediaStream | null = null;
      if (unlockedStream && ev.track) {
        for (const old of unlockedStream.getAudioTracks()) {
          if (old !== ev.track) unlockedStream.removeTrack(old);
        }
        if (!unlockedStream.getTracks().includes(ev.track)) {
          unlockedStream.addTrack(ev.track);
        }
        mediaStream = unlockedStream;
      } else if (ev.streams && ev.streams[0]) {
        mediaStream = ev.streams[0];
      } else if (typeof MediaStream !== 'undefined') {
        mediaStream = new MediaStream([ev.track]);
      }
      this.logEvent(`ontrack (muted=${String(ev.track?.muted)})`);
      if (this.remoteTrack && this.remoteTrack !== ev.track) {
        this.remoteTrack.onunmute = null;
      }
      this.remoteTrack = ev.track || null;
      if (ev.track) {
        ev.track.onunmute = () => {
          if (this.pc === pc && this.isListening) {
            this.attemptAudioPlay();
          }
        };
      }
      this.remoteStream = mediaStream;
      if (mediaStream && el.srcObject !== mediaStream) {
        if (el.hasAttribute?.('src')) {
          el.removeAttribute('src');
          el.load?.();
        }
        el.srcObject = mediaStream;
      }
      this.applyVolumeToElement();
      this.attemptAudioPlay();
      this.scheduleWatchdog();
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
        this.hasAttemptedAutoRetry = false;
        if (!this.needsPlaybackUnlock) {
          this.error = null;
        }
        // Re-attempt play once ICE media path is actually live (fixes iOS Safari / Android Chrome silence)
        if (this.remoteStream && this.audioEl) {
          this.attemptAudioPlay();
        }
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
      logger.warn('[WebRTCAudioClient] Failed to process offer:', err);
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

  private configureMobileAudioSession(): void {
    try {
      const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { audioSession?: { type?: string } }) : null;
      if (nav?.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // ignore unsupported audioSession browsers
    }
  }

  private wakeupAudioContext(): void {
    if (!this.useWebAudio) return;
    try {
      const winWithWebkit =
        typeof window !== 'undefined'
          ? (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
          : null;
      const AudioCtxCtor = winWithWebkit ? winWithWebkit.AudioContext || winWithWebkit.webkitAudioContext : null;
      if (!AudioCtxCtor) return;
      if (!this.wakeupAudioCtx) {
        this.wakeupAudioCtx = new AudioCtxCtor();
        const created = this.wakeupAudioCtx;
        created.onstatechange = () => this.logEvent(`ctx:${created.state}`);
      }
      const ctx = this.wakeupAudioCtx;
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        void ctx
          .resume()
          .then(() => {
            if (this.remoteStream && this.isListening) {
              this.attachWebAudioPlayback(this.remoteStream);
              this.applyVolumeToElement();
            }
          })
          .catch(() => {});
      }
      if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
      }
    } catch {
      // ignore in mock/non-DOM environments
    }
  }

  private ensurePlaybackStream(): MediaStream | null {
    if (!this.playbackStream && this.createMediaStream) {
      try {
        this.playbackStream = this.createMediaStream();
      } catch {
        this.playbackStream = null;
      }
    }
    return this.playbackStream;
  }

  private unlockAudioInGesture(): void {
    this.wakeupAudioContext();
    const el = this.ensureAudioElement();
    // Bind the element to a (still empty) MediaStream INSIDE the tap and start playback on it.
    // The remote track is later added to this same stream, so the element is never reloaded.
    const stream = this.ensurePlaybackStream();
    if (stream && el.srcObject !== stream) {
      if (el.hasAttribute?.('src')) {
        el.removeAttribute('src');
        el.load?.();
      }
      el.srcObject = stream;
    }
    this.applyVolumeToElement();
    if (typeof el.play === 'function') {
      this.logEvent('play() in gesture (join)');
      void Promise.resolve(el.play())
        .then(() => this.logEvent('play() ok (join)'))
        .catch((err) => this.logEvent(`play() rejected (join): ${(err as Error)?.name ?? 'error'}`));
    }
    if (stream || this.wakeupAudioCtx) return;
    // Fallback when neither MediaStream nor Web Audio API is available: unlock via disposable element.
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      try {
        const unlockEl = document.createElement('audio');
        unlockEl.muted = false;
        unlockEl.src = SILENT_WAV_DATA_URI;
        if (typeof unlockEl.play === 'function') {
          void Promise.resolve(unlockEl.play()).catch(() => {
            // Will surface explicit Enable Sound button when track arrives if still blocked
          });
        }
      } catch {
        // ignore in mock/non-DOM environments
      }
    }
  }

  private attemptAudioPlay(): void {
    const el = this.ensureAudioElement();
    if (this.remoteStream && el.srcObject !== this.remoteStream) {
      if (el.hasAttribute?.('src')) {
        el.removeAttribute('src');
        el.load?.();
      }
      el.srcObject = this.remoteStream;
    }
    if (this.remoteStream) {
      if (this.wakeupAudioCtx?.state === 'suspended') {
        this.wakeupAudioContext();
      }
      this.attachWebAudioPlayback(this.remoteStream);
    }
    this.applyVolumeToElement();
    if (typeof el.play === 'function') {
      this.logEvent('play() (no gesture)');
      void Promise.resolve(el.play())
        .then(() => {
          this.logEvent('play() ok');
          if (this.needsPlaybackUnlock || this.error) {
            this.needsPlaybackUnlock = false;
            this.error = null;
            this.emitSnapshot();
          }
        })
        .catch((err) => {
          this.logEvent(`play() rejected: ${(err as Error)?.name ?? 'error'}`);
          this.needsPlaybackUnlock = true;
          this.error = 'Tap "Enable Sound" to start audio playback.';
          this.emitSnapshot();
        });
    }
  }

  private scheduleProbeRetry(): void {
    this.clearProbeRetry();
    this.probeRetryTimer = setTimeout(() => {
      this.probeRetryTimer = null;
      if (this.isTableConnected && !this.hostLive) {
        void this.probeHostStatus();
      }
    }, PROBE_RETRY_DELAY_MS);
  }

  private clearProbeRetry(): void {
    if (this.probeRetryTimer) {
      clearTimeout(this.probeRetryTimer);
      this.probeRetryTimer = null;
    }
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (!this.audioEl) {
      this.audioEl = this.createAudioElement();
    }
    this.bindElementEvents(this.audioEl);
    return this.audioEl;
  }

  private bindElementEvents(el: HTMLAudioElement): void {
    if (this.boundElements.has(el) || typeof el.addEventListener !== 'function') return;
    this.boundElements.add(el);
    for (const name of ELEMENT_LOG_EVENTS) {
      const handler = () => {
        if (name === 'volumechange') {
          this.logEvent(`el:volumechange muted=${String(el.muted)} vol=${el.volume}`);
        } else {
          this.logEvent(`el:${name}`);
        }
      };
      el.addEventListener(name, handler);
      this.elementCleanups.push(() => el.removeEventListener?.(name, handler));
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      const onVis = () => this.logEvent(`page:${document.visibilityState}`);
      document.addEventListener('visibilitychange', onVis);
      this.elementCleanups.push(() => document.removeEventListener('visibilitychange', onVis));
    }
  }

  /**
   * Some mobile browsers silently refuse non-gesture play() or pause the element afterwards,
   * without rejecting. If the element is still paused after a track arrived, make it visible.
   */
  private scheduleWatchdog(): void {
    this.clearWatchdog();
    this.watchdogTimer = setTimeout(() => {
      this.watchdogTimer = null;
      const el = this.audioEl;
      if (!this.isListening || !this.remoteStream || !el || el.paused !== true) return;
      this.logEvent('watchdog: element still paused');
      const flag = () => {
        if (!this.isListening || this.needsPlaybackUnlock) return;
        this.needsPlaybackUnlock = true;
        this.error = 'Tap "Enable Sound" to start audio playback.';
        this.emitSnapshot();
      };
      if (typeof el.play !== 'function') {
        flag();
        return;
      }
      void Promise.resolve(el.play())
        .then(() => {
          if (el.paused === true) flag();
        })
        .catch(flag);
    }, PLAYBACK_WATCHDOG_MS);
  }

  private clearWatchdog(): void {
    if (this.watchdogTimer) {
      clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  private attachWebAudioPlayback(stream: MediaStream): boolean {
    const ctx = this.wakeupAudioCtx;
    if (
      !ctx ||
      ctx.state !== 'running' ||
      typeof ctx.createMediaStreamSource !== 'function' ||
      typeof ctx.createGain !== 'function'
    ) {
      return false;
    }
    if (this.webAudioStream === stream && this.webAudioSource && this.webAudioGain) {
      return true;
    }
    this.detachWebAudioPlayback();
    try {
      const source = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      gain.gain.value = this.prefs.muted ? 0 : Math.max(0, Math.min(1, this.prefs.volume / 100));
      source.connect(gain);
      gain.connect(ctx.destination);
      this.webAudioSource = source;
      this.webAudioGain = gain;
      this.webAudioStream = stream;
      return true;
    } catch {
      this.detachWebAudioPlayback();
      return false;
    }
  }

  private detachWebAudioPlayback(): void {
    if (this.webAudioSource) {
      try {
        this.webAudioSource.disconnect();
      } catch {
        // ignore
      }
      this.webAudioSource = null;
    }
    if (this.webAudioGain) {
      try {
        this.webAudioGain.disconnect();
      } catch {
        // ignore
      }
      this.webAudioGain = null;
    }
    this.webAudioStream = null;
  }

  private applyVolumeToElement(): void {
    const normalizedVol = Math.max(0, Math.min(1, this.prefs.volume / 100));
    const effectiveGain = this.prefs.muted ? 0 : normalizedVol;
    const usingWebAudio = Boolean(this.webAudioGain && this.wakeupAudioCtx?.state === 'running');
    if (usingWebAudio && this.webAudioGain) {
      this.webAudioGain.gain.value = effectiveGain;
      // Keep the <audio> element muted as a Chromium RTP pull-sink so there is no double audio
      // and mobile autoplay policies never pause the muted element.
      if (this.audioEl) {
        this.audioEl.muted = true;
      }
      return;
    }
    if (!this.audioEl) return;
    this.audioEl.muted = this.prefs.muted;
    this.audioEl.volume = normalizedVol;
  }

  private closePeer(preserveAudioUnlock = false): void {
    this.clearWatchdog();
    this.detachWebAudioPlayback();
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
    if (this.remoteTrack) {
      this.remoteTrack.onunmute = null;
      this.remoteTrack = null;
    }
    this.remoteDescriptionSet = false;
    this.pendingIce = [];
    this.remoteStream = null;
    if (this.audioEl && !preserveAudioUnlock) {
      try {
        this.audioEl.pause?.();
        this.audioEl.srcObject = null;
      } catch {
        // ignore
      }
    }
    if (!preserveAudioUnlock) {
      this.playbackStream = null;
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
