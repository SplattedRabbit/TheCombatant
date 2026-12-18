/**
 * @module    audio
 * @summary   Type definitions for WebRTC DM Table Audio Broadcast signaling, listener state, and client preferences.
 */

export type AudioConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'failed';

export interface AudioListenerInfo {
  peerKey: string;
  userId: string;
  tabId: string;
  name: string;
  state: AudioConnectionState;
}

export interface ClientAudioPrefs {
  volume: number; // 0..100
  muted: boolean;
}

export interface ClientAudioDiagnostics {
  iceState: string;
  bytesReceived: number;
  packetsReceived: number;
  audioLevel: number | null;
  trackMuted: boolean | null;
  trackReadyState: string | null;
  audioElPaused: boolean | null;
  audioElReadyState: number | null;
  audioSessionType: string | null;
  audioContextState: string | null;
  webAudioActive: boolean;
  eventLog: string[];
}

export interface RtcAudioStatusPayload {
  live: boolean;
  streamId: string | null;
  targetUserId?: string;
  targetTabId?: string;
}

export interface RtcAudioProbePayload {
  requesterName?: string;
}

export interface RtcAudioJoinPayload {
  streamId?: string | null;
  peerName: string;
}

export interface RtcAudioLeavePayload {
  streamId?: string | null;
}

export interface RtcAudioOfferPayload {
  targetUserId: string;
  targetTabId: string;
  streamId: string;
  sdp: RTCSessionDescriptionInit;
}

export interface RtcAudioAnswerPayload {
  targetUserId: string;
  targetTabId: string;
  streamId: string;
  sdp: RTCSessionDescriptionInit;
}

export interface RtcAudioIcePayload {
  targetUserId: string;
  targetTabId: string;
  streamId: string;
  candidate: RTCIceCandidateInit;
}

