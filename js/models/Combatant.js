/**
 * @module    Combatant
 * @summary   Charaktermodell für Spieler (type:'p'), Gegner (type:'e') und Begleiter. Kapselt D&D-Attribute, Saves, Waffen, Rüstungen und delegiert komplexe Klassentalente, Fertigkeiten, Zauber und Modifikatoren-Neuberechnung an Helper-Module.
 * @exports   Combatant (class)
 * @reads     Alle pc.*-Felder — ist das zentrale Datenobjekt
 * @stateOps  Keine — wird von PCManager mutiert, mutiert sich nicht selbst
 * @depends   Stat, Weapon, Armor, Item, CombatantSkills, CombatantSpells, CombatantClassFeatures, CombatantModifiers
 * @notHere   UI/DOM → js/ui/ | D&D-Würfelmechanik → AttackEngine.js | State-Mutations → PCManager.js | Komplexe Berechnungen & Modifikatoren-Updates → js/models/helpers/
 */
import { Stat } from './Stat.js';
import { Weapon } from './Weapon.js';
import { Armor, isShieldItem } from './Armor.js';
import { Item } from './Item.js';
import { calculateSkillModifier, getSkillModifierBreakdown } from './helpers/skills/CombatantSkills.js';
import {
  findSpell,
  prepareSpell,
  unprepareSpell,
  applySpellTemplate,
  castPreparedSpell,
  castSpontaneousSpell
} from './helpers/spells/CombatantSpells.js';
import {
  enterShape,
  exitShape,
  enterRage,
  exitRage,
  getWeaponDamageDice,
  getFavoredEnemyBonus,
  getSneakAttackDiceCount
} from './helpers/classes/CombatantClassFeatures.js';
import { rebuildCombatantModifiers } from './helpers/modifiers/CombatantModifiers.js';
import { getPCDomains } from '../data/domains-data.js';
import { generateEntityId } from './idUtils.js';

/**
 * Encapsulates any participant creature (Player, Enemy, or NPC) in the encounter.
 */
