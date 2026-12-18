/**
 * @module    EncounterManager
 * @summary   Combat state coordinator (turns, rounds, initiative, metadata, state loading, and merge).
 *            Re-exports modular operations from ConditionManager, ConcentrationManager, and EncounterSamples.
 * @exports   updateMeta, addCombatant, removeCombatant, sortCombatants, updateCombatantField, updateCombatantNumber, nextTurn, prevTurn, nextRound, resetCombat, importEncounterState, mergeIncomingPC, triggerSync
 * @reads     s.combatants, s.turn, s.round, s.concentrations
 * @stateOps  Updates meta, combatants, turn, round, concentrations, companion/familiar syncs
 * @depends   state-core, StorageManager, model-core, ConditionManager
 */

import { getState, getActivePC, StateEvents, isHostSession } from './state-core.js';
import { saveToStorage } from './StorageManager.js';
import { createCombatant, createConcentration, Stat } from '../models/model-core.js';
import { tickConditionTimers } from './ConditionManager.js';
import { recalculatePCStats } from './pc/PCGeneral.js';
import { generateEntityId } from '../models/idUtils.js';

// Re-export modular functions for 100% backward-compatibility
export { addConcentration, removeConcentration, updateConcentrationField } from './ConcentrationManager.js';
export { toggleCondition, setConditionDuration, tickConditionTimers, applyDamage, applyTempHP } from './ConditionManager.js';
export { loadSampleData } from './EncounterSamples.js';

export function appendCombatLog(text, category = 'info') {
  if (!text) return;
  const s = getState();
  if (!Array.isArray(s.combatLog)) s.combatLog = [];
  s.combatLog.unshift({
    id: generateEntityId('log_'),
    round: s.round || 1,
    text,
    category,
    ts: Date.now(),
  });
  if (s.combatLog.length > 50) {
    s.combatLog = s.combatLog.slice(0, 50);
  }
}

export function clearCombatLog() {
  const s = getState();
  s.combatLog = [];
  triggerSync();
}

export function triggerSync(mutatedCombatant) {
  saveToStorage();
  
  if (mutatedCombatant) {
    const s = getState();
    if (mutatedCombatant.id.endsWith('-companion')) {
      const ownerId = mutatedCombatant.id.replace('-companion', '');
      const owner = s.combatants.find(x => x.id === ownerId);
      if (owner) {
        owner.companionHP = mutatedCombatant.hp;
        owner.companionMaxHP = mutatedCombatant.maxHP;
        owner.companionName = mutatedCombatant.name;
        StateEvents.emit('pc_changed', owner);
      }
    } else if (mutatedCombatant.id.endsWith('-familiar')) {
      const ownerId = mutatedCombatant.id.replace('-familiar', '');
      const owner = s.combatants.find(x => x.id === ownerId);
      if (owner) {
        owner.familiarHP = mutatedCombatant.hp;
        owner.familiarName = mutatedCombatant.name;
        StateEvents.emit('pc_changed', owner);
      }
    }
  }

  StateEvents.emit('state_changed', getState());
  if (mutatedCombatant && mutatedCombatant.type === 'p') {
    StateEvents.emit('pc_changed', mutatedCombatant);
  }
}

export function updateMeta(key, val) {
  const s = getState();
  if (s.meta[key] !== undefined) {
    s.meta[key] = val;
    triggerSync();
  }
}

export function addCombatant(params) {
  const c = createCombatant(params);
  const s = getState();
  s.combatants.push(c);
  sortCombatants();
  triggerSync(c);
  return c;
}

export function removeCombatant(id) {
  const s = getState();
  s.combatants = s.combatants.filter(c => c.id !== id);
  if (s.turn >= s.combatants.length) {
    s.turn = 0;
  }
  triggerSync();
}

export function sortCombatants() {
  const s = getState();
  const activeId = s.combatants[s.turn] ? s.combatants[s.turn].id : null;
  s.combatants.sort((a, b) => b.init - a.init);
  if (activeId) {
    const newTurn = s.combatants.findIndex(x => x.id === activeId);
    if (newTurn !== -1) {
      s.turn = newTurn;
    }
  }
}

