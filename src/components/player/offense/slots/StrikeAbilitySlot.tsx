/**
 * @module    StrikeAbilitySlot
 * @summary   Renders the Right Tactical Slot: Dynamic Class Combat Ability / Strike Slot (Smite, Sneak, Duskblade, Scout, Ninja, Ranger).
 */

import React from 'react';
import { CombatState } from '@core/state.js';
import { AttackEngine } from '@core/rules/AttackEngine.js';
import { getAblMod } from '../../attributeHelper';
import {
  SmiteStrikeCard,
  SneakStrikeCard,
  DuskbladeStrikeCard,
  ScoutStrikeCard,
  RangerStrikeCard,
  DragonBreathStrikeCard,
} from './StrikeCardViews.tsx';
import { DRAGON_TOTEMS } from '@core/rules/data/dragonTotems.js';
import type { CharClass, Combatant, DailyAbility, Weapon } from '../../../../types/combat';
import type { AttackDialogOptions } from '../../../dialogs/AttackChoiceDialog';

type StrikePC = Combatant & {
  getSneakAttackDiceCount?: () => number;
  getFavoredEnemyBonus?: (target?: string) => number;
  getWeaponDamageDice?: (w: Weapon) => string;
};

export interface StrikeAbilitySlotProps {
  pc: StrikePC;
  mainHandWeapon: Weapon | null;
  formatMod: (val: number) => string;
  handleRollAttack: (w: Weapon | null, isOffhand: boolean, e: React.MouseEvent, customOptions?: AttackDialogOptions) => void;
  handleRollDamage: (w: Weapon | null, isOffhand: boolean, e: React.MouseEvent, customOptions?: AttackDialogOptions) => void;
}