export class Combatant {
  constructor(p = {}) {
    this.id = p.id || generateEntityId();
    if (p.characterId) {
      this.characterId = p.characterId;
    }
    if (p.settings && typeof p.settings === 'object') {
      this.settings = { ...p.settings };
      if (Array.isArray(p.settings.allowedSources)) {
        this.settings.allowedSources = [...p.settings.allowedSources];
      }
    }
    this.name = p.name || 'Adventurer';
    this.playerName = p.playerName || '';
    this.type = p.type || 'p'; // 'p' (Player), 'e' (Enemy), 'n' (NPC)
    this.init = parseInt(p.init) || 0;

    // HP encapsulation
    const maxHP = parseInt(p.maxHP) || parseInt(p.maxHp) || parseInt(p.hp) || 10;
    this.maxHP = maxHP;
    this.hp = p.hp !== undefined ? parseInt(p.hp) : maxHP;

    // Elevate AC to Stat objects
    this.ac = new Stat(p.ac !== undefined ? p.ac : 10);
    this.acTouch = new Stat(p.acTouch !== undefined ? p.acTouch : 10);
    this.acFlat = new Stat(p.acFlat !== undefined ? p.acFlat : 10);

    const initialBaseSpeed = p.baseSpeed !== undefined ? p.baseSpeed : (p.baseBw !== undefined ? p.baseBw : (p.speed !== undefined ? p.speed : (p.bw !== undefined ? p.bw : 30)));
    this.baseSpeed = parseInt(initialBaseSpeed) || 30;
    this.baseBw = this.baseSpeed;

    const initialSpeed = p.speed !== undefined ? p.speed : (p.bw !== undefined ? p.bw : this.baseSpeed);
    this.speed = parseInt(initialSpeed) || 30;
    this.bw = this.speed;
    this.conditions = Array.isArray(p.conditions) ? [...p.conditions] : [];

    // -- ABILITY SCORES (D&D 3.5e) --
    this.str = new Stat(p.str !== undefined ? p.str : 10);
    this.dex = new Stat(p.dex !== undefined ? p.dex : 10);
    this.con = new Stat(p.con !== undefined ? p.con : 10);
    this.int = new Stat(p.int !== undefined ? p.int : 10);
    this.wis = new Stat(p.wis !== undefined ? p.wis : 10);
    this.cha = new Stat(p.cha !== undefined ? p.cha : 10);

    this.initMisc = parseInt((p.initMisc !== undefined && p.initMisc !== 0) ? p.initMisc : (p.iniMisc !== undefined ? p.iniMisc : (p.initMisc || 0))) || 0;
    this.iniMisc = this.initMisc;
    this.rawInit = parseInt(p.rawInit) || 0;

    // -- CLASSES & LEVEL --
    this.classType = p.classType || 'custom';
    this.level = p.level !== undefined ? parseInt(p.level) : 1;
    this.classes = Array.isArray(p.classes)
      ? p.classes.map(c => ({ classType: c.classType ? c.classType.toLowerCase() : 'custom', level: parseInt(c.level) || 1 }))
      : (p.classType && p.classType.toLowerCase() !== 'custom' ? [{ classType: p.classType.toLowerCase(), level: parseInt(p.level) || 1 }] : []);
    this.prestigeSpellLinks = p.prestigeSpellLinks || {};
    this.prestigeSpecialTextConfirmed = p.prestigeSpecialTextConfirmed || {};
    this.alchemistComponents = p.alchemistComponents || null;
    this.alignment = p.alignment || '';

    // -- PHYSICAL & LORE (RAW D&D 3.5e) --
    this.gender = p.gender || p.geschlecht || '';
    this.age = p.age || p.alter || '';
    this.height = p.height || p.groesse || '';
    this.weight = p.weight || p.gewicht || '';
    this.eyes = p.eyes || p.augen || '';
    this.hair = p.hair || p.haare || '';
    this.deity = p.deity || p.gottheit || '';

    // -- BASE SAVES & ATTACK (D&D 3.5e RAW) --
    const initialBaseFort = p.baseFort !== undefined ? p.baseFort : (p.baseZa !== undefined ? p.baseZa : (p.fort !== undefined ? p.fort : (p.za !== undefined ? p.za : 0)));
    this.baseFort = new Stat(initialBaseFort);
    this.baseZa = this.baseFort;

    this.baseRef = new Stat(p.baseRef !== undefined ? p.baseRef : (p.ref !== undefined ? p.ref : 0));

    const initialBaseWill = p.baseWill !== undefined ? p.baseWill : (p.baseWil !== undefined ? p.baseWil : (p.will !== undefined ? p.will : (p.wil !== undefined ? p.wil : 0)));
    this.baseWill = new Stat(initialBaseWill);
    this.baseWil = this.baseWill;

    this.bab = new Stat(p.bab !== undefined ? p.bab : 0);

    this.fortMisc = parseInt(p.fortMisc !== undefined ? p.fortMisc : p.zaMisc) || 0;
    this.zaMisc = this.fortMisc;

    this.refMisc = parseInt(p.refMisc) || 0;

    this.willMisc = parseInt(p.willMisc !== undefined ? p.willMisc : p.wilMisc) || 0;
    this.wilMisc = this.willMisc;

    const initialFort = p.fort !== undefined ? p.fort : (p.za !== undefined ? p.za : this.baseFort);
    this.fort = new Stat(initialFort);
    this.za = this.fort;

    this.ref = new Stat(p.ref !== undefined ? p.ref : this.baseRef);

    const initialWill = p.will !== undefined ? p.will : (p.wil !== undefined ? p.wil : this.baseWill);
    this.will = new Stat(initialWill);
    this.wil = this.will;

    this.sr = p.sr !== undefined ? parseInt(p.sr) : 0;

    // -- OFFENSE (D&D 3.5e RAW) --
    this.weapons = Array.isArray(p.weapons)
      ? p.weapons.map(w => new Weapon(w))
      : [
        new Weapon({ name: 'Longsword', type: 'longsword', grip: '1h', damageDice: '1d8', crit: '19-20 / x2', enhancement: 0 }),
        new Weapon({ name: 'Shortbow', type: 'comp_shortbow', grip: 'rng', damageDice: '1d6', crit: 'x3', enhancement: 0 })
      ];

    // -- ARMORY (D&D 3.5e) --
    this.armors = Array.isArray(p.armors) ? p.armors.map(a => new Armor(a)) : [];
    this.items = Array.isArray(p.items) ? p.items.map(i => new Item(i)) : [];
    this.autoAC = p.autoAC !== undefined ? !!p.autoAC : false;
    this.acNatural = p.acNatural !== undefined ? parseInt(p.acNatural) : 0;
    this.acDeflection = p.acDeflection !== undefined ? parseInt(p.acDeflection) : 0;
    this.acMisc = p.acMisc !== undefined ? parseInt(p.acMisc) : 0;

    // -- SPECIAL (D&D 3.5e) --
    this.dr = p.dr || '';
    this.immunities = p.immunities || '';
    this.resistances = p.resistances || '';
    this.reach = p.reach || '5 ft';

    // -- RESOURCES (D&D 3.5e) --
    const defaultSpellSlots = {};
    for (let lvl = 0; lvl <= 9; lvl++) {
      defaultSpellSlots[lvl] = {
        max: p.spellSlots?.[lvl]?.max !== undefined ? parseInt(p.spellSlots[lvl].max) : 0,
        used: p.spellSlots?.[lvl]?.used !== undefined ? parseInt(p.spellSlots[lvl].used) : 0
      };
    }
    this.spellSlots = defaultSpellSlots;

    this.dailyAbilities = Array.isArray(p.dailyAbilities) ? p.dailyAbilities.map(a => ({
      name: a.name || '',
      max: parseInt(a.max) || 0,
      used: parseInt(a.used) || 0
    })) : [];

    // -- SPELLS / ACTIVE BUFFS registry --
    this.activeBuffs = Array.isArray(p.activeBuffs) ? [...p.activeBuffs] : [];
    this.quickBuffs = Array.isArray(p.quickBuffs) ? [...p.quickBuffs] : [];
    this.learnedSpells = Array.isArray(p.learnedSpells) ? [...p.learnedSpells] : [];
    this.preparedSpells = Array.isArray(p.preparedSpells) ? p.preparedSpells.map(s => ({ ...s })) : [];
    this.customSpells = Array.isArray(p.customSpells) ? [...p.customSpells] : [];
    this.customItemSets = Array.isArray(p.customItemSets)
      ? p.customItemSets.map(s => ({
          ...s,
          bonuses: Array.isArray(s.bonuses)
            ? s.bonuses.map(b => ({
                ...b,
                effects: Array.isArray(b.effects) ? b.effects.map(e => ({ ...e })) : []
              }))
            : []
        }))
      : [];
    this.spellTemplates = p.spellTemplates || {};
    this.feats = Array.isArray(p.feats) ? [...p.feats] : [];
    this.skillTricks = Array.isArray(p.skillTricks) ? [...p.skillTricks] : [];
    this.acfs = Array.isArray(p.acfs) ? [...p.acfs] : [];
    this.skills = p.skills || {};
    this.race = p.race || 'human';
    this.isHuman = p.isHuman !== undefined ? !!p.isHuman : (this.race === 'human');
    this.levelAdjustment = parseInt(p.levelAdjustment) || 0;

    this.isRaging = !!p.isRaging;
    this.isSneakAttacking = !!p.isSneakAttacking;
    this.isSmiteActive = !!p.isSmiteActive;
    this.isFavoredEnemyActive = !!p.isFavoredEnemyActive;
    this.isDefensiveFighting = !!p.isDefensiveFighting;
    this.isTotalDefense = !!p.isTotalDefense;
    this.isFlurrying = !!p.isFlurrying;
    this.isTrickyFightingActive = !!p.isTrickyFightingActive;
    this.powerAttackPenalty = p.powerAttackPenalty !== undefined ? parseInt(p.powerAttackPenalty) : 0;
    this.combatExpertisePenalty = p.combatExpertisePenalty !== undefined ? parseInt(p.combatExpertisePenalty) : 0;
    this.divineGraceActive = p.divineGraceActive !== undefined ? !!p.divineGraceActive : true;

    this.favoredEnemy = p.favoredEnemy || '';
    this.favoredEnemies = Array.isArray(p.favoredEnemies) ? p.favoredEnemies : (p.favoredEnemy ? [{ type: p.favoredEnemy, bonus: 2 }] : []);
    this.rangerCombatStyle = p.rangerCombatStyle || 'none';
    this.wizardSpecialization = p.wizardSpecialization || 'none';
    this.wizardProhibited1 = p.wizardProhibited1 || '';
    this.wizardProhibited2 = p.wizardProhibited2 || '';
    this.dragonTotem = p.dragonTotem || 'red';
    this.clericDomains = Array.isArray(p.clericDomains) && p.clericDomains.length > 0
      ? [...p.clericDomains]
      : (this.classes.some(c => c.classType === 'cleric') ? getPCDomains(this) : []);
    this.deathScreenShown = !!p.deathScreenShown;
    this.bardicMusicExtra = p.bardicMusicExtra !== undefined ? parseInt(p.bardicMusicExtra) : 0;
    this.companionName = p.companionName || '';
    this.companionType = p.companionType || 'none';
    this.companionHP = p.companionHP !== undefined ? parseInt(p.companionHP) : 0;
    this.companionMaxHP = p.companionMaxHP !== undefined ? parseInt(p.companionMaxHP) : 0;
    this.familiarName = p.familiarName || '';
    this.familiarType = p.familiarType || 'none';
    this.familiarHP = p.familiarHP !== undefined ? parseInt(p.familiarHP) : 0;

    this.activeShape = p.activeShape || "none";
    this.originalStats = p.originalStats || null;
    this.levelIncreases = (p.levelIncreases && typeof p.levelIncreases === 'object')
      ? { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...p.levelIncreases }
      : { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };

    // Rebuild modifier list reactively on initialization
    this.rebuildStatModifiers();
  }

