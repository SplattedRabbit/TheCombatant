/**
 * @module    core-state.d.ts
 * @summary   Ambient TypeScript module declarations for State & Network (@core/state*, @core/network/*, *js/state*, *js/network/*).
 * @exports   Ambient module declarations for CombatState, StateEvents, PCManager, StorageManager, EncounterManager, SyncProtocol
 * @notHere   Rules, Models, Data registries, or UI dialog declarations (see core-rules.d.ts, core-models.d.ts, core-data.d.ts, core-ui.d.ts)
 */

declare module '@core/state.js' {
  type StateSnapshot = import('./combat').CombatStateSnapshot;
  type Combatant = import('./combat').Combatant;
  type ItemSetBonus = import('./combat').ItemSetBonus;

  export const CombatState: {
    updatePCBatch: <T = Combatant>(cb: (pc: T) => void) => void;
    getState: () => StateSnapshot;
    getActivePC: () => Combatant | null;
    usePCItemAction: (idx: number, val?: unknown) => { success?: boolean; message?: string };
    usePCItemCharge: (idx: number, amount?: number) => { success?: boolean; message?: string; healAmount?: number };
    addPCFeat: (featId: string, option?: string) => { success?: boolean; error?: string };
    addPCSkillTrick: (trickKey: string, isBonus?: boolean) => { success?: boolean; error?: string };
    parseInventoryPackage: (text: string) => { isValid: boolean; autoEquip?: boolean; packageName?: string; totalCount?: number; description?: string; weapons: import('./combat').Weapon[]; armors: import('./combat').Armor[]; items: import('./combat').Item[]; customSets?: unknown[]; error?: string; [key: string]: unknown };
    importStashPackage: (rawJson: string, mode: string) => { success?: boolean; error?: string; weaponsAdded?: number; armorsAdded?: number; itemsAdded?: number; [key: string]: unknown };
    importPCInventoryPackage: (rawJson: string, opts: { mode: string; autoEquip?: boolean }) => { success?: boolean; error?: string; weaponsAdded?: number; armorsAdded?: number; itemsAdded?: number; [key: string]: unknown };
    exportPCInventoryPackage: () => { weapons: unknown[]; armors: unknown[]; items: unknown[] };
    consumeSmiteEvilCharge: (smiteSource?: string) => { remaining: number };
    togglePCRage: () => { success?: boolean; message?: string };
    equipItem: (itemId: string) => { success?: boolean; message?: string };
    unequipItem: (itemId: string) => { success?: boolean; message?: string };
    getBeltItemUses: (itemId: string) => { remaining: number; max?: number };
    toggleRage: () => { success?: boolean; message?: string };
    useBeltItem: (itemId: string) => { success?: boolean; message?: string; healAmount?: number };
    loadFromStorage: (customState?: Partial<StateSnapshot> | Record<string, unknown> | null) => boolean | Promise<boolean>;
    saveToStorage: (options?: { localOnly?: boolean }) => void;
    applyLoadedState: (loadedState: Partial<StateSnapshot> | Record<string, unknown>, preserveRole?: boolean) => boolean;
    [key: string]: (...args: unknown[]) => unknown;
  };
  export const StateEvents: {
    on: (event: string, cb: (...args: unknown[]) => void) => void;
    off: (event: string, cb: (...args: unknown[]) => void) => void;
    emit: (event: string, data?: unknown) => void;
    [key: string]: unknown;
  };
  export const CombatEngine: Record<string, unknown>;
  export const PCClasses: Record<string, unknown>;
  export const PCManager: Record<string, unknown>;
  export const DMState: Record<string, unknown>;
  export const SyncProtocol: Record<string, unknown>;
  export const StorageService: Record<string, unknown>;
  export const getState: () => StateSnapshot;
  export const getActivePC: () => Combatant | null;
  export const isHostSession: (state?: { session?: { role?: string }; mode?: string } | null) => boolean;
  export const setLocalPCId: (id: string | null) => void;
  export const applyLoadedState: (loadedState: Partial<StateSnapshot> | Record<string, unknown>, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: <T = Record<string, unknown>>(rawState: T) => T;
  export const saveToStorage: () => void;
  export const onStateSave: (listener: (state: StateSnapshot) => void) => () => void;
  export const hydrateMissingCantrips: (targetState?: Partial<StateSnapshot>) => boolean;
  export const upsertPCCustomItemSet: (setDef: { id?: string; name: string; bonuses: ItemSetBonus[] }) => void;
}

declare module '*js/state.js' {
  type StateSnapshot = import('./combat').CombatStateSnapshot;
  type Combatant = import('./combat').Combatant;
  type ItemSetBonus = import('./combat').ItemSetBonus;

