/**
 * @module    armoryHelpers
 * @summary   Helper functions, slot definitions and icon resolvers for the Armory tab.
 */

import type { Item, ItemEffect, ItemSetBonus } from '../../../types/combat';

export interface ArmoryEquippedEntry {
  item: Partial<Item>;
  idx: number;
  isArmor?: boolean;
  armorIdx?: number;
  defaultSlot?: string;
}

export interface ArmoryEditData {
  item?: Partial<Item>;
  itemIdx?: number;
  isArmor?: boolean;
  armorIdx?: number;
  defaultSlot?: string;
}

export interface ArmoryCompendiumVariant {
  key: string;
  label?: string;
  name?: string;
  slot?: string;
  priceGp?: number;
  description?: string;
  effects?: ItemEffect[];
  [key: string]: unknown;
}

export interface ArmoryCompendiumEntry {
  id: string;
  name: string;
  baseName?: string;
  slot?: string;
  category?: string;
  setId?: string;
  description?: string;
  variants: ArmoryCompendiumVariant[];
  [key: string]: unknown;
}

export interface ActiveItemSetInfo {
  setId: string;
  setName: string;
  equippedCount: number;
  totalPieces: number;
  equippedPieces: string[];
  activeBonuses: ItemSetBonus[];
  set?: { id: string; name?: string; [key: string]: unknown };
  [key: string]: unknown;
}

export interface StackingBreakdownItem {
  itemIdx?: number;
  itemName?: string;
  source?: string;
  target?: string;
  bonusType?: string;
  value?: number;
  isActive?: boolean;
  suppressed?: boolean;
  [key: string]: unknown;
}

export const BODY_SLOTS_ORDER = [
  'head', 'face', 'neck',
  'shoulders', 'torso', 'body',
  'wrists', 'hands', 'waist',
  'feet', 'ring1', 'ring2',
  'relic1', 'relic2', 'relic3'
];

export const FILTER_CHIPS = [
  { key: 'all', label: 'All' },
  { key: 'head', label: '👑 Head' },
  { key: 'face', label: '👓 Face' },
  { key: 'neck', label: '📿 Neck' },
  { key: 'shoulders', label: '🧥 Shld' },
  { key: 'torso', label: '🥋 Torso' },
  { key: 'body', label: '👘 Body' },
  { key: 'wrists', label: '🦾 Wrists' },
  { key: 'hands', label: '🧤 Hands' },
  { key: 'waist', label: '🎗️ Waist' },
  { key: 'feet', label: '🥾 Feet' },
  { key: 'rings', label: '💍 Rings' },
  { key: 'relics', label: '💠 Relics' },
  { key: 'slotless', label: '🎒 Slotless' }
];

export function isConsumableItem(item: Partial<Item> | null | undefined): boolean {
  if (!item) return false;
  const slot = item.slot;
  const type = item.type;
  const name = (item.name || '').toLowerCase();
  
  if (type === 'potion' || type === 'scroll' || type === 'wand' || type === 'consumable' || type === 'alchemical') return true;
  if (slot === 'potion' || slot === 'scroll' || slot === 'wand' || slot === 'consumable') return true;
  if (name.includes('potion') || name.includes('trank') || name.includes('scroll') || name.includes('schriftrolle') || name.includes('wand') || name.includes('zauberstab') || name.includes('alchemist') || name.includes('smokestick') || name.includes('tanglefoot') || name.includes('holy water')) return true;

  // Slotted equipment (head, torso, body, feet, etc.) is never consumable
  if (slot && slot !== 'slotless' && slot !== 'none') {
    return false;
  }
  
  const hasPassiveEffects = Array.isArray(item.effects) && item.effects.some((e: ItemEffect) => (parseInt(String(e.value), 10) || 0) !== 0);
  if (!hasPassiveEffects && (item.healingFormula || item.damageFormula || item.activation?.appliedBuffKey || item.charges?.max === 1)) {
    return true;
  }
  return false;
}

export function getItemTypeIcon(itemOrPreset: (Partial<Item> & { key?: string }) | null | undefined, defaultIcon: string = '🎒'): string {
  if (!itemOrPreset) return defaultIcon;
  const type = (itemOrPreset.type || '').toLowerCase();
  const name = (itemOrPreset.name || '').toLowerCase();
  const key = (itemOrPreset.key || itemOrPreset.id || '').toLowerCase();
  if (type === 'potion' || key.includes('potion') || name.includes('potion') || name.includes('trank')) return '🧪';
  if (type === 'scroll' || key.includes('scroll') || name.includes('scroll') || name.includes('schriftrolle')) return '📜';
  if (type === 'wand' || key.includes('wand') || name.includes('wand') || name.includes('stab')) return '🪄';
  if (key.includes('ioun') || name.includes('ioun')) return '💎';
  if (key.includes('bag') || name.includes('bag') || name.includes('haversack')) return '🎒';
  return defaultIcon;
}
