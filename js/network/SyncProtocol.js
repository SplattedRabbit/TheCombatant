/**
 * @module    SyncProtocol
 * @summary   WebRTC-Delta-Sync zwischen Host (DM) und Clients (Spieler). Verarbeitet eingehende Pakete, berechnet Diffs, schützt lokalen PC vor Host-Überschreibung.
 * @exports   getObjectDiff, applyObjectDiff, applyIncomingDelta, getPCStateDiff, getEncounterStateDiff, initializeCaches, clearCachedPCState
 * @reads     getState(), CombatState.getActivePC()
 * @stateOps  Ruft EncounterManager.mergeIncomingPC, EncounterManager.applyDamage auf
 * @depends   CombatState (state.js), state-core, EncounterManager, model-core, DeltaRenderer, NetworkManager
 * @notHere   Verbindungsaufbau → NetworkManager.js | DOM-Updates → DeltaRenderer.js | PC-Mutationen → PCManager.js
 */
import { CombatState, getState, StateEvents, setLocalPCId } from '../state.js';
import * as EncounterManager from '../state/EncounterManager.js';
import { recalculatePCStats } from '../state/pc/PCGeneral.js';
import { Stat, createCombatant, createConcentration } from '../models/model-core.js';
import { DeltaRenderer } from './DeltaRenderer.js';
import { uiRegistry } from '../ui/ui-shared.js';
import { showCustomAlert } from '../ui/components/dialogs.js';

export const SYNC_PROTOCOL_VERSION = '2.0.0';

// Global flag to prevent circular network echoes when applying incoming changes
export let isProcessingNetworkIncoming = false;

// Cached copies of the last synced states to compute changes (deltas)
let cachedPCState = null;
let cachedEncounterState = null;
const pcOwnerById = new Map();

const FORBIDDEN_DIFF_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_DIFF_DEPTH = 12;

function isSafeDiffPath(parts) {
  if (!Array.isArray(parts) || parts.length === 0 || parts.length > MAX_DIFF_DEPTH) {
    return false;
  }
  return parts.every(part => part.length > 0 && !FORBIDDEN_DIFF_KEYS.has(part));
}

export function isAuthorizedPCSender(pcId, senderId) {
  if (!pcId || !senderId) return true;
  const existingOwner = pcOwnerById.get(pcId);
  if (existingOwner && existingOwner !== senderId) {
    return false;
  }
  if (!existingOwner) {
    pcOwnerById.set(pcId, senderId);
  }
  return true;
}

/**
 * deepClone - Helper to clone state objects safely for caching
 */
function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  
  if (obj instanceof Stat) {
    return { base: obj.base };
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => deepClone(item));
  }
  
  const clone = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      if (typeof obj[key] === 'function' || key === 'connections' || key === 'session') {
        continue;
      }
      clone[key] = deepClone(obj[key]);
    }
  }
  return clone;
}

/**
 * getObjectDiff - Computes path-based diffs between two objects, ignoring HP-related fields
 */
export function getObjectDiff(oldObj, newObj, path = '') {
  const diffs = {};
  const isObject = val => val && typeof val === 'object';

  if (typeof oldObj !== typeof newObj) {
    diffs[path] = newObj;
    return diffs;
  }

  if (!isObject(newObj)) {
    if (oldObj !== newObj) {
      diffs[path] = newObj;
    }
    return diffs;
  }

  if (Array.isArray(newObj)) {
    if (JSON.stringify(oldObj) !== JSON.stringify(newObj)) {
      diffs[path] = newObj;
    }
    return diffs;
  }

  const oldKeys = Object.keys(oldObj || {});
  const newKeys = Object.keys(newObj || {});

  // Identify removed keys
  for (const key of oldKeys) {
    if (!(key in newObj)) {
      diffs[path ? `${path}.${key}` : key] = null;
    }
  }

  // Identify added or modified keys
  for (const key of newKeys) {
    const subPath = path ? `${path}.${key}` : key;
    const oldVal = oldObj ? oldObj[key] : undefined;
    const newVal = newObj[key];

    // Ignore HP fields in the auto-diff because they are synced via relative events (Option B)
    if (key === 'hp' || key === 'tempHP' || key === 'hp-relative') {
      continue;
    }

    if (isObject(newVal)) {
      if (newVal instanceof Stat || (newVal && newVal.base !== undefined)) {
        const oldNum = oldVal ? (typeof oldVal === 'object' ? oldVal.base : oldVal) : 0;
        const newNum = newVal.base;
        if (oldNum !== newNum) {
          diffs[subPath] = { base: newNum };
        }
      } else {
        const subDiff = getObjectDiff(oldVal, newVal, subPath);
        Object.assign(diffs, subDiff);
      }
    } else {
      if (oldVal !== newVal) {
        diffs[subPath] = newVal;
      }
    }
  }

  return diffs;
}

