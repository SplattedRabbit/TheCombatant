/**
 * @module    ItemInspectorModal
 * @summary   Read-only parchment inspector modal for magic items, showing active/suppressed effects,
 *            item set progress & threshold bonuses, charges/activation, and a 1-click "Edit Item" action.
 * @exports   ItemInspectorModal
 */

import React from 'react';
import { DialogOverlay } from './DialogOverlay.tsx';
import { ITEM_SLOTS } from '@core/data/magicItems-data.js';
import { ARMOR_REGISTRY } from '@core/data/armor-data.js';
import { calculateItemSetBonuses, getItemSetRegistry, getItemStackingBreakdown } from '@core/rules.js';
import type { Armor, Combatant, Item, ItemEffect, ItemSetBonus } from '../../../types/combat';

type InspectableItem = Partial<Item> & Partial<Armor>;

export interface ItemInspectorModalProps {
  pc: Partial<Combatant> | null | undefined;
  item: InspectableItem | null | undefined;
  isArmor?: boolean;
  onEdit: () => void;
  onClose: () => void;
}

export const ItemInspectorModal: React.FC<ItemInspectorModalProps> = ({
  pc,
  item,
  isArmor = false,
  onEdit,
  onClose,
}) => {
  if (!item) return null;

  const armorDef = isArmor && item.type ? (ARMOR_REGISTRY[item.type] || {}) : null;
  const slotKey = item.slot || 'slotless';
  const rawSlot = ITEM_SLOTS[slotKey];
  const slotDef = isArmor
    ? { name: armorDef?.isShield ? 'Shield (Off-Hand)' : 'Body Armor', icon: '🛡️' }
    : { name: rawSlot?.name || rawSlot?.label || item.slot || 'Slotless', icon: rawSlot?.icon || '🎒' };

  const armorProfile = isArmor
    ? (() => {
        const baseAc =
          item.armorBonusOverride !== undefined && item.armorBonusOverride !== ''
            ? parseInt(String(item.armorBonusOverride), 10) || 0
            : (item.armorBonus ?? armorDef?.armorBonus ?? 0);
        const enh = parseInt(String(item.enhancement ?? 0), 10) || 0;
        const maxDex =
          item.maxDexOverride !== undefined && item.maxDexOverride !== ''
            ? item.maxDexOverride
            : (item.maxDex ?? armorDef?.maxDex ?? '—');
        const acp =
          item.checkPenaltyOverride !== undefined && item.checkPenaltyOverride !== ''
            ? item.checkPenaltyOverride
            : (item.checkPenalty ?? armorDef?.checkPenalty ?? 0);
        const spellFail =
          item.spellFailureOverride !== undefined && String(item.spellFailureOverride) !== ''
            ? item.spellFailureOverride
            : (item.spellFailure ?? armorDef?.spellFailure ?? 0);
        return { baseAc, enh, totalAc: baseAc + enh, maxDex, acp, spellFail };
      })()
    : null;
  const effects = Array.isArray(item.effects)
    ? item.effects.filter((e: ItemEffect) => (parseInt(String(e.value), 10) || 0) !== 0)
    : [];

  const stackingBreakdown = pc ? getItemStackingBreakdown(pc) : [];
  const suppressedList = Array.isArray(stackingBreakdown)
    ? stackingBreakdown.filter((s) => !s.isActive && s.source === item.name)
    : [];

  const setRegistry = getItemSetRegistry(pc);
  const setDef = item.setId ? setRegistry[item.setId] : null;
  const setBonusData = pc ? calculateItemSetBonuses(pc) : { activeSets: [] };
  const activeSetEntry = setDef
    ? (setBonusData.activeSets || []).find((a) => (a.set as { id?: string } | undefined)?.id === setDef.id)
    : null;
  const equippedPieces = activeSetEntry ? activeSetEntry.equippedCount : 0;
  const totalPieces = setDef ? (Number(setDef.totalPieces) || setDef.items?.length || 4) : 0;

  return (
    <DialogOverlay onClose={onClose} width={520} textAlign="left" padding="16px 20px">
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            borderBottom: `1.5px solid ${setDef ? '#15803d' : 'var(--pb)'}`,
            paddingBottom: '8px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '18px' }}>{slotDef.icon}</span>
              <span style={{ fontFamily: 'var(--font-title)', fontSize: '15px', fontWeight: 'bold', color: setDef ? '#15803d' : 'var(--red)' }}>
                {item.name || 'Magic Item'}
              </span>
              {setDef && (
                <span style={{ fontSize: '8.5px', background: 'rgba(21, 128, 61, 0.14)', color: '#15803d', border: '0.5px solid rgba(21, 128, 61, 0.4)', padding: '1px 6px', borderRadius: '3px', fontWeight: 'bold' }}>
                  🧩 Set Piece
                </span>
              )}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--inkm)', fontFamily: 'var(--font-body)' }}>
              Slot: <strong>{slotDef.name}</strong>
              {item.isEquipped ? ' · Equipped' : ' · In Backpack'}
              {item.aura ? ` · Aura: ${item.aura}` : ''}
            </div>
          </div>

          <button type="button" onClick={onClose} className="xbtn" style={{ fontSize: '11px', padding: '2px 7px' }}>
            ✕
          </button>
        </div>

        {/* Armor / Shield Profile */}
        {armorProfile && (
          <div
            style={{
              background: 'rgba(200, 169, 110, 0.14)',
              border: '1px solid rgba(200, 169, 110, 0.45)',
              borderRadius: '4px',
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-title)', fontSize: '10px', fontWeight: 'bold', color: 'var(--red)', textTransform: 'uppercase' }}>
                🛡️ Armor Profile {armorDef?.name ? `— ${armorDef.name}` : ''}
              </span>
              {armorProfile.enh !== 0 && (
                <span style={{ fontSize: '9.5px', fontWeight: 'bold', color: 'var(--red)' }}>
                  +{armorProfile.enh} Enhancement
                </span>
              )}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--ink)', fontFamily: 'var(--font-body)' }}>
              <strong>AC: +{armorProfile.totalAc}</strong>
              {armorProfile.enh !== 0 ? ` (${armorProfile.baseAc} base + ${armorProfile.enh} enh)` : ''}
              {' | '}MaxDex: <strong>{armorProfile.maxDex}</strong>
              {' | '}ACP: <strong>{armorProfile.acp}</strong>
              {' | '}Spell Failure: <strong>{armorProfile.spellFail}%</strong>
              {item.isAnimated ? ' | ✨ Animated' : ''}
            </div>
          </div>
        )}

        {/* Active / Passive Effects */}
        {effects.length > 0 && (
          <div>
            <div style={{ fontFamily: 'var(--font-title)', fontSize: '10px', fontWeight: 'bold', color: 'var(--inkm)', textTransform: 'uppercase', marginBottom: '5px' }}>
              ✨ Item Effects
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {effects.map((eff: ItemEffect, idx: number) => {
                const val = parseInt(String(eff.value), 10) || 0;
                const sign = val >= 0 ? '+' : '';
                const suppressed = suppressedList.find(
                  (s) => s.target === eff.target && s.bonusType === eff.bonusType
                );
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '4px 8px',
                      borderRadius: '3px',
                      background: suppressed ? 'rgba(217, 119, 6, 0.1)' : 'rgba(200, 169, 110, 0.14)',
                      border: suppressed ? '1px solid #d97706' : '1px solid rgba(200, 169, 110, 0.4)',
                      fontSize: '11px',
                    }}
                  >
                    <span style={{ fontWeight: 'bold', color: suppressed ? '#b45309' : 'var(--ink)', textDecoration: suppressed ? 'line-through' : 'none' }}>
                      {sign}{val} {String(eff.target || '').toUpperCase()} ({eff.bonusType || 'untyped'})
                      {eff.condition ? ` — ${eff.condition}` : ''}
                    </span>
                    {suppressed && (
                      <span style={{ fontSize: '9.5px', color: '#b45309', fontWeight: 'bold' }}>
                        ⚠️ Overridden by {String(suppressed.overriddenBy || 'stronger bonus')}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Item Set Progress & Bonuses */}
        {setDef && (
          <div
            style={{
              background: 'rgba(21, 128, 61, 0.07)',
              border: '1px solid rgba(21, 128, 61, 0.3)',
              borderLeft: '3.5px solid #15803d',
              borderRadius: '4px',
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '5px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-title)', fontSize: '11.5px', fontWeight: 'bold', color: '#15803d' }}>
                🧩 {setDef.name}
              </span>
              <span style={{ fontSize: '9px', background: 'rgba(21, 128, 61, 0.15)', color: '#15803d', padding: '1px 6px', borderRadius: '3px', fontWeight: 'bold' }}>
                {equippedPieces} / {totalPieces} Equipped
              </span>
            </div>
            {Array.isArray(setDef.bonuses) && setDef.bonuses.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                {setDef.bonuses.map((b: ItemSetBonus & { requiredPieces?: number }, bIdx: number) => {
                  const unlocked = equippedPieces >= (parseInt(String(b.requiredPieces ?? b.requiredCount ?? 2), 10) || 2);
                  return (
                    <div
                      key={bIdx}
                      style={{
                        fontSize: '10.5px',
                        color: unlocked ? 'var(--ink)' : 'var(--inkm)',
                        opacity: unlocked ? 1 : 0.65,
                        fontWeight: unlocked ? 600 : 400,
                      }}
                    >
                      {unlocked ? '✅' : '🔒'} <strong>({b.requiredPieces}/{totalPieces})</strong> {b.description}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Charges / Daily Uses / Activation */}
        {(item.charges || item.dailyUses || item.activation) && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '10.5px', color: 'var(--ink)' }}>
            {item.charges && (
              <span style={{ background: 'rgba(0,0,0,0.05)', padding: '2px 7px', borderRadius: '3px', border: '1px solid var(--pb)' }}>
                ⚡ Charges: <strong>{item.charges.current}/{item.charges.max}</strong>
              </span>
            )}
            {item.dailyUses && (
              <span style={{ background: 'rgba(0,0,0,0.05)', padding: '2px 7px', borderRadius: '3px', border: '1px solid var(--pb)' }}>
                ☀️ Daily Uses: <strong>{item.dailyUses.current}/{item.dailyUses.max}</strong>
              </span>
            )}
            {item.activation?.effectDescription && (
              <div style={{ width: '100%', fontSize: '10.5px', color: 'var(--inkm)' }}>
                <strong>Activation ({item.activation.actionType}):</strong> {item.activation.effectDescription}
              </div>
            )}
          </div>
        )}

        {/* Description & Rules Text */}
        {item.description && (
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.55)',
              border: '1px solid var(--pb)',
              borderRadius: '4px',
              padding: '8px 10px',
              fontSize: '11px',
              lineHeight: 1.45,
              color: 'var(--ink)',
              fontFamily: 'var(--font-body)',
            }}
          >
            {item.description}
          </div>
        )}

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--pb)', paddingTop: '10px', marginTop: '2px' }}>
          <button
            type="button"
            onClick={onEdit}
            className="btn btn-p"
            style={{ fontSize: '11px', padding: '4px 12px', fontFamily: 'var(--font-title)', fontWeight: 'bold' }}
          >
            {isArmor ? '✏️ Edit Armor' : '✏️ Edit Item'}
          </button>
          <button type="button" onClick={onClose} className="btn" style={{ fontSize: '11px', padding: '4px 12px' }}>
            Close
          </button>
        </div>
      </div>
    </DialogOverlay>
  );
};
