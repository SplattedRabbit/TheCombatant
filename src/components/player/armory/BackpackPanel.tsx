/**
 * @module    BackpackPanel
 * @summary   Renders the draggable list of items in the character's backpack / stash.
 */

import React from 'react';
import { ITEM_SLOTS } from '@core/data/magicItems-data.js';
import { ARMOR_REGISTRY } from '@core/data/armor-data.js';
import { formatEffectDisplay } from './BodySlotCard';
import { isConsumableItem, type ArmoryEditData, type ArmoryEquippedEntry } from './armoryHelpers';
import type { ItemEffect } from '../../../types/combat';

interface BackpackPanelProps {
  filteredBackpack: ArmoryEquippedEntry[];
  slotFilter: string;
  draggedBackpackIdx: number | null;
  dragOverBackpackIdx: number | null;
  setDraggedBackpackIdx: (idx: number | null) => void;
  setDragOverBackpackIdx: (idx: number | null) => void;
  onUseItem: (idx: number) => void;
  onEquipItem: (idx: number, slot: string, isArmor?: boolean, armorIdx?: number) => void;
  onEditItem: (data: ArmoryEditData) => void;
  onDeleteItem: (idx: number, isArmor?: boolean, armorIdx?: number) => void;
  onReorderItems: (fromIdx: number, toIdx: number) => void;
  onOpenCompendium: () => void;
}

