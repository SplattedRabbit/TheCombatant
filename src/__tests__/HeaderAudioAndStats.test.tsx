import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PCHeaderStatsWidget } from '../components/player/header/PCHeaderStatsWidget.tsx';
import { HeaderAudioButton } from '../components/shared/HeaderAudioButton.tsx';
import * as TableAudioContextModule from '../context/TableAudioContext.tsx';

describe('Header Audio & Inline Healthbar UI Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('PCHeaderStatsWidget renders inline HP bar with Temp-HP and opens Damage/Heal/Temp-HP popover', () => {
    const mockPc = {
      id: 'pc-1',
      name: 'Kaelen',
      hp: 24,
      maxHP: 30,
      conditions: [{ n: 'Temp-HP', tmpVal: 5 }],
    } as React.ComponentProps<typeof PCHeaderStatsWidget>['pc'];

    render(<PCHeaderStatsWidget pc={mockPc} finalIni="+4" />);

    expect(screen.getByText(/24\/30/)).toBeInTheDocument();
    expect(screen.getByText(/\+5/)).toBeInTheDocument();
    expect(screen.getByText(/Init \+4/)).toBeInTheDocument();

    const trigger = screen.getByRole('button', { name: /24\/30/i });
    fireEvent.click(trigger);

    expect(screen.getByPlaceholderText(/Val/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /- Damage/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /\+ Heal/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /\+ Temp/i })).toBeInTheDocument();
  });

  it('HeaderAudioButton renders DM live counter & quick-duck button for authorized host', () => {
    const toggleHostDucking = vi.fn();
    vi.spyOn(TableAudioContextModule, 'useOptionalTableAudio').mockReturnValue({
      role: 'host',
      canBroadcastAudio: true,
      tabCaptureSupport: { supported: true },
      isIOS: false,
      isDockOpen: false,
      isDockCollapsed: false,
      setDockOpen: vi.fn(),
      toggleDockOpen: vi.fn(),
      setDockCollapsed: vi.fn(),
      host: {
        isTableConnected: true,
        isLive: true,
        streamId: 'stream-1',
        sourceLabel: 'YouTube',
        masterGain: 100,
        isDucked: false,
        isMutedAll: false,
        listeners: [
          { peerKey: 'u1:t1', userId: 'u1', tabId: 't1', name: 'A', state: 'connected' },
        ],
        error: null,
      },
      client: {} as NonNullable<ReturnType<typeof TableAudioContextModule.useOptionalTableAudio>>['client'],
      startBroadcast: vi.fn(async () => true),
      switchTabSource: vi.fn(async () => true),
      stopBroadcast: vi.fn(async () => {}),
      setHostMasterGain: vi.fn(),
      toggleHostDucking,
      toggleHostMuteAll: vi.fn(),
      clearHostError: vi.fn(),
      getHostAudioLevel: vi.fn(() => 0.5),
      joinAudio: vi.fn(async () => {}),
      leaveAudio: vi.fn(async () => {}),
      reconnectAudio: vi.fn(async () => {}),
      resumeClientPlayback: vi.fn(async () => {}),
      dismissInvite: vi.fn(),
      setClientVolume: vi.fn(),
      toggleClientMute: vi.fn(),
      getClientAudioDiagnostics: vi.fn(async () => null),
    });

    render(<HeaderAudioButton />);

    expect(screen.getByText(/Live · 1 🎧/)).toBeInTheDocument();
    const duckBtn = screen.getByTitle(/Duck Table Audio/i);
    fireEvent.click(duckBtn);
    expect(toggleHostDucking).toHaveBeenCalledTimes(1);
  });

  it('HeaderAudioButton shows Enable Sound unlock button for player when needsPlaybackUnlock is true', () => {
    const resumeClientPlayback = vi.fn(async () => {});
    vi.spyOn(TableAudioContextModule, 'useOptionalTableAudio').mockReturnValue({
      role: 'player',
      canBroadcastAudio: false,
      tabCaptureSupport: { supported: false },
      isIOS: true,
      isDockOpen: false,
      isDockCollapsed: false,
      setDockOpen: vi.fn(),
      toggleDockOpen: vi.fn(),
      setDockCollapsed: vi.fn(),
      host: {} as NonNullable<ReturnType<typeof TableAudioContextModule.useOptionalTableAudio>>['host'],
      client: {
        isTableConnected: true,
        hostLive: true,
        streamId: 'stream-1',
        invitePending: false,
        isListening: true,
        connectionState: 'connected',
        needsPlaybackUnlock: true,
        volume: 70,
        muted: false,
        error: null,
      },
      startBroadcast: vi.fn(async () => false),
      switchTabSource: vi.fn(async () => false),
      stopBroadcast: vi.fn(async () => {}),
      setHostMasterGain: vi.fn(),
      toggleHostDucking: vi.fn(),
      toggleHostMuteAll: vi.fn(),
      clearHostError: vi.fn(),
      getHostAudioLevel: vi.fn(() => 0),
      joinAudio: vi.fn(async () => {}),
      leaveAudio: vi.fn(async () => {}),
      reconnectAudio: vi.fn(async () => {}),
      resumeClientPlayback,
      dismissInvite: vi.fn(),
      setClientVolume: vi.fn(),
      toggleClientMute: vi.fn(),
      getClientAudioDiagnostics: vi.fn(async () => null),
    });

    render(<HeaderAudioButton />);

    const unlockBtn = screen.getByRole('button', { name: /Enable Sound/i });
    fireEvent.click(unlockBtn);
    expect(resumeClientPlayback).toHaveBeenCalledTimes(1);
  });
});
