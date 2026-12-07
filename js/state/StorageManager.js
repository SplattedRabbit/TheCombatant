import { getState, StateEvents, getActivePC } from './state-core.js';
import { createInitialState, createCombatant, createConcentration, CURRENT_SCHEMA_VERSION } from '../models/model-core.js';
import { recalculatePCStats } from './pc/PCGeneral.js';
import { CombatSpells, getSchoolCodeFromInput, getSpellSchoolCode } from '../spells.js';

const STORAGE_KEY = 'dd_combatsheet_state';

// Fallback synchronous local adapter for headless tests and pre-init
const defaultFallbackAdapter = {
  name: 'default-local',
  saveState(state) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } else if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch (e) {
      console.error('Failed to save combat state to localStorage:', e);
    }
  },
  loadState() {
    try {
      let rawData = null;
      if (typeof window !== 'undefined' && window.localStorage) {
        rawData = window.localStorage.getItem(STORAGE_KEY);
      } else if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        rawData = globalThis.localStorage.getItem(STORAGE_KEY);
      }
      if (!rawData) return null;
      return JSON.parse(rawData);
    } catch (e) {
      console.error('Failed to parse combat state from localStorage:', e);
      return null;
    }
  },
  clearState() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        globalThis.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.error('Failed to clear state in storage:', e);
    }
  }
};

let activeAdapter = defaultFallbackAdapter;
const stateSaveListeners = new Set();

/**
 * Registers a callback invoked whenever saveToStorage is called.
 * @param {Function} listener
 * @returns {Function} unsubscribe
 */
export function onStateSave(listener) {
  if (typeof listener === 'function') {
    stateSaveListeners.add(listener);
    return () => stateSaveListeners.delete(listener);
  }
  return () => {};
}

/**
 * Registers an active storage adapter (e.g. LocalStorageAdapter, SupabaseStorageAdapter, or StorageService).
 * @param {object} adapter
 */
export function setStorageAdapter(adapter) {
  if (adapter && typeof adapter.saveState === 'function') {
    activeAdapter = adapter;
  }
}

/**
 * Returns the currently active storage adapter.
 * @returns {object}
 */
export function getStorageAdapter() {
  return activeAdapter;
}

const PRESTIGE_CASTER_LINKS = ['spellwarp_sniper', 'mystic_theurge', 'arcane_trickster'];
const BASE_CASTERS = ['wizard', 'sorcerer', 'cleric', 'druid', 'bard'];
const CANTRIP_CLASSES = ['wizard', 'cleric', 'druid'];

/**
 * Populates missing Level-0 cantrips on PCs once CombatSpells.REGISTRY is loaded.
 * Returns true if any PC was updated.
 */
export function hydrateMissingCantrips(targetState = null) {
  const s = targetState || getState();
  if (!s || !Array.isArray(s.combatants)) return false;

  const registryEntries = Object.entries(CombatSpells?.REGISTRY || {});
  if (registryEntries.length === 0) return false;

  let anyUpdated = false;
  for (const pc of s.combatants) {
    if (!pc || pc.type !== 'p' || !Array.isArray(pc.classes)) continue;
    const classTypes = pc.classes.map(c => c.classType);
    const activeCantripClasses = CANTRIP_CLASSES.filter(cls => classTypes.includes(cls));
    if (activeCantripClasses.length === 0) continue;

    const learned = Array.isArray(pc.learnedSpells) ? pc.learnedSpells : [];
    const learnedSet = new Set(learned);
    const prob1 = getSchoolCodeFromInput(pc.wizardProhibited1);
    const prob2 = getSchoolCodeFromInput(pc.wizardProhibited2);
    let pcUpdated = false;

    for (const [spellId, sp] of registryEntries) {
      if (!sp || learnedSet.has(spellId)) continue;
      const matchesClass = activeCantripClasses.some(cls =>
        Array.isArray(sp.classLevels)
          ? sp.classLevels.some(cl => cl.class === cls && cl.level === 0)
          : (sp.level === 0 && Array.isArray(sp.classes) && sp.classes.includes(cls))
      );
      if (!matchesClass) continue;

      // Respect Wizard prohibited schools if Wizard is the only matching cantrip class
      const matchesWiz = activeCantripClasses.includes('wizard') && (Array.isArray(sp.classLevels)
        ? sp.classLevels.some(cl => cl.class === 'wizard' && cl.level === 0)
        : (sp.level === 0 && Array.isArray(sp.classes) && sp.classes.includes('wizard')));
      const matchesOther = activeCantripClasses.some(cls => cls !== 'wizard' && (Array.isArray(sp.classLevels)
        ? sp.classLevels.some(cl => cl.class === cls && cl.level === 0)
        : (sp.level === 0 && Array.isArray(sp.classes) && sp.classes.includes(cls))));

      if (matchesWiz && !matchesOther) {
        const schoolCode = getSpellSchoolCode(sp.school, spellId, sp.name);
        if (schoolCode && schoolCode !== 'univ' && (schoolCode === prob1 || schoolCode === prob2)) {
          continue;
        }
      }

      learnedSet.add(spellId);
      pcUpdated = true;
    }

    if (pcUpdated) {
      pc.learnedSpells = Array.from(learnedSet);
      anyUpdated = true;
    }
  }

  return anyUpdated;
}