/**
 * applyObjectDiff - Applies path-based diffs to a target object
 */
export function applyObjectDiff(target, diff) {
  if (!target || typeof target !== 'object' || !diff || typeof diff !== 'object') return;

  for (const [path, value] of Object.entries(diff)) {
    const parts = path.split('.');
    if (!isSafeDiffPath(parts)) {
      console.warn('[SyncProtocol] Blocked unsafe diff path:', path);
      continue;
    }

    let curr = target;
    let invalidParent = false;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!Object.prototype.hasOwnProperty.call(curr, part) || curr[part] === null || typeof curr[part] !== 'object') {
        curr[part] = isNaN(Number(parts[i + 1])) ? {} : [];
      }
      curr = curr[part];
      if (!curr || typeof curr !== 'object') {
        invalidParent = true;
        break;
      }
    }

    if (invalidParent) continue;

    const lastKey = parts[parts.length - 1];
    let hydratedValue = value;

    // Check if we are replacing the entire combatants array
    if (lastKey === 'combatants' && Array.isArray(value)) {
      hydratedValue = value.map(c => createCombatant(c));
    }
    // Check if we are replacing the entire concentrations array
    else if (lastKey === 'concentrations' && Array.isArray(value)) {
      hydratedValue = value.map(c => createConcentration(c));
    }
    // Check if we are inserting/replacing a combatant in the array
    else if (parts[0] === 'combatants' && parts.length === 2 && value !== null) {
      hydratedValue = createCombatant(value);
    } 
    // Check if we are inserting a concentration in the array
    else if (parts[0] === 'concentrations' && parts.length === 2 && value !== null) {
      hydratedValue = createConcentration(value);
    }
    // Check if we are setting a Stat object directly
    else if (value && typeof value === 'object' && value.base !== undefined) {
      const statFields = [
        'ac', 'acTouch', 'acFlat', 'str', 'dex', 'con', 'int', 'wis', 'cha',
        'baseZa', 'baseRef', 'baseWil', 'bab', 'za', 'ref', 'wil',
        'baseFort', 'baseWill', 'fort', 'will'
      ];
      const isStatField = statFields.includes(lastKey) || 
        (parts[0] === 'combatants' && parts.length === 3 && statFields.includes(lastKey));
        
      if (isStatField) {
        hydratedValue = new Stat(value);
      }
    }
    
    if (value === null) {
      if (Array.isArray(curr)) {
        curr.splice(Number(lastKey), 1);
      } else {
        delete curr[lastKey];
      }
    } else if (curr[lastKey] instanceof Stat && hydratedValue instanceof Stat) {
      curr[lastKey].base = hydratedValue.base;
    } else {
      curr[lastKey] = hydratedValue;
    }
  }
}

/**
 * initializeCaches - Seed cache objects with current state to prevent initial full-diff flood
 */
export function initializeCaches() {
  const state = getState();
  cachedEncounterState = {
    meta: deepClone(state.meta),
    combatants: deepClone(state.combatants),
    turn: state.turn,
    round: state.round,
    concentrations: deepClone(state.concentrations)
  };

  // Only cache PC state for clients — hosts don't have a local PC
  if (state.session && (state.session.role === 'client' || state.session.role === 'player')) {
    const pc = CombatState.getActivePC();
    if (pc) {
      cachedPCState = deepClone(pc);
    }
  }
}

