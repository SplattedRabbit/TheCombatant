import { useEffect, useState } from 'react';
import { useCombatState } from './hooks/useCombatState';
import { RoleSelection } from './components/RoleSelection';
import { DMScreen } from './components/dm/DMScreen';
import { PlayerSheet } from './components/player/PlayerSheet';
import { MobileSpellView } from './components/mobile/MobileSpellView';
import { MobileLevelUpView } from './components/mobile/levelup/MobileLevelUpView';
import { CharacterWizardDialog } from './components/player/CharacterWizardDialog';
import { initRealtimeSyncBridge } from './services/network/RealtimeSyncBridge.ts';
import { realtimeManager } from './services/network/RealtimeManager.ts';
import { TableAudioProvider } from './context/TableAudioContext.tsx';
import { RulebookProvider, useRulebooks } from './context/RulebookContext.tsx';
import { RulebookSelectionModal } from './components/dialogs/RulebookSelectionModal.tsx';
import { CombatState } from '@core/state.js';
import type { Combatant } from './types/combat';

const RulebookPromptGate: React.FC<{ pc: Combatant | null }> = ({ pc }) => {
  const { allowedSources, needsSelection, saveAllowedSources } = useRulebooks();
  if (!pc || !needsSelection) return null;
  return (
    <RulebookSelectionModal
      isOpen={true}
      isRequired={true}
      characterName={pc.name}
      initialSources={allowedSources}
      onSave={saveAllowedSources}
    />
  );
};

const MOBILE_SPELL_MODE_KEY = 'dd_mobile_spell_mode';

export default function App() {
  const { state, activePC, isReady } = useCombatState();
  const [isMobileSpellMode, setIsMobileSpellMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MOBILE_SPELL_MODE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isMobileLevelUpOpen, setIsMobileLevelUpOpen] = useState(false);

  const updateMobileSpellMode = (enabled: boolean) => {
    setIsMobileSpellMode(enabled);
    try {
      if (enabled) {
        localStorage.setItem(MOBILE_SPELL_MODE_KEY, '1');
      } else {
        localStorage.removeItem(MOBILE_SPELL_MODE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };
  const rawRole = state?.session?.role || state?.mode;
  const role = (rawRole === 'host' || rawRole === 'dm')
    ? 'host'
    : (rawRole === 'player' || rawRole === 'client'
      ? 'player'
      : (rawRole === 'wizard' ? 'wizard' : 'choice'));

  // Initialize Realtime Sync Bridge
  useEffect(() => {
    initRealtimeSyncBridge();
  }, []);

  // Sync Skalierungs-Logik (Zoom)
  useEffect(() => {
    if (!isReady) return;

    if (role === 'choice' || ((isMobileSpellMode || isMobileLevelUpOpen) && role === 'player' && Boolean(activePC))) {
      document.documentElement.style.setProperty('--app-scale', '1.0');
      const appRoot = document.getElementById('appRoot');
      if (appRoot) appRoot.style.width = '';
      return;
    }

    const applyScaleFactor = () => {
      const appRoot = document.getElementById('appRoot');
      if (!appRoot) return;

      const targetWidth = 1150;
      let scale = window.innerWidth / targetWidth;
      
      // Festgelegte Breite auf targetWidth (1150px) belassen, damit die Skalierung
      // exakt der Bildschirmbreite entspricht.
      appRoot.style.width = targetWidth + 'px';

      const maxScale = role === 'wizard' ? 1.2 : 1.6;
      scale = Math.max(0.6, Math.min(maxScale, scale));
      document.documentElement.style.setProperty('--app-scale', scale.toString());
    };

    window.addEventListener('resize', applyScaleFactor);

    // Initialer Aufruf
    applyScaleFactor();

    // Staggered updates to handle layout/rendering latency
    const t1 = setTimeout(applyScaleFactor, 50);
    const t2 = setTimeout(applyScaleFactor, 250);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('resize', applyScaleFactor);
    };
  }, [isReady, role, isMobileSpellMode, isMobileLevelUpOpen, activePC]);

  if (!isReady) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#2a1a0a' }}>
        <div style={{ textAlign: 'center', fontFamily: 'var(--font-title)' }}>
          <div className="hp-emblem" style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'radial-gradient(circle, #f4e8c1 0%, #c8a96e 70%, #9a7a2e 100%)', border: '2px double var(--red)', display: 'inline-flex', justifyContent: 'center', alignItems: 'center', animation: 'spin 2s linear infinite', marginBottom: '15px' }}>
            <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--red)' }}>D&D</span>
          </div>
          <h2 style={{ color: 'var(--red)', letterSpacing: '1px' }}>Loading D&D 3.5e Combat Engine...</h2>
          <p style={{ color: 'var(--inkl)', fontStyle: 'italic', fontSize: '11px' }}>Please wait, adventure is initializing.</p>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  if (role === 'choice') {
    return <RoleSelection />;
  }

  let content: React.ReactNode;
  if (role === 'host') {
    content = <DMScreen state={state} />;
  } else if (role === 'wizard') {
    content = (
      <CharacterWizardDialog
        onClose={() => {
          if (CombatState.getState()?.session?.role === 'wizard') {
            CombatState.setRole(activePC ? 'player' : 'choice');
          }
        }}
      />
    );
  } else {
    // Player
    if (!activePC) {
      content = (
        <div className="sheet" style={{ maxWidth: '500px', margin: '40px auto', textAlign: 'center', padding: '24px' }}>
          <h2 style={{ fontFamily: 'var(--font-title)', color: 'var(--red)', fontSize: '20px', marginBottom: '10px' }}>
            No Active Character
          </h2>
          <hr style={{ border: 'none', borderTop: '0.5px solid var(--pb)', margin: '10px 0 20px' }} />
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--inkm)', lineHeight: 1.5, marginBottom: '20px' }}>
            There is currently no active player character (PC) loaded in this session.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
            <button className="btn btn-p" onClick={() => window.location.reload()}>🔄 Reload Page</button>
            <button 
              className="btn" 
              onClick={() => {
                realtimeManager.leaveCampaign();
                CombatState.updateSession(false, 'choice', '');
                CombatState.setRole('choice');
              }}
            >
              🎭 Change Role
            </button>
          </div>
        </div>
      );
    } else if (isMobileLevelUpOpen) {
      content = (
        <MobileLevelUpView
          pc={activePC}
          onClose={() => setIsMobileLevelUpOpen(false)}
        />
      );
    } else if (isMobileSpellMode) {
      content = (
        <MobileSpellView
          pc={activePC}
          onExitMobile={() => updateMobileSpellMode(false)}
          onOpenMobileLevelUp={() => setIsMobileLevelUpOpen(true)}
        />
      );
    } else {
      content = (
        <PlayerSheet
          pc={activePC}
          onEnterMobileSpells={() => updateMobileSpellMode(true)}
          onEnterMobileLevelUp={() => setIsMobileLevelUpOpen(true)}
        />
      );
    }
  }

  return (
    <TableAudioProvider role={role}>
      <RulebookProvider pc={role === 'player' ? activePC : null}>
        <div id="appWrapper">
          <div id="appRoot">
            {content}
          </div>
        </div>
        {role === 'player' && <RulebookPromptGate pc={activePC} />}
      </RulebookProvider>
    </TableAudioProvider>
  );
}