export const StrikeAbilitySlot: React.FC<StrikeAbilitySlotProps> = ({
  pc,
  mainHandWeapon,
  formatMod,
  handleRollAttack,
  handleRollDamage,
}) => {
  const activeClasses = Array.isArray(pc.classes) ? pc.classes : [];
  const paladinClass = activeClasses.find((c: CharClass) => c.classType === 'paladin');
  const paladinLvl = paladinClass ? paladinClass.level : 0;

  const rangerClass = activeClasses.find((c: CharClass) => c.classType === 'ranger');
  const rangerLvl = rangerClass ? rangerClass.level : 0;

  const duskbladeClass = activeClasses.find((c: CharClass) => c.classType === 'duskblade');
  const scoutClass = activeClasses.find((c: CharClass) => c.classType === 'scout');
  const ninjaClass = activeClasses.find((c: CharClass) => c.classType === 'ninja');
  const shadowbaneClass = activeClasses.find((c: CharClass) => c.classType === 'shadowbane_inquisitor');
  const shadowbaneLvl = shadowbaneClass ? shadowbaneClass.level : 0;

  const dragonShamanClass = activeClasses.find((c: CharClass) => c.classType === 'dragon_shaman');
  const dragonShamanLvl = dragonShamanClass ? dragonShamanClass.level : 0;
  const conValue = typeof pc.con === 'number' ? pc.con : (typeof pc.con?.getValue === 'function' ? pc.con.getValue() : (pc.con?.base ?? 10));
  const conMod = getAblMod(conValue);

  const sneakAttackDice = typeof pc.getSneakAttackDiceCount === 'function' ? pc.getSneakAttackDiceCount() : 0;
  const favoredEnemyBonus = typeof pc.getFavoredEnemyBonus === 'function' ? pc.getFavoredEnemyBonus() : 0;

  const palSmiteAbility = Array.isArray(pc.dailyAbilities)
    ? pc.dailyAbilities.find((a: DailyAbility) => a.name === 'Böses niederstrecken' || a.name === 'Smite Evil')
    : null;
  const inqSmiteAbility = Array.isArray(pc.dailyAbilities)
    ? pc.dailyAbilities.find((a: DailyAbility) => a.name === 'Smite (Inquisitor)' || a.name === 'Smite Corrupt')
    : null;

  const chaValue = typeof pc.cha === 'number' ? pc.cha : (typeof pc.cha?.getValue === 'function' ? pc.cha.getValue() : (pc.cha?.base ?? 10));
  const chaMod = getAblMod(chaValue);

  const activeACFs: string[] = Array.isArray(pc.acfs) ? pc.acfs : [];
  const hasChargingSmite = activeACFs.includes('paladin_charging_smite');
  const hasDistractingAttack = activeACFs.includes('ranger_distracting_attack');

  const w = mainHandWeapon || { name: 'Unarmed Strike', damageDice: '1w3', damage: '1w3', crit: '20 / x2', grip: '1h', enhancement: 0 };
  const baseDmgDice = typeof pc.getWeaponDamageDice === 'function' ? pc.getWeaponDamageDice(w) : w.damage || '1w6';

  const strikes: Array<{
    id: string;
    name: string;
    render: (selectorDropdown?: React.ReactNode) => React.ReactNode;
  }> = [];

  // 1. Paladin Smite Evil / Charging Smite
  const hasPaladinSmite = paladinLvl > 0 || !!palSmiteAbility;
  const hasInquisitorSmite = shadowbaneLvl >= 2 || !!inqSmiteAbility;

  if (hasPaladinSmite) {
    const palSmiteMax = palSmiteAbility ? palSmiteAbility.max : 0;
    const palSmiteUsed = palSmiteAbility ? palSmiteAbility.used : 0;
    const smiteTitle = hasChargingSmite ? 'Charging Smite' : 'Smite Evil';
    const smiteSeq = AttackEngine.calculateAttackSequence(pc, w, false, { smite: true, smiteSource: 'paladin', noSneak: true });
    const stdSmite = smiteSeq[0] || { atkTotal: 0, dmgTotal: 0, damageDice: '1w8' };
    const smiteDmgText = hasChargingSmite ? `+${paladinLvl * 2}` : `+${paladinLvl}`;

    strikes.push({
      id: hasInquisitorSmite ? 'smite_paladin' : 'smite',
      name: smiteTitle,
      render: (selectorDropdown) => (
        <SmiteStrikeCard
          pc={pc}
          w={w}
          formatMod={formatMod}
          selectorDropdown={selectorDropdown}
          handleRollAttack={handleRollAttack}
          handleRollDamage={handleRollDamage}
          smiteTitle={smiteTitle}
          hasChargingSmite={hasChargingSmite}
          stdSmite={stdSmite}
          chaMod={chaMod}
          smiteDmgText={smiteDmgText}
          smiteMax={palSmiteMax}
          smiteUsed={palSmiteUsed}
          smiteSource="paladin"
        />
      ),
    });
  }

  // 2. Shadowbane Inquisitor Smite Corrupt
  if (hasInquisitorSmite) {
    const inqSmiteMax = inqSmiteAbility ? inqSmiteAbility.max : 0;
    const inqSmiteUsed = inqSmiteAbility ? inqSmiteAbility.used : 0;
    const smiteTitle = 'Smite Corrupt';
    const smiteSeq = AttackEngine.calculateAttackSequence(pc, w, false, { smite: true, smiteSource: 'inquisitor', noSneak: true });
    const stdSmite = smiteSeq[0] || { atkTotal: 0, dmgTotal: 0, damageDice: '1w8' };
    const smiteDmgText = `+${shadowbaneLvl}`;

    strikes.push({
      id: hasPaladinSmite ? 'smite_inquisitor' : 'smite',
      name: smiteTitle,
      render: (selectorDropdown) => (
        <SmiteStrikeCard
          pc={pc}
          w={w}
          formatMod={formatMod}
          selectorDropdown={selectorDropdown}
          handleRollAttack={handleRollAttack}
          handleRollDamage={handleRollDamage}
          smiteTitle={smiteTitle}
          hasChargingSmite={false}
          stdSmite={stdSmite}
          chaMod={chaMod}
          smiteDmgText={smiteDmgText}
          smiteMax={inqSmiteMax}
          smiteUsed={inqSmiteUsed}
          smiteSource="inquisitor"
        />
      ),
    });
  }

  // 3. Fallback generic smite
  if (!hasPaladinSmite && !hasInquisitorSmite) {
    const genericSmite = Array.isArray(pc.dailyAbilities)
      ? pc.dailyAbilities.find((a) => (a.name || '').toLowerCase().includes('smite'))
      : null;
    if (genericSmite) {
      const smiteMax = genericSmite.max || 0;
      const smiteUsed = genericSmite.used || 0;
      const smiteTitle = genericSmite.name;
      const smiteSeq = AttackEngine.calculateAttackSequence(pc, w, false, { smite: true, noSneak: true });
      const stdSmite = smiteSeq[0] || { atkTotal: 0, dmgTotal: 0, damageDice: '1w8' };
      strikes.push({
        id: 'smite',
        name: smiteTitle,
        render: (selectorDropdown) => (
          <SmiteStrikeCard
            pc={pc}
            w={w}
            formatMod={formatMod}
            selectorDropdown={selectorDropdown}
            handleRollAttack={handleRollAttack}
            handleRollDamage={handleRollDamage}
            smiteTitle={smiteTitle}
            hasChargingSmite={false}
            stdSmite={stdSmite}
            chaMod={chaMod}
            smiteDmgText={`+${paladinLvl + shadowbaneLvl}`}
            smiteMax={smiteMax}
            smiteUsed={smiteUsed}
          />
        ),
      });
    }
  }

  // =========================================================================
  // EXPLICIT HOMEBREW DESIGN DECISION (DO NOT REVERT TO SEPARATE STRIKE SLOTS)
  // Per user specification, Sneak Attack and Sudden Strike are merged into a
  // single unified precision strike slot. The player never has to choose between
  // them in the dropdown; all dice are summed and assumed applicable in combat.
  // See AGENT.md section 6.1 and docs/CHANGELOG.md for details.
  // =========================================================================
  const hasNinja = !!ninjaClass;
  const hasRogue = activeClasses.some((c) => c.classType === 'rogue');
  const hasSpellthief = activeClasses.some((c) => c.classType === 'spellthief');
  const hasPrestigeSA = activeClasses.some((c) =>
    ['assassin', 'arcane_trickster', 'shadowbane_inquisitor', 'spellwarp_sniper'].includes(c.classType)
  );
  const hasOtherSA = hasRogue || hasSpellthief || hasPrestigeSA;

  let precisionStrikeName = 'Sneak Attack';
  let precisionCardTitle = 'Sneak Attack';
  let precisionCategoryLabel = '🗡️ Class Strike';
  let precisionBadgeLabel = 'Precision Strike';
  let precisionStrikeId = 'sneak';

  if (hasNinja && hasOtherSA) {
    precisionStrikeName = 'Sneak & Sudden Strike';
    precisionCardTitle = 'Sneak & Sudden Strike';
    precisionCategoryLabel = '🗡️ Precision Strike';
    precisionBadgeLabel = 'Combined Precision';
    precisionStrikeId = 'sneak_sudden';
  } else if (hasNinja && !hasOtherSA) {
    precisionStrikeName = 'Sudden Strike';
    precisionCardTitle = 'Sudden Strike';
    precisionCategoryLabel = '🥷 Ninja Strike';
    precisionBadgeLabel = 'Sudden Strike';
    precisionStrikeId = 'sudden_strike';
  }

  // 2. Precision Strike (Sneak Attack / Sudden Strike Unified Homebrew)
  if (sneakAttackDice > 0) {
    const sneakSeq = AttackEngine.calculateAttackSequence(pc, w, false, { sneakAttack: true, suddenStrike: true, noSmite: true });
    const stdSneak = sneakSeq[0] || { atkTotal: 0, dmgTotal: 0, damageDice: '1w6' };

    strikes.push({
      id: precisionStrikeId,
      name: precisionStrikeName,
      render: (selectorDropdown) => (
        <SneakStrikeCard
          pc={pc}
          w={w}
          formatMod={formatMod}
          selectorDropdown={selectorDropdown}
          handleRollAttack={handleRollAttack}
          handleRollDamage={handleRollDamage}
          sneakAttackDice={sneakAttackDice}
          stdSneak={stdSneak}
          baseDmgDice={baseDmgDice}
          cardTitle={precisionCardTitle}
          categoryLabel={precisionCategoryLabel}
          badgeLabel={precisionBadgeLabel}
        />
      ),
    });
  }

  // 3. Duskblade
  if (duskbladeClass) {
    const duskSeq = AttackEngine.calculateAttackSequence(pc, w, false, {});
    const stdDusk = duskSeq[0] || { atkTotal: 0, dmgTotal: 0, damageDice: '1w6' };

    strikes.push({
      id: 'duskblade',
      name: 'Arcane Channeling',
      render: (selectorDropdown) => (
        <DuskbladeStrikeCard
          pc={pc}
          w={w}
          formatMod={formatMod}
          selectorDropdown={selectorDropdown}
          handleRollAttack={handleRollAttack}
          handleRollDamage={handleRollDamage}
          stdDusk={stdDusk}
        />
      ),
    });
  }

  // 4. Scout
  if (scoutClass) {
    const skirmishLvl = scoutClass.level;
    const skirmishDice = 1 + Math.floor((skirmishLvl - 1) / 4);
    const skirmishAC = 1 + Math.floor((skirmishLvl - 1) / 4);
    const skirSeq = AttackEngine.calculateAttackSequence(pc, w, false, { sneakAttack: true, skirmish: true });
    const stdSkir = skirSeq[0] || { atkTotal: 0, dmgTotal: 0, damageDice: '1w6' };

    strikes.push({
      id: 'skirmish',
      name: 'Skirmish Attack',
      render: (selectorDropdown) => (
        <ScoutStrikeCard
          pc={pc}
          w={w}
          formatMod={formatMod}
          selectorDropdown={selectorDropdown}
          handleRollAttack={handleRollAttack}
          handleRollDamage={handleRollDamage}
          skirmishDice={skirmishDice}
          skirmishAC={skirmishAC}
          stdSkir={stdSkir}
          baseDmgDice={baseDmgDice}
        />
      ),
    });
  }

  // 5. Ranger
  if (rangerLvl > 0 || favoredEnemyBonus > 0) {
    const feSeq = AttackEngine.calculateAttackSequence(pc, w, false, { favoredEnemy: true });
    const stdFE = feSeq[0] || { atkTotal: 0, dmgTotal: 0, damageDice: '1w8' };

    strikes.push({
      id: 'favored_enemy',
      name: 'Favored Enemy',
      render: (selectorDropdown) => (
        <RangerStrikeCard
          pc={pc}
          w={w}
          formatMod={formatMod}
          selectorDropdown={selectorDropdown}
          handleRollAttack={handleRollAttack}
          handleRollDamage={handleRollDamage}
          hasDistractingAttack={hasDistractingAttack}
          favoredEnemyBonus={favoredEnemyBonus}
          stdFE={stdFE}
        />
      ),
    });
  }

  // 6. Dragon Shaman Breath Weapon (Lv. 4+)
  if (dragonShamanLvl >= 4) {
    const totemKey = pc.dragonTotem || 'red';
    const totemsMap = DRAGON_TOTEMS as Record<string, { name?: string; shape?: string; energy?: string }>;
    const totem = totemsMap[totemKey] || totemsMap.red;
    const dsBreathDice = `${2 + Math.floor((dragonShamanLvl - 4) / 2)}d6`;
    const dsBreathDC = 10 + Math.floor(dragonShamanLvl / 2) + conMod;
    const dsRangeText = totem?.shape === 'cone'
      ? (dragonShamanLvl >= 20 ? '60-ft cone' : (dragonShamanLvl >= 12 ? '30-ft cone' : '15-ft cone'))
      : (dragonShamanLvl >= 20 ? '120-ft line' : (dragonShamanLvl >= 12 ? '60-ft line' : '30-ft line'));

    strikes.push({
      id: 'dragon_breath',
      name: `Breath Weapon (${totem?.name || 'Dragon'})`,
      render: (selectorDropdown) => (
        <DragonBreathStrikeCard
          pc={pc}
          selectorDropdown={selectorDropdown}
          totem={totem}
          breathDice={dsBreathDice}
          breathDC={dsBreathDC}
          rangeText={dsRangeText}
        />
      ),
    });
  }

  if (strikes.length === 0) {
    return (
      <div
        className="arpg-slot class-ability-slot"
        style={{
          position: 'relative',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '88px',
          border: '0.5px dashed var(--pb)',
          borderRadius: '4px',
          padding: '5px 6px',
          textAlign: 'center',
          background: 'rgba(0,0,0,0.02)',
        }}
      >
        <div style={{ fontSize: '14px', color: 'var(--inkl)', marginBottom: '1px', opacity: 0.6 }}>🎯</div>
        <div style={{ fontSize: '7.5px', color: 'var(--inkl)', fontWeight: 'bold', textTransform: 'uppercase', fontFamily: 'var(--font-title)' }}>
          Class Ability
        </div>
        <div style={{ fontSize: '7px', color: 'var(--inkm)', fontStyle: 'italic', marginTop: '2px' }}>
          No class attacks available
        </div>
      </div>
    );
  }

  const isSelectedValid = pc.selectedClassStrike && (
    strikes.some((s) => s.id === pc.selectedClassStrike) ||
    (pc.selectedClassStrike === 'smite' && strikes.some((s) => s.id.startsWith('smite'))) ||
    (pc.selectedClassStrike === 'sudden_strike' && strikes.some((s) => s.id === 'sneak_sudden' || s.id === 'sneak')) ||
    (pc.selectedClassStrike === 'sneak' && strikes.some((s) => s.id === 'sneak_sudden' || s.id === 'sudden_strike'))
  );
  const selectedStrikeId = isSelectedValid
    ? (strikes.find((s) => s.id === pc.selectedClassStrike)?.id || (pc.selectedClassStrike === 'smite' && strikes.find((s) => s.id.startsWith('smite'))?.id) || strikes.find((s) => ['sneak_sudden', 'sneak', 'sudden_strike'].includes(s.id))?.id || strikes[0].id)
    : strikes[0].id;
  const currentStrike = strikes.find((s) => s.id === selectedStrikeId) || strikes[0];

  const selectorDropdown =
    strikes.length > 1 ? (
      <select
        value={selectedStrikeId}
        onChange={(e) => CombatState.updatePCField('selectedClassStrike', e.target.value)}
        style={{
          fontSize: '6.5px',
          padding: '0 1px',
          height: '12px',
          lineHeight: 1,
          borderRadius: '1px',
          border: '0.5px solid var(--pb)',
          background: 'white',
          color: 'var(--ink)',
          cursor: 'pointer',
          maxWidth: '55px',
        }}
      >
        {strikes.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    ) : undefined;

  return <>{currentStrike.render(selectorDropdown)}</>;
};
