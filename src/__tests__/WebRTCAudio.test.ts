import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  tuneOpusMusicSdp,
  getRtcIceServers,
  supportsTabAudioCapture,
  canBroadcastTableAudio,
} from '../services/audio/sdpUtils.ts';
import {
  WebRTCAudioHostService,
  type HostRealtimeTransport,
} from '../services/audio/WebRTCAudioHostService.ts';
import {
  WebRTCAudioClientService,
  type ClientRealtimeTransport,
} from '../services/audio/WebRTCAudioClientService.ts';
import type {
  RealtimeConnectionStatus,
  RealtimeEnvelope,
  RealtimeEventType,
} from '../types/realtime.ts';

// --- Minimal Deterministic Mock Bus & RTCPeerConnection ---

class MockRealtimeBus {
  private subscribers: Array<{
    tabId: string;
    eventType: RealtimeEventType;
    cb: (env: RealtimeEnvelope) => void;
  }> = [];
  private statusListeners: Array<{
    tabId: string;
    cb: (status: RealtimeConnectionStatus) => void;
  }> = [];
  public presenceRoles = new Map<string, 'host' | 'player'>();

  public createEndpoint(userId: string, tabId: string, role: 'host' | 'player'): HostRealtimeTransport & ClientRealtimeTransport {
    this.presenceRoles.set(userId, role);
    const currentStatus: RealtimeConnectionStatus = 'connected';

    return {
      getStatus: () => currentStatus,
      getCurrentUserId: () => userId,
      getTabId: () => tabId,
      getSenderRole: (senderId: string) => this.presenceRoles.get(senderId) ?? null,
      hasPresenceHost: () => Array.from(this.presenceRoles.values()).includes('host'),
      broadcast: async <T,>(eventType: RealtimeEventType, payload: T): Promise<boolean> => {
        const env: RealtimeEnvelope<T> = {
          eventId: `ev_${Math.random().toString(36).slice(2)}`,
          eventType,
          senderId: userId,
          senderName: role === 'host' ? 'DM' : 'Player',
          tabId,
          campaignId: 'TEST-ROOM',
          timestamp: Date.now(),
          payload,
        };
        for (const sub of [...this.subscribers]) {
          if (sub.tabId === tabId) continue; // echo prevention
          if (sub.eventType === eventType) {
            sub.cb(env);
          }
        }
        return true;
      },
      onEvent: <T = unknown,>(eventType: RealtimeEventType, cb: (env: RealtimeEnvelope<T>) => void) => {
        const entry = { tabId, eventType, cb: cb as (env: RealtimeEnvelope) => void };
        this.subscribers.push(entry);
        return () => {
          const idx = this.subscribers.indexOf(entry);
          if (idx !== -1) this.subscribers.splice(idx, 1);
        };
      },
      onStatusChange: (cb: (status: RealtimeConnectionStatus) => void) => {
        const entry = { tabId, cb };
        this.statusListeners.push(entry);
        cb(currentStatus);
        return () => {
          const idx = this.statusListeners.indexOf(entry);
          if (idx !== -1) this.statusListeners.splice(idx, 1);
        };
      },
    };
  }
}

class MockRTCPeerConnection {
  public iceConnectionState: RTCIceConnectionState = 'new';
  public localDescription: RTCSessionDescriptionInit | null = null;
  public remoteDescription: RTCSessionDescriptionInit | null = null;
  public onicecandidate: ((ev: { candidate: RTCIceCandidate | null }) => void) | null = null;
  public oniceconnectionstatechange: (() => void) | null = null;
  public ontrack: ((ev: { track: MediaStreamTrack; streams: MediaStream[] }) => void) | null = null;
  public addedIceCandidates: RTCIceCandidateInit[] = [];
  public closed = false;
  public replaceTrackSpy = vi.fn(async (_track: MediaStreamTrack | null) => {});
  public getStats?: () => Promise<Map<string, Record<string, unknown>>>;

  public addTrack(_track: MediaStreamTrack, _stream: MediaStream): { replaceTrack: ReturnType<typeof vi.fn> } {
    return { replaceTrack: this.replaceTrackSpy };
  }