const LEGACY_ABILITY_NAME_MAP = {
  'Böses niederstrecken': 'Smite Evil',
  'Hände auflegen': 'Lay on Hands',
  'Unbefleckter Körper (Empty Body)': 'Empty Body',
  'Unbefleckter Körper': 'Empty Body',
  'Manuelle Reparatur': 'Manual Repair',
};

function normalizeLegacyNamedEntity(entity) {
  if (!entity || typeof entity !== 'object') return;
  if (!entity.name && (entity.nameEn || entity.nameDe)) {
    entity.name = entity.nameEn || entity.nameDe;
  }
  if (!entity.benefit && (entity.benefitRaw || entity.benefitDe)) {
    entity.benefit = entity.benefitRaw || entity.benefitDe;
  }
  if (!entity.description && (entity.descriptionDe || entity.descDe)) {
    entity.description = entity.descriptionDe || entity.descDe;
  }
  if ('nameDe' in entity) delete entity.nameDe;
  if ('nameEn' in entity) delete entity.nameEn;
  if ('benefitDe' in entity) delete entity.benefitDe;
  if ('benefitRaw' in entity) delete entity.benefitRaw;
  if ('descDe' in entity) delete entity.descDe;
  if ('descriptionDe' in entity) delete entity.descriptionDe;
}

function normalizeLegacyPCCollections(pc) {
  const namedArrays = ['customSpells', 'items', 'weapons', 'armors', 'armor', 'activeBuffs', 'feats', 'skillTricks'];
  for (const key of namedArrays) {
    if (Array.isArray(pc[key])) {
      for (const entry of pc[key]) {
        normalizeLegacyNamedEntity(entry);
      }
    }
  }
  if (Array.isArray(pc.dailyAbilities)) {
    for (const ab of pc.dailyAbilities) {
      if (!ab || typeof ab !== 'object') continue;
      normalizeLegacyNamedEntity(ab);
      if (ab.name && LEGACY_ABILITY_NAME_MAP[ab.name]) {
        ab.name = LEGACY_ABILITY_NAME_MAP[ab.name];
      }
    }
  }
}

/**
 * Central state migration pipeline for backward-compatible loading of older saves.
 * @param {object} rawState
 * @returns {object}
 */
export function migrateLoadedState(rawState) {
  if (!rawState || typeof rawState !== 'object') return rawState;

  if (rawState.meta && rawState.meta.dmStash) {
    for (const bucket of ['weapons', 'armors', 'items']) {
      if (Array.isArray(rawState.meta.dmStash[bucket])) {
        for (const entry of rawState.meta.dmStash[bucket]) {
          normalizeLegacyNamedEntity(entry);
        }
      }
    }
  }

  if (Array.isArray(rawState.combatants)) {
    for (const pc of rawState.combatants) {
      if (!pc || pc.type !== 'p') continue;

      // Normalize legacy German stat & lore keys to canonical English
      if (pc.baseFort === undefined && pc.baseZa !== undefined) pc.baseFort = pc.baseZa;
      if (pc.baseWill === undefined && pc.baseWil !== undefined) pc.baseWill = pc.baseWil;
      if (pc.baseSpeed === undefined && pc.baseBw !== undefined) pc.baseSpeed = pc.baseBw;
      if (pc.speed === undefined && pc.bw !== undefined) pc.speed = pc.bw;
      if (pc.fortMisc === undefined && pc.zaMisc !== undefined) pc.fortMisc = pc.zaMisc;
      if (pc.willMisc === undefined && pc.wilMisc !== undefined) pc.willMisc = pc.wilMisc;
      if (pc.initMisc === undefined && pc.iniMisc !== undefined) pc.initMisc = pc.iniMisc;
      if (!pc.gender && pc.geschlecht) pc.gender = pc.geschlecht;
      if (!pc.age && pc.alter) pc.age = pc.alter;
      if (!pc.height && pc.groesse) pc.height = pc.groesse;
      if (!pc.weight && pc.gewicht) pc.weight = pc.gewicht;
      if (!pc.eyes && pc.augen) pc.eyes = pc.augen;
      if (!pc.hair && pc.haare) pc.hair = pc.haare;
      if (!pc.deity && pc.gottheit) pc.deity = pc.gottheit;

      normalizeLegacyPCCollections(pc);

      if (!Array.isArray(pc.classes)) continue;
      const casters = pc.classes.filter(cls => BASE_CASTERS.includes(cls.classType));
      if (casters.length > 0) {
        for (const c of pc.classes) {
          if (PRESTIGE_CASTER_LINKS.includes(c.classType)) {
            if (!pc.prestigeSpellLinks || typeof pc.prestigeSpellLinks !== 'object') {
              pc.prestigeSpellLinks = {};
            }
            if (!pc.prestigeSpellLinks[c.classType]) {
              pc.prestigeSpellLinks[c.classType] = casters[0].classType;
            }
          }
        }
      }
    }
    hydrateMissingCantrips(rawState);
  }

  rawState.schemaVersion = CURRENT_SCHEMA_VERSION;
  return rawState;
}

