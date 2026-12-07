/**
 * @module    useCombatState
 * @summary   State-Bridge zwischen der bestehenden Vanilla-Engine (über CombatEngineContext) und React.
 *            Abonniert state_changed / pc_changed Events und spiegelt sie als unveränderliche
 *            Snapshots in React-State. Jedes Event triggert ein Re-Render.
 *            Nutzt schlanke DTO-Hydration ohne V8-Prototyp-Mutationen (Object.setPrototypeOf Deopt Fix).
 * @exports   useCombatState
 * @reads     CombatEngineContext, StateEvents (state_changed, pc_changed), getState(), getActivePC()
 * @stateOps  keine — dieser Hook ist read-only. Mutationen über js/state.js-Funktionen.
 * @depends   src/context/CombatEngineContext
 * @notHere   Mutations-Logik → js/state/ | Typen → src/types/combat.ts
 */

import { useContext, useSyncExternalStore, useCallback } from 'react';
import { CombatEngineContext } from '../context/CombatEngineContext';
import type { CombatStateSnapshot, Combatant, UseCombatStateReturn } from '../types/combat';
import { Stat, Weapon, Armor, Item, Combatant as CombatantClass } from '@core/models/model-core.js';

// ---------------------------------------------------------------------------
// Schlanke Snapshot-Factory ohne V8-Deoptimierungen
// Erstellt saubere DTO-Objekte mit Prototyp-Methoden zur Allokationszeit (Object.create)
// ---------------------------------------------------------------------------

const STAT_FIELDS = [
  'ac', 'acTouch', 'acFlat',
  'str', 'dex', 'con', 'int', 'wis', 'cha',
  'bab', 'za', 'ref', 'wil',
  'baseZa', 'baseRef', 'baseWil',
  'baseFort', 'baseWill', 'fort', 'will'
] as const;

function hydrateStat(rawStat: any): any {
  if (rawStat === null || rawStat === undefined) return rawStat;
  if (typeof rawStat === 'number') return rawStat;
  const s = Object.create(Stat.prototype);
  return Object.assign(s, rawStat);
}

function hydrateCombatant(raw: any): Combatant {
  if (!raw) return raw;

  const maxHpVal = raw.maxHP !== undefined ? raw.maxHP : raw.maxHp;
  const c: any = Object.create(CombatantClass.prototype);
  Object.assign(c, raw, {
    maxHp: maxHpVal,
    maxHP: maxHpVal,
  });

  // Hydrate Stat objects with prototype methods at allocation time
  for (const field of STAT_FIELDS) {
    if (c[field]) {
      c[field] = hydrateStat(c[field]);
    }
  }

  // Hydrate nested arrays
  if (Array.isArray(c.weapons)) {
    c.weapons = c.weapons.map((w: any) => Object.assign(Object.create(Weapon.prototype), w));
  }
  if (Array.isArray(c.armors)) {
    c.armors = c.armors.map((a: any) => Object.assign(Object.create(Armor.prototype), a));
  }
  if (Array.isArray(c.items)) {
    c.items = c.items.map((i: any) => Object.assign(Object.create(Item.prototype), i));
  }
  if (Array.isArray(c.feats)) {
    c.feats = c.feats.map((f: any) => (typeof f === 'string' ? { id: f, option: '' } : { ...f }));
  }

  return c;
}

function normalizeRole(rawRole: string | undefined): 'host' | 'player' | 'choice' | 'wizard' {
  if (!rawRole || rawRole === 'choice') return 'choice';
  if (rawRole === 'host' || rawRole === 'dm') return 'host';
  if (rawRole === 'player' || rawRole === 'client') return 'player';
  if (rawRole === 'wizard') return 'wizard';
  return 'choice';
}

type RawState = {
  combatants?: any[];
  round?: number;
  turn?: number;
  meta?: any;
  session?: any;
  mode?: string;
  concentrations?: any[];
  combatLog?: any[];
};

