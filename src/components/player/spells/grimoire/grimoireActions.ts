/**
 * @module    grimoireActions
 * @summary   Encapsulated actions for casting, slot tracking, preparation, and template management.
 */

import { CombatState } from '@core/state.js';
import {
  CombatRules,
  isAlchemistSavant,
  checkSpellComponentAvailability,
  consumeSpellReagents,
  isDomainSpellForPC,
  getDomain,
  getPCDomains,
  getMaxSpellLevel,
  getEffectiveCasterLevel,
} from '@core/rules.js';
import { SpellSlotCalculator } from '@core/rules/SpellSlotCalculator.js';
import { findSpell } from '../PCSpellbookTab';
import {
  showCustomAlert,
  showCustomConfirm,
  showCustomPrompt,
  showPrepareSpellDialog,
  showCastSpontaneousSpellDialog,
  showNewDayTemplateDialog,
} from '@core/ui/components/dialogs.js';
import { showCastSuccessDialog } from '@core/ui/components/player/PCBuffsDialog.js';
import type { CharClass, Combatant, PreparedSpell } from '../../../../types/combat';

export const METAMAGIC_COSTS: Record<string, number> = {
  extend_spell: 1,
  empower_spell: 2,
  maximize_spell: 3,
  quicken_spell: 4,
};

/**
 * Handles clicking a slot bubble to spend or restore a slot.
 */
export function handleSlotBubbleToggle(pc: Combatant, lvl: number, bubbleIdx: number) {
  const currentUsed = pc.spellSlots?.[lvl]?.used || 0;
  const newUsed = bubbleIdx <= currentUsed ? bubbleIdx - 1 : bubbleIdx;
  CombatState.updatePCSpellSlotsUsed(lvl, newUsed);
}

function showMissingComponentAlert(spellName: string, reason: string | null) {
  showCustomAlert(
    'Missing Component ⚠️',
    `Cannot cast <strong>${spellName}</strong>.<br /><br />${reason || 'Required expensive component is missing.'}<br /><span style="font-size:9px; color:var(--inkm);">Add stock in the <strong>🧪 Reagents</strong> tab first.</span>`
  );
}

/**
 * Casts a prepared spell, expending the matching slot and marking it as used.
 * Returns true if the cast succeeded, false if blocked (e.g. missing Alchemist Savant reagent).
 */
