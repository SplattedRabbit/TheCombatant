/**
 * @module    combat
 * @summary   TypeScript Domain-Interfaces für die D&D 3.5e CombatApp.
 *            Beschreibt die Datenformen der bestehenden Vanilla-Engine (js/models/, js/state/)
 *            ohne den Original-Code zu verändern.
 * @notHere   Berechnungslogik → js/rules/ | Mutationen → js/state/ | UI → src/components/
 */

// ---------------------------------------------------------------------------
// Grundlegende Attribut- und Stat-Datenstrukturen
// ---------------------------------------------------------------------------

export interface StatModifier {
  source: string;
  value: number;
  type: string;
  isRace?: boolean;
}

export interface StatBlock {
  base: number;
  bonus?: number;
  total?: number;
  mod?: number;
  value?: number;
  modifiers?: StatModifier[];
  getValue?: () => number;
}

export type StatValue = number | StatBlock;

export interface SavingThrow {
  base: number;
  misc: number;
  total: number;
}

export interface SavingThrows {
  fortitude: SavingThrow;
  reflex: SavingThrow;
  will: SavingThrow;
}

// ---------------------------------------------------------------------------
// Fertigkeiten (Skills & Tricks)
// ---------------------------------------------------------------------------

export interface SkillEntry {
  ranks: number;
  misc: number;
  spent?: number;
  specialty?: string;
}

export interface SkillDefinition {
  name: string;
  abl: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
  trainedOnly?: boolean;
  hasACP?: boolean;
}

export interface SkillTrickDefinition {
  id: string;
  key?: string;
  name: string;
  category: string;
  type?: string;
  prerequisites?: Record<string, unknown>;
  benefit: string;
  description?: string;
  source?: string;
}

export interface LearnedSkillTrick {
  id: string;
  isBonus?: boolean;
}

// ---------------------------------------------------------------------------
// Waffen & Ausrüstung
// ---------------------------------------------------------------------------

export interface Weapon {
  id?: string;
  name: string;
  damage?: string;
  damageDice?: string;
  crit?: string;
  critRange?: number;
  critMult?: number;
  type?: string;
  grip?: string;
  enhancement?: number;
  attackBonus?: number | string;
  strengthRating?: number | string;
  equipped?: boolean;
  isEquipped?: boolean;
  isNatural?: boolean;
  isSecondary?: boolean;
  isKeen?: boolean;
  isDoubleWielded?: boolean;
  isBow?: boolean;
  isComposite?: boolean;
  extraDamage?: string;
  extraDamageDice?: string | number;
  extraDamageType?: string;
  [key: string]: unknown;
}

export interface Armor {
  id?: string;
  name: string;
  armorBonus: number;
  enhancement?: number;
  checkPenalty?: number | string;
  checkPenaltyOverride?: number | string;
  equipped?: boolean;
  isEquipped?: boolean;
  typeKey?: string;
  isShield?: boolean;
  maxDex?: number | string;
  spellFailure?: number | string;
  armorBonusOverride?: number | string;
  maxDexOverride?: number | string;
  spellFailureOverride?: number | string;
  [key: string]: unknown;
}

export interface ItemEffect {
  stat?: string;
  target?: string;
  value: number | string;
  type?: string;
  bonusType?: string;
  source?: string;
  condition?: string;
}

export interface ItemSetBonus {
  requiredCount: number;
  name?: string;
  description: string;
  effects?: ItemEffect[];
}