  export const CombatState: {
    updatePCBatch: <T = Combatant>(cb: (pc: T) => void) => void;
    getState: () => StateSnapshot;
    getActivePC: () => Combatant | null;
    usePCItemAction: (idx: number, val?: unknown) => { success?: boolean; message?: string };
    usePCItemCharge: (idx: number, amount?: number) => { success?: boolean; message?: string; healAmount?: number };
    addPCFeat: (featId: string, option?: string) => { success?: boolean; error?: string };
    addPCSkillTrick: (trickKey: string, isBonus?: boolean) => { success?: boolean; error?: string };
    parseInventoryPackage: (text: string) => { isValid: boolean; autoEquip?: boolean; packageName?: string; totalCount?: number; description?: string; weapons: import('./combat').Weapon[]; armors: import('./combat').Armor[]; items: import('./combat').Item[]; customSets?: unknown[]; error?: string; [key: string]: unknown };
    importStashPackage: (rawJson: string, mode: string) => { success?: boolean; error?: string; weaponsAdded?: number; armorsAdded?: number; itemsAdded?: number; [key: string]: unknown };
    importPCInventoryPackage: (rawJson: string, opts: { mode: string; autoEquip?: boolean }) => { success?: boolean; error?: string; weaponsAdded?: number; armorsAdded?: number; itemsAdded?: number; [key: string]: unknown };
    exportPCInventoryPackage: () => { weapons: unknown[]; armors: unknown[]; items: unknown[] };
    consumeSmiteEvilCharge: (smiteSource?: string) => { remaining: number };
    togglePCRage: () => { success?: boolean; message?: string };
    equipItem: (itemId: string) => { success?: boolean; message?: string };
    unequipItem: (itemId: string) => { success?: boolean; message?: string };
    getBeltItemUses: (itemId: string) => { remaining: number; max?: number };
    toggleRage: () => { success?: boolean; message?: string };
    useBeltItem: (itemId: string) => { success?: boolean; message?: string; healAmount?: number };
    loadFromStorage: (customState?: Partial<StateSnapshot> | Record<string, unknown> | null) => boolean | Promise<boolean>;
    saveToStorage: (options?: { localOnly?: boolean }) => void;
    applyLoadedState: (loadedState: Partial<StateSnapshot> | Record<string, unknown>, preserveRole?: boolean) => boolean;
    [key: string]: (...args: unknown[]) => unknown;
  };
  export const StateEvents: {
    on: (event: string, cb: (...args: unknown[]) => void) => void;
    off: (event: string, cb: (...args: unknown[]) => void) => void;
    emit: (event: string, data?: unknown) => void;
    [key: string]: unknown;
  };
  export const CombatEngine: Record<string, unknown>;
  export const PCClasses: Record<string, unknown>;
  export const PCManager: Record<string, unknown>;
  export const DMState: Record<string, unknown>;
  export const SyncProtocol: Record<string, unknown>;
  export const StorageService: Record<string, unknown>;
  export const getState: () => StateSnapshot;
  export const getActivePC: () => Combatant | null;
  export const isHostSession: (state?: { session?: { role?: string }; mode?: string } | null) => boolean;
  export const setLocalPCId: (id: string | null) => void;
  export const applyLoadedState: (loadedState: Partial<StateSnapshot> | Record<string, unknown>, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: <T = Record<string, unknown>>(rawState: T) => T;
  export const saveToStorage: () => void;
  export const onStateSave: (listener: (state: StateSnapshot) => void) => () => void;
  export const hydrateMissingCantrips: (targetState?: Partial<StateSnapshot>) => boolean;
  export const upsertPCCustomItemSet: (setDef: { id?: string; name: string; bonuses: ItemSetBonus[] }) => void;
}

declare module '@core/state/state-core.js' {
  type StateSnapshot = import('./combat').CombatStateSnapshot;
  type Combatant = import('./combat').Combatant;
  type ItemSetBonus = import('./combat').ItemSetBonus;

