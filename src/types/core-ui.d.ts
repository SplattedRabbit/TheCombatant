/**
 * @module    core-ui.d.ts
 * @summary   Ambient TypeScript module declarations for legacy Vanilla UI Dialogs (@core/ui/*, *js/ui/*).
 * @exports   Ambient module declarations for dialogs.js and BaseDialogs.js
 * @notHere   State/Network, Rules, Models, or Data registry declarations (see core-state.d.ts, core-rules.d.ts, core-models.d.ts, core-data.d.ts)
 */

declare module '@core/ui/components/dialogs.js' {
  export const showCustomAlert: (title: string, message: string, btnText?: string, icon?: string, ...rest: any[]) => void;
  export const showCustomConfirm: (title: string, message: string, onConfirm?: any, onCancel?: any, confirmText?: string, cancelText?: string, ...rest: any[]) => void;
  export const showCustomPrompt: (title: string, message: string, defaultValue?: any, onConfirm?: any, ...rest: any[]) => void;
  export const showRollBreakdown: (title: string, formula: string, breakdown: Array<{ label: string; value: number }>, eventOrEl?: any, ...rest: any[]) => void;
  export const showHealingRollDialog: (...args: any[]) => void;
  export const showItemDamageDialog: (...args: any[]) => void;
  export const showNewDayTemplateDialog: (...args: any[]) => void;
  export const showSampleChoiceDialog: (...args: any[]) => void;
  export const showFeatScrollDialog: (...args: any[]) => void;
  export const showAttackChoiceDialog: (...args: any[]) => void;
  export const showDamageChoiceDialog: (...args: any[]) => void;
  export const showPrepareSpellDialog: (...args: any[]) => void;
  export const showCastSpontaneousSpellDialog: (...args: any[]) => void;
  export const showSpellDetailsDialog: (...args: any[]) => void;
  export const showSpellCreatorWizard: (...args: any[]) => void;
}

declare module '*js/ui/components/dialogs.js' {
  export const showCustomAlert: (title: string, message: string, btnText?: string, icon?: string, ...rest: any[]) => void;
  export const showCustomConfirm: (title: string, message: string, onConfirm?: any, onCancel?: any, confirmText?: string, cancelText?: string, ...rest: any[]) => void;
  export const showCustomPrompt: (title: string, message: string, defaultValue?: any, onConfirm?: any, ...rest: any[]) => void;
  export const showRollBreakdown: (title: string, formula: string, breakdown: Array<{ label: string; value: number }>, eventOrEl?: any, ...rest: any[]) => void;
  export const showHealingRollDialog: (...args: any[]) => void;
  export const showItemDamageDialog: (...args: any[]) => void;
  export const showNewDayTemplateDialog: (...args: any[]) => void;
  export const showSampleChoiceDialog: (...args: any[]) => void;
  export const showFeatScrollDialog: (...args: any[]) => void;
  export const showAttackChoiceDialog: (...args: any[]) => void;
  export const showDamageChoiceDialog: (...args: any[]) => void;
  export const showPrepareSpellDialog: (...args: any[]) => void;
  export const showCastSpontaneousSpellDialog: (...args: any[]) => void;
  export const showSpellDetailsDialog: (...args: any[]) => void;
  export const showSpellCreatorWizard: (...args: any[]) => void;
}

declare module '*js/ui/dialogs/BaseDialogs.js' {
  export function showParchmentMessage(text: string, sender?: string): { dismiss: () => void };
  export function showLootRevealDialog(item: any, category?: string, onAcknowledge?: () => void): { dismiss: () => void };
}