  // -- DYNAMIC GETTERS & SETTERS FOR D&D 3.5e SAVES --
  // (Removed. za, ref, wil are now proper Stat instances)

  /**
   * Scans active buffs and dynamically injects modifiers into the target Stat objects.
   */
  rebuildStatModifiers(allCombatants = []) {
    rebuildCombatantModifiers(this, allCombatants);
  }

  getAutomaticFeats() {
    const list = [];
    const disabled = Array.isArray(this.disabledAutomaticFeats) ? this.disabledAutomaticFeats : [];
    const activeClasses = Array.isArray(this.classes) ? this.classes : [];

    // Ranger automatic feats
    const ranger = activeClasses.find(c => c.classType === 'ranger');
    if (ranger) {
      const featIds = (Array.isArray(this.feats) ? this.feats : []).map(f => typeof f === 'object' ? f?.id : f);
      const effectiveStyle = this.rangerCombatStyle && this.rangerCombatStyle !== 'none'
        ? this.rangerCombatStyle
        : (featIds.includes('two_weapon_fighting') || featIds.includes('improved_two_weapon_fighting')
            ? 'twoweapon'
            : (featIds.includes('rapid_shot') || featIds.includes('manyshot') ? 'archery' : 'none'));

      if (ranger.level >= 1) {
        list.push({ id: 'track', source: 'Ranger (Class)' });
      }
      if (ranger.level >= 2) {
        if (effectiveStyle === 'twoweapon') {
          list.push({ id: 'two_weapon_fighting', source: 'Ranger (Combat Style)' });
        } else if (effectiveStyle === 'archery') {
          list.push({ id: 'rapid_shot', source: 'Ranger (Combat Style)' });
        }
      }
      if (ranger.level >= 3) {
        list.push({ id: 'endurance', source: 'Ranger (Class)' });
      }
      if (ranger.level >= 6) {
        if (effectiveStyle === 'twoweapon') {
          list.push({ id: 'improved_two_weapon_fighting', source: 'Ranger (Combat Style)' });
        } else if (effectiveStyle === 'archery') {
          list.push({ id: 'manyshot', source: 'Ranger (Combat Style)' });
        }
      }
      if (ranger.level >= 11) {
        if (effectiveStyle === 'twoweapon') {
          list.push({ id: 'greater_two_weapon_fighting', source: 'Ranger (Combat Style)' });
        } else if (effectiveStyle === 'archery') {
          list.push({ id: 'improved_precise_shot', source: 'Ranger (Combat Style)' });
        }
      }
    }

    // Wizard automatic feats
    const wizard = activeClasses.find(c => c.classType === 'wizard');
    if (wizard) {
      if (wizard.level >= 1) {
        list.push({ id: 'scribe_scroll', source: 'Wizard (Class)' });
      }
    }

    // Monk automatic feats
    const monk = activeClasses.find(c => c.classType === 'monk');
    if (monk) {
      if (monk.level >= 1) {
        list.push({ id: 'improved_unarmed_strike', source: 'Monk (Class)' });
      }
    }

    // Shadowbane Inquisitor automatic feats
    const sbi = activeClasses.find(c => c.classType === 'shadowbane_inquisitor');
    if (sbi && sbi.level >= 3) {
      list.push({ id: 'improved_sunder', source: 'Shadowbane Inquisitor (Class)' });
    }

    // Spellwarp Sniper automatic feats
    const sws = activeClasses.find(c => c.classType === 'spellwarp_sniper');
    if (sws && sws.level >= 3) {
      list.push({ id: 'precise_shot', source: 'Spellwarp Sniper (Class)' });
    }

    return list.filter(item => !disabled.includes(item.id));
  }

