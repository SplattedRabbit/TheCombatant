/**
 * @module    registryWorn
 * @summary   Worn magic items registry (Head, Face, Neck, Shoulders, Torso, Body, Wrists, Hands, Waist, Feet, Rings).
 * @exports   REGISTRY_WORN
 */

export const REGISTRY_WORN = {
  // === HEAD ===
  headband_of_intellect_2: {
    key: 'headband_of_intellect_2',
    name: 'Headband of Intellect +2',
    slot: 'head',
    aura: 'Faint Transmutation',
    effects: [{ type: 'attribute', target: 'int', value: 2, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Intelligence of +2.'
  },
  headband_of_intellect_4: {
    key: 'headband_of_intellect_4',
    name: 'Headband of Intellect +4',
    slot: 'head',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'attribute', target: 'int', value: 4, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Intelligence of +4.'
  },
  headband_of_intellect_6: {
    key: 'headband_of_intellect_6',
    name: 'Headband of Intellect +6',
    slot: 'head',
    aura: 'Strong Transmutation',
    effects: [{ type: 'attribute', target: 'int', value: 6, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Intelligence of +6.'
  },
  helm_of_telepathy: {
    key: 'helm_of_telepathy',
    name: 'Helm of Telepathy',
    slot: 'head',
    aura: 'Faint Divination',
    effects: [],
    activation: { actionType: 'standard', costType: 'unlimited', cost: 0, effectDescription: 'Detect thoughts at will; send telepathic message.' },
    description: 'Enables wearer to use detect thoughts at will and communicate telepathically.'
  },

  // === FACE ===
  goggles_of_night: {
    key: 'goggles_of_night',
    name: 'Goggles of Night',
    slot: 'face',
    aura: 'Faint Transmutation',
    effects: [{ type: 'special', target: 'darkvision', value: 60, bonusType: 'untyped' }],
    description: 'Grants darkvision out to 60 feet.'
  },
  eyes_of_the_eagle: {
    key: 'eyes_of_the_eagle',
    name: 'Eyes of the Eagle',
    slot: 'face',
    aura: 'Faint Divination',
    effects: [{ type: 'skill', target: 'spot', value: 5, bonusType: 'competence' }],
    description: 'Grants a +5 competence bonus on Spot checks.'
  },
  goggles_of_the_golden_sun: {
    key: 'goggles_of_the_golden_sun',
    name: 'Goggles of the Golden Sun',
    slot: 'face',
    setId: 'raiment_of_the_four',
    aura: 'Faint Evocation',
    effects: [{ type: 'skill', target: 'spot', value: 2, bonusType: 'competence' }],
    description: 'Part of Raiment of the Four. Grants +2 on Spot checks and immunity to blindness from bright light.'
  },

  // === NECK ===
  amulet_of_health_2: {
    key: 'amulet_of_health_2',
    name: 'Amulet of Health +2',
    slot: 'neck',
    aura: 'Faint Transmutation',
    effects: [{ type: 'attribute', target: 'con', value: 2, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Constitution of +2.'
  },
  amulet_of_health_4: {
    key: 'amulet_of_health_4',
    name: 'Amulet of Health +4',
    slot: 'neck',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'attribute', target: 'con', value: 4, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Constitution of +4.'
  },
  amulet_of_health_6: {
    key: 'amulet_of_health_6',
    name: 'Amulet of Health +6',
    slot: 'neck',
    aura: 'Strong Transmutation',
    effects: [{ type: 'attribute', target: 'con', value: 6, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Constitution of +6.'
  },
  amulet_of_natural_armor_1: {
    key: 'amulet_of_natural_armor_1',
    name: 'Amulet of Natural Armor +1',
    slot: 'neck',
    aura: 'Faint Transmutation',
    effects: [{ type: 'ac', target: 'natural', value: 1, bonusType: 'natural_enhancement' }],
    description: 'Enhances existing natural armor by +1.'
  },
  amulet_of_natural_armor_2: {
    key: 'amulet_of_natural_armor_2',
    name: 'Amulet of Natural Armor +2',
    slot: 'neck',
    aura: 'Faint Transmutation',
    effects: [{ type: 'ac', target: 'natural', value: 2, bonusType: 'natural_enhancement' }],
    description: 'Enhances existing natural armor by +2.'
  },
  amulet_of_natural_armor_3: {
    key: 'amulet_of_natural_armor_3',
    name: 'Amulet of Natural Armor +3',
    slot: 'neck',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'ac', target: 'natural', value: 3, bonusType: 'natural_enhancement' }],
    description: 'Enhances existing natural armor by +3.'
  },
  amulet_of_natural_armor_4: {
    key: 'amulet_of_natural_armor_4',
    name: 'Amulet of Natural Armor +4',
    slot: 'neck',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'ac', target: 'natural', value: 4, bonusType: 'natural_enhancement' }],
    description: 'Enhances existing natural armor by +4.'
  },
  amulet_of_natural_armor_5: {
    key: 'amulet_of_natural_armor_5',
    name: 'Amulet of Natural Armor +5',
    slot: 'neck',
    aura: 'Strong Transmutation',
    effects: [{ type: 'ac', target: 'natural', value: 5, bonusType: 'natural_enhancement' }],
    description: 'Enhances existing natural armor by +5.'
  },
  periapt_of_wisdom_2: {
    key: 'periapt_of_wisdom_2',
    name: 'Periapt of Wisdom +2',
    slot: 'neck',
    aura: 'Faint Transmutation',
    effects: [{ type: 'attribute', target: 'wis', value: 2, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Wisdom of +2.'
  },
  periapt_of_wisdom_4: {
    key: 'periapt_of_wisdom_4',
    name: 'Periapt of Wisdom +4',
    slot: 'neck',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'attribute', target: 'wis', value: 4, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Wisdom of +4.'
  },
  periapt_of_wisdom_6: {
    key: 'periapt_of_wisdom_6',
    name: 'Periapt of Wisdom +6',
    slot: 'neck',
    aura: 'Strong Transmutation',
    effects: [{ type: 'attribute', target: 'wis', value: 6, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Wisdom of +6.'
  },
  periapt_of_the_sullying_horn: {
    key: 'periapt_of_the_sullying_horn',
    name: 'Periapt of the Sullying Horn',
    slot: 'neck',
    setId: 'raiment_of_the_four',
    aura: 'Faint Abjuration',
    effects: [{ type: 'save', target: 'fort', value: 1, bonusType: 'resistance' }],
    description: 'Part of Raiment of the Four. Grants +1 resistance on Fortitude saves.'
  },
  amulet_of_teamwork: {
    key: 'amulet_of_teamwork',
    name: 'Amulet of Teamwork',
    slot: 'neck',
    setId: 'wraiths_woe',
    aura: 'Faint Divination',
    effects: [{ type: 'damage', target: 'melee_atk', value: 1, bonusType: 'competence' }],
    description: "Part of Wraith's Woe. Grants +1 competence bonus on melee damage when flanking."
  },

  // === SHOULDERS ===
  cloak_of_resistance_1: {
    key: 'cloak_of_resistance_1',
    name: 'Cloak of Resistance +1',
    slot: 'shoulders',
    aura: 'Faint Abjuration',
    effects: [{ type: 'save', target: 'all', value: 1, bonusType: 'resistance' }],
    description: 'Offers a +1 resistance bonus on all saving throws.'
  },
  cloak_of_resistance_2: {
    key: 'cloak_of_resistance_2',
    name: 'Cloak of Resistance +2',
    slot: 'shoulders',
    aura: 'Faint Abjuration',
    effects: [{ type: 'save', target: 'all', value: 2, bonusType: 'resistance' }],
    description: 'Offers a +2 resistance bonus on all saving throws.'
  },
  cloak_of_resistance_3: {
    key: 'cloak_of_resistance_3',
    name: 'Cloak of Resistance +3',
    slot: 'shoulders',
    aura: 'Moderate Abjuration',
    effects: [{ type: 'save', target: 'all', value: 3, bonusType: 'resistance' }],
    description: 'Offers a +3 resistance bonus on all saving throws.'
  },
  cloak_of_resistance_4: {
    key: 'cloak_of_resistance_4',
    name: 'Cloak of Resistance +4',
    slot: 'shoulders',
    aura: 'Moderate Abjuration',
    effects: [{ type: 'save', target: 'all', value: 4, bonusType: 'resistance' }],
    description: 'Offers a +4 resistance bonus on all saving throws.'
  },
  cloak_of_resistance_5: {
    key: 'cloak_of_resistance_5',
    name: 'Cloak of Resistance +5',
    slot: 'shoulders',
    aura: 'Strong Abjuration',
    effects: [{ type: 'save', target: 'all', value: 5, bonusType: 'resistance' }],
    description: 'Offers a +5 resistance bonus on all saving throws.'
  },
  cloak_of_charisma_2: {
    key: 'cloak_of_charisma_2',
    name: 'Cloak of Charisma +2',
    slot: 'shoulders',
    aura: 'Faint Transmutation',
    effects: [{ type: 'attribute', target: 'cha', value: 2, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Charisma of +2.'
  },
  cloak_of_charisma_4: {
    key: 'cloak_of_charisma_4',
    name: 'Cloak of Charisma +4',
    slot: 'shoulders',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'attribute', target: 'cha', value: 4, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Charisma of +4.'
  },
  cloak_of_charisma_6: {
    key: 'cloak_of_charisma_6',
    name: 'Cloak of Charisma +6',
    slot: 'shoulders',
    aura: 'Strong Transmutation',
    effects: [{ type: 'attribute', target: 'cha', value: 6, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Charisma of +6.'
  },
  cloak_of_displacement_minor: {
    key: 'cloak_of_displacement_minor',
    name: 'Cloak of Displacement (Minor)',
    slot: 'shoulders',
    aura: 'Faint Illusion',
    effects: [{ type: 'special', target: 'concealment', value: 20, bonusType: 'untyped' }],
    description: 'Distorts light around wearer, granting a 20% miss chance.'
  },
  cloak_of_the_bat: {
    key: 'cloak_of_the_bat',
    name: 'Cloak of the Bat',
    slot: 'shoulders',
    setId: 'wraiths_woe',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'skill', target: 'hide', value: 5, bonusType: 'competence' }],
    description: "Part of Wraith's Woe. Grants +5 competence bonus on Hide checks and flight in darkness."
  },
  cloak_of_the_cat: {
    key: 'cloak_of_the_cat',
    name: 'Cloak of the Cat',
    slot: 'shoulders',
    setId: 'garb_of_the_hunting_cat',
    aura: 'Faint Transmutation',
    effects: [{ type: 'skill', target: 'balance', value: 4, bonusType: 'competence' }],
    description: 'Part of Garb of the Hunting Cat. Grants +4 on Balance and feline reflexes.'
  },

  // === TORSO & BODY ===
  vest_of_resistance_2: {
    key: 'vest_of_resistance_2',
    name: 'Vest of Resistance +2',
    slot: 'torso',
    aura: 'Faint Abjuration',
    effects: [{ type: 'save', target: 'all', value: 2, bonusType: 'resistance' }],
    description: 'Provides a +2 resistance bonus on all saving throws.'
  },
  robe_of_the_archmagi: {
    key: 'robe_of_the_archmagi',
    name: 'Robe of the Archmagi',
    slot: 'body',
    aura: 'Strong Varied',
    effects: [
      { type: 'ac', target: 'armor', value: 5, bonusType: 'armor' },
      { type: 'save', target: 'all', value: 4, bonusType: 'resistance' },
      { type: 'special', target: 'spell_resistance', value: 18, bonusType: 'untyped' },
      { type: 'special', target: 'spell_penetration', value: 2, bonusType: 'enhancement' }
    ],
    description: 'Grants +5 armor bonus to AC, spell resistance 18, +4 resistance on saves, +2 to overcome SR.'
  },

  // === WRISTS ===
  bracers_of_armor_1: {
    key: 'bracers_of_armor_1',
    name: 'Bracers of Armor +1',
    slot: 'wrists',
    aura: 'Moderate Conjuration',
    effects: [{ type: 'ac', target: 'armor', value: 1, bonusType: 'armor' }],
    description: 'Surrounds wearer with invisible force field giving +1 armor bonus to AC.'
  },
  bracers_of_armor_2: {
    key: 'bracers_of_armor_2',
    name: 'Bracers of Armor +2',
    slot: 'wrists',
    aura: 'Moderate Conjuration',
    effects: [{ type: 'ac', target: 'armor', value: 2, bonusType: 'armor' }],
    description: 'Surrounds wearer with invisible force field giving +2 armor bonus to AC.'
  },
  bracers_of_armor_3: {
    key: 'bracers_of_armor_3',
    name: 'Bracers of Armor +3',
    slot: 'wrists',
    aura: 'Moderate Conjuration',
    effects: [{ type: 'ac', target: 'armor', value: 3, bonusType: 'armor' }],
    description: 'Surrounds wearer with invisible force field giving +3 armor bonus to AC.'
  },
  bracers_of_armor_4: {
    key: 'bracers_of_armor_4',
    name: 'Bracers of Armor +4',
    slot: 'wrists',
    aura: 'Moderate Conjuration',
    effects: [{ type: 'ac', target: 'armor', value: 4, bonusType: 'armor' }],
    description: 'Surrounds wearer with invisible force field giving +4 armor bonus to AC.'
  },
  bracers_of_armor_5: {
    key: 'bracers_of_armor_5',
    name: 'Bracers of Armor +5',
    slot: 'wrists',
    aura: 'Moderate Conjuration',
    effects: [{ type: 'ac', target: 'armor', value: 5, bonusType: 'armor' }],
    description: 'Surrounds wearer with invisible force field giving +5 armor bonus to AC.'
  },
  bracers_of_armor_6: {
    key: 'bracers_of_armor_6',
    name: 'Bracers of Armor +6',
    slot: 'wrists',
    aura: 'Moderate Conjuration',
    effects: [{ type: 'ac', target: 'armor', value: 6, bonusType: 'armor' }],
    description: 'Surrounds wearer with invisible force field giving +6 armor bonus to AC.'
  },
  bracers_of_archery_lesser: {
    key: 'bracers_of_archery_lesser',
    name: 'Bracers of Archery (Lesser)',
    slot: 'wrists',
    aura: 'Faint Transmutation',
    effects: [{ type: 'damage', target: 'ranged_atk', value: 1, bonusType: 'competence' }],
    description: 'Grants proficiency with any bow and +1 competence bonus on attack rolls with bows.'
  },

  // === HANDS ===
  gloves_of_dexterity_2: {
    key: 'gloves_of_dexterity_2',
    name: 'Gloves of Dexterity +2',
    slot: 'hands',
    aura: 'Faint Transmutation',
    effects: [{ type: 'attribute', target: 'dex', value: 2, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Dexterity of +2.'
  },
  gloves_of_dexterity_4: {
    key: 'gloves_of_dexterity_4',
    name: 'Gloves of Dexterity +4',
    slot: 'hands',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'attribute', target: 'dex', value: 4, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Dexterity of +4.'
  },
  gloves_of_dexterity_6: {
    key: 'gloves_of_dexterity_6',
    name: 'Gloves of Dexterity +6',
    slot: 'hands',
    aura: 'Strong Transmutation',
    effects: [{ type: 'attribute', target: 'dex', value: 6, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Dexterity of +6.'
  },
  gauntlets_of_ogre_power: {
    key: 'gauntlets_of_ogre_power',
    name: 'Gauntlets of Ogre Power',
    slot: 'hands',
    aura: 'Faint Transmutation',
    effects: [{ type: 'attribute', target: 'str', value: 2, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Strength of +2.'
  },
  gloves_of_the_starry_sky: {
    key: 'gloves_of_the_starry_sky',
    name: 'Gloves of the Starry Sky',
    slot: 'hands',
    setId: 'raiment_of_the_four',
    aura: 'Faint Evocation',
    effects: [{ type: 'skill', target: 'concentration', value: 2, bonusType: 'competence' }],
    description: 'Part of Raiment of the Four. Grants +2 on Concentration checks and light emissions.'
  },
  gauntlets_of_the_panther: {
    key: 'gauntlets_of_the_panther',
    name: 'Gauntlets of the Panther',
    slot: 'hands',
    setId: 'garb_of_the_hunting_cat',
    aura: 'Faint Transmutation',
    effects: [{ type: 'skill', target: 'climb', value: 4, bonusType: 'competence' }],
    description: 'Part of Garb of the Hunting Cat. Grants +4 competence bonus on Climb checks.'
  },

  // === WAIST ===
  belt_of_giant_strength_2: {
    key: 'belt_of_giant_strength_2',
    name: 'Belt of Giant Strength +2',
    slot: 'waist',
    aura: 'Faint Transmutation',
    effects: [{ type: 'attribute', target: 'str', value: 2, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Strength of +2.'
  },
  belt_of_giant_strength_4: {
    key: 'belt_of_giant_strength_4',
    name: 'Belt of Giant Strength +4',
    slot: 'waist',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'attribute', target: 'str', value: 4, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Strength of +4.'
  },
  belt_of_giant_strength_6: {
    key: 'belt_of_giant_strength_6',
    name: 'Belt of Giant Strength +6',
    slot: 'waist',
    aura: 'Strong Transmutation',
    effects: [{ type: 'attribute', target: 'str', value: 6, bonusType: 'enhancement' }],
    description: 'Grants an enhancement bonus to Strength of +6.'
  },
  monks_belt: {
    key: 'monks_belt',
    name: "Monk's Belt",
    slot: 'waist',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'ac', target: 'armor', value: 1, bonusType: 'untyped' }],
    description: 'Grants AC bonus and unarmed damage of a 5th-level monk.'
  },
  belt_of_battle: {
    key: 'belt_of_battle',
    name: 'Belt of Battle',
    slot: 'waist',
    aura: 'Moderate Transmutation',
    effects: [{ type: 'skill', target: 'ini', value: 2, bonusType: 'competence' }],
    charges: { current: 3, max: 3 },
    dailyUses: { current: 3, max: 3 },
    activation: {
      actionType: 'swift',
      costType: 'daily',
      cost: 1,
      effectDescription: '1 charge = Move action, 2 charges = Standard action, 3 charges = Full-round action.'
    },
    description: '+2 initiative. 3 charges/day: spend charges as swift action for extra action.'
  },

  // === FEET ===
  boots_of_speed: {
    key: 'boots_of_speed',
    name: 'Boots of Speed',
    slot: 'feet',
    aura: 'Moderate Transmutation',
    effects: [],
    dailyUses: { current: 10, max: 10 },
    activation: {
      actionType: 'free',
      costType: 'daily',
      cost: 1,
      effectDescription: 'Activates Haste effect for 1 round (up to 10 rounds/day).',
      appliedBuffKey: 'haste'
    },
    description: 'Free action: click heels for Haste up to 10 rounds/day.'
  },
  boots_of_striding_and_springing: {
    key: 'boots_of_striding_and_springing',
    name: 'Boots of Striding and Springing',
    slot: 'feet',
    aura: 'Faint Transmutation',
    effects: [
      { type: 'speed', target: 'speed', value: 10, bonusType: 'enhancement' },
      { type: 'skill', target: 'jump', value: 5, bonusType: 'competence' }
    ],
    description: '+10 ft. base land speed and +5 competence bonus on Jump checks.'
  },
  boots_of_elvenkind: {
    key: 'boots_of_elvenkind',
    name: 'Boots of Elvenkind',
    slot: 'feet',
    aura: 'Faint Illusion',
    effects: [{ type: 'skill', target: 'move_silently', value: 5, bonusType: 'competence' }],
    description: '+5 competence bonus on Move Silently checks.'
  },
  boots_of_the_big_sky: {
    key: 'boots_of_the_big_sky',
    name: 'Boots of the Big Sky',
    slot: 'feet',
    setId: 'raiment_of_the_four',
    aura: 'Faint Transmutation',
    effects: [{ type: 'skill', target: 'jump', value: 2, bonusType: 'competence' }],
    description: 'Part of Raiment of the Four. Grants +2 on Jump checks.'
  },
  boots_of_the_panther: {
    key: 'boots_of_the_panther',
    name: 'Boots of the Panther',
    slot: 'feet',
    setId: 'garb_of_the_hunting_cat',
    aura: 'Faint Transmutation',
    effects: [{ type: 'skill', target: 'move_silently', value: 3, bonusType: 'competence' }],
    description: 'Part of Garb of the Hunting Cat. Grants +3 competence bonus on Move Silently checks.'
  },

  // === RINGS ===
  ring_of_protection_1: {
    key: 'ring_of_protection_1',
    name: 'Ring of Protection +1',
    slot: 'ring1',
    aura: 'Faint Abjuration',
    effects: [{ type: 'ac', target: 'deflection', value: 1, bonusType: 'deflection' }],
    description: 'Continual +1 deflection bonus to AC.'
  },
  ring_of_protection_2: {
    key: 'ring_of_protection_2',
    name: 'Ring of Protection +2',
    slot: 'ring1',
    aura: 'Faint Abjuration',
    effects: [{ type: 'ac', target: 'deflection', value: 2, bonusType: 'deflection' }],
    description: 'Continual +2 deflection bonus to AC.'
  },
  ring_of_protection_3: {
    key: 'ring_of_protection_3',
    name: 'Ring of Protection +3',
    slot: 'ring1',
    aura: 'Moderate Abjuration',
    effects: [{ type: 'ac', target: 'deflection', value: 3, bonusType: 'deflection' }],
    description: 'Continual +3 deflection bonus to AC.'
  },
  ring_of_protection_4: {
    key: 'ring_of_protection_4',
    name: 'Ring of Protection +4',
    slot: 'ring1',
    aura: 'Moderate Abjuration',
    effects: [{ type: 'ac', target: 'deflection', value: 4, bonusType: 'deflection' }],
    description: 'Continual +4 deflection bonus to AC.'
  },
  ring_of_protection_5: {
    key: 'ring_of_protection_5',
    name: 'Ring of Protection +5',
    slot: 'ring1',
    aura: 'Strong Abjuration',
    effects: [{ type: 'ac', target: 'deflection', value: 5, bonusType: 'deflection' }],
    description: 'Continual +5 deflection bonus to AC.'
  },
  ring_of_sustenance: {
    key: 'ring_of_sustenance',
    name: 'Ring of Sustenance',
    slot: 'ring1',
    aura: 'Faint Conjuration',
    effects: [],
    description: 'Provides continual nourishment; requires only 2 hours of sleep per day.'
  },
  ring_of_invisibility: {
    key: 'ring_of_invisibility',
    name: 'Ring of Invisibility',
    slot: 'ring1',
    aura: 'Faint Illusion',
    effects: [],
    activation: {
      actionType: 'standard',
      costType: 'unlimited',
      cost: 0,
      effectDescription: 'Activates Invisibility on the wearer at will.',
      appliedBuffKey: 'invisibility'
    },
    description: 'Standard action: activates Invisibility as the spell at will.'
  },
  ring_of_dread: {
    key: 'ring_of_dread',
    name: 'Ring of Dread',
    slot: 'ring1',
    setId: 'wraiths_woe',
    aura: 'Faint Necromancy',
    effects: [{ type: 'save', target: 'wil', value: 1, bonusType: 'resistance' }],
    description: "Part of Wraith's Woe. Grants +1 resistance bonus on Will saves."
  },

  // === CAMPAIGN RELIC SETS ===
  // 1. Vestments of the Silent Crane
  wraps_of_the_silent_crane: {
    key: 'wraps_of_the_silent_crane',
    name: 'Wraps of the Silent Crane',
    slot: 'wrists',
    setId: 'vestments_of_the_silent_crane',
    aura: 'Faint Abjuration',
    effects: [
      { type: 'ac', target: 'armor', value: 2, bonusType: 'armor' },
      { type: 'skill', target: 'balance', value: 2, bonusType: 'competence' },
      { type: 'skill', target: 'move_silently', value: 2, bonusType: 'competence' }
    ],
    description: 'Part of Vestments of the Silent Crane. Grants +2 Armor bonus to AC (stacks for unarmored Monks) and +2 Competence on Balance and Move Silently.'
  },
  steps_of_the_silent_crane: {
    key: 'steps_of_the_silent_crane',
    name: 'Steps of the Silent Crane',
    slot: 'feet',
    setId: 'vestments_of_the_silent_crane',
    aura: 'Faint Transmutation',
    effects: [
      { type: 'speed', target: 'speed', value: 10, bonusType: 'enhancement' },
      { type: 'skill', target: 'tumble', value: 5, bonusType: 'competence' }
    ],
    description: 'Part of Vestments of the Silent Crane. Increases speed by +10 ft. and grants +5 Competence bonus on Tumble.'
  },
  belt_of_unbroken_breath: {
    key: 'belt_of_unbroken_breath',
    name: 'Belt of Unbroken Breath',
    slot: 'waist',
    setId: 'vestments_of_the_silent_crane',
    aura: 'Faint Transmutation',
    effects: [{ type: 'attribute', target: 'wis', value: 2, bonusType: 'enhancement' }],
    description: 'Part of Vestments of the Silent Crane. Grants +2 Enhancement bonus to Wisdom.'
  },
  circlet_of_inner_stillness: {
    key: 'circlet_of_inner_stillness',
    name: 'Circlet of Inner Calm',
    slot: 'head',
    setId: 'vestments_of_the_silent_crane',
    aura: 'Faint Abjuration',
    effects: [{ type: 'save', target: 'wil', value: 2, bonusType: 'resistance' }],
    description: 'Part of Vestments of the Silent Crane. Grants +2 Resistance bonus on Will saves and immunity to magical fear.'
  },

  // 2. Armor of the Nightveil
  blade_bandolier_of_the_nightveil: {
    key: 'blade_bandolier_of_the_nightveil',
    name: 'Blade Bandolier of the Nightveil',
    slot: 'torso',
    setId: 'armor_of_the_nightveil',
    aura: 'Faint Transmutation',
    effects: [{ type: 'damage', target: 'ranged_atk', value: 1, bonusType: 'competence', condition: 'within 30 ft.' }],
    description: 'Part of Armor of the Nightveil. Masterwork throwing-dagger bandolier (Free Action draw). +1 Competence on ranged attacks within 30 ft.; drawn daggers count as magic.'
  },
  hood_of_the_nightveil: {
    key: 'hood_of_the_nightveil',
    name: 'Hood of the Nightveil',
    slot: 'head',
    setId: 'armor_of_the_nightveil',
    aura: 'Faint Illusion',
    effects: [{ type: 'skill', target: 'hide', value: 5, bonusType: 'competence' }],
    description: 'Part of Armor of the Nightveil. Grants +5 Competence on Hide and allows Hide in light cover or shadowy illumination.'
  },
  gloves_of_shadowfingers: {
    key: 'gloves_of_shadowfingers',
    name: 'Gloves of Shadowfingers',
    slot: 'hands',
    setId: 'armor_of_the_nightveil',
    aura: 'Faint Transmutation',
    effects: [
      { type: 'attribute', target: 'dex', value: 2, bonusType: 'enhancement' },
      { type: 'skill', target: 'sleight_of_hand', value: 2, bonusType: 'untyped' }
    ],
    description: 'Part of Armor of the Nightveil. Grants +2 Enhancement bonus to Dexterity and +2 on Sleight of Hand.'
  },
  boots_of_the_silent_blade: {
    key: 'boots_of_the_silent_blade',
    name: 'Boots of the Silent Blade',
    slot: 'feet',
    setId: 'armor_of_the_nightveil',
    aura: 'Faint Transmutation',
    effects: [{ type: 'skill', target: 'move_silently', value: 5, bonusType: 'competence' }],
    description: 'Part of Armor of the Nightveil. Grants +5 Competence on Move Silently and allows a 10-ft. step if not moving normally.'
  },

  // 3. Garb of the Ash Stalker
  scout_visor_of_the_ash_stalker: {
    key: 'scout_visor_of_the_ash_stalker',
    name: "Scout's Visor of the Ashstalker",
    slot: 'face',
    setId: 'garb_of_the_ash_stalker',
    aura: 'Faint Divination',
    effects: [
      { type: 'skill', target: 'spot', value: 4, bonusType: 'competence' },
      { type: 'skill', target: 'survival', value: 4, bonusType: 'competence' }
    ],
    description: 'Part of Garb of the Ashstalker. Grants +4 Competence on Spot and Survival and reduces range penalties by 2 (+15 ft. effective range).'
  },
  bracers_of_the_ash_stalker: {
    key: 'bracers_of_the_ash_stalker',
    name: 'Bracers of the Ashstalker',
    slot: 'wrists',
    setId: 'garb_of_the_ash_stalker',
    aura: 'Faint Evocation',
    effects: [
      { type: 'damage', target: 'ranged_atk', value: 1, bonusType: 'competence', condition: 'with bows' },
      { type: 'damage', target: 'ranged_dmg', value: 1, bonusType: 'competence', condition: 'with bows' }
    ],
    description: 'Part of Garb of the Ashstalker. Grants +1 Competence on attack and damage rolls with bows (scales with Manyshot/Rapid Shot).'
  },
  jerkin_of_the_ash_stalker: {
    key: 'jerkin_of_the_ash_stalker',
    name: 'Jerkin of the Ashstalker',
    slot: 'body',
    setId: 'garb_of_the_ash_stalker',
    aura: 'Faint Abjuration',
    effects: [{ type: 'ac', target: 'armor', value: 5, bonusType: 'armor' }],
    description: 'Part of Garb of the Ashstalker. +2 Studded Leather: +5 Armor bonus to AC (Max Dex +5, 0 ACP) and Cold/Fire Resistance 5.'
  },
  cloak_of_the_windrunner: {
    key: 'cloak_of_the_windrunner',
    name: 'Cloak of the Windrunner',
    slot: 'shoulders',
    setId: 'garb_of_the_ash_stalker',
    aura: 'Faint Abjuration',
    effects: [
      { type: 'save', target: 'ref', value: 2, bonusType: 'resistance' },
      { type: 'save', target: 'fort', value: 2, bonusType: 'resistance' },
      { type: 'skill', target: 'hide', value: 5, bonusType: 'circumstance', condition: 'in natural or ruined terrain' }
    ],
    description: 'Part of Garb of the Ashstalker. Grants +2 Resistance on Reflex and Fortitude saves and +5 on Hide in natural or ruined terrain.'
  },

  // 4. Armor of the Awakened Core
  heart_reliquary_of_the_awakened_core: {
    key: 'heart_reliquary_of_the_awakened_core',
    name: 'Heart Reliquary of the Awakened Core',
    slot: 'relic1',
    setId: 'armor_of_the_awakened_core',
    aura: 'Faint Transmutation',
    effects: [
      { type: 'attribute', target: 'wis', value: 2, bonusType: 'enhancement' },
      { type: 'skill', target: 'concentration', value: 2, bonusType: 'untyped' }
    ],
    description: 'Part of Plating of the Awakened Core. Grants +2 Enhancement bonus to Wisdom and +2 on Concentration checks.'
  },
  gauntlets_of_the_awakened_core: {
    key: 'gauntlets_of_the_awakened_core',
    name: 'Gauntlets of the Awakened Core',
    slot: 'hands',
    setId: 'armor_of_the_awakened_core',
    aura: 'Faint Conjuration',
    effects: [],
    description: 'Part of Plating of the Awakened Core. All cast healing spells heal an additional +2 HP per spell level (e.g. +6 HP on Cure Serious Wounds).'
  },
  pauldrons_of_the_bastion: {
    key: 'pauldrons_of_the_bastion',
    name: 'Pauldrons of the Bastion',
    slot: 'shoulders',
    setId: 'armor_of_the_awakened_core',
    aura: 'Moderate Abjuration',
    effects: [{ type: 'save', target: 'all', value: 2, bonusType: 'resistance' }],
    description: 'Part of Plating of the Awakened Core. Grants +2 Resistance on all saving throws and 25% chance to negate critical hits and sneak attacks (Light Fortification).'
  },
  greaves_of_the_unyielding: {
    key: 'greaves_of_the_unyielding',
    name: 'Greaves of the Unyielding',
    slot: 'feet',
    setId: 'armor_of_the_awakened_core',
    aura: 'Faint Transmutation',
    effects: [{ type: 'speed', target: 'speed', value: 10, bonusType: 'untyped' }],
    description: 'Part of Plating of the Awakened Core. Offsets heavy armor speed penalty by +10 ft. and grants +4 Stability bonus vs. Bull Rush and Trip.'
  },

  // === STANDALONE CAMPAIGN RELICS ===
  bracers_of_the_broken_chain: {
    key: 'bracers_of_the_broken_chain',
    name: 'Bracers of the Broken Chain',
    slot: 'wrists',
    aura: 'Moderate Abjuration',
    effects: [
      { type: 'ac', target: 'armor', value: 2, bonusType: 'armor' },
      { type: 'save', target: 'wil', value: 3, bonusType: 'resistance', condition: 'vs. fear and charm' }
    ],
    dailyUses: { current: 2, max: 2 },
    activation: {
      actionType: 'free',
      costType: 'daily',
      cost: 1,
      effectDescription: 'Unyielding Strike: Target must succeed on a Fortitude save (DC 10 + 1/2 level + WIS mod) or be dazed for 1 round.'
    },
    description: 'Grants +2 Armor bonus to AC and +3 Resistance bonus on Will saves vs. fear and charm. 2/day: Unyielding Strike (Fort DC 10 + 1/2 level + WIS mod or dazed 1 round).'
  },
  cloak_of_the_ash_warden: {
    key: 'cloak_of_the_ash_warden',
    name: 'Cloak of the Ash Warden',
    slot: 'shoulders',
    aura: 'Moderate Conjuration',
    effects: [
      { type: 'save', target: 'all', value: 2, bonusType: 'resistance' },
      { type: 'skill', target: 'move_silently', value: 5, bonusType: 'circumstance', condition: 'in ruins or smoke' },
      { type: 'skill', target: 'hide', value: 5, bonusType: 'circumstance', condition: 'in ruins or smoke' }
    ],
    dailyUses: { current: 1, max: 1 },
    activation: {
      actionType: 'move',
      costType: 'daily',
      cost: 1,
      effectDescription: 'Shadow Step: Teleport up to 30 ft. as a Move Action without provoking attacks of opportunity.'
    },
    description: 'Grants +2 Resistance bonus on all saving throws and +5 on Move Silently and Hide in ruins or smoke. 1/day: Shadow Step (30 ft. teleport as Move Action without AoO).'
  }
};
