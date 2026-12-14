/**
 * @module    core-models.d.ts
 * @summary   Ambient TypeScript module declarations for Models & Helpers (@core/models/*, *js/models/*).
 * @exports   Ambient module declarations for model-core, Armor, Weapon, CombatantSkills, SkillFeatApplier, DruidHelper
 * @notHere   State/Network, Rules, Data registries, or UI dialog declarations (see core-state.d.ts, core-rules.d.ts, core-data.d.ts, core-ui.d.ts)
 */

declare module '@core/models/model-core.js' {
  type CombatantType = import('./combat').Combatant;
  type CombatStateSnapshot = import('./combat').CombatStateSnapshot;
  type ItemType = import('./combat').Item;
  type ArmorType = import('./combat').Armor;
  type StatBlockType = import('./combat').StatBlock;

  export const Combatant: new (data?: Partial<CombatantType>) => CombatantType;
  export const PlayerCharacter: new (data?: Partial<CombatantType>) => CombatantType;
  export const Monster: new (data?: Partial<CombatantType>) => CombatantType;
  export const Stat: new (base?: number | Partial<StatBlockType>, modifiers?: import('./combat').StatModifier[]) => StatBlockType;
  export const Weapon: new (data?: Partial<import('./combat').Weapon>) => import('./combat').Weapon;
  export const Armor: new (data?: Partial<ArmorType>) => ArmorType;
  export const isShieldItem: (item: Partial<ArmorType> | null | undefined) => boolean;
  export const isAnimatedShield: (item: Partial<ArmorType> | null | undefined) => boolean;
  export const Item: new (data?: Partial<ItemType>) => ItemType;
  export const createInitialState: () => CombatStateSnapshot;
  export const createCombatant: (data?: Partial<CombatantType>) => CombatantType;
}

declare module '*js/models/model-core.js' {
  type CombatantType = import('./combat').Combatant;
  type CombatStateSnapshot = import('./combat').CombatStateSnapshot;
  type ArmorType = import('./combat').Armor;

  export const Combatant: new (data?: Partial<CombatantType>) => CombatantType;
  export const PlayerCharacter: new (data?: Partial<CombatantType>) => CombatantType;
  export const Monster: new (data?: Partial<CombatantType>) => CombatantType;
  export const isShieldItem: (item: Partial<ArmorType> | null | undefined) => boolean;
  export const isAnimatedShield: (item: Partial<ArmorType> | null | undefined) => boolean;
  export const createInitialState: () => CombatStateSnapshot;
  export const createCombatant: (data?: Partial<CombatantType>) => CombatantType;
}

declare module '@core/models/Armor.js' {
  type ArmorType = import('./combat').Armor;
  export class Armor {
    [key: string]: unknown;
  }
  export const isShieldItem: (item: Partial<ArmorType> | null | undefined) => boolean;
  export const isAnimatedShield: (item: Partial<ArmorType> | null | undefined) => boolean;
  export const matchesShieldFeatOption: (shield: Partial<ArmorType> | null | undefined, option?: string) => boolean;
}

declare module '@core/models/Weapon.js' {
  type WeaponType = import('./combat').Weapon;
  export const WeaponRegistry: Record<string, WeaponType>;
  export const matchesFeatOption: (weapon: Partial<WeaponType> | null | undefined, option?: string) => boolean;
  export const getCritThreatDisplay: (crit?: string, isDoubleThreat?: boolean) => string;
}

declare module '@core/models/helpers/skills/CombatantSkills.js' {
  type PC = Partial<import('./combat').Combatant>;
  export const calculateSkillModifier: (pc: PC, skillKey: string) => number;
  export const getSkillModifierBreakdown: (pc: PC, skillKey: string) => Array<{ label: string; value: number }>;
}

declare module '@core/models/helpers/skills/SkillFeatApplier.js' {
  type PC = Partial<import('./combat').Combatant>;
  type SkillDef = import('./combat').SkillDefinition;
  export const applyFeatSkillBonuses: (pc: PC, skillKey: string, skillDef?: SkillDef) => number;
}

declare module '@core/models/helpers/classes/DruidHelper.js' {
  export interface ShapeAttackDef {
    name: string;
    damageDice?: string;
    crit?: string;
    type?: string;
    isNatural?: boolean;
    isSecondary?: boolean;
    [key: string]: unknown;
  }
  export const SHAPE_ATTACKS: Record<string, ShapeAttackDef[]>;
}
