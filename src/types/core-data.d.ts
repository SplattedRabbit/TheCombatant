/**
 * @module    core-data.d.ts
 * @summary   Ambient TypeScript module declarations for static Data Registries (@core/data/*, *js/data/*).
 * @exports   Ambient module declarations for skills, skillTricks, domains, feats, magicItems, prestigeClasses, acfs, class-buffs, monsters
 * @notHere   State/Network, Rules, Models, or UI dialog declarations (see core-state.d.ts, core-rules.d.ts, core-models.d.ts, core-ui.d.ts)
 */

declare module '@core/data/skills-data.js' {
  export const SKILLS_REGISTRY: Record<string, import('./combat').SkillDefinition>;
}

declare module '*js/data/skills-data.js' {
  export const SKILLS_REGISTRY: Record<string, import('./combat').SkillDefinition>;
}

declare module '@core/data/skillTricks-data.js' {
  export const SKILL_TRICKS_REGISTRY: Record<string, import('./combat').SkillTrickDefinition>;
}

declare module '@core/data/domains-data.js' {
  export interface DomainDefinition {
    id: string;
    name: string;
    desc?: string;
    grantedPower?: {
      name?: string;
      desc?: string;
      type?: string;
      classSkills?: string[];
      [key: string]: unknown;
    };
    spells?: Record<number, string>;
    [key: string]: unknown;
  }
  export const DOMAINS_REGISTRY: Record<string, DomainDefinition>;
}

declare module '*js/data/domains-data.js' {
  export interface DomainDefinition {
    id: string;
    name: string;
    desc?: string;
    grantedPower?: {
      name?: string;
      desc?: string;
      type?: string;
      classSkills?: string[];
      [key: string]: unknown;
    };
    spells?: Record<number, string>;
    [key: string]: unknown;
  }
  export const DOMAINS_REGISTRY: Record<string, DomainDefinition>;
}

declare module '@core/data/feats-data.js' {
  type FeatDef = import('./combat').FeatDefinition;
  type PC = Partial<import('./combat').Combatant>;
  export const CombatFeats: {
    REGISTRY: Record<string, FeatDef>;
    [key: string]: unknown;
  };
  export const checkFeatPrerequisites: (feat: FeatDef | string, pc: PC) => { met: boolean; details: Array<{ desc: string; met: boolean }>; unmetDescs?: string[]; missing?: string[] };
}

declare module '@core/data/magicItems-data.js' {
  type ItemDef = import('./combat').Item;
  export interface ItemSlotMeta {
    id?: string;
    name?: string;
    label: string;
    icon?: string;
    [key: string]: unknown;
  }
  export interface CompendiumEntryDef extends ItemDef {
    id: string;
    baseName?: string;
    variants: Array<{ key: string; label?: string; [key: string]: unknown }>;
  }
  export const MAGIC_ITEMS_REGISTRY: Record<string, ItemDef>;
  export const ITEM_SLOTS: Record<string, ItemSlotMeta>;
  export const CONSOLIDATED_COMPENDIUM: CompendiumEntryDef[];
}

declare module '@core/data/prestigeClasses-data.js' {
  export interface PrestigeClassUiRow {
    label: string;
    value?: string;
    key?: string;
    featureKey?: string;
    showIf?: (features: Record<string, unknown>) => boolean;
    [key: string]: unknown;
  }
  export interface PrestigeClassUiDef {
    rows?: PrestigeClassUiRow[];
    headlineLabel?: string;
    headline?: { format: string; featureKey: string; [key: string]: unknown };
    rawText?: string;
    [key: string]: unknown;
  }
  export interface PrestigeClassFeatureLevel {
    type?: string;
    pool?: string;
    rows?: Array<{ label: string; value: string }>;
    headlineLabel?: string;
    headline?: string;
    rawText?: string;
    [key: string]: unknown;
  }
  export interface PrestigeClassDef {
    key?: string;
    name: string;
    hitDie?: number;
    bab?: string;
    skillBase?: number;
    ui?: PrestigeClassUiDef;
    features?: Record<string, PrestigeClassFeatureLevel>;
    [key: string]: unknown;
  }
  export const PRESTIGE_CLASSES: Record<string, PrestigeClassDef>;
  export const PRESTIGE_CLASSES_REGISTRY: Record<string, PrestigeClassDef>;
}

declare module '*js/data/prestigeClasses-data.js' {
  export interface PrestigeClassUiRow {
    label: string;
    value?: string;
    key?: string;
    featureKey?: string;
    showIf?: (features: Record<string, unknown>) => boolean;
    [key: string]: unknown;
  }
  export interface PrestigeClassUiDef {
    rows?: PrestigeClassUiRow[];
    headlineLabel?: string;
    headline?: { format: string; featureKey: string; [key: string]: unknown };
    rawText?: string;
    [key: string]: unknown;
  }
  export interface PrestigeClassFeatureLevel {
    type?: string;
    pool?: string;
    rows?: Array<{ label: string; value: string }>;
    headlineLabel?: string;
    headline?: string;
    rawText?: string;
    [key: string]: unknown;
  }
  export interface PrestigeClassDef {
    key?: string;
    name: string;
    hitDie?: number;
    bab?: string;
    skillBase?: number;
    ui?: PrestigeClassUiDef;
    features?: Record<string, PrestigeClassFeatureLevel>;
    [key: string]: unknown;
  }
  export const PRESTIGE_CLASSES: Record<string, PrestigeClassDef>;
  export const PRESTIGE_CLASSES_REGISTRY: Record<string, PrestigeClassDef>;
}

declare module '@core/data/acfs-data.js' {
  export interface AcfDef {
    id: string;
    name: string;
    classType?: string;
    level?: number;
    description?: string;
    [key: string]: unknown;
  }
  export const ACFS_REGISTRY: Record<string, AcfDef>;
}

declare module '@core/data/acf-data.js' {
  export interface AcfEntry {
    id: string;
    name: string;
    classKey: string;
    classType?: string;
    minLevel: number;
    level?: number;
    source: string;
    replaces: string;
    description: string;
    benefit?: string;
    [key: string]: unknown;
  }
  export const ACF_REGISTRY: Record<string, AcfEntry>;
  export function getACFsByClass(classKey: string, level?: number): AcfEntry[];
  export function getACF(acfId: string): AcfEntry | null;
  export function getConflictingACFs(targetAcfId: string, activeAcfIds?: string[]): string[];
}

declare module '*acf-data.js' {
  export interface AcfEntry {
    id: string;
    name: string;
    classKey: string;
    classType?: string;
    minLevel: number;
    level?: number;
    source: string;
    replaces: string;
    description: string;
    benefit?: string;
    [key: string]: unknown;
  }
  export const ACF_REGISTRY: Record<string, AcfEntry>;
  export function getACFsByClass(classKey: string, level?: number): AcfEntry[];
  export function getACF(acfId: string): AcfEntry | null;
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