  export const StateEvents: {
    listeners?: Record<string, Array<(...args: unknown[]) => void>>;
    on: (event: string, cb: (...args: unknown[]) => void) => void;
    off: (event: string, cb: (...args: unknown[]) => void) => void;
    emit: (event: string, data?: unknown) => void;
    [key: string]: unknown;
  };
  export const CombatState: {
    updatePCBatch: <T = Combatant>(cb: (pc: T) => void) => void;
    getState: () => StateSnapshot;
    getActivePC: () => Combatant | null;
    usePCItemAction: (idx: number, val?: unknown) => { success?: boolean; message?: string };
    usePCItemCharge: (idx: number, amount?: number) => { success?: boolean; message?: string; healAmount?: number };
    addPCFeat: (featId: string, option?: string) => { success?: boolean; error?: string };
    addPCSkillTrick: (trickKey: string, isBonus?: boolean) => { success?: boolean; error?: string };
    parseInventoryPackage: (text: string) => { isValid: boolean; autoEquip?: boolean; packageName?: string; totalCount?: number; description?: string; weapons: import('./combat').Weapon[]; armors: import('./combat').Armor[]; items: import('./combat').Item[]; customSets?: unknown[]; error?: string; [key: string]: unknown };
    importStashPackage: (rawJson: string, mode: string) => { success?: boolean; error?: string; weaponsAdded?: number; armorsAdded?: number; itemsAdded?: number; [key: string]: unknown };
    importPCInventoryPackage: (rawJson: string, opts: { mode: string; autoEquip?: boolean }) => { success?: boolean; error?: string; weaponsAdded?: number; armorsAdded?: number; itemsAdded?: number; [key: string]: unknown };
    exportPCInventoryPackage: () => { weapons: unknown[]; armors: unknown[]; items: unknown[] };
    consumeSmiteEvilCharge: (smiteSource?: string) => { remaining: number };
    togglePCRage: () => { success?: boolean; message?: string };
    equipItem: (itemId: string) => { success?: boolean; message?: string };
    unequipItem: (itemId: string) => { success?: boolean; message?: string };
    getBeltItemUses: (itemId: string) => { remaining: number; max?: number };
    toggleRage: () => { success?: boolean; message?: string };
    useBeltItem: (itemId: string) => { success?: boolean; message?: string; healAmount?: number };
    loadFromStorage: (customState?: Partial<StateSnapshot> | Record<string, unknown> | null) => boolean | Promise<boolean>;
    saveToStorage: (options?: { localOnly?: boolean }) => void;
    applyLoadedState: (loadedState: Partial<StateSnapshot> | Record<string, unknown>, preserveRole?: boolean) => boolean;
    [key: string]: (...args: unknown[]) => unknown;
  };
  export const getState: () => StateSnapshot;
  export const getActivePC: () => Combatant | null;
  export const isHostSession: (state?: { session?: { role?: string }; mode?: string } | null) => boolean;
  export const setLocalPCId: (id: string | null) => void;
  export const applyLoadedState: (loadedState: Partial<StateSnapshot> | Record<string, unknown>, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: <T = Record<string, unknown>>(rawState: T) => T;
  export const saveToStorage: () => void;
  export const onStateSave: (listener: (state: StateSnapshot) => void) => () => void;
  export const hydrateMissingCantrips: (targetState?: Partial<StateSnapshot>) => boolean;
  export const upsertPCCustomItemSet: (setDef: { id?: string; name: string; bonuses: ItemSetBonus[] }) => void;
}

declare module '*js/state/state-core.js' {
  type StateSnapshot = import('./combat').CombatStateSnapshot;
  type Combatant = import('./combat').Combatant;

