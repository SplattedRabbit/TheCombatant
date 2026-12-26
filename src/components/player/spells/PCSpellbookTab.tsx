/**
 * @module    PCSpellbookTab
 * @summary   Renders the left column of the spells tab: spell slots, ASF warnings and the spell library with prepare/cast actions.
 * @exports   PCSpellbookTab
 * @reads     pc.learnedSpells, pc.spellSlots, pc.classes, pc.preparedSpells, pc.wizardSpecialization, pc.customSpells
 * @stateOps  updatePCSpellSlotsUsed, updatePCBatch
 * @depends   React, @core/state.js, @core/spells.js, @core/rules/SpellSlotCalculator.js, @core/ui/components/dialogs.js
 */

import React, { useState } from 'react';
import { CombatState } from '@core/state.js';
import { CombatSpells, getSchoolLabel } from '@core/spells.js';
import { SafeNumberInput } from '../../shared/SafeNumberInput';
import {
  showCustomConfirm,
  showPrepareSpellDialog,
  showCastSpontaneousSpellDialog,
  showNewDayTemplateDialog,
  showSpellDetailsDialog,
} from '@core/ui/components/dialogs.js';
import { WizardSpecializationDialog } from '../../dialogs/BaseDialogs';
import { getDomain, getMaxSpellLevel, getEffectiveCasterLevel, getPCDomains } from '@core/rules.js';
import { generateUUID } from '../../../utils/uuid';
import type { Armor, CharClass, Combatant, PreparedSpell, SpellDefinition } from '../../../types/combat';

interface PCSpellbookTabProps {
  pc: Combatant;
}

export const findSpell = (pc: Partial<Combatant> | undefined, key: string): SpellDefinition | null => {
  if (CombatSpells.REGISTRY?.[key]) {
    return CombatSpells.REGISTRY[key];
  }
  if (pc && Array.isArray(pc.customSpells)) {
    const found = pc.customSpells.find((s: SpellDefinition) => s.id === key || s.name === key);
    if (found) return found;
  }
  return null;
};

