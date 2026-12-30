declare module '*/alchemistBrewRules.js' {
  export interface SplashWeaponOption {
    key: string;
    name: string;
    effect: string;
  }
  export interface PotionPricingResult {
    marketUnitGp: number;
    craftUnitGp: number;
    craftUnitXp: number;
    totalMarketGp: number;
    totalCraftGp: number;
    totalCraftXp: number;
    quantity: number;
  }
  export interface BrewableSpellEntry {
    key: string;
    spell: import('./combat').SpellDefinition;
    level: number;
  }
  export const SPLASH_WEAPON_OPTIONS: SplashWeaponOption[];
  export function getAlchemistMaxPotionsPerDay(pc: unknown): number;
  export function calculatePotionPricing(params: {
    craftType: 'potion' | 'spellvial' | 'mixture' | 'universal_potion';
    spellLevel?: number;
    casterLevel?: number;
    quantity?: number;
  }): PotionPricingResult;
  export function getBrewableSpells(
    pc: unknown,
    registry?: Record<string, import('./combat').SpellDefinition>
  ): BrewableSpellEntry[];
  export function buildCraftedAlchemistItem(params: {
    craftType: 'potion' | 'spellvial' | 'mixture' | 'universal_potion';
    spellKey?: string;
    spellName?: string;
    spellLevel?: number;
    casterLevel?: number;
    quantity?: number;
    splashKey?: string;
    secondaryLabel?: string;
    isPoisonMixture?: boolean;
    idFactory?: (() => string) | null;
  }): Record<string, unknown>;
}