export interface Item {
  id?: string;
  name: string;
  slot?: string;
  type?: string;
  equipped?: boolean;
  isEquipped?: boolean;
  description?: string;
  aura?: string;
  quantity?: number;
  healingFormula?: string;
  damageFormula?: string;
  charges?: { current: number; max: number };
  dailyUses?: { current: number; max: number };
  setId?: string;
  setName?: string;
  setBonuses?: ItemSetBonus[];
  activation?: {
    isUsable?: boolean;
    action?: string;
    actionType?: string;
    costType?: string;
    cost?: number;
    effectDescription?: string;
    appliedBuffKey?: string;
  };
  effects?: ItemEffect[];
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Talente, Klassen & Tägliche Fähigkeiten
// ---------------------------------------------------------------------------

export interface FeatDefinition {
  id: string;
  name: string;
  category: string;
  source: string;
  prereqs?: Array<Record<string, unknown> | string>;
  benefit: string;
  special?: string;
  specialRaw?: string;
  normal?: string;
  normalRaw?: string;
  hasOption?: boolean;
  optionType?: string;
  parent?: string;
  description?: string;
  appEffect?: string;
  effects?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export interface Feat {
  id: string;
  name?: string;
  option?: string;
  source?: string;
}

export interface SpellDefinition {
  key?: string;
  id?: string;
  name: string;
  school: string;
  level: number;
  classLevels?: Array<{ class: string; level: number }>;
  components?: string;
  castingTime?: string;
  range?: string;
  duration?: string;
  savingThrow?: string;
  save?: string;
  spellResistance?: string;
  sr?: string;
  description?: string;
  desc?: string;
  shortDesc?: string;
  source?: string;
  buff?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface CharClass {
  classType: string;
  level: number;
}

export interface DailyAbility {
  name: string;
  max: number;
  used: number;
}

// ---------------------------------------------------------------------------
// Zaubersystem
// ---------------------------------------------------------------------------

export interface SpellSlotLevel {
  max: number;
  used: number;
}

export interface SpellSlots {
  [level: number]: SpellSlotLevel;
  max?: number[];
  used?: number[];
}

export interface PreparedSpell {
  id: string;
  level?: number;
  preparedLevel?: number;
  prepared?: number;
  used?: number;
  spellKey?: string;
  casterClass?: string;
  isUsed?: boolean;
  isSpecialist?: boolean;
  isSpecialistSlot?: boolean;
  isDomain?: boolean;
  metamagic?: string[];
  consumedReagentIds?: string[];
}

// ---------------------------------------------------------------------------
// Zustände & Buffs
// ---------------------------------------------------------------------------

export interface Concentration {
  id: string;
  who: string;
  spell: string;
  dur: number;
  spellId?: string;
  spellName?: string;
  duration?: number;
  roundsLeft?: number;
}

export interface ActiveBuff {
  id: string;
  name: string;
  spellKey?: string;
  durationFormula?: string;
  casterLevel?: number;
  durationMaxRounds?: number | null;
  effects: Array<{ target: string; value: number; type: string; source?: string }>;
  durationRemainingRounds?: number | null;
  isSuppressed?: boolean;
  sharedWith?: string[];
  sharedWithAllies?: boolean;
}

// ---------------------------------------------------------------------------
// Combatant (Kern-Datenstruktur)
// ---------------------------------------------------------------------------

export type CombatantType = 'p' | 'e' | 'a'; // player / enemy / ally

export interface CombatantCondition {
  n: string;
  dur?: number;
  tmpVal?: number | string;
  [key: string]: unknown;
}

export interface AlchemistComponentEntry {
  id: string;
  name: string;
  spellKey?: string;
  kind: 'reagent' | 'expensive' | 'focus';
  qty: number;
  unitCostGp?: number;
  notes?: string;
}

export interface AlchemistComponentsState {
  reagentStock?: Record<string, number>;
  entries: AlchemistComponentEntry[];
}

export interface Combatant {
  id: string;
  characterId?: string;
  name: string;
  playerName?: string;
  type: CombatantType;
  hp: number;
  maxHp: number;
  maxHP: number;
  tempHP?: number;
  ac: number;
  initiative: number;
  initiativeRoll?: number;
  conditions: Array<string | CombatantCondition>;

  // Attribute
  str: StatValue;
  dex: StatValue;
  con: StatValue;
  int: StatValue;
  wis: StatValue;
  cha: StatValue;

  // Kampf-Werte
  bab: StatValue;
  saves?: SavingThrows;

  // Klasse & Stufe
  classes: CharClass[];
  classSummary?: string;
  class_summary?: string;
  level?: number;
  totalLevel: number;
  race: string;
  isHuman?: boolean;
  dragonTotem?: string;
  activeShape: string;
  alignment?: string;
  favoredEnemy?: string;
  favoredEnemies?: Array<{ type: string; bonus: number }>;
  rangerCombatStyle?: string;

  // Ausrüstung
  weapons: Weapon[];
  armor?: Armor[];
  armors?: Armor[];
  items: Item[];
  customItemSets?: Array<{
    id: string;
    name: string;
    totalPieces?: number;
    description?: string;
    bonuses: ItemSetBonus[];
  }>;

  // Talente & ACFs
  feats: Feat[];
  acfs?: string[];
  skills?: Record<string, SkillEntry>;
  skillTricks?: Array<string | LearnedSkillTrick>;

  // Zauber & Glaube
  spellSlots?: SpellSlots;
  preparedSpells?: PreparedSpell[];
  spellTemplates?: Record<string, PreparedSpell[]>;
  knownSpells?: Array<string | SpellDefinition>;
  learnedSpells?: string[];
  customSpells?: SpellDefinition[];
  dailyAbilities?: DailyAbility[];
  deity?: string;
  clericDomains?: string[];

  // Prestige & ACFs State Flags
  selectedClassStrike?: string;
  wizardSpecialization?: string;
  wizardProhibited1?: string;
  wizardProhibited2?: string;
  prohibitedSchools?: string[];
  prestigeSpellLinks?: Record<string, unknown>;
  prestigeSpecialTextConfirmed?: Record<string, boolean>;