export const PCSpellbookTab: React.FC<PCSpellbookTabProps> = ({ pc }) => {
  const hasClasses = Array.isArray(pc.classes) && pc.classes.length > 0;
  const activeCasters = hasClasses ? pc.classes.filter((c: CharClass) => [
    'cleric', 'wizard', 'sorcerer', 'bard', 'druid', 'paladin', 'ranger',
    'duskblade', 'beguiler'
  ].includes(c.classType)) : [];
  
  const hasPrepared = activeCasters.some((c: CharClass) => ['wizard', 'cleric', 'druid', 'paladin', 'ranger', 'duskblade'].includes(c.classType));
  const hasSpontaneous = activeCasters.some((c: CharClass) => ['sorcerer', 'bard', 'beguiler'].includes(c.classType));
  const hasCantrips = !hasClasses || pc.classes.some((c: CharClass) => ['cleric', 'wizard', 'sorcerer', 'bard', 'druid'].includes(c.classType));

  const minLvl = hasCantrips ? 0 : 1;
  let maxLvl = 9;
  if (activeCasters.length === 1 && ['paladin', 'ranger'].includes(activeCasters[0].classType)) {
    maxLvl = 4;
  }
  if (activeCasters.length === 1 && activeCasters[0].classType === 'bard') {
    maxLvl = 6;
  }
  if (activeCasters.length === 1 && ['duskblade', 'beguiler'].includes(activeCasters[0].classType)) {
    maxLvl = 5;
  }

  const levelsToRender = [];
  for (let i = minLvl; i <= maxLvl; i++) levelsToRender.push(i);

  // Calculate Arcane Spell Failure (ASF)
  let totalASF = 0;
  const isWizardOrSorcerer = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'wizard' || c.classType === 'sorcerer');
  const isBard = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'bard');

  if (isWizardOrSorcerer || isBard) {
    const equippedArmor = Array.isArray(pc.armors) ? pc.armors.find((a: Armor) => a.isEquipped && !a.isShield) : null;
    const equippedShield = Array.isArray(pc.armors) ? pc.armors.find((a: Armor) => a.isEquipped && a.isShield) : null;

    if (isWizardOrSorcerer) {
      if (equippedArmor) totalASF += Number(equippedArmor.spellFailure ?? 0);
      if (equippedShield) totalASF += Number(equippedShield.spellFailure ?? 0);
    } else if (isBard) {
      if (equippedArmor && (equippedArmor.speedCategory === 'medium' || equippedArmor.speedCategory === 'heavy')) {
        totalASF += Number(equippedArmor.spellFailure ?? 0);
      }
      if (equippedShield) {
        totalASF += Number(equippedShield.spellFailure ?? 0);
      }
    }
  }

  const handleSpellBubbleClick = (lvl: number, idx: number) => {
    const currentUsed = pc.spellSlots?.[lvl]?.used || 0;
    const newUsed = idx <= currentUsed ? idx - 1 : idx;
    CombatState.updatePCSpellSlotsUsed(lvl, newUsed);
  };

  const handleRemoveSpell = (key: string) => {
    CombatState.updatePCBatch((freshPc: Combatant) => {
      if (Array.isArray(freshPc.learnedSpells)) {
        freshPc.learnedSpells = freshPc.learnedSpells.filter((k: string) => k !== key);
      }
    });
  };

  const handlePrepareSpell = (key: string) => {
    showPrepareSpellDialog(pc, key, () => {});
  };

  const handleCastSpontaneous = (key: string) => {
    showCastSpontaneousSpellDialog(pc, key, () => {});
  };

  const handleSpellDetails = (spell: SpellDefinition, key: string) => {
    showSpellDetailsDialog(spell, key, pc);
  };

  const handleNewDayReset = () => {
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
          const template = freshPc.spellTemplates?.[templateChoice];
          if (template) {
            freshPc.preparedSpells = JSON.parse(JSON.stringify(template));
          }
        } else {
          // Keep spells, but clear used status
          if (Array.isArray(freshPc.preparedSpells)) {
            freshPc.preparedSpells.forEach((p: PreparedSpell) => {
              p.isUsed = false;
            });
          }
        }

        // Reset all slot bubble usages
        for (let lvl = 0; lvl <= 9; lvl++) {
          if (freshPc.spellSlots?.[lvl]) {
            freshPc.spellSlots[lvl].used = 0;
          }
        }

        // Re-inject Domain spells
        if (Array.isArray(freshPc.preparedSpells)) {
          freshPc.preparedSpells = freshPc.preparedSpells.filter((p: PreparedSpell) => !p.isDomain);
        } else {
          freshPc.preparedSpells = [];
        }

        const isCleric = Array.isArray(freshPc.classes) && freshPc.classes.some((c: CharClass) => c.classType === 'cleric');
        if (isCleric) {
          const domains = getPCDomains(freshPc);
          domains.forEach((domId: string) => {
            const dom = getDomain(domId);
            if (dom && dom.spells) {
              const clericMaxLvl = getMaxSpellLevel('cleric', getEffectiveCasterLevel(freshPc, 'cleric'));
              for (const [lvlStr, spellKey] of Object.entries(dom.spells)) {
                const spLvl = Number(lvlStr);
                if (spLvl <= clericMaxLvl) {
                  freshPc.preparedSpells = freshPc.preparedSpells || [];
                  freshPc.preparedSpells.push({
                    id: `prep_dom_${domId}_${spLvl}_${generateUUID()}`,
                    spellKey,
                    preparedLevel: spLvl,
                    metamagic: [],
                    isSpecialist: false,
                    isDomain: true,
                    isUsed: false
                  });
                }
              }
            }
          });
        }
      });

      CombatState.resetDailyResources();
    };

    if (hasPrepared) {
      showNewDayTemplateDialog(pc, pc.spellTemplates || {}, (choice: string) => {
        performNewDayReset(choice);
      });
    } else {
      showCustomConfirm(
        "A new day! 🌅",
        "Do you want to restore all expended spell slots and daily class abilities and start a new day?",
        () => { performNewDayReset('keep'); }
      );
    }
  };

  const isWizard = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'wizard');
  const isCleric = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'cleric');

  const learnedSpellsSet = new Set<string>(Array.isArray(pc.learnedSpells) ? pc.learnedSpells : []);
  
  if (isCleric) {
    const domains = getPCDomains(pc);
    domains.forEach((dKey: string) => {
      const domain = getDomain(dKey);
      if (domain) {
        Object.values(domain.spells).forEach((sKey) => learnedSpellsSet.add(String(sKey)));
      }
    });
  }

  const sortedSpells = Array.from(learnedSpellsSet)
    .map((key: string) => {
      const spell = findSpell(pc, key);
      return spell ? { ...spell, id: key } : null;
    })
    .filter((s): s is SpellDefinition & { id: string } => s !== null);

  sortedSpells.sort((a, b) => {
    if ((a.level ?? 0) !== (b.level ?? 0)) return (a.level ?? 0) - (b.level ?? 0);
    const nameA = a.name || '';
    const nameB = b.name || '';
    return nameA.localeCompare(nameB);
  });

  const groupedSpells: Record<number, (SpellDefinition & { id: string })[]> = {};
  sortedSpells.forEach(s => {
    const lvl = s.level ?? 0;
    if (!groupedSpells[lvl]) groupedSpells[lvl] = [];
    groupedSpells[lvl].push(s);
  });

  const [isSpecDialogOpen, setIsSpecDialogOpen] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {totalASF > 0 && (
        <div style={{ background: 'rgba(139, 26, 26, 0.08)', border: '0.5px solid var(--red)', borderRadius: '3px', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-title)', fontSize: '9px', color: 'var(--red)', fontWeight: 'bold' }}>
          <span>⚠️ Arcane Spell Failure: {totalASF}% chance of failure for arcane spells</span>
        </div>
      )}

      {/* Wizard Arcane Specialization Banner */}
      {isWizard && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '6px 10px',
            background: 'linear-gradient(90deg, rgba(200, 169, 110, 0.18), rgba(200, 169, 110, 0.06))',
            border: '1px solid var(--pb)',
            borderRadius: '4px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <span style={{ fontSize: '15px' }}>🎭</span>
            <div>
              <div style={{ fontSize: '10.5px', fontWeight: 'bold', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
                {pc.wizardSpecialization && pc.wizardSpecialization !== 'none'
                  ? `Specialist: ${getSchoolLabel(pc.wizardSpecialization)}`
                  : 'Arcane School: Universalist (Generalist)'}
              </div>
              <div style={{ fontSize: '9px', color: 'var(--inkm)' }}>
                {pc.wizardSpecialization && pc.wizardSpecialization !== 'none' ? (
                  <>
                    <span style={{ color: '#2e7d32', fontWeight: 600 }}>+1 Specialty Slot / Level</span>
                    {[pc.wizardProhibited1, pc.wizardProhibited2].filter(Boolean).length > 0 && (
                      <span style={{ marginLeft: '6px', color: 'var(--red)' }}>
                        • Banned: {[pc.wizardProhibited1, pc.wizardProhibited2].filter((code): code is string => Boolean(code)).map(getSchoolLabel).join(', ')}
                      </span>
                    )}
                  </>
                ) : (
                  'Full access to all magic schools • No prohibited schools'
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSpecDialogOpen(true)}
            className="btn"
            style={{
              fontSize: '9px',
              padding: '2px 8px',
              height: '22px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontWeight: 'bold',
              fontFamily: 'var(--font-title)',
              cursor: 'pointer',
              border: '1px solid var(--pb)',
              background: 'rgba(200, 169, 110, 0.15)',
              color: 'var(--ink)',
            }}
            title="Configure Wizard Specialization & Prohibited Schools"
          >
            <span>⚙️</span> {pc.wizardSpecialization && pc.wizardSpecialization !== 'none' ? 'Change School' : 'Specialize'}
          </button>
        </div>
      )}

      {/* Unified Spell Slots Grid */}
      <div style={{ background: 'rgba(200, 169, 110, 0.08)', border: '0.5px solid var(--pb)', borderRadius: '2px', padding: '4px 6px' }}>
        <div style={{ fontFamily: 'var(--font-title)', fontSize: '9px', color: 'var(--red)', paddingBottom: '2px', borderBottom: '0.5px solid rgba(200,169,110,0.2)', marginBottom: '3px', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>🔮 Spell Slots &amp; Daily Allowances</span>
          <button
            onClick={handleNewDayReset}
            className="btn btn-new-day"
            style={{ fontSize: '7.5px', padding: '1px 4px', height: '14px', lineHeight: 1, fontWeight: 'bold', fontFamily: 'var(--font-title)' }}
          >
            🌅 Daily Reset
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 8px' }}>
          {levelsToRender.map(spellLvl => {
            const max = pc.spellSlots?.[spellLvl]?.max || 0;
            const used = pc.spellSlots?.[spellLvl]?.used || 0;
            
            const bubbles = [];
            for (let i = 1; i <= max; i++) {
              const spent = i <= used;
              bubbles.push(
                <span
                  key={i}
                  onClick={() => handleSpellBubbleClick(spellLvl, i)}
                  className={`spell-bubble use-icon use-icon-spell ${spent ? 'used' : ''}`}
                  style={{ cursor: 'pointer', opacity: spent ? 0.4 : 1, filter: spent ? 'grayscale(80%)' : undefined }}
                  title={spent ? 'Used (Release)' : 'Available (Expend)'}
                >
                  🔮
                </span>
              );
            }

            const isCleric = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'cleric');
            const hasDomainSlot = isCleric && spellLvl >= 1;

            return (
              <div key={spellLvl} style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '9px', lineHeight: 1 }}>
                <span style={{ fontWeight: 600, minWidth: '40px' }} title={hasDomainSlot ? 'Includes 1 Domain Spell Slot' : undefined}>
                  Level {spellLvl}{hasDomainSlot ? <span style={{ color: '#8b1a1a', fontSize: '7.5px', marginLeft: '1px' }}>+D</span> : ''}:
                </span>
                <SafeNumberInput
                  min={0}
                  fallback={0}
                  value={max}
                  readOnly={!!hasClasses}
                  onValueChange={(val) => !hasClasses && CombatState.updatePCSpellSlotsMax(spellLvl, val)}
                  className="cinput max-slots-inp"
                  style={{ width: '16px', fontSize: '8px', padding: 0, textAlign: 'center', height: '12px', borderRadius: '1px', border: '0.5px solid var(--pb)', outline: 'none', marginRight: '1px', ...(hasClasses ? { background: 'rgba(0,0,0,0.04)', color: 'var(--inkl)', cursor: 'not-allowed' } : {}) }}
                  tabIndex={hasClasses ? -1 : undefined}
                />
                <div style={{ display: 'flex', gap: '1px', flexWrap: 'nowrap' }}>
                  {bubbles.length > 0 ? bubbles : <span style={{ fontSize: '8px', color: 'var(--inkl)' }}>✕</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Area B: Known Spells Library */}
      <div>
        <div style={{ fontFamily: 'var(--font-title)', fontSize: '9px', color: 'var(--red)', paddingBottom: '2px', borderBottom: '0.5px solid rgba(200,169,110,0.2)', marginBottom: '5px', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>📖 Spell Library ({sortedSpells.length} Learned)</span>
          {isWizard && (
            <span style={{ fontSize: '7.5px', color: '#2e7d32', fontWeight: 'normal' }}>
              (Unlimited Scribing)
            </span>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '250px', overflowY: 'auto', paddingRight: '2px' }}>
          {sortedSpells.length === 0 ? (
            <div style={{ fontSize: '9px', color: 'var(--inkl)', fontStyle: 'italic', textAlign: 'center', padding: '35px 10px', background: 'rgba(0,0,0,0.02)', border: '0.5px dashed var(--pb)', borderRadius: '2px' }}>
              Your spellbook is empty.<br />
              <span style={{ fontSize: '8px', marginTop: '3px', display: 'block' }}>Switch to the <strong>Spell Compendium</strong> to add spells!</span>
            </div>
          ) : (
            Object.keys(groupedSpells).map(lvlKey => {
              const lvl = parseInt(lvlKey);
              const levelSpells = groupedSpells[lvl];

              return (
                <div key={lvl} style={{ marginBottom: '2px' }}>
                  <div style={{ fontFamily: 'var(--font-title)', fontSize: '9px', color: 'var(--inkl)', borderBottom: '0.5px dashed rgba(200, 169, 110, 0.4)', paddingBottom: '1px', fontWeight: 'bold', marginBottom: '4px', letterSpacing: '0.5px' }}>
                    Level {lvl}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3.5px' }}>
                    {levelSpells.map(s => (
                      <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.3)', border: '0.5px solid rgba(200, 169, 110, 0.25)', borderRadius: '2px', padding: '3px 5px', fontSize: '9px' }}>
                        <span
                          onClick={() => handleSpellDetails(s, s.id)}
                          style={{ fontWeight: 600, cursor: 'pointer', color: 'var(--red)', fontFamily: 'var(--font-body)', fontSize: '10px', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: '4px' }}
                          title={`${s.name} (${s.school})`}
                        >
                          📜 {s.name} <span style={{ fontSize: '8px', fontWeight: 'normal', color: 'var(--inkl)', fontStyle: 'italic' }}>({s.school})</span>
                        </span>
                        <div style={{ display: 'flex', gap: '3px', alignItems: 'center', flexShrink: 0, position: 'relative', zIndex: 1 }}>
                          {hasPrepared && (
                            <button
                              onClick={() => handlePrepareSpell(s.id)}
                              className="btn"
                              style={{ fontSize: '8px', padding: '1px 5px', cursor: 'pointer', borderRadius: '2.5px', borderColor: 'var(--pb)', color: 'var(--ink)', fontWeight: 'bold' }}
                            >
                              Prepare
                            </button>
                          )}
                          {hasSpontaneous && (
                            <button
                              onClick={() => handleCastSpontaneous(s.id)}
                              className="btn"
                              style={{ fontSize: '8px', padding: '1px 5px', cursor: 'pointer', borderRadius: '2.5px', background: 'rgba(139,26,26,0.1)', borderColor: 'var(--red)', color: 'var(--red)', fontWeight: 'bold' }}
                            >
                              Cast
                            </button>
                          )}
                          <button
                            onClick={() => handleRemoveSpell(s.id)}
                            className="btn"
                            style={{ fontSize: '8px', padding: '1px 4px', borderColor: 'transparent', color: 'var(--inkl)', cursor: 'pointer' }}
                            title="Remove from spellbook"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {isWizard && (
        <WizardSpecializationDialog
          pc={pc}
          isOpen={isSpecDialogOpen}
          onClose={() => setIsSpecDialogOpen(false)}
        />
      )}
    </div>
  );
};