export function castPreparedSpell(pc: Combatant, prepId: string): boolean {
  // Alchemist Savant-only cast-time reagent check (PHB p. 174: components expended on cast, never on prepare).
  // Completely bypassed for all other spellcasting classes.
  if (isAlchemistSavant(pc)) {
    const preCheckPrep = pc.preparedSpells?.find((s: PreparedSpell) => s.id === prepId);
    if (preCheckPrep && !preCheckPrep.isUsed) {
      const spKey = preCheckPrep.spellKey || '';
      const sp = findSpell(pc, spKey);
      const avail = checkSpellComponentAvailability(pc, spKey, sp);
      if (!avail.ready) {
        showMissingComponentAlert(sp?.name || spKey, avail.missingReason);
        return false;
      }
    }
  }

  let castPrep: PreparedSpell | null = null;
  CombatState.updatePCBatch((freshPc: Combatant) => {
    const p = freshPc.preparedSpells?.find((s: PreparedSpell) => s.id === prepId);
    if (p && !p.isUsed) {
      if (isAlchemistSavant(freshPc)) {
        const res = consumeSpellReagents(freshPc, p.spellKey || '');
        if (!res.ok) return;
        if (res.consumed.length > 0) {
          p.consumedReagentIds = res.consumed.map((r) => r.id);
        }
      }
      p.isUsed = true;
      castPrep = JSON.parse(JSON.stringify(p)) as PreparedSpell;

      if (!p.isDomain) {
        const spell = findSpell(freshPc, p.spellKey || '');
        const metamagicAdjustment = (p.metamagic || []).reduce(
          (sum: number, fId: string) => sum + (METAMAGIC_COSTS[fId] || 0),
          0
        );
        const finalLevel =
          p.preparedLevel !== undefined
            ? p.preparedLevel
            : spell
            ? (spell.level ?? 0) + metamagicAdjustment
            : undefined;
        if (finalLevel !== undefined && freshPc.spellSlots?.[finalLevel]) {
          freshPc.spellSlots[finalLevel].used = Math.min(
            freshPc.spellSlots[finalLevel].max || 0,
            (freshPc.spellSlots[finalLevel].used || 0) + 1
          );
        }
      }
    }
  });

  if (castPrep) {
    const resolvedPrep: PreparedSpell = castPrep;
    const spellKey = resolvedPrep.spellKey || '';
    const spell = findSpell(pc, spellKey);
    if (spell) {
      let bestCL = 0;
      if (Array.isArray(pc.classes)) {
         pc.classes.forEach((cls: CharClass) => {
            const classMatch = (spell.classLevels || []).find((c: { class: string; level: number }) => c.class === cls.classType);
            const isDomainSpell = cls.classType === 'cleric' && isDomainSpellForPC(spell.id || spellKey, pc);
            if (classMatch || isDomainSpell) {
               const cl = CombatRules.getEffectiveCasterLevel(pc, cls.classType, spell);
               if (cl > bestCL) bestCL = cl;
            }
         });
      }

      if (Array.isArray(spell.effects) && spell.effects.length > 0) {
        showCastSuccessDialog(pc, spell, spellKey, resolvedPrep.metamagic || [], () => {});
      } else {
        showCustomAlert(
          'Spell Cast! ✨',
          `<div style="font-family:var(--font-body); font-size:10px; text-align:left; color:var(--ink); line-height:1.35;">
            <div style="border-bottom: 0.5px solid var(--pb); padding-bottom: 2px; margin-bottom: 4px; font-weight: bold; text-align: center; font-family:var(--font-title); color: var(--red); font-size: 11px;">
              ${pc.name} casts: ${spell.name}!
            </div>
            • <strong>School:</strong> ${spell.school}<br>
            • <strong>Level:</strong> Level ${spell.level}<br>
            • <strong>Caster Level:</strong> ${bestCL > 0 ? bestCL : '—'}<br>
            • <strong>Range:</strong> ${spell.range || 'Touch'}<br>
            • <strong>Saving Throw:</strong> ${spell.savingThrow || 'None'}<br>
          </div>`
        );
      }
    }
  }
  return Boolean(castPrep);
}

/**
 * Restores an expended prepared spell (undo cast), refunding any consumed Alchemist Savant reagents.
 */
export function restorePreparedSpell(prepId: string, lvl: number) {
  CombatState.updatePCBatch((freshPc: Combatant) => {
    const p = freshPc.preparedSpells?.find((s: PreparedSpell) => s.id === prepId);
    if (p && p.isUsed) {
      p.isUsed = false;
      if (freshPc.spellSlots?.[lvl] && (freshPc.spellSlots[lvl].used || 0) > 0) {
        freshPc.spellSlots[lvl].used = Math.max(0, (freshPc.spellSlots[lvl].used || 0) - 1);
      }
      if (Array.isArray(p.consumedReagentIds) && p.consumedReagentIds.length > 0 && freshPc.alchemistComponents) {
        if (!freshPc.alchemistComponents.reagentStock) {
          freshPc.alchemistComponents.reagentStock = {};
        }
        p.consumedReagentIds.forEach((reagentId) => {
          const cur = Number(freshPc.alchemistComponents!.reagentStock![reagentId]) || 0;
          freshPc.alchemistComponents!.reagentStock![reagentId] = cur + 1;
        });
        delete p.consumedReagentIds;
      }
    }
  });
}

/**
 * Removes a spell from prepared slots.
 */
