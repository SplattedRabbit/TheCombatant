/**
 * @module    sdpUtils
 * @summary   Pure WebRTC audio helpers: Opus 128 kbps stereo SDP tuning, STUN/TURN ICE config,
 *            browser capability detection, and DM audio broadcast feature-flag gating.
 * @exports   DEFAULT_STUN_SERVERS, getRtcIceServers, tuneOpusMusicSdp, supportsTabAudioCapture,
 *            isIOSDevice, canBroadcastTableAudio, makePeerKey, isEnvelopeTargetedToMe
 * @reads     none (pure functions)
 * @stateOps  none
 * @depends   none
 * @notHere   RTCPeerConnection lifecycle -> WebRTCAudioHostService.ts / WebRTCAudioClientService.ts
 */

export const DEFAULT_STUN_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

const OPUS_MUSIC_PARAMS: Record<string, string> = {
  stereo: '1',
  'sprop-stereo': '1',
  maxaveragebitrate: '128000',
  cbr: '1',
  usedtx: '0',
};

/**
 * Returns default public STUN servers merged with any dynamically provided ICE/TURN servers.
 */
export function getRtcIceServers(customServers?: RTCIceServer[]): RTCIceServer[] {
  const base = DEFAULT_STUN_SERVERS.map((s) => ({ ...s }));
  if (!Array.isArray(customServers) || customServers.length === 0) {
    return base;
  }
  return [...base, ...customServers];
}

/**
 * Tunes the Opus codec fmtp line in an SDP string for high-quality stereo music streaming
 * (128 kbps CBR stereo, DTX disabled so quiet ambient tracks are not clipped).
 */
export function tuneOpusMusicSdp(sdp: string): string {
  if (!sdp || typeof sdp !== 'string') return sdp;

  const eol = sdp.includes('\r\n') ? '\r\n' : '\n';
  const lines = sdp.split(/\r?\n/);

  let opusPayloadType: string | null = null;
  let opusRtpmapIdx = -1;

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^a=rtpmap:(\d+)\s+opus\/48000/i);
    if (match) {
      opusPayloadType = match[1];
      opusRtpmapIdx = i;
      break;
    }
  }

  if (!opusPayloadType) {
    return sdp;
  }

  const fmtpPrefix = `a=fmtp:${opusPayloadType} `;
  let fmtpIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith(fmtpPrefix)) {
      fmtpIdx = i;
      break;
    }
  }

  if (fmtpIdx !== -1) {
    const rawParams = lines[fmtpIdx].slice(fmtpPrefix.length).trim();
    const paramOrder: string[] = [];
    const paramMap = new Map<string, string>();

    if (rawParams.length > 0) {
      for (const part of rawParams.split(';')) {
        const trimmed = part.trim();
        if (!trimmed) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx === -1) {
          if (!paramMap.has(trimmed)) {
            paramOrder.push(trimmed);
            paramMap.set(trimmed, '');
          }
        } else {
          const k = trimmed.slice(0, eqIdx).trim();
          const v = trimmed.slice(eqIdx + 1).trim();
          if (!paramMap.has(k)) {
            paramOrder.push(k);
          }
          paramMap.set(k, v);
        }
      }
    }

    for (const [key, val] of Object.entries(OPUS_MUSIC_PARAMS)) {
      if (!paramMap.has(key)) {
        paramOrder.push(key);
      }
      paramMap.set(key, val);
    }

    const rebuilt = paramOrder
      .map((k) => {
        const v = paramMap.get(k);
        return v === '' ? k : `${k}=${v}`;
      })
      .join(';');

    lines[fmtpIdx] = `${fmtpPrefix}${rebuilt}`;
  } else if (opusRtpmapIdx !== -1) {
    const rebuilt = Object.entries(OPUS_MUSIC_PARAMS)
      .map(([k, v]) => `${k}=${v}`)
      .join(';');
    lines.splice(opusRtpmapIdx + 1, 0, `${fmtpPrefix}${rebuilt}`);
  }

  return lines.join(eol);
}