  public async createOffer(): Promise<RTCSessionDescriptionInit> {
    return {
      type: 'offer',
      sdp: 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=1\r\n',
    };
  }

  public async createAnswer(): Promise<RTCSessionDescriptionInit> {
    return {
      type: 'answer',
      sdp: 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=1\r\n',
    };
  }

  public async setLocalDescription(desc: RTCSessionDescriptionInit): Promise<void> {
    this.localDescription = desc;
  }

  public async setRemoteDescription(desc: RTCSessionDescriptionInit): Promise<void> {
    this.remoteDescription = desc;
  }

  public async addIceCandidate(cand: RTCIceCandidateInit): Promise<void> {
    this.addedIceCandidates.push(cand);
  }

  public close(): void {
    this.closed = true;
    this.iceConnectionState = 'closed';
  }

  public simulateConnected(): void {
    this.iceConnectionState = 'connected';
    this.oniceconnectionstatechange?.();
  }
}

interface MockMediaTrack {
  kind: 'audio' | 'video';
  label: string;
  stopped: boolean;
  muted?: boolean;
  onended: null | (() => void);
  onunmute?: null | (() => void);
  stop: () => void;
}

function makeMockTrack(kind: 'audio' | 'video', label = 'YouTube Music'): MockMediaTrack {
  return {
    kind,
    label,
    stopped: false,
    onended: null,
    stop() {
      this.stopped = true;
    },
  };
}

function makeMockMediaStream(audioTracks: MockMediaTrack[], videoTracks: MockMediaTrack[] = []): MediaStream {
  return {
    getAudioTracks: () => audioTracks,
    getVideoTracks: () => videoTracks,
    getTracks: () => [...audioTracks, ...videoTracks],
  } as unknown as MediaStream;
}

describe('WebRTC Table Audio — Pure Utils & Account Gating', () => {
  it('tuneOpusMusicSdp configures 128 kbps CBR stereo with DTX disabled while preserving existing params', () => {
    const rawSdp = [
      'v=0',
      'm=audio 9 UDP/TLS/RTP/SAVPF 111 0',
      'a=rtpmap:111 opus/48000/2',
      'a=fmtp:111 minptime=10;useinbandfec=1',
      '',
    ].join('\r\n');

    const tuned = tuneOpusMusicSdp(rawSdp);
    expect(tuned).toContain('minptime=10');
    expect(tuned).toContain('useinbandfec=1');
    expect(tuned).toContain('stereo=1');
    expect(tuned).toContain('sprop-stereo=1');
    expect(tuned).toContain('maxaveragebitrate=128000');
    expect(tuned).toContain('cbr=1');
    expect(tuned).toContain('usedtx=0');
    // Idempotent
    expect(tuneOpusMusicSdp(tuned)).toBe(tuned);
  });

  it('tuneOpusMusicSdp inserts fmtp line when Opus lacks one', () => {
    const rawSdp = 'v=0\nm=audio 9 UDP/TLS/RTP/SAVPF 111\na=rtpmap:111 opus/48000/2\n';
    const tuned = tuneOpusMusicSdp(rawSdp);
    expect(tuned).toContain('a=fmtp:111 stereo=1;sprop-stereo=1;maxaveragebitrate=128000;cbr=1;usedtx=0');
  });

  it('getRtcIceServers returns default STUN servers and appends custom TURN servers when provided', () => {
    const defaults = getRtcIceServers();
    expect(defaults.length).toBeGreaterThanOrEqual(2);
    expect(defaults[0].urls).toContain('stun:');

    const withTurn = getRtcIceServers([{ urls: 'turn:turn.example.com:3478', username: 'u', credential: 'p' }]);
    expect(withTurn.length).toBe(defaults.length + 1);
    expect(withTurn[withTurn.length - 1].urls).toBe('turn:turn.example.com:3478');
  });

  it('supportsTabAudioCapture allows Desktop Chrome/Edge and rejects Firefox & mobile', () => {
    const chromeNav = {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
      mediaDevices: { getDisplayMedia: vi.fn() } as unknown as MediaDevices,
    };
    expect(supportsTabAudioCapture(chromeNav).supported).toBe(true);

    const firefoxNav = {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
      mediaDevices: { getDisplayMedia: vi.fn() } as unknown as MediaDevices,
    };
    expect(supportsTabAudioCapture(firefoxNav).supported).toBe(false);
    expect(supportsTabAudioCapture(firefoxNav).reason).toContain('Firefox');

    const iosNav = {
      userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
      mediaDevices: { getDisplayMedia: vi.fn() } as unknown as MediaDevices,
    };
    expect(supportsTabAudioCapture(iosNav).supported).toBe(false);
  });

  it('canBroadcastTableAudio strictly enforces profiles.can_stream_audio in production', () => {
    // Production (Supabase configured): only authorized host passes
    expect(
      canBroadcastTableAudio({ role: 'host', isSupabaseConfigured: true, profileCanStream: true })
    ).toBe(true);
    expect(
      canBroadcastTableAudio({ role: 'host', isSupabaseConfigured: true, profileCanStream: false })
    ).toBe(false);
    expect(
      canBroadcastTableAudio({ role: 'host', isSupabaseConfigured: true, profileCanStream: undefined })
    ).toBe(false);
    expect(
      canBroadcastTableAudio({ role: 'player', isSupabaseConfigured: true, profileCanStream: true })
    ).toBe(false);

    // Unconfigured local dev: allowed on localhost only, blocked on public hostname
    expect(
      canBroadcastTableAudio({ role: 'host', isSupabaseConfigured: false, hostname: 'localhost' })
    ).toBe(true);
    expect(
      canBroadcastTableAudio({ role: 'host', isSupabaseConfigured: false, hostname: 'splattedrabbit.github.io' })
    ).toBe(false);
  });
});

