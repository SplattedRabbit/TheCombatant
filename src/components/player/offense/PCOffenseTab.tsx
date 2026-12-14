/**
 * @module    PCOffenseTab
 * @summary   The Tactical Combat Action Hub: Renders active weapon loadout, tactile combat sliders, class powers, Diablo 2 style potion belt, and weapon arsenal.
 * @exports   PCOffenseTab
 * @reads     pc.weapons, pc.armor, pc.activeShape, pc.feats, pc.bab, pc.str, pc.dex, pc.isTotalDefense, pc.isSmiteActive, pc.isFavoredEnemyActive, pc.isSneakAttacking, pc.autoAC
 * @stateOps  togglePCWeaponEquip, togglePCArmorEquip, updatePCWeapon, deletePCWeapon, addPCWeapon, setPCAutoAC, updatePCBatch, consumeSmiteEvilCharge
 * @depends   React, @core/state.js, @core/rules/AttackEngine.js, @core/models/Weapon.js, src/components/shared/BaseCard, ActiveEquipmentSlots, TacticalModifiersCard, ClassCombatAbilitiesCard, TacticalBeltCard, WeaponStashCard
 */

import React, { useState } from 'react';
import { CombatState } from '@core/state.js';
import { WeaponRegistry } from '@core/models/Weapon.js';
import { Armor, isShieldItem } from '@core/models/model-core.js';
import { BaseCard } from '../../shared/BaseCard';
import { showCustomConfirm, showAttackChoiceDialog, showDamageChoiceDialog } from '@core/ui/components/dialogs.js';

import { ActiveEquipmentSlots } from './ActiveEquipmentSlots';
import { TacticalModifiersCard } from './TacticalModifiersCard';
import { ClassCombatAbilitiesCard } from './ClassCombatAbilitiesCard';
import { TacticalBeltCard } from './TacticalBeltCard';
import { WeaponEditorModal } from '../../dialogs/modals/WeaponEditorModal';
import { ArsenalStashPanel } from './ArsenalStashPanel';
import { DoubleWeaponModal } from './DoubleWeaponModal';
import { ArmorEditorModal } from '../../dialogs/modals/ArmorEditorModal';
import { usePC } from '../../../context/PCContext';
import type { Armor as ArmorType, CharClass, Combatant, Feat, Weapon } from '../../../types/combat';
import type { AttackDialogOptions } from '../../dialogs/AttackChoiceDialog';

type OffensePC = Combatant & {
  getEquippedArmor?: () => ArmorType | null;
  _smiteChargedForDamage?: boolean;
};

const getEquippedArmorFallback = (pc: OffensePC): ArmorType | null => {
  if (typeof pc.getEquippedArmor === 'function') return pc.getEquippedArmor();
  if (Array.isArray(pc.armors)) {
    return pc.armors.find((a: ArmorType) => a.isEquipped && !isShieldItem(a)) || null;
  }
  return null;
};