export function unprepareSpell(prepId: string) {
  CombatState.updatePCBatch((freshPc: Combatant) => {
    const prep = freshPc.preparedSpells?.find((s: PreparedSpell) => s.id === prepId);
    if (prep) {
      if (prep.isUsed && !prep.isDomain) {
        const spell = findSpell(freshPc, prep.spellKey || '');
        const metamagicAdjustment = (prep.metamagic || []).reduce(
          (sum: number, fId: string) => sum + (METAMAGIC_COSTS[fId] || 0),
          0
        );
        const slotLvl =
          prep.preparedLevel !== undefined
            ? prep.preparedLevel
            : spell
            ? (spell.level ?? 0) + metamagicAdjustment
            : undefined;
        if (slotLvl !== undefined && freshPc.spellSlots?.[slotLvl]) {
          freshPc.spellSlots[slotLvl].used = Math.max(0, (freshPc.spellSlots[slotLvl].used || 0) - 1);
        }
      }
      freshPc.preparedSpells = (freshPc.preparedSpells || []).filter((s: PreparedSpell) => s.id !== prepId);
    }
  });
}

/**
 * Casts a spontaneous spell using slot choice modal.
 */
export function castSpontaneousSpell(pc: Combatant, spellKey: string) {
  if (isAlchemistSavant(pc)) {
    const sp = findSpell(pc, spellKey);
    const avail = checkSpellComponentAvailability(pc, spellKey, sp);
    if (!avail.ready) {
      showMissingComponentAlert(sp?.name || spellKey, avail.missingReason);
      return;
    }
  }
  showCastSpontaneousSpellDialog(pc, spellKey, () => {
    if (isAlchemistSavant(pc)) {
      CombatState.updatePCBatch((freshPc: Combatant) => {
        consumeSpellReagents(freshPc, spellKey);
      });
    }
  });
}

/**
 * Opens inline dialog to prepare a spell into a slot.
 */
export function openPrepareSlotDialog(pc: Combatant, defaultLevel?: number, onOpenCompendium?: () => void) {
  const learnedSet = new Set<string>(Array.isArray(pc.learnedSpells) ? pc.learnedSpells : []);
  
  if (Array.isArray(pc.classes) && pc.classes.some((c: CharClass) => c.classType === 'cleric')) {
    const domains = getPCDomains(pc);
    domains.forEach((dKey: string) => {
      const domain = getDomain(dKey);
      if (domain && domain.spells) {
        Object.values(domain.spells).forEach((sKey) => learnedSet.add(String(sKey)));
      }
    });
  }
  
  const learned = Array.from(learnedSet);
  if (learned.length === 0) {
    showCustomConfirm(
      'Empty Spellbook',
      'You have not learned any spells yet. Would you like to open the Compendium to add spells to your spellbook?',
      () => onOpenCompendium?.()
    );
    return;
  }

  let candidateKey = learned[0];
  if (defaultLevel !== undefined) {
    const match = learned.find((k: string) => {
      const sp = findSpell(pc, k);
      if (!sp) return false;
      const spLvl = SpellSlotCalculator.getAdjustedSpellLevel(sp, [], pc);
      return spLvl === defaultLevel;
    });
    if (match) {
      candidateKey = match;
    } else {
      const lowerMatch = learned.find((k: string) => {
        const sp = findSpell(pc, k);
        if (!sp) return false;
        const spLvl = SpellSlotCalculator.getAdjustedSpellLevel(sp, [], pc);
        return spLvl <= defaultLevel;
      });
      if (lowerMatch) candidateKey = lowerMatch;
    }
  }

  showPrepareSpellDialog(pc, candidateKey, () => {});
}

/**
 * Template management actions.
 */
export function saveCurrentTemplate(pc: Combatant) {
  const preps = pc.preparedSpells || [];
  if (preps.length === 0) {
    showCustomAlert('No Spells', 'Prepare spells first to save them as a template.');
    return;
  }

  showCustomPrompt(
    'Save Template 💾',
    'Please enter a name for your spell template:',
    'e.g. Combat Setup',
    'Save',
    (name: string) => {
      if (!name) return;
      CombatState.updatePCBatch((freshPc: Combatant) => {
        if (!freshPc.spellTemplates) freshPc.spellTemplates = {};
        freshPc.spellTemplates[name] = JSON.parse(JSON.stringify(freshPc.preparedSpells || []));
      });
      showCustomAlert('Saved', `Template "${name}" has been saved.`, 'OK', '✨');
    }
  );
}

