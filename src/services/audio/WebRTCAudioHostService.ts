/**
 * @module    WebRTCAudioHostService
 * @summary   DM-side WebRTC audio broadcaster. Captures a single browser tab's audio stream,
 *            processes gain/ducking/VU metering via Web Audio API, and streams Opus 128 kbps
 *            stereo audio peer-to-peer to connected players over Supabase Realtime signaling.
 * @exports   WebRTCAudioHostService, HostAudioSnapshot
 * @reads     RealtimeManager (status, tabId, userId)
 * @stateOps  none (broadcasts rtc_audio_* signaling envelopes via RealtimeManager)
 * @depends   RealtimeManager, sdpUtils, src/types/audio.ts
 * @notHere   Player-side audio reception -> WebRTCAudioClientService.ts | React state -> TableAudioContext.tsx
 */

import { realtimeManager as defaultRealtimeManager } from '../network/RealtimeManager.ts';
import { generateUUID } from '../../utils/uuid.ts';
import {
  getRtcIceServers,
  tuneOpusMusicSdp,
  makePeerKey,
  isEnvelopeTargetedToMe,
} from './sdpUtils.ts';
import type { RealtimeEnvelope, RealtimeEventType } from '../../types/realtime.ts';
import type {
  AudioConnectionState,
  AudioListenerInfo,
  RtcAudioAnswerPayload,
  RtcAudioIcePayload,
  RtcAudioJoinPayload,
  RtcAudioOfferPayload,
  RtcAudioStatusPayload,
} from '../../types/audio.ts';
import { logger } from '../../utils/logger.ts';

export interface HostAudioSnapshot {
  isTableConnected: boolean;
  isLive: boolean;
  streamId: string | null;
  sourceLabel: string;
  masterGain: number; // 0..100
  isDucked: boolean;
  isMutedAll: boolean;
  listeners: AudioListenerInfo[];
  error: string | null;
}

type HostSnapshotListener = (snapshot: HostAudioSnapshot) => void;

interface PeerEntry {
  peerKey: string;
  userId: string;
  tabId: string;
  name: string;
  pc: RTCPeerConnection;
  sender: RTCRtpSender | null;
  state: AudioConnectionState;
  remoteDescriptionSet: boolean;
  pendingIce: RTCIceCandidateInit[];
  disconnectTimer: ReturnType<typeof setTimeout> | null;
}

export interface HostRealtimeTransport {
  getStatus: () => string;
  getCurrentUserId: () => string | null;
  getTabId: () => string;
  broadcast: <T>(eventType: RealtimeEventType, payload: T) => Promise<boolean>;
  onEvent: <T = unknown>(eventType: RealtimeEventType, listener: (env: RealtimeEnvelope<T>) => void) => () => void;
  onStatusChange?: (listener: (status: string) => void) => () => void;
}

export interface WebRTCAudioHostOptions {
  realtime?: HostRealtimeTransport;
  createPeerConnection?: (config: RTCConfiguration) => RTCPeerConnection;
  iceServersProvider?: () => RTCIceServer[];
  disconnectGraceMs?: number;
  captureDisplayStream?: () => Promise<MediaStream>;
}

const DUCK_GAIN_PERCENT = 25;

export class WebRTCAudioHostService {
  private realtime: HostRealtimeTransport;
  private createPeerConnection: (config: RTCConfiguration) => RTCPeerConnection;
  private iceServersProvider: () => RTCIceServer[];
  private disconnectGraceMs: number;
  private captureDisplayStream: () => Promise<MediaStream>;

  private isTableConnected = false;
  private isLive = false;
  private streamId: string | null = null;
  private sourceLabel = '';
  private masterGain = 100;
  private isDucked = false;
  private isMutedAll = false;
  private error: string | null = null;

  private rawStream: MediaStream | null = null;
  private rawAudioTrack: MediaStreamTrack | null = null;
  private audioCtx: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private destinationNode: MediaStreamAudioDestinationNode | null = null;
  private keepAliveAudioEl: HTMLAudioElement | null = null;
  private outboundStream: MediaStream | null = null;
  private outboundTrack: MediaStreamTrack | null = null;
  private vuBuffer: Uint8Array<ArrayBuffer> | null = null;

