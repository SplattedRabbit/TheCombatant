/**
 * @module    core-state.d.ts
 * @summary   Ambient TypeScript module declarations for State & Network (@core/state*, @core/network/*, *js/state*, *js/network/*).
 * @exports   Ambient module declarations for CombatState, StateEvents, PCManager, StorageManager, EncounterManager, SyncProtocol
 * @notHere   Rules, Models, Data registries, or UI dialog declarations (see core-rules.d.ts, core-models.d.ts, core-data.d.ts, core-ui.d.ts)
 */

declare module '@core/state.js' {
  export const CombatState: any;
  export const StateEvents: any;
  export const CombatEngine: any;
  export const PCClasses: any;
  export const PCManager: any;
  export const DMState: any;
  export const SyncProtocol: any;
  export const StorageService: any;
  export const getState: () => any;
  export const getActivePC: () => any;
  export const isHostSession: (state?: any) => boolean;
  export const setLocalPCId: (id: any) => void;
  export const applyLoadedState: (loadedState: any, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: (rawState: any) => any;
  export const saveToStorage: () => void;
  export const onStateSave: (listener: (state: any) => void) => () => void;
  export const migrateLoadedState: (rawState: any) => any;
  export const hydrateMissingCantrips: (targetState?: any) => boolean;
  export const upsertPCCustomItemSet: (setDef: any) => void;
}

declare module '*js/state.js' {
  export const CombatState: any;
  export const StateEvents: any;
  export const CombatEngine: any;
  export const PCClasses: any;
  export const PCManager: any;
  export const DMState: any;
  export const SyncProtocol: any;
  export const StorageService: any;
  export const getState: () => any;
  export const getActivePC: () => any;
  export const isHostSession: (state?: any) => boolean;
  export const setLocalPCId: (id: any) => void;
  export const applyLoadedState: (loadedState: any, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: (rawState: any) => any;
  export const saveToStorage: () => void;
  export const onStateSave: (listener: (state: any) => void) => () => void;
  export const migrateLoadedState: (rawState: any) => any;
  export const hydrateMissingCantrips: (targetState?: any) => boolean;
  export const upsertPCCustomItemSet: (setDef: any) => void;
}

declare module '@core/state/state-core.js' {
  export const StateEvents: {
    listeners?: Record<string, any[]>;
    on: (event: string, cb: (...args: any[]) => void) => void;
    off: (event: string, cb: (...args: any[]) => void) => void;
    emit: (event: string, data?: any) => void;
    [key: string]: any;
  };
  export const CombatState: any;
  export const getState: () => any;
  export const getActivePC: () => any;
  export const isHostSession: (state?: any) => boolean;
  export const setLocalPCId: (id: any) => void;
  export const applyLoadedState: (loadedState: any, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: (rawState: any) => any;
  export const saveToStorage: () => void;
  export const onStateSave: (listener: (state: any) => void) => () => void;
  export const migrateLoadedState: (rawState: any) => any;
  export const hydrateMissingCantrips: (targetState?: any) => boolean;
  export const upsertPCCustomItemSet: (setDef: any) => void;
}

declare module '*js/state/state-core.js' {
  export const getState: () => any;
  export const getActivePC: () => any;
  export const isHostSession: (state?: any) => boolean;
  export const setLocalPCId: (id: string | null | any) => void;
  export const applyLoadedState: (loadedState: any, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: (rawState: any) => any;
  export const saveToStorage: () => void;
  export const onStateSave: (listener: (state: any) => void) => () => void;
  export const migrateLoadedState: (rawState: any) => any;
  export const hydrateMissingCantrips: (targetState?: any) => boolean;
  export const updateSession: (active: boolean, role: string, roomCode?: string) => void;
  export const StateEvents: any;
  export const CombatState: any;
}

declare module '@core/state/StorageManager.js' {
  export const StorageManager: any;
  export const applyLoadedState: (loadedState: any, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: (rawState: any) => any;
  export const hydrateMissingCantrips: (targetState?: any) => boolean;
  export const saveToStorage: (...args: any[]) => any;
  export const loadFromStorage: (customState?: any) => boolean | Promise<boolean>;
  export const clearState: () => void;
  export const onStateSave: (cb: () => void) => void;
}

declare module '*js/state/StorageManager.js' {
  export const StorageManager: any;
  export const applyLoadedState: (...args: any[]) => any;
  export const migrateLoadedState: (rawState: any) => any;
  export const onStateSave: (cb: () => void) => void;
  export const saveToStorage: (...args: any[]) => any;
  export const getStorageAdapter: () => any;
  export const setStorageAdapter: (adapter: any) => void;
}

declare module '@core/state/pc/PCClasses.js' {
  export const PCClasses: any;
}

declare module '@core/state/PCManager.js' {
  export const PCManager: any;
}

declare module '@core/state/EncounterManager.js' {
  export const EncounterManager: any;
  export const setEncounterField: (...args: any[]) => any;
  export const mergeIncomingPC: (...args: any[]) => any;
}

declare module '*js/state/EncounterManager.js' {
  export const EncounterManager: any;
  export const mergeIncomingPC: (...args: any[]) => any;
  export const setEncounterField: (...args: any[]) => any;
}

declare module '@core/network/SyncProtocol.js' {
  export const SyncProtocol: any;
  export const MESSAGE_TYPES: Record<string, string>;
  export const applyIncomingDelta: (...args: any[]) => any;
  export const getEncounterStateDiff: (...args: any[]) => any;
  export const getPCStateDiff: (...args: any[]) => any;
  export let isProcessingNetworkIncoming: boolean;
}

declare module '*js/network/SyncProtocol.js' {
  export const SyncProtocol: any;
  export const MESSAGE_TYPES: Record<string, string>;
  export const applyIncomingDelta: (...args: any[]) => any;
  export const getEncounterStateDiff: (...args: any[]) => any;
  export const getPCStateDiff: (...args: any[]) => any;
  export const clearCachedEncounterState: () => void;
  export const clearCachedPCState: () => void;
  export const isAuthorizedPCSender: (pcId: any, senderId: any) => boolean;
  export let isProcessingNetworkIncoming: boolean;
}
