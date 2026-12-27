/**
 * @module    useLevelUpWizard
 * @summary   Shared state, validation, draft calculation, and persistence hook for desktop and mobile Level-Up Wizards.
 * @exports   useLevelUpWizard, LevelUpStepDef
 * @reads     activePC
 * @stateOps  applyLevelUpToActivePC, storageService.flushPendingSaves
 * @depends   levelUpAdapter, levelUpSaveHelper, levelUpSpellRules, wizard/helpers, CombatFeats, validatePrestigeClassPrereqs
 * @notHere   Rendering / layout -> LevelUpDialog.tsx, MobileLevelUpView.tsx
 */

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { CombatFeats } from '@core/data/feats-data.js';
import { CLASSES_LIST } from '../wizard/constants';
import { validatePrestigeClassPrereqs } from '@core/rules.js';
import { showCustomAlert, showCustomConfirm } from '@core/ui/components/dialogs.js';
import { storageService } from '../../../services/storage/StorageService';
import { isSkillFeat, isTotemFeat } from '../feats/skillFeatsHelper';
import {
  getDraftPCState,
  getCompletedDraftPCState,
  getFeatSlotsAtLevel,
  getSkillPointsForLevel,
} from '../wizard/helpers';
import {
  createLevelUpDraft,
  type LevelConfigDraft,
  type LevelConfigFeatEntry,
} from '../../../services/levelup/levelUpAdapter';
import { applyLevelUpToActivePC, normalizeFeatsList } from './levelUpSaveHelper';
import type { Combatant, FeatDefinition, SpellDefinition } from '../../../types/combat';
import { getAllCompendiumSpells } from '@core/rules/RulesSpells.js';
import {
  calculateLevelUpSpellQuota,
  validateLevelUpSpellSelection,
} from '../../../services/levelup/levelUpSpellRules';
import { logger } from '../../../utils/logger.ts';
import { useRulebooks } from '../../../context/RulebookContext';

export interface LevelUpStepDef {
  num: number;
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
}

interface UseLevelUpWizardOptions {
  activePC: Combatant;
  onClose: () => void;
}

