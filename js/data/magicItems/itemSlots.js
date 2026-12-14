/**
 * @module    itemSlots
 * @summary   Definitions of standard D&D 3.5e body slots for magic items.
 * @exports   ITEM_SLOTS
 */

export const ITEM_SLOTS = {
  head: { key: 'head', name: 'Head', icon: '👑', allowedTypes: ['headband', 'helmet', 'hat', 'circlet'] },
  face: { key: 'face', name: 'Face', icon: '👓', allowedTypes: ['goggles', 'mask', 'lenses'] },
  neck: { key: 'neck', name: 'Neck', icon: '📿', allowedTypes: ['amulet', 'periapt', 'necklace', 'medallion', 'collar'] },
  shoulders: { key: 'shoulders', name: 'Shoulders', icon: '🧥', allowedTypes: ['cloak', 'cape', 'mantle'] },
  torso: { key: 'torso', name: 'Torso', icon: '🥋', allowedTypes: ['vest', 'shirt', 'vestment'] },
  body: { key: 'body', name: 'Body', icon: '👘', allowedTypes: ['robe', 'suit', 'vestments'] },
  wrists: { key: 'wrists', name: 'Wrists', icon: '🦾', allowedTypes: ['bracers', 'bracelets'] },
  hands: { key: 'hands', name: 'Hands', icon: '🧤', allowedTypes: ['gloves', 'gauntlets'] },
  waist: { key: 'waist', name: 'Waist', icon: '🎗️', allowedTypes: ['belt', 'girdle', 'sash'] },
  feet: { key: 'feet', name: 'Feet', icon: '🥾', allowedTypes: ['boots', 'shoes', 'slippers'] },
  ring1: { key: 'ring1', name: 'Ring 1', icon: '💍', allowedTypes: ['ring'] },
  ring2: { key: 'ring2', name: 'Ring 2', icon: '💍', allowedTypes: ['ring'] },
  relic1: { key: 'relic1', name: 'Relic 1', icon: '💠', allowedTypes: ['relic'] },
  relic2: { key: 'relic2', name: 'Relic 2', icon: '💠', allowedTypes: ['relic'] },
  relic3: { key: 'relic3', name: 'Relic 3', icon: '💠', allowedTypes: ['relic'] },
  slotless: { key: 'slotless', name: 'Slotless / Wondrous', icon: '🎒', allowedTypes: ['wondrous', 'consumable', 'wand', 'scroll', 'potion'] }
};
