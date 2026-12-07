/**
 * @module    cs
 * @summary   Standardized D&D 3.5e RAW English feats registry.
 * @exports   GENERAL_FEATS_REGISTRY_CS
 */

export const GENERAL_FEATS_REGISTRY_CS = {
  "lucky_start": {
    "id": "lucky_start",
    "category": "general",
    "source": "cs",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Character level 1st only"
      }
    ],
    "normalRaw": "",
    "specialRaw": "You gain 1 luck reroll per day for taking this feat.",
    "appEffect": "Expend one luck reroll as an immediate action to reroll your initiative check.",
    "name": "Lucky Start",
    "benefit": "You can expend one luck reroll as an immediate action to reroll your initiative check."
  },
  "survivors_luck": {
    "id": "survivors_luck",
    "category": "general",
    "source": "cs",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Any luck feat"
      }
    ],
    "normalRaw": "",
    "specialRaw": "You gain 1 luck reroll per day for taking this feat.",
    "appEffect": "Expend one luck reroll as an immediate action to reroll a saving throw you have just failed.",
    "name": "Survivor's Luck",
    "benefit": "You can expend one luck reroll as an immediate action to reroll a saving throw you have just failed."
  },
  "advantageous_avoidance": {
    "id": "advantageous_avoidance",
    "category": "general",
    "source": "cs",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Any luck feat"
      }
    ],
    "normalRaw": "",
    "specialRaw": "You gain 1 luck reroll per day for taking this feat.",
    "appEffect": "Expend one luck reroll as an immediate action to force an opponent to reroll a critical confirmation check against you.",
    "name": "Advantageous Avoidance",
    "benefit": "You can expend one luck reroll as an immediate action to force an opponent to reroll a critical confirmation check against you."
  },
  "dumb_luck": {
    "id": "dumb_luck",
    "category": "general",
    "source": "cs",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Any luck feat"
      }
    ],
    "normalRaw": "",
    "specialRaw": "You gain 1 luck reroll per day for taking this feat.",
    "appEffect": "Expend one luck reroll to reroll a natural 1 on a saving throw, turning a automatic failure into a successful save check.",
    "name": "Dumb Luck",
    "benefit": "You can expend one luck reroll to reroll a natural 1 on a saving throw, turning a automatic failure into a successful save check."
  },
  "victors_luck": {
    "id": "victors_luck",
    "category": "general",
    "source": "cs",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Any luck feat"
      }
    ],
    "normalRaw": "",
    "specialRaw": "You gain 1 luck reroll per day for taking this feat.",
    "appEffect": "Expend one luck reroll as a free action to reroll a critical confirmation roll you just made.",
    "name": "Victor's Luck",
    "benefit": "You can expend one luck reroll as a free action to reroll a critical confirmation roll you just made."
  },
  "daring_outlaw": {
    "id": "daring_outlaw",
    "category": "general",
    "source": "cs",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Grace +1"
      },
      {
        "type": "sneak_attack",
        "value": 2
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Your rogue and swashbuckler levels stack for the purpose of determining your sneak attack extra damage and you...",
    "name": "Daring Outlaw",
    "benefit": "Your rogue and swashbuckler levels stack for the purpose of determining your sneak attack extra damage and your grace class feature."
  },
  "daring_warrior": {
    "id": "daring_warrior",
    "category": "general",
    "source": "cs",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Grace +1"
      },
      {
        "type": "class",
        "class": "fighter"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Your fighter and swashbuckler levels stack for the purpose of qualifying for feats with a fighter level requir...",
    "name": "Daring Warrior",
    "benefit": "Your fighter and swashbuckler levels stack for the purpose of qualifying for feats with a fighter level requirement, and for your grace class feature."
  },
  "swift_hunter": {
    "id": "swift_hunter",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Favored enemy, skirmish +1d6/+1 AC"
      }
    ],
    "normalRaw": "",
    "specialRaw": "A scout can select Swift Hunter as one of her scout bonus feats.",
    "appEffect": "Your ranger and scout levels stack for the purpose of determining your skirmish attack bonus damage and AC bon...",
    "source": "cs",
    "name": "Swift Hunter",
    "benefit": "Your ranger and scout levels stack for the purpose of determining your skirmish attack bonus damage and AC bonus, and your favored enemies. You can apply skirmish damage to favored enemies even if they are immune to extra damage from critical hits."
  },
  "swift_ambusher": {
    "id": "swift_ambusher",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Sneak attack +1d6, skirmish +1d6/+1 AC"
      }
    ],
    "normalRaw": "",
    "specialRaw": "A scout can select Swift Ambusher as one of her scout bonus feats.",
    "appEffect": "Your rogue and scout levels stack for the purpose of determining your skirmish attack bonus damage and AC bonus",
    "source": "cs",
    "name": "Swift Ambusher",
    "benefit": "Your rogue and scout levels stack for the purpose of determining your skirmish attack bonus damage and AC bonus. You can count skirmish extra damage alongside sneak attack to qualify for ambush feats."
  },
  "master_spellthief": {
    "id": "master_spellthief",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to cast 2nd-level arcane spells, steal spell"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Your spellthief levels stack with other arcane spellcaster levels for determining caster level and maximum lev...",
    "source": "cs",
    "name": "Master Spellthief",
    "benefit": "Your spellthief levels stack with other arcane spellcaster levels for determining caster level and maximum level of spell you can steal. You incur no arcane spell failure chance in light armor for any arcane class."
  },
  "ascetic_stalker": {
    "id": "ascetic_stalker",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ki power, ki strike (magic)"
      }
    ],
    "normalRaw": "",
    "specialRaw": "A monk can select Ascetic Stalker as a bonus feat at 1st, 2nd, or 6th level.",
    "appEffect": "Your monk and ninja levels stack for the purpose of determining your ki pool size and unarmed strike damage",
    "source": "cs",
    "name": "Ascetic Stalker",
    "benefit": "Your monk and ninja levels stack for the purpose of determining your ki pool size and unarmed strike damage. You can multiclass freely between monk and ninja."
  },
  "martial_stalker": {
    "id": "martial_stalker",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Proficiency with all martial weapons, ki power"
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Your fighter and ninja levels stack for the purpose of determining your ki pool size and AC bonus",
    "source": "cs",
    "name": "Martial Stalker",
    "benefit": "Your fighter and ninja levels stack for the purpose of determining your ki pool size and AC bonus. Fighter levels count toward meeting ki power level requirements."
  },
  "psithief": {
    "id": "psithief",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Manifester level 1st, steal spell"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "When you use steal spell, you can choose to steal power points or a psionic power from an opponent instead of a spell.",
    "source": "cs",
    "name": "Psithief",
    "benefit": "When you use steal spell, you can choose to steal power points or a psionic power from an opponent instead of a spell."
  },
  "improved_skirmish": {
    "id": "improved_skirmish",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Skirmish +2d6/+1 AC"
      }
    ],
    "normalRaw": "",
    "specialRaw": "A scout can select Improved Skirmish as one of her scout bonus feats.",
    "appEffect": "If you move at least 20 feet in a round, your skirmish damage increases by an extra 2d6 and your competency bo...",
    "source": "cs",
    "name": "Improved Skirmish",
    "benefit": "If you move at least 20 feet in a round, your skirmish damage increases by an extra 2d6 and your competency bonus to AC increases by an extra +2."
  },
  "savvy_rogue": {
    "id": "savvy_rogue",
    "category": "general",
    "prereqs": [
      {
        "type": "classLevel",
        "class": "rogue",
        "value": 10
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Enhances your high-level rogue special abilities (Defensive Roll, Opportunist, Skill Mastery, Slippery Mind, etc.).",
    "source": "cs",
    "name": "Savvy Rogue",
    "benefit": "Enhances your high-level rogue special abilities (Defensive Roll, Opportunist, Skill Mastery, Slippery Mind, etc.)."
  },
  "daredevil_athlete": {
    "id": "daredevil_athlete",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Three times per day, as an immediate action, you can gain a +5 competence bonus on a single Climb, Jump, Ride, or Swim check.",
    "source": "cs",
    "name": "Daredevil Athlete",
    "benefit": "Three times per day, as an immediate action, you can gain a +5 competence bonus on a single Climb, Jump, Ride, or Swim check."
  },
  "enduring_ki": {
    "id": "enduring_ki",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ki power"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Spend an extra use of your ki power to extend the duration of a ki power by 1 round.",
    "source": "cs",
    "name": "Enduring Ki",
    "benefit": "You can spend an extra use of your ki power to extend the duration of a ki power by 1 round."
  },
  "expanded_ki_pool": {
    "id": "expanded_ki_pool",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ki power"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Three extra uses of your ki power per day.",
    "source": "cs",
    "name": "Expanded Ki Pool",
    "benefit": "You gain three extra uses of your ki power per day."
  },
  "poison_expert": {
    "id": "poison_expert",
    "category": "general",
    "prereqs": [
      {
        "type": "skill",
        "skill": "craft_poisonmaking",
        "ranks": 8
      },
      {
        "type": "special",
        "desc": "Poison use"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Choose one type of poison (contact, ingested, inhaled, or injury)",
    "source": "cs",
    "name": "Poison Expert",
    "benefit": "Choose one type of poison (contact, ingested, inhaled, or injury). The save DC for that type of poison you use increases by 1."
  },
  "poison_master": {
    "id": "poison_master",
    "category": "general",
    "prereqs": [
      {
        "type": "feat",
        "id": "poison_expert"
      },
      {
        "type": "skill",
        "skill": "craft_poisonmaking",
        "ranks": 8
      },
      {
        "type": "special",
        "desc": "Poison use"
      }
    ],
    "parent": "poison_expert",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Poison of the selected type deals 1 extra point of ability damage per die of damage.",
    "source": "cs",
    "name": "Poison Master",
    "benefit": "Poison of the selected type deals 1 extra point of ability damage per die of damage."
  },
  "improved_familiar": {
    "id": "improved_familiar",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to acquire a new familiar, compatible alignment, sufficiently high arcane spellcaster level"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Allows you to choose from an expanded list of powerful and unusual familiars.",
    "source": "cs",
    "name": "Improved Familiar",
    "benefit": "Allows you to choose from an expanded list of powerful and unusual familiars."
  },
  "cool_head": {
    "id": "cool_head",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Any two mental skill tricks"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "You immediately learn two mental skill tricks for free, and your maximum skill trick limit increases by one.",
    "source": "cs",
    "name": "Cool Head",
    "benefit": "You immediately learn two mental skill tricks for free, and your maximum skill trick limit increases by one."
  },
  "freerunner": {
    "id": "freerunner",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Any two movement skill tricks"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "You immediately learn two movement skill tricks for free, and your maximum skill trick limit increases by one.",
    "source": "cs",
    "name": "Freerunner",
    "benefit": "You immediately learn two movement skill tricks for free, and your maximum skill trick limit increases by one."
  },
  "sure_hand": {
    "id": "sure_hand",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Any two manipulation skill tricks"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "You immediately learn two manipulation skill tricks for free, and your maximum skill trick limit increases by one.",
    "source": "cs",
    "name": "Sure Hand",
    "benefit": "You immediately learn two manipulation skill tricks for free, and your maximum skill trick limit increases by one."
  },
  "sweet_talker": {
    "id": "sweet_talker",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Any two interaction skill tricks"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "You immediately learn two interaction skill tricks for free, and your maximum skill trick limit increases by one.",
    "source": "cs",
    "name": "Sweet Talker",
    "benefit": "You immediately learn two interaction skill tricks for free, and your maximum skill trick limit increases by one."
  },
  "chant_of_the_long_road": {
    "id": "chant_of_the_long_road",
    "category": "general",
    "prereqs": [
      {
        "type": "skill",
        "skill": "perform",
        "ranks": 6
      },
      {
        "type": "special",
        "desc": "Bardic music"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend one daily use of bardic music to allow yourself and allies within 60 ft",
    "source": "cs",
    "name": "Chant of the Long Road",
    "benefit": "Expend one daily use of bardic music to allow yourself and allies within 60 ft. to hustle for 1 hour without taking nonlethal damage."
  },
  "chord_of_distraction": {
    "id": "chord_of_distraction",
    "category": "general",
    "prereqs": [
      {
        "type": "skill",
        "skill": "perform",
        "ranks": 9
      },
      {
        "type": "special",
        "desc": "Bardic music"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "As an immediate action, expend three daily uses of bardic music and succeed on an opposed Perform check to mak...",
    "source": "cs",
    "name": "Chord of Distraction",
    "benefit": "As an immediate action, expend three daily uses of bardic music and succeed on an opposed Perform check to make a target flat-footed against one chosen ally."
  },
  "epic_of_the_lost_king": {
    "id": "epic_of_the_lost_king",
    "category": "general",
    "prereqs": [
      {
        "type": "skill",
        "skill": "perform",
        "ranks": 6
      },
      {
        "type": "special",
        "desc": "Bardic music"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend one daily use of bardic music to remove fatigue from allies within 30 ft",
    "source": "cs",
    "name": "Epic of the Lost King",
    "benefit": "Expend one daily use of bardic music to remove fatigue from allies within 30 ft. (or reduce exhaustion to fatigue)."
  },
  "sound_of_silence": {
    "id": "sound_of_silence",
    "category": "general",
    "prereqs": [
      {
        "type": "skill",
        "skill": "perform",
        "ranks": 9
      },
      {
        "type": "special",
        "desc": "Bardic music"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend two daily uses of bardic music to deafen a target within 30 ft",
    "source": "cs",
    "name": "Sound of Silence",
    "benefit": "Expend two daily uses of bardic music to deafen a target within 30 ft. for rounds equal to your character level (Fortitude negates)."
  },
  "warning_shout": {
    "id": "warning_shout",
    "category": "general",
    "prereqs": [
      {
        "type": "skill",
        "skill": "perform",
        "ranks": 9
      },
      {
        "type": "special",
        "desc": "Bardic music, evasion"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "As an immediate action, expend two daily uses of bardic music to grant one ally within 30 ft",
    "source": "cs",
    "name": "Warning Shout",
    "benefit": "As an immediate action, expend two daily uses of bardic music to grant one ally within 30 ft. evasion and a +5 morale bonus on their next Reflex save."
  }
};
