/**
 * @module    FeaturesModals
 * @summary   Configuration dialogs for PCFeaturesTab (Wizard Specialization, Dragon Totem, Favored Enemy, and Class ACFs).
 * @exports   FeaturesModals
 * @reads     pc.classes, dialog open flags
 * @stateOps  Triggers parent re-render on close after dialog mutations
 * @depends   BaseDialogs, ClassACFSelector
 * @notHere   Main feature hub layout -> PCFeaturesTab.tsx
 */

import React from 'react';
import { WizardSpecializationDialog, DragonTotemDialog, FavoredEnemyDialog, DialogOverlay } from '../../dialogs/BaseDialogs';
import { ClassACFSelector } from './ClassACFSelector';
import type { Combatant } from '../../../types/combat';

interface FeaturesModalsProps {
  pc: Combatant;
  hasWizard: boolean;
  hasDragonShaman: boolean;
  hasRangerClass: boolean;
  isSpecDialogOpen: boolean;
  setIsSpecDialogOpen: (open: boolean) => void;
  isTotemDialogOpen: boolean;
  setIsTotemDialogOpen: (open: boolean) => void;
  isFavoredEnemyDialogOpen: boolean;
  setIsFavoredEnemyDialogOpen: (open: boolean) => void;
  isACFModalOpen: boolean;
  setIsACFModalOpen: (open: boolean) => void;
  onUpdated: () => void;
}

export const FeaturesModals: React.FC<FeaturesModalsProps> = ({
  pc,
  hasWizard,
  hasDragonShaman,
  hasRangerClass,
  isSpecDialogOpen,
  setIsSpecDialogOpen,
  isTotemDialogOpen,
  setIsTotemDialogOpen,
  isFavoredEnemyDialogOpen,
  setIsFavoredEnemyDialogOpen,
  isACFModalOpen,
  setIsACFModalOpen,
  onUpdated
}) => {
  return (
    <>
      {hasWizard && (
        <WizardSpecializationDialog
          pc={pc}
          isOpen={isSpecDialogOpen}
          onClose={() => {
            setIsSpecDialogOpen(false);
            onUpdated();
          }}
        />
      )}

      {hasDragonShaman && (
        <DragonTotemDialog
          pc={pc}
          isOpen={isTotemDialogOpen}
          onClose={() => {
            setIsTotemDialogOpen(false);
            onUpdated();
          }}
        />
      )}

      {hasRangerClass && (
        <FavoredEnemyDialog
          pc={pc}
          isOpen={isFavoredEnemyDialogOpen}
          onClose={() => {
            setIsFavoredEnemyDialogOpen(false);
            onUpdated();
          }}
        />
      )}

      {isACFModalOpen && (
        <DialogOverlay onClose={() => setIsACFModalOpen(false)} width={540} id="acfSelectionModal">
          <div style={{ borderBottom: '1px solid var(--pb)', paddingBottom: '8px', marginBottom: '12px', textAlign: 'left' }}>
            <h3 style={{ margin: 0, fontSize: '15px', color: 'var(--red)', fontFamily: 'var(--font-title)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>🎭</span> Alternative Class Features (ACFs)
            </h3>
            <span style={{ fontSize: '9.5px', color: 'var(--inkm)', fontStyle: 'italic', fontFamily: 'var(--font-body)', display: 'block', marginTop: '3px' }}>
              Swap base class abilities for alternative archetypes (D&amp;D 3.5e RAW).
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '65vh', overflowY: 'auto', textAlign: 'left' }}>
            {Array.isArray(pc.classes) && pc.classes.map((c) => (
              <div key={c.classType} style={{ background: 'rgba(0,0,0,0.02)', border: '0.5px solid var(--pb)', borderRadius: '3px', padding: '6px 8px' }}>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--red)', fontFamily: 'var(--font-title)', textTransform: 'capitalize', marginBottom: '2px' }}>
                  {c.classType} (Level {c.level || 1})
                </div>
                <ClassACFSelector pc={pc} classKey={c.classType} level={c.level || 1} />
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px', borderTop: '1px solid var(--pb)', paddingTop: '8px' }}>
            <button
              type="button"
              onClick={() => {
                setIsACFModalOpen(false);
                onUpdated();
              }}
              className="btn btn-p"
              style={{ padding: '5px 16px', fontSize: '10px', fontFamily: 'var(--font-title)', fontWeight: 'bold' }}
            >
              Done
            </button>
          </div>
        </DialogOverlay>
      )}
    </>
  );
};
