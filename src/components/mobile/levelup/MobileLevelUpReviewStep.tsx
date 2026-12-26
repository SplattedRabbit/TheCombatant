/**
 * @module    MobileLevelUpReviewStep
 * @summary   Thumb-friendly single-column Review summary for Mobile Level-Up Wizard.
 * @exports   MobileLevelUpReviewStep
 * @reads     currentConfig, currentDraft, completedDraft
 * @stateOps  keine
 * @depends   CombatFeats, SKILLS_REGISTRY, SKILL_TRICKS_REGISTRY, getACF, CombatSpells, CLASSES_LIST, normalizeFeatsList
 * @notHere   Desktop layout -> Step4Review.tsx
 */

import React from 'react';
import { CombatFeats } from '@core/data/feats-data.js';
import { SKILLS_REGISTRY } from '@core/data/skills-data.js';
import { SKILL_TRICKS_REGISTRY } from '@core/data/skillTricks-data.js';
import { getACF } from '@core/data/acf-data.js';
import { CombatSpells } from '@core/spells.js';
import { CLASSES_LIST } from '../../player/wizard/constants';
import { normalizeFeatsList } from '../../player/levelup/levelUpSaveHelper';
import type { LevelConfigDraft } from '../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from '../../player/wizard/helpers';
import type { CharClass } from '../../../types/combat';

export interface MobileLevelUpReviewStepProps {
  currentConfig: LevelConfigDraft;
  targetLevel: number;
  currentDraft: DraftPCState | null;
  completedDraft: DraftPCState | null;
  currentLevelRemainingSkillPoints: number;
}

export const MobileLevelUpReviewStep: React.FC<MobileLevelUpReviewStepProps> = ({
  currentConfig,
  targetLevel,
  currentDraft,
  completedDraft,
  currentLevelRemainingSkillPoints,
}) => {
  const conMod = completedDraft?.statMods?.con ?? currentDraft?.statMods?.con ?? 0;
  const gainedHp = Math.max(1, (Number(currentConfig.hpRoll) || 1) + conMod);

  const clsDef = CLASSES_LIST.find((c) => c.key === currentConfig.classType);
  const className = clsDef
    ? clsDef.name || clsDef.key
    : currentConfig.classType || 'No class selected';
  const classLvlEntry = (completedDraft?.classes || completedDraft?.classesList || []).find(
    (c: CharClass) => c.classType === currentConfig.classType
  );
  const classDisplay = classLvlEntry ? `${className} (Level ${classLvlEntry.level})` : className;

  const allocatedSkills = Object.entries(currentConfig.skills || {})
    .filter(([, pts]) => (Number(pts) || 0) > 0)
    .map(([key, pts]) => ({
      key,
      name: SKILLS_REGISTRY[key]?.name || key,
      points: String(pts),
    }));

  const chosenFeats = normalizeFeatsList(currentConfig.feats).map((fid) => {
    const feat = CombatFeats.REGISTRY[fid];
    return feat ? feat.name || fid : fid;
  });

  const chosenSkillTricks = (currentConfig.skillTricks || []).map(
    (tKey: string) => SKILL_TRICKS_REGISTRY[tKey]?.name || tKey
  );

  const chosenACFs = (currentConfig.acfs || []).map((aId: string) => getACF(aId)?.name || aId);
  const chosenSpells = Array.isArray(currentConfig.spells) ? currentConfig.spells : [];

  return (
    <div className="mobile-lu-stack">
      <section className="mobile-lu-card">
        <div className="mobile-lu-card-title">📜 Review Level {targetLevel} Advancement</div>
        <div className="mobile-lu-hint">
          Verify your choices before applying them to your character sheet.
        </div>

        <div className="mobile-lu-review-item">
          <span className="mobile-lu-label">Class Advancement</span>
          <strong className="is-red">{classDisplay}</strong>
        </div>

        <div className="mobile-lu-review-item">
          <span className="mobile-lu-label">Hit Points (HP)</span>
          <strong>
            +{gainedHp} HP{' '}
            <span className="mobile-lu-muted">
              (Roll {currentConfig.hpRoll} {conMod >= 0 ? `+ ${conMod}` : `- ${Math.abs(conMod)}`} CON)
            </span>
          </strong>
        </div>

        {currentConfig.abilityIncrease && (
          <div className="mobile-lu-review-item mobile-lu-review-accent">
            <span className="mobile-lu-label is-red">Ability Milestone (+1)</span>
            <strong className="is-red">+{currentConfig.abilityIncrease.toUpperCase()}</strong>
          </div>
        )}

        <div className="mobile-lu-review-item">
          <span className="mobile-lu-label">Combat Stats Preview</span>
          <div className="mobile-lu-review-stats">
            <span>BAB: <strong>+{completedDraft?.babVal ?? currentDraft?.babVal ?? 0}</strong></span>
          </div>
        </div>
      </section>

      <section className="mobile-lu-card">
        <div className="mobile-lu-card-title">📝 Skills ({allocatedSkills.length})</div>
        {allocatedSkills.length === 0 ? (
          <div className="mobile-lu-muted">No skill points allocated on this level.</div>
        ) : (
          <div className="mobile-lu-chip-list">
            {allocatedSkills.map((sk) => (
              <span key={sk.key} className="mobile-lu-chip">
                {sk.name}: <strong>+{sk.points}</strong>
              </span>
            ))}
          </div>
        )}

        {chosenSkillTricks.length > 0 && (
          <div className="mobile-lu-review-item">
            <span className="mobile-lu-label">Skill Tricks</span>
            <strong>{chosenSkillTricks.join(', ')}</strong>
          </div>
        )}
      </section>

      {(chosenFeats.length > 0 || chosenACFs.length > 0 || chosenSpells.length > 0) && (
        <section className="mobile-lu-card">
          {chosenFeats.length > 0 && (
            <div className="mobile-lu-review-item">
              <span className="mobile-lu-label">New Feats</span>
              <strong className="is-red">{chosenFeats.join(', ')}</strong>
            </div>
          )}

          {chosenACFs.length > 0 && (
            <div className="mobile-lu-review-item">
              <span className="mobile-lu-label">Alternative Class Features (ACFs)</span>
              <strong>{chosenACFs.join(', ')}</strong>
            </div>
          )}

          {chosenSpells.length > 0 && (
            <div className="mobile-lu-review-item">
              <span className="mobile-lu-label">New Spells Learned ({chosenSpells.length})</span>
              <div className="mobile-lu-chip-list">
                {chosenSpells.map((sKey: string) => {
                  const sp = (CombatSpells.REGISTRY as Record<string, { name?: string }> | undefined)?.[sKey];
                  return (
                    <span key={sKey} className="mobile-lu-chip mobile-lu-chip-red">
                      {sp?.name || sKey}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {currentLevelRemainingSkillPoints > 0 && (
        <div className="mobile-lu-warning">
          ⚠️ You have <strong>{currentLevelRemainingSkillPoints}</strong> unspent skill point
          {currentLevelRemainingSkillPoints > 1 ? 's' : ''}.
        </div>
      )}
    </div>
  );
};
