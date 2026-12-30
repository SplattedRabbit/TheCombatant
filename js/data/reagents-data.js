/**
 * @module    reagents-data
 * @summary   Canonical registry of expensive D&D 3.5e spell material components and foci
 *            (extracted from data/spells-phb.json, spells-phb2.json, spells-ca.json, spells-cs.json).
 *            Used strictly by the Alchemist Savant-exclusive Reagents inventory tab.
 * @exports   REAGENTS_REGISTRY, getReagentsForSpell
 * @reads     none
 * @stateOps  none
 * @depends   none
 * @notHere   Availability logic -> js/rules/alchemistComponentRules.js | UI -> AlchemistComponentsPanel.tsx
 */

export const REAGENTS_REGISTRY = [
  { id: 'jade_dust_10', name: 'Jade Dust', costGp: 10, kind: 'material', spellKeys: ['magic_mouth'], note: 'With a small bit of honeycomb' },
  { id: 'powdered_silver_25', name: 'Powdered Silver / Silver Dust', costGp: 25, kind: 'material', spellKeys: ['bless_water', 'curse_water', 'consecrate', 'desecrate'], note: '5 lb. silver dust' },
  { id: 'gold_dust_25', name: 'Gold Dust (Half-pound)', costGp: 25, kind: 'material', spellKeys: ['fire_trap'], note: 'Half-pound sprinkled on warded object' },
  { id: 'diamond_dust_50', name: 'Diamond Dust', costGp: 50, kind: 'material', spellKeys: ['nondetection'], note: 'Pinch of diamond dust' },
  { id: 'gold_dust_50', name: 'Gold Dust (1 lb.)', costGp: 50, kind: 'material', spellKeys: ['wall_of_iron'], note: '1 lb. gold dust + sheet iron' },
  { id: 'lead_ink_50', name: 'Lead-Based Ink', costGp: 50, kind: 'material', spellKeys: ['illusory_script'], note: 'Not less than 50 gp' },
  { id: 'ruby_dust_50', name: 'Ruby Dust (Fine)', costGp: 50, kind: 'material', spellKeys: ['continual_flame'], note: 'Sprinkled on target item' },
  { id: 'pearl_100', name: 'Pearl', costGp: 100, kind: 'material', spellKeys: ['identify'], note: 'Crushed & stirred into wine' },
  { id: 'jade_dust_250', name: 'Jade Dust (Ground)', costGp: 250, kind: 'material', spellKeys: ['false_vision'], note: 'Ground dust of jade' },
  { id: 'true_seeing_ointment_250', name: 'True Seeing Eye Ointment', costGp: 250, kind: 'material', spellKeys: ['true_seeing'], note: 'Mushroom powder, saffron & fat' },
  { id: 'amber_dust_500', name: 'Powdered Amber', costGp: 500, kind: 'material', spellKeys: ['sepia_snake_sigil'], note: 'With snake scale & mushroom spores' },
  { id: 'black_pearl_500', name: 'Crushed Black Pearl', costGp: 500, kind: 'material', spellKeys: ['circle_of_death'], note: 'Minimum value 500 gp' },
  { id: 'diamond_500', name: 'Diamond (Crushed)', costGp: 500, kind: 'material', spellKeys: ['protection_from_spells'], note: 'Crushed & sprinkled over targets' },
  { id: 'amber_dust_1000', name: 'Amber Dust (Circle)', costGp: 1000, kind: 'material', spellKeys: ['teleportation_circle'], note: 'Covers area of the circle' },
  { id: 'clone_supplies_1000', name: 'Laboratory Supplies (Clone)', costGp: 1000, kind: 'material', spellKeys: ['clone'], note: 'With 1 cu. in. living flesh sample' },
  { id: 'herbs_oils_incense_1000', name: 'Herbs, Oils & Incense', costGp: 1000, kind: 'material', spellKeys: ['hallow', 'unhallow'], note: '+1,000 gp per level of tied spell' },
  { id: 'jacinth_1000', name: 'Jacinth (+ Silver Bars)', costGp: 1000, kind: 'material', spellKeys: ['astral_projection'], note: '+5 gp silver bar per target' },
  { id: 'rare_oils_1000', name: 'Rare Oils & Unguents', costGp: 1000, kind: 'material', spellKeys: ['reincarnate'], note: 'Spread over remains' },
  { id: 'sapphire_1000', name: 'Sapphire', costGp: 1000, kind: 'material', spellKeys: ['drawmij_s_instant_summons'], note: 'Crushed when summoning' },
  { id: 'ruby_dust_1500', name: 'Ruby Dust (Forcecage)', costGp: 1500, kind: 'material', spellKeys: ['forcecage'], note: 'Tossed into the air on cast' },
  { id: 'diamonds_5000', name: 'Diamonds', costGp: 5000, kind: 'material', spellKeys: ['raise_dead'], note: 'Total value at least 5,000 gp' },
  { id: 'gem_powder_mix_5000', name: 'Mixed Gem Powder', costGp: 5000, kind: 'material', spellKeys: ['temporal_stasis'], note: 'Diamond, emerald, ruby & sapphire' },
  // Foci (reusable, not consumed on cast)
  { id: 'mansion_miniatures_15', name: 'Mansion Miniature Set', costGp: 15, kind: 'focus', spellKeys: ['mansion'], note: 'Ivory portal, marble & silver spoon' },
  { id: 'platinum_rings_50', name: 'Pair of Platinum Rings', costGp: 50, kind: 'focus', spellKeys: ['shield_other'], note: '50 gp each (worn by both)' },
  { id: 'clone_lab_500', name: 'Clone Laboratory Equipment', costGp: 500, kind: 'focus', spellKeys: ['clone'], note: 'Reusable laboratory setup' },
  { id: 'silver_symbol_500', name: 'Marked Silver Holy/Unholy Symbol', costGp: 500, kind: 'focus', spellKeys: ['destruction'], note: 'Verses of anathema' },
  { id: 'protection_diamond_1000', name: 'Diamond Focus', costGp: 1000, kind: 'focus', spellKeys: ['protection_from_spells'], note: '1 diamond per protected creature' },
  { id: 'black_sapphire_1000', name: 'Black Sapphire Focus', costGp: 1000, kind: 'focus', spellKeys: ['soul_bind'], note: '1,000 gp per HD of trapped creature' },
];

const REAGENTS_BY_SPELL = new Map();
REAGENTS_REGISTRY.forEach((reagent) => {
  reagent.spellKeys.forEach((spellKey) => {
    const existing = REAGENTS_BY_SPELL.get(spellKey) || [];
    existing.push(reagent);
    REAGENTS_BY_SPELL.set(spellKey, existing);
  });
});

/**
 * Returns all canonical expensive reagents / foci required by the given spellKey.
 */
export function getReagentsForSpell(spellKey) {
  if (!spellKey) return [];
  return REAGENTS_BY_SPELL.get(spellKey) || [];
}
