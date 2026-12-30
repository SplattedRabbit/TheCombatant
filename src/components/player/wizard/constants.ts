export interface RaceDetail {
  key: string;
  name: string;
  modifiers: string;
  size: 'Medium' | 'Small';
  traits: string[];
}

export const translatePrereq = (desc: string): string => {
  if (!desc) return '';
  let res = desc;
  res = res.replace(/Grundangriffsbonus/g, 'Base Attack Bonus');
  res = res.replace(/aktuell/g, 'current');
  res = res.replace(/Talent:/g, 'Feat:');
  res = res.replace(/Stufe/g, 'Level');
  res = res.replace(/Stärke/g, 'Strength');
  res = res.replace(/Geschicklichkeit/g, 'Dexterity');
  res = res.replace(/Konstitution/g, 'Constitution');
  res = res.replace(/Intelligenz/g, 'Intelligence');
  res = res.replace(/Weisheit/g, 'Wisdom');
  res = res.replace(/Charisma/g, 'Charisma');
  res = res.replace(/Charakterstufe/g, 'Character Level');
  res = res.replace(/Zaubererstufe/g, 'Caster Level');
  res = res.replace(/Klasse:/g, 'Class:');
  res = res.replace(/Fähigkeit, Untote zu vertreiben/g, 'Ability to turn undead');
  res = res.replace(/Kleriker/g, 'Cleric');
  res = res.replace(/Paladin/g, 'Paladin');
  res = res.replace(/Bardenmusik/g, 'Bardic music');
  res = res.replace(/Barde/g, 'Bard');
  res = res.replace(/Tiergestalt/g, 'Wild Shape');
  res = res.replace(/Druide/g, 'Druid');
  res = res.replace(/Reiten 1 Rang/g, 'Ride 1 rank');
  
  res = res.replace(/\bfighter\b/g, 'Fighter');
  res = res.replace(/\brogue\b/g, 'Rogue');
  res = res.replace(/\bcleric\b/g, 'Cleric');
  res = res.replace(/\bwizard\b/g, 'Wizard');
  res = res.replace(/\bbarbarian\b/g, 'Barbarian');
  res = res.replace(/\bbard\b/g, 'Bard');
  res = res.replace(/\bdruid\b/g, 'Druid');
  res = res.replace(/\bmonk\b/g, 'Monk');
  res = res.replace(/\bpaladin\b/g, 'Paladin');
  res = res.replace(/\branger\b/g, 'Ranger');
  res = res.replace(/\bsorcerer\b/g, 'Sorcerer');

  return res;
};

