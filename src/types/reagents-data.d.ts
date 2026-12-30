declare module '*/reagents-data.js' {
  export interface ReagentDef {
    id: string;
    name: string;
    costGp: number;
    kind: 'material' | 'focus';
    spellKeys: string[];
    note?: string;
  }
  export const REAGENTS_REGISTRY: ReagentDef[];
  export function getReagentsForSpell(spellKey: string): ReagentDef[];
}