export function clearCachedPCState() {
  cachedPCState = null;
}

export function clearCachedEncounterState() {
  cachedEncounterState = null;
  pcOwnerById.clear();
}

/**
 * getPCStateDiff - Generates a diff packet for client's PC state
 */
export function getPCStateDiff() {
  const pc = CombatState.getActivePC();
  if (!pc) return null;
  
  if (!cachedPCState || cachedPCState.id !== pc.id || cachedPCState.name !== pc.name || cachedPCState.maxHP !== pc.maxHP) {
    cachedPCState = deepClone(pc);
    return {
      type: 'update_pc',
      pc: pc
    };
  }

  const diff = getObjectDiff(cachedPCState, pc);
  
  // Explicitly sync HP when it changes
  if (cachedPCState.hp !== pc.hp) {
    diff.hp = pc.hp;
  }
  if (cachedPCState.init !== pc.init) {
    diff.init = pc.init;
  }
  if (cachedPCState.rawInit !== pc.rawInit) {
    diff.rawInit = pc.rawInit;
  }

  cachedPCState = deepClone(pc);

  if (Object.keys(diff).length === 0) return null;

  return {
    type: 'pc_diff',
    id: pc.id,
    diff
  };
}

/**
 * getEncounterStateDiff - Generates a diff packet for DM's board state
 */
export function getEncounterStateDiff() {
  const state = getState();
  const currentEncounter = {
    meta: deepClone(state.meta),
    combatants: deepClone(state.combatants),
    turn: state.turn,
    round: state.round,
    concentrations: deepClone(state.concentrations)
  };

  if (!cachedEncounterState) {
    cachedEncounterState = currentEncounter;
    return null; // Initialized
  }

  const diff = getObjectDiff(cachedEncounterState, currentEncounter);

  // Explicitly sync HP changes on combatants (DM -> clients) since getObjectDiff skips 'hp'
  if (Array.isArray(currentEncounter.combatants) && Array.isArray(cachedEncounterState.combatants)) {
    currentEncounter.combatants.forEach((c, idx) => {
      const cachedC = cachedEncounterState.combatants.find(x => x.id === c.id);
      if (cachedC && cachedC.hp !== c.hp) {
        diff[`combatants.${idx}.hp`] = c.hp;
        diff[`combatant_hp_by_id.${c.id}`] = c.hp;
      }
    });
  }

  cachedEncounterState = currentEncounter;

  if (Object.keys(diff).length === 0) return null;

  return {
    type: 'state_diff',
    diff
  };
}

/**
 * applyIncomingDelta - Entry point for processing network packets (Option B)
 */
