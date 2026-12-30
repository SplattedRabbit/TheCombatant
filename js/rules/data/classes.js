/**
 * @module    classes
 * @summary   Static D&D 3.5e character class definitions (Core, PHB2, Complete Adventurer, Prestige).
 * @feature   rules
 * @exports   CLASSES
 */

export const CLASSES = [
  // ── Core (PHB) ──────────────────────────────────────────────────────────
  { key: 'fighter',      name: 'Fighter',      hitDie: 10, hd: 10, bab: 'good', saves: { fort: 'good', ref: 'poor', wil: 'poor' }, source: 'phb' },
  { key: 'cleric',       name: 'Cleric',       hitDie: 8,  hd: 8,  bab: 'avg',  saves: { fort: 'good', ref: 'poor', wil: 'good' }, source: 'phb' },
  { key: 'rogue',        name: 'Rogue',        hitDie: 6,  hd: 6,  bab: 'avg',  saves: { fort: 'poor', ref: 'good', wil: 'poor' }, source: 'phb' },
  { key: 'wizard',       name: 'Wizard',       hitDie: 4,  hd: 4,  bab: 'poor', saves: { fort: 'poor', ref: 'poor', wil: 'good' }, source: 'phb' },
  { key: 'barbarian',    name: 'Barbarian',    hitDie: 12, hd: 12, bab: 'good', saves: { fort: 'good', ref: 'poor', wil: 'poor' }, source: 'phb' },
  { key: 'bard',         name: 'Bard',         hitDie: 6,  hd: 6,  bab: 'avg',  saves: { fort: 'poor', ref: 'good', wil: 'good' }, source: 'phb' },
  { key: 'druid',        name: 'Druid',        hitDie: 8,  hd: 8,  bab: 'avg',  saves: { fort: 'good', ref: 'poor', wil: 'good' }, source: 'phb' },
  { key: 'monk',         name: 'Monk',         hitDie: 8,  hd: 8,  bab: 'avg',  saves: { fort: 'good', ref: 'good', wil: 'good' }, source: 'phb' },
  { key: 'paladin',      name: 'Paladin',      hitDie: 10, hd: 10, bab: 'good', saves: { fort: 'good', ref: 'poor', wil: 'poor' }, source: 'phb' },
  { key: 'ranger',       name: 'Ranger',       hitDie: 8,  hd: 8,  bab: 'good', saves: { fort: 'good', ref: 'good', wil: 'poor' }, source: 'phb' },
  { key: 'sorcerer',     name: 'Sorcerer',     hitDie: 4,  hd: 4,  bab: 'poor', saves: { fort: 'poor', ref: 'poor', wil: 'good' }, source: 'phb' },
  // ── Player's Handbook II ─────────────────────────────────────────────────
  { key: 'duskblade',     name: 'Duskblade',     hitDie: 8,  hd: 8,  bab: 'good', saves: { fort: 'good', ref: 'poor', wil: 'good' }, source: 'phb2', isCaster: true,  castingType: 'arcane', castingStat: 'int' },
  { key: 'beguiler',      name: 'Beguiler',      hitDie: 6,  hd: 6,  bab: 'avg',  saves: { fort: 'poor', ref: 'good', wil: 'good' }, source: 'phb2', isCaster: true,  castingType: 'arcane', castingStat: 'int' },
  { key: 'knight',        name: 'Knight',        hitDie: 12, hd: 12, bab: 'good', saves: { fort: 'good', ref: 'poor', wil: 'poor' }, source: 'phb2', isCaster: false },
  { key: 'dragon_shaman', name: 'Dragon Shaman', hitDie: 10, hd: 10, bab: 'avg',  saves: { fort: 'good', ref: 'poor', wil: 'good' }, source: 'phb2', isCaster: false },
  // ── Complete Adventurer ──────────────────────────────────────────────────
  { key: 'ninja',         name: 'Ninja',         hitDie: 6,  hd: 6,  bab: 'avg',  saves: { fort: 'poor', ref: 'good', wil: 'poor' }, source: 'ca',   isCaster: false },
  { key: 'scout',         name: 'Scout',         hitDie: 8,  hd: 8,  bab: 'avg',  saves: { fort: 'poor', ref: 'good', wil: 'poor' }, source: 'ca',   isCaster: false },
  { key: 'spellthief',    name: 'Spellthief',    hitDie: 6,  hd: 6,  bab: 'avg',  saves: { fort: 'poor', ref: 'good', wil: 'poor' }, source: 'ca',   isCaster: false },
  {
    key: 'mystic_theurge',
    name: 'Mystic Theurge',
    source: 'dmg',
    isPrestige: true,
    hitDie: 4,
    hd: 4,
    bab: 'poor',
    saves: { fort: 'poor', ref: 'poor', wil: 'good' },
    spellcastingBonus: true,
    prerequisites: {
      skills: { knowledge_arcana: 6, knowledge_religion: 6 },
      spells: { arcane: 2, divine: 2 }
    }
  },
  {
    key: 'arcane_trickster',
    name: 'Arcane Trickster',
    source: 'dmg',
    isPrestige: true,
    hitDie: 4,
    hd: 4,
    bab: 'poor',
    saves: { fort: 'poor', ref: 'good', wil: 'good' },
    spellcastingBonus: true,
    prerequisites: {
      alignment: 'nonlawful',
      skills: { decipher_script: 7, disable_device: 7, escape_artist: 7, knowledge_arcana: 4 },
      spells: { arcane: 3, mage_hand: true },
      special: { sneak_attack: 2 }
    }
  },
  {
    key: 'dragon_disciple',
    name: 'Dragon Disciple',
    source: 'dmg',
    isPrestige: true,
    hitDie: 12,
    hd: 12,
    bab: 'avg',
    saves: { fort: 'good', ref: 'poor', wil: 'good' },
    spellcastingBonus: false,
    prerequisites: {
      race: 'nondragon',
      skills: { knowledge_arcana: 8 },
      languages: ['draconic'],
      spells: { spontaneousArcane: true }
    }
  },
  {
    key: 'assassin',
    name: 'Assassin',
    source: 'dmg',
    isPrestige: true,
    hitDie: 6,
    hd: 6,
    bab: 'avg',
    saves: { fort: 'poor', ref: 'good', wil: 'poor' },
    spellcastingBonus: false,
    prerequisites: {
      alignment: 'evil',
      skills: { disguise: 4, hide: 8, move_silently: 8 },
      specialText: 'Must kill someone for no other reason than to join.'
    }
  },

  // Complete Scoundrel — small pilot of two PrCs requested by the user
  {
    key: 'spellwarp_sniper',
    name: 'Spellwarp Sniper',
    source: 'cs',
    isPrestige: true,
    maxLevel: 5,
    hitDie: 6,
    hd: 6,
    bab: 'poor',
    saves: { fort: 'poor', ref: 'poor', wil: 'good' },
    spellcastingBonus: true,
    prerequisites: {
      skills: { concentration: 8, spellcraft: 8 },
      feats: ['point_blank_shot'],
      spells: { arcane: 3 },
      // The book says "Sneak attack or sudden strike +1d6"; we represent the mechanical requirement as sneak attack +1d6.
      special: { sneak_attack: 1 }
    }
  },

  {
    key: 'battle_trickster',
    name: 'Battle Trickster',
    source: 'cs',
    isPrestige: true,
    maxLevel: 3,
    hitDie: 10,
    hd: 10,
    bab: 'avg',
    saves: { fort: 'good', ref: 'good', wil: 'poor' },
    spellcastingBonus: false,
    prerequisites: {
      bab: 5,
      // Requirements are not easily machine-checkable: "Any three skills 6 ranks each" and "Skill Tricks: Any two".
      // We surface these as a free-text specialText requirement so the UI can present a confirmation dialog.
      specialText: 'Skills: Any three skills with 6 ranks each. Skill Tricks: Any two.'
    }
  },

  // Complete Adventurer Prestige Classes
  {
    key: 'shadowbane_inquisitor',
    name: 'Shadowbane Inquisitor',
    isPrestige: true,
    source: 'ca',
    hitDie: 10,
    hd: 10,
    skillBase: 4,
    bab: 'good',
    saves: { fort: 'good', ref: 'poor', wil: 'poor' },
    spellcastingBonus: false,
    prerequisites: {
      alignment: 'lawful_good',
      bab: 5,
      skills: {
        gather_information: 4,
        knowledge_religion: 2,
        sense_motive: 8
      },
      feats: ['power_attack'],
      attributes: {
        str: 13
      },
      special: {
        detect_evil: true,
        turn_undead: true,
        sneak_attack: 1
      }
    }
  },

  // ── Magic of Eberron (Alchemist Savant only) ─────────────────────────────
  {
    key: 'alchemist_savant',
    name: 'Alchemist Savant',
    isPrestige: true,
    source: 'moe',
    maxLevel: 5,
    hitDie: 4,
    hd: 4,
    skillBase: 2,
    bab: 'poor',
    saves: { fort: 'good', ref: 'poor', wil: 'poor' },
    spellcastingBonus: true,
    prerequisites: {
      skills: { craft: 8 },
      feats: ['brew_potion', 'skill_focus'],
      featOptions: { skill_focus: 'craft' },
      spells: { arcane: 3 }
    }
  },

  // ── Prestige Classes ─────────────────────────────────────────────────────
  // (prestige classes retain their existing definitions below)

  { key: 'custom', name: 'Custom', hitDie: 8, hd: 8, bab: 'custom', saves: { fort: 'custom', ref: 'custom', wil: 'custom' }, source: 'phb' }
];
