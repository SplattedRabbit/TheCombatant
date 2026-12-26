/**
 * @module    LevelUpDialog
 * @summary   Guided 4-Step Linear Wizard modal for single level advancement (n -> n+1).
 */

import React from 'react';
import { createPortal } from 'react-dom';
import type { Combatant } from '../../../types/combat';
import { useLevelUpWizard } from './useLevelUpWizard';
import { Step1ClassAndStats } from './steps/Step1ClassAndStats';
import { Step2Skills } from './steps/Step2Skills';
import { Step3Feats } from './steps/Step3Feats';
import { StepSpells } from './steps/StepSpells';
import { Step4Review } from './steps/Step4Review';
import { LevelUpHeader } from './LevelUpHeader';
import { LevelUpFooter } from './LevelUpFooter';

interface LevelUpDialogProps {
  activePC: Combatant;
  isOpen: boolean;
  onClose: () => void;
  onSwitchToMobile?: () => void;
}

interface LevelUpDialogContentProps {
  activePC: Combatant;
  onClose: () => void;
  onSwitchToMobile?: () => void;
}

const LevelUpDialogContent: React.FC<LevelUpDialogContentProps> = ({ activePC, onClose, onSwitchToMobile }) => {
  const wizard = useLevelUpWizard({ activePC, onClose });

  if (!wizard.currentConfig) return null;

  return (
    <div
      id="levelUpDialogOverlay"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(15, 10, 5, 0.72)',
        backdropFilter: 'blur(3px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        overflowY: 'auto',
        boxSizing: 'border-box',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="sheet no-print"
        style={{
          width: '920px',
          maxWidth: '96vw',
          maxHeight: '92vh',
          background: 'var(--parchment, #fdf6e2)',
          border: '2px solid var(--pb, #c8a96e)',
          borderRadius: '8px',
          boxShadow: '0 16px 48px rgba(0,0,0,0.6)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
          padding: 0,
          margin: '0 auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle decorative inner border */}
        <div style={{ position: 'absolute', inset: '3px', border: '1px dashed rgba(200, 169, 110, 0.35)', pointerEvents: 'none', borderRadius: '5px', zIndex: 1 }} />

        {/* Modal Header with Breadcrumbs */}
        <LevelUpHeader
          activePCName={activePC.name}
          totalCurrentLevel={wizard.initialDraft.totalCurrentLevel}
          targetLevel={wizard.targetLevel}
          step={wizard.step}
          stepLabels={wizard.stepLabels}
          onStepClick={wizard.setStep}
          onClose={onClose}
          onSwitchToMobile={
            onSwitchToMobile
              ? () => {
                  onClose();
                  onSwitchToMobile();
                }
              : undefined
          }
        />

        {/* Content Body: Step Container */}
        <div
          style={{
            overflowY: 'auto',
            flex: 1,
            minHeight: '380px',
            padding: '14px 18px',
            position: 'relative',
            zIndex: 2,
          }}
        >
          {wizard.currentStepId === 'class' && (
            <Step1ClassAndStats
              activePC={activePC}
              initialDraft={wizard.initialDraft}
              currentConfig={wizard.currentConfig}
              currentLevelIndex={wizard.newLevelIndex}
              targetLevel={wizard.targetLevel}
              updateLevelConfig={wizard.updateLevelConfig}
              getClassHitDie={wizard.getClassHitDie}
              currentDraft={wizard.currentDraft}
              prevDraft={wizard.prevDraft}
              completedDraft={wizard.completedDraft}
              levelConfigs={wizard.levelConfigs}
            />
          )}

          {wizard.currentStepId === 'skills' && (
            <Step2Skills
              levelConfigs={wizard.levelConfigs}
              currentConfig={wizard.currentConfig}
              currentLevelIndex={wizard.newLevelIndex}
              currentDraft={wizard.currentDraft}
              updateLevelConfig={wizard.updateLevelConfig}
              currentLevelRemainingSkillPoints={wizard.currentLevelRemainingSkillPoints}
              currentLevelMaxSkillPoints={wizard.currentLevelMaxSkillPoints}
              skillSearch={wizard.skillSearch}
              setSkillSearch={wizard.setSkillSearch}
            />
          )}

          {wizard.currentStepId === 'feats' && (
            <Step3Feats
              levelConfigs={wizard.levelConfigs}
              currentConfig={wizard.currentConfig}
              currentLevelIndex={wizard.newLevelIndex}
              targetLevel={wizard.targetLevel}
              currentDraft={wizard.currentDraft}
              updateLevelConfig={wizard.updateLevelConfig}
              currentFeatSlots={wizard.currentFeatSlots}
              activeFeatSlot={wizard.activeFeatSlot}
              filteredFeats={wizard.filteredFeats}
              featSelectSlotIndex={wizard.featSelectSlotIndex}
              setFeatSelectSlotIndex={wizard.setFeatSelectSlotIndex}
              featSearch={wizard.featSearch}
              setFeatSearch={wizard.setFeatSearch}
              featFilter={wizard.featFilter}
              setFeatFilter={wizard.setFeatFilter}
            />
          )}

          {wizard.currentStepId === 'spells' && (
            <StepSpells
              activePC={activePC}
              currentConfig={wizard.currentConfig}
              currentLevelIndex={wizard.newLevelIndex}
              targetLevel={wizard.targetLevel}
              updateLevelConfig={wizard.updateLevelConfig}
              quota={wizard.spellQuota}
            />
          )}

          {wizard.currentStepId === 'review' && (
            <Step4Review
              currentConfig={wizard.currentConfig}
              targetLevel={wizard.targetLevel}
              prevDraft={wizard.prevDraft}
              currentDraft={wizard.currentDraft}
              completedDraft={wizard.completedDraft}
              currentLevelRemainingSkillPoints={wizard.currentLevelRemainingSkillPoints}
            />
          )}
        </div>

        {/* Modal Footer: Back & Next / Complete */}
        <LevelUpFooter
          step={wizard.step}
          totalSteps={wizard.stepLabels.length}
          onClose={onClose}
          onPrevStep={wizard.handlePrevStep}
          onNextStep={wizard.handleNextStep}
          onComplete={wizard.handleCompleteLevelUp}
          isSaving={wizard.isSaving}
        />
      </div>
    </div>
  );
};

export const LevelUpDialog: React.FC<LevelUpDialogProps> = ({ activePC, isOpen, onClose, onSwitchToMobile }) => {
  if (!isOpen || !activePC) return null;
  if (typeof document === 'undefined') {
    return <LevelUpDialogContent activePC={activePC} onClose={onClose} onSwitchToMobile={onSwitchToMobile} />;
  }
  return createPortal(
    <LevelUpDialogContent activePC={activePC} onClose={onClose} onSwitchToMobile={onSwitchToMobile} />,
    document.body
  );
};
