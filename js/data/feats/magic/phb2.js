/**
 * @module    phb2
 * @summary   Standardized D&D 3.5e RAW English feats registry.
 * @exports   MAGIC_FEATS_REGISTRY_PHB2
 */

export const MAGIC_FEATS_REGISTRY_PHB2 = {
  "arcane_thesis": {
    "id": "arcane_thesis",
    "category": "metamagic",
    "source": "phb2",
    "prereqs": [
      {
        "type": "custom",
        "desc": "Knowledge (arcana) 9 ranks"
      },
      {
        "type": "casterLevel",
        "value": 1
      }
    ],
    "hasOption": true,
    "optionType": "spell",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Select one spell",
    "name": "Arcane Thesis",
    "benefit": "Select one spell. You cast this spell at +2 caster level. Any metamagic feat applied to this spell has its spell slot adjustment reduced by 1 (minimum +0)."
  },
  "arcane_consumption": {
    "id": "arcane_consumption",
    "category": "metamagic",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "toughness"
      },
      {
        "type": "casterLevel",
        "value": 6
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Once per day as a swift action, you can grant the next spell you cast a +4 bonus on its save DC",
    "name": "Arcane Consumption",
    "benefit": "Once per day as a swift action, you can grant the next spell you cast a +4 bonus on its save DC. You must cast this spell before the end of your turn. You then become fatigued for 12 hours."
  },
  "fiery_fist": {
    "id": "fiery_fist",
    "category": "metamagic",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "improved_unarmed_strike"
      },
      {
        "type": "feat",
        "id": "stunning_fist"
      },
      {
        "type": "stat",
        "name": "dex",
        "value": 13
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
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "As a swift action, you can expend one of your daily uses of Stunning Fist to cloak your hands in fire",
    "name": "Fiery Fist",
    "benefit": "As a swift action, you can expend one of your daily uses of Stunning Fist to cloak your hands in fire. Your unarmed strikes deal an extra 1d6 points of fire damage until the start of your next turn."
  },
  "blistering_spell": {
    "id": "blistering_spell",
    "category": "metamagic",
    "source": "phb2",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Metamagic (+1 slot level): A fire spell deals +2 fire damage per spell level and imposes a -2 penalty on attacks and saves.",
    "name": "Blistering Spell",
    "benefit": "Metamagic (+1 slot level): A fire spell deals +2 fire damage per spell level and imposes a -2 penalty on attacks and saves."
  },
  "flash_frost_spell": {
    "id": "flash_frost_spell",
    "category": "metamagic",
    "source": "phb2",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Metamagic (+1 slot level): A cold spell deals +2 cold damage per spell level and coats the area in slippery ice.",
    "name": "Flash Frost Spell",
    "benefit": "Metamagic (+1 slot level): A cold spell deals +2 cold damage per spell level and coats the area in slippery ice."
  },
  "earthbound_spell": {
    "id": "earthbound_spell",
    "category": "metamagic",
    "source": "phb2",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Metamagic (+1 slot level): Place a spell on the ground that triggers when a creature enters its space.",
    "name": "Earthbound Spell",
    "benefit": "Metamagic (+1 slot level): Place a spell on the ground that triggers when a creature enters its space."
  },
  "smiting_spell": {
    "id": "smiting_spell",
    "category": "metamagic",
    "source": "phb2",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Metamagic (+1 slot level): Channel a touch spell into a melee weapon, discharging it on your next successful strike.",
    "name": "Smiting Spell",
    "benefit": "Metamagic (+1 slot level): Channel a touch spell into a melee weapon, discharging it on your next successful strike."
  },
  "imbued_summoning": {
    "id": "imbued_summoning",
    "category": "metamagic",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "augment_summoning"
      }
    ],
    "parent": "augment_summoning",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Metamagic (+1 slot level): Automatically cast a 3rd-level or lower buff spell on a creature as you summon it.",
    "name": "Imbued Summoning",
    "benefit": "Metamagic (+1 slot level): Automatically cast a 3rd-level or lower buff spell on a creature as you summon it."
  },
  "elven_spell_lore": {
    "id": "elven_spell_lore",
    "category": "magic",
    "source": "phb2",
    "prereqs": [
      {
        "type": "skill",
        "skill": "knowledge_arcana",
        "ranks": 12
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+2 bonus on caster level checks to dispel, and you can alter energy types of prepared spells.",
    "name": "Elven Spell Lore",
    "benefit": "+2 bonus on caster level checks to dispel, and you can alter energy types of prepared spells."
  },
  "dampen_spell": {
    "id": "dampen_spell",
    "category": "magic",
    "source": "phb2",
    "prereqs": [
      {
        "type": "feat",
        "id": "improved_counterspell"
      }
    ],
    "parent": "improved_counterspell",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Immediate action: expend a spell slot to reduce a foe's spell DC by the level of the slot expended.",
    "name": "Dampen Spell",
    "benefit": "Immediate action: expend a spell slot to reduce a foe's spell DC by the level of the slot expended."
  },
  "spell_linked_familiar": {
    "id": "spell_linked_familiar",
    "category": "magic",
    "source": "phb2",
    "prereqs": [
      {
        "type": "special",
        "desc": "Familiar, caster level 9th"
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Cast spells of up to 2nd level through your familiar up to a range of 1 mile.",
    "name": "Spell-Linked Familiar",
    "benefit": "Cast spells of up to 2nd level through your familiar up to a range of 1 mile."
  }
};
