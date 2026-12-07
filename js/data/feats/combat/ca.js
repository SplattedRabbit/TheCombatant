/**
 * @module    ca
 * @summary   Standardized D&D 3.5e RAW English feats registry.
 * @exports   COMBAT_FEATS_REGISTRY_CA
 */

export const COMBAT_FEATS_REGISTRY_CA = {
  "expert_tactician": {
    "id": "expert_tactician",
    "category": "combat",
    "source": "ca",
    "prereqs": [
      {
        "type": "stat",
        "name": "dex",
        "value": 13
      },
      {
        "type": "feat",
        "id": "combat_reflexes"
      },
      {
        "type": "bab",
        "value": 2
      }
    ],
    "normalRaw": "",
    "specialRaw": "A fighter may select Expert Tactician as one of his fighter bonus feats.",
    "appEffect": "If you hit a creature with an attack of opportunity in melee, you and all allies gain a +2 circumstance bonus...",
    "name": "Expert Tactician",
    "benefit": "If you hit a creature with an attack of opportunity in melee, you and all allies gain a +2 circumstance bonus on melee attack rolls and damage rolls against that creature until the start of your next turn."
  },
  "brutal_throw": {
    "id": "brutal_throw",
    "category": "combat",
    "source": "ca",
    "prereqs": [],
    "normalRaw": "A character adds his Dexterity modifier to ranged attack rolls.",
    "specialRaw": "A fighter may select Brutal Throw as one of his fighter bonus feats.",
    "appEffect": "Add your Strength modifier (instead of your Dexterity modifier) to attack rolls with thrown weapons.",
    "name": "Brutal Throw",
    "benefit": "You can add your Strength modifier (instead of your Dexterity modifier) to attack rolls with thrown weapons."
  },
  "power_throw": {
    "id": "power_throw",
    "category": "combat",
    "source": "ca",
    "prereqs": [
      {
        "type": "stat",
        "name": "str",
        "value": 13
      },
      {
        "type": "feat",
        "id": "power_attack"
      },
      {
        "type": "feat",
        "id": "brutal_throw"
      }
    ],
    "normalRaw": "",
    "specialRaw": "A fighter may select Power Throw as one of his fighter bonus feats.",
    "appEffect": "On your action, before making attack rolls for a round, you may choose to subtract a number from all thrown we...",
    "name": "Power Throw",
    "benefit": "On your action, before making attack rolls for a round, you may choose to subtract a number from all thrown weapon attack rolls and add that number to all thrown weapon damage rolls."
  },
  "dual_strike": {
    "id": "dual_strike",
    "category": "combat",
    "source": "ca",
    "prereqs": [
      {
        "type": "feat",
        "id": "two_weapon_fighting"
      },
      {
        "type": "feat",
        "id": "improved_two_weapon_fighting"
      }
    ],
    "normalRaw": "",
    "specialRaw": "A fighter may select Dual Strike as one of his fighter bonus feats.",
    "appEffect": "As a standard action, you can make a melee attack with your primary weapon and your off-hand weapon simultaneo...",
    "name": "Dual Strike",
    "benefit": "As a standard action, you can make a melee attack with your primary weapon and your off-hand weapon simultaneously against the same target."
  },
  "deft_opportunist": {
    "id": "deft_opportunist",
    "category": "combat",
    "source": "ca",
    "prereqs": [
      {
        "type": "stat",
        "name": "dex",
        "value": 15
      },
      {
        "type": "feat",
        "id": "combat_reflexes"
      }
    ],
    "normalRaw": "",
    "specialRaw": "A fighter may select Deft Opportunist as one of his fighter bonus feats.",
    "appEffect": "A +4 circumstance bonus on attack rolls when making attacks of opportunity.",
    "name": "Deft Opportunist",
    "benefit": "You gain a +4 circumstance bonus on attack rolls when making attacks of opportunity."
  },
  "hear_the_unseen": {
    "id": "hear_the_unseen",
    "category": "combat",
    "source": "ca",
    "prereqs": [
      {
        "type": "feat",
        "id": "blind_fight"
      },
      {
        "type": "skill",
        "name": "listen",
        "value": 5
      }
    ],
    "normalRaw": "",
    "specialRaw": "A fighter may select Hear the Unseen as one of his fighter bonus feats.",
    "appEffect": "As a move action, by making a Listen check against DC 25, you pinpoint the location of any creature within 30 feet.",
    "name": "Hear the Unseen",
    "benefit": "As a move action, by making a Listen check against DC 25, you pinpoint the location of any creature within 30 feet."
  },
  "improved_diversion": {
    "id": "improved_diversion",
    "category": "combat",
    "source": "ca",
    "prereqs": [
      {
        "type": "skill",
        "name": "bluff",
        "value": 4
      }
    ],
    "normalRaw": "Creating a diversion to hide requires a standard action.",
    "specialRaw": "A fighter may select Improved Diversion as one of his fighter bonus feats.",
    "appEffect": "Use Bluff to create a diversion to hide as a move action rather than as a standard action.",
    "name": "Improved Diversion",
    "benefit": "You can use Bluff to create a diversion to hide as a move action rather than as a standard action."
  },
  "oversized_two_weapon_fighting": {
    "id": "oversized_two_weapon_fighting",
    "category": "combat",
    "source": "ca",
    "prereqs": [
      {
        "type": "stat",
        "name": "str",
        "value": 13
      },
      {
        "type": "feat",
        "id": "two_weapon_fighting"
      }
    ],
    "normalRaw": "Wielding a one-handed off-hand weapon imposes a -4/-4 penalty.",
    "specialRaw": "A fighter may select Oversized Two-Weapon Fighting as one of his fighter bonus feats.",
    "appEffect": "When wielding a one-handed weapon in your off hand, you treat it for all purposes as a light weapon with respe...",
    "name": "Oversized Two-Weapon Fighting",
    "benefit": "When wielding a one-handed weapon in your off hand, you treat it for all purposes as a light weapon with respect to two-weapon fighting penalties."
  },
  "staggering_strike": {
    "id": "staggering_strike",
    "category": "combat",
    "source": "ca",
    "prereqs": [
      {
        "type": "bab",
        "value": 6
      },
      {
        "type": "sneak_attack",
        "value": 1
      }
    ],
    "normalRaw": "",
    "specialRaw": "A fighter may select Staggering Strike as one of his fighter bonus feats.",
    "appEffect": "If you deal damage with a melee sneak attack, the target must make a Fortitude save (DC = damage dealt) or be...",
    "name": "Staggering Strike",
    "benefit": "If you deal damage with a melee sneak attack, the target must make a Fortitude save (DC = damage dealt) or be staggered for 1 round."
  },
  "death_blow": {
    "id": "death_blow",
    "category": "combat",
    "prereqs": [
      {
        "type": "feat",
        "id": "improved_initiative"
      },
      {
        "type": "bab",
        "value": 2
      }
    ],
    "parent": "improved_initiative",
    "normalRaw": "Performing a coup de grace is a full-round action.",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Perform a coup de grace attack against a helpless defender as a standard action.",
    "source": "ca",
    "name": "Death Blow",
    "benefit": "You can perform a coup de grace attack against a helpless defender as a standard action."
  },
  "deft_strike": {
    "id": "deft_strike",
    "category": "combat",
    "prereqs": [
      {
        "type": "stat",
        "name": "int",
        "value": 13
      },
      {
        "type": "feat",
        "id": "combat_expertise"
      },
      {
        "type": "skill",
        "skill": "spot",
        "ranks": 10
      },
      {
        "type": "special",
        "desc": "Sneak attack"
      }
    ],
    "parent": "combat_expertise",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "As a standard action, make a Spot check against target's AC",
    "source": "ca",
    "name": "Deft Strike",
    "benefit": "As a standard action, make a Spot check against target's AC. If successful, your next melee attack ignores target's armor and natural armor bonus to AC."
  },
  "goad": {
    "id": "goad",
    "category": "combat",
    "prereqs": [
      {
        "type": "stat",
        "name": "cha",
        "value": 13
      },
      {
        "type": "bab",
        "value": 1
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "As a move action, you can goad an opponent within 30 ft",
    "source": "ca",
    "name": "Goad",
    "benefit": "As a move action, you can goad an opponent within 30 ft. into attacking you (Will save DC 10 + 1/2 level + Cha mod)."
  },
  "leap_attack": {
    "id": "leap_attack",
    "category": "combat",
    "prereqs": [
      {
        "type": "feat",
        "id": "power_attack"
      },
      {
        "type": "skill",
        "skill": "jump",
        "ranks": 8
      }
    ],
    "parent": "power_attack",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Combine a jump with a charge against an opponent",
    "source": "ca",
    "name": "Leap Attack",
    "benefit": "You can combine a jump with a charge against an opponent. If you jump at least 10 feet horizontally, your bonus damage from Power Attack is doubled (tripled with a two-handed weapon)."
  }
};