/**
 * Hydrates the central in-memory state from a raw parsed state object.
 * Reconstructs combatants, concentrations, and session metadata.
 * @param {object} loadedState
 * @returns {boolean} true if hydration succeeded, false otherwise
 */
export function applyLoadedState(loadedState, preserveRole = true) {
  if (!loadedState || !Array.isArray(loadedState.combatants)) return false;

  try {
    migrateLoadedState(loadedState);
    const s = getState();
    const currentMode = s.mode;
    const currentRole = s.session?.role;

    s.schemaVersion = CURRENT_SCHEMA_VERSION;

    s.meta = { ...s.meta, ...(loadedState.meta || {}) };
    if (!s.meta.dmStash) {
      s.meta.dmStash = { weapons: [], armors: [], items: [] };
    }
    s.combatants = (loadedState.combatants || []).map(c => {
      const comb = createCombatant(c);
      if (comb.type === 'p') {
        recalculatePCStats(comb);
      }
      return comb;
    });
    s.turn = typeof loadedState.turn === 'number' ? loadedState.turn : 0;
    s.round = typeof loadedState.round === 'number' ? loadedState.round : 1;
    s.concentrations = (loadedState.concentrations || []).map(c => createConcentration(c));

    // session persistence loading
    if (loadedState.session) {
      if (!s.session) s.session = {};
      s.session.active = !!loadedState.session.active;
      if (loadedState.session.role) {
        s.session.role = loadedState.session.role;
      }
      s.session.roomCode = loadedState.session.roomCode || '';
    }

    if (preserveRole && currentMode && currentMode !== 'choice') {
      s.mode = currentMode;
      if (!s.session) s.session = {};
      s.session.role = currentRole || (currentMode === 'dm' ? 'host' : currentMode);
    } else if (!preserveRole) {
      s.mode = 'choice';
      if (!s.session) s.session = {};
      s.session.role = 'choice';
    } else if (s.session?.role === 'host' || s.session?.role === 'dm') {
      s.mode = 'dm';
    } else if (s.session?.role === 'player' || s.session?.role === 'client') {
      s.mode = 'player';
    }

    const activePC = getActivePC();
    if (activePC) {
      StateEvents.emit('pc_changed', activePC);
    }
    StateEvents.emit('state_changed', s);
    return true;
  } catch (e) {
    console.error('Failed to apply loaded state:', e);
    return false;
  }
}

/**
 * Saves current application state using the active storage adapter.
 * @param {{ localOnly?: boolean }} [options]
 */
export function saveToStorage(options = {}) {
  try {
    const state = getState();
    activeAdapter.saveState(state, options);
    for (const listener of stateSaveListeners) {
      try {
        listener(state);
      } catch (err) {
        console.error('Error in stateSaveListener:', err);
      }
    }
  } catch (e) {
    console.error('Failed to save combat state:', e);
  }
}

/**
 * Loads and hydrates application state from the active storage adapter or optional provided data.
 * @param {object|null} [customState] Optional state object to apply directly
 * @returns {boolean|Promise<boolean>}
 */
export function loadFromStorage(customState = null) {
  if (customState) {
    return applyLoadedState(customState);
  }

  try {
    const res = activeAdapter.loadState();
    if (res instanceof Promise) {
      return res.then(data => {
        if (!data) return false;
        return applyLoadedState(data);
      }).catch(err => {
        console.error('Failed to asynchronously load from storage:', err);
        return false;
      });
    }

    if (!res) return false;
    return applyLoadedState(res);
  } catch (e) {
    console.error('Failed to load combat state from storage:', e);
    return false;
  }
}

/**
 * Resets application state and clears stored data.
 */
export function clearState() {
  const currentMode = getState().mode;
  const freshState = createInitialState();
  const s = getState();

  // Mutate the original reference in place
  Object.keys(freshState).forEach(key => {
    s[key] = freshState[key];
  });
  s.mode = currentMode;

  try {
    activeAdapter.clearState();
  } catch (e) {
    console.error('Failed to clear storage:', e);
  }

  StateEvents.emit('pc_changed', getActivePC());
  StateEvents.emit('state_changed', s);
}