  export const getState: () => StateSnapshot;
  export const getActivePC: () => Combatant | null;
  export const isHostSession: (state?: { session?: { role?: string }; mode?: string } | null) => boolean;
  export const setLocalPCId: (id: string | null) => void;
  export const applyLoadedState: (loadedState: Partial<StateSnapshot> | Record<string, unknown>, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: <T = Record<string, unknown>>(rawState: T) => T;
  export const saveToStorage: () => void;
  export const onStateSave: (listener: (state: StateSnapshot) => void) => () => void;
  export const hydrateMissingCantrips: (targetState?: Partial<StateSnapshot>) => boolean;
  export const updateSession: (active: boolean, role: string, roomCode?: string) => void;
  export const StateEvents: {
    on: (event: string, cb: (...args: unknown[]) => void) => void;
    off: (event: string, cb: (...args: unknown[]) => void) => void;
    emit: (event: string, data?: unknown) => void;
    [key: string]: unknown;
  };
  export const CombatState: {
    updatePCBatch: <T = Combatant>(cb: (pc: T) => void) => void;
    getState: () => StateSnapshot;
    getActivePC: () => Combatant | null;
    usePCItemAction: (idx: number, val?: unknown) => { success?: boolean; message?: string };
    usePCItemCharge: (idx: number, amount?: number) => { success?: boolean; message?: string; healAmount?: number };
    addPCFeat: (featId: string, option?: string) => { success?: boolean; error?: string };
    addPCSkillTrick: (trickKey: string, isBonus?: boolean) => { success?: boolean; error?: string };
    parseInventoryPackage: (text: string) => { isValid: boolean; autoEquip?: boolean; packageName?: string; totalCount?: number; description?: string; weapons: import('./combat').Weapon[]; armors: import('./combat').Armor[]; items: import('./combat').Item[]; customSets?: unknown[]; error?: string; [key: string]: unknown };
    importStashPackage: (rawJson: string, mode: string) => { success?: boolean; error?: string; weaponsAdded?: number; armorsAdded?: number; itemsAdded?: number; [key: string]: unknown };
    importPCInventoryPackage: (rawJson: string, opts: { mode: string; autoEquip?: boolean }) => { success?: boolean; error?: string; weaponsAdded?: number; armorsAdded?: number; itemsAdded?: number; [key: string]: unknown };
    exportPCInventoryPackage: () => { weapons: unknown[]; armors: unknown[]; items: unknown[] };
    consumeSmiteEvilCharge: (smiteSource?: string) => { remaining: number };
    togglePCRage: () => { success?: boolean; message?: string };
    equipItem: (itemId: string) => { success?: boolean; message?: string };
    unequipItem: (itemId: string) => { success?: boolean; message?: string };
    getBeltItemUses: (itemId: string) => { remaining: number; max?: number };
    toggleRage: () => { success?: boolean; message?: string };
    useBeltItem: (itemId: string) => { success?: boolean; message?: string; healAmount?: number };
    loadFromStorage: (customState?: Partial<StateSnapshot> | Record<string, unknown> | null) => boolean | Promise<boolean>;
    saveToStorage: (options?: { localOnly?: boolean }) => void;
    applyLoadedState: (loadedState: Partial<StateSnapshot> | Record<string, unknown>, preserveRole?: boolean) => boolean;
    [key: string]: (...args: unknown[]) => unknown;
  };
}

declare module '@core/state/StorageManager.js' {
  type StateSnapshot = import('./combat').CombatStateSnapshot;
  export const StorageManager: Record<string, unknown>;
  export const applyLoadedState: (loadedState: Partial<StateSnapshot> | Record<string, unknown>, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: <T = Record<string, unknown>>(rawState: T) => T;
  export const hydrateMissingCantrips: (targetState?: Partial<StateSnapshot>) => boolean;
  export const saveToStorage: (options?: { localOnly?: boolean }) => void;
  export const loadFromStorage: (customState?: Partial<StateSnapshot> | Record<string, unknown> | null) => boolean | Promise<boolean>;
  export const clearState: () => void;
  export const onStateSave: (cb: (state: StateSnapshot) => void) => () => void;
}

declare module '*js/state/StorageManager.js' {
  type StateSnapshot = import('./combat').CombatStateSnapshot;
  export const StorageManager: Record<string, unknown>;
  export const applyLoadedState: (loadedState: Partial<StateSnapshot> | Record<string, unknown>, preserveRole?: boolean) => boolean;
  export const migrateLoadedState: <T = Record<string, unknown>>(rawState: T) => T;
  export const onStateSave: (cb: (state: StateSnapshot) => void) => () => void;
  export const saveToStorage: (options?: { localOnly?: boolean }) => void;
  export const getStorageAdapter: () => Record<string, unknown> | null;
  export const setStorageAdapter: (adapter: Record<string, unknown>) => void;
}

declare module '@core/state/pc/PCClasses.js' {
  export const PCClasses: Record<string, unknown>;
}

declare module '@core/state/PCManager.js' {
  export const PCManager: Record<string, unknown>;
}

declare module '@core/state/EncounterManager.js' {
  type Combatant = import('./combat').Combatant;
  export const EncounterManager: Record<string, unknown>;
  export const setEncounterField: (field: string, val: unknown) => void;
  export const mergeIncomingPC: (pcData: Partial<Combatant>) => void;
}

declare module '*js/state/EncounterManager.js' {
  type Combatant = import('./combat').Combatant;
  export const EncounterManager: Record<string, unknown>;
  export const mergeIncomingPC: (pcData: Partial<Combatant>) => void;
  export const setEncounterField: (field: string, val: unknown) => void;
}

declare module '@core/network/SyncProtocol.js' {
  export const SyncProtocol: Record<string, unknown>;
  export const MESSAGE_TYPES: Record<string, string>;
  export const applyIncomingDelta: (packet: Record<string, unknown>, role: string, senderMeta?: Record<string, unknown> | null) => boolean;
  export const getEncounterStateDiff: () => Record<string, unknown> | null;
  export const getPCStateDiff: () => Record<string, unknown> | null;
  export let isProcessingNetworkIncoming: boolean;
}

declare module '*js/network/SyncProtocol.js' {
  export const SyncProtocol: Record<string, unknown>;
  export const MESSAGE_TYPES: Record<string, string>;
  export const applyIncomingDelta: (packet: Record<string, unknown>, role: string, senderMeta?: Record<string, unknown> | null) => boolean;
  export const getEncounterStateDiff: () => Record<string, unknown> | null;
  export const getPCStateDiff: () => Record<string, unknown> | null;
  export const clearCachedEncounterState: () => void;
  export const clearCachedPCState: () => void;
  export const isAuthorizedPCSender: (pcId: string | null | undefined, senderId: string | null | undefined) => boolean;
  export let isProcessingNetworkIncoming: boolean;
}