export const BackpackPanel: React.FC<BackpackPanelProps> = ({
  filteredBackpack,
  slotFilter,
  draggedBackpackIdx,
  dragOverBackpackIdx,
  setDraggedBackpackIdx,
  setDragOverBackpackIdx,
  onUseItem,
  onEquipItem,
  onEditItem,
  onDeleteItem,
  onReorderItems,
  onOpenCompendium,
}) => {
  if (filteredBackpack.length === 0) {
    return (
      <div style={{ padding: '24px 10px', textAlign: 'center', color: 'var(--inkm)', fontSize: '10.5px', fontStyle: 'italic', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
        <span>
          {slotFilter !== 'all'
            ? `No ${slotFilter} items in your backpack.`
            : 'Your backpack is currently empty.'}
        </span>
        <button
          type="button"
          onClick={onOpenCompendium}
          className="btn btn-p"
          style={{
            fontSize: '9px',
            padding: '3px 10px',
            fontFamily: 'var(--font-title)',
            fontWeight: 'bold',
            background: 'linear-gradient(135deg, #c8a96e, #9a7a2e)',
            border: '0.5px solid #8b6914',
            color: '#ffffff',
            borderRadius: '2px',
            cursor: 'pointer'
          }}
        >
          📖 Browse {slotFilter !== 'all' ? `${slotFilter} in ` : ''}Compendium
        </button>
      </div>
    );
  }

  return (
    <>
      {filteredBackpack.map((entry) => {
        const { item, idx, isArmor, armorIdx } = entry;
        const slotKey = item.slot || 'slotless';
        const slotDef = ITEM_SLOTS[slotKey] || { icon: isArmor ? '🥋' : '🎒', name: isArmor ? 'Body' : (item.slot || 'Slotless'), label: item.slot || 'Slotless' };
        const rawEffects = Array.isArray(item.effects) ? item.effects : [];
        const activeEffects = rawEffects.filter((e: ItemEffect) => (parseInt(String(e.value), 10) || 0) !== 0);

        const itemNameLower = (item.name || '').toLowerCase();
        const isPotion = itemNameLower.includes('potion') || itemNameLower.includes('trank') || (item.charges?.max === 1 && !itemNameLower.includes('wand') && !itemNameLower.includes('scroll'));
        const isWand = itemNameLower.includes('wand') || itemNameLower.includes('zauberstab');
        const isScroll = itemNameLower.includes('scroll') || itemNameLower.includes('schriftrolle');
        const hasActivation = !!item.activation?.effectDescription || !!item.activation?.appliedBuffKey || !!item.charges || !!item.dailyUses;
        const isUsable = isPotion || isWand || isScroll || hasActivation;
        const isOver = dragOverBackpackIdx === idx;
        const isDragging = draggedBackpackIdx === idx;

        return (
          <div
            key={item.id || (isArmor ? `armor_${armorIdx}` : idx)}
            draggable={!isArmor}
            onDragStart={(e) => {
              if (isArmor) return;
              e.dataTransfer.setData('text/plain', String(idx));
              e.dataTransfer.effectAllowed = 'move';
              if (e.currentTarget instanceof HTMLElement && e.dataTransfer.setDragImage) {
                const rect = e.currentTarget.getBoundingClientRect();
                const offsetX = e.clientX - rect.left;
                const offsetY = e.clientY - rect.top;
                e.dataTransfer.setDragImage(e.currentTarget, Math.max(0, Math.min(rect.width, offsetX)), Math.max(0, Math.min(rect.height, offsetY)));
              }
              setDraggedBackpackIdx(idx);
            }}
            onDragOver={(e) => {
              if (isArmor) return;
              e.preventDefault();
              setDragOverBackpackIdx(idx);
            }}
            onDragLeave={() => setDragOverBackpackIdx(null)}
            onDrop={(e) => {
              if (isArmor) return;
              e.preventDefault();
              if (draggedBackpackIdx !== null && draggedBackpackIdx !== idx) {
                onReorderItems(draggedBackpackIdx, idx);
              }
              setDraggedBackpackIdx(null);
              setDragOverBackpackIdx(null);
            }}
            style={{
              background: 'rgba(255, 255, 255, 0.5)',
              border: isOver ? '1.5px solid #8b6914' : '0.5px solid rgba(200, 169, 110, 0.4)',
              borderLeft: isOver ? '3px solid #8b6914' : (item.setId ? '3px solid #15803d' : '3px solid #c8a96e'),
              borderRadius: '3px',
              padding: '5px 7px',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
              boxShadow: isOver ? '0 0 8px rgba(139, 105, 20, 0.4)' : '0 1px 2px rgba(0,0,0,0.03)',
              opacity: isDragging ? 0.4 : 1,
              cursor: isArmor ? 'default' : 'grab',
              transition: 'border 0.15s ease, box-shadow 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                {!isArmor && (
                  <span style={{ fontSize: '10px', color: 'var(--inkm)', cursor: 'grab', userSelect: 'none' }} title="Drag to reorder">⋮⋮</span>
                )}
                <span style={{ fontSize: '12px' }}>{slotDef.icon}</span>
                <span style={{ fontFamily: 'var(--font-title)', fontSize: '11.5px', fontWeight: 'bold', color: 'var(--ink)' }}>
                  {item.name || 'Item'}
                </span>
                <span style={{ fontSize: '7.5px', color: 'var(--inkm)', background: 'rgba(0,0,0,0.04)', padding: '0 3px', borderRadius: '2px' }}>
                  {slotDef.name}
                </span>
                {item.setId && (
                  <span style={{ fontSize: '7.5px', background: 'rgba(21, 128, 61, 0.12)', color: '#15803d', border: '0.5px solid rgba(21, 128, 61, 0.35)', padding: '0 4px', borderRadius: '2px', fontWeight: 'bold' }}>
                    Set
                  </span>
                )}
                {item.charges && (
                  <span style={{ fontSize: '7.5px', background: 'rgba(0,0,0,0.06)', padding: '0 3px', borderRadius: '2px' }}>
                    {item.charges.current}/{item.charges.max}
                  </span>
                )}
                {item.dailyUses && (
                  <span style={{ fontSize: '7.5px', background: 'rgba(0,0,0,0.06)', padding: '0 3px', borderRadius: '2px' }}>
                    {item.dailyUses.current}/{item.dailyUses.max}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '3px' }}>
                {isUsable && (
                  <button
                    type="button"
                    onClick={() => onUseItem(idx)}
                    className="btn"
                    style={{
                      fontSize: '8px',
                      padding: '1px 6px',
                      fontFamily: 'var(--font-title)',
                      background: isPotion ? 'rgba(16, 185, 129, 0.15)' : (isWand ? 'rgba(139, 92, 246, 0.15)' : 'rgba(217, 119, 6, 0.15)'),
                      borderColor: isPotion ? '#10b981' : (isWand ? '#8b5cf6' : '#d97706'),
                      color: isPotion ? '#065f46' : (isWand ? '#5b21b6' : '#92400e'),
                      fontWeight: 'bold'
                    }}
                    title={isPotion ? "Drink potion" : (isWand ? "Cast wand charge" : "Use item")}
                  >
                    {isPotion ? '🍷 Drink' : (isWand ? '🪄 Cast' : (isScroll ? '📜 Read' : '⚡ Use'))}
                  </button>
                )}
                {!isConsumableItem(item) && (
                  <button
                    type="button"
                    onClick={() => onEquipItem(idx, item.slot || 'slotless', isArmor, armorIdx)}
                    className="btn btn-p"
                    style={{
                      fontSize: '8px',
                      padding: '1px 6px',
                      fontFamily: 'var(--font-title)',
                      background: 'linear-gradient(135deg, #c8a96e, #9a7a2e)',
                      border: '0.5px solid #8b6914',
                      color: '#ffffff'
                    }}
                  >
                    ⚡ Equip
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onEditItem({ item, itemIdx: idx, isArmor, armorIdx })}
                  className="btn"
                  style={{ fontSize: '8px', padding: '1px 4px' }}
                  title="Inspect / Edit"
                >
                  🔍
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(idx, isArmor, armorIdx)}
                  className="xbtn"
                  style={{ fontSize: '8px', padding: '1px 4px' }}
                  title="Delete"
                >
                  🗑️
                </button>
              </div>
            </div>

            {isArmor && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px' }}>
                <span
                  style={{
                    fontSize: '8.5px',
                    background: 'rgba(59, 130, 246, 0.15)',
                    border: '0.5px solid #3b82f6',
                    borderRadius: '2px',
                    padding: '0 4px',
                    color: '#1e3a8a',
                    fontWeight: 600,
                    fontFamily: 'var(--font-body)'
                  }}
                >
                  🛡️ +{((Number(item.armorBonus !== undefined ? item.armorBonus : (item.type ? ARMOR_REGISTRY[item.type]?.armorBonus : 0)) || 0) + (parseInt(String(item.enhancement ?? 0), 10) || 0))} AC
                  {item.enhancement ? ` (+${item.enhancement} enh)` : ''}
                </span>
              </div>
            )}

            {activeEffects.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px' }}>
                {activeEffects.map((eff: ItemEffect, eIdx: number) => (
                  <span
                    key={eIdx}
                    style={{
                      fontSize: '8.5px',
                      background: 'rgba(200, 169, 110, 0.18)',
                      border: '0.5px solid var(--pb)',
                      borderRadius: '2px',
                      padding: '0 4px',
                      color: 'var(--ink)',
                      fontWeight: 600,
                      fontFamily: 'var(--font-body)'
                    }}
                  >
                    {formatEffectDisplay(eff)}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
};