  // Combat Toggles
  isTotalDefense?: boolean;
  isSmiteActive?: boolean;
  _smiteChargedForDamage?: boolean;
  isFavoredEnemyActive?: boolean;
  isSneakAttacking?: boolean;
  isTrickyFightingActive?: boolean;
  deathScreenShown?: boolean;
  companionType?: string;
  companionName?: string;
  companionHP?: number;
  companionMaxHP?: number;
  familiarType?: string;
  familiarName?: string;
  familiarHP?: number;

  // Verteidigung, Rettungswürfe & Boni
  activeBuffs?: ActiveBuff[];
  autoAC?: boolean;
  acTouch?: StatValue;
  acFlat?: StatValue;
  acNatural?: StatValue;
  acDeflection?: StatValue;
  acMisc?: number;
  sr?: StatValue;
  dr?: string;
  reach?: string;
  immunities?: string;
  resistances?: string;
  bw?: number;
  iniMisc?: number;
  rawInit?: string | number | null;
  init: number;
  za?: StatValue;
  ref?: StatValue;
  wil?: StatValue;
  baseZa?: StatValue;
  baseRef?: StatValue;
  baseWil?: StatValue;
  zaMisc?: number;
  refMisc?: number;
  wilMisc?: number;
  levelAdjustment?: number;

  // Methoden & zusätzliche Flags
  getAttributeMod?: (attrName: string) => number;
  getSkillRanks?: (skillKey: string) => number;
  getSkillMisc?: (skillKey: string) => number;
  getSkillModifier?: (skillKey: string) => number;
  getSkillModifierBreakdown?: (skillKey: string) => Array<{ label: string; value: number }>;
  hasFeat?: (featId: string) => boolean;
  getArmorCheckPenalty?: () => number;
  levelIncreases?: Record<string, number>;
  settings?: {
    allowedSources?: Array<'phb' | 'dmg' | 'phb2' | 'ca' | 'cs' | 'moe'>;
  };
  alchemistComponents?: AlchemistComponentsState | null;
  isRaging?: boolean;
  enterRage?: () => void;
  exitRage?: () => void;
  enterShape?: (shape: string) => void;
  exitShape?: () => void;
  divineGraceActive?: boolean;
  rebuildStatModifiers?: () => void;
  activeFavoredEnemyTarget?: string;
  quickBuffs?: Array<{ key: string; name: string; isClass?: boolean }>;
  castSpontaneousSpell?: (spellKey: string, level: number) => void;
  powerAttackPenalty?: number;
  combatExpertisePenalty?: number;
  isDefensiveFighting?: boolean;
  size?: string;
  getWeaponDamageDice?: (w: Weapon) => string;
  getFavoredEnemyBonus?: (target?: string) => number;
  isBardInspireActive?: boolean;
  bardicMusicExtra?: number;
  isFlurrying?: boolean;
  speed?: number | string | { base?: number; total?: number };
}

// ---------------------------------------------------------------------------
// Encounter-Meta & Session
// ---------------------------------------------------------------------------

export interface EncounterMeta {
  round?: number;
  currentTurn?: number;
  begegnung: string;
  ort: string;
  xpBudget: string;
  xpVerteilt: string;
  sitzung: string;
  dmStash?: {
    weapons: Weapon[];
    armors: Armor[];
    items: Item[];
  customItemSets?: Array<{
    id: string;
    name: string;
    totalPieces?: number;
    description?: string;
    bonuses: ItemSetBonus[];
  }>;
  };
}

export interface SessionInfo {
  active?: boolean;
  role: 'host' | 'dm' | 'player' | 'client' | 'choice' | 'wizard';
  roomCode?: string;
}

// ---------------------------------------------------------------------------
// Globaler State-Snapshot (was der useCombatState Hook bereitstellt)
// ---------------------------------------------------------------------------

export interface CombatLogEntry {
  id: string;
  round: number;
  text: string;
  category?: string;
  ts?: number;
}

export interface CombatStateSnapshot {
  combatants: Combatant[];
  meta: EncounterMeta;
  session: SessionInfo;
  concentrations?: Concentration[];
  combatLog?: CombatLogEntry[];
  mode?: string;
  round?: number;
  turn?: number;
  activeIdx?: number;
}

// ---------------------------------------------------------------------------
// Hook Return Type
// ---------------------------------------------------------------------------

export interface UseCombatStateReturn {
  /** Aktueller, unveränderlicher State-Snapshot */
  state: CombatStateSnapshot;
  /** Gibt den aktiven Spieler-Combatant zurück (null wenn Rolle = host) */
  activePC: Combatant | null;
  /** Gibt an, ob die Combat-Engine geladen und bereit ist */
  isReady: boolean;
}
