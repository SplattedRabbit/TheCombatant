/**
 * @module    BrewItemModal
 * @summary   Alchemist Savant crafting modal that creates usable Armory items (`pc.items`):
 *            Potions (Lv. 1), Spellvials (Lv. 2, 150%), Alchemical Mixtures (Lv. 4),
 *            and Universal Potions (Lv. 5). Displays gp & RAW/Milestone XP costs without auto-deducting gold.
 * @exports   BrewItemModal
 * @reads     pc.classes, pc.learnedSpells, CombatSpells.REGISTRY
 * @stateOps  updatePCBatch (appends Item to pc.items)
 * @depends   createPortal, alchemistBrewRules, alchemistComponentRules, CombatState, SafeNumberInput
 */

import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CombatState } from '@core/state.js';
import { CombatSpells } from '@core/spells.js';
import { getAlchemistSavantLevel } from '@core/rules.js';
import { showCustomAlert } from '@core/ui/components/dialogs.js';
import {
  SPLASH_WEAPON_OPTIONS,
  buildCraftedAlchemistItem,
  calculatePotionPricing,
  getAlchemistMaxPotionsPerDay,
  getBrewableSpells,
} from '../../../../../js/rules/alchemistBrewRules.js';
import { generateUUID } from '../../../../utils/uuid';
import { SafeNumberInput } from '../../../shared/SafeNumberInput';
import type { Combatant, SpellDefinition } from '../../../../types/combat';

type ArmoryItem = NonNullable<Combatant['items']>[number];

type CraftType = 'potion' | 'spellvial' | 'mixture' | 'universal_potion';

interface BrewItemModalProps {
  isOpen: boolean;
  pc: Combatant;
  onClose: () => void;
}