  private peers = new Map<string, PeerEntry>();
  private snapshotListeners = new Set<HostSnapshotListener>();
  private unsubscribers: Array<() => void> = [];
  private isBound = false;

  public constructor(options: WebRTCAudioHostOptions = {}) {
    this.realtime = options.realtime || defaultRealtimeManager;
    this.createPeerConnection =
      options.createPeerConnection || ((cfg) => new RTCPeerConnection(cfg));
    this.iceServersProvider = options.iceServersProvider || (() => getRtcIceServers());
    this.disconnectGraceMs = options.disconnectGraceMs ?? 8000;
    this.captureDisplayStream =
      options.captureDisplayStream ||
      (() =>
        navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            channelCount: 2,
            sampleRate: 48000,
          } as MediaTrackConstraints,
          suppressLocalAudioPlayback: false,
        } as DisplayMediaStreamOptions));
    this.isTableConnected = this.realtime.getStatus() === 'connected';
  }

  public bindSignaling(): void {
    if (this.isBound) return;
    this.isBound = true;

    this.unsubscribers.push(
      this.realtime.onEvent('rtc_audio_probe', (env) => this.handleProbe(env)),
      this.realtime.onEvent<RtcAudioJoinPayload>('rtc_audio_join', (env) => this.handleJoin(env)),
      this.realtime.onEvent('rtc_audio_leave', (env) => this.handleLeave(env)),
      this.realtime.onEvent<RtcAudioAnswerPayload>('rtc_audio_answer', (env) => this.handleAnswer(env)),
      this.realtime.onEvent<RtcAudioIcePayload>('rtc_audio_ice', (env) => this.handleIce(env))
    );

    if (typeof this.realtime.onStatusChange === 'function') {
      this.unsubscribers.push(
        this.realtime.onStatusChange((status) => {
          const connected = status === 'connected';
          const changed = connected !== this.isTableConnected;
          this.isTableConnected = connected;
          if (connected && changed && this.isLive && this.streamId) {
            const statusPayload: RtcAudioStatusPayload = {
              live: true,
              streamId: this.streamId,
            };
            void this.realtime.broadcast('rtc_audio_status', statusPayload);
          }
          this.emitSnapshot();
        })
      );
    }
  }

  public unbindSignaling(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    this.isBound = false;
  }

  public subscribe(listener: HostSnapshotListener): () => void {
    this.snapshotListeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.snapshotListeners.delete(listener);
    };
  }

  public getSnapshot(): HostAudioSnapshot {
    const listeners: AudioListenerInfo[] = Array.from(this.peers.values()).map((p) => ({
      peerKey: p.peerKey,
      userId: p.userId,
      tabId: p.tabId,
      name: p.name,
      state: p.state,
    }));

    return {
      isTableConnected: this.isTableConnected,
      isLive: this.isLive,
      streamId: this.streamId,
      sourceLabel: this.sourceLabel,
      masterGain: this.masterGain,
      isDucked: this.isDucked,
      isMutedAll: this.isMutedAll,
      listeners,
      error: this.error,
    };
  }

  public clearError(): void {
    if (this.error !== null) {
      this.error = null;
      this.emitSnapshot();
    }
  }

  public async startBroadcast(): Promise<boolean> {
    this.error = null;
    this.bindSignaling();

    let captured: MediaStream;
    try {
      captured = await this.captureDisplayStream();
    } catch (err: unknown) {
      const name = (err as { name?: string })?.name || '';
      if (name === 'NotAllowedError' || name === 'AbortError') {
        // User cancelled the browser picker; do not treat as a hard error
        this.emitSnapshot();
        return false;
      }
      this.error = (err as { message?: string })?.message || 'Could not capture tab audio.';
      this.emitSnapshot();
      return false;
    }

    // Immediately stop video tracks — we strictly stream audio only
    captured.getVideoTracks().forEach((vt) => vt.stop());
    const audioTracks = captured.getAudioTracks();
    if (audioTracks.length === 0) {
      captured.getTracks().forEach((t) => t.stop());
      this.error =
        'No audio track captured. Please select a browser tab and check "Share tab audio".';
      this.emitSnapshot();
      return false;
    }

    // If already live, replace cleanly
    if (this.isLive) {
      await this.attachNewCapturedStream(captured, audioTracks[0]);
      this.emitSnapshot();
      return true;
    }

    this.streamId = generateUUID();
    this.isLive = true;
    await this.setupAudioPipeline(captured, audioTracks[0]);
    this.applyEffectiveGain();
    this.emitSnapshot();

    const statusPayload: RtcAudioStatusPayload = {
      live: true,
      streamId: this.streamId,
    };
    await this.realtime.broadcast('rtc_audio_status', statusPayload);
    return true;
  }

  public async switchTabSource(): Promise<boolean> {
    if (!this.isLive) {
      return this.startBroadcast();
    }

    this.error = null;
    let captured: MediaStream;
    try {
      captured = await this.captureDisplayStream();
    } catch (err: unknown) {
      const name = (err as { name?: string })?.name || '';
      if (name === 'NotAllowedError' || name === 'AbortError') {
        return false;
      }
      this.error = (err as { message?: string })?.message || 'Could not switch tab audio source.';
      this.emitSnapshot();
      return false;
    }

    captured.getVideoTracks().forEach((vt) => vt.stop());
    const audioTracks = captured.getAudioTracks();
    if (audioTracks.length === 0) {
      captured.getTracks().forEach((t) => t.stop());
      this.error =
        'No audio track captured. Please select a browser tab and check "Share tab audio".';
      this.emitSnapshot();
      return false;
    }

    await this.attachNewCapturedStream(captured, audioTracks[0]);
    this.emitSnapshot();
    return true;
  }

  public async stopBroadcast(): Promise<void> {
    const wasLive = this.isLive;
    const prevStreamId = this.streamId;

    this.isLive = false;
    this.streamId = null;
    this.sourceLabel = '';
    this.isDucked = false;
    this.isMutedAll = false;

    for (const peerKey of Array.from(this.peers.keys())) {
      this.closePeer(peerKey);
    }

    this.teardownAudioPipeline();
    this.emitSnapshot();

    if (wasLive) {
      const payload: RtcAudioStatusPayload = {
        live: false,
        streamId: prevStreamId,
      };
      await this.realtime.broadcast('rtc_audio_status', payload);
    }
  }

  public setMasterGain(percent: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    this.masterGain = clamped;
    this.applyEffectiveGain();
    this.emitSnapshot();
  }

  public toggleDucking(): void {
    this.isDucked = !this.isDucked;
    this.applyEffectiveGain();
    this.emitSnapshot();
  }

  public toggleMuteAll(): void {
    this.isMutedAll = !this.isMutedAll;
    this.applyEffectiveGain();
    this.emitSnapshot();
  }

  /**
   * Returns normalized RMS signal level (0..1) for the DM live VU meter.
   */
  public getAudioLevel(): number {
    if (!this.isLive || !this.analyserNode || !this.vuBuffer) return 0;
    this.analyserNode.getByteTimeDomainData(this.vuBuffer);
    let sumSq = 0;
    for (let i = 0; i < this.vuBuffer.length; i++) {
      const centered = (this.vuBuffer[i] - 128) / 128;
      sumSq += centered * centered;
    }
    const rms = Math.sqrt(sumSq / this.vuBuffer.length);
    return Math.min(1, rms * 3.2);
  }

  public dispose(): void {
    void this.stopBroadcast();
    this.unbindSignaling();
    this.snapshotListeners.clear();
  }

  // --- Internal Audio Pipeline ---

  private async setupAudioPipeline(stream: MediaStream, audioTrack: MediaStreamTrack): Promise<void> {
    this.rawStream = stream;
    this.rawAudioTrack = audioTrack;
    this.sourceLabel = audioTrack.label || 'Browser Tab Audio';

    audioTrack.onended = () => {
      if (this.rawAudioTrack === audioTrack && this.isLive) {
        void this.stopBroadcast();
      }
    };

    const winWithWebkit =
      typeof window !== 'undefined'
        ? (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
        : null;
    const AudioCtxCtor = winWithWebkit ? winWithWebkit.AudioContext || winWithWebkit.webkitAudioContext : null;

    if (AudioCtxCtor) {
      try {
        const ctx = new AudioCtxCtor();
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        const source = ctx.createMediaStreamSource(stream);
        const gain = ctx.createGain();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        const dest = ctx.createMediaStreamDestination();

        source.connect(gain);
        gain.connect(analyser);
        analyser.connect(dest);

        this.audioCtx = ctx;
        this.sourceNode = source;
        this.gainNode = gain;
        this.analyserNode = analyser;
        this.destinationNode = dest;
        this.vuBuffer = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        this.outboundStream = dest.stream;
        this.outboundTrack = dest.stream.getAudioTracks()[0] || audioTrack;
        this.attachKeepAliveSink(dest.stream);
        return;
      } catch {
        // Fallback to raw captured track if Web Audio graph is unavailable
      }
    }

    this.outboundStream = stream;
    this.outboundTrack = audioTrack;
  }

  private async attachNewCapturedStream(
    newStream: MediaStream,
    newAudioTrack: MediaStreamTrack
  ): Promise<void> {
    const oldRawStream = this.rawStream;
    const oldRawTrack = this.rawAudioTrack;
    if (oldRawTrack) {
      oldRawTrack.onended = null;
    }

    this.rawStream = newStream;
    this.rawAudioTrack = newAudioTrack;
    this.sourceLabel = newAudioTrack.label || 'Browser Tab Audio';

    newAudioTrack.onended = () => {
      if (this.rawAudioTrack === newAudioTrack && this.isLive) {
        void this.stopBroadcast();
      }
    };

    if (this.audioCtx && this.gainNode && this.destinationNode) {
      if (this.sourceNode) {
        try {
          this.sourceNode.disconnect();
        } catch {
          // ignore
        }
      }
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }
      this.sourceNode = this.audioCtx.createMediaStreamSource(newStream);
      this.sourceNode.connect(this.gainNode);
    } else {
      this.outboundStream = newStream;
      this.outboundTrack = newAudioTrack;
      for (const peer of this.peers.values()) {
        if (peer.sender && typeof peer.sender.replaceTrack === 'function') {
          try {
            await peer.sender.replaceTrack(newAudioTrack);
          } catch {
            // ignore individual peer replace failures
          }
        }
      }
    }

    if (oldRawStream) {
      oldRawStream.getTracks().forEach((t) => t.stop());
    }
  }

  private attachKeepAliveSink(stream: MediaStream): void {
    this.detachKeepAliveSink();
    if (typeof document === 'undefined' || !document.body) return;
    try {
      const el = document.createElement('audio');
      el.muted = true;
      el.autoplay = true;
      (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      el.setAttribute('aria-hidden', 'true');
      el.style.position = 'fixed';
      el.style.width = '1px';
      el.style.height = '1px';
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      el.style.overflow = 'hidden';
      document.body.appendChild(el);
      el.srcObject = stream;
      if (typeof el.play === 'function') {
        void Promise.resolve(el.play()).catch(() => {});
      }
      this.keepAliveAudioEl = el;
    } catch {
      // ignore in non-DOM test environments
    }
  }

  private detachKeepAliveSink(): void {
    if (!this.keepAliveAudioEl) return;
    try {
      this.keepAliveAudioEl.pause?.();
      this.keepAliveAudioEl.srcObject = null;
      this.keepAliveAudioEl.remove?.();
    } catch {
      // ignore
    }
    this.keepAliveAudioEl = null;
  }

  private teardownAudioPipeline(): void {
    this.detachKeepAliveSink();
    if (this.rawAudioTrack) {
      this.rawAudioTrack.onended = null;
      this.rawAudioTrack = null;
    }
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // ignore
      }
      this.sourceNode = null;
    }
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {
        // ignore
      }
      this.gainNode = null;
    }
    if (this.analyserNode) {
      try {
        this.analyserNode.disconnect();
      } catch {
        // ignore
      }
      this.analyserNode = null;
    }
    this.destinationNode = null;
    this.vuBuffer = null;

    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    if (this.rawStream) {
      this.rawStream.getTracks().forEach((t) => t.stop());
      this.rawStream = null;
    }
    this.outboundStream = null;
    this.outboundTrack = null;
  }

  private applyEffectiveGain(): void {
    if (!this.gainNode || !this.audioCtx) return;
    const targetGain = this.isMutedAll
      ? 0
      : (this.isDucked ? Math.min(this.masterGain, DUCK_GAIN_PERCENT) : this.masterGain) / 100;
    const now = this.audioCtx.currentTime;
    try {
      this.gainNode.gain.cancelScheduledValues(now);
      this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now);
      this.gainNode.gain.linearRampToValueAtTime(targetGain, now + 0.25);
    } catch {
      this.gainNode.gain.value = targetGain;
    }
  }

  // --- Internal Signaling Handlers ---

  private handleProbe(env: RealtimeEnvelope): void {
    if (!this.isLive || !this.streamId) return;
    const payload: RtcAudioStatusPayload = {
      live: true,
      streamId: this.streamId,
      targetUserId: env.senderId,
      targetTabId: env.tabId,
    };
    void this.realtime.broadcast('rtc_audio_status', payload);
  }

  private async handleJoin(env: RealtimeEnvelope<RtcAudioJoinPayload>): Promise<void> {
    if (!this.isLive || !this.streamId || !this.outboundTrack || !this.outboundStream) return;

    const userId = env.senderId || 'guest';
    const tabId = env.tabId || 'default';
    const peerKey = makePeerKey(userId, tabId);
    const listenerName = env.payload?.peerName || env.senderName || 'Player';

    // Replace any previous connection from the same peer tab
    if (this.peers.has(peerKey)) {
      this.closePeer(peerKey);
    }

    const pc = this.createPeerConnection({
      iceServers: this.iceServersProvider(),
    });

    const sender = pc.addTrack(this.outboundTrack, this.outboundStream);

    const entry: PeerEntry = {
      peerKey,
      userId,
      tabId,
      name: listenerName,
      pc,
      sender,
      state: 'connecting',
      remoteDescriptionSet: false,
      pendingIce: [],
      disconnectTimer: null,
    };
    this.peers.set(peerKey, entry);
    this.emitSnapshot();

    const currentStreamId = this.streamId;

    pc.onicecandidate = (ev) => {
      if (!ev.candidate || !this.isLive || this.streamId !== currentStreamId) return;
      const candInit =
        typeof ev.candidate.toJSON === 'function' ? ev.candidate.toJSON() : ev.candidate;
      const icePayload: RtcAudioIcePayload = {
        targetUserId: userId,
        targetTabId: tabId,
        streamId: currentStreamId,
        candidate: candInit,
      };
      void this.realtime.broadcast('rtc_audio_ice', icePayload);
    };

    pc.oniceconnectionstatechange = () => {
      const cur = this.peers.get(peerKey);
      if (!cur || cur.pc !== pc) return;

      const iceState = pc.iceConnectionState;
      if (iceState === 'connected' || iceState === 'completed') {
        if (cur.disconnectTimer) {
          clearTimeout(cur.disconnectTimer);
          cur.disconnectTimer = null;
        }
        cur.state = 'connected';
        this.emitSnapshot();
      } else if (iceState === 'disconnected') {
        cur.state = 'reconnecting';
        this.emitSnapshot();
        if (!cur.disconnectTimer) {
          cur.disconnectTimer = setTimeout(() => {
            const latest = this.peers.get(peerKey);
            if (latest && latest.pc === pc && pc.iceConnectionState !== 'connected') {
              this.closePeer(peerKey);
              this.emitSnapshot();
            }
          }, this.disconnectGraceMs);
        }
      } else if (iceState === 'failed' || iceState === 'closed') {
        this.closePeer(peerKey);
        this.emitSnapshot();
      }
    };

    try {
      const offer = await pc.createOffer({ offerToReceiveAudio: false, offerToReceiveVideo: false });
      const tunedOffer: RTCSessionDescriptionInit = {
        type: offer.type,
        sdp: offer.sdp ? tuneOpusMusicSdp(offer.sdp) : offer.sdp,
      };
      await pc.setLocalDescription(tunedOffer);

      const offerPayload: RtcAudioOfferPayload = {
        targetUserId: userId,
        targetTabId: tabId,
        streamId: currentStreamId,
        sdp: tunedOffer,
      };
      await this.realtime.broadcast('rtc_audio_offer', offerPayload);
    } catch (err) {
      logger.warn('[WebRTCAudioHost] Failed to create/send offer for peer:', peerKey, err);
      this.closePeer(peerKey);
      this.emitSnapshot();
    }
  }

  private async handleAnswer(env: RealtimeEnvelope<RtcAudioAnswerPayload>): Promise<void> {
    if (!this.isLive || !env.payload) return;
    if (!isEnvelopeTargetedToMe(env.payload, this.realtime.getCurrentUserId(), this.realtime.getTabId())) {
      return;
    }

    const peerKey = makePeerKey(env.senderId, env.tabId || 'default');
    const entry = this.peers.get(peerKey);
    if (!entry || (this.streamId && env.payload.streamId !== this.streamId)) return;

    try {
      const tunedAnswer: RTCSessionDescriptionInit = {
        type: env.payload.sdp.type,
        sdp: env.payload.sdp.sdp ? tuneOpusMusicSdp(env.payload.sdp.sdp) : env.payload.sdp.sdp,
      };
      await entry.pc.setRemoteDescription(tunedAnswer);
      entry.remoteDescriptionSet = true;

      for (const cand of entry.pendingIce) {
        try {
          await entry.pc.addIceCandidate(cand);
        } catch {
          // ignore stale candidate
        }
      }
      entry.pendingIce = [];
    } catch (err) {
      logger.warn('[WebRTCAudioHost] Failed to apply answer from peer:', peerKey, err);
    }
  }

  private async handleIce(env: RealtimeEnvelope<RtcAudioIcePayload>): Promise<void> {
    if (!this.isLive || !env.payload || !env.payload.candidate) return;
    if (!isEnvelopeTargetedToMe(env.payload, this.realtime.getCurrentUserId(), this.realtime.getTabId())) {
      return;
    }

    const peerKey = makePeerKey(env.senderId, env.tabId || 'default');
    const entry = this.peers.get(peerKey);
    if (!entry || (this.streamId && env.payload.streamId !== this.streamId)) return;

    if (!entry.remoteDescriptionSet) {
      entry.pendingIce.push(env.payload.candidate);
      return;
    }

    try {
      await entry.pc.addIceCandidate(env.payload.candidate);
    } catch {
      // ignore invalid or late ICE candidate
    }
  }

  private handleLeave(env: RealtimeEnvelope): void {
    const peerKey = makePeerKey(env.senderId, env.tabId || 'default');
    if (this.peers.has(peerKey)) {
      this.closePeer(peerKey);
      this.emitSnapshot();
    }
  }

  private closePeer(peerKey: string): void {
    const entry = this.peers.get(peerKey);
    if (!entry) return;
    if (entry.disconnectTimer) {
      clearTimeout(entry.disconnectTimer);
    }
    entry.pc.onicecandidate = null;
    entry.pc.oniceconnectionstatechange = null;
    try {
      entry.pc.close();
    } catch {
      // ignore
    }
    this.peers.delete(peerKey);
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

