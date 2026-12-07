/**
 * @module    core-data.d.ts
 * @summary   Ambient TypeScript module declarations for static Data Registries (@core/data/*, *js/data/*).
 * @exports   Ambient module declarations for skills, skillTricks, domains, feats, magicItems, prestigeClasses, acfs, class-buffs, monsters
 * @notHere   State/Network, Rules, Models, or UI dialog declarations (see core-state.d.ts, core-rules.d.ts, core-models.d.ts, core-ui.d.ts)
 */

declare module '@core/data/skills-data.js' {
  export const SKILLS_REGISTRY: Record<string, any>;
}

declare module '*js/data/skills-data.js' {
  export const SKILLS_REGISTRY: Record<string, any>;
}

declare module '@core/data/skillTricks-data.js' {
  export const SKILL_TRICKS_REGISTRY: Record<string, any>;
}

declare module '@core/data/domains-data.js' {
  export const DOMAINS_REGISTRY: Record<string, any>;
}

declare module '*js/data/domains-data.js' {
  export const DOMAINS_REGISTRY: Record<string, any>;
}

declare module '@core/data/feats-data.js' {
  export const CombatFeats: {
    REGISTRY: Record<string, any>;
    [key: string]: any;
  };
  export const checkFeatPrerequisites: (...args: any[]) => any;
}

declare module '@core/data/magicItems-data.js' {
  export const MAGIC_ITEMS_REGISTRY: Record<string, any>;
  export const ITEM_SLOTS: Record<string, any>;
  export const CONSOLIDATED_COMPENDIUM: any[];
}

declare module '@core/data/prestigeClasses-data.js' {
  export const PRESTIGE_CLASSES: any;
  export const PRESTIGE_CLASSES_REGISTRY: Record<string, any>;
}

declare module '*js/data/prestigeClasses-data.js' {
  export const PRESTIGE_CLASSES: any;
  export const PRESTIGE_CLASSES_REGISTRY: Record<string, any>;
}

declare module '@core/data/acfs-data.js' {
  export const ACFS_REGISTRY: Record<string, any>;
}

declare module '@core/data/acf-data.js' {
  export const ACF_REGISTRY: Record<string, any>;
  export function getACFsByClass(classKey: string, level?: number): any[];
  export function getACF(acfId: string): any;
  export function getConflictingACFs(targetAcfId: string, activeAcfIds?: string[]): string[];
}

declare module '*acf-data.js' {
  export const ACF_REGISTRY: Record<string, any>;
  export function getACFsByClass(classKey: string, level?: number): any[];
  export function getACF(acfId: string): any;
  export function getConflictingACFs(targetAcfId: string, activeAcfIds?: string[]): string[];
}

declare module '@core/data/class-buffs-data.js' {
  export interface ClassBuffDef {
    key: string;
    name: string;
    school: string;
    duration: string;
    description: string;
    classRequirements?: Array<{ classType: string; level: number }>;
    isAura?: boolean;
    isAllyBuff?: boolean;
    isDraconicAura?: boolean;
    effects?: Array<{ target: string; value: number; valueFormula?: string; type: string; source: string }>;
  }
  export const CLASS_BUFFS: ClassBuffDef[];
}

declare module '*class-buffs-data.js' {
  export interface ClassBuffDef {
    key: string;
    name: string;
    school: string;
    duration: string;
    description: string;
    classRequirements?: Array<{ classType: string; level: number }>;
    isAura?: boolean;
    isAllyBuff?: boolean;
    isDraconicAura?: boolean;
    effects?: Array<{ target: string; value: number; valueFormula?: string; type: string; source: string }>;
  }
  export const CLASS_BUFFS: ClassBuffDef[];
}

declare module '@core/data/monsters-data.js' {
  export interface MonsterPreset {
    id: string;
    name: string;
    cr: string;
    size: string;
    creatureType: string;
    hp: number;
    ac: number;
    acTouch: number;
    acFlat: number;
    fort: number;
    ref: number;
    wil: number;
    init: number;
    speed: number;
    notes?: string;
  }
  export const MONSTER_PRESETS: MonsterPreset[];
}