function createSnapshot(raw: unknown): CombatStateSnapshot {
  const r = (raw as RawState) ?? {};

  const rawRole = (r.session?.role && r.session.role !== 'choice')
    ? r.session.role
    : (r.mode ?? 'choice');
  const role = normalizeRole(rawRole);

  const combatants = Array.isArray(r.combatants)
    ? r.combatants.map((c: any) => hydrateCombatant(c))
    : [];

  return {
    combatants,
    meta: {
      round: typeof r.round === 'number' ? r.round : 1,
      currentTurn: typeof r.turn === 'number' ? r.turn : 0,
      begegnung: r.meta?.begegnung ?? '',
      ort: r.meta?.ort ?? '',
      xpBudget: r.meta?.xpBudget ?? '',
      xpVerteilt: r.meta?.xpVerteilt ?? '',
      sitzung: r.meta?.sitzung ?? '',
      dmStash: {
        weapons: Array.isArray(r.meta?.dmStash?.weapons) ? [...r.meta.dmStash.weapons] : [],
        armors: Array.isArray(r.meta?.dmStash?.armors) ? [...r.meta.dmStash.armors] : [],
        items: Array.isArray(r.meta?.dmStash?.items) ? [...r.meta.dmStash.items] : [],
      },
    },
    session: {
      active: r.session?.active ?? false,
      role,
      roomCode: r.session?.roomCode ?? '',
    },
    mode: r.mode || (role === 'host' ? 'dm' : role),
    concentrations: Array.isArray(r.concentrations) ? [...r.concentrations] : [],
    combatLog: Array.isArray(r.combatLog) ? [...r.combatLog] : [],
  };
}

// ---------------------------------------------------------------------------
// Shared snapshot cache + useSyncExternalStore bridge
// Rehydrates at most once per state_changed / pc_changed emission across all subscribers
// ---------------------------------------------------------------------------

const EMPTY_SNAPSHOT: CombatStateSnapshot = {
  combatants: [],
  meta: {
    round: 1,
    currentTurn: 0,
    begegnung: '',
    ort: '',
    xpBudget: '',
    xpVerteilt: '',
    sitzung: '',
    dmStash: { weapons: [], armors: [], items: [] },
  },
  session: { active: false, role: 'choice', roomCode: '' },
  concentrations: [],
  combatLog: [],
};

interface CachedBridgeStore {
  version: number;
  lastStateRef: any;
  lastPCRef: any;
  snapshot: CombatStateSnapshot;
  activePC: Combatant | null;
}

const bridgeStore: CachedBridgeStore = {
  version: 0,
  lastStateRef: null,
  lastPCRef: null,
  snapshot: EMPTY_SNAPSHOT,
  activePC: null,
};

const subscribedBuses = new WeakSet<object>();

function ensureBusVersionTracking(StateEvents: any) {
  if (!StateEvents || subscribedBuses.has(StateEvents)) return;
  subscribedBuses.add(StateEvents);
  const bump = () => {
    bridgeStore.version += 1;
  };
  StateEvents.on('state_changed', bump);
  StateEvents.on('pc_changed', bump);
}

// ---------------------------------------------------------------------------
// useCombatState — Der State-Bridge Hook
// ---------------------------------------------------------------------------

export function useCombatState(): UseCombatStateReturn {
  const { isReady, getState, getActivePC, StateEvents } = useContext(CombatEngineContext);

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!StateEvents) return () => {};
      ensureBusVersionTracking(StateEvents);
      StateEvents.on('state_changed', onStoreChange);
      StateEvents.on('pc_changed', onStoreChange);
      return () => {
        StateEvents.off('state_changed', onStoreChange);
        StateEvents.off('pc_changed', onStoreChange);
      };
    },
    [StateEvents]
  );

  const getStoreVersion = useCallback(() => {
    if (!isReady || typeof getState !== 'function' || typeof getActivePC !== 'function') {
      return -1;
    }
    ensureBusVersionTracking(StateEvents);
    return bridgeStore.version;
  }, [isReady, getState, getActivePC, StateEvents]);

  const currentVersion = useSyncExternalStore(subscribe, getStoreVersion, getStoreVersion);

  if (currentVersion === -1 || typeof getState !== 'function' || typeof getActivePC !== 'function') {
    return {
      state: EMPTY_SNAPSHOT,
      activePC: null,
      isReady,
    };
  }

  // Rehydrate once per version across all hook consumers
  if (bridgeStore.lastStateRef !== currentVersion) {
    try {
      const rawState = getState();
      const rawPC = getActivePC();
      bridgeStore.snapshot = rawState ? createSnapshot(rawState) : EMPTY_SNAPSHOT;
      bridgeStore.activePC = rawPC ? hydrateCombatant(rawPC) : null;
      bridgeStore.lastStateRef = currentVersion;
    } catch {
      bridgeStore.snapshot = EMPTY_SNAPSHOT;
      bridgeStore.activePC = null;
    }
  }

  return {
    state: bridgeStore.snapshot,
    activePC: bridgeStore.activePC,
    isReady,
  };
}

export function useActivePC(): Combatant | null {
  return useCombatState().activePC;
}

export function useEncounterMeta() {
  return useCombatState().state.meta;
}