export const RACES: RaceDetail[] = [
  {
    key: 'human',
    name: 'Human',
    modifiers: 'No modifiers',
    size: 'Medium',
    traits: [
      'Bonus feat at level 1.',
      '4 extra skill points at level 1, plus 1 extra point at each additional level.',
      'No ability penalties.'
    ]
  },
  {
    key: 'elf',
    name: 'Elf',
    modifiers: '+2 Dexterity (DEX), -2 Constitution (CON)',
    size: 'Medium',
    traits: [
      '+2 racial bonus on Listen, Search, and Spot checks.',
      'Immunity to magic sleep effects.',
      '+2 racial bonus on saving throws against enchantment spells or effects.',
      'Weapon Proficiency: Longsword, rapier, longbow, and shortbow.'
    ]
  },
  {
    key: 'dwarf',
    name: 'Dwarf',
    modifiers: '+2 Constitution (CON), -2 Charisma (CHA)',
    size: 'Medium',
    traits: [
      'Darkvision 60 ft. (can see in the dark).',
      '+2 racial bonus on saving throws against poisons, spells, and spell-like effects.',
      '+2 racial bonus on Craft checks related to stone and metal.',
      'Stability (+4 bonus on ability checks made to resist being bull rushed or tripped).'
    ]
  },
  {
    key: 'gnome',
    name: 'Gnome',
    modifiers: '+2 Constitution (CON), -2 Strength (STR)',
    size: 'Small',
    traits: [
      'Size: Small (+1 bonus to Armor Class, +1 bonus on attack rolls, +4 bonus on Hide checks).',
      '+2 racial bonus on Listen and Craft (alchemy) checks.',
      '+1 racial bonus on saving throws against illusions.',
      '+1 racial attack bonus against kobolds and goblins.'
    ]
  },
  {
    key: 'halfling',
    name: 'Halfling',
    modifiers: '+2 Dexterity (DEX), -2 Strength (STR)',
    size: 'Small',
    traits: [
      'Size: Small (+1 bonus to Armor Class, +1 bonus on attack rolls, +4 bonus on Hide checks).',
      '+2 racial bonus on Climb, Jump, Listen, and Move Silently checks.',
      '+1 racial bonus on all saving throws.',
      '+2 racial bonus on saving throws against fear.'
    ]
  },
  {
    key: 'deep_halfling',
    name: 'Deep Halfling',
    modifiers: '+2 Dexterity (DEX), -2 Strength (STR)',
    size: 'Small',
    traits: [
      'Size: Small (+1 bonus to Armor Class, +1 bonus on attack rolls, +4 bonus on Hide checks).',
      'Darkvision 60 ft. (can see in the dark).',
      'Stonecunning: +2 racial bonus on checks to notice unusual stonework and find stone traps like a rogue.',
      '+2 racial bonus on Appraise and Craft checks related to stone or metal.',
      '+2 racial bonus on Listen checks (loses Climb, Jump, Move Silently bonuses).',
      '+1 racial bonus on all saving throws.',
      '+2 racial bonus on saving throws against fear.',
      'Speaks Dwarven fluently.'
    ]
  },
  {
    key: 'half_elf',
    name: 'Half-Elf',
    modifiers: 'No modifiers',
    size: 'Medium',
    traits: [
      'Immunity to magic sleep effects.',
      '+2 racial bonus on saving throws against enchantment spells or effects.',
      '+1 racial bonus on Listen, Search, and Spot checks.',
      '+2 racial bonus on Diplomacy and Gather Information checks.'
    ]
  },
  {
    key: 'half_orc',
    name: 'Half-Orc',
    modifiers: '+2 Strength (STR), -2 Intelligence (INT), -2 Charisma (CHA)',
    size: 'Medium',
    traits: [
      'Darkvision 60 ft. (can see in the dark).',
      'Particularly strong, but has lower mental stats.'
    ]
  },
  {
    key: 'tiefling',
    name: 'Tiefling',
    modifiers: '+2 Dexterity (DEX), +2 Intelligence (INT), -2 Charisma (CHA)',
    size: 'Medium',
    traits: [
      'Type: Outsider (Native) (immune to person-targeting spells like Charm Person).',
      'Darkvision 60 ft. (can see in the dark).',
      'Resistances: Resistance to cold 5, electricity 5, and fire 5.',
      '+2 racial bonus on Bluff and Hide checks.',
      'Darkness: Can use Darkness as a spell-like ability 1/day.',
      'Level Adjustment: +1 (increases ECL by 1).'
    ]
  },
  {
    key: 'lizardfolk',
    name: 'Lizardfolk',
    modifiers: '+2 Strength (STR), +2 Constitution (CON), -2 Intelligence (INT)',
    size: 'Medium',
    traits: [
      'Type: Humanoid (Reptilian).',
      '+5 Natural Armor bonus to Armor Class.',
      '+4 racial bonus on Balance, Jump, and Swim checks.',
      'Natural Weapons: 2 claws (1d4) and bite (1d4).',
      'Hold Breath (Ex): Can hold breath for 4 × CON score rounds before risking drowning.',
      'Proficient with simple weapons and shields (except tower shields).',
      'Favored Class: Druid.',
      'Level Adjustment: +1 (increases ECL by 1).'
    ]
  },
  {
    key: 'anima_construct',
    name: 'Anima Construct',
    modifiers: '+2 Constitution (CON), -2 Charisma (CHA)',
    size: 'Medium',
    traits: [
      'Type: Construct (Living Construct subtype). Has Con score, susceptible to mind-affecting and critical hits.',
      'Immunities: Immune to poisons, diseases, and magic sleep effects.',
      'No metabolism: Does not eat, drink, or breathe (immune to drowning).',
      'Halved magic healing: Any incoming magical healing is halved (rounded down).',
      'Natural Armor: +1 racial natural armor bonus.',
      'Standby: Rest requires 8 hours of standing inactive (no biological sleep needed).'
    ]
  }
];

