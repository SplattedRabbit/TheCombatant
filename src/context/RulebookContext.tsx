/**
 * @module    RulebookContext
 * @summary   Per-character rulebook selection context providing allowedSources, needsSelection flag, and isSourceAllowed helper.
 * @exports   RulebookProvider, useRulebooks, RulebookContextValue
 * @reads     pc.settings.allowedSources
 * @stateOps  CombatState.updatePCBatch
 * @depends   @core/rules.js, @core/state.js
 * @notHere   Pure rule normalization -> js/rules/sourceRegistry.js
 */

import React, { createContext, useCallback, useContext, useMemo } from 'react';
import {
  ALL_CHARACTER_SOURCES,
  ensureValidAllowedSources,
  hasConfiguredAllowedSources,
  isSourceAllowed as checkSourceAllowed,
  resolveAllowedSources,
  type RulebookSourceId,
} from '@core/rules.js';
import { CombatState } from '@core/state.js';
import type { Combatant } from '../types/combat';

export interface RulebookContextValue {
  allowedSources: RulebookSourceId[];
  needsSelection: boolean;
  isSourceAllowed: (rawSource?: string | null) => boolean;
  saveAllowedSources: (sources: RulebookSourceId[]) => void;
}

const defaultContext: RulebookContextValue = {
  allowedSources: ALL_CHARACTER_SOURCES,
  needsSelection: false,
  isSourceAllowed: (rawSource) => checkSourceAllowed(rawSource, ALL_CHARACTER_SOURCES),
  saveAllowedSources: () => {},
};

const RulebookContext = createContext<RulebookContextValue>(defaultContext);

interface RulebookProviderProps {
  pc?: Combatant | null;
  allowedSourcesOverride?: RulebookSourceId[];
  onSaveOverride?: (sources: RulebookSourceId[]) => void;
  children: React.ReactNode;
}

export const RulebookProvider: React.FC<RulebookProviderProps> = ({
  pc,
  allowedSourcesOverride,
  onSaveOverride,
  children,
}) => {
  const needsSelection = useMemo(() => {
    if (allowedSourcesOverride) return false;
    if (!pc) return false;
    return !hasConfiguredAllowedSources(pc);
  }, [pc, allowedSourcesOverride]);

  const allowedSources = useMemo(() => {
    if (allowedSourcesOverride) {
      return ensureValidAllowedSources(allowedSourcesOverride);
    }
    return resolveAllowedSources(pc);
  }, [pc, allowedSourcesOverride]);

  const isSourceAllowed = useCallback(
    (rawSource?: string | null) => checkSourceAllowed(rawSource, allowedSources),
    [allowedSources]
  );

  const saveAllowedSources = useCallback(
    (nextSources: RulebookSourceId[]) => {
      const normalized = ensureValidAllowedSources(nextSources);
      if (onSaveOverride) {
        onSaveOverride(normalized);
        return;
      }
      CombatState.updatePCBatch((activePC: Combatant) => {
        activePC.settings = {
          ...(activePC.settings || {}),
          allowedSources: normalized,
        };
      });
    },
    [onSaveOverride]
  );

  const value = useMemo<RulebookContextValue>(
    () => ({
      allowedSources,
      needsSelection,
      isSourceAllowed,
      saveAllowedSources,
    }),
    [allowedSources, needsSelection, isSourceAllowed, saveAllowedSources]
  );

  return (
    <RulebookContext.Provider value={value}>
      {children}
    </RulebookContext.Provider>
  );
};

export function useRulebooks(): RulebookContextValue {
  return useContext(RulebookContext);
}
