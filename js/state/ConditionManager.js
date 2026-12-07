/**
 * @module    ConditionManager
 * @summary   Condition tracking, duration ticking, and damage/healing state modifiers.
 * @exports   toggleCondition, setConditionDuration, tickConditionTimers, applyDamage, applyTempHP
 * @reads     s.combatants
 * @stateOps  Mutates combatant hp, maxHP, conditions, activeBuffs, and fires hp_changed
 * @depends   state-core, StorageManager, EncounterManager
 */

import { getState, StateEvents } from './state-core.js';
import { triggerSync, appendCombatLog } from './EncounterManager.js';

export function toggleCondition(id, condName) {
  const s = getState();
  const c = s.combatants.find(x => x.id === id);
  if (!c) return;

  const idx = c.conditions.findIndex(x => x.n === condName);
  
  if (condName === 'Temp-HP') {
    if (idx >= 0) {
      c.conditions.splice(idx, 1);
      appendCombatLog(`${c.name}: -Temp-HP`, 'condition');
      triggerSync(c);
    }
    return;
  }

  if (idx >= 0) {
    c.conditions.splice(idx, 1);
    appendCombatLog(`${c.name}: -${condName}`, 'condition');
  } else {
    c.conditions.push({ n: condName, dur: '' });
    appendCombatLog(`${c.name}: +${condName}`, 'condition');
  }
  triggerSync(c);
}

export function setConditionDuration(id, condName, val) {
  const s = getState();
  const c = s.combatants.find(x => x.id === id);
  if (!c) return;

  const cond = c.conditions.find(x => x.n === condName);
  if (cond) {
    cond.dur = val !== '' ? parseInt(val) || 0 : '';
    triggerSync(c);
  }
}

export function tickConditionTimers() {
  const s = getState();
  s.combatants.forEach(c => {
    // 1. Tick conditions
    if (Array.isArray(c.conditions)) {
      c.conditions.forEach(cd => {
        const d = parseInt(cd.dur);
        if (!isNaN(d) && d > 0) {
          cd.dur = d - 1;
        } else if (d === 0) {
          cd.dur = 0;
        }
      });
    }

    // 2. Tick active buffs
    if (Array.isArray(c.activeBuffs)) {
      c.activeBuffs.forEach(buff => {
        if (typeof buff.durationRemainingRounds === 'number' && buff.durationRemainingRounds > 0) {
          buff.durationRemainingRounds--;
        }
      });

      const beforeLen = c.activeBuffs.length;
      c.activeBuffs = c.activeBuffs.filter(buff => {
        return buff.durationRemainingRounds === undefined || 
               buff.durationRemainingRounds === null || 
               buff.durationRemainingRounds > 0;
      });

      if (c.activeBuffs.length !== beforeLen) {
        if (typeof c.rebuildStatModifiers === 'function') {
          c.rebuildStatModifiers(s.combatants);
        }
      }
    }
  });
}

export function applyDamage(id, val, isHeal, isMagical = true) {
  const s = getState();
  const c = s.combatants.find(x => x.id === id);
  if (!c || val <= 0) return;

  const oldHP = c.hp;

  if (isHeal) {
    let finalHeal = val;
    if (isMagical && (c.race || '').toLowerCase() === 'anima_construct') {
      finalHeal = Math.floor(val / 2);
    }
    c.hp = Math.min(c.maxHP, c.hp + finalHeal);
    appendCombatLog(`${c.name}: +${finalHeal} HP healed`, 'heal');
  } else {
    const tmpCond = c.conditions.find(x => x.n === 'Temp-HP');
    if (tmpCond) {
      const shield = parseInt(tmpCond.tmpVal, 10) || 0;
      const absorbed = Math.min(shield, val);
      const remaining = val - absorbed;

      tmpCond.tmpVal = shield - absorbed;
      if (tmpCond.tmpVal <= 0) {
        c.conditions = c.conditions.filter(x => x.n !== 'Temp-HP');
      }
      if (remaining > 0) {
        c.hp = Math.max(-99, c.hp - remaining);
      }
      appendCombatLog(
        `${c.name}: -${val} HP${absorbed > 0 ? ` (${absorbed} Temp absorbed)` : ''}`,
        'damage'
      );
    } else {
      c.hp = Math.max(-99, c.hp - val);
      appendCombatLog(`${c.name}: -${val} HP`, 'damage');
    }
  }

  const delta = c.hp - oldHP;
  if (delta !== 0) {
    StateEvents.emit('hp_changed', { id, delta, isHeal: delta > 0 });
  }

  triggerSync(c);
}

export function applyTempHP(id, val) {
  const s = getState();
  const c = s.combatants.find(x => x.id === id);
  if (!c || val <= 0) return;

  if (!Array.isArray(c.conditions)) {
    c.conditions = [];
  }

  const existingIndex = c.conditions.findIndex(x => x.n === 'Temp-HP');
  if (existingIndex >= 0) {
    const oldVal = parseInt(c.conditions[existingIndex].tmpVal, 10) || 0;
    c.conditions[existingIndex] = { ...c.conditions[existingIndex], n: 'Temp-HP', tmpVal: Math.max(oldVal, val) };
  } else {
    c.conditions.push({ n: 'Temp-HP', dur: '', tmpVal: val });
  }
  appendCombatLog(`${c.name}: +${val} Temp-HP`, 'buff');
  triggerSync(c);
}