/**
 * Checks whether the current browser supports isolated tab audio capture via getDisplayMedia.
 * Desktop Chromium (Chrome / Edge / Brave / Opera) supports this reliably; Firefox and mobile browsers do not.
 */
export function supportsTabAudioCapture(
  nav: Partial<Navigator> | undefined = typeof navigator !== 'undefined' ? navigator : undefined
): { supported: boolean; reason?: string } {
  if (!nav) {
    return { supported: false, reason: 'Browser media APIs are unavailable.' };
  }

  const ua = nav.userAgent || '';
  if (/\b(iphone|ipad|ipod|android)\b/i.test(ua)) {
    return {
      supported: false,
      reason: 'DM tab-audio streaming requires Desktop Chrome or Edge (mobile browsers cannot share tab audio).',
    };
  }

  if (/\bfirefox\//i.test(ua)) {
    return {
      supported: false,
      reason: 'Firefox does not support tab audio capture. Please open the DM Screen in Desktop Chrome or Edge to stream audio.',
    };
  }

  if (/^((?!chrome|chromium|edg|opr).)*safari/i.test(ua)) {
    return {
      supported: false,
      reason: 'Safari does not support tab audio capture. Please open the DM Screen in Desktop Chrome or Edge to stream audio.',
    };
  }

  const hasDisplayMedia = Boolean(
    nav.mediaDevices && typeof nav.mediaDevices.getDisplayMedia === 'function'
  );
  if (!hasDisplayMedia) {
    return {
      supported: false,
      reason: 'This browser does not support getDisplayMedia(). Please use Desktop Chrome or Edge.',
    };
  }

  return { supported: true };
}

/**
 * Detects iOS / iPadOS devices (where HTML5 audio volume is controlled strictly by hardware buttons).
 */
export function isIOSDevice(
  nav: Partial<Navigator> | undefined = typeof navigator !== 'undefined' ? navigator : undefined
): boolean {
  if (!nav) return false;
  const ua = nav.userAgent || '';
  const platform = (nav as any).platform || '';
  const maxTouchPoints = typeof nav.maxTouchPoints === 'number' ? nav.maxTouchPoints : 0;
  return /iPad|iPhone|iPod/.test(ua) || (platform === 'MacIntel' && maxTouchPoints > 1);
}

export function isLocalDevHostname(hostname: string | undefined): boolean {
  if (!hostname) return false;
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.startsWith('192.168.') ||
    hostname.startsWith('10.') ||
    hostname.endsWith('.local')
  );
}

/**
 * Central feature-flag gate for DM Table Audio Broadcasting.
 * On production (Supabase configured), strictly requires `profile.can_stream_audio === true`.
 * In unconfigured local dev mode on localhost, permits testing without Supabase.
 */
export function canBroadcastTableAudio(params: {
  role: string;
  isSupabaseConfigured: boolean;
  profileCanStream?: boolean | null;
  hostname?: string;
}): boolean {
  if (params.role !== 'host') return false;
  if (params.isSupabaseConfigured) {
    return params.profileCanStream === true;
  }
  const host =
    params.hostname ??
    (typeof window !== 'undefined' && window.location ? window.location.hostname : '');
  return isLocalDevHostname(host);
}

export function makePeerKey(userId: string, tabId: string): string {
  return `${userId || 'unknown'}:${tabId || 'default'}`;
}

export function isEnvelopeTargetedToMe(
  payload: { targetUserId?: string; targetTabId?: string } | null | undefined,
  myUserId: string | null,
  myTabId: string
): boolean {
  if (!payload) return false;
  if (payload.targetTabId && payload.targetTabId !== myTabId) {
    return false;
  }
  if (payload.targetUserId && myUserId && payload.targetUserId !== myUserId) {
    return false;
  }
  return true;
}

