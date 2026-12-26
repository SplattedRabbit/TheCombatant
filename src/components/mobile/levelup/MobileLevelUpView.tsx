/**
 * @module    MobileLevelUpView
 * @summary   Intentional Mobile Level-Up Wizard root view for thumb-friendly single-column advancement.
 * @exports   MobileLevelUpView
 * @reads     pc
 * @stateOps  useLevelUpWizard
 * @depends   useLevelUpWizard, MobileLevelUpClassStep, MobileLevelUpReviewStep, Step2Skills, Step3Feats, StepSpells
 * @notHere   Desktop modal -> LevelUpDialog.tsx
 */

import React, { useEffect } from 'react';
import { useLevelUpWizard } from '../../player/levelup/useLevelUpWizard';
import { Step2Skills } from '../../player/levelup/steps/Step2Skills';
import { Step3Feats } from '../../player/levelup/steps/Step3Feats';
import { StepSpells } from '../../player/levelup/steps/StepSpells';
import { MobileLevelUpClassStep } from './MobileLevelUpClassStep';
import { MobileLevelUpReviewStep } from './MobileLevelUpReviewStep';
import type { Combatant } from '../../../types/combat';

interface MobileLevelUpViewProps {
  pc: Combatant;
  onClose: () => void;
}

export const MobileLevelUpView: React.FC<MobileLevelUpViewProps> = ({ pc, onClose }) => {
  const wizard = useLevelUpWizard({ activePC: pc, onClose });

  useEffect(() => {
    document.body.classList.add('mobile-levelup-mode');
    return () => {
      document.body.classList.remove('mobile-levelup-mode');
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [wizard.step]);

  if (!wizard.currentConfig) return null;

  const isLastStep = wizard.step >= wizard.stepLabels.length;

  return (
    <div className="mobile-lu-shell">
      {/* Sticky Mobile Header */}
      <header className="mobile-lu-header">
        <div className="mobile-lu-header-top">
          <div className="mobile-spell-header-title">
            <div className="mobile-spell-header-name">
              Level Up: {pc.name || 'Adventurer'}
            </div>
            <div className="mobile-spell-header-sub">
              Level {wizard.initialDraft.totalCurrentLevel} ➔ Level {wizard.targetLevel}
            </div>
          </div>
          <button
            type="button"
            className="mobile-hdr-btn"
            onClick={onClose}
            aria-label="Close Mobile Level-Up Wizard"
          >
            ✕ Close
          </button>
        </div>

        {/* Full-width Stepper (no horizontal clipping) */}
        <nav className="mobile-lu-stepper" aria-label="Level-Up Steps">
          {wizard.stepLabels.map((s) => {
            const isActive = wizard.step === s.num;
            const isPast = wizard.step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                className={`mobile-lu-step-btn ${isActive ? 'active' : ''} ${isPast ? 'is-past' : ''}`}
                disabled={!isPast && !isActive}
                onClick={() => {
                  if (isPast) wizard.setStep(s.num);
                }}
              >
                <span className="mobile-lu-step-icon">{s.icon}</span>
                <span className="mobile-lu-step-label">{s.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Scrollable Step Content */}
      <main className="mobile-lu-body">
        {wizard.currentStepId === 'class' && (
          <MobileLevelUpClassStep
            activePC={pc}
            initialDraft={wizard.initialDraft}
            currentConfig={wizard.currentConfig}
            currentLevelIndex={wizard.newLevelIndex}
            targetLevel={wizard.targetLevel}
            updateLevelConfig={wizard.updateLevelConfig}
            getClassHitDie={wizard.getClassHitDie}
            currentDraft={wizard.currentDraft}
            completedDraft={wizard.completedDraft}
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
            activePC={pc}
            currentConfig={wizard.currentConfig}
            currentLevelIndex={wizard.newLevelIndex}
            targetLevel={wizard.targetLevel}
            updateLevelConfig={wizard.updateLevelConfig}
            quota={wizard.spellQuota}
          />
        )}

        {wizard.currentStepId === 'review' && (
          <MobileLevelUpReviewStep
            currentConfig={wizard.currentConfig}
            targetLevel={wizard.targetLevel}
            currentDraft={wizard.currentDraft}
            completedDraft={wizard.completedDraft}
            currentLevelRemainingSkillPoints={wizard.currentLevelRemainingSkillPoints}
          />
        )}
      </main>

      {/* Sticky Bottom Action Bar */}
      <footer className="mobile-lu-footer">
        {wizard.step === 1 ? (
          <button type="button" className="mobile-secondary-btn mobile-lu-nav-btn" onClick={onClose}>
            Cancel
          </button>
        ) : (
          <button
            type="button"
            className="mobile-secondary-btn mobile-lu-nav-btn"
            onClick={wizard.handlePrevStep}
          >
            ‹ Back
          </button>
        )}

        {isLastStep ? (
          <button
            type="button"
            className="mobile-cast-btn mobile-lu-primary-btn"
            disabled={wizard.isSaving}
            onClick={wizard.handleCompleteLevelUp}
          >
            {wizard.isSaving ? 'Saving...' : '✦ Complete Level Up'}
          </button>
        ) : (
          <button
            type="button"
            className="mobile-cast-btn mobile-lu-primary-btn"
            onClick={wizard.handleNextStep}
          >
            Next Step ›
          </button>
        )}
      </footer>
    </div>
  );
};
