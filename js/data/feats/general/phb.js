/**
 * @module    phb
 * @summary   Standardized D&D 3.5e RAW English feats registry.
 * @exports   GENERAL_FEATS_REGISTRY_PHB
 */

export const GENERAL_FEATS_REGISTRY_PHB = {
  "toughness": {
    "id": "toughness",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "You can gain this feat multiple times. Its effects stack.",
    "appEffect": "+3 Hit Points (stacks)",
    "source": "phb",
    "name": "Toughness",
    "benefit": "You gain +3 hit points."
  },
  "great_fortitude": {
    "id": "great_fortitude",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Fortitude saves",
    "source": "phb",
    "name": "Great Fortitude",
    "benefit": "You get a +2 bonus on all Fortitude saving throws."
  },
  "lightning_reflexes": {
    "id": "lightning_reflexes",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Reflex saves",
    "source": "phb",
    "name": "Lightning Reflexes",
    "benefit": "You get a +2 bonus on all Reflex saving throws."
  },
  "iron_will": {
    "id": "iron_will",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Will saves",
    "source": "phb",
    "name": "Iron Will",
    "benefit": "You get a +2 bonus on all Will saving throws."
  },
  "extra_turning": {
    "id": "extra_turning",
    "category": "general",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Ability to turn or rebuke undead"
      }
    ],
    "normalRaw": "",
    "specialRaw": "You can gain this feat multiple times. Its effects stack.",
    "appEffect": "+4 turn or rebuke undead attempts per day",
    "source": "phb",
    "name": "Extra Turning",
    "benefit": "Each time you take this feat, you can use your ability to turn or rebuke undead four more times per day than normal."
  },
  "extra_music": {
    "id": "extra_music",
    "category": "general",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Bardic music"
      }
    ],
    "normalRaw": "",
    "specialRaw": "You can gain this feat multiple times. Its effects stack.",
    "appEffect": "+4 bardic music uses per day",
    "source": "phb",
    "name": "Extra Music",
    "benefit": "You can use your bardic music four more times per day than normal."
  },
  "spell_focus": {
    "id": "spell_focus",
    "category": "general",
    "prereqs": [],
    "hasOption": true,
    "optionType": "school",
    "normalRaw": "",
    "specialRaw": "You can gain this feat multiple times, choosing a different school each time.",
    "appEffect": "+1 bonus to save DCs for chosen school of magic",
    "source": "phb",
    "name": "Spell Focus",
    "benefit": "Add +1 to the Difficulty Class for all saving throws against spells from the school of magic you select."
  },
  "greater_spell_focus": {
    "id": "greater_spell_focus",
    "category": "general",
    "prereqs": [
      {
        "type": "feat",
        "id": "spell_focus"
      }
    ],
    "parent": "spell_focus",
    "hasOption": true,
    "optionType": "school",
    "normalRaw": "",
    "specialRaw": "You can gain this feat multiple times, choosing a different school each time.",
    "appEffect": "+1 bonus to save DCs for chosen school of magic (stacks)",
    "source": "phb",
    "name": "Greater Spell Focus",
    "benefit": "Add +1 to the Difficulty Class for all saving throws against spells from the school of magic you select."
  },
  "spell_penetration": {
    "id": "spell_penetration",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on caster level checks to overcome spell resistance",
    "source": "phb",
    "name": "Spell Penetration",
    "benefit": "You get a +2 bonus on caster level checks to defeat a creature’s spell resistance."
  },
  "greater_spell_penetration": {
    "id": "greater_spell_penetration",
    "category": "general",
    "prereqs": [
      {
        "type": "feat",
        "id": "spell_penetration"
      }
    ],
    "parent": "spell_penetration",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on caster level checks to overcome spell resistance (stacks)",
    "source": "phb",
    "name": "Greater Spell Penetration",
    "benefit": "You get a +2 bonus on caster level checks to defeat spell resistance. This stacks with Spell Penetration."
  },
  "combat_casting": {
    "id": "combat_casting",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+4 bonus on Concentration checks made to cast defensively",
    "source": "phb",
    "name": "Combat Casting",
    "benefit": "You get a +4 bonus on Concentration checks made to cast a spell or use a spell-like ability while on the defensive or while grappling."
  },
  "natural_spell": {
    "id": "natural_spell",
    "category": "general",
    "prereqs": [
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      },
      {
        "type": "custom",
        "desc": "Wild shape"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Cast spells in wild shape",
    "source": "phb",
    "name": "Natural Spell",
    "benefit": "You can complete the somatic and verbal components of a spell while in wild shape."
  },
  "eschew_materials": {
    "id": "eschew_materials",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Cast spells without material components costing 1 gp or less",
    "source": "phb",
    "name": "Eschew Materials",
    "benefit": "You can cast any spell that has a material component costing 1 gp or less without needing that component."
  },
  "spell_mastery": {
    "id": "spell_mastery",
    "category": "general",
    "prereqs": [
      {
        "type": "class",
        "class": "wizard"
      }
    ],
    "normalRaw": "",
    "specialRaw": "Wizard only.",
    "appEffect": "Prepare chosen spells without a spellbook",
    "source": "phb",
    "name": "Spell Mastery",
    "benefit": "Each time you take this feat, choose a number of spells equal to your Intelligence modifier. You can prepare these spells without a spellbook."
  },
  "run": {
    "id": "run",
    "category": "general",
    "prereqs": [],
    "normalRaw": "Run at 4 times normal speed and lose Dex bonus to AC.",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "5x run speed, +4 bonus on Jump checks made after a running start",
    "source": "phb",
    "name": "Run",
    "benefit": "You run at 5 times your normal speed (if wearing light or no armor) or 4 times speed (in medium/heavy armor). You keep Dex bonus to AC while running."
  },
  "track": {
    "id": "track",
    "category": "general",
    "prereqs": [],
    "normalRaw": "Cannot follow tracks without this feat.",
    "specialRaw": "Rangers get this for free at level 1.",
    "appEffect": "Use Survival to track creatures across all terrain",
    "source": "phb",
    "name": "Track",
    "benefit": "To find tracks or to follow them, make a Survival check (DC depends on terrain/conditions)."
  },
  "endurance": {
    "id": "endurance",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "Rangers get this for free at level 3.",
    "appEffect": "+4 bonus on checks/saves against exhaustion, nonlethal damage, and harsh environments",
    "source": "phb",
    "name": "Endurance",
    "benefit": "You gain a +4 bonus on checks/saves made to resist nonlethal damage, swim/run exhaustion, hot/cold environments, or sleep deprivation."
  },
  "diehard": {
    "id": "diehard",
    "category": "general",
    "prereqs": [
      {
        "type": "feat",
        "id": "endurance"
      }
    ],
    "parent": "endurance",
    "normalRaw": "At -1 to -9 hp, you are unconscious and losing 1 hp per round.",
    "specialRaw": "",
    "appEffect": "Automatically stabilize and remain conscious between -1 and -9 HP",
    "source": "phb",
    "name": "Diehard",
    "benefit": "If reduced to -1 to -9 hp, you automatically stabilize. You can choose to act as disabled rather than dying."
  },
  "leadership": {
    "id": "leadership",
    "category": "general",
    "prereqs": [
      {
        "type": "level",
        "value": 6
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Attract a loyal cohort and devoted 1st- to 6th-level followers",
    "source": "phb",
    "name": "Leadership",
    "benefit": "You attract a loyal cohort and followers who assist you in your adventures."
  },
  "armor_light": {
    "id": "armor_light",
    "category": "general",
    "prereqs": [],
    "normalRaw": "Wearing non-proficient armor applies penalty to attack rolls.",
    "specialRaw": "Most martial classes get this for free.",
    "appEffect": "When you wear light armor, the armor check penalty applies only to skill checks, not attack rolls.",
    "source": "phb",
    "name": "Armor Proficiency (light)",
    "benefit": "When you wear light armor, the armor check penalty applies only to skill checks, not attack rolls."
  },
  "armor_medium": {
    "id": "armor_medium",
    "category": "general",
    "prereqs": [
      {
        "type": "feat",
        "id": "armor_light"
      }
    ],
    "parent": "armor_light",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "When you wear medium armor, the armor check penalty does not apply to attack rolls.",
    "source": "phb",
    "name": "Armor Proficiency (medium)",
    "benefit": "When you wear medium armor, the armor check penalty does not apply to attack rolls."
  },
  "armor_heavy": {
    "id": "armor_heavy",
    "category": "general",
    "prereqs": [
      {
        "type": "feat",
        "id": "armor_medium"
      }
    ],
    "parent": "armor_medium",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "When you wear heavy armor, the armor check penalty does not apply to attack rolls.",
    "source": "phb",
    "name": "Armor Proficiency (heavy)",
    "benefit": "When you wear heavy armor, the armor check penalty does not apply to attack rolls."
  },
  "shield_prof": {
    "id": "shield_prof",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "When you use a shield, the shield check penalty applies only to skill checks, not attack rolls.",
    "source": "phb",
    "name": "Shield Proficiency",
    "benefit": "When you use a shield, the shield check penalty applies only to skill checks, not attack rolls."
  },
  "tower_shield_prof": {
    "id": "tower_shield_prof",
    "category": "general",
    "prereqs": [
      {
        "type": "feat",
        "id": "shield_prof"
      }
    ],
    "parent": "shield_prof",
    "normalRaw": "",
    "specialRaw": "Fighters get this for free.",
    "appEffect": "When you use a tower shield, its penalty applies only to skill checks, not attack rolls.",
    "source": "phb",
    "name": "Tower Shield Proficiency",
    "benefit": "When you use a tower shield, its penalty applies only to skill checks, not attack rolls."
  },
  "simple_weapon_prof": {
    "id": "simple_weapon_prof",
    "category": "general",
    "prereqs": [],
    "normalRaw": "Non-proficient attacks suffer a -4 penalty.",
    "specialRaw": "",
    "appEffect": "You make attack rolls with simple weapons without penalty.",
    "source": "phb",
    "name": "Simple Weapon Proficiency",
    "benefit": "You make attack rolls with simple weapons without penalty."
  },
  "martial_weapon_prof": {
    "id": "martial_weapon_prof",
    "category": "general",
    "prereqs": [],
    "hasOption": true,
    "optionType": "weapon",
    "normalRaw": "",
    "specialRaw": "Fighters, Paladins, Rangers get all martial proficiencies.",
    "appEffect": "You make attack rolls with the selected martial weapon without penalty.",
    "source": "phb",
    "name": "Martial Weapon Proficiency",
    "benefit": "You make attack rolls with the selected martial weapon without penalty."
  },
  "acrobatic": {
    "id": "acrobatic",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Jump and Tumble checks",
    "source": "phb",
    "name": "Acrobatic",
    "benefit": "+2 bonus on Jump and Tumble checks."
  },
  "agile": {
    "id": "agile",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Balance and Escape Artist checks.",
    "source": "phb",
    "name": "Agile",
    "benefit": "+2 bonus on Balance and Escape Artist checks."
  },
  "alertness": {
    "id": "alertness",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Listen and Spot checks",
    "source": "phb",
    "name": "Alertness",
    "benefit": "+2 bonus on Listen and Spot checks."
  },
  "animal_affinity": {
    "id": "animal_affinity",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Handle Animal and Ride checks.",
    "source": "phb",
    "name": "Animal Affinity",
    "benefit": "+2 bonus on Handle Animal and Ride checks."
  },
  "athletic": {
    "id": "athletic",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Climb and Swim checks",
    "source": "phb",
    "name": "Athletic",
    "benefit": "+2 bonus on Climb and Swim checks."
  },
  "deceitful": {
    "id": "deceitful",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Disguise and Forgery checks",
    "source": "phb",
    "name": "Deceitful",
    "benefit": "+2 bonus on Disguise and Forgery checks."
  },
  "deft_hands": {
    "id": "deft_hands",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Sleight of Hand and Use Rope checks",
    "source": "phb",
    "name": "Deft Hands",
    "benefit": "+2 bonus on Sleight of Hand and Use Rope checks."
  },
  "diligent": {
    "id": "diligent",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Appraise and Decipher Script checks",
    "source": "phb",
    "name": "Diligent",
    "benefit": "+2 bonus on Appraise and Decipher Script checks."
  },
  "investigator": {
    "id": "investigator",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Gather Information and Search checks",
    "source": "phb",
    "name": "Investigator",
    "benefit": "+2 bonus on Gather Information and Search checks."
  },
  "negotiator": {
    "id": "negotiator",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Diplomacy and Sense Motive checks",
    "source": "phb",
    "name": "Negotiator",
    "benefit": "+2 bonus on Diplomacy and Sense Motive checks."
  },
  "nimble_fingers": {
    "id": "nimble_fingers",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Disable Device and Open Lock checks",
    "source": "phb",
    "name": "Nimble Fingers",
    "benefit": "+2 bonus on Open Lock and Disable Device checks."
  },
  "persuasive": {
    "id": "persuasive",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Bluff and Intimidate checks",
    "source": "phb",
    "name": "Persuasive",
    "benefit": "+2 bonus on Bluff and Intimidate checks."
  },
  "self_sufficient": {
    "id": "self_sufficient",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Heal and Survival checks",
    "source": "phb",
    "name": "Self-Sufficient",
    "benefit": "+2 bonus on Heal and Survival checks."
  },
  "stealthy": {
    "id": "stealthy",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Hide and Move Silently checks",
    "source": "phb",
    "name": "Stealthy",
    "benefit": "+2 bonus on Hide and Move Silently checks."
  },
  "magical_aptitude": {
    "id": "magical_aptitude",
    "category": "general",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on Spellcraft and Use Magic Device checks",
    "source": "phb",
    "name": "Magical Aptitude",
    "benefit": "+2 bonus on Spellcraft and Use Magic Device checks."
  },
  "skill_focus": {
    "id": "skill_focus",
    "category": "general",
    "prereqs": [],
    "hasOption": true,
    "optionType": "skill",
    "normalRaw": "",
    "specialRaw": "You can gain this feat multiple times, choosing a different skill each time.",
    "appEffect": "+3 bonus on chosen skill checks",
    "source": "phb",
    "name": "Skill Focus",
    "benefit": "You get a +3 bonus on all checks involving the chosen skill."
  },
  "improved_turning": {
    "id": "improved_turning",
    "category": "general",
    "prereqs": [
      {
        "type": "special",
        "desc": "Ability to turn or rebuke creatures"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "You turn or rebuke creatures as if you were one level higher than you actually are.",
    "source": "phb",
    "name": "Improved Turning",
    "benefit": "You turn or rebuke creatures as if you were one level higher than you actually are."
  }
};
