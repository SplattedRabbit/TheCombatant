/**
 * @module    CombatEngineContext
 * @summary   Stellt den React-Context und Provider für die asynchron geladene Vanilla-Engine bereit.
 *            Initialisiert die Engine beim ersten App-Start und stellt Referenzen zur Verfügung.
 * @exports   CombatEngineContext, CombatEngineProvider, useCombatEngine
 * @reads     Dynamischer Import von @core/state/state-core.js
 * @stateOps  keine
 * @depends   React
 * @notHere   State-Snapshots spiegeln -> useCombatState.ts | Domain-Typen -> src/types/combat.ts
 */

import { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import { storageService } from '../services/storage/StorageService.ts';
import { CombatState, getState, getActivePC, StateEvents, hydrateMissingCantrips } from '@core/state.js';
import { CombatSpells } from '@core/spells.js';
import { realtimeManager } from '../services/network/RealtimeManager.ts';
import { logger } from '../utils/logger';

import type { CombatStateSnapshot, Combatant } from '../types/combat';

// Typendefinitionen für das Engine-Modul
interface CombatEventBus {
  listeners?: Record<string, Array<(...args: unknown[]) => void>>;
  on(event: string, cb: (...args: unknown[]) => void): void;
  off(event: string, cb: (...args: unknown[]) => void): void;
  emit(event: string, ...args: unknown[]): void;
}

interface CombatEngineContextType {
  isReady: boolean;
  getState: (() => CombatStateSnapshot) | null;
  getActivePC: (() => Combatant | null) | null;
  StateEvents: CombatEventBus | null;
}

export const CombatEngineContext = createContext<CombatEngineContextType>({
  isReady: false,
  getState: null,
  getActivePC: null,
  StateEvents: null,
});

export const useCombatEngine = () => useContext(CombatEngineContext);

interface ProviderProps {
  children: ReactNode;
}

export function CombatEngineProvider({ children }: ProviderProps) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        // Registriere zentralen StorageService als aktiven Adapter
        CombatState.setStorageAdapter(storageService);

        // Lade Zauberdatenbank parallel im Hintergrund (Non-Blocking für sofortigen App-Start)
        CombatSpells.loadSpells().then(() => {
          if (mounted && hydrateMissingCantrips()) {
            const pc = getActivePC();
            if (pc) StateEvents.emit('pc_changed', pc);
            StateEvents.emit('state_changed', getState());
          }
        }).catch((err: unknown) => {
          logger.warn('[CombatEngineContext] Background spell database load error:', err);
        });

        // Lade lokalen State aus dem Speicheradapter (sofort/synchron aus Cache)
        await CombatState.loadFromStorage();

        // Stelle aktive Online-Sitzung wieder her oder starte immer auf der Rollenauswahl
        const storedState = CombatState.getState();
        if (storedState.session && storedState.session.active && storedState.session.roomCode) {
          logger.log("Restoring active network session:", storedState.session.role, "Room:", storedState.session.roomCode);
          CombatState.updateSession(true, storedState.session.role, storedState.session.roomCode);

          // Auto-reconnect: Reconnect WebSocket channel after page reload (F5) to eliminate zombie sessions
          const activePC = CombatState.getActivePC();
          const userId = storageService.getCurrentUserId() || 'local-guest';
          const isHost = storedState.session.role === 'host' || storedState.session.role === 'dm';
          const role = isHost ? 'host' : 'player';
          const charName = activePC?.name || (isHost ? 'Dungeon Master' : 'Player');

          realtimeManager.joinCampaign(storedState.session.roomCode, role, {
            userId,
            userName: charName,
            characterId: activePC?.characterId || activePC?.id,
            characterName: activePC?.name,
          }).catch((reconnErr: unknown) => {
            logger.warn('[CombatEngineContext] Auto-reconnect on bootstrap failed:', reconnErr);
          });
        } else {
          CombatState.setRole('choice');
        }

        if (mounted) {
          setIsReady(true);
        }
      } catch (err) {
        logger.error('[CombatEngineContext] Fehler beim Engine-Bootstrap:', err);
      }
    }

    bootstrap();

    // Flush any pending saves before browser window closes, backgrounds, or reloads
    const flush = () => {
      storageService.flushPendingSaves().catch((err: unknown) => {
        logger.warn('[CombatEngineContext] Background flush error:', err);
      });
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flush();
      }
    };

    window.addEventListener('beforeunload', flush);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      mounted = false;
      window.removeEventListener('beforeunload', flush);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const stableGetState = useCallback(() => getState(), []);
  const stableGetActivePC = useCallback(() => getActivePC(), []);
  const contextValue = useMemo(
    () => ({
      isReady,
      getState: stableGetState,
      getActivePC: stableGetActivePC,
      StateEvents,
    }),
    [isReady, stableGetState, stableGetActivePC]
  );

  return (
    <CombatEngineContext.Provider value={contextValue}>
      {children}
    </CombatEngineContext.Provider>
  );
}
