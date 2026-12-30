/**
 * @module    moePrestige
 * @summary   Unified feature definitions for Magic of Eberron (MoE) prestige classes:
 *            Alchemist Savant (only).
 * @exports   getMOEPrestigeFeatures
 * @reads     classType, level, computed
 * @stateOps  none
 * @depends   UnifiedFeature type
 * @notHere   Prerequisite checks -> classValidation.js | Registry formulas -> prestigeClasses-moe.js
 */

import type { UnifiedFeature } from '../types.ts';
import type { Combatant } from '../../../../../types/combat.ts';

export function getMOEPrestigeFeatures(
  _pc: Combatant,
  classType: string,
  level: number,
  computed: Record<string, unknown>,
): UnifiedFeature[] {
  const features: UnifiedFeature[] = [];

  if (classType !== 'alchemist_savant') {
    return features;
  }

  const potionsPerDay = Number(computed?.efficientAlchemyPotionsPerDay) || (level >= 5 ? 3 : level >= 3 ? 2 : 1);

  // 1. Efficient Alchemy (Ex) - Level 1 (scales at 3 and 5)
  features.push({
    id: 'alchemist_savant_efficient_alchemy',
    name: `Efficient Alchemy (${potionsPerDay} Potion${potionsPerDay === 1 ? '' : 's'}/Day)`,
    source: `Alchemist Savant Lv.${level}`,
    category: 'passive',
    typeLabel: 'Alchemical Crafting',
    summary: `Craft (alchemy) progress is accelerated (1 day = 1 week, 1 hour = 1 day). Brew up to ${potionsPerDay} potion(s)/spellvial(s) per day (≤ 1,000 gp total).`,
    rawRules: `You can manufacture alchemical items much more quickly than a typical alchemist.

• Craft (alchemy) Speed: You make as much progress in a day as a normal character would make in a week (check result × DC in sp), and as much progress in an hour as a normal character would make in a day (check result × DC in cp).
• Rapid Brewing (Lv. 3): Brew up to 2 potions (including spellvials) in a single day, provided their combined market price does not exceed 1,000 gp.
• Rapid Brewing (Lv. 5): Brew up to 3 potions (including spellvials) in a single day, with the same 1,000 gp total market price limitation.`,
    actionType: 'Passive',
  });

  // 2. Poison Use (Ex) - Level 1
  features.push({
    id: 'alchemist_savant_poison_use',
    name: 'Poison Use',
    source: `Alchemist Savant Lv.${level}`,
    category: 'passive',
    typeLabel: 'Extraordinary Ability',
    summary: 'You never risk accidentally poisoning yourself when using or applying poison.',
    rawRules: 'Your skill with brewing and handling dangerous substances means that you never risk accidentally poisoning yourself when using poison.',
    actionType: 'Passive',
  });

  // 3. Brew Spellvial (Ex) - Level 2
  if (level >= 2) {
    features.push({
      id: 'alchemist_savant_brew_spellvial',
      name: 'Brew Spellvial (150% Cost)',
      source: `Alchemist Savant Lv.${level}`,
      category: 'combat',
      typeLabel: 'Thrown Spell Potion',
      summary: 'Brew potion-like thrown weapons holding targeted spells (3rd level or lower) at 150% normal potion cost. Ranged touch attack, 10 ft. increment, no splash.',
      rawRules: `Beginning at 2nd level, you can brew spellvials—potionlike concoctions used as thrown weapons.

• Eligible Spells: The spell stored within must be 3rd level or lower and capable of targeting a creature other than the caster (e.g., hold person, slow, invisibility). Spells that target only the caster (false life), don't target a creature (fireball), or target an object (magic weapon) are not eligible. Spells with both targeted and nontargeted effects (such as dispel magic) may be used, though only the targeted effect functions.
• Cost: 150% of a normal potion (e.g., a spellvial of hold person costs 750 gp × 150% = 1,125 gp).
• Usage: Thrown as a ranged touch attack with a 10-foot range increment. A hit affects the target as if the spell had been cast on it (normal saves and spell resistance apply). Spellvials have no splash effect and have no effect if consumed.`,
      actionType: 'Standard Action',
      range: '10 ft. increment (ranged touch)',
    });
  }

  // 4. Create Alchemical Mixture (Su) - Level 4
  if (level >= 4) {
    features.push({
      id: 'alchemist_savant_create_alchemical_mixture',
      name: 'Create Alchemical Mixture',
      source: `Alchemist Savant Lv.${level}`,
      category: 'combat',
      typeLabel: 'Supernatural Alchemy',
      summary: 'Full-round action (provokes AoO): combine an alchemical splash weapon with a spellvial (or contact/injury poison w/ Craft [poisonmaking] 4 ranks) into one thrown weapon.',
      rawRules: `At 4th level, you learn to combine existing substances into a single alchemical mixture.

• Action: Full-round action that provokes attacks of opportunity.
• Combining: Pour an alchemical splash weapon (such as acid, alchemist's fire, alchemist's frost, or similar liquids) together with a spellvial (e.g., hold person) into one container. Once mixed, the substances remain combined until used and can never again be separated.
• Effect: Treated as a single thrown weapon. Any creature directly hit is exposed to the effects of both substances simultaneously.
• Poison Substitution: If you have at least 4 ranks in Craft (poisonmaking), you can substitute a contact or injury poison in place of the spellvial. A contact poison affects the target normally on a hit; an injury poison takes effect only if the alchemical splash weapon deals damage (e.g., an acid-immune creature ignores an injury poison mixed with acid).`,
      actionType: 'Full-Round Action',
      range: 'Thrown (splash weapon)',
    });
  }

  // 5. Brew Universal Potion (Su) - Level 5
  if (level >= 5) {
    features.push({
      id: 'alchemist_savant_brew_universal_potion',
      name: 'Brew Universal Potion (Lv. 1–3 Arcane)',
      source: `Alchemist Savant Lv.${level}`,
      category: 'passive',
      typeLabel: 'Supernatural Brewing',
      summary: 'Brew uncharged flasks (1st: 100 gp/8 XP, 2nd: 600 gp/48 XP, 3rd: 1,500 gp/120 XP). Shake as a move action to imbue a known arcane spell without spending a spell slot.',
      rawRules: `At 5th level, you can brew a universal potion—a flask you can fill with an arcane spell at a later time.

• Creation Cost (no market price, creator only):
  – 1st-level max spell: 100 gp, 8 XP
  – 2nd-level max spell: 600 gp, 48 XP
  – 3rd-level max spell: 1,500 gp, 120 XP
• Imbuing: Shake the flask as a move action to place any arcane spell you know (including spells in your spellbook) of the flask's maximum level or lower into it. The spell must have a casting time of 1 minute or less and follow normal potion/oil eligibility rules.
• Slot & Components: Does not expend a spell slot, though costly material components, foci, or XP costs must still be supplied. The finished item acts as a standard potion or oil at minimum caster level and can be used normally by any creature. An uncharged universal potion radiates faint magic of no school.`,
      actionType: 'Move Action',
    });
  }

  return features;
}
