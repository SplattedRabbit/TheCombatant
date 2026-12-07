/**
 * @module    core-models.d.ts
 * @summary   Ambient TypeScript module declarations for Models & Helpers (@core/models/*, *js/models/*).
 * @exports   Ambient module declarations for model-core, Armor, Weapon, CombatantSkills, SkillFeatApplier, DruidHelper
 * @notHere   State/Network, Rules, Data registries, or UI dialog declarations (see core-state.d.ts, core-rules.d.ts, core-data.d.ts, core-ui.d.ts)
 */

declare module '@core/models/model-core.js' {
  export const Combatant: any;
  export const PlayerCharacter: any;
  export const Monster: any;
  export const Stat: any;
  export const Weapon: any;
  export const Armor: any;
  export const isShieldItem: (item: any) => boolean;
  export const isAnimatedShield: (item: any) => boolean;
  export const Item: any;
  export const createInitialState: (...args: any[]) => any;
  export const createCombatant: (...args: any[]) => any;
}

declare module '*js/models/model-core.js' {
  export const Combatant: any;
  export const PlayerCharacter: any;
  export const Monster: any;
  export const isShieldItem: (item: any) => boolean;
  export const isAnimatedShield: (item: any) => boolean;
  export const createInitialState: (...args: any[]) => any;
  export const createCombatant: (...args: any[]) => any;
}

declare module '@core/models/Armor.js' {
  export class Armor {
    [key: string]: any;
  }
  export const isShieldItem: (item: any) => boolean;
  export const isAnimatedShield: (item: any) => boolean;
  export const matchesShieldFeatOption: (shield: any, option?: string) => boolean;
}

declare module '@core/models/Weapon.js' {
  export const WeaponRegistry: Record<string, any>;
  export const matchesFeatOption: (weapon: any, option?: string) => boolean;
  export const getCritThreatDisplay: (crit?: string, isDoubleThreat?: boolean) => string;
}

declare module '@core/models/helpers/skills/CombatantSkills.js' {
  export const calculateSkillModifier: (pc: any, skillKey: string) => number;
  export const getSkillModifierBreakdown: (pc: any, skillKey: string) => Array<{ label: string; value: number }>;
}

declare module '@core/models/helpers/skills/SkillFeatApplier.js' {
  export const applyFeatSkillBonuses: (pc: any, skillKey: string, skillDef?: any) => number;
}

declare module '@core/models/helpers/classes/DruidHelper.js' {
  export const SHAPE_ATTACKS: Record<string, any[]>;
}
