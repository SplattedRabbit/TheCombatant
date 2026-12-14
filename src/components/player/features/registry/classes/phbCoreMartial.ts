/**
 * @module    phbCoreMartial
 * @summary   Unified feature definitions for Player's Handbook (PHB) Core Martial Classes:
 *            Barbarian, Fighter, Monk, Paladin, Ranger, Rogue.
 */

import type { UnifiedFeature } from '../types.ts';
import type { Combatant } from '../../../../../types/combat.ts';
import { getBarbarianFeatures } from './phbCoreMartial.barbarian.ts';
import { getRogueFeatures } from './phbCoreMartial.rogue.ts';
import { getAblMod, extractStatValue } from '../../../attributeHelper.ts';

export function getPHBCoreMartialFeatures(pc: Combatant, classMap: Map<string, number>): UnifiedFeature[] {
  const features: UnifiedFeature[] = [];

  // ==========================================
  // BARBARIAN
  // ==========================================
  if (classMap.has('barbarian')) {
    features.push(...getBarbarianFeatures(pc, classMap.get('barbarian')!));
  }

  // ==========================================
  // FIGHTER
  // ==========================================
  if (classMap.has('fighter')) {
    const fLvl = classMap.get('fighter')!;
    const bonusFeatCount = 1 + Math.floor(fLvl / 2);

    features.push({
      id: 'fighter_bonus_feats',
      name: `Fighter Bonus Feats (${bonusFeatCount} Feats)`,
      source: `Fighter Lv.${fLvl}`,
      category: 'passive',
      typeLabel: 'Martial Mastery',
      summary: `You gain ${bonusFeatCount} bonus combat feats selected from the Fighter bonus feat list.`,
      rawRules: `At 1st level, a fighter gets a bonus combat-oriented feat in addition to the feat that any 1st-level character gets and the bonus feat granted to a human character. The fighter gains an additional bonus feat at 2nd level and every two fighter levels thereafter (4th, 6th, 8th, 10th, 12th, 14th, 16th, 18th, and 20th).

These feats must be drawn from the feats noted as fighter bonus feats. A fighter must still meet all prerequisites for a bonus feat.`,
      actionType: 'Passive',
    });
  }

  // ==========================================
  // MONK
  // ==========================================
  if (classMap.has('monk')) {
    const mLvl = classMap.get('monk')!;

    // 1. Unarmed Strike & Flurry of Blows
    features.push({
      id: 'monk_unarmed_flurry',
      name: 'Unarmed Strike & Flurry of Blows',
      source: `Monk Lv.${mLvl}`,
      category: 'combat',
      typeLabel: 'Martial Arts',
      summary: 'Improved Unarmed Strike dealing lethal or nonlethal damage. Make extra attacks per round when making a full attack.',
      rawRules: `At 1st level, a monk gains Improved Unarmed Strike as a bonus feat. A monk's attacks may be with either fist interchangeably or with elbows, knees, and feet. A monk's unarmed strike is treated both as a manufactured weapon and a natural weapon for the purpose of spells and effects.

• Flurry of Blows: When making a full attack action, a monk may make one extra attack in a round at her highest base attack bonus, but this attack takes a -2 penalty, as do each other attacks made that round (penalties reduce and extra attacks increase at higher monk levels).`,
      actionType: 'Full-Round Action',
    });

    // 2. Monk AC Bonus & Fast Movement
    const wisScore = extractStatValue(pc.wis, 10);
    const wisMod = Math.max(0, getAblMod(wisScore));
    const acBonus = Math.floor(mLvl / 5);
    const speedBonus = mLvl >= 18 ? 60 : (mLvl >= 15 ? 50 : (mLvl >= 12 ? 40 : (mLvl >= 9 ? 30 : (mLvl >= 6 ? 20 : (mLvl >= 3 ? 10 : 0)))));

    features.push({
      id: 'monk_ac_bonus',
      name: `Monk AC Bonus (+${wisMod + acBonus}) & Speed (+${speedBonus} ft)`,
      source: `Monk Lv.${mLvl}`,
      category: 'passive',
      typeLabel: 'Unarmored Defense & Agility',
      summary: `Adds Wisdom modifier (+${wisMod}) and +${acBonus} class bonus to AC when unarmored/unencumbered. Fast movement +${speedBonus} ft.`,
      rawRules: `When unarmored and unencumbered, the monk adds her Wisdom bonus (if any) to her AC. In addition, a monk gains a +1 bonus to AC at 5th level and every 5 monk levels thereafter (+2 at 10th, +3 at 15th, and +4 at 20th level). These bonuses apply even against touch attacks or when flat-footed.

At 3rd level, a monk gains an enhancement bonus to her land speed (+10 ft every 3 levels up to +60 ft at 18th level) when unarmored and not carrying a heavy load.`,
      actionType: 'Passive',
    });

    // 3. Evasion (2nd) & Still Mind (3rd)
    if (mLvl >= 2) {
      features.push({
        id: 'monk_evasion',
        name: mLvl >= 9 ? 'Improved Evasion' : 'Evasion',
        source: `Monk Lv.${mLvl}`,
        category: 'passive',
        typeLabel: 'Reflex Defense',
        summary: mLvl >= 9
          ? 'Take no damage on successful Reflex save, and only half damage on failed Reflex save.'
          : 'Take no damage on successful Reflex save against half-damage effects.',
        rawRules: `At 2nd level and higher, a monk takes no damage on a successful Reflex saving throw against an attack that normally deals half damage on a successful save. At 9th level, she gains Improved Evasion, taking only half damage on a failed save.`,
        actionType: 'Passive',
      });
    }

    // 4. Ki Strike (4th)
    if (mLvl >= 4) {
      const kiType = mLvl >= 16 ? 'Magic, Lawful & Adamantine' : (mLvl >= 10 ? 'Magic & Lawful' : 'Magic');
      features.push({
        id: 'monk_ki_strike',
        name: `Ki Strike (${kiType})`,
        source: `Monk Lv.${mLvl}`,
        category: 'passive',
        typeLabel: 'Supernatural Strike',
        summary: `Unarmed strikes bypass damage reduction as ${kiType} weapons.`,
        rawRules: `At 4th level, a monk's unarmed strikes are empowered with ki. Her unarmed strikes are treated as magic weapons for the purpose of overcoming damage reduction. Ki strike improves at 10th level to Lawful weapons, and at 16th level to Adamantine weapons.`,
        actionType: 'Passive',
      });
    }

    // 5. Purity of Body (5th) & Wholeness of Body (7th)
    if (mLvl >= 5) {
      features.push({
        id: 'monk_purity_body',
        name: 'Purity of Body',
        source: `Monk Lv.${mLvl}`,
        category: 'passive',
        typeLabel: 'Immunity',
        summary: 'Immunity to all diseases except for supernatural and magical diseases.',
        rawRules: `At 5th level, a monk gains immunity to all diseases except for supernatural and magical diseases (such as mummy rot and lycanthropy).`,
        actionType: 'Passive',
      });
    }

    if (mLvl >= 7) {
      const healPool = 2 * mLvl;
      features.push({
        id: 'monk_wholeness_body',
        name: `Wholeness of Body (${healPool} HP Pool)`,
        source: `Monk Lv.${mLvl}`,
        category: 'daily',
        typeLabel: 'Self-Healing',
        summary: `Heal your own wounds up to ${healPool} hit points per day.`,
        rawRules: `At 7th level or higher, a monk can heal her own wounds. She can heal a number of hit points of damage equal to twice her current monk level each day, and she can spread this healing out among several uses.`,
        actionType: 'Standard Action',
        interactive: 'counter',
        dailyAbilityKey: 'Wholeness of Body',
      });
    }

    // 6. Diamond Body (11th), Abundant Step (12th), Diamond Soul (13th)
    if (mLvl >= 11) {
      features.push({
        id: 'monk_diamond_body',
        name: 'Diamond Body',
        source: `Monk Lv.${mLvl}`,
        category: 'passive',
        typeLabel: 'Immunity',
        summary: 'Immunity to all poisons of any type.',
        rawRules: `At 11th level, a monk gains immunity to poisons of all kinds.`,
        actionType: 'Passive',
      });
    }

    if (mLvl >= 12) {
      features.push({
        id: 'monk_abundant_step',
        name: 'Abundant Step (Dimension Door 1/day)',
        source: `Monk Lv.${mLvl}`,
        category: 'daily',
        typeLabel: 'Supernatural Teleportation',
        summary: 'Magically slip between spaces as if using the dimension door spell once per day.',
        rawRules: `At 12th level or higher, a monk can magically slip between spaces as if using the spell dimension door once per day. Her caster level for this effect is one-half her monk level.`,
        actionType: 'Move Action',
        interactive: 'counter',
        dailyAbilityKey: 'Abundant Step',
      });
    }

    if (mLvl >= 13) {
      features.push({
        id: 'monk_diamond_soul',
        name: `Diamond Soul (SR ${10 + mLvl})`,
        source: `Monk Lv.${mLvl}`,
        category: 'passive',
        typeLabel: 'Spell Resistance',
        summary: `Gain Spell Resistance equal to 10 + your Monk level (${10 + mLvl}).`,
        rawRules: `At 13th level, a monk gains spell resistance equal to her current monk level + 10. In order to affect the monk with a spell, a spellcaster must get a result on a caster level check that equals or exceeds the monk's spell resistance.`,
        actionType: 'Passive',
      });
    }
  }

  // ==========================================
  // PALADIN (Passives & Auras)
  // ==========================================
  if (classMap.has('paladin')) {
    const pLvl = classMap.get('paladin')!;

    // Aura of Good
    features.push({
      id: 'paladin_aura_of_good',
      name: 'Aura of Good',
      source: `Paladin Lv.${pLvl}`,
      category: 'aura',
      typeLabel: 'Aura',
      summary: `Emits an aura of good equal to your paladin level for Detect Good spells.`,
      rawRules: `The power of a paladin's aura of good (see the detect good spell) is equal to her paladin level, just like the aura of a cleric of a good deity.`,
      actionType: 'Passive',
    });

    // Detect Evil
    features.push({
      id: 'paladin_detect_evil',
      name: 'Detect Evil',
      source: `Paladin Lv.${pLvl}`,
      category: 'spell-like',
      typeLabel: 'At Will',
      summary: 'Concentrate to sense the presence and strength of evil auras in a 60 ft cone.',
      rawRules: `At will, a paladin can use detect evil, as the spell. A paladin can concentrate on a single item or individual within 60 feet and determine if it is evil, learning the strength of its aura as if having studied it for 3 rounds. While focusing on one individual or object, the paladin does not detect evil in any other object or individual within range.`,
      actionType: 'Standard Action',
      range: '60 ft cone',
      duration: 'Concentration (up to 10 min/lvl)',
    });

    // Divine Grace (Lvl 2+)
    if (pLvl >= 2) {
      const chaScore = extractStatValue(pc.cha, 10);
      const chaMod = Math.max(0, getAblMod(chaScore));
      features.push({
        id: 'paladin_divine_grace',
        name: `Divine Grace (+${chaMod} to Saves)`,
        source: `Paladin Lv.${pLvl}`,
        category: 'passive',
        typeLabel: 'Passive Bonus',
        summary: `Adds your Charisma bonus (+${chaMod}) as a bonus on all saving throws (Fortitude, Reflex, Will).`,
        rawRules: `At 2nd level, a paladin gains a bonus equal to her Charisma bonus (if any) on all saving throws. This bonus applies to Fortitude, Reflex, and Will saves against all hazards, spells, and special abilities.`,
        actionType: 'Passive',
      });
    }

    // Aura of Courage (Lvl 3+)
    if (pLvl >= 3) {
      features.push({
        id: 'paladin_aura_of_courage',
        name: 'Aura of Courage',
        source: `Paladin Lv.${pLvl}`,
        category: 'aura',
        typeLabel: 'Aura (10 ft)',
        summary: 'Immune to fear. Each ally within 10 ft gains a +4 morale bonus on saving throws vs. fear.',
        rawRules: `Beginning at 3rd level, a paladin is immune to fear (magical or otherwise). Each ally within 10 feet of her gains a +4 morale bonus on saving throws against fear effects. This ability functions while the paladin is conscious, but not if she is unconscious or dead.`,
        actionType: 'Passive',
        range: '10 ft emanation',
      });
    }

    // Divine Health (Lvl 3+)
    if (pLvl >= 3) {
      features.push({
        id: 'paladin_divine_health',
        name: 'Divine Health',
        source: `Paladin Lv.${pLvl}`,
        category: 'passive',
        typeLabel: 'Immunity',
        summary: 'Immunity to all diseases, including supernatural and magical diseases such as mummy rot.',
        rawRules: `At 3rd level, a paladin gains immunity to all diseases, including supernatural and magical diseases (such as mummy rot and lycanthropy).`,
        actionType: 'Passive',
      });
    }

    // Special Mount (Lvl 5+)
    if (pLvl >= 5) {
      features.push({
        id: 'paladin_special_mount',
        name: 'Special Mount',
        source: `Paladin Lv.${pLvl}`,
        category: 'daily',
        typeLabel: 'Companion / Mount',
        summary: `Summon a loyal, intelligent Heavy Warhorse companion once per day for ${2 * pLvl} hours.`,
        rawRules: `Upon or after reaching 5th level, a paladin gains the service of an unusually intelligent, strong, and loyal steed to serve her in her crusade against evil (typically a heavy warhorse for a Medium paladin).

Once per day, as a full-round action, a paladin may magically call her mount from the celestial realms. This mount remains with the paladin for 2 hours per paladin level. The mount shares saving throws, gains empathic link, improved evasion, share spells, and spell resistance.`,
        actionType: 'Full-Round Action',
      });
    }
  }

  // ==========================================
  // RANGER
  // ==========================================
  if (classMap.has('ranger')) {
    const rLvl = classMap.get('ranger')!;
    const activeACFs: string[] = Array.isArray(pc?.acfs) ? pc.acfs : [];

    // 1. Favored Enemy
    const maxEnemies = Math.max(1, 1 + Math.floor(rLvl / 5));
    const totalPoints = 2 + 4 * Math.floor(rLvl / 5);
    let enemiesText = 'Not configured';

    if (Array.isArray(pc?.favoredEnemies) && pc.favoredEnemies.length > 0) {
      enemiesText = pc.favoredEnemies.map((e) => `${e.type} (+${e.bonus})`).join(', ');
    } else if (pc?.favoredEnemy) {
      enemiesText = pc.favoredEnemy;
    }

    features.push({
      id: 'ranger_favored_enemy',
      name: `Favored Enemy (${Array.isArray(pc?.favoredEnemies) && pc.favoredEnemies.length > 0 ? `${pc.favoredEnemies.length}/${maxEnemies}` : `+${2 + Math.floor(rLvl / 5) * 2}`})`,
      source: `Ranger Lv.${rLvl}`,
      category: 'passive',
      typeLabel: 'Hunter Mastery',
      summary: `Bonuses against favored enemies: ${enemiesText}. +bonus to Bluff, Listen, Sense Motive, Spot, Survival and weapon damage.`,
      rawRules: `At 1st level, a ranger selects a creature type from the official favored enemy table. He gains a +2 bonus on Bluff, Listen, Sense Motive, Spot, and Survival checks against creatures of this type, and a +2 bonus on weapon damage rolls against them.

At 5th level and every 5 levels thereafter (10th, 15th, 20th), the ranger may select an additional favored enemy and the bonus against any one favored enemy increases by 2. (Total available bonus pool at Lv.${rLvl}: +${totalPoints} across up to ${maxEnemies} enemies).`,
      actionType: 'Passive',
      stackInfo: `Enemies: ${enemiesText}`,
    });

    // 2. Track & Wild Empathy
    const chaMod = getAblMod(extractStatValue(pc?.cha, 10));
    const empathyTotal = rLvl + chaMod;
    features.push({
      id: 'ranger_track_empathy',
      name: 'Track & Wild Empathy',
      source: `Ranger Lv.${rLvl}`,
      category: 'passive',
      typeLabel: 'Wilderness Expertise',
      summary: `Track bonus feat. Wild Empathy check: 1d20+${empathyTotal} (${rLvl >= 0 ? `+${rLvl}` : rLvl} Ranger, ${chaMod >= 0 ? `+${chaMod}` : chaMod} Cha) to influence wild animals.`,
      rawRules: `A ranger gains Track as a bonus feat at 1st level.

A ranger can improve the attitude of an animal. This ability functions just like a Diplomacy check made to improve the attitude of a person. The ranger rolls 1d20 + ranger level + Charisma modifier. Domestic animals start indifferent, wild animals start unfriendly.`,
      actionType: 'Passive',
    });

    // 3. Combat Style (2nd), Improved (6th), Mastery (11th)
    if (rLvl >= 2) {
      const style = pc?.rangerCombatStyle || 'none';
      let styleTitle = 'Combat Style';
      if (rLvl >= 11) styleTitle = 'Combat Style Mastery';
      else if (rLvl >= 6) styleTitle = 'Improved Combat Style';

      let styleSummary: string;
      if (style === 'archery') {
        const feats = ['Rapid Shot'];
        if (rLvl >= 6) feats.push('Manyshot');
        if (rLvl >= 11) feats.push('Improved Precise Shot');
        styleSummary = `Archery Style: Virtual feats granted in light/no armor: ${feats.join(', ')}.`;
      } else if (style === 'twoweapon') {
        const feats = ['Two-Weapon Fighting'];
        if (rLvl >= 6) feats.push('Improved Two-Weapon Fighting');
        if (rLvl >= 11) feats.push('Greater Two-Weapon Fighting');
        styleSummary = `Two-Weapon Style: Virtual feats granted in light/no armor: ${feats.join(', ')}.`;
      } else {
        styleSummary = `Unchosen Style: Select Archery (Rapid Shot${rLvl >= 6 ? ', Manyshot' : ''}) or Two-Weapon Fighting (TWF${rLvl >= 6 ? ', ITWF' : ''}).`;
      }

      features.push({
        id: 'ranger_combat_style',
        name: `${styleTitle} (${style === 'archery' ? 'Archery' : style === 'twoweapon' ? 'Two-Weapon' : 'Choose Style'})`,
        source: `Ranger Lv.${rLvl}`,
        category: 'passive',
        typeLabel: 'Virtual Combat Feat',
        summary: styleSummary,
        rawRules: `At 2nd level, a ranger selects a combat style (Archery or Two-Weapon Combat). He gains Rapid Shot or Two-Weapon Fighting even if he does not meet the prerequisites.

At 6th level, he gains Improved Combat Style (Manyshot or Improved Two-Weapon Fighting), and at 11th level, Combat Style Mastery (Improved Precise Shot or Greater Two-Weapon Fighting). These benefits apply only when wearing light armor or no armor.`,
        actionType: 'Passive',
      });
    }

    // 4. Endurance (3rd level)
    if (rLvl >= 3) {
      features.push({
        id: 'ranger_endurance',
        name: 'Endurance',
        source: `Ranger Lv.${rLvl}`,
        category: 'passive',
        typeLabel: 'Class Bonus Feat',
        summary: '+4 bonus on checks/saves vs nonlethal damage, forced march, starvation/thirst, and sleep in light/medium armor without fatigue.',
        rawRules: `A ranger gains Endurance as a bonus feat at 3rd level. He gains a +4 bonus on Constitution checks and Fortitude saves to resist nonlethal damage from environmental conditions, drowning, thirst, and exhaustion. He can sleep in light or medium armor without becoming fatigued.`,
        actionType: 'Passive',
      });
    }

    // 5. Animal Companion (4th level) or ACF (Distracting Attack / Spiritual Guide)
    if (rLvl >= 4) {
      if (activeACFs.includes('ranger_distracting_attack')) {
        features.push({
          id: 'ranger_distracting_attack',
          name: 'Distracting Attack (ACF)',
          source: `Ranger Lv.${rLvl} [PHB2 p.55]`,
          category: 'combat',
          typeLabel: 'Alternative Class Feature',
          summary: 'Weapon hits mark enemies as flanked for allies until your next turn or ally attack. (Replaces Animal Companion).',
          rawRules: `**Alternative Class Feature: Distracting Attack**\n**Source:** Player's Handbook II, p. 55\n**Replaces:** Animal Companion\n\nWhenever you hit an enemy with a weapon attack (whether melee or ranged), you can choose to make that enemy distracted until the beginning of your next turn or until it is attacked by an ally (whichever comes first). While the target is distracted, it is considered flanked by you for the purpose of any attacks made against it by your allies, even if you are not threatening the target.`,
          actionType: 'Free Action',
          duration: '1 round or until attacked',
          stackInfo: 'Replaces Animal Companion',
        });
      } else if (activeACFs.includes('ranger_spiritual_guide')) {
        const bonus = Math.max(1, Math.floor(rLvl / 4));
        features.push({
          id: 'ranger_spiritual_guide',
          name: 'Spiritual Guide (ACF)',
          source: `Ranger Lv.${rLvl} [CS p.35]`,
          category: 'passive',
          typeLabel: 'Alternative Class Feature',
          summary: `+${bonus} divine bonus on Handle Animal, Ride, and Survival. Commune with Nature 1/day. (Replaces Animal Companion).`,
          rawRules: `**Alternative Class Feature: Spiritual Guide**\n**Source:** Complete Scoundrel, p. 35\n**Replaces:** Animal Companion\n\nYou gain a spiritual guide entity that accompanies you silently. You gain a divine bonus equal to 1/4 your ranger level (minimum +1) on Handle Animal, Ride, and Survival checks (+${bonus}). Once per day, you can ask your spiritual guide to commune with nature, functioning as the spell Commune with Nature with a caster level equal to your ranger level.`,
          actionType: 'Passive',
          dailyAbilityKey: 'ranger_spiritual_guide',
          stackInfo: 'Replaces Animal Companion',
        });
      } else {
        const effDruidLvl = Math.floor(rLvl / 2);
        features.push({
          id: 'ranger_animal_companion',
          name: 'Animal Companion',
          source: `Ranger Lv.${rLvl}`,
          category: 'passive',
          typeLabel: 'Companion Beast',
          summary: `Loyal animal companion (effective Druid Level ${effDruidLvl}). Configure and inspect stats in the Companion tab.`,
          rawRules: `At 4th level, a ranger gains an animal companion selected from the animal companion list. A ranger's effective druid level for this ability is one-half his ranger level. A ranger may select from the alternative lists of animal companions just as a druid can.`,
          actionType: 'Passive',
        });
      }
    }

    // 6. Ranger Spells (4th level)
    if (rLvl >= 4) {
      const isSpellsReplaced = activeACFs.includes('ranger_champion_of_the_wild');
      if (!isSpellsReplaced) {
        const casterLvl = Math.floor(rLvl / 2);
        features.push({
          id: 'ranger_spells',
          name: 'Ranger Divine Spells',
          source: `Ranger Lv.${rLvl}`,
          category: 'spell-like',
          typeLabel: 'Divine Magic',
          summary: `Cast divine ranger spells prepared from the ranger list (Wisdom-based, Caster Level ${casterLvl}).`,
          rawRules: `Beginning at 4th level, a ranger gains the ability to cast divine spells drawn from the ranger spell list. A ranger must have a Wisdom score of at least 10 + spell level. His caster level is one-half his ranger level.`,
          actionType: 'Passive',
        });
      }
    }

    // 7. Woodland Stride (7th) & Swift Tracker (8th)
    if (rLvl >= 7) {
      features.push({
        id: 'ranger_woodland_stride',
        name: rLvl >= 8 ? 'Woodland Stride & Swift Tracker' : 'Woodland Stride',
        source: `Ranger Lv.${rLvl}`,
        category: 'passive',
        typeLabel: 'Wilderness Mobility',
        summary: rLvl >= 8
          ? 'Move through thorns/overgrowth at full speed. Track at full speed without -5 penalty.'
          : 'Move through natural thorns, briars, and overgrown terrain at normal speed without damage.',
        rawRules: `Starting at 7th level, a ranger may move through any sort of undergrowth (such as natural thorns, briars, overgrown areas, and similar terrain) at his normal speed and without taking damage or suffering any other impairment.

At 8th level, a ranger can move at his normal speed while following tracks without taking the normal -5 penalty.`,
        actionType: 'Passive',
      });
    }

    // 8. Evasion (9th level) or ACF (Spell Reflection)
    if (rLvl >= 9) {
      if (activeACFs.includes('ranger_spell_reflection')) {
        features.push({
          id: 'ranger_spell_reflection',
          name: 'Spell Reflection (ACF)',
          source: `Ranger Lv.${rLvl} [CS p.35]`,
          category: 'combat',
          typeLabel: 'Alternative Class Feature',
          summary: 'Redirect missed rays or ranged touch attacks back at the caster as an immediate action on a Reflex save (DC 10 + spell level). (Replaces Evasion).',
          rawRules: `**Alternative Class Feature: Spell Reflection**\n**Source:** Complete Scoundrel, p. 35\n**Replaces:** Evasion\n\nYou do not gain evasion. Instead, when an enemy misses you with a ray or ranged touch attack, you can redirect the spell or effect back at the caster as an immediate action. You must succeed on a Reflex saving throw (DC 10 + the spell level, or 10 + 1/2 creature's HD + Cha mod for non-spell attacks). On a success, the spell or effect is redirected to attack the original user.`,
          actionType: 'Immediate Action',
          saveThrow: 'Reflex DC 10 + spell level',
          stackInfo: 'Replaces Evasion',
        });
      } else {
        features.push({
          id: 'ranger_evasion',
          name: 'Evasion',
          source: `Ranger Lv.${rLvl}`,
          category: 'passive',
          typeLabel: 'Agility Defense',
          summary: 'Take no damage on a successful Reflex save against attacks that normally deal half damage (light or no armor).',
          rawRules: `At 9th level, a ranger gains evasion. If exposed to any effect that normally allows him to attempt a Reflex saving throw for half damage, he takes no damage with a successful saving throw. This ability can only be used if the ranger is wearing light armor or no armor.`,
          actionType: 'Passive',
        });
      }
    }

    // 9. Camouflage (13th) & Hide in Plain Sight (17th)
    if (rLvl >= 13) {
      features.push({
        id: 'ranger_camouflage',
        name: rLvl >= 17 ? 'Camouflage & Hide in Plain Sight' : 'Camouflage',
        source: `Ranger Lv.${rLvl}`,
        category: 'passive',
        typeLabel: 'Master Stealth',
        summary: rLvl >= 17
          ? 'Use Hide in natural terrain even while being observed, with no cover needed.'
          : 'Use the Hide skill in any natural terrain, even if the terrain doesn\'t grant cover or concealment.',
        rawRules: `A ranger of 13th level or higher can use the Hide skill in any sort of natural terrain, even if the terrain doesn't grant cover or concealment.

At 17th level, a ranger can use the Hide skill in natural terrain even while being observed.`,
        actionType: 'Passive',
      });
    }
  }

  // ==========================================
  // ROGUE (Passives & Utilities)
  // ==========================================
  if (classMap.has('rogue')) {
    features.push(...getRogueFeatures(classMap.get('rogue')!));
  }

  return features;
}