export function useLevelUpWizard({ activePC, onClose }: UseLevelUpWizardOptions) {
  const { isSourceAllowed } = useRulebooks();
  const [initialDraft] = useState(() => createLevelUpDraft(activePC));
  const [isSaving, setIsSaving] = useState(false);
  const hasAppliedRef = useRef(false);

  const [step, setStep] = useState<number>(1);
  const [levelConfigs, setLevelConfigs] = useState<LevelConfigDraft[]>(() => initialDraft.levelConfigs);
  const [skillSearch, setSkillSearch] = useState('');
  const [featSelectSlotIndex, setFeatSelectSlotIndex] = useState<number | null>(null);
  const [featSearch, setFeatSearch] = useState('');
  const [featFilter, setFeatFilter] = useState('all');

  const newLevelIndex = initialDraft.newLevelIndex;
  const targetLevel = initialDraft.newLevel;
  const currentConfig = levelConfigs[newLevelIndex];
  const selectedRace = initialDraft.selectedRace;
  const baseStats = initialDraft.baseStats;

  const updateLevelConfig = useCallback(
    <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => {
      setLevelConfigs((prev) => {
        const next = [...prev];
        next[idx] = { ...next[idx], [key]: val };
        return next;
      });
    },
    []
  );

  const prevDraft = useMemo(() => {
    return getDraftPCState(newLevelIndex - 1, baseStats, selectedRace, levelConfigs, activePC?.alignment);
  }, [newLevelIndex, baseStats, selectedRace, levelConfigs, activePC?.alignment]);

  const currentDraft = useMemo(() => {
    return getDraftPCState(newLevelIndex, baseStats, selectedRace, levelConfigs, activePC?.alignment);
  }, [newLevelIndex, baseStats, selectedRace, levelConfigs, activePC?.alignment]);

  const completedDraft = useMemo(() => {
    return getCompletedDraftPCState(newLevelIndex, baseStats, selectedRace, levelConfigs, activePC?.alignment);
  }, [newLevelIndex, baseStats, selectedRace, levelConfigs, activePC?.alignment]);

  const getClassHitDie = useCallback((clsKey: string): number => {
    const cls = CLASSES_LIST.find((c) => c.key === clsKey);
    return cls?.hd || 8;
  }, []);

  const currentLevelMaxSkillPoints = currentConfig?.classType
    ? getSkillPointsForLevel(newLevelIndex, currentConfig.classType, selectedRace, baseStats, prevDraft)
    : 0;

  const spentOnSkills = Object.values(currentConfig?.skills || {}).reduce(
    (sum: number, val) => sum + (Number(val) || 0),
    0
  );
  const spentOnTricks = (currentConfig?.skillTricks || []).length * 2;
  const currentLevelRemainingSkillPoints = currentLevelMaxSkillPoints - (spentOnSkills + spentOnTricks);

  const currentFeatSlots = useMemo(
    () =>
      currentConfig?.classType
        ? getFeatSlotsAtLevel(newLevelIndex, currentConfig.classType, selectedRace, levelConfigs)
        : [],
    [currentConfig?.classType, newLevelIndex, selectedRace, levelConfigs]
  );

  useEffect(() => {
    if (!currentConfig || !currentFeatSlots || currentFeatSlots.length === 0) {
      setFeatSelectSlotIndex(null);
      return;
    }
    let featsChanged = false;
    const rawFeats = currentConfig.feats;
    const currentFeats: LevelConfigFeatEntry[] = Array.isArray(rawFeats)
      ? [...rawFeats]
      : Object.entries(rawFeats || {}).reduce((acc: LevelConfigFeatEntry[], [k, v]) => {
          const idx = Number(k);
          if (!Number.isNaN(idx) && typeof v === 'string') acc[idx] = v;
          return acc;
        }, []);
    currentFeatSlots.forEach((slot, sIdx) => {
      if (slot.defaultFeat && !currentFeats[sIdx]) {
        currentFeats[sIdx] = slot.defaultFeat;
        featsChanged = true;
      }
    });
    if (featsChanged || (!Array.isArray(rawFeats) && rawFeats !== undefined)) {
      updateLevelConfig(newLevelIndex, 'feats', currentFeats);
    }

    const firstSelectable = currentFeatSlots.findIndex(
      (slot) => !slot.defaultFeat || (slot.allowedFeats && slot.allowedFeats.length > 1)
    );
    if (firstSelectable !== -1) {
      setFeatSelectSlotIndex((prev) => {
        const activeSlot = prev !== null ? currentFeatSlots[prev] : null;
        const isCurrentFixed =
          activeSlot?.defaultFeat && (!activeSlot?.allowedFeats || activeSlot?.allowedFeats.length <= 1);
        if (prev === null || prev >= currentFeatSlots.length || isCurrentFixed) {
          return firstSelectable;
        }
        return prev;
      });
    } else {
      setFeatSelectSlotIndex(null);
    }
  }, [currentConfig, currentFeatSlots, newLevelIndex, updateLevelConfig]);

  const activeFeatSlot = featSelectSlotIndex !== null ? currentFeatSlots[featSelectSlotIndex] : null;

  const filteredFeats = useMemo(() => {
    if (!activeFeatSlot || !currentDraft) return [];
    const q = featSearch.toLowerCase().trim();
    const alreadyChosenIds = new Set<string>();
    levelConfigs.forEach((cfg) => {
      normalizeFeatsList(cfg.feats).forEach((fid) => alreadyChosenIds.add(fid));
    });

    const totemKey =
      activeFeatSlot?.totemKey ||
      currentConfig?.dragonTotem ||
      activePC?.dragonTotem ||
      levelConfigs?.find((c: { dragonTotem?: string }) => c.dragonTotem)?.dragonTotem;

    return Object.values(CombatFeats.REGISTRY).filter((feat: FeatDefinition) => {
      if (!isSourceAllowed(feat.source)) return false;
      if (featFilter === 'skill') {
        if (!isSkillFeat(feat)) return false;
      } else if (featFilter === 'totem') {
        if (!isTotemFeat(feat, totemKey)) return false;
      } else if (featFilter !== 'all' && feat.category !== featFilter) {
        return false;
      }
      if (activeFeatSlot.allowedCategories && !activeFeatSlot.allowedCategories.includes(feat.category)) return false;
      if (activeFeatSlot.allowedFeats && !activeFeatSlot.allowedFeats.includes(feat.id)) return false;
      if (q) {
        const name = (feat.name || '').toLowerCase();
        const benefit = (feat.benefit || '').toLowerCase();
        const isSkillQuery = q.includes('skill') || q.includes('fertigkeit');
        const matchesSkill = isSkillQuery && isSkillFeat(feat);
        if (!name.includes(q) && !benefit.includes(q) && !matchesSkill) return false;
      }
      return true;
    });
  }, [activeFeatSlot, currentDraft, featSearch, featFilter, levelConfigs, currentConfig, activePC, isSourceAllowed]);

  const spellQuota = useMemo(() => {
    return calculateLevelUpSpellQuota(activePC, currentDraft, currentConfig);
  }, [activePC, currentDraft, currentConfig]);

  const stepLabels: LevelUpStepDef[] = useMemo(() => {
    const list = [
      { id: 'class', label: 'Class & Stats', shortLabel: 'Class', icon: '⚔️' },
      { id: 'skills', label: 'Skills & Tricks', shortLabel: 'Skills', icon: '📜' },
      { id: 'feats', label: 'Feats & ACFs', shortLabel: 'Feats', icon: '🎓' },
    ];
    if (spellQuota.requiresSpellSelection || spellQuota.mode === 'info_only') {
      list.push({ id: 'spells', label: 'Spells', shortLabel: 'Spells', icon: '🔮' });
    }
    list.push({ id: 'review', label: 'Review & Apply', shortLabel: 'Review', icon: '✦' });
    return list.map((item, idx) => ({ ...item, num: idx + 1 }));
  }, [spellQuota.requiresSpellSelection, spellQuota.mode]);

  const currentStepDef = stepLabels[step - 1] || stepLabels[0];
  const currentStepId = currentStepDef?.id || 'class';

  const handleNextStep = useCallback(() => {
    if (currentStepId === 'class') {
      if (!currentConfig || !currentConfig.classType) {
        showCustomAlert('Class Required', 'Please select a class for your new level before proceeding.', 'OK', '⚠️');
        return;
      }
      const clsDef = CLASSES_LIST.find((c) => c.key === currentConfig.classType);
      if (clsDef?.isPrestige && currentDraft?.draftPC) {
        const validation = validatePrestigeClassPrereqs(currentDraft.draftPC, currentConfig.classType);
        if (!validation.success && !currentConfig.prestigeSpecialTextConfirmed?.[currentConfig.classType]) {
          showCustomAlert(
            'Prerequisites Unmet',
            `You do not meet the prerequisites for ${clsDef.name || clsDef.key}. Please select a valid class before continuing.`,
            'OK',
            '🔒'
          );
          return;
        }
      }
      const isAbilityMilestone = targetLevel % 4 === 0;
      if (isAbilityMilestone && !currentConfig.abilityIncrease) {
        showCustomAlert(
          'Milestone Choice Required',
          `Level ${targetLevel} grants +1 to an Ability Score. Please select an attribute before proceeding.`,
          'OK',
          '✨'
        );
        return;
      }
      if (!currentConfig.hpRoll || Number(currentConfig.hpRoll) <= 0) {
        const defaultRoll = Math.ceil(getClassHitDie(currentConfig.classType) / 2) + 1;
        updateLevelConfig(newLevelIndex, 'hpRoll', defaultRoll);
      }
    } else if (currentStepId === 'spells') {
      if (spellQuota.requiresSpellSelection) {
        const allSpells = getAllCompendiumSpells(activePC) as (SpellDefinition & { key?: string })[];
        const allSpellsMap = Object.fromEntries(allSpells.map((s) => [s.id || s.key || '', s]));
        const val = validateLevelUpSpellSelection(currentConfig.spells || [], spellQuota, allSpellsMap);
        if (!val.valid) {
          showCustomAlert(
            'Spell Selection Incomplete',
            val.reason || 'Please complete your spell selection before continuing.',
            'OK',
            '⚠️'
          );
          return;
        }
      }
    }

    setStep((prev) => Math.min(stepLabels.length, prev + 1));
  }, [
    activePC,
    currentConfig,
    currentDraft,
    currentStepId,
    getClassHitDie,
    newLevelIndex,
    spellQuota,
    stepLabels.length,
    targetLevel,
    updateLevelConfig,
  ]);

  const handlePrevStep = useCallback(() => {
    setStep((prev) => Math.max(1, prev - 1));
  }, []);

  const handleCompleteLevelUp = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      if (!hasAppliedRef.current) {
        applyLevelUpToActivePC(levelConfigs, newLevelIndex, completedDraft);
        hasAppliedRef.current = true;
      }
      await storageService.flushPendingSaves();
      if (storageService.getLastSyncStatus() === 'conflict') {
        setIsSaving(false);
        showCustomConfirm(
          'Cloud Save Conflict',
          'Your level-up is already saved on this device, but a newer version of your character exists in the cloud.<br/><br/>Overwrite the cloud version with your local progress?<br/><br/>Choosing "No" keeps the level-up local only, and the next cloud sync will report the conflict again.',
          async () => {
            setIsSaving(true);
            try {
              await storageService.forceFlushPendingSaves();
            } catch (err) {
              logger.error('[LevelUpWizard] Force save failed:', err);
            }
            onClose();
          },
          () => {
            onClose();
          }
        );
        return;
      }
      onClose();
    } catch (err) {
      logger.error('[LevelUpWizard] Failed to flush level-up save:', err);
      setIsSaving(false);
      onClose();
    }
  }, [completedDraft, isSaving, levelConfigs, newLevelIndex, onClose]);

  return {
    initialDraft,
    isSaving,
    step,
    setStep,
    stepLabels,
    currentStepId,
    levelConfigs,
    newLevelIndex,
    targetLevel,
    currentConfig,
    updateLevelConfig,
    prevDraft,
    currentDraft,
    completedDraft,
    getClassHitDie,
    skillSearch,
    setSkillSearch,
    currentLevelMaxSkillPoints,
    currentLevelRemainingSkillPoints,
    currentFeatSlots,
    activeFeatSlot,
    filteredFeats,
    featSelectSlotIndex,
    setFeatSelectSlotIndex,
    featSearch,
    setFeatSearch,
    featFilter,
    setFeatFilter,
    spellQuota,
    handleNextStep,
    handlePrevStep,
    handleCompleteLevelUp,
  };
}
