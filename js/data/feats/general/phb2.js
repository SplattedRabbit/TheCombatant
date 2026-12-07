/**
 * @module    phb2
 * @summary   Standardized D&D 3.5e RAW English feats registry.
 * @exports   GENERAL_FEATS_REGISTRY_PHB2
 */

export const GENERAL_FEATS_REGISTRY_PHB2 = {
  "companion_spellbond": {
    "id": "companion_spellbond",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Animal companion class feature"
      }
    ],
    "normalRaw": "Shared spells are lost if the companion is more than 5 feet away.",
    "specialRaw": "",
    "appEffect": "Share spells with your animal companion out to a range of 30 feet, rather than the standard 5 feet.",
    "name": "Companion Spellbond",
    "benefit": "You can share spells with your animal companion out to a range of 30 feet, rather than the standard 5 feet."
  },
  "combat_acrobat": {
    "id": "combat_acrobat",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Balance 9 ranks"
      },
      {
        "type": "custom",
        "desc": "Tumble 9 ranks"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "If you are tripped or knocked prone, you can make a DC 15 Balance check as an immediate action to remain standing",
    "name": "Combat Acrobat",
    "benefit": "If you are tripped or knocked prone, you can make a DC 15 Balance check as an immediate action to remain standing. You can also tumble through difficult terrain without penalty."
  },
  "steadfast_determination": {
    "id": "steadfast_determination",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "endurance"
      }
    ],
    "normalRaw": "Wisdom modifies Will saves. A roll of 1 on a Fortitude save is an automatic failure.",
    "specialRaw": "",
    "appEffect": "Your Constitution modifier instead of your Wisdom modifier on Will saves",
    "name": "Steadfast Determination",
    "benefit": "You use your Constitution modifier instead of your Wisdom modifier on Will saves. You do not automatically fail Fortitude saves on a roll of 1."
  },
  "telling_blow": {
    "id": "telling_blow",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Sneak attack or skirmish ability"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "You add your sneak attack or skirmish extra damage to any critical hit you score in combat.",
    "name": "Telling Blow",
    "benefit": "You add your sneak attack or skirmish extra damage to any critical hit you score in combat."
  },
  "leap_of_the_heavens": {
    "id": "leap_of_the_heavens",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "skill",
        "name": "jump",
        "value": 4
      }
    ],
    "normalRaw": "Standing jumps double the DC.",
    "specialRaw": "",
    "appEffect": "When making a jump check without a 20-foot running start, the DC is not doubled",
    "name": "Leap of the Heavens",
    "benefit": "When making a jump check without a 20-foot running start, the DC is not doubled. If you do have a running start, you gain a +5 competence bonus on the check."
  },
  "battle_dancer": {
    "id": "battle_dancer",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "bab",
        "value": 2
      },
      {
        "type": "special",
        "desc": "Bardic music"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 morale bonus on melee attacks while moving and singing with bardic music.",
    "name": "Battle Dancer",
    "benefit": "+2 morale bonus on melee attacks while moving and singing with bardic music."
  },
  "cunning_evasion": {
    "id": "cunning_evasion",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "skill",
        "skill": "hide",
        "ranks": 9
      },
      {
        "type": "special",
        "desc": "Evasion"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Immediately hide and take a 5-ft",
    "name": "Cunning Evasion",
    "benefit": "Immediately hide and take a 5-ft. step when avoiding area attack via evasion."
  },
  "fade_into_violence": {
    "id": "fade_into_violence",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "skill",
        "skill": "bluff",
        "ranks": 6
      },
      {
        "type": "skill",
        "skill": "hide",
        "ranks": 6
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Opponent attacks adjacent ally instead of you if your Bluff check succeeds.",
    "name": "Fade into Violence",
    "benefit": "Opponent attacks adjacent ally instead of you if your Bluff check succeeds."
  },
  "fiery_ki_defense": {
    "id": "fiery_ki_defense",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "fiery_fist"
      },
      {
        "type": "feat",
        "id": "stunning_fist"
      },
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      },
      {
        "type": "bab",
        "value": 8
      }
    ],
    "parent": "fiery_fist",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Cloak yourself in flame, dealing 1d6 fire damage to melee attackers.",
    "name": "Fiery Ki Defense",
    "benefit": "Cloak yourself in flame, dealing 1d6 fire damage to melee attackers."
  },
  "ki_blast": {
    "id": "ki_blast",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "fiery_fist"
      },
      {
        "type": "feat",
        "id": "stunning_fist"
      },
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      },
      {
        "type": "bab",
        "value": 8
      }
    ],
    "parent": "fiery_fist",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Hurl a ball of ki energy (ranged touch attack up to 60 ft.) dealing unarmed damage + Wis mod.",
    "name": "Ki Blast",
    "benefit": "Hurl a ball of ki energy (ranged touch attack up to 60 ft.) dealing unarmed damage + Wis mod."
  },
  "keen_eared_scout": {
    "id": "keen_eared_scout",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "skill",
        "skill": "listen",
        "ranks": 6
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Listen checks reveal exact details about sounds, creature numbers and armor types.",
    "name": "Keen-Eared Scout",
    "benefit": "Listen checks reveal exact details about sounds, creature numbers and armor types."
  },
  "master_manipulator": {
    "id": "master_manipulator",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "stat",
        "name": "cha",
        "value": 13
      },
      {
        "type": "skill",
        "skill": "diplomacy",
        "ranks": 9
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Use Diplomacy checks to trick foes in conversations into revealing secrets or turning against allies.",
    "name": "Master Manipulator",
    "benefit": "Use Diplomacy checks to trick foes in conversations into revealing secrets or turning against allies."
  },
  "trophy_collector": {
    "id": "trophy_collector",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "bab",
        "value": 6
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Harvest trophies from fallen foes for bonuses on saves and Intimidate checks.",
    "name": "Trophy Collector",
    "benefit": "Harvest trophies from fallen foes for bonuses on saves and Intimidate checks."
  },
  "wanderers_diplomacy": {
    "id": "wanderers_diplomacy",
    "category": "general",
    "source": "phb2",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Use Diplomacy to haggle for lower prices and influence attitudes rapidly.",
    "name": "Wanderer's Diplomacy",
    "benefit": "Use Diplomacy to haggle for lower prices and influence attitudes rapidly."
  },
  "mad_alchemist": {
    "id": "mad_alchemist",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "skill",
        "skill": "craft_alchemy",
        "ranks": 6
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Tactical feat: fiery blaze, acid splash, and tanglefoot tactical benefits.",
    "name": "Mad Alchemist",
    "benefit": "Tactical feat: fiery blaze, acid splash, and tanglefoot tactical benefits."
  },
  "mad_foam_rager": {
    "id": "mad_foam_rager",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Rage or frenzy ability"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Once per rage, delay the damage or effect of an attack or spell for 1 round.",
    "name": "Mad Foam Rager",
    "benefit": "Once per rage, delay the damage or effect of an attack or spell for 1 round."
  },
  "vatic_gaze": {
    "id": "vatic_gaze",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Arcane caster level 9th"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Instantly detect magic and sense a target's caster level as a swift action.",
    "name": "Vatic Gaze",
    "benefit": "Instantly detect magic and sense a target's caster level as a swift action."
  },
  "arcane_accompaniment": {
    "id": "arcane_accompaniment",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "skill",
        "skill": "perform",
        "ranks": 4
      },
      {
        "type": "special",
        "desc": "Bardic music, arcane caster level 1st"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a spell slot to extend the duration of your bardic music.",
    "name": "Arcane Accompaniment",
    "benefit": "Expend a spell slot to extend the duration of your bardic music."
  },
  "arcane_flourish": {
    "id": "arcane_flourish",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "skill",
        "skill": "perform",
        "ranks": 4
      },
      {
        "type": "special",
        "desc": "Arcane caster level 1st"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a spell slot to gain a competence bonus on your next Perform check.",
    "name": "Arcane Flourish",
    "benefit": "Expend a spell slot to gain a competence bonus on your next Perform check."
  },
  "arcane_toughness": {
    "id": "arcane_toughness",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "toughness"
      },
      {
        "type": "special",
        "desc": "Arcane caster level 3rd"
      }
    ],
    "parent": "toughness",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a spell slot as an immediate action when reduced to 0 or fewer HP to heal twice the slot's level.",
    "name": "Arcane Toughness",
    "benefit": "Expend a spell slot as an immediate action when reduced to 0 or fewer HP to heal twice the slot's level."
  },
  "bonded_familiar": {
    "id": "bonded_familiar",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Familiar"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Shift deadly damage from yourself to your familiar as an immediate action.",
    "name": "Bonded Familiar",
    "benefit": "Shift deadly damage from yourself to your familiar as an immediate action."
  },
  "combat_familiar": {
    "id": "combat_familiar",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Familiar, arcane caster level 1st"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Your familiar enters a foe's square without provoking attacks of opportunity.",
    "name": "Combat Familiar",
    "benefit": "Your familiar enters a foe's square without provoking attacks of opportunity."
  },
  "lurking_familiar": {
    "id": "lurking_familiar",
    "category": "general",
    "source": "phb2",
    "parent": "combat_familiar",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_familiar"
      },
      {
        "type": "special",
        "desc": "Arcane caster level 6th"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Your familiar can hide in your space and has total cover while there.",
    "name": "Lurking Familiar",
    "benefit": "Your familiar can hide in your space and has total cover while there."
  },
  "divine_armor": {
    "id": "divine_armor",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to turn or rebuke undead"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a turn/rebuke use as a swift action to gain DR 5/evil or DR 5/good for 1 round.",
    "name": "Divine Armor",
    "benefit": "Expend a turn/rebuke use as a swift action to gain DR 5/evil or DR 5/good for 1 round."
  },
  "divine_fortune": {
    "id": "divine_fortune",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to turn or rebuke undead"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a turn/rebuke use as an immediate action for a +4 bonus on your next save.",
    "name": "Divine Fortune",
    "benefit": "Expend a turn/rebuke use as an immediate action for a +4 bonus on your next save."
  },
  "divine_justice": {
    "id": "divine_justice",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to turn or rebuke undead"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a turn/rebuke use to deal retribution damage to a foe who injured you.",
    "name": "Divine Justice",
    "benefit": "Expend a turn/rebuke use to deal retribution damage to a foe who injured you."
  },
  "divine_ward": {
    "id": "divine_ward",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to turn or rebuke undead"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Cast touch spells on an attuned ally at range.",
    "name": "Divine Ward",
    "benefit": "Cast touch spells on an attuned ally at range."
  },
  "profane_aura": {
    "id": "profane_aura",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to rebuke undead"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a rebuke use to create a 60-ft",
    "name": "Profane Aura",
    "benefit": "Expend a rebuke use to create a 60-ft. aura imposing penalties on foe saves against fear."
  },
  "sacred_healing": {
    "id": "sacred_healing",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to turn undead, Heal 8 ranks"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a turn use to grant your healing spells +2 healed HP per spell level for 1 round.",
    "name": "Sacred Healing",
    "benefit": "Expend a turn use to grant your healing spells +2 healed HP per spell level for 1 round."
  },
  "sacred_purification": {
    "id": "sacred_purification",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to turn undead"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a turn use to emit a burst healing living creatures 1d8+Cha and damaging undead.",
    "name": "Sacred Purification",
    "benefit": "Expend a turn use to emit a burst healing living creatures 1d8+Cha and damaging undead."
  },
  "sacred_radiance": {
    "id": "sacred_radiance",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to turn undead"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a turn use to radiate bright light damaging undead for 2d6 per round.",
    "name": "Sacred Radiance",
    "benefit": "Expend a turn use to radiate bright light damaging undead for 2d6 per round."
  },
  "celestial_sorcerer_heritage": {
    "id": "celestial_sorcerer_heritage",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "class",
        "class": "sorcerer"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on saves against poison and electricity; gain Spellcraft as class skill.",
    "name": "Celestial Sorcerer Heritage",
    "benefit": "+2 bonus on saves against poison and electricity; gain Spellcraft as class skill."
  },
  "celestial_sorcerer_aura": {
    "id": "celestial_sorcerer_aura",
    "category": "general",
    "source": "phb2",
    "parent": "celestial_sorcerer_heritage",
    "prereqs": [
      {
        "type": "feat",
        "id": "celestial_sorcerer_heritage"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend spell slot to cause evil foes to become shaken.",
    "name": "Celestial Sorcerer Aura",
    "benefit": "Expend spell slot to cause evil foes to become shaken."
  },
  "celestial_sorcerer_lance": {
    "id": "celestial_sorcerer_lance",
    "category": "general",
    "source": "phb2",
    "parent": "celestial_sorcerer_heritage",
    "prereqs": [
      {
        "type": "feat",
        "id": "celestial_sorcerer_heritage"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend spell slot to create a 60-ft",
    "name": "Celestial Sorcerer Lance",
    "benefit": "Expend spell slot to create a 60-ft. line dealing 1d8 damage per slot level."
  },
  "celestial_sorcerer_lore": {
    "id": "celestial_sorcerer_lore",
    "category": "general",
    "source": "phb2",
    "parent": "celestial_sorcerer_heritage",
    "prereqs": [
      {
        "type": "feat",
        "id": "celestial_sorcerer_heritage"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Add defensive and divination spells to your spells known list.",
    "name": "Celestial Sorcerer Lore",
    "benefit": "Add defensive and divination spells to your spells known list."
  },
  "celestial_sorcerer_wings": {
    "id": "celestial_sorcerer_wings",
    "category": "general",
    "source": "phb2",
    "parent": "celestial_sorcerer_heritage",
    "prereqs": [
      {
        "type": "feat",
        "id": "celestial_sorcerer_heritage"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend 3rd-level or higher slot to sprout wings and fly.",
    "name": "Celestial Sorcerer Wings",
    "benefit": "Expend 3rd-level or higher slot to sprout wings and fly."
  },
  "infernal_sorcerer_heritage": {
    "id": "infernal_sorcerer_heritage",
    "category": "general",
    "source": "phb2",
    "prereqs": [
      {
        "type": "class",
        "class": "sorcerer"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 on saves against poison and fire; Spellcraft as class skill.",
    "name": "Infernal Sorcerer Heritage",
    "benefit": "+2 on saves against poison and fire; Spellcraft as class skill."
  },
  "infernal_sorcerer_eyes": {
    "id": "infernal_sorcerer_eyes",
    "category": "general",
    "source": "phb2",
    "parent": "infernal_sorcerer_heritage",
    "prereqs": [
      {
        "type": "feat",
        "id": "infernal_sorcerer_heritage"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Gain darkvision 60 ft., seeing through even magical darkness.",
    "name": "Infernal Sorcerer Eyes",
    "benefit": "Gain darkvision 60 ft., seeing through even magical darkness."
  },
  "infernal_sorcerer_howl": {
    "id": "infernal_sorcerer_howl",
    "category": "general",
    "source": "phb2",
    "parent": "infernal_sorcerer_heritage",
    "prereqs": [
      {
        "type": "feat",
        "id": "infernal_sorcerer_heritage"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Expend a spell slot to deafen adjacent enemies with a terrifying howl.",
    "name": "Infernal Sorcerer Howl",
    "benefit": "Expend a spell slot to deafen adjacent enemies with a terrifying howl."
  },
  "infernal_sorcerer_resistance": {
    "id": "infernal_sorcerer_resistance",
    "category": "general",
    "source": "phb2",
    "parent": "infernal_sorcerer_heritage",
    "prereqs": [
      {
        "type": "feat",
        "id": "infernal_sorcerer_heritage"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Gain resistance to acid and cold equal to twice your infernal feats.",
    "name": "Infernal Sorcerer Resistance",
    "benefit": "Gain resistance to acid and cold equal to twice your infernal feats."
  }
};
