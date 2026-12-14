/**
 * @module    magicItemSets
 * @summary   D&D 3.5e Magic Item Compendium standard item set definitions and piece bonuses.
 * @exports   MAGIC_ITEM_SETS
 */

export const MAGIC_ITEM_SETS = {
  raiment_of_the_four: {
    id: 'raiment_of_the_four',
    name: 'Raiment of the Four',
    source: 'Magic Item Compendium',
    description: 'A sacred vestment set harnessing the four elemental principles.',
    items: ['gloves_of_the_starry_sky', 'boots_of_the_big_sky', 'goggles_of_the_golden_sun', 'periapt_of_the_sullying_horn'],
    bonuses: [
      {
        requiredPieces: 2,
        description: '+2 Resistance bonus on all saving throws.',
        effects: [{ type: 'save', target: 'all', value: 2, bonusType: 'resistance' }]
      },
      {
        requiredPieces: 3,
        description: '+10 ft. Enhancement bonus to base speed.',
        effects: [{ type: 'speed', target: 'speed', value: 10, bonusType: 'enhancement' }]
      },
      {
        requiredPieces: 4,
        description: '+2 Deflection bonus to AC.',
        effects: [{ type: 'ac', target: 'deflection', value: 2, bonusType: 'deflection' }]
      }
    ]
  },
  wraiths_woe: {
    id: 'wraiths_woe',
    name: "Wraith's Woe",
    source: 'Magic Item Compendium',
    description: 'Forged to battle the incorporeal terrors of the night.',
    items: ['amulet_of_teamwork', 'ring_of_dread', 'cloak_of_the_bat'],
    bonuses: [
      {
        requiredPieces: 2,
        description: '+2 Dodge AC bonus.',
        effects: [{ type: 'ac', target: 'dodge', value: 2, bonusType: 'dodge' }]
      },
      {
        requiredPieces: 3,
        description: '+4 Insight bonus to Initiative.',
        effects: [{ type: 'skill', target: 'ini', value: 4, bonusType: 'insight' }]
      }
    ]
  },
  garb_of_the_hunting_cat: {
    id: 'garb_of_the_hunting_cat',
    name: 'Garb of the Hunting Cat',
    source: 'Magic Item Compendium',
    description: 'Attuned to feline agility and predatory stealth.',
    items: ['boots_of_the_panther', 'cloak_of_the_cat', 'gauntlets_of_the_panther'],
    bonuses: [
      {
        requiredPieces: 2,
        description: '+5 Competence bonus on Move Silently and Hide.',
        effects: [
          { type: 'skill', target: 'move_silently', value: 5, bonusType: 'competence' },
          { type: 'skill', target: 'hide', value: 5, bonusType: 'competence' }
        ]
      },
      {
        requiredPieces: 3,
        description: '+2 Competence bonus on attack rolls.',
        effects: [{ type: 'damage', target: 'ranged_atk', value: 2, bonusType: 'competence' }]
      }
    ]
  },
  vestments_of_the_silent_crane: {
    id: 'vestments_of_the_silent_crane',
    name: 'Vestments of the Silent Crane',
    source: 'Campaign Relic Set',
    description: 'Ancient temple-guardian vestments of ash-gray linen, blackened leather, and woven silver thread.',
    items: ['wraps_of_the_silent_crane', 'steps_of_the_silent_crane', 'belt_of_unbroken_breath', 'circlet_of_inner_stillness'],
    bonuses: [
      {
        requiredPieces: 2,
        description: 'Dancing Focus: When you use Acrobatic Strike (PHB II) and hit, you gain a +2 Dodge bonus to AC until the start of your next turn.',
        effects: []
      },
      {
        requiredPieces: 4,
        description: 'Echo of the Crane: Once per round on a successful unarmed strike, deal +1d6 Force damage (bypasses DR and hits incorporeal creatures fully) and push the target 5 ft. back on a failed Fortitude save (DC 10 + 1/2 level + WIS mod).',
        effects: []
      }
    ]
  },
  armor_of_the_nightveil: {
    id: 'armor_of_the_nightveil',
    name: 'Armor of the Nightveil',
    source: 'Campaign Relic Set',
    description: 'Matte-black shadow leather with inlaid obsidian buckles, crafted for silent infiltrators.',
    items: ['blade_bandolier_of_the_nightveil', 'hood_of_the_nightveil', 'gloves_of_shadowfingers', 'boots_of_the_silent_blade'],
    bonuses: [
      {
        requiredPieces: 2,
        description: 'Deadly Precision: Increases Sneak Attack range with thrown weapons from 30 ft. to 45 ft.',
        effects: []
      },
      {
        requiredPieces: 4,
        description: 'Phantom Blade: Once per round (Free Action), return a thrown dagger to your bandolier as a shadow echo; if the attack was a Sneak Attack, it deals +1d6 additional Sneak Attack damage.',
        effects: []
      }
    ]
  },
  garb_of_the_ash_stalker: {
    id: 'garb_of_the_ash_stalker',
    name: 'Garb of the Ashstalker',
    source: 'Campaign Relic Set',
    description: 'Supple smoke-gray ranger leather with petrified wood and brass fittings, designed for sharpshooters.',
    items: ['scout_visor_of_the_ash_stalker', 'bracers_of_the_ash_stalker', 'jerkin_of_the_ash_stalker', 'cloak_of_the_windrunner'],
    bonuses: [
      {
        requiredPieces: 2,
        description: 'Piercing Gaze: Your bow attacks ignore concealment (20% miss chance) caused by fog, smoke, ash storms, or shadowy illumination.',
        effects: []
      },
      {
        requiredPieces: 4,
        description: 'Heartseeker Volley: Once per encounter during a Full Attack or Manyshot, every arrow gains a +2 Insight bonus on attack rolls and deals +1d8 precision damage against your Favored Enemy (or a target you already hit this round).',
        effects: []
      }
    ]
  },
  armor_of_the_awakened_core: {
    id: 'armor_of_the_awakened_core',
    name: 'Plating of the Awakened Core',
    source: 'Campaign Relic Set',
    description: 'Heavy white-gold plate components and rune cores designed to integrate into a construct chassis.',
    items: ['heart_reliquary_of_the_awakened_core', 'gauntlets_of_the_awakened_core', 'pauldrons_of_the_bastion', 'greaves_of_the_unyielding'],
    bonuses: [
      {
        requiredPieces: 2,
        description: 'Overflowing Lifeblood: Whenever the cleric heals an ally with a spell of 1st level or higher, the cleric gains temporary HP equal to 2x spell level (for 1 minute).',
        effects: []
      },
      {
        requiredPieces: 4,
        description: 'Aura of the Unbreakable: All allies within 15 ft. of the construct gain a +1 Morale bonus to AC and saving throws. Additionally, 1/day as a Swift Action, the cleric may cast a healing spell without provoking attacks of opportunity.',
        effects: []
      }
    ]
  }
};
