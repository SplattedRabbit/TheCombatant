/**
 * @module    phb2
 * @summary   Standardized D&D 3.5e RAW English feats registry.
 * @exports   COMBAT_FEATS_REGISTRY_PHB2
 */

export const COMBAT_FEATS_REGISTRY_PHB2 = {
  "acrobatic_strike": {
    "id": "acrobatic_strike",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Tumble 12 ranks"
      }
    ],
    "normalRaw": "",
    "specialRaw": "A fighter may select Acrobatic Strike as one of his fighter bonus feats.",
    "appEffect": "If you succeed on a Tumble check to move through an enemy's threatened area or space, you gain a +6 bonus on y...",
    "name": "Acrobatic Strike",
    "benefit": "If you succeed on a Tumble check to move through an enemy's threatened area or space, you gain a +6 bonus on your next single melee attack roll against that enemy."
  },
  "bounding_assault": {
    "id": "bounding_assault",
    "category": "combat",
    "source": "phb2",
    "parent": "spring_attack",
    "prereqs": [
      {
        "type": "feat",
        "id": "spring_attack"
      },
      {
        "type": "stat",
        "name": "dex",
        "value": 13
      },
      {
        "type": "bab",
        "value": 12
      }
    ],
    "normalRaw": "Spring Attack allows only a single attack.",
    "specialRaw": "A fighter may select Bounding Assault as one of his fighter bonus feats.",
    "appEffect": "When using the Spring Attack feat, you can designate two foes and make a single melee attack against each",
    "name": "Bounding Assault",
    "benefit": "When using the Spring Attack feat, you can designate two foes and make a single melee attack against each. Your movement resolves normally between or after the attacks."
  },
  "brutal_strike": {
    "id": "brutal_strike",
    "category": "combat",
    "source": "phb2",
    "parent": "power_attack",
    "prereqs": [
      {
        "type": "feat",
        "id": "power_attack"
      },
      {
        "type": "stat",
        "name": "str",
        "value": 13
      },
      {
        "type": "bab",
        "value": 6
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "When using Power Attack with a bludgeoning weapon, you can choose to make a brutal strike",
    "name": "Brutal Strike",
    "benefit": "When using Power Attack with a bludgeoning weapon, you can choose to make a brutal strike. If you hit, target must make a Fortitude save (DC 10 + Power Attack damage added) or be sickened for 1 round."
  },
  "rapid_blitz": {
    "id": "rapid_blitz",
    "category": "combat",
    "source": "phb2",
    "parent": "bounding_assault",
    "prereqs": [
      {
        "type": "feat",
        "id": "bounding_assault"
      },
      {
        "type": "stat",
        "name": "dex",
        "value": 13
      },
      {
        "type": "bab",
        "value": 18
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "When using the Spring Attack feat, you can designate three foes and make a single melee attack against each, m...",
    "name": "Rapid Blitz",
    "benefit": "When using the Spring Attack feat, you can designate three foes and make a single melee attack against each, moving normally between them."
  },
  "crossbow_sniper": {
    "id": "crossbow_sniper",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "weapon_focus"
      },
      {
        "type": "bab",
        "value": 1
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Apply half your Dexterity bonus on damage rolls with selected crossbow",
    "name": "Crossbow Sniper",
    "benefit": "Apply half your Dexterity bonus on damage rolls with selected crossbow. Ranged sneak attacks can be made out to 60 feet."
  },
  "deadeye_shot": {
    "id": "deadeye_shot",
    "category": "combat",
    "source": "phb2",
    "parent": "precise_shot",
    "prereqs": [
      {
        "type": "feat",
        "id": "point_blank_shot"
      },
      {
        "type": "feat",
        "id": "precise_shot"
      },
      {
        "type": "bab",
        "value": 4
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "By readying a ranged attack against a foe adjacent to an ally, you deny that foe their Dex bonus to AC against...",
    "name": "Deadeye Shot",
    "benefit": "By readying a ranged attack against a foe adjacent to an ally, you deny that foe their Dex bonus to AC against your attack if the ally hits them."
  },
  "defensive_sweep": {
    "id": "defensive_sweep",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "bab",
        "value": 15
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Foes starting their turn adjacent to you provoke an attack of opportunity if they do not move during their turn.",
    "name": "Defensive Sweep",
    "benefit": "Foes starting their turn adjacent to you provoke an attack of opportunity if they do not move during their turn."
  },
  "melee_weapon_mastery": {
    "id": "melee_weapon_mastery",
    "category": "combat",
    "source": "phb2",
    "parent": "weapon_specialization",
    "prereqs": [
      {
        "type": "feat",
        "id": "weapon_focus"
      },
      {
        "type": "feat",
        "id": "weapon_specialization"
      },
      {
        "type": "bab",
        "value": 8
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Select bludgeoning, piercing, or slashing",
    "name": "Melee Weapon Mastery",
    "benefit": "Select bludgeoning, piercing, or slashing. You gain +1 on attacks and +2 on damage with all melee weapons of that type."
  },
  "robilars_gambit": {
    "id": "robilars_gambit",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_reflexes"
      },
      {
        "type": "bab",
        "value": 12
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Foes gain +4 bonus on attack and damage rolls against you, but each attack they resolve against you provokes a...",
    "name": "Robilar's Gambit",
    "benefit": "Foes gain +4 bonus on attack and damage rolls against you, but each attack they resolve against you provokes an attack of opportunity from you."
  },
  "shield_specialization": {
    "id": "shield_specialization",
    "category": "combat",
    "source": "phb2",
    "hasOption": true,
    "optionType": "shield",
    "prereqs": [
      {
        "type": "feat",
        "id": "shield_prof"
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat. You can gain this feat multiple times. Its effects do not stack. Each time you take the feat, it applies for a new type of shield.",
    "appEffect": "Increase the shield bonus to AC granted by your chosen type of shield by 1.",
    "name": "Shield Specialization",
    "benefit": "Increase the shield bonus to AC granted by your chosen type of shield by 1."
  },
  "shield_ward": {
    "id": "shield_ward",
    "category": "combat",
    "source": "phb2",
    "parent": "shield_specialization",
    "prereqs": [
      {
        "type": "feat",
        "id": "shield_specialization"
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Apply shield bonus to touch AC and to resist bull rush, disarm, grapple, overrun, and trip checks.",
    "name": "Shield Ward",
    "benefit": "Apply shield bonus to touch AC and to resist bull rush, disarm, grapple, overrun, and trip checks."
  },
  "two_weapon_pounce": {
    "id": "two_weapon_pounce",
    "category": "combat",
    "source": "phb2",
    "parent": "two_weapon_fighting",
    "prereqs": [
      {
        "type": "feat",
        "id": "two_weapon_fighting"
      },
      {
        "type": "stat",
        "name": "dex",
        "value": 15
      },
      {
        "type": "bab",
        "value": 6
      }
    ],
    "normalRaw": "Charging allows only a single attack.",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "When you make a charge, you can attack with both of your equipped weapons instead of just one.",
    "name": "Two-Weapon Pounce",
    "benefit": "When you make a charge, you can attack with both of your equipped weapons instead of just one."
  },
  "two_weapon_rend": {
    "id": "two_weapon_rend",
    "category": "combat",
    "source": "phb2",
    "parent": "improved_two_weapon_fighting",
    "prereqs": [
      {
        "type": "feat",
        "id": "two_weapon_fighting"
      },
      {
        "type": "feat",
        "id": "improved_two_weapon_fighting"
      },
      {
        "type": "stat",
        "name": "dex",
        "value": 15
      },
      {
        "type": "bab",
        "value": 11
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "If you hit an opponent with both primary and off-hand weapons, you deal an extra 1d6 + 1.5x Str mod damage.",
    "name": "Two-Weapon Rend",
    "benefit": "If you hit an opponent with both primary and off-hand weapons, you deal an extra 1d6 + 1.5x Str mod damage."
  },
  "vexing_flanker": {
    "id": "vexing_flanker",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_reflexes"
      }
    ],
    "normalRaw": "Flanking bonus is +2.",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "A +4 bonus on attack rolls when flanking an opponent, rather than the standard +2.",
    "name": "Vexing Flanker",
    "benefit": "You gain a +4 bonus on attack rolls when flanking an opponent, rather than the standard +2."
  },
  "adaptable_flanker": {
    "id": "adaptable_flanker",
    "category": "combat",
    "source": "phb2",
    "parent": "vexing_flanker",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_reflexes"
      },
      {
        "type": "feat",
        "id": "vexing_flanker"
      },
      {
        "type": "bab",
        "value": 4
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "As a swift action, you can count as occupying any adjacent square you threaten for flanking purposes.",
    "name": "Adaptable Flanker",
    "benefit": "As a swift action, you can count as occupying any adjacent square you threaten for flanking purposes."
  },
  "agile_shield_fighter": {
    "id": "agile_shield_fighter",
    "category": "combat",
    "source": "phb2",
    "parent": "shield_specialization",
    "prereqs": [
      {
        "type": "feat",
        "id": "improved_shield_bash"
      },
      {
        "type": "feat",
        "id": "shield_specialization"
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "When making a shield bash and armed strike as part of a full attack, you take a -2 penalty on each attack.",
    "name": "Agile Shield Fighter",
    "benefit": "When making a shield bash and armed strike as part of a full attack, you take a -2 penalty on each attack."
  },
  "telling_blow": {
    "id": "telling_blow",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Sneak attack or skirmish"
      }
    ],
    "normalRaw": "",
    "specialRaw": "A fighter may select Telling Blow as one of his fighter bonus feats.",
    "appEffect": "Whenever you score a critical hit, you add your sneak attack or skirmish damage to the damage roll.",
    "name": "Telling Blow",
    "benefit": "Whenever you score a critical hit, you add your sneak attack or skirmish damage to the damage roll."
  },
  "armor_specialization": {
    "id": "armor_specialization",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "bab",
        "value": 12
      },
      {
        "type": "special",
        "desc": "Proficiency with selected armor type"
      }
    ],
    "hasOption": true,
    "optionType": "armor",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Damage reduction 2/— when wearing the chosen type of armor (medium or heavy).",
    "name": "Armor Specialization",
    "benefit": "You gain damage reduction 2/— when wearing the chosen type of armor (medium or heavy)."
  },
  "weapon_supremacy": {
    "id": "weapon_supremacy",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "greater_weapon_focus"
      },
      {
        "type": "feat",
        "id": "greater_weapon_specialization"
      },
      {
        "type": "feat",
        "id": "melee_weapon_mastery"
      },
      {
        "type": "classLevel",
        "class": "fighter",
        "value": 18
      }
    ],
    "hasOption": true,
    "optionType": "weapon",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "With chosen weapon: +4 bonus on checks to resist disarm, can take 10 on one attack roll per round, +1 shield b...",
    "name": "Weapon Supremacy",
    "benefit": "With chosen weapon: +4 bonus on checks to resist disarm, can take 10 on one attack roll per round, +1 shield bonus to AC, and can wield weapon in grapple."
  },
  "ranged_weapon_mastery": {
    "id": "ranged_weapon_mastery",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "weapon_focus"
      },
      {
        "type": "feat",
        "id": "weapon_specialization"
      },
      {
        "type": "feat",
        "id": "point_blank_shot"
      },
      {
        "type": "bab",
        "value": 8
      }
    ],
    "hasOption": true,
    "optionType": "weapon",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "+2 bonus on attack and damage rolls with ranged weapons of the chosen damage type, and range increment increases by 20 feet.",
    "name": "Ranged Weapon Mastery",
    "benefit": "+2 bonus on attack and damage rolls with ranged weapons of the chosen damage type, and range increment increases by 20 feet."
  },
  "crushing_strike": {
    "id": "crushing_strike",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "weapon_focus"
      },
      {
        "type": "feat",
        "id": "weapon_specialization"
      },
      {
        "type": "feat",
        "id": "melee_weapon_mastery"
      },
      {
        "type": "bab",
        "value": 14
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Each time you hit with a bludgeoning weapon, you gain a cumulative +1 bonus on attack rolls against that oppon...",
    "name": "Crushing Strike",
    "benefit": "Each time you hit with a bludgeoning weapon, you gain a cumulative +1 bonus on attack rolls against that opponent for the rest of your turn."
  },
  "driving_attack": {
    "id": "driving_attack",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "weapon_focus"
      },
      {
        "type": "feat",
        "id": "weapon_specialization"
      },
      {
        "type": "feat",
        "id": "melee_weapon_mastery"
      },
      {
        "type": "bab",
        "value": 14
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Full-round action: make a single attack with a piercing weapon",
    "name": "Driving Attack",
    "benefit": "Full-round action: make a single attack with a piercing weapon. If it hits, you also initiate a bull rush with a bonus, knocking the foe prone if driven back 10+ feet."
  },
  "slashing_flurry": {
    "id": "slashing_flurry",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "weapon_focus"
      },
      {
        "type": "feat",
        "id": "weapon_specialization"
      },
      {
        "type": "feat",
        "id": "melee_weapon_mastery"
      },
      {
        "type": "bab",
        "value": 14
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "When making a full attack with a slashing weapon, you can make one additional attack with chosen weapon at you...",
    "name": "Slashing Flurry",
    "benefit": "When making a full attack with a slashing weapon, you can make one additional attack with chosen weapon at your highest base attack bonus, taking a -5 penalty on all attacks that round."
  },
  "combat_focus": {
    "id": "combat_focus",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "In combat, you gain a +2 bonus on Will saves",
    "name": "Combat Focus",
    "benefit": "In combat, you gain a +2 bonus on Will saves. After your first successful attack, you gain combat focus for 10 rounds (longer with additional combat focus feats)."
  },
  "combat_awareness": {
    "id": "combat_awareness",
    "category": "combat",
    "source": "phb2",
    "parent": "combat_focus",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_focus"
      },
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      },
      {
        "type": "bab",
        "value": 12
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "While your combat focus is active, you know the current hit point total and status of each adjacent ally and enemy.",
    "name": "Combat Awareness",
    "benefit": "While your combat focus is active, you know the current hit point total and status of each adjacent ally and enemy."
  },
  "combat_defense": {
    "id": "combat_defense",
    "category": "combat",
    "source": "phb2",
    "parent": "combat_focus",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_focus"
      },
      {
        "type": "feat",
        "id": "dodge"
      },
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      },
      {
        "type": "bab",
        "value": 6
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "While your combat focus is active, you can change the target of your Dodge feat as an immediate action.",
    "name": "Combat Defense",
    "benefit": "While your combat focus is active, you can change the target of your Dodge feat as an immediate action."
  },
  "combat_stability": {
    "id": "combat_stability",
    "category": "combat",
    "source": "phb2",
    "parent": "combat_focus",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_focus"
      },
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      },
      {
        "type": "bab",
        "value": 3
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "While your combat focus is active, you gain a +4 bonus on checks to resist bull rush, disarm, grapple, overrun, and trip attempts.",
    "name": "Combat Stability",
    "benefit": "While your combat focus is active, you gain a +4 bonus on checks to resist bull rush, disarm, grapple, overrun, and trip attempts."
  },
  "combat_strike": {
    "id": "combat_strike",
    "category": "combat",
    "source": "phb2",
    "parent": "combat_focus",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_focus"
      },
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      },
      {
        "type": "bab",
        "value": 12
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "As a swift action, end your combat focus to gain a bonus on all attack rolls and damage rolls equal to your ba...",
    "name": "Combat Strike",
    "benefit": "As a swift action, end your combat focus to gain a bonus on all attack rolls and damage rolls equal to your base attack bonus for the rest of your turn."
  },
  "combat_vigor": {
    "id": "combat_vigor",
    "category": "combat",
    "source": "phb2",
    "parent": "combat_focus",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_focus"
      },
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      },
      {
        "type": "bab",
        "value": 9
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "While your combat focus is active, you gain fast healing 2 (up to half your maximum hit points).",
    "name": "Combat Vigor",
    "benefit": "While your combat focus is active, you gain fast healing 2 (up to half your maximum hit points)."
  },
  "combat_tactician": {
    "id": "combat_tactician",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "dodge"
      },
      {
        "type": "stat",
        "name": "dex",
        "value": 13
      },
      {
        "type": "bab",
        "value": 12
      }
    ],
    "parent": "dodge",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "When you approach an enemy not adjacent at the start of your turn, you gain a +2 bonus on melee damage against...",
    "name": "Combat Tactician",
    "benefit": "When you approach an enemy not adjacent at the start of your turn, you gain a +2 bonus on melee damage against that enemy this turn."
  },
  "cometary_collision": {
    "id": "cometary_collision",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "power_attack"
      },
      {
        "type": "feat",
        "id": "improved_bull_rush"
      },
      {
        "type": "stat",
        "name": "str",
        "value": 13
      }
    ],
    "parent": "improved_bull_rush",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Ready an action to counter-charge an incoming foe",
    "name": "Cometary Collision",
    "benefit": "Ready an action to counter-charge an incoming foe. Your charge interrupts theirs, and you deal extra damage."
  },
  "melee_evasion": {
    "id": "melee_evasion",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_expertise"
      },
      {
        "type": "feat",
        "id": "dodge"
      },
      {
        "type": "stat",
        "name": "dex",
        "value": 13
      },
      {
        "type": "stat",
        "name": "int",
        "value": 13
      }
    ],
    "parent": "dodge",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "While fighting defensively or using total defense, negate the first melee attack from your dodge target if you...",
    "name": "Melee Evasion",
    "benefit": "While fighting defensively or using total defense, negate the first melee attack from your dodge target if your attack roll exceeds his."
  },
  "flay": {
    "id": "flay",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "power_attack"
      },
      {
        "type": "stat",
        "name": "str",
        "value": 13
      }
    ],
    "parent": "power_attack",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "When you hit an unarmored opponent (no armor or natural armor), you inflict 1d6 points of pain damage on your next turn.",
    "name": "Flay",
    "benefit": "When you hit an unarmored opponent (no armor or natural armor), you inflict 1d6 points of pain damage on your next turn."
  },
  "grenadier": {
    "id": "grenadier",
    "category": "combat",
    "source": "phb2",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "+1 on attacks and damage with splash weapons, and you can exclude one square from splash damage.",
    "name": "Grenadier",
    "benefit": "+1 on attacks and damage with splash weapons, and you can exclude one square from splash damage."
  },
  "hindering_opportunist": {
    "id": "hindering_opportunist",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_reflexes"
      },
      {
        "type": "bab",
        "value": 3
      }
    ],
    "parent": "combat_reflexes",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Replace an attack of opportunity with an aid another action to grant an ally a bonus to AC.",
    "name": "Hindering Opportunist",
    "benefit": "You can replace an attack of opportunity with an aid another action to grant an ally a bonus to AC."
  },
  "stalwart_defense": {
    "id": "stalwart_defense",
    "category": "combat",
    "source": "phb2",
    "parent": "hindering_opportunist",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_reflexes"
      },
      {
        "type": "feat",
        "id": "hindering_opportunist"
      },
      {
        "type": "bab",
        "value": 9
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Foes provoke an aid another action from you when they attack adjacent allies.",
    "name": "Stalwart Defense",
    "benefit": "Foes provoke an aid another action from you when they attack adjacent allies."
  },
  "intimidating_strike": {
    "id": "intimidating_strike",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "skill",
        "skill": "intimidate",
        "ranks": 4
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Standard action: make a melee attack with a penalty and make a free Intimidate check to shake the opponent for...",
    "name": "Intimidating Strike",
    "benefit": "Standard action: make a melee attack with a penalty and make a free Intimidate check to shake the opponent for the rest of the encounter."
  },
  "lunging_strike": {
    "id": "lunging_strike",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "bab",
        "value": 6
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Full-round action: make a single melee attack with your reach extended by 5 feet.",
    "name": "Lunging Strike",
    "benefit": "Full-round action: make a single melee attack with your reach extended by 5 feet."
  },
  "overwhelming_assault": {
    "id": "overwhelming_assault",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "bab",
        "value": 15
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Gain a +4 bonus on melee damage rolls against an adjacent opponent who did not attack you on his last turn.",
    "name": "Overwhelming Assault",
    "benefit": "Gain a +4 bonus on melee damage rolls against an adjacent opponent who did not attack you on his last turn."
  },
  "penetrating_shot": {
    "id": "penetrating_shot",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "point_blank_shot"
      },
      {
        "type": "stat",
        "name": "str",
        "value": 15
      },
      {
        "type": "bab",
        "value": 10
      }
    ],
    "parent": "point_blank_shot",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Standard action: make a single ranged attack that targets all creatures in a 60-foot line.",
    "name": "Penetrating Shot",
    "benefit": "Standard action: make a single ranged attack that targets all creatures in a 60-foot line."
  },
  "shield_sling": {
    "id": "shield_sling",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "shield_specialization"
      },
      {
        "type": "bab",
        "value": 9
      }
    ],
    "parent": "shield_specialization",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Throw your shield as a ranged attack (range increment 20 ft.), with a free trip attempt on a hit.",
    "name": "Shield Sling",
    "benefit": "Throw your shield as a ranged attack (range increment 20 ft.), with a free trip attempt on a hit."
  },
  "short_haft": {
    "id": "short_haft",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "weapon_focus"
      },
      {
        "type": "bab",
        "value": 3
      }
    ],
    "parent": "weapon_focus",
    "normalRaw": "Reach weapons cannot attack adjacent creatures.",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "As a swift action, adjust your grip on a reach weapon to strike adjacent foes instead of distant ones.",
    "name": "Short Haft",
    "benefit": "As a swift action, adjust your grip on a reach weapon to strike adjacent foes instead of distant ones."
  },
  "spectral_skirmisher": {
    "id": "spectral_skirmisher",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_reflexes"
      },
      {
        "type": "stat",
        "name": "dex",
        "value": 13
      },
      {
        "type": "bab",
        "value": 6
      }
    ],
    "parent": "combat_reflexes",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "While invisible, all opponents who attack you in melee provoke an attack of opportunity from you.",
    "name": "Spectral Skirmisher",
    "benefit": "While invisible, all opponents who attack you in melee provoke an attack of opportunity from you."
  },
  "tumbling_feint": {
    "id": "tumbling_feint",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_expertise"
      },
      {
        "type": "skill",
        "skill": "tumble",
        "ranks": 9
      }
    ],
    "parent": "combat_expertise",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Tumbling through an opponent's threatened area grants you a +5 bonus on a Bluff check to feint him.",
    "name": "Tumbling Feint",
    "benefit": "Tumbling through an opponent's threatened area grants you a +5 bonus on a Bluff check to feint him."
  },
  "versatile_unarmed_strike": {
    "id": "versatile_unarmed_strike",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "improved_unarmed_strike"
      }
    ],
    "parent": "improved_unarmed_strike",
    "normalRaw": "Unarmed strikes deal only bludgeoning damage.",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "As a swift action, choose whether your unarmed strikes deal bludgeoning, piercing, or slashing damage.",
    "name": "Versatile Unarmed Strike",
    "benefit": "As a swift action, choose whether your unarmed strikes deal bludgeoning, piercing, or slashing damage."
  },
  "water_splitting_stone": {
    "id": "water_splitting_stone",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "improved_unarmed_strike"
      },
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      },
      {
        "type": "bab",
        "value": 9
      }
    ],
    "parent": "improved_unarmed_strike",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Gain a +4 bonus on melee damage rolls with unarmed strikes against opponents with damage reduction.",
    "name": "Water Splitting Stone",
    "benefit": "Gain a +4 bonus on melee damage rolls with unarmed strikes against opponents with damage reduction."
  },
  "blood_spiked_charger": {
    "id": "blood_spiked_charger",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "bashing_charge"
      },
      {
        "type": "bab",
        "value": 6
      },
      {
        "type": "special",
        "desc": "Proficiency with armor spikes and spiked shield"
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Tactical feat: Spiked Avalanche, Spike Slam, and Spiked Charge options with spiked armor and shield.",
    "name": "Blood-Spiked Charger",
    "benefit": "Tactical feat: Spiked Avalanche, Spike Slam, and Spiked Charge options with spiked armor and shield."
  },
  "combat_cloak_expert": {
    "id": "combat_cloak_expert",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "combat_reflexes"
      },
      {
        "type": "bab",
        "value": 6
      }
    ],
    "parent": "combat_reflexes",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Tactical feat: Cloaked Strike, Flick of the Cloak, and Defense of the Cloak options using a cloak in combat.",
    "name": "Combat Cloak Expert",
    "benefit": "Tactical feat: Cloaked Strike, Flick of the Cloak, and Defense of the Cloak options using a cloak in combat."
  },
  "combat_panache": {
    "id": "combat_panache",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "stat",
        "name": "cha",
        "value": 13
      },
      {
        "type": "skill",
        "skill": "bluff",
        "ranks": 8
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Tactical feat: Sneak Smash, Play the Fool, and Fortuitous Tumble tactical options in combat.",
    "name": "Combat Panache",
    "benefit": "Tactical feat: Sneak Smash, Play the Fool, and Fortuitous Tumble tactical options in combat."
  },
  "einhander": {
    "id": "einhander",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "dodge"
      },
      {
        "type": "skill",
        "skill": "tumble",
        "ranks": 6
      },
      {
        "type": "stat",
        "name": "dex",
        "value": 13
      },
      {
        "type": "bab",
        "value": 6
      }
    ],
    "parent": "dodge",
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Tactical feat: Narrow Profile (+2 AC), Off-Hand Balance, and Lunging Thrust when fighting with a single one-ha...",
    "name": "Einhander",
    "benefit": "Tactical feat: Narrow Profile (+2 AC), Off-Hand Balance, and Lunging Thrust when fighting with a single one-handed weapon and empty off-hand."
  },
  "shadow_striker": {
    "id": "shadow_striker",
    "category": "combat",
    "source": "phb2",
    "prereqs": [
      {
        "type": "stat",
        "name": "wis",
        "value": 13
      },
      {
        "type": "special",
        "desc": "Sneak attack"
      }
    ],
    "normalRaw": "",
    "specialRaw": "Fighter bonus feat.",
    "appEffect": "Tactical feat: tactical options in dim light and shadowy areas.",
    "name": "Shadow Striker",
    "benefit": "Tactical feat: tactical options in dim light and shadowy areas."
  }
};