export function applyIncomingDelta(packet, role, senderMeta = null) {
  if (!packet || typeof packet !== 'object') return;
  isProcessingNetworkIncoming = true;
  
  try {
    const s = getState();

    // Authorization check for host-only packets received on client
    const hostOnlyTypes = new Set(['state_diff', 'dm_message', 'item_gift', 'full_sync_response']);
    const isHostOnlyOnClient = role === 'client' && (hostOnlyTypes.has(packet.type) || packet.type === 'hp_change');
    if (isHostOnlyOnClient && senderMeta) {
      if (senderMeta.senderRole === 'player' || (senderMeta.hasPresenceHost && senderMeta.senderRole !== 'host')) {
        console.warn(`[SyncProtocol] Rejected unauthorized ${packet.type} from non-host sender:`, senderMeta.senderId);
        return;
      }
    }

    // 1. Version Handshake
    if (packet.type === 'hello') {
      if (packet.version !== SYNC_PROTOCOL_VERSION) {
        if (role === 'client') {
          showCustomAlert(
            'Versionskonflikt',
            `Der Spielleiter nutzt eine andere Version (v${packet.version}). Bitte lade deine Seite neu (F5), um die kompatible Version zu laden.`,
            'Jetzt neu laden 🔄',
            '⚠️',
            () => { window.location.reload(); }
          );
        } else if (role === 'host') {
          showCustomAlert(
            'Version-Mismatch',
            `Ein Spieler mit einer inkompatiblen Version (v${packet.version}) hat sich verbunden. Bitte weise ihn an, seine Seite neu zu laden.`,
            'Schließen',
            '⚠️'
          );
        }
      }
      return;
    }

    // 2. Relative HP changes (Option B)
    if (packet.type === 'hp_change') {
      const c = s.combatants.find(x => x.id === packet.id);
      if (c) {
        EncounterManager.applyDamage(packet.id, Math.abs(packet.delta), packet.isHeal);
        DeltaRenderer.updateCombatantHP(packet.id);
      }
      return;
    }

    // 3. Client PC Diff applying on Host
    if (packet.type === 'pc_diff' && role === 'host') {
      if (!isAuthorizedPCSender(packet.id, senderMeta?.senderId)) {
        console.warn('[SyncProtocol] Rejected pc_diff for foreign PC:', packet.id, 'from:', senderMeta?.senderId);
        return;
      }
      const c = s.combatants.find(x => x.id === packet.id);
      if (c) {
        applyObjectDiff(c, packet.diff);
        const structuralKeys = ['classes', 'levelIncreases', 'skills', 'feats', 'skillTricks', 'acfs', 'learnedSpells', 'race', 'maxHP'];
        const needsRecalc = Object.keys(packet.diff || {}).some(k =>
          structuralKeys.some(sk => k === sk || k.startsWith(`${sk}.`))
        );
        if (needsRecalc) {
          // recalculatePCStats re-derives init and clamps resources: keep the values the
          // diff just delivered / the host owns (same contract as EncounterManager.mergeIncomingPC)
          const { hp, conditions, activeBuffs, init, rawInit } = c;
          recalculatePCStats(c);
          Object.assign(c, { hp, conditions, activeBuffs, init, rawInit });
        } else if (typeof c.rebuildStatModifiers === 'function') {
          c.rebuildStatModifiers(s.combatants);
        }

        // If activeBuffs changed, rebuild all combatants so shared/party auras immediately update allies on DM screen
        const buffsChanged = Object.keys(packet.diff || {}).some(k => k === 'activeBuffs' || k.startsWith('activeBuffs.'));
        if (buffsChanged) {
          s.combatants.forEach(other => {
            if (other !== c && typeof other.rebuildStatModifiers === 'function') {
              other.rebuildStatModifiers(s.combatants);
            }
          });
          if (Array.isArray(c.activeBuffs) && c.activeBuffs.length > 0) {
            const latest = c.activeBuffs[c.activeBuffs.length - 1];
            if (latest?.name) {
              EncounterManager.appendCombatLog(
                `${c.name}: ${latest.name}${latest.sharedWithAllies ? ' (Party Aura)' : ''}`,
                'buff'
              );
            }
          }
        }
        DeltaRenderer.updateCombatantNameAndStats(packet.id, packet.diff);

        // If player rolled/updated initiative, automatically sort combatants on host
        if (packet.diff.init !== undefined || packet.diff.rawInit !== undefined) {
          EncounterManager.sortCombatants();
          StateEvents.emit('combatants_changed', s.combatants);
          if (uiRegistry.renderInitBar) uiRegistry.renderInitBar();
        }
        
        StateEvents.emit('state_changed', s);
      }
      return;
    }

    // 3b. Client registers/replaces entire PC on Host
    if (packet.type === 'update_pc' && role === 'host') {
      if (!isAuthorizedPCSender(packet.pc?.id, senderMeta?.senderId)) {
        console.warn('[SyncProtocol] Rejected update_pc for foreign PC:', packet.pc?.id, 'from:', senderMeta?.senderId);
        return;
      }
      const success = EncounterManager.mergeIncomingPC(packet.pc);
      if (success) {
        StateEvents.emit('state_changed', s);
        if (uiRegistry.renderInitBar) uiRegistry.renderInitBar();
        if (uiRegistry.renderAll) uiRegistry.renderAll();
      }
      return;
    }

    // 3d. DM Message received on Client
    if (packet.type === 'dm_message' && role === 'client') {
      const activePC = CombatState.getActivePC();
      const isTarget = 
        packet.targetPCId === 'all' ||
        !packet.targetPCId ||
        (activePC && (
          activePC.id === packet.targetPCId ||
          (packet.targetPCName && activePC.name && activePC.name.trim().toLowerCase() === packet.targetPCName.trim().toLowerCase())
        ));

      if (isTarget) {
        import('../ui/dialogs/BaseDialogs.js').then(({ showParchmentMessage }) => {
          showParchmentMessage(packet.text, packet.sender || 'Spielleiter');
        }).catch(err => {
          console.error('[SyncProtocol] Failed to load BaseDialogs for dm_message:', err);
        });
      }
      return;
    }

    // 3e. Item Gift received on Client (Loot Reveal Animation)
    if (packet.type === 'item_gift' && role === 'client') {
      const activePC = CombatState.getActivePC();
      const isTarget = 
        activePC && (
          activePC.id === packet.targetPCId ||
          (packet.targetPCName && activePC.name && activePC.name.trim().toLowerCase() === packet.targetPCName.trim().toLowerCase())
        );

      if (isTarget) {
        import('../ui/dialogs/BaseDialogs.js').then(({ showLootRevealDialog }) => {
          showLootRevealDialog(packet.item, packet.category);
        }).catch(err => {
          console.error('[SyncProtocol] Failed to load BaseDialogs for item_gift:', err);
        });
      }
      return;
    }

    // 4. Host Board Diff applying on Client
    if (packet.type === 'state_diff' && role === 'client') {
      const activePC = CombatState.getActivePC();
      const backupPC = activePC ? deepClone(activePC) : null;

      // If packet contains ID-based HP diffs, strip out index-based combatants.X.hp
      // to avoid applying mismatched array index HP to the wrong combatants!
      let diffToApply = packet.diff;
      const hasIdBasedHp = packet.diff && Object.keys(packet.diff).some(k => k.startsWith('combatant_hp_by_id.'));
      if (hasIdBasedHp) {
        diffToApply = { ...packet.diff };
        for (const k of Object.keys(diffToApply)) {
          if (/^combatants\.\d+\.hp$/.test(k)) {
            delete diffToApply[k];
          }
        }
      }

      // Protect local PC's character-sheet fields from path-based host diffs in-place (preserving object identity)
      const localIdxBeforeDiff = activePC ? s.combatants.findIndex(c => c.id === activePC.id) : -1;
      if (localIdxBeforeDiff >= 0 && diffToApply && !Array.isArray(diffToApply.combatants)) {
        const prefix = `combatants.${localIdxBeforeDiff}.`;
        const playerOwnedSheetFields = new Set([
          'classes', 'classType', 'level', 'levelIncreases',
          'skills', 'skillTricks', 'feats', 'acfs',
          'learnedSpells', 'preparedSpells', 'customSpells', 'spellTemplates', 'spellSlots', 'dailyAbilities',
          'weapons', 'armors', 'items',
          'str', 'dex', 'con', 'int', 'wis', 'cha',
          'maxHP', 'maxHp', 'race', 'alignment', 'isHuman',
          'prestigeSpellLinks', 'prestigeSpecialTextConfirmed', 'alchemistComponents',
          'wizardSpecialization', 'wizardProhibited1', 'wizardProhibited2',
          'dragonTotem', 'clericDomains', 'favoredEnemy', 'favoredEnemies', 'rangerCombatStyle',
        ]);
        let cloned = diffToApply !== packet.diff;
        for (const k of Object.keys(diffToApply)) {
          if (k.startsWith(prefix)) {
            const topField = k.slice(prefix.length).split('.')[0];
            if (playerOwnedSheetFields.has(topField)) {
              if (!cloned) {
                diffToApply = { ...diffToApply };
                cloned = true;
              }
              delete diffToApply[k];
            }
          }
        }
      }

      applyObjectDiff(s, diffToApply);

      // Apply entity-safe ID based HP changes if present in packet.diff
      if (packet.diff) {
        for (const [k, val] of Object.entries(packet.diff)) {
          if (k.startsWith('combatant_hp_by_id.') && typeof val === 'number') {
            const cId = k.replace('combatant_hp_by_id.', '');
            const targetC = s.combatants.find(c => c.id === cId);
            if (targetC) {
              targetC.hp = val;
            }
          }
        }
      }

      // Safeguard: Ensure the player's own active PC is never overwritten or deleted by host diffs
      if (backupPC) {
        const replacedEntireArray = Array.isArray(packet.diff.combatants) || Array.isArray(packet.diff['combatants']);
        const localIdx = s.combatants.findIndex(c => c.id === backupPC.id);
        if (localIdx >= 0) {
          if (replacedEntireArray) {
            const incomingHostPC = s.combatants[localIdx];
            // Preserve rich local player fields while keeping host combat state (hp, conditions, buffs, init)
            const mergedPC = createCombatant(backupPC);
            if (backupPC.characterId) mergedPC.characterId = backupPC.characterId;
            if (incomingHostPC.hp !== undefined) mergedPC.hp = incomingHostPC.hp;
            if (incomingHostPC.conditions !== undefined) mergedPC.conditions = incomingHostPC.conditions;
            if (incomingHostPC.activeBuffs !== undefined) mergedPC.activeBuffs = incomingHostPC.activeBuffs;
            if (incomingHostPC.init !== undefined) mergedPC.init = incomingHostPC.init;
            s.combatants[localIdx] = mergedPC;
          }
        } else {
          console.warn('SyncProtocol: Host diff attempted to delete local PC. Restoring local PC.');
          s.combatants.push(createCombatant(backupPC));
        }
        setLocalPCId(backupPC.id);
      }

      // Rebuild modifiers on all client combatants to keep total AC / Saves in perfect sync
      s.combatants.forEach(c => {
        if (typeof c.rebuildStatModifiers === 'function') {
          c.rebuildStatModifiers(s.combatants);
        }
      });

      CombatState.saveToStorage({ localOnly: true });
      const currentActivePC = CombatState.getActivePC();
      if (currentActivePC) {
        StateEvents.emit('pc_changed', currentActivePC);
      }
      StateEvents.emit('state_changed', s);

      DeltaRenderer.applyBoardDiffUI(packet.diff);
      return;
    }

    // 4b. Sync other player's full PC on Client board
    if (packet.type === 'update_pc' && role === 'client') {
      const activePC = CombatState.getActivePC();
      if (activePC && activePC.id === packet.pc.id) {
        return; // Don't overwrite local PC sheet
      }
      const success = EncounterManager.mergeIncomingPC(packet.pc);
      if (success) {
        s.combatants.forEach(c => {
          if (typeof c.rebuildStatModifiers === 'function') {
            c.rebuildStatModifiers(s.combatants);
          }
        });
        CombatState.saveToStorage({ localOnly: true });
        StateEvents.emit('state_changed', s);
        if (uiRegistry.renderInitBar) uiRegistry.renderInitBar();
        if (uiRegistry.renderPlayerScreen) uiRegistry.renderPlayerScreen();
      }
      return;
    }

    // 6. Full sync response from Host (Initial sync)
    if (packet.type === 'full_sync_response' && role === 'client') {
      CombatState.importEncounterState(packet.state, true);
      initializeCaches();
      if (uiRegistry.renderAll) uiRegistry.renderAll();
      if (uiRegistry.renderConc) uiRegistry.renderConc();
      return;
    }

  } catch (error) {
    console.error('Error applying incoming network delta:', error, packet);
  } finally {
    isProcessingNetworkIncoming = false;
  }
}
