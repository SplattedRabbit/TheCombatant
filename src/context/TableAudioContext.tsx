/**
 * @module    TableAudioContext
 * @summary   Persistent React Context managing WebRTC DM Table Audio Broadcast (Host)
 *            and Receive-Only Audio Playback (Player) across tab switches and modals.
 *            Enforces strict Supabase `profiles.can_stream_audio` feature-flag gating for DM hosts.
 * @exports   TableAudioProvider, useTableAudio, useOptionalTableAudio
 * @reads     AuthContext (profile, isConfigured), CombatState (activePC name)
 * @stateOps  none (delegates to WebRTCAudioHostService / WebRTCAudioClientService)
 * @depends   AuthContext, WebRTCAudioHostService, WebRTCAudioClientService, sdpUtils
 * @notHere   UI rendering -> HeaderAudioButton.tsx, DMAudioControls.tsx, PlayerAudioControls.tsx
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from 'react';
import { useAuth } from './AuthContext.tsx';
import {
  WebRTCAudioHostService,
  type HostAudioSnapshot,
} from '../services/audio/WebRTCAudioHostService.ts';
import {
  WebRTCAudioClientService,
  type ClientAudioSnapshot,
} from '../services/audio/WebRTCAudioClientService.ts';
import type { ClientAudioDiagnostics } from '../types/audio.ts';
import {
  canBroadcastTableAudio,
  supportsTabAudioCapture,
  isIOSDevice,
} from '../services/audio/sdpUtils.ts';
import { getActivePC } from '../../js/state.js';

export interface TableAudioContextValue {
  role: 'host' | 'player' | 'wizard' | 'choice';
  canBroadcastAudio: boolean;
  tabCaptureSupport: { supported: boolean; reason?: string };
  isIOS: boolean;
  isDockOpen: boolean;
  isDockCollapsed: boolean;
  setDockOpen: (open: boolean) => void;
  toggleDockOpen: () => void;
  setDockCollapsed: (collapsed: boolean) => void;
  host: HostAudioSnapshot;
  client: ClientAudioSnapshot;
  // Host actions
  startBroadcast: () => Promise<boolean>;
  switchTabSource: () => Promise<boolean>;
  stopBroadcast: () => Promise<void>;
  setHostMasterGain: (percent: number) => void;
  toggleHostDucking: () => void;
  toggleHostMuteAll: () => void;
  clearHostError: () => void;
  getHostAudioLevel: () => number;
  // Client actions
  joinAudio: () => Promise<void>;
  leaveAudio: () => Promise<void>;
  reconnectAudio: () => Promise<void>;
  resumeClientPlayback: () => Promise<void>;
  dismissInvite: () => void;
  setClientVolume: (percent: number) => void;
  toggleClientMute: () => void;
  getClientAudioDiagnostics: () => Promise<ClientAudioDiagnostics | null>;
}

const DEFAULT_HOST_SNAPSHOT: HostAudioSnapshot = {
  isTableConnected: false,
  isLive: false,
  streamId: null,
  sourceLabel: '',
  masterGain: 100,
  isDucked: false,
  isMutedAll: false,
  listeners: [],
  error: null,
};

const DEFAULT_CLIENT_SNAPSHOT: ClientAudioSnapshot = {
  isTableConnected: false,
  hostLive: false,
  streamId: null,
  invitePending: false,
  isListening: false,
  connectionState: 'idle',
  needsPlaybackUnlock: false,
  volume: 70,
  muted: false,
  error: null,
};

const TableAudioContext = createContext<TableAudioContextValue | undefined>(undefined);

interface TableAudioProviderProps {
  role: 'host' | 'player' | 'wizard' | 'choice';
  children: React.ReactNode;
}

export const TableAudioProvider: React.FC<TableAudioProviderProps> = ({ role, children }) => {
  const { profile, isConfigured } = useAuth();

  const canBroadcastAudio = useMemo(
    () =>
      canBroadcastTableAudio({
        role,
        isSupabaseConfigured: isConfigured,
        profileCanStream: profile?.can_stream_audio ?? false,
      }),
    [role, isConfigured, profile?.can_stream_audio]
  );

  const tabCaptureSupport = useMemo(() => supportsTabAudioCapture(), []);
  const isIOS = useMemo(() => isIOSDevice(), []);

  const [isDockOpen, setIsDockOpen] = useState(false);
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [hostSnap, setHostSnap] = useState<HostAudioSnapshot>(DEFAULT_HOST_SNAPSHOT);
  const [clientSnap, setClientSnap] = useState<ClientAudioSnapshot>(DEFAULT_CLIENT_SNAPSHOT);

  const hostServiceRef = useRef<WebRTCAudioHostService | null>(null);
  const clientServiceRef = useRef<WebRTCAudioClientService | null>(null);

  // Manage Host service lifecycle (strictly gated by canBroadcastAudio)
  useEffect(() => {
    if (!canBroadcastAudio) {
      if (hostServiceRef.current) {
        hostServiceRef.current.dispose();
        hostServiceRef.current = null;
      }
      setHostSnap(DEFAULT_HOST_SNAPSHOT);
      if (role === 'host' || role === 'choice') {
        setIsDockOpen(false);
      }
      return;
    }

    const svc = new WebRTCAudioHostService();
    hostServiceRef.current = svc;
    svc.bindSignaling();
    const unsub = svc.subscribe((snap) => setHostSnap(snap));

    return () => {
      unsub();
      svc.dispose();
      if (hostServiceRef.current === svc) {
        hostServiceRef.current = null;
      }
      setHostSnap(DEFAULT_HOST_SNAPSHOT);
    };
  }, [canBroadcastAudio, role]);

  // Manage Player client service lifecycle
  useEffect(() => {
    if (role !== 'player') {
      if (clientServiceRef.current) {
        clientServiceRef.current.dispose();
        clientServiceRef.current = null;
      }
      setClientSnap(DEFAULT_CLIENT_SNAPSHOT);
      return;
    }

    const svc = new WebRTCAudioClientService();
    clientServiceRef.current = svc;
    svc.bindSignaling();
    const unsub = svc.subscribe((snap) => setClientSnap(snap));

    return () => {
      unsub();
      svc.dispose();
      if (clientServiceRef.current === svc) {
        clientServiceRef.current = null;
      }
      setClientSnap(DEFAULT_CLIENT_SNAPSHOT);
    };
  }, [role]);

  const toggleDockOpen = useCallback(() => {
    setIsDockOpen((prev) => {
      const next = !prev;
      if (next) setIsDockCollapsed(false);
      return next;
    });
  }, []);

  const startBroadcast = useCallback(async () => {
    if (!hostServiceRef.current) return false;
    setIsDockOpen(true);
    setIsDockCollapsed(false);
    return hostServiceRef.current.startBroadcast();
  }, []);

  const switchTabSource = useCallback(async () => {
    if (!hostServiceRef.current) return false;
    return hostServiceRef.current.switchTabSource();
  }, []);

  const stopBroadcast = useCallback(async () => {
    if (!hostServiceRef.current) return;
    await hostServiceRef.current.stopBroadcast();
  }, []);

  const setHostMasterGain = useCallback((percent: number) => {
    hostServiceRef.current?.setMasterGain(percent);
  }, []);

  const toggleHostDucking = useCallback(() => {
    hostServiceRef.current?.toggleDucking();
  }, []);

  const toggleHostMuteAll = useCallback(() => {
    hostServiceRef.current?.toggleMuteAll();
  }, []);

  const clearHostError = useCallback(() => {
    hostServiceRef.current?.clearError();
  }, []);

  const getHostAudioLevel = useCallback(() => {
    return hostServiceRef.current ? hostServiceRef.current.getAudioLevel() : 0;
  }, []);

  const joinAudio = useCallback(async () => {
    if (!clientServiceRef.current) return;
    const activePC = getActivePC();
    const peerName = activePC?.name || profile?.name || 'Player';
    await clientServiceRef.current.joinAudio(peerName);
  }, [profile?.name]);

  const leaveAudio = useCallback(async () => {
    if (!clientServiceRef.current) return;
    await clientServiceRef.current.leaveAudio();
    setIsDockOpen(false);
  }, []);

  const reconnectAudio = useCallback(async () => {
    if (!clientServiceRef.current) return;
    await clientServiceRef.current.reconnectAudio();
  }, []);

  const resumeClientPlayback = useCallback(async () => {
    if (!clientServiceRef.current) return;
    await clientServiceRef.current.resumePlayback();
  }, []);

  const dismissInvite = useCallback(() => {
    clientServiceRef.current?.dismissInvite();
    setIsDockOpen(false);
  }, []);

  const setClientVolume = useCallback((percent: number) => {
    clientServiceRef.current?.setVolume(percent);
  }, []);

  const toggleClientMute = useCallback(() => {
    clientServiceRef.current?.toggleMute();
  }, []);

  const getClientAudioDiagnostics = useCallback(async (): Promise<ClientAudioDiagnostics | null> => {
    if (!clientServiceRef.current) return null;
    return clientServiceRef.current.getDiagnostics();
  }, []);

  const value = useMemo<TableAudioContextValue>(
    () => ({
      role,
      canBroadcastAudio,
      tabCaptureSupport,
      isIOS,
      isDockOpen,
      isDockCollapsed,
      setDockOpen: setIsDockOpen,
      toggleDockOpen,
      setDockCollapsed: setIsDockCollapsed,
      host: hostSnap,
      client: clientSnap,
      startBroadcast,
      switchTabSource,
      stopBroadcast,
      setHostMasterGain,
      toggleHostDucking,
      toggleHostMuteAll,
      clearHostError,
      getHostAudioLevel,
      joinAudio,
      leaveAudio,
      reconnectAudio,
      resumeClientPlayback,
      dismissInvite,
      setClientVolume,
      toggleClientMute,
      getClientAudioDiagnostics,
    }),
    [
      role,
      canBroadcastAudio,
      tabCaptureSupport,
      isIOS,
      isDockOpen,
      isDockCollapsed,
      toggleDockOpen,
      hostSnap,
      clientSnap,
      startBroadcast,
      switchTabSource,
      stopBroadcast,
      setHostMasterGain,
      toggleHostDucking,
      toggleHostMuteAll,
      clearHostError,
      getHostAudioLevel,
      joinAudio,
      leaveAudio,
      reconnectAudio,
      resumeClientPlayback,
      dismissInvite,
      setClientVolume,
      toggleClientMute,
      getClientAudioDiagnostics,
    ]
  );

  return <TableAudioContext.Provider value={value}>{children}</TableAudioContext.Provider>;
};

export const useOptionalTableAudio = (): TableAudioContextValue | undefined => {
  return useContext(TableAudioContext);
};

export const useTableAudio = (): TableAudioContextValue => {
  const ctx = useContext(TableAudioContext);
  if (!ctx) {
    throw new Error('useTableAudio must be used within a TableAudioProvider');
  }
  return ctx;
};