  hasFeat(featId) {
    const hasSelected = Array.isArray(this.feats) && this.feats.some(f => (typeof f === 'string' ? f === featId : f?.id === featId));
    if (hasSelected) return true;

    const autoFeats = this.getAutomaticFeats();
    return autoFeats.some(f => (typeof f === 'string' ? f === featId : f?.id === featId));
  }

  enterRage() {
    enterRage(this);
  }

  exitRage() {
    exitRage(this);
  }

  // @feature:wildshape — Druiden-Tiergestalt-Verwandlung
  enterShape(shapeName) {
    enterShape(this, shapeName);
  }

  exitShape() {
    exitShape(this);
  }

  prepareSpell(spellKey, metamagicList = [], isSpecialist = false, isDomain = false) {
    return prepareSpell(this, spellKey, metamagicList, isSpecialist, isDomain);
  }

  unprepareSpell(id) {
    unprepareSpell(this, id);
  }

  findSpell(key) {
    return findSpell(this, key);
  }

  applySpellTemplate(name) {
    return applySpellTemplate(this, name);
  }

  castPreparedSpell(id) {
    return castPreparedSpell(this, id);
  }

  castSpontaneousSpell(spellKey, slotLevel) {
    castSpontaneousSpell(this, spellKey, slotLevel);
  }