export const CLASS_KEY_ATTRIBUTES: Record<string, string[]> = {
  // PHB Core
  fighter:       ['str', 'con', 'dex'],
  rogue:         ['dex', 'int'],
  cleric:        ['wis', 'cha', 'con'],
  wizard:        ['int', 'con', 'dex'],
  barbarian:     ['str', 'con', 'dex'],
  bard:          ['cha', 'dex', 'int'],
  druid:         ['wis', 'con'],
  monk:          ['wis', 'dex', 'str', 'con'],
  paladin:       ['cha', 'str', 'wis', 'con'],
  ranger:        ['dex', 'str', 'wis'],
  sorcerer:      ['cha', 'dex', 'con'],
  // PHB2
  duskblade:     ['str', 'int', 'con'],
  beguiler:      ['int', 'cha', 'dex'],
  knight:        ['str', 'con', 'cha'],
  dragon_shaman: ['cha', 'str', 'con'],
  // Complete Adventurer
  ninja:         ['dex', 'wis', 'str'],
  scout:         ['dex', 'str', 'wis'],
  spellthief:    ['dex', 'int', 'cha'],
  // Prestige Classes
  shadowbane_inquisitor: ['str', 'wis', 'cha', 'con'],
  arcane_trickster:      ['int', 'dex', 'cha'],
  mystic_theurge:        ['int', 'wis', 'con'],
  assassin:              ['int', 'dex', 'con'],
  dragon_disciple:       ['str', 'cha', 'con'],
  battle_trickster:      ['str', 'dex', 'con'],
  spellwarp_sniper:      ['dex', 'int', 'cha'],
  alchemist_savant:      ['int', 'dex', 'con'],
};

export interface PrestigePrereqInfo {
  alignment?: 'lawful_good' | 'evil' | 'nonlawful' | 'nontrueneutral';
  alignmentLabel?: string;
  bab?: number;
  skills?: Record<string, number>;
  feats?: string[];
  attributes?: Record<string, number>;
  attributeHints?: Record<string, string>;
  specialText?: string;
}

export const PRESTIGE_PREREQS: Record<string, PrestigePrereqInfo> = {
  shadowbane_inquisitor: {
    alignment: 'lawful_good',
    alignmentLabel: 'Lawful Good',
    bab: 5,
    skills: {
      gather_information: 4,
      knowledge_religion: 2,
      sense_motive: 8
    },
    feats: ['power_attack'],
    attributes: { str: 13 },
    attributeHints: {
      str: 'Min. STR 13 for Power Attack (prerequisite)',
      wis: 'WIS for divine spells & spell preparation',
      cha: 'CHA for Smite & Turn Undead'
    },
    specialText: 'Detect Evil, Turn Undead, Sneak Attack +1d6'
  },
  arcane_trickster: {
    alignment: 'nonlawful',
    alignmentLabel: 'Any Non-Lawful',
    skills: {
      decipher_script: 7,
      disable_device: 7,
      escape_artist: 7,
      knowledge_arcana: 4
    },
    attributeHints: {
      int: 'INT for arcane spells (min. 13 for 3rd-lvl spells) & skill points',
      dex: 'DEX for rogue skills & Reflex saves'
    },
    specialText: 'Arcane Spells 3rd lvl, Mage Hand, Sneak Attack +2d6'
  },
  assassin: {
    alignment: 'evil',
    alignmentLabel: 'Any Evil',
    skills: {
      disguise: 4,
      hide: 8,
      move_silently: 8
    },
    attributeHints: {
      int: 'INT for Death Attack DC & assassin spells (min. 11+ for spells)',
      dex: 'DEX for stealth & Sneak Attack'
    },
    specialText: 'Must kill someone for no other reason than to join the assassins'
  },
  dragon_disciple: {
    skills: {
      knowledge_arcana: 8
    },
    attributeHints: {
      str: 'STR for draconic melee bonuses',
      cha: 'CHA for spontaneous arcane spells (min. 11 for 1st-lvl spells)'
    },
    specialText: 'Speak Draconic, spontaneous arcane casting'
  },
  mystic_theurge: {
    skills: {
      knowledge_arcana: 6,
      knowledge_religion: 6
    },
    attributeHints: {
      int: 'INT for wizard spells (min. 12 for 2nd-lvl spells)',
      wis: 'WIS for cleric/druid spells (min. 12 for 2nd-lvl spells)'
    },
    specialText: 'Arcane spells 2nd lvl + Divine spells 2nd lvl'
  },
  spellwarp_sniper: {
    skills: {
      concentration: 8,
      spellcraft: 8
    },
    feats: ['point_blank_shot'],
    attributeHints: {
      dex: 'DEX for ranged attack rolls & Sneak Attack',
      int: 'INT for arcane spells (min. 13 for 3rd-lvl spells)'
    },
    specialText: 'Arcane spells 3rd lvl, Sneak Attack or Sudden Strike +1d6'
  },
  battle_trickster: {
    bab: 5,
    attributeHints: {
      str: 'STR for melee damage',
      dex: 'DEX for martial prowess & skill tricks'
    },
    specialText: '3 skills with 6 ranks each, 2 skill tricks'
  },
  alchemist_savant: {
    skills: {
      craft: 8
    },
    feats: ['brew_potion', 'skill_focus'],
    attributeHints: {
      int: 'INT for arcane spells (min. 13 for 3rd-lvl spells) & Craft (alchemy)',
      dex: 'DEX for ranged touch attacks with spellvials and mixtures'
    },
    specialText: 'Arcane spells 3rd lvl, Craft (alchemy) 8 ranks, Skill Focus (Craft [alchemy]) (MoE p. 57 adaptation)'
  },
  dragon_shaman: {
    alignment: 'nontrueneutral',
    alignmentLabel: 'Any Non-True-Neutral (within 1 step of chosen Totem Dragon)',
    attributeHints: {
      cha: 'CHA for Breath DC, Touch of Vitality pool & Auras',
      con: 'CON for hit points & Breath Weapon save DC'
    },
    specialText: 'Must choose a True Dragon totem. True Neutral characters cannot become Dragon Shamans (PHB2 p. 11).'
  }
};