describe('WebRTC Table Audio — Host & Client Signaling Lifecycle', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('rejects capture if user forgot to check "Share tab audio" and stops video track immediately', async () => {
    const bus = new MockRealtimeBus();
    const hostEndpoint = bus.createEndpoint('dm-1', 'tab-dm', 'host');
    const videoTrack = makeMockTrack('video', 'Screen');

    const host = new WebRTCAudioHostService({
      realtime: hostEndpoint,
      captureDisplayStream: async () => makeMockMediaStream([], [videoTrack]),
    });

    const ok = await host.startBroadcast();
    expect(ok).toBe(false);
    expect(videoTrack.stopped).toBe(true);
    expect(host.getSnapshot().isLive).toBe(false);
    expect(host.getSnapshot().error).toContain('Share tab audio');
    host.dispose();
  });

  it('completes full Offer/Answer/ICE handshake, enforces host-only security, supports switchTabSource & clean stop', async () => {
    const bus = new MockRealtimeBus();
    const hostEndpoint = bus.createEndpoint('dm-1', 'tab-dm', 'host');
    const playerEndpoint = bus.createEndpoint('player-1', 'tab-p1', 'player');
    const rogueEndpoint = bus.createEndpoint('player-2', 'tab-p2', 'player');

    const hostPCs: MockRTCPeerConnection[] = [];
    const clientPCs: MockRTCPeerConnection[] = [];

    const audioTrack1 = makeMockTrack('audio', 'YouTube — Tavern Loop');
    const videoTrack1 = makeMockTrack('video', 'YouTube Tab');
    const audioTrack2 = makeMockTrack('audio', 'Spotify — Boss Theme');
    let captureCall = 0;

    const host = new WebRTCAudioHostService({
      realtime: hostEndpoint,
      createPeerConnection: () => {
        const pc = new MockRTCPeerConnection();
        hostPCs.push(pc);
        return pc as unknown as RTCPeerConnection;
      },
      captureDisplayStream: async () => {
        captureCall++;
        return captureCall === 1
          ? makeMockMediaStream([audioTrack1], [videoTrack1])
          : makeMockMediaStream([audioTrack2], [makeMockTrack('video')]);
      },
    });

    const mockAudioEl = {
      autoplay: true,
      volume: 1,
      muted: false,
      srcObject: null as MediaProvider | null,
      play: vi.fn(async () => {}),
      pause: vi.fn(),
    } as unknown as HTMLAudioElement;

    const client = new WebRTCAudioClientService({
      realtime: playerEndpoint,
      createPeerConnection: () => {
        const pc = new MockRTCPeerConnection();
        clientPCs.push(pc);
        return pc as unknown as RTCPeerConnection;
      },
      createAudioElement: () => mockAudioEl,
    });

    host.bindSignaling();
    client.bindSignaling();

    // 1. Rogue non-host player attempts to spoof rtc_audio_status -> must be ignored!
    await rogueEndpoint.broadcast('rtc_audio_status', { live: true, streamId: 'spoofed' });
    expect(client.getSnapshot().hostLive).toBe(false);
    expect(client.getSnapshot().invitePending).toBe(false);

    // 2. Authorized DM starts broadcast -> video stopped, client gets spoiler-free invite
    const started = await host.startBroadcast();
    expect(started).toBe(true);
    expect(videoTrack1.stopped).toBe(true);
    expect(host.getSnapshot().isLive).toBe(true);
    expect(client.getSnapshot().hostLive).toBe(true);
    expect(client.getSnapshot().invitePending).toBe(true);

    // 3. Player clicks Join Audio -> Offer (Opus 128k tuned) -> Answer -> ICE
    await client.joinAudio('Kjell');
    await new Promise((r) => setTimeout(r, 10));

    expect(hostPCs.length).toBe(1);
    expect(clientPCs.length).toBe(1);
    expect(hostPCs[0].localDescription?.sdp).toContain('maxaveragebitrate=128000');
    expect(hostPCs[0].remoteDescription?.type).toBe('answer');
    expect(clientPCs[0].remoteDescription?.type).toBe('offer');

    // Simulate ICE candidate from Host -> Client
    hostPCs[0].onicecandidate?.({
      candidate: { candidate: 'candidate:1 1 UDP 2122252543 192.0.2.1 54321 typ host', sdpMid: '0' } as unknown as RTCIceCandidate,
    });
    await new Promise((r) => setTimeout(r, 5));
    expect(clientPCs[0].addedIceCandidates.length).toBe(1);

    // Simulate connected state + incoming audio track
    hostPCs[0].simulateConnected();
    clientPCs[0].simulateConnected();
    clientPCs[0].ontrack?.({ track: audioTrack1 as unknown as MediaStreamTrack, streams: [makeMockMediaStream([audioTrack1])] });

    expect(host.getSnapshot().listeners[0].name).toBe('Kjell');
    expect(host.getSnapshot().listeners[0].state).toBe('connected');
    expect(client.getSnapshot().connectionState).toBe('connected');
    expect(mockAudioEl.play).toHaveBeenCalled();

    // 4. DM switches tab source seamlessly -> old track stopped, listeners preserved
    const switched = await host.switchTabSource();
    expect(switched).toBe(true);
    expect(audioTrack1.stopped).toBe(true);
    expect(host.getSnapshot().listeners.length).toBe(1);
    expect(hostPCs[0].replaceTrackSpy).toHaveBeenCalledWith(audioTrack2);

    // 5. DM ends share via browser banner (onended) -> broadcasts live:false, client cleans up
    audioTrack2.onended?.();
    await new Promise((r) => setTimeout(r, 10));

    expect(host.getSnapshot().isLive).toBe(false);
    expect(hostPCs[0].closed).toBe(true);
    expect(client.getSnapshot().hostLive).toBe(false);
    expect(client.getSnapshot().isListening).toBe(false);
    expect(clientPCs[0].closed).toBe(true);

    host.dispose();
    client.dispose();
  });

  it('late-joining client receives host status immediately when already connected before bindSignaling', async () => {
    const bus = new MockRealtimeBus();
    const hostEndpoint = bus.createEndpoint('dm-1', 'tab-dm', 'host');
    const latePlayerEndpoint = bus.createEndpoint('player-late', 'tab-late', 'player');

    const host = new WebRTCAudioHostService({
      realtime: hostEndpoint,
      captureDisplayStream: async () => makeMockMediaStream([makeMockTrack('audio', 'Dungeon')], []),
    });
    host.bindSignaling();
    await host.startBroadcast();

    // Late-joining client binds AFTER host is already live & endpoint is already connected
    const client = new WebRTCAudioClientService({
      realtime: latePlayerEndpoint,
      createPeerConnection: () => new MockRTCPeerConnection() as unknown as RTCPeerConnection,
    });
    client.bindSignaling();
    await new Promise((r) => setTimeout(r, 10));

    expect(client.getSnapshot().hostLive).toBe(true);
    expect(client.getSnapshot().invitePending).toBe(true);

    host.dispose();
    client.dispose();
  });

  it('surfaces needsPlaybackUnlock when mobile browser blocks autoplay and clears it via resumePlayback', async () => {
    const bus = new MockRealtimeBus();
    const hostEndpoint = bus.createEndpoint('dm-1', 'tab-dm', 'host');
    const playerEndpoint = bus.createEndpoint('player-mob', 'tab-mob', 'player');
    const clientPCs: MockRTCPeerConnection[] = [];
    const audioTrack = makeMockTrack('audio', 'Tavern');

    const host = new WebRTCAudioHostService({
      realtime: hostEndpoint,
      createPeerConnection: () => new MockRTCPeerConnection() as unknown as RTCPeerConnection,
      captureDisplayStream: async () => makeMockMediaStream([audioTrack], []),
    });

    let blockPlay = true;
    interface MockAudioState {
      autoplay: boolean;
      volume: number;
      muted: boolean;
      paused: boolean;
      src: string;
      srcObject: MediaProvider | null;
      removeAttribute: ReturnType<typeof vi.fn>;
      play: ReturnType<typeof vi.fn>;
      pause: ReturnType<typeof vi.fn>;
    }
    const mockAudioState: MockAudioState = {
      autoplay: true,
      volume: 1,
      muted: false,
      paused: true,
      src: '',
      srcObject: null,
      removeAttribute: vi.fn((attr: string) => {
        if (attr === 'src') mockAudioState.src = '';
      }),
      play: vi.fn(async () => {
        if (blockPlay) {
          throw new Error('NotAllowedError');
        }
        mockAudioState.paused = false;
      }),
      pause: vi.fn(),
    };
    const mockAudioEl = mockAudioState as unknown as HTMLAudioElement;

    const client = new WebRTCAudioClientService({
      realtime: playerEndpoint,
      createPeerConnection: () => {
        const pc = new MockRTCPeerConnection();
        clientPCs.push(pc);
        return pc as unknown as RTCPeerConnection;
      },
      createAudioElement: () => mockAudioEl,
    });

    host.bindSignaling();
    client.bindSignaling();
    await host.startBroadcast();
    await client.joinAudio('MobilePlayer');
    await new Promise((r) => setTimeout(r, 10));

    // Trigger remote track arrival while browser blocks autoplay
    clientPCs[0].ontrack?.({ track: audioTrack as unknown as MediaStreamTrack, streams: [makeMockMediaStream([audioTrack])] });
    await new Promise((r) => setTimeout(r, 10));
    expect(client.getSnapshot().needsPlaybackUnlock).toBe(true);

    // User taps "Enable Sound" -> playback succeeds and banner clears
    blockPlay = false;
    await client.resumePlayback();
    expect(client.getSnapshot().needsPlaybackUnlock).toBe(false);
    expect(client.getSnapshot().error).toBeNull();

    host.dispose();
    client.dispose();
  });

  it('preserves gesture unlock across handleOffer, retries play on track.onunmute, sets iOS audioSession, and reports getDiagnostics()', async () => {
    const bus = new MockRealtimeBus();
    const hostEndpoint = bus.createEndpoint('dm-1', 'tab-dm', 'host');
    const playerEndpoint = bus.createEndpoint('player-ios', 'tab-ios', 'player');
    const clientPCs: MockRTCPeerConnection[] = [];
    const audioTrack = {
      ...makeMockTrack('audio', 'Tavern'),
      muted: true,
      readyState: 'live',
      onunmute: null as null | (() => void),
    };

    const host = new WebRTCAudioHostService({
      realtime: hostEndpoint,
      createPeerConnection: () => new MockRTCPeerConnection() as unknown as RTCPeerConnection,
      captureDisplayStream: async () => makeMockMediaStream([audioTrack], []),
    });

    interface MockAudioFullState {
      autoplay: boolean;
      volume: number;
      muted: boolean;
      paused: boolean;
      readyState: number;
      src: string;
      srcObject: MediaProvider | null;
      removeAttribute: ReturnType<typeof vi.fn>;
      play: ReturnType<typeof vi.fn>;
      pause: ReturnType<typeof vi.fn>;
    }
    const mockAudioEl: MockAudioFullState = {
      autoplay: true,
      volume: 1,
      muted: false,
      paused: true,
      readyState: 4,
      src: '',
      srcObject: null,
      removeAttribute: vi.fn((attr: string) => {
        if (attr === 'src') mockAudioEl.src = '';
      }),
      play: vi.fn(async () => {
        mockAudioEl.paused = false;
      }),
      pause: vi.fn(() => {
        mockAudioEl.paused = true;
      }),
    };

    const client = new WebRTCAudioClientService({
      realtime: playerEndpoint,
      createPeerConnection: () => {
        const pc = new MockRTCPeerConnection();
        pc.getStats = async () =>
          new Map([
            [
              'inbound-1',
              {
                type: 'inbound-rtp',
                kind: 'audio',
                bytesReceived: 4096,
                packetsReceived: 32,
                audioLevel: 0.42,
              },
            ],
          ]);
        clientPCs.push(pc);
        return pc as unknown as RTCPeerConnection;
      },
      createAudioElement: () => mockAudioEl as unknown as HTMLAudioElement,
    });

    // Mock navigator.audioSession
    type NavigatorWithAudioSession = Navigator & { audioSession?: { type: string } };
    const navWithSession = navigator as NavigatorWithAudioSession;
    const prevAudioSession = navWithSession.audioSession;
    Object.defineProperty(navigator, 'audioSession', {
      configurable: true,
      value: { type: 'auto' },
    });

    try {
      host.bindSignaling();
      client.bindSignaling();
      await host.startBroadcast();
      await client.joinAudio('iPhonePlayer');
      await new Promise((r) => setTimeout(r, 10));

      // Gesture unlock must NOT be paused by handleOffer()
      expect(mockAudioEl.pause).not.toHaveBeenCalled();
      expect(navWithSession.audioSession?.type).toBe('playback');

      // Track arrives muted, then unmutes when RTP arrives
      clientPCs[0].ontrack?.({
        track: audioTrack as unknown as MediaStreamTrack,
        streams: [makeMockMediaStream([audioTrack])],
      });
      const playCallsAfterOntrack = mockAudioEl.play.mock.calls.length;

      audioTrack.muted = false;
      audioTrack.onunmute?.();
      expect(mockAudioEl.play.mock.calls.length).toBeGreaterThan(playCallsAfterOntrack);

      clientPCs[0].simulateConnected();
      const diag = await client.getDiagnostics();
      expect(diag).toEqual({
        iceState: 'connected',
        bytesReceived: 4096,
        packetsReceived: 32,
        audioLevel: 0.42,
        trackMuted: false,
        trackReadyState: 'live',
        audioElPaused: false,
        audioElReadyState: 4,
        audioSessionType: 'playback',
        audioContextState: null,
        webAudioActive: false,
        eventLog: expect.any(Array),
      });
      expect(diag.eventLog.some((l) => l.includes('ontrack'))).toBe(true);
    } finally {
      Object.defineProperty(navigator, 'audioSession', {
        configurable: true,
        value: prevAudioSession,
      });
      host.dispose();
      client.dispose();
    }
  });

  it('routes remote stream through unlocked AudioContext and keeps audioEl muted as pull-sink', async () => {
    const bus = new MockRealtimeBus();
    const hostEndpoint = bus.createEndpoint('dm-1', 'tab-dm', 'host');
    const playerEndpoint = bus.createEndpoint('player-samsung', 'tab-samsung', 'player');
    const audioTrack = makeMockTrack('audio', 'Spotify');
    const host = new WebRTCAudioHostService({
      realtime: hostEndpoint,
      createPeerConnection: () => new MockRTCPeerConnection() as unknown as RTCPeerConnection,
      captureDisplayStream: async () => makeMockMediaStream([audioTrack], []),
    });

    const gainNodeMock = {
      gain: { value: 1 },
      connect: vi.fn(),
      disconnect: vi.fn(),
    };
    const streamSourceMock = {
      connect: vi.fn(),
      disconnect: vi.fn(),
    };
    const mockCtx = {
      state: 'running' as AudioContextState,
      destination: {},
      resume: vi.fn(async () => {}),
      close: vi.fn(async () => {}),
      createBuffer: vi.fn(() => ({})),
      createBufferSource: vi.fn(() => ({ buffer: null, connect: vi.fn(), start: vi.fn() })),
      createMediaStreamSource: vi.fn(() => streamSourceMock),
      createGain: vi.fn(() => gainNodeMock),
    };

    const winWithAudio = window as unknown as { AudioContext?: unknown };
    const prevAudioCtx = winWithAudio.AudioContext;
    winWithAudio.AudioContext = function MockAudioContext() {
      return mockCtx;
    };

    const clientPCs: MockRTCPeerConnection[] = [];
    const mockAudioState = {
      autoplay: true,
      volume: 1,
      muted: false,
      paused: true,
      srcObject: null as MediaProvider | null,
      play: vi.fn(async () => {
        mockAudioState.paused = false;
      }),
      pause: vi.fn(),
    };

    const client = new WebRTCAudioClientService({
      realtime: playerEndpoint,
      createPeerConnection: () => {
        const pc = new MockRTCPeerConnection();
        clientPCs.push(pc);
        return pc as unknown as RTCPeerConnection;
      },
      createAudioElement: () => mockAudioState as unknown as HTMLAudioElement,
      useWebAudio: true,
    });

    try {
      host.bindSignaling();
      client.bindSignaling();
      await host.startBroadcast();
      await client.joinAudio('SamsungUser');
      await new Promise((r) => setTimeout(r, 10));

      clientPCs[0].ontrack?.({
        track: audioTrack as unknown as MediaStreamTrack,
        streams: [makeMockMediaStream([audioTrack])],
      });

      // 1x by Host startBroadcast(), 1x by Client ontrack
      expect(mockCtx.createMediaStreamSource).toHaveBeenCalledTimes(2);
      expect(streamSourceMock.connect).toHaveBeenCalledWith(gainNodeMock);
      expect(gainNodeMock.connect).toHaveBeenCalledWith(mockCtx.destination);
      // <audio> element stays muted so mobile autoplay never blocks it and there is no echo
      expect(mockAudioState.muted).toBe(true);
      expect(gainNodeMock.gain.value).toBeCloseTo(0.7, 2);

      client.setVolume(40);
      expect(gainNodeMock.gain.value).toBeCloseTo(0.4, 2);
      expect(mockAudioState.muted).toBe(true);

      client.toggleMute();
      expect(gainNodeMock.gain.value).toBe(0);
    } finally {
      winWithAudio.AudioContext = prevAudioCtx;
      host.dispose();
      client.dispose();
    }
  });

  it('unlocks an empty MediaStream in the join tap, adds the track without swapping srcObject, and plays unmuted without AudioContext (Android path)', async () => {
    const bus = new MockRealtimeBus();
    const hostEndpoint = bus.createEndpoint('dm-1', 'tab-dm', 'host');
    const playerEndpoint = bus.createEndpoint('player-android', 'tab-android', 'player');
    const audioTrack = makeMockTrack('audio', 'Tavern');
    const host = new WebRTCAudioHostService({
      realtime: hostEndpoint,
      createPeerConnection: () => new MockRTCPeerConnection() as unknown as RTCPeerConnection,
      captureDisplayStream: async () => makeMockMediaStream([audioTrack], []),
    });

    const tracks: unknown[] = [];
    const playbackStream = {
      getTracks: () => tracks,
      getAudioTracks: () => tracks,
      addTrack: vi.fn((t: unknown) => tracks.push(t)),
      removeTrack: vi.fn(),
    } as unknown as MediaStream;

    const srcObjectWrites: unknown[] = [];
    let srcObjectValue: MediaProvider | null = null;
    const mockAudio = {
      autoplay: true,
      volume: 1,
      muted: false,
      paused: true,
      get srcObject() {
        return srcObjectValue;
      },
      set srcObject(v: MediaProvider | null) {
        srcObjectWrites.push(v);
        srcObjectValue = v;
      },
      play: vi.fn(async () => {
        mockAudio.paused = false;
      }),
      pause: vi.fn(),
    };

    const clientPCs: MockRTCPeerConnection[] = [];
    const client = new WebRTCAudioClientService({
      realtime: playerEndpoint,
      createPeerConnection: () => {
        const pc = new MockRTCPeerConnection();
        clientPCs.push(pc);
        return pc as unknown as RTCPeerConnection;
      },
      createAudioElement: () => mockAudio as unknown as HTMLAudioElement,
      createMediaStream: () => playbackStream,
      useWebAudio: false,
    });

    try {
      host.bindSignaling();
      client.bindSignaling();
      await host.startBroadcast();
      await client.joinAudio('AndroidUser');
      await new Promise((r) => setTimeout(r, 10));

      // Tap: element bound to the empty stream + play() called synchronously inside the gesture
      expect(srcObjectValue).toBe(playbackStream);
      expect(mockAudio.play).toHaveBeenCalled();

      clientPCs[0].ontrack?.({
        track: audioTrack as unknown as MediaStreamTrack,
        streams: [makeMockMediaStream([audioTrack])],
      });

      // Track is added to the SAME stream, srcObject is never swapped again (no load/AbortError reset)
      expect(playbackStream.addTrack).toHaveBeenCalledWith(audioTrack);
      expect(srcObjectWrites).toEqual([playbackStream]);
      // Android path: unmuted <audio>, volume via el.volume, no AudioContext
      expect(mockAudio.muted).toBe(false);
      expect(mockAudio.volume).toBeCloseTo(0.7, 2);
      client.setVolume(40);
      expect(mockAudio.volume).toBeCloseTo(0.4, 2);
      expect((await client.getDiagnostics()).audioContextState).toBeNull();
    } finally {
      host.dispose();
      client.dispose();
    }
  });

  it('watchdog surfaces needsPlaybackUnlock when the element stays silently paused after a track arrived', async () => {
    vi.useFakeTimers();
    const bus = new MockRealtimeBus();
    const hostEndpoint = bus.createEndpoint('dm-1', 'tab-dm', 'host');
    const playerEndpoint = bus.createEndpoint('player-silent', 'tab-silent', 'player');
    const audioTrack = makeMockTrack('audio', 'Tavern');
    const host = new WebRTCAudioHostService({
      realtime: hostEndpoint,
      createPeerConnection: () => new MockRTCPeerConnection() as unknown as RTCPeerConnection,
      captureDisplayStream: async () => makeMockMediaStream([audioTrack], []),
    });
    // play() resolves, but the browser keeps the element paused (Samsung Internet behaviour)
    const mockAudio = {
      autoplay: true,
      volume: 1,
      muted: false,
      paused: true,
      srcObject: null as MediaProvider | null,
      play: vi.fn(async () => {}),
      pause: vi.fn(),
    };
    const clientPCs: MockRTCPeerConnection[] = [];
    const client = new WebRTCAudioClientService({
      realtime: playerEndpoint,
      createPeerConnection: () => {
        const pc = new MockRTCPeerConnection();
        clientPCs.push(pc);
        return pc as unknown as RTCPeerConnection;
      },
      createAudioElement: () => mockAudio as unknown as HTMLAudioElement,
      useWebAudio: false,
    });

    try {
      host.bindSignaling();
      client.bindSignaling();
      await host.startBroadcast();
      await client.joinAudio('SilentUser');
      await vi.advanceTimersByTimeAsync(10);
      clientPCs[0].ontrack?.({
        track: audioTrack as unknown as MediaStreamTrack,
        streams: [makeMockMediaStream([audioTrack])],
      });
      expect(client.getSnapshot().needsPlaybackUnlock).toBe(false);
      await vi.advanceTimersByTimeAsync(2000);
      expect(client.getSnapshot().needsPlaybackUnlock).toBe(true);
      expect((await client.getDiagnostics()).eventLog.some((l) => l.includes('watchdog'))).toBe(true);
    } finally {
      host.dispose();
      client.dispose();
      vi.useRealTimers();
    }
  });
});