  // --- Transactions / Encapsulated modifications ---
  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - (parseInt(amount) || 0));
    if (this.hp === 0 && !this.conditions.includes('Bewusstlos')) {
      this.applyCondition('Bewusstlos');
    }
  }

  heal(amount) {
    this.hp = Math.min(this.maxHP, this.hp + (parseInt(amount) || 0));
    if (this.hp > 0) {
      this.removeCondition('Bewusstlos');
    }
  }

  applyCondition(cond) {
    if (!this.conditions.includes(cond)) {
      this.conditions.push(cond);
    }
  }

  removeCondition(cond) {
    this.conditions = this.conditions.filter(c => c !== cond);
  }

  getAttributeMod(attrName) {
    const attr = this[attrName];
    const score = attr ? (typeof attr.getValue === 'function' ? attr.getValue() : parseInt(attr) || 10) : 10;
    // RAW D&D 3.5e PHB p.8: floor((score - 10) / 2) — applies universally to all scores
    return Math.floor((score - 10) / 2);
  }

  getSkillRanks(skillKey) {
    return (this.skills && this.skills[skillKey]) ? parseFloat(this.skills[skillKey].ranks) || 0 : 0;
  }

  getSkillMisc(skillKey) {
    return (this.skills && this.skills[skillKey]) ? parseInt(this.skills[skillKey].misc) || 0 : 0;
  }

  getSkillModifier(skillKey) {
    return calculateSkillModifier(this, skillKey);
  }

  getSkillModifierBreakdown(skillKey) {
    return getSkillModifierBreakdown(this, skillKey);
  }

  toJSON() {
    return {
      id: this.id,
      ...(this.characterId ? { characterId: this.characterId } : {}),
      ...(this.settings ? { settings: this.settings } : {}),
      name: this.name,
      type: this.type,
      init: this.init,
      hp: this.hp,
      maxHP: this.maxHP,
      ac: this.ac,
      bw: this.bw,
      baseBw: this.baseBw,
      speed: this.speed,
      baseSpeed: this.baseSpeed,
      conditions: this.conditions,
      str: this.str,
      dex: this.dex,
      con: this.con,
      int: this.int,
      wis: this.wis,
      cha: this.cha,
      iniMisc: this.iniMisc,
      initMisc: this.initMisc,
      rawInit: this.rawInit,
      classType: this.classType,
      level: this.level,
      classes: this.classes,
      baseZa: this.baseZa,
      baseFort: this.baseFort,
      baseRef: this.baseRef,
      baseWil: this.baseWil,
      baseWill: this.baseWill,
      za: this.za,
      fort: this.fort,
      ref: this.ref,
      wil: this.wil,
      will: this.will,
      bab: this.bab,
      zaMisc: this.zaMisc,
      fortMisc: this.fortMisc,
      refMisc: this.refMisc,
      wilMisc: this.wilMisc,
      willMisc: this.willMisc,
      acTouch: this.acTouch,
      acFlat: this.acFlat,
      sr: this.sr,
      weapons: this.weapons,
      armors: this.armors,
      items: this.items,
      autoAC: this.autoAC,
      acNatural: this.acNatural,
      acDeflection: this.acDeflection,
      acMisc: this.acMisc,
      dr: this.dr,
      immunities: this.immunities,
      resistances: this.resistances,
      reach: this.reach,
      spellSlots: this.spellSlots,
      dailyAbilities: this.dailyAbilities,
      learnedSpells: this.learnedSpells,
      preparedSpells: this.preparedSpells,
      customSpells: this.customSpells,
      customItemSets: this.customItemSets,
      spellTemplates: this.spellTemplates,
      activeBuffs: this.activeBuffs,
      quickBuffs: this.quickBuffs,
      isRaging: this.isRaging,
      isSneakAttacking: this.isSneakAttacking,
      isSmiteActive: this.isSmiteActive,
      isFavoredEnemyActive: this.isFavoredEnemyActive,
      isDefensiveFighting: this.isDefensiveFighting,
      isTotalDefense: this.isTotalDefense,
      isFlurrying: this.isFlurrying,
      powerAttackPenalty: this.powerAttackPenalty,
      combatExpertisePenalty: this.combatExpertisePenalty,
      divineGraceActive: this.divineGraceActive,
      isTrickyFightingActive: this.isTrickyFightingActive,
      favoredEnemy: this.favoredEnemy,
      favoredEnemies: this.favoredEnemies,
      rangerCombatStyle: this.rangerCombatStyle,
      wizardSpecialization: this.wizardSpecialization,
      wizardProhibited1: this.wizardProhibited1,
      wizardProhibited2: this.wizardProhibited2,
      dragonTotem: this.dragonTotem,
      clericDomains: this.clericDomains,
      deathScreenShown: this.deathScreenShown,
      bardicMusicExtra: this.bardicMusicExtra,
      companionName: this.companionName,
      companionType: this.companionType,
      companionHP: this.companionHP,
      companionMaxHP: this.companionMaxHP,
      familiarName: this.familiarName,
      familiarType: this.familiarType,
      familiarHP: this.familiarHP,
      activeShape: this.activeShape,
      originalStats: this.originalStats,
      feats: this.feats,
      skillTricks: this.skillTricks,
      acfs: this.acfs,
      skills: this.skills,
      race: this.race,
      alignment: this.alignment,
      isHuman: this.isHuman,
      levelIncreases: this.levelIncreases,
      prestigeSpellLinks: this.prestigeSpellLinks,
      prestigeSpecialTextConfirmed: this.prestigeSpecialTextConfirmed,
      ...(this.alchemistComponents ? { alchemistComponents: this.alchemistComponents } : {})
    };

  }

  getSizeModifier() {
    // @feature:wildshape — Large Brown Bear has size modifier -1
    if (this.activeShape === 'bear') {
      return -1;
    }
    const race = (this.race || 'human').toLowerCase();
    if (race === 'gnome' || race === 'halfling' || race === 'deep_halfling') {
      return 1;
    }
    return 0;
  }

  getFavoredEnemyBonus(creatureType) {
    return getFavoredEnemyBonus(this, creatureType);
  }

  getSneakAttackDiceCount() {
    return getSneakAttackDiceCount(this);
  }

  getWeaponDamageDice(w) {
    return getWeaponDamageDice(this, w);
  }

  getEquippedArmor() {
    // @feature:wildshape — Armor is suppressed in wild shape
    if (this.activeShape !== 'none') return null;
    if (!Array.isArray(this.armors)) return null;
    return this.armors.find(a => a.isEquipped && !isShieldItem(a)) || null;
  }

  getEquippedShield() {
    // @feature:wildshape — Shield is suppressed in wild shape
    if (this.activeShape !== 'none') return null;
    if (!Array.isArray(this.armors)) return null;
    return this.armors.find(a => a.isEquipped && isShieldItem(a)) || null;
  }

  getArmorCheckPenalty() {
    let total = 0;
    const armor = this.getEquippedArmor();
    if (armor) total += armor.checkPenalty;
    const shield = this.getEquippedShield();
    if (shield) total += shield.checkPenalty;
    return total;
  }
}