export function checkPrestigeAlignment(
  ethical: string,
  moral: string,
  classKey: string
): { compatible: boolean; requirementLabel?: string } {
  const req = PRESTIGE_PREREQS[classKey];
  if (!req || !req.alignment) return { compatible: true };

  const normEth = (ethical || '').toLowerCase();
  const normMor = (moral || '').toLowerCase();

  if (req.alignment === 'nontrueneutral') {
    const isTrueNeutral = normEth === 'neutral' && normMor === 'neutral';
    return { compatible: !isTrueNeutral, requirementLabel: req.alignmentLabel };
  }

  if (req.alignment === 'lawful_good') {
    const isLG = normEth === 'lawful' && normMor === 'good';
    return { compatible: isLG, requirementLabel: req.alignmentLabel };
  }

  if (req.alignment === 'evil') {
    const isEvil = normMor === 'evil';
    return { compatible: isEvil, requirementLabel: req.alignmentLabel };
  }

  if (req.alignment === 'nonlawful') {
    const isNonLawful = normEth !== 'lawful';
    return { compatible: isNonLawful, requirementLabel: req.alignmentLabel };
  }

  return { compatible: true };
}

export const CLASSES_LIST = [
  // ── Core (PHB) ─────────────────────────────────────────────────
  { key: 'fighter',       name: 'Fighter',       hd: 10, skillBase: 2, source: 'phb',  desc: 'Melee combat specialist, gains many bonus feats.' },
  { key: 'rogue',         name: 'Rogue',          hd:  6, skillBase: 8, source: 'phb',  desc: 'Trap disarmer, sneak attack, extremely high number of skills.' },
  { key: 'cleric',        name: 'Cleric',         hd:  8, skillBase: 2, source: 'phb',  desc: 'Divine spellcaster, armor wearer, turn undead.' },
  { key: 'wizard',        name: 'Wizard',         hd:  4, skillBase: 2, source: 'phb',  desc: 'Arcane spellcaster with a spellbook, powerful spells.' },
  { key: 'barbarian',     name: 'Barbarian',      hd: 12, skillBase: 4, source: 'phb',  desc: 'Tough warrior in a rage, high hit die.' },
  { key: 'bard',          name: 'Bard',           hd:  6, skillBase: 6, source: 'phb',  desc: 'Supporter with songs, spells, and versatile abilities.' },
  { key: 'druid',         name: 'Druid',          hd:  8, skillBase: 4, source: 'phb',  desc: 'Nature spellcaster, wild shape transformation, animal companion.' },
  { key: 'monk',          name: 'Monk',           hd:  8, skillBase: 4, source: 'phb',  desc: 'Unarmed martial artist, high AC, and fast movement.' },
  { key: 'paladin',       name: 'Paladin',        hd: 10, skillBase: 2, source: 'phb',  desc: 'Holy warrior, lay on hands, immunities.' },
  { key: 'ranger',        name: 'Ranger',         hd:  8, skillBase: 6, source: 'phb',  desc: 'Tracker, favored enemy, two-weapon fighting or archery.' },
  { key: 'sorcerer',      name: 'Sorcerer',       hd:  4, skillBase: 2, source: 'phb',  desc: 'Spontaneous arcane spellcaster with innate magic.' },
  // ── Player's Handbook II ───────────────────────────────────
  { key: 'duskblade',     name: 'Duskblade',      hd:  8, skillBase: 2, source: 'phb2', desc: 'Arcane warrior channeling spells through weapon strikes.' },
  { key: 'beguiler',      name: 'Beguiler',       hd:  6, skillBase: 6, source: 'phb2', desc: 'Spontaneous arcane trickster with a fixed illusion/enchantment list.' },
  { key: 'knight',        name: 'Knight',         hd: 12, skillBase: 2, source: 'phb2', desc: 'Tank with Cha-based Knight\'s Challenge taunt mechanic.' },
  { key: 'dragon_shaman', name: 'Dragon Shaman',  hd: 10, skillBase: 2, source: 'phb2', desc: 'Aura-radiating draconic warrior with breath weapon.' },
  // ── Complete Adventurer ─────────────────────────────────────────
  { key: 'ninja',         name: 'Ninja',          hd:  6, skillBase: 6, source: 'ca',   desc: 'Ki-powered stealth combatant with Ghost Step ability.' },
  { key: 'scout',         name: 'Scout',          hd:  8, skillBase: 8, source: 'ca',   desc: 'Skirmish damage on movement, Battle Fortitude.' },
  { key: 'spellthief',    name: 'Spellthief',     hd:  6, skillBase: 6, source: 'ca',   desc: 'Steals spells and magical buffs via Sneak Attack.' },
  // ── Prestige Classes ─────────────────────────────────────────────────
  { key: 'mystic_theurge',  name: 'Mystic Theurge',  hd: 4,  skillBase: 2, source: 'dmg', maxLevel: 10, desc: 'Master of both arcane and divine magic.',                             isPrestige: true },
  { key: 'arcane_trickster',name: 'Arcane Trickster', hd: 4,  skillBase: 4, source: 'dmg', maxLevel: 10, desc: 'Combines magic with rogue abilities.',                                isPrestige: true },
  { key: 'dragon_disciple', name: 'Dragon Disciple',  hd: 12, skillBase: 2, source: 'dmg', maxLevel: 10, desc: 'Awakens draconic blood for physical power.',                          isPrestige: true },
  { key: 'assassin',        name: 'Assassin',         hd: 6,  skillBase: 4, source: 'dmg', maxLevel: 10, desc: 'Master of stealth, anatomy, and lethal strikes.',                     isPrestige: true },
  { key: 'battle_trickster',name: 'Battle Trickster',  hd: 10, skillBase: 4, source: 'cs',  maxLevel: 3,  desc: 'A master of martial prowess combined with tricky tactics (Max Lv.3).', isPrestige: true },
  { key: 'spellwarp_sniper',name: 'Spellwarp Sniper',  hd: 6,  skillBase: 4, source: 'cs',  maxLevel: 5,  desc: 'Transforms area spells into rays with pinpoint accuracy (Max Lv.5).', isPrestige: true },
  { key: 'shadowbane_inquisitor', name: 'Shadowbane Inquisitor', hd: 10, skillBase: 4, source: 'ca', maxLevel: 10, desc: 'Righteous inquisitor purging evil with holy light, smite, and stealth.', isPrestige: true },
  { key: 'alchemist_savant', name: 'Alchemist Savant', hd: 4, skillBase: 2, source: 'moe', maxLevel: 5, desc: 'Master potion brewer creating spellvials, alchemical mixtures, and universal potions (Max Lv.5).', isPrestige: true },
];


