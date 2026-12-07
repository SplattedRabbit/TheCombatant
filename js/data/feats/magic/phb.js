/**
 * @module    phb
 * @summary   Standardized D&D 3.5e RAW English feats registry.
 * @exports   MAGIC_FEATS_REGISTRY_PHB
 */

export const MAGIC_FEATS_REGISTRY_PHB = {
  "brew_potion": {
    "id": "brew_potion",
    "category": "item_creation",
    "prereqs": [
      {
        "type": "casterLevel",
        "value": 3
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Brew potions of spells up to 3rd level (Caster level 3rd)",
    "source": "phb",
    "name": "Brew Potion",
    "benefit": "Create magic potions of spells level 3 or lower."
  },
  "scribe_scroll": {
    "id": "scribe_scroll",
    "category": "item_creation",
    "prereqs": [
      {
        "type": "casterLevel",
        "value": 1
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Scribe scrolls of any known/prepared spells",
    "source": "phb",
    "name": "Scribe Scroll",
    "benefit": "Create magic scrolls."
  },
  "craft_wand": {
    "id": "craft_wand",
    "category": "item_creation",
    "prereqs": [
      {
        "type": "casterLevel",
        "value": 5
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Craft wands of spells up to 4th level (Caster level 5th)",
    "source": "phb",
    "name": "Craft Wand",
    "benefit": "Create magic wands of spells level 4 or lower."
  },
  "craft_arms_armor": {
    "id": "craft_arms_armor",
    "category": "item_creation",
    "prereqs": [
      {
        "type": "casterLevel",
        "value": 5
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Create magic weapons, armor, and shields.",
    "source": "phb",
    "name": "Craft Magic Arms and Armor",
    "benefit": "Create magic weapons, armor, and shields."
  },
  "craft_wondrous": {
    "id": "craft_wondrous",
    "category": "item_creation",
    "prereqs": [
      {
        "type": "casterLevel",
        "value": 3
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Create magic wondrous items.",
    "source": "phb",
    "name": "Craft Wondrous Item",
    "benefit": "Create magic wondrous items."
  },
  "craft_rod": {
    "id": "craft_rod",
    "category": "item_creation",
    "prereqs": [
      {
        "type": "casterLevel",
        "value": 9
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Craft magic rods (Caster level 9th)",
    "source": "phb",
    "name": "Craft Rod",
    "benefit": "Create magic rods."
  },
  "craft_staff": {
    "id": "craft_staff",
    "category": "item_creation",
    "prereqs": [
      {
        "type": "casterLevel",
        "value": 12
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Craft magic staffs (Caster level 12th)",
    "source": "phb",
    "name": "Craft Staff",
    "benefit": "Create magic staffs."
  },
  "forge_ring": {
    "id": "forge_ring",
    "category": "item_creation",
    "prereqs": [
      {
        "type": "casterLevel",
        "value": 12
      }
    ],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Forge magic rings (Caster level 12th)",
    "source": "phb",
    "name": "Forge Ring",
    "benefit": "Create magic rings."
  },
  "empower_spell": {
    "id": "empower_spell",
    "category": "metamagic",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Increase variable numeric spell effects by 50% (+2 spell slot level)",
    "source": "phb",
    "name": "Empower Spell",
    "benefit": "Increase spell’s variable, numeric effects by 50% (+2 spell slot level)."
  },
  "enlarge_spell": {
    "id": "enlarge_spell",
    "category": "metamagic",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Double spell range (+1 spell slot level)",
    "source": "phb",
    "name": "Enlarge Spell",
    "benefit": "Double spell’s range (+1 spell slot level)."
  },
  "extend_spell": {
    "id": "extend_spell",
    "category": "metamagic",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Double spell duration (+1 spell slot level)",
    "source": "phb",
    "name": "Extend Spell",
    "benefit": "Double spell’s duration (+1 spell slot level)."
  },
  "heighten_spell": {
    "id": "heighten_spell",
    "category": "metamagic",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Cast spell as higher level for DC and countering (variable slot level)",
    "source": "phb",
    "name": "Heighten Spell",
    "benefit": "Cast spells as higher level (slot level used determines DC and target)."
  },
  "maximize_spell": {
    "id": "maximize_spell",
    "category": "metamagic",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Maximize variable numeric spell effects (+3 spell slot level)",
    "source": "phb",
    "name": "Maximize Spell",
    "benefit": "Maximize spell’s variable, numeric effects (+3 spell slot level)."
  },
  "quicken_spell": {
    "id": "quicken_spell",
    "category": "metamagic",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Cast spell as a swift action (+4 spell slot level)",
    "source": "phb",
    "name": "Quicken Spell",
    "benefit": "Cast spells as a swift action (+4 spell slot level)."
  },
  "silent_spell": {
    "id": "silent_spell",
    "category": "metamagic",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Cast spell without verbal component (+1 spell slot level)",
    "source": "phb",
    "name": "Silent Spell",
    "benefit": "Cast spells without verbal components (+1 spell slot level)."
  },
  "still_spell": {
    "id": "still_spell",
    "category": "metamagic",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Cast spell without somatic component (+1 spell slot level)",
    "source": "phb",
    "name": "Still Spell",
    "benefit": "Cast spells without somatic components (+1 spell slot level)."
  },
  "widen_spell": {
    "id": "widen_spell",
    "category": "metamagic",
    "prereqs": [],
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "Increase area of spell by 100% (+3 spell slot level)",
    "source": "phb",
    "name": "Widen Spell",
    "benefit": "Double spell’s area (+3 spell slot level)."
  },
  "augment_summoning": {
    "id": "augment_summoning",
    "category": "magic",
    "prereqs": [
      {
        "type": "feat",
        "id": "spell_focus"
      }
    ],
    "parent": "spell_focus",
    "normalRaw": "",
    "specialRaw": "",
    "appEffect": "+4 Strength and +4 Constitution to summoned creatures",
    "source": "phb",
    "name": "Augment Summoning",
    "benefit": "Each creature you conjure with any summon spell gains a +4 enhancement bonus to Strength and Constitution for the duration of the spell that summoned it."
  },
  "improved_counterspell": {
    "id": "improved_counterspell",
    "category": "magic",
    "prereqs": [],
    "normalRaw": "Without this feat, you must use the exact same spell, or a specifically designed counter.",
    "specialRaw": "",
    "appEffect": "Counterspell using any spell of same school of higher or equal level",
    "source": "phb",
    "name": "Improved Counterspell",
    "benefit": "When counterspelling, you may use a spell of the same school that is one or more levels higher than the target spell."
  }
};