export const PCOffenseTab: React.FC = () => {
  const pc = usePC() as OffensePC;
  const [expandedWeaponIds, setExpandedWeaponIds] = useState<Record<string, boolean>>({});
  const [doubleWeaponIdx, setDoubleWeaponIdx] = useState<number | null>(null);
  const [weaponSearchQuery, setWeaponSearchQuery] = useState('');
  const [isCreatingWeapon, setIsCreatingWeapon] = useState(false);
  const [arsenalTab, setArsenalTab] = useState<'weapons' | 'armors'>('weapons');
  const [armorSearchQuery, setArmorSearchQuery] = useState('');
  const [isCreatingArmor, setIsCreatingArmor] = useState(false);

  const formatMod = (val: number) => (val >= 0 ? `+${val}` : `${val}`);
  const babVal = typeof pc.bab === 'number' ? pc.bab : (typeof pc.bab?.getValue === 'function' ? pc.bab.getValue() : 0);

  // Filter equipped weapons
  const equippedWeapons = Array.isArray(pc.weapons) ? pc.weapons.filter((w: Weapon) => w.isEquipped) : [];
  const mainHandWeapon = equippedWeapons.find((w: Weapon) => w.hand === 'main') || equippedWeapons.find((w: Weapon) => w.hand !== 'off') || null;
  let offHandWeapon = equippedWeapons.find((w: Weapon) => w.hand === 'off' || w.grip === 'sec') || null;
  let isDoubleWielded = false;
  if (mainHandWeapon && mainHandWeapon.isDoubleWielded) {
    offHandWeapon = mainHandWeapon;
    isDoubleWielded = true;
  }
  
  const equippedShield = Array.isArray(pc.armors) ? pc.armors.find((a: ArmorType) => a.isEquipped && isShieldItem(a)) || null : null;

  // Rarity style helper
  const getRarityStyle = (enhancement: number) => {
    if (enhancement >= 5) {
      return { border: '1px solid #ff00ff', background: 'rgba(255, 0, 255, 0.04)', boxShadow: '0 0 8px rgba(255, 0, 255, 0.15)', glowClass: 'rarity-epic' };
    }
    if (enhancement >= 3) {
      return { border: '1px solid #00c0ff', background: 'rgba(0, 192, 255, 0.04)', boxShadow: '0 0 6px rgba(0, 192, 255, 0.1)', glowClass: 'rarity-rare' };
    }
    if (enhancement >= 1) {
      return { border: '1px solid #c8a96e', background: 'rgba(200, 169, 110, 0.06)', boxShadow: 'none', glowClass: 'rarity-uncommon' };
    }
    return { border: '0.5px solid var(--pb)', background: 'transparent', boxShadow: 'none', glowClass: '' };
  };

  const handleWeaponEquipToggle = (idx: number, w: Weapon) => {
    if (w.isEquipped) {
      CombatState.togglePCWeaponEquip(idx);
      return;
    }
    
    // Warning for off-hand weapon without TWF
    if (w.hand === 'off') {
      const hasTWF = pc.feats && (
        pc.feats.some((f: string | Feat) => (typeof f === 'string' ? f === 'two_weapon_fighting' || f === 'zwei_waffen_kampf' : f.id === 'two_weapon_fighting' || f.id === 'zwei_waffen_kampf')) ||
        (() => {
          const armor = getEquippedArmorFallback(pc);
          const speedCategory = armor ? armor.speedCategory : '';
          const isWearingMediumOrHeavy = speedCategory === 'medium' || speedCategory === 'heavy';
          if (!isWearingMediumOrHeavy) {
            const rangerClass = Array.isArray(pc.classes) && pc.classes.find((c: CharClass) => c.classType === 'ranger');
            const rangerLvl = rangerClass ? rangerClass.level : 0;
            return rangerLvl >= 2 && pc.rangerCombatStyle === 'twoweapon';
          }
          return false;
        })()
      );
      if (!hasTWF) {
        showCustomConfirm(
          "No Two-Weapon Fighting",
          "Your character does not possess the 'Two-Weapon Fighting' feat. Wielding a weapon in your off-hand will result in severe penalties to attack rolls. Do you still wish to proceed?",
          () => {
            const def = WeaponRegistry[w.type || ''] || WeaponRegistry.longsword;
            if (def.isDouble) {
              setDoubleWeaponIdx(idx);
            } else {
              CombatState.togglePCWeaponEquip(idx);
            }
          }
        );
        return;
      }
    }

    const def = WeaponRegistry[w.type || ''] || WeaponRegistry.longsword;
    if (def.isDouble) {
      setDoubleWeaponIdx(idx);
      return;
    }
    CombatState.togglePCWeaponEquip(idx);
  };

  const handleHandSelectChange = (idx: number, val: string) => {
    const targetWeapon = pc.weapons[idx];
    if (!targetWeapon) return;
    
    const oldHand = targetWeapon.hand || 'main';
    if (oldHand === val) return;
    
    const otherWeapon = (pc.weapons || []).find((w: Weapon, i: number) => w.isEquipped && i !== idx && (w.hand === val || (val === 'main' && w.hand !== 'off')));
    const otherIdx = otherWeapon ? (pc.weapons || []).indexOf(otherWeapon) : null;
    
    CombatState.updatePCBatch((freshPC: Combatant) => {
      if (freshPC.weapons?.[idx]) freshPC.weapons[idx].hand = val;
      if (otherIdx !== null && otherIdx >= 0 && freshPC.weapons?.[otherIdx]) {
        freshPC.weapons[otherIdx].hand = oldHand;
      }
    });
  };

  // Roll Attack / Damage with Smite Evil auto-consumption and customOptions support
  const handleRollAttack = (w: Weapon | null, isOffhand = false, e: React.MouseEvent, customOptions: AttackDialogOptions & { smiteSource?: string; noSmite?: boolean } = {}) => {
    if (pc.isTotalDefense) return;
    const targetWeapon: Weapon = w || mainHandWeapon || { id: 'unarmed', name: 'Unarmed Strike', damage: '1w3', crit: '20 / x2', grip: '1h', enhancement: 0 };
    const isSmite = customOptions.smite || (pc.isSmiteActive && !customOptions.noSmite);
    if (isSmite) {
      const res = CombatState.consumeSmiteEvilCharge(customOptions.smiteSource);
      if (res && res.remaining === 0) {
        CombatState.updatePCField('isSmiteActive', false);
      }
      pc._smiteChargedForDamage = true;
    }
    const opts = {
      ...(isOffhand ? { isOffhandAttack: true } : {}),
      ...customOptions
    };
    showAttackChoiceDialog(pc, targetWeapon, e.nativeEvent, opts);
  };

  const handleRollDamage = (w: Weapon | null, isOffhand = false, e: React.MouseEvent, customOptions: AttackDialogOptions & { smiteSource?: string; noSmite?: boolean } = {}) => {
    if (pc.isTotalDefense) return;
    const targetWeapon: Weapon = w || mainHandWeapon || { id: 'unarmed', name: 'Unarmed Strike', damage: '1w3', crit: '20 / x2', grip: '1h', enhancement: 0 };
    const isSmite = customOptions.smite || (pc.isSmiteActive && !customOptions.noSmite);
    if (isSmite) {
      if (pc._smiteChargedForDamage) {
        delete pc._smiteChargedForDamage;
      } else {
        const res = CombatState.consumeSmiteEvilCharge(customOptions.smiteSource);
        if (res && res.remaining === 0) {
          CombatState.updatePCField('isSmiteActive', false);
        }
      }
    }
    const opts = {
      ...(isOffhand ? { isOffhandAttack: true } : {}),
      ...customOptions
    };
    showDamageChoiceDialog(pc, targetWeapon, e.nativeEvent, opts);
  };

  const handleDoubleWeaponOption = (isDouble: boolean) => {
    if (doubleWeaponIdx === null) return;
    CombatState.updatePCWeapon(doubleWeaponIdx, 'isDoubleWielded', isDouble);
    CombatState.togglePCWeaponEquip(doubleWeaponIdx);
    setDoubleWeaponIdx(null);
  };

  // Filtered weapons for stash
  const filteredWeapons = Array.isArray(pc.weapons) ? pc.weapons.filter((w: Weapon) => {
    if (!weaponSearchQuery) return true;
    return (w.name || '').toLowerCase().includes(weaponSearchQuery.toLowerCase()) ||
           (w.type || '').toLowerCase().includes(weaponSearchQuery.toLowerCase());
  }) : [];

  // Filtered armors & shields for stash
  const filteredArmors = Array.isArray(pc.armors) ? pc.armors.filter((a: ArmorType) => {
    if (!armorSearchQuery) return true;
    return (a.name || '').toLowerCase().includes(armorSearchQuery.toLowerCase()) ||
           String(a.type || '').toLowerCase().includes(armorSearchQuery.toLowerCase());
  }) : [];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', width: '100%', boxSizing: 'border-box' }}>
      
      {/* Left Column: Active Loadout, Tactical Modifiers & Class Powers */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        
        {/* 1. Active Equipment & Attacks */}
        <BaseCard title="⚔️ Active Loadout &amp; Attacks">
          <ActiveEquipmentSlots
            pc={pc}
            mainHandWeapon={mainHandWeapon}
            offHandWeapon={offHandWeapon}
            equippedShield={equippedShield}
            isDoubleWielded={isDoubleWielded}
            getRarityStyle={getRarityStyle}
            formatMod={formatMod}
            handleHandSelectChange={handleHandSelectChange}
            handleRollAttack={handleRollAttack}
            handleRollDamage={handleRollDamage}
            onOpenWeaponStash={() => setArsenalTab('weapons')}
            onOpenArmorStash={() => setArsenalTab('armors')}
          />
        </BaseCard>

        {/* 2. Tactical Modifiers & Stances (Power Attack, Combat Expertise Sliders) */}
        <TacticalModifiersCard pc={pc} babVal={babVal} />

        {/* 3. Dynamic Class Powers Hub (Smite Evil, Sneak Attack, Favored Enemy, Rage) */}
        <ClassCombatAbilitiesCard pc={pc} />


      </div>

      {/* Right Column: Diablo 2 Tactical Belt & Weapon Arsenal */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        
        {/* 1. Tactical Combat Belt (Quick Pouch) */}
        <TacticalBeltCard pc={pc} />

        {/* 2. Weapons & Armors Arsenal Stash */}
        <ArsenalStashPanel
          pc={pc}
          arsenalTab={arsenalTab}
          setArsenalTab={setArsenalTab}
          weaponSearchQuery={weaponSearchQuery}
          setWeaponSearchQuery={setWeaponSearchQuery}
          armorSearchQuery={armorSearchQuery}
          setArmorSearchQuery={setArmorSearchQuery}
          filteredWeapons={filteredWeapons}
          filteredArmors={filteredArmors}
          expandedWeaponIds={expandedWeaponIds}
          onToggleExpandWeapon={(id) => setExpandedWeaponIds(prev => ({ ...prev, [id]: !prev[id] }))}
          getRarityStyle={getRarityStyle}
          handleHandSelectChange={handleHandSelectChange}
          handleWeaponEquipToggle={handleWeaponEquipToggle}
          handleArmorEquipToggle={(idx) => CombatState.togglePCArmorEquip(idx)}
          onCreateWeapon={() => setIsCreatingWeapon(true)}
          onCreateArmor={() => setIsCreatingArmor(true)}
        />

        {/* 3. D&D 3.5e RAW Combat Quick-Rules Reference */}
        <BaseCard title="📜 D&amp;D 3.5e Combat Rules Reference">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '7.5px', fontFamily: 'var(--font-body)', lineHeight: 1.3, color: 'var(--ink)' }}>
            <div style={{ background: 'rgba(200, 169, 110, 0.03)', border: '0.5px solid rgba(200, 169, 110, 0.2)', borderRadius: '3px', padding: '4px 6px' }}>
              <div style={{ fontWeight: 'bold', color: 'var(--red)', fontFamily: 'var(--font-title)', fontSize: '8px', marginBottom: '2px' }}>
                ⚔️ Melee &amp; Grips
              </div>
              <ul style={{ margin: 0, paddingLeft: '10px' }}>
                <li><strong>2-Hand (2H):</strong> Grants 1.5x STR bonus to damage.</li>
                <li><strong>Off-Hand:</strong> Grants 0.5x STR bonus to damage.</li>
                <li><strong>Keen:</strong> Doubles threat range (does not stack with <em>Imp. Critical</em>).</li>
              </ul>
            </div>
            <div style={{ background: 'rgba(200, 169, 110, 0.03)', border: '0.5px solid rgba(200, 169, 110, 0.2)', borderRadius: '3px', padding: '4px 6px' }}>
              <div style={{ fontWeight: 'bold', color: 'var(--red)', fontFamily: 'var(--font-title)', fontSize: '8px', marginBottom: '2px' }}>
                🏹 Ranged &amp; Ammo
              </div>
              <ul style={{ margin: 0, paddingLeft: '10px' }}>
                <li><strong>Bows:</strong> No STR bonus to damage unless Composite.</li>
                <li><strong>Crossbows:</strong> No STR modifier to damage.</li>
                <li><strong>Point Blank:</strong> +1 Atk &amp; +1 Dmg within 30 ft.</li>
              </ul>
            </div>
          </div>
        </BaseCard>

      </div>

      {/* Double Weapon Selection Modal */}
      {doubleWeaponIdx !== null && (
        <DoubleWeaponModal
          onSelectMode={handleDoubleWeaponOption}
          onCancel={() => setDoubleWeaponIdx(null)}
        />
      )}

      {/* Create Weapon Modal */}
      {isCreatingWeapon && (
        <WeaponEditorModal
          onSave={(newWeaponData) => {
            CombatState.updatePCBatch((freshPC: Combatant) => {
              if (!Array.isArray(freshPC.weapons)) freshPC.weapons = [];
              freshPC.weapons.push({
                ...newWeaponData,
                id: 'w_' + Date.now(),
                hand: 'main',
              });
            });
          }}
          onClose={() => setIsCreatingWeapon(false)}
        />
      )}

      {/* Create Armor Modal */}
      {isCreatingArmor && (
        <ArmorEditorModal
          onSave={(newArmorData) => {
            CombatState.updatePCBatch((freshPC: Combatant) => {
              if (!Array.isArray(freshPC.armors)) freshPC.armors = [];
              freshPC.armors.push(new Armor({
                ...newArmorData,
                id: 'a_' + Date.now(),
                isEquipped: false,
              }) as unknown as ArmorType);
            });
          }}
          onClose={() => setIsCreatingArmor(false)}
        />
      )}
      
    </div>
  );
};