export function loadTemplate(name: string) {
  if (!name) return;
  CombatState.updatePCBatch((freshPc: Combatant) => {
    const template = freshPc.spellTemplates?.[name];
    if (template) {
      freshPc.preparedSpells = JSON.parse(JSON.stringify(template));
      for (let lvl = 0; lvl <= 9; lvl++) {
        if (freshPc.spellSlots?.[lvl]) {
          freshPc.spellSlots[lvl].used = 0;
        }
      }
    }
  });
}

export function deleteTemplate(name: string) {
  showCustomConfirm('Delete Template?', `Delete template "${name}"?`, () => {
    CombatState.updatePCBatch((freshPc: Combatant) => {
      if (freshPc.spellTemplates?.[name]) {
        delete freshPc.spellTemplates[name];
      }
    });
  });
}

/**
 * Shared New Day / Rest reset flow for both Desktop and Mobile Spell views.
 * Restores spell slots, resets daily class features, and re-injects Cleric domain spells.
 */
export function triggerNewDaySpellReset(
  pc: Combatant,
  hasPrepared: boolean,
  onComplete?: () => void
) {
  const performNewDayReset = (templateChoice = 'keep') => {
    CombatState.updatePCBatch((freshPc: Combatant) => {
      if (templateChoice === 'empty') {
        freshPc.preparedSpells = [];
      } else if (templateChoice !== 'keep') {
        for (let lvl = 0; lvl <= 9; lvl++) {
          if (freshPc.spellSlots?.[lvl]) {
            freshPc.spellSlots[lvl].used = 0;
          }
        }
        const template = pc.spellTemplates?.[templateChoice];
        if (template) {
          freshPc.preparedSpells = JSON.parse(JSON.stringify(template));
        }
      } else if (Array.isArray(freshPc.preparedSpells)) {
        freshPc.preparedSpells.forEach((p: PreparedSpell) => {
          p.isUsed = false;
        });
      }

      for (let lvl = 0; lvl <= 9; lvl++) {
        if (freshPc.spellSlots?.[lvl]) {
          freshPc.spellSlots[lvl].used = 0;
        }
      }

      if (Array.isArray(freshPc.preparedSpells)) {
        freshPc.preparedSpells = freshPc.preparedSpells.filter((p: PreparedSpell) => !p.isDomain);
      } else {
        freshPc.preparedSpells = [];
      }

      const isCleric =
        Array.isArray(freshPc.classes) &&
        freshPc.classes.some((c: CharClass) => c.classType === 'cleric');
      if (isCleric) {
        const domains = getPCDomains(freshPc);
        domains.forEach((domId: string) => {
          const dom = getDomain(domId);
          if (dom && dom.spells) {
            const clericMaxLvl = getMaxSpellLevel(
              'cleric',
              getEffectiveCasterLevel(freshPc, 'cleric')
            );
            for (const [lvlStr, spellKey] of Object.entries(dom.spells)) {
              const spLvl = Number(lvlStr);
              if (spLvl <= clericMaxLvl) {
                freshPc.preparedSpells = freshPc.preparedSpells || [];
                freshPc.preparedSpells.push({
                  id: `prep_dom_${domId}_${spLvl}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                  spellKey,
                  preparedLevel: spLvl,
                  metamagic: [],
                  isSpecialist: false,
                  isDomain: true,
                  isUsed: false,
                });
              }
            }
          }
        });
      }
    });

    CombatState.resetDailyResources();
    onComplete?.();
  };

  if (hasPrepared) {
    showNewDayTemplateDialog(pc, pc.spellTemplates || {}, (choice: string) => {
      performNewDayReset(choice);
    });
  } else {
    showCustomConfirm(
      'A New Day! 🌅',
      'Would you like to restore all spent spell slots and daily class features and begin a new day?',
      () => {
        performNewDayReset('keep');
      }
    );
  }
}
