/**
 * @module    skillTricks-data
 * @summary   Complete static database of all 42 Skill Tricks from Complete Scoundrel (CS).
 * @exports   SKILL_TRICKS_REGISTRY
 */

export const SKILL_TRICKS_REGISTRY = {
  // --- INTERACTION TRICKS ---
  assume_quirk: {
    key: 'assume_quirk',
    name: 'Assume Quirk',
    category: 'interaction',
    prerequisites: {
      skills: { disguise: 5 }
    },
    benefit: 'When impersonating a particular individual, you can eliminate the normal Spot bonus granted to a viewer familiar with that individual.'
  },
  group_fake_out: {
    key: 'group_fake_out',
    name: 'Group Fake-Out',
    category: 'interaction',
    prerequisites: {
      skills: { bluff: 8 }
    },
    benefit: 'You can perform a feint in combat against multiple opponents simultaneously.'
  },
  never_outnumbered: {
    key: 'never_outnumbered',
    name: 'Never Outnumbered',
    category: 'interaction',
    prerequisites: {
      skills: { intimidate: 8 }
    },
    benefit: 'You can demoralize multiple foes in combat simultaneously.'
  },
  second_impression: {
    key: 'second_impression',
    name: 'Second Impression',
    category: 'interaction',
    prerequisites: {
      skills: { bluff: 5, disguise: 5 }
    },
    benefit: 'If an observer sees through your disguise with a successful Spot check, you can attempt a Bluff check to convince him that he\'s mistaken.'
  },
  social_recovery: {
    key: 'social_recovery',
    name: 'Social Recovery',
    category: 'interaction',
    prerequisites: {
      skills: { bluff: 8, diplomacy: 5 }
    },
    benefit: 'If your Diplomacy check to influence an NPC\'s attitude fails, you can make a Bluff check at a -10 penalty to replace it.'
  },
  timely_misdirection: {
    key: 'timely_misdirection',
    name: 'Timely Misdirection',
    category: 'interaction',
    prerequisites: {
      skills: { bluff: 8 }
    },
    benefit: 'If you succeed on a Bluff check to feint in combat, your opponent can\'t make any attacks of opportunity against you until the start of its next turn.'
  },

  // --- MANIPULATION TRICKS ---
  clever_improviser: {
    key: 'clever_improviser',
    name: 'Clever Improviser',
    category: 'manipulation',
    prerequisites: {
      skills: { disable_device: 5, open_lock: 5 }
    },
    benefit: 'When making a Disable Device or Open Lock check without using thieves\' tools, you ignore the normal -2 penalty.'
  },
  conceal_spellcasting: {
    key: 'conceal_spellcasting',
    name: 'Conceal Spellcasting',
    category: 'manipulation',
    prerequisites: {
      skills: { concentration: 1, sleight_of_hand: 5, spellcraft: 1 }
    },
    benefit: 'You can cast a spell without revealing that you are doing so by making a Sleight of Hand check opposed by onlookers\' Spot checks.'
  },
  easy_escape: {
    key: 'easy_escape',
    name: 'Easy Escape',
    category: 'manipulation',
    prerequisites: {
      skills: { escape_artist: 8 }
    },
    benefit: 'If you are Medium or smaller, you gain a +4 circumstance bonus on checks to escape a grapple or pin.'
  },
  false_theurgy: {
    key: 'false_theurgy',
    name: 'False Theurgy',
    category: 'manipulation',
    prerequisites: {
      skills: { spellcraft: 8 },
      special: { or_skills: ['bluff', 'sleight_of_hand'], ranks: 8 }
    },
    benefit: 'Your spell appears to be another spell of the same level.'
  },
  healing_hands: {
    key: 'healing_hands',
    name: 'Healing Hands',
    category: 'manipulation',
    prerequisites: {
      skills: { heal: 5 }
    },
    benefit: 'Heal 1d6 damage when you successfully stabilize a dying character.'
  },
  hidden_blade: {
    key: 'hidden_blade',
    name: 'Hidden Blade',
    category: 'manipulation',
    prerequisites: {
      skills: { sleight_of_hand: 5 },
      feats: ['quick_draw']
    },
    benefit: 'Draw hidden weapon as move action; treat foe as flat-footed.'
  },
  mosquito_bite: {
    key: 'mosquito_bite',
    name: 'Mosquito\'s Bite',
    category: 'manipulation',
    prerequisites: {
      skills: { sleight_of_hand: 12 }
    },
    benefit: 'Flat-footed target does not notice damage you deal with a light weapon until the start of your next turn.'
  },
  opening_tap: {
    key: 'opening_tap',
    name: 'Opening Tap',
    category: 'manipulation',
    prerequisites: {
      skills: { open_lock: 12 }
    },
    benefit: 'Open a lock as a swift action.'
  },
  quick_escape: {
    key: 'quick_escape',
    name: 'Quick Escape',
    category: 'manipulation',
    prerequisites: {
      skills: { escape_artist: 12 }
    },
    benefit: 'Escape from grapple or restraints as a move action.'
  },
  shrouded_dance: {
    key: 'shrouded_dance',
    name: 'Shrouded Dance',
    category: 'manipulation',
    prerequisites: {
      skills: { hide: 8, perform: 5 }
    },
    benefit: 'Use move action to gain concealment for 1 round.'
  },
  sudden_draw: {
    key: 'sudden_draw',
    name: 'Sudden Draw',
    category: 'manipulation',
    prerequisites: {
      skills: { sleight_of_hand: 8 },
      feats: ['quick_draw']
    },
    benefit: 'Draw hidden weapon as part of an attack of opportunity.'
  },
  whip_climber: {
    key: 'whip_climber',
    name: 'Whip Climber',
    category: 'manipulation',
    prerequisites: {
      skills: { use_rope: 5 },
      feats: ['whip_proficiency']
    },
    benefit: 'Use a whip as a grappling hook.'
  },

  // --- MENTAL TRICKS ---
  clarity_of_vision: {
    key: 'clarity_of_vision',
    name: 'Clarity of Vision',
    category: 'mental',
    prerequisites: {
      skills: { spot: 12 }
    },
    benefit: 'Notice invisible enemies for 1 round as a swift action.'
  },
  collector_of_stories: {
    key: 'collector_of_stories',
    name: 'Collector of Stories',
    category: 'mental',
    prerequisites: {
      special: { any_knowledge: 5 }
    },
    benefit: 'When you attempt a trained Knowledge check to identify a creature or to learn its special powers or vulnerabilities, you gain a +5 competence bonus on the check.'
  },
  listen_to_this: {
    key: 'listen_to_this',
    name: 'Listen to This',
    category: 'mental',
    prerequisites: {
      skills: { listen: 5 }
    },
    benefit: 'You can perfectly repeat what you\'ve recently heard by making a Perform check.'
  },
  magical_appraisal: {
    key: 'magical_appraisal',
    name: 'Magical Appraisal',
    category: 'mental',
    prerequisites: {
      skills: { appraise: 5, knowledge_arcana: 5, spellcraft: 12 }
    },
    benefit: 'Determine the properties of a magic item with an Appraise check.'
  },
  point_it_out: {
    key: 'point_it_out',
    name: 'Point It Out',
    category: 'mental',
    prerequisites: {
      skills: { spot: 8 }
    },
    benefit: 'You can point out a spotted target to an ally, granting them a free Spot check to see it.'
  },
  spot_the_weak_point: {
    key: 'spot_the_weak_point',
    name: 'Spot the Weak Point',
    category: 'mental',
    prerequisites: {
      skills: { spot: 12 }
    },
    benefit: 'As a standard action, make a Spot check against opponent\'s AC; if successful, your next attack is a touch attack.'
  },
  swift_concentration: {
    key: 'swift_concentration',
    name: 'Swift Concentration',
    category: 'mental',
    prerequisites: {
      skills: { concentration: 12 }
    },
    benefit: 'Maintain concentration on a spell or similar effect as a swift action.'
  },

  // --- MOVEMENT TRICKS ---
  acrobatic_backstab: {
    key: 'acrobatic_backstab',
    name: 'Acrobatic Backstab',
    category: 'movement',
    prerequisites: {
      skills: { tumble: 12 }
    },
    benefit: 'Move through foe\'s space to render it flat-footed against your next melee attack.'
  },
  back_on_your_feet: {
    key: 'back_on_your_feet',
    name: 'Back on Your Feet',
    category: 'movement',
    prerequisites: {
      skills: { tumble: 12 }
    },
    benefit: 'React immediately to stand up from prone as an immediate action without provoking attacks of opportunity.'
  },
  corner_perch: {
    key: 'corner_perch',
    name: 'Corner Perch',
    category: 'movement',
    prerequisites: {
      skills: { climb: 8 }
    },
    benefit: 'Perch in a chimney or corner to leave hands free.'
  },
  dismount_attack: {
    key: 'dismount_attack',
    name: 'Dismount Attack',
    category: 'movement',
    prerequisites: {
      skills: { ride: 5 }
    },
    benefit: 'Make a fast dismount from a moving mount to charge a foe.'
  },
  escape_attack: {
    key: 'escape_attack',
    name: 'Escape Attack',
    category: 'movement',
    prerequisites: {
      skills: { escape_artist: 8 }
    },
    benefit: 'Make an attack the same round you escape a grapple.'
  },
  extreme_leap: {
    key: 'extreme_leap',
    name: 'Extreme Leap',
    category: 'movement',
    prerequisites: {
      skills: { jump: 5 }
    },
    benefit: 'Horizontal jump of at least 10 feet allows 10 extra feet of movement that round.'
  },
  leaping_climber: {
    key: 'leaping_climber',
    name: 'Leaping Climber',
    category: 'movement',
    prerequisites: {
      skills: { climb: 5, jump: 5 }
    },
    benefit: 'Add jump distance to start of climb.'
  },
  nimble_charge: {
    key: 'nimble_charge',
    name: 'Nimble Charge',
    category: 'movement',
    prerequisites: {
      skills: { balance: 5 }
    },
    benefit: 'Run or charge across difficult or slippery surface without a Balance check.'
  },
  nimble_stand: {
    key: 'nimble_stand',
    name: 'Nimble Stand',
    category: 'movement',
    prerequisites: {
      skills: { tumble: 8 }
    },
    benefit: 'Stand from prone safely without provoking attacks of opportunity.'
  },
  quick_swimmer: {
    key: 'quick_swimmer',
    name: 'Quick Swimmer',
    category: 'movement',
    prerequisites: {
      skills: { swim: 5 }
    },
    benefit: 'Swim 10 additional feet with successful Swim check.'
  },
  slipping_past: {
    key: 'slipping_past',
    name: 'Slipping Past',
    category: 'movement',
    prerequisites: {
      skills: { escape_artist: 5, tumble: 5 }
    },
    benefit: 'Move into a tight space without penalties.'
  },
  speedy_ascent: {
    key: 'speedy_ascent',
    name: 'Speedy Ascent',
    category: 'movement',
    prerequisites: {
      skills: { climb: 5 }
    },
    benefit: 'Climb 10 additional feet with successful Climb check.'
  },
  tumbling_crawl: {
    key: 'tumbling_crawl',
    name: 'Tumbling Crawl',
    category: 'movement',
    prerequisites: {
      skills: { tumble: 5 }
    },
    benefit: 'Crawl 5 feet without provoking attacks of opportunity.'
  },
  twisted_charge: {
    key: 'twisted_charge',
    name: 'Twisted Charge',
    category: 'movement',
    prerequisites: {
      skills: { balance: 5, tumble: 5 }
    },
    benefit: 'Make one direction change during a charge.'
  },
  up_the_hill: {
    key: 'up_the_hill',
    name: 'Up the Hill',
    category: 'movement',
    prerequisites: {
      skills: { balance: 5, jump: 5 }
    },
    benefit: 'Move up a steep slope or stairs at normal speed.'
  },
  walk_the_walls: {
    key: 'walk_the_walls',
    name: 'Walk the Walls',
    category: 'movement',
    prerequisites: {
      skills: { climb: 12, tumble: 5 }
    },
    benefit: 'Run straight up wall for 1 round.'
  },
  wall_jumper: {
    key: 'wall_jumper',
    name: 'Wall Jumper',
    category: 'movement',
    prerequisites: {
      skills: { climb: 5, jump: 5 }
    },
    benefit: 'Leap horizontally from a wall as if you had a running start.'
  }
};

// Normalize all skill tricks with canonical English properties (RAW)
Object.entries(SKILL_TRICKS_REGISTRY).forEach(([k, trick]) => {
  trick.id = trick.id || trick.key || k;
  trick.key = trick.key || trick.id;
  trick.name = trick.name || k;
  trick.benefit = trick.benefit || '';
  trick.description = trick.description || trick.benefit;
  trick.source = trick.source || 'cs';
});
