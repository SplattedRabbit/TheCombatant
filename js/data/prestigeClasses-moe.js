/**
 * @module    prestigeClasses-moe
 * @summary   Feature and level-table registry for Magic of Eberron (MoE) prestige classes (Alchemist Savant only).
 * @exports   MOE_PRESTIGE_CLASSES_REGISTRY
 * @reads     none
 * @stateOps  none
 * @depends   none
 * @notHere   Prerequisite checks -> classValidation.js | Spell-slot math -> RulesSpells.js |
 *            Generic feature interpreter -> prestigeClassEngine.js
 */

export const MOE_PRESTIGE_CLASSES_REGISTRY = {
  alchemist_savant: {
    key: 'alchemist_savant',
    name: 'Alchemist Savant',
    source: 'moe',
    spellcasting: { pattern: 'linkedProgression', shape: 'single' },
    features: {
      // Efficient Alchemy (Ex): Craft (alchemy) speedup at lv1; 2 potions/day at lv3; 3 potions/day at lv5 (max 1,000 gp combined market price)
      efficientAlchemyPotionsPerDay: {
        type: 'steppedBonus',
        base: 1,
        steps: [[3, 2], [5, 3]]
      },

      // Poison Use (Ex): lv1 — never risk accidentally poisoning yourself when applying poison
      poisonUse: { type: 'flag' },

      // Brew Spellvial (Ex): lv2 — create potion-like thrown ranged touch weapons (150% normal potion cost)
      brewSpellvial: {
        type: 'formula',
        compute: ({ level }) => level >= 2
      },

      // Create Alchemical Mixture (Su): lv4 — combine alchemical splash weapon + spellvial (or contact/injury poison w/ Craft [poisonmaking] 4)
      createAlchemicalMixture: {
        type: 'formula',
        compute: ({ level }) => level >= 4
      },

      // Brew Universal Potion (Su): lv5 — brew uncharged universal potion for arcane spells (1st: 100gp/8XP, 2nd: 600gp/48XP, 3rd: 1,500gp/120XP)
      brewUniversalPotion: {
        type: 'formula',
        compute: ({ level }) => level >= 5
      },

      // Linked arcane spellcasting progression (+1 level of existing spellcasting class on every level)
      spellLink: { type: 'spellSlotLink', shape: 'single' }
    },
    ui: {
      headline: { featureKey: 'spellLink', format: 'classLink' },
      headlineLabel: 'Spell Link',
      rows: [
        { featureKey: 'efficientAlchemyPotionsPerDay', label: 'Efficient Alchemy (Potions/Day, max 1,000 gp)', format: 'perDay', highlight: true },
        { featureKey: 'poisonUse', label: 'Poison Use', format: 'activeFlag', activeText: 'No self-poison risk' },
        { featureKey: 'brewSpellvial', label: 'Brew Spellvial (150% cost, 10 ft touch)', format: 'boolText', trueText: 'Unlocked', falseText: 'Lv. 2' },
        { featureKey: 'createAlchemicalMixture', label: 'Create Alchemical Mixture', format: 'boolText', trueText: 'Unlocked (Full-Round, AoO)', falseText: 'Lv. 4' },
        { featureKey: 'brewUniversalPotion', label: 'Brew Universal Potion', format: 'boolText', trueText: 'Unlocked (Lv.1–3 Arcane)', falseText: 'Lv. 5' }
      ],
      rawText: '<strong>Alchemist Savant (Magic of Eberron, pp. 53–57):</strong><br />' +
        '• <strong>Efficient Alchemy (Ex):</strong> Craft (alchemy) progress in 1 day equals 1 week (check × DC in sp), and 1 hour equals 1 day (check × DC in cp). At 3rd level, brew up to 2 potions/spellvials per day (combined market price ≤ 1,000 gp); at 5th level, up to 3 per day (≤ 1,000 gp).<br />' +
        '• <strong>Poison Use (Ex):</strong> You never risk accidentally poisoning yourself when applying poison.<br />' +
        '• <strong>Brew Spellvial (Ex, Lv. 2):</strong> Create potion-like thrown weapons holding an eligible spell (3rd level or lower) that targets a creature other than the caster (150% normal potion cost). Thrown as a ranged touch attack (10 ft. range increment, no splash). Consuming a spellvial has no effect.<br />' +
        '• <strong>Create Alchemical Mixture (Su, Lv. 4):</strong> Full-round action (provokes AoO). Combine an alchemical splash weapon (acid, alchemist\'s fire, etc.) with a spellvial into one inseparable thrown weapon; a direct hit exposes the target to both effects simultaneously. With at least 4 ranks in Craft (poisonmaking), you may substitute a contact or injury poison for the spellvial (injury poison triggers only if the splash weapon deals damage).<br />' +
        '• <strong>Brew Universal Potion (Su, Lv. 5):</strong> Create an uncharged flask for arcane spells (1st: 100 gp, 8 XP; 2nd: 600 gp, 48 XP; 3rd: 1,500 gp, 120 XP). Shake as a move action to imbue any known arcane spell (1 min casting time or less, eligible potion/oil target) without spending a spell slot. Standard costly material components, focus, and XP costs still apply.<br />' +
        '• <em>Entry Adaptation (MoE p. 57):</em> Skill Focus (Craft [alchemy]) replaces Eberron-specific house/dragonmark requirements.'
    }
  }
};