export const BrewItemModal: React.FC<BrewItemModalProps> = ({ isOpen, pc, onClose }) => {
  const savantLevel = getAlchemistSavantLevel(pc);
  const maxPerDay = getAlchemistMaxPotionsPerDay(pc);
  const brewableSpells = useMemo(
    () => getBrewableSpells(pc, (CombatSpells.REGISTRY || {}) as Record<string, SpellDefinition>),
    [pc],
  );

  const [craftType, setCraftType] = useState<CraftType>(savantLevel >= 2 ? 'spellvial' : 'potion');
  const [selectedSpellKey, setSelectedSpellKey] = useState<string>(() => brewableSpells[0]?.key || '');
  const [casterLevel, setCasterLevel] = useState<number>(1);
  const [quantity, setQuantity] = useState<number>(1);
  const [splashKey, setSplashKey] = useState<string>('alchemists_fire');
  const [isPoisonMixture, setIsPoisonMixture] = useState<boolean>(false);
  const [secondaryLabel, setSecondaryLabel] = useState<string>('');
  const [universalMaxLevel, setUniversalMaxLevel] = useState<number>(1);

  if (!isOpen) return null;

  const selectedEntry = brewableSpells.find((b) => b.key === selectedSpellKey) || brewableSpells[0] || null;
  const effSpellLevel = craftType === 'universal_potion' ? universalMaxLevel : (selectedEntry?.level ?? 1);
  const minCl = effSpellLevel === 0 ? 1 : effSpellLevel === 1 ? 1 : effSpellLevel === 2 ? 3 : 5;
  const effCl = Math.max(minCl, casterLevel);

  const pricing = calculatePotionPricing({
    craftType,
    spellLevel: effSpellLevel,
    casterLevel: effCl,
    quantity,
  });

  const handleCraft = () => {
    const itemPayload = buildCraftedAlchemistItem({
      craftType,
      spellKey: selectedEntry?.key || '',
      spellName: String(selectedEntry?.spell?.name || selectedEntry?.key || ''),
      spellLevel: effSpellLevel,
      casterLevel: effCl,
      quantity,
      splashKey,
      secondaryLabel: isPoisonMixture ? secondaryLabel : (selectedEntry?.spell?.name ? `Spellvial of ${selectedEntry.spell.name}` : secondaryLabel),
      isPoisonMixture,
      idFactory: generateUUID,
    });

    const priceGp = craftType === 'universal_potion' ? pricing.craftUnitGp : pricing.marketUnitGp;
    const finalItem: ArmoryItem = {
      ...(itemPayload as unknown as ArmoryItem),
      priceGp,
      description: String((itemPayload.activation as { effectDescription?: string } | undefined)?.effectDescription || ''),
    };

    CombatState.updatePCBatch((freshPC) => {
      if (!Array.isArray(freshPC.items)) freshPC.items = [];
      freshPC.items.push(finalItem);
    });
    onClose();
    showCustomAlert(
      'Added to Armory 🧪',
      `<strong>${finalItem.name}</strong> (×${quantity}) has been added to your Armory inventory.`
    );
  };

  const tabBtn = (type: CraftType, label: string, minLvl: number) => {
    const locked = savantLevel < minLvl;
    const active = craftType === type;
    return (
      <button
        key={type}
        type="button"
        disabled={locked}
        onClick={() => setCraftType(type)}
        title={locked ? `Requires Alchemist Savant level ${minLvl}` : label}
        style={{
          flex: '1 1 0',
          padding: '5px 4px',
          fontSize: '9.5px',
          fontWeight: 700,
          fontFamily: 'var(--font-title)',
          borderRadius: '4px',
          border: active ? '1.5px solid var(--red)' : '0.5px solid var(--pb)',
          background: active ? 'var(--red)' : 'rgba(200,169,110,0.12)',
          color: active ? '#fff' : locked ? 'var(--inkl)' : 'var(--ink)',
          cursor: locked ? 'not-allowed' : 'pointer',
          opacity: locked ? 0.5 : 1,
        }}
      >
        {label}
      </button>
    );
  };

  const content = (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(15, 10, 5, 0.72)',
        backdropFilter: 'blur(2px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        boxSizing: 'border-box',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="custom-alert-box"
        style={{
          width: '450px',
          maxWidth: '95vw',
          background: 'var(--p, #fdf6e2)',
          border: '2px solid var(--pb, #c8a96e)',
          borderRadius: '8px',
          padding: '14px 16px',
          boxShadow: '0 14px 40px rgba(0,0,0,0.5)',
          color: 'var(--ink)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          boxSizing: 'border-box',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--pb)', paddingBottom: '6px' }}>
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-title)', fontSize: '14px', color: 'var(--red)' }}>
              🧪 Brew &amp; Craft Item
            </h3>
            <div style={{ fontSize: '9px', color: 'var(--inkm)' }}>
              Efficient Alchemy limit: <strong>{maxPerDay} potion(s)/day</strong> (≤ 1,000 gp combined) · Adds directly to Armory
            </div>
          </div>
          <button type="button" className="btn" onClick={onClose} style={{ padding: '1px 7px', fontSize: '11px' }}>✕</button>
        </div>

        {/* Craft Type Switcher */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {tabBtn('potion', 'Potion', 1)}
          {tabBtn('spellvial', 'Spellvial', 2)}
          {tabBtn('mixture', 'Mixture', 4)}
          {tabBtn('universal_potion', 'Universal', 5)}
        </div>

        {/* Type-specific inputs */}
        {craftType === 'universal_potion' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '10px', fontWeight: 700, color: 'var(--inkm)' }}>Maximum Arcane Spell Level</label>
            <select
              value={universalMaxLevel}
              onChange={(e) => setUniversalMaxLevel(Number(e.target.value))}
              className="cinput"
              style={{ fontSize: '11px', padding: '4px 6px' }}
            >
              <option value={1}>1st-level max (100 gp · RAW 8 XP)</option>
              <option value={2}>2nd-level max (600 gp · RAW 48 XP)</option>
              <option value={3}>3rd-level max (1,500 gp · RAW 120 XP)</option>
            </select>
          </div>
        ) : (
          <>
            {craftType === 'mixture' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <label style={{ fontSize: '10px', fontWeight: 700, color: 'var(--inkm)' }}>Base Splash Weapon</label>
                  <select value={splashKey} onChange={(e) => setSplashKey(e.target.value)} className="cinput" style={{ fontSize: '11px', padding: '4px 6px' }}>
                    {SPLASH_WEAPON_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>{opt.name}</option>
                    ))}
                  </select>
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '10px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={isPoisonMixture} onChange={(e) => setIsPoisonMixture(e.target.checked)} />
                  Substitute Contact/Injury Poison (requires Craft [poisonmaking] 4 ranks)
                </label>
              </div>
            )}

            {craftType === 'mixture' && isPoisonMixture ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <label style={{ fontSize: '10px', fontWeight: 700, color: 'var(--inkm)' }}>Poison Name &amp; DC</label>
                <input
                  type="text"
                  value={secondaryLabel}
                  onChange={(e) => setSecondaryLabel(e.target.value)}
                  placeholder="e.g. Drow Poison (DC 13)"
                  className="cinput"
                  style={{ fontSize: '11px', padding: '4px 6px' }}
                />
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <label style={{ fontSize: '10px', fontWeight: 700, color: 'var(--inkm)' }}>Spell (≤ 3rd Level from Spellbook)</label>
                <select
                  value={selectedEntry?.key || ''}
                  onChange={(e) => {
                    const nextKey = e.target.value;
                    setSelectedSpellKey(nextKey);
                    const nextEntry = brewableSpells.find((b) => b.key === nextKey);
                    if (nextEntry) {
                      const nextMin = nextEntry.level === 0 ? 1 : nextEntry.level === 1 ? 1 : nextEntry.level === 2 ? 3 : 5;
                      setCasterLevel((prev) => Math.max(nextMin, prev));
                    }
                  }}
                  className="cinput"
                  style={{ fontSize: '11px', padding: '4px 6px' }}
                >
                  {brewableSpells.length === 0 ? (
                    <option value="">No eligible spells (level ≤ 3) learned</option>
                  ) : (
                    brewableSpells.map((b) => (
                      <option key={b.key} value={b.key}>
                        L{b.level} — {String(b.spell.name || b.key)}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}
          </>
        )}

        {/* Quantity & CL */}
        <div style={{ display: 'grid', gridTemplateColumns: craftType === 'potion' || craftType === 'spellvial' ? '1fr 1fr' : '1fr', gap: '8px' }}>
          {(craftType === 'potion' || craftType === 'spellvial') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <label style={{ fontSize: '10px', fontWeight: 700, color: 'var(--inkm)' }}>Caster Level (min {minCl})</label>
              <SafeNumberInput
                value={effCl}
                min={minCl}
                max={20}
                onValueChange={(val) => setCasterLevel(Math.max(minCl, val))}
                className="cinput"
                style={{ fontSize: '11px', padding: '4px 6px' }}
              />
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <label style={{ fontSize: '10px', fontWeight: 700, color: 'var(--inkm)' }}>Quantity (Charges)</label>
            <SafeNumberInput
              value={quantity}
              min={1}
              max={20}
              onValueChange={(val) => setQuantity(Math.max(1, val))}
              className="cinput"
              style={{ fontSize: '11px', padding: '4px 6px' }}
            />
          </div>
        </div>

        {/* Pricing summary (no auto-deduct) */}
        {craftType !== 'mixture' && (
          <div style={{ background: 'rgba(200,169,110,0.14)', border: '0.5px solid var(--pb)', borderRadius: '4px', padding: '6px 8px', fontSize: '10px', lineHeight: 1.4 }}>
            {pricing.totalMarketGp > 0 && (
              <div>Market price: <strong>{pricing.totalMarketGp} gp</strong> ({pricing.marketUnitGp} gp each{craftType === 'spellvial' ? ', 150%' : ''})</div>
            )}
            <div>Craft cost: <strong>{pricing.totalCraftGp} gp</strong> · <span style={{ color: 'var(--inkm)' }}>RAW: {pricing.totalCraftXp} XP (Milestone: check DM)</span></div>
            {pricing.totalMarketGp > 1000 && (
              <div style={{ marginTop: '3px', color: '#8d4e00', fontWeight: 700, fontSize: '9px' }}>
                ⚠️ Exceeds Efficient Alchemy 1,000 gp/day limit — takes extra crafting days.
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button type="button" className="btn" onClick={onClose} style={{ fontSize: '11px', padding: '5px 12px' }}>Cancel</button>
          <button
            type="button"
            className="btn btn-p"
            disabled={
              craftType !== 'universal_potion' &&
              (craftType === 'mixture' && isPoisonMixture ? !secondaryLabel.trim() : !selectedEntry)
            }
            onClick={handleCraft}
            style={{ fontSize: '11px', padding: '5px 14px', fontFamily: 'var(--font-title)', fontWeight: 700 }}
          >
            Add to Inventory
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
};
