/**
 * @module    SpellModifierApplier
 * @summary   Wendet Modifikatoren von aktiven Zauber-Buffs auf Stats, Saves und AC an.
 * @exports   isBuffTargetingCombatant(buff, sourceCombatant, targetCombatant), applySpellModifiers(pc, allCombatants)
 * @reads     pc.activeBuffs
 * @stateOps  keine (mutiert Stat-Instanzen auf pc) — allCombatants (für geteilte Verbündeten-Buffs) wird vom Aufrufer (CombatantModifiers.js) als Parameter übergeben, kein direkter State-Import
 * @depends   Stat, CombatSpells
 * @notHere   Item-Boni -> ItemModifierApplier.js | Talent-Boni -> FeatModifierApplier.js
 */

import { Stat } from '../../Stat.js';
import { CombatSpells } from '../../../spells.js';

export function isBuffTargetingCombatant(buff, sourceCombatant, targetCombatant) {
  if (!buff || !targetCombatant) return false;
  const isSelf = sourceCombatant && sourceCombatant.id === targetCombatant.id;
  if (isSelf) {
    if (!buff.isRemote && !buff.sharedWithAllies && Array.isArray(buff.sharedWith)) {
      return buff.sharedWith.includes(targetCombatant.id);
    }
    return true;
  }
  const isAllyRecipient =
    targetCombatant.type === 'p' ||
    String(targetCombatant.id || '').endsWith('-companion') ||
    String(targetCombatant.id || '').endsWith('-familiar');
  return (
    (Array.isArray(buff.sharedWith) && buff.sharedWith.includes(targetCombatant.id)) ||
    (buff.sharedWithAllies === true && isAllyRecipient && sourceCombatant?.type === 'p')
  );
}

function applyEffect(pc, eff, source) {
  const target = eff.target;
  const val = parseInt(eff.value) || 0;
  if (val === 0) return;
  const type = eff.type;

  // Handle AC targets
  if (target === 'acArmor' || target === 'acShield' || target === 'acNatural' || target === 'acDeflection' || target === 'acDodge' || target === 'ac') {
    if (pc.autoAC) {
      const isArmor = target === 'acArmor';
      const isShield = target === 'acShield';
      const isNatural = target === 'acNatural';
      const isDeflection = target === 'acDeflection';
      const isDodge = target === 'acDodge';
      const isMisc = target === 'ac';

      pc.ac.addModifier(val, type, source);
      if (pc.ac.modifiers.length > 0) {
        pc.ac.modifiers[pc.ac.modifiers.length - 1].isSpell = true;
      }

      if (isDeflection || isDodge || isMisc) {
        pc.acTouch.addModifier(val, type, source);
        if (pc.acTouch.modifiers.length > 0) {
          pc.acTouch.modifiers[pc.acTouch.modifiers.length - 1].isSpell = true;
        }
      }

      if (isArmor || isShield || isNatural || isDeflection || isMisc) {
        pc.acFlat.addModifier(val, type, source);
        if (pc.acFlat.modifiers.length > 0) {
          pc.acFlat.modifiers[pc.acFlat.modifiers.length - 1].isSpell = true;
        }
      }
    }
  } else {
    // Handle standard stat targets (saves, attributes)
    const targetName = target === 'baseZa' ? 'za' : (target === 'baseRef' ? 'ref' : (target === 'baseWil' ? 'wil' : target));
    const statObj = pc[targetName];
    if (statObj instanceof Stat) {
      statObj.addModifier(val, type, source || eff.source);
      if (statObj.modifiers.length > 0) {
        statObj.modifiers[statObj.modifiers.length - 1].isSpell = true;
      }
    }
  }
}

export function applySpellModifiers(pc, allCombatants = []) {
  // 1. Eigene/lokale Buffs anwenden
  if (Array.isArray(pc.activeBuffs)) {
    pc.activeBuffs.forEach(buff => {
      if (!isBuffTargetingCombatant(buff, pc, pc)) {
        return;
      }

      // If the buff already has resolved effects, we ONLY use those.
      // Otherwise, for backwards-compatibility, we look up the spell in the registry.
      if (Array.isArray(buff.effects)) {
        buff.effects.forEach(eff => {
          applyEffect(pc, eff, buff.name || eff.source);
        });
      } else if (buff.spellKey) {
        const spell = CombatSpells.REGISTRY?.[buff.spellKey];
        if (spell && Array.isArray(spell.effects)) {
          spell.effects.forEach(eff => {
            applyEffect(pc, eff, spell.nameDe || spell.nameEn || buff.name);
          });
        }
      }
    });
  }

  // 2. Fremde/remote Buffs aus der Encounter-Gruppe anwenden (Pull-basiert)
  if (Array.isArray(allCombatants)) {
    allCombatants.forEach(other => {
      if (other.id === pc.id) return; // Uns selbst haben wir schon oben abgehandelt
      if (Array.isArray(other.activeBuffs)) {
        other.activeBuffs.forEach(buff => {
          if (isBuffTargetingCombatant(buff, other, pc)) {
            // Fremder Buff zielt auf uns!
            const remoteBuff = {
              ...buff,
              isRemote: true,
              name: (buff.name || 'Fremder Buff') + ` (${other.name || 'Verbündeter'})`
            };
            if (Array.isArray(remoteBuff.effects)) {
              remoteBuff.effects.forEach(eff => {
                applyEffect(pc, eff, remoteBuff.name || eff.source);
              });
            } else if (remoteBuff.spellKey) {
              const spell = CombatSpells.REGISTRY?.[remoteBuff.spellKey];
              if (spell && Array.isArray(spell.effects)) {
                spell.effects.forEach(eff => {
                  applyEffect(pc, eff, spell.nameDe || spell.nameEn || remoteBuff.name);
                });
              }
            }
          }
        });
      }
    });
  }
}