export function updateCombatantField(id, field, val) {
  const s = getState();
  const c = s.combatants.find(x => x.id === id);
  if (c && c[field] !== undefined) {
    c[field] = val;
    triggerSync(c);
  }
}

export function updateCombatantNumber(id, field, val) {
  const s = getState();
  const c = s.combatants.find(x => x.id === id);
  if (!c || c[field] === undefined) return;
  
  const num = parseInt(val) || 0;
  if (c[field] instanceof Stat) {
    const modifiers = c[field].getValue() - c[field].base;
    c[field].base = num - modifiers;
  } else {
    const oldVal = c[field];
    if (field === 'bw') {
      c.baseBw = num - ((c.bw || 30) - (c.baseBw || 30));
      c.bw = num;
      if (typeof c.rebuildStatModifiers === 'function') {
        c.rebuildStatModifiers(s.combatants);
      }
    } else {
      c[field] = num;
    }
    if (field === 'hp') {
      c[field] = Math.max(-99, Math.min(c.maxHP, c[field]));
      const delta = c.hp - oldVal;
      if (delta !== 0) {
        StateEvents.emit('hp_changed', { id, delta, isHeal: delta > 0 });
      }
    }
  }
  if (field === 'maxHP') {
    c.hp = Math.min(c.hp, c.maxHP);
  }
  triggerSync(c);
}

export function nextTurn() {
  const s = getState();
  if (!s.combatants.length) return;
  s.turn = (s.turn + 1) % s.combatants.length;
  
  if (s.turn === 0) {
    s.round++;
    tickConditionTimers();
    (s.concentrations || []).forEach(c => {
      if (c.dur > 0) c.dur--;
    });
    appendCombatLog(`Round ${s.round} started`, 'round');
  }
  const active = s.combatants[s.turn];
  if (active) {
    appendCombatLog(`Turn: ${active.name}`, 'turn');
  }
  triggerSync();
}

export function prevTurn() {
  const s = getState();
  if (!s.combatants.length) return;
  s.turn = (s.turn - 1 + s.combatants.length) % s.combatants.length;
  triggerSync();
}

export function nextRound() {
  const s = getState();
  s.round++;
  s.turn = 0;
  tickConditionTimers();
  (s.concentrations || []).forEach(c => {
    if (c.dur > 0) c.dur--;
  });
  appendCombatLog(`Round ${s.round} started`, 'round');
  triggerSync();
}

export function resetCombat() {
  const s = getState();
  s.turn = 0;
  s.round = 1;
  triggerSync();
}

export function importEncounterState(loadedState, isNetworkSync = false) {
  const s = getState();
  const sessionRole = s.session && s.session.role;
  const isHostRole = isHostSession(s);

  // Network snapshot on a player instance ('client' and 'player' roles alike):
  // adopt the host's board but NEVER replace the local PC with the host's (possibly stale) copy.
  if (isNetworkSync && !isHostRole) {
    const localPC = getActivePC();

    s.meta = { ...s.meta, ...(loadedState.meta || {}) };
    s.combatants = (loadedState.combatants || []).map(c => {
      if (localPC && c.id === localPC.id) {
        // Keep the local sheet, take over only host-owned combat state
        if (c.hp !== undefined) localPC.hp = c.hp;
        if (c.conditions !== undefined) localPC.conditions = c.conditions;
        if (c.activeBuffs !== undefined) localPC.activeBuffs = c.activeBuffs;
        if (c.init !== undefined) localPC.init = c.init;
        return localPC;
      }
      return createCombatant(c);
    });
    s.turn = typeof loadedState.turn === 'number' ? loadedState.turn : 0;
    s.round = typeof loadedState.round === 'number' ? loadedState.round : 1;
    s.concentrations = (loadedState.concentrations || []).map(c => createConcentration(c));

    if (localPC && !s.combatants.some(c => c.id === localPC.id)) {
      s.combatants.push(localPC);
    }
    if (localPC) {
      StateEvents.emit('pc_changed', localPC);
    }
    // Snapshots from the host must not trigger a cloud write of the player's character
    saveToStorage({ localOnly: true });
    StateEvents.emit('state_changed', s);
  } else if (sessionRole === 'client') {
    let importedPC = null;
    const currentPC = getActivePC();
    if (currentPC && Array.isArray(loadedState.combatants)) {
      importedPC = loadedState.combatants.find(c => c.id === currentPC.id);
    }
    if (!importedPC) {
      importedPC = (loadedState.combatants || []).find(c => c.type === 'p');
    }
    if (importedPC && currentPC) {
      const currentId = currentPC.id;

      Object.keys(currentPC).forEach(key => {
        if (key !== 'id') {
          delete currentPC[key];
        }
      });

      const newPC = createCombatant(importedPC);
      Object.assign(currentPC, newPC);
      currentPC.id = currentId;

      if (typeof currentPC.rebuildStatModifiers === 'function') {
        currentPC.rebuildStatModifiers(getState().combatants);
      }

      recalculatePCStats(currentPC);
      saveToStorage();
      StateEvents.emit('pc_changed', currentPC, { forceFullSync: true });
      StateEvents.emit('state_changed', s);
    }
  } else {
    s.meta = { ...s.meta, ...(loadedState.meta || {}) };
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
    triggerSync();
  }
}

