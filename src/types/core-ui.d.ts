/**
 * @module    core-ui.d.ts
 * @summary   Ambient TypeScript module declarations for legacy Vanilla UI Dialogs (@core/ui/*, *js/ui/*).
 * @exports   Ambient module declarations for dialogs.js and BaseDialogs.js
 * @notHere   State/Network, Rules, Models, or Data registry declarations (see core-state.d.ts, core-rules.d.ts, core-models.d.ts, core-data.d.ts)
 */

declare module '@core/ui/components/dialogs.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  type Weapon = Partial<import('./combat').Weapon>;
  type FeatDef = Partial<import('./combat').FeatDefinition>;
  type SpellDef = Partial<import('./combat').SpellDefinition>;
  type PreparedSpell = import('./combat').PreparedSpell;

  export const showCustomAlert: (title: string, message: string, buttonText?: string, icon?: string, onClose?: (() => void) | null) => void;
  export const showCustomConfirm: (title: string, messageHtml: string, onConfirm?: (() => void) | null, onCancel?: (() => void) | null, confirmText?: string, cancelText?: string) => void;
  export const showCustomPrompt: (title: string, message: string, value?: string, buttonText?: string, onConfirm?: (val: string) => void) => void;
  export const showHealingRollDialog: (opts: { title?: string; itemName?: string; formula?: string; onRoll?: (val: number) => void; [key: string]: unknown }) => void;
  export const showItemDamageDialog: (opts: { title?: string; itemName?: string; formula?: string; [key: string]: unknown }) => void;
  export const showNewDayTemplateDialog: (pc: PC, templates: Record<string, PreparedSpell[]>, onConfirm: (templateName: string) => void) => void;
  export const showRollBreakdown: (title: string, diceFormula: string, breakdownItems: Array<{ label: string; value: number }>, event?: Event | HTMLElement | null, onRollClick?: () => void) => void;
  export const showSampleChoiceDialog: (isPlayer: boolean, onConfirm: (choice: string) => void) => void;
  export const showAttackChoiceDialog: (pc: PC, weapon: Weapon, event?: Event | null, options?: Record<string, unknown>) => void;
  export const showDamageChoiceDialog: (pc: PC, weapon: Weapon, event?: Event | null, options?: Record<string, unknown>) => void;
  export const showPrepareSpellDialog: (pc: PC, classKey: string, onComplete?: () => void) => void;
  export const showCastSpontaneousSpellDialog: (pc: PC, spellKey: string, onComplete?: () => void) => void;
  export const showFeatScrollDialog: (feat: FeatDef | string, pc: PC, isLearned?: boolean, option?: string, event?: Event | null) => void;
  export const showSpellDetailsDialog: (spell: SpellDef | string, spellKey?: string, pc?: PC) => void;
  export const showSpellCreatorWizard: (pc: PC, onSave?: (spell: SpellDef) => void) => void;
}

declare module '*js/ui/components/dialogs.js' {
  type PC = Partial<import('./combat').Combatant> | Record<string, unknown> | object | null | undefined;
  type Weapon = Partial<import('./combat').Weapon>;
  type FeatDef = Partial<import('./combat').FeatDefinition>;
  type SpellDef = Partial<import('./combat').SpellDefinition>;
  type PreparedSpell = import('./combat').PreparedSpell;

  export const showCustomAlert: (title: string, message: string, buttonText?: string, icon?: string, onClose?: (() => void) | null) => void;
  export const showCustomConfirm: (title: string, messageHtml: string, onConfirm?: (() => void) | null, onCancel?: (() => void) | null, confirmText?: string, cancelText?: string) => void;
  export const showCustomPrompt: (title: string, message: string, value?: string, buttonText?: string, onConfirm?: (val: string) => void) => void;
  export const showHealingRollDialog: (opts: { title?: string; itemName?: string; formula?: string; onRoll?: (val: number) => void; [key: string]: unknown }) => void;
  export const showItemDamageDialog: (opts: { title?: string; itemName?: string; formula?: string; [key: string]: unknown }) => void;
  export const showNewDayTemplateDialog: (pc: PC, templates: Record<string, PreparedSpell[]>, onConfirm: (templateName: string) => void) => void;
  export const showRollBreakdown: (title: string, diceFormula: string, breakdownItems: Array<{ label: string; value: number }>, event?: Event | HTMLElement | null, onRollClick?: () => void) => void;
  export const showSampleChoiceDialog: (isPlayer: boolean, onConfirm: (choice: string) => void) => void;
  export const showAttackChoiceDialog: (pc: PC, weapon: Weapon, event?: Event | null, options?: Record<string, unknown>) => void;
  export const showDamageChoiceDialog: (pc: PC, weapon: Weapon, event?: Event | null, options?: Record<string, unknown>) => void;
  export const showPrepareSpellDialog: (pc: PC, classKey: string, onComplete?: () => void) => void;
  export const showCastSpontaneousSpellDialog: (pc: PC, spellKey: string, onComplete?: () => void) => void;
  export const showFeatScrollDialog: (feat: FeatDef | string, pc: PC, isLearned?: boolean, option?: string, event?: Event | null) => void;
  export const showSpellDetailsDialog: (spell: SpellDef | string, spellKey?: string, pc?: PC) => void;
  export const showSpellCreatorWizard: (pc: PC, onSave?: (spell: SpellDef) => void) => void;
}

declare module '*js/ui/dialogs/BaseDialogs.js' {
  type LootItem = import('./combat').Item | import('./combat').Weapon | import('./combat').Armor;
  export function showParchmentMessage(text: string, sender?: string): { dismiss: () => void };
  export function showLootRevealDialog(item: LootItem, category?: string, onAcknowledge?: () => void): { dismiss: () => void };
}