export function mergeIncomingPC(pcData) {
  if (!pcData) return false;
  const s = getState();
  
  // Clone and ensure type is player ('p')
  const incoming = { ...pcData, type: 'p' };
  
  const isGeneric = !incoming.name || incoming.name === 'Hero' || incoming.name === 'Adventurer';
  const idx = s.combatants.findIndex(x => {
    if (x.id === incoming.id) return true;
    if (!isGeneric && x.type === 'p' && x.name && x.name === incoming.name) return true;
    return false;
  });
  let createdPC;
  if (idx !== -1) {
    const existing = s.combatants[idx];
    const targetId = incoming.id || existing.id;
    createdPC = createCombatant({ ...incoming, id: targetId });
    recalculatePCStats(createdPC);

    // Preserve volatile combat state: keep DM's HP, conditions, buffs, and initiative
    if (existing.hp !== undefined) createdPC.hp = existing.hp;
    if (existing.conditions !== undefined) createdPC.conditions = existing.conditions;
    if (existing.activeBuffs !== undefined) createdPC.activeBuffs = existing.activeBuffs;
    if (existing.init !== undefined) createdPC.init = existing.init;
    if (existing.rawInit !== undefined) createdPC.rawInit = existing.rawInit;

    s.combatants[idx] = createdPC;
  } else {
    createdPC = createCombatant(incoming);
    recalculatePCStats(createdPC);
    s.combatants.push(createdPC);
  }

  // Also, update the companion and/or familiar if they exist in state.combatants!
  const companionIdx = s.combatants.findIndex(x => x.id === `${incoming.id}-companion`);
  if (companionIdx !== -1) {
    const comp = s.combatants[companionIdx];
    comp.name = incoming.companionName || comp.name;
    if (incoming.companionMaxHP !== undefined) {
      comp.maxHP = incoming.companionMaxHP;
    }
    if (incoming.companionHP !== undefined) {
      comp.hp = incoming.companionHP;
    }
  }

  const familiarIdx = s.combatants.findIndex(x => x.id === `${incoming.id}-familiar`);
  if (familiarIdx !== -1) {
    const fam = s.combatants[familiarIdx];
    fam.name = incoming.familiarName || fam.name;
    const ownerMaxHP = incoming.maxHP || 10;
    const maxHP = Math.floor(ownerMaxHP / 2);
    fam.maxHP = maxHP;
    if (incoming.familiarHP !== undefined) {
      fam.hp = Math.min(maxHP, incoming.familiarHP);
    }
  }

  // Rebuild modifiers on all combatants so shared/party auras from this PC immediately update allies
  s.combatants.forEach(comb => {
    if (comb !== createdPC && typeof comb.rebuildStatModifiers === 'function') {
      comb.rebuildStatModifiers(s.combatants);
    }
  });

  sortCombatants();
  saveToStorage();
  return true;
}
