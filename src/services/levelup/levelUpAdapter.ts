import { CombatRules } from '@core/rules.js';
import type { Combatant, StatBlock } from '../../types/combat.ts';
import { 
  getDraftPCState 
} from '../../components/player/wizard/helpers.ts';

export interface PrestigeSpellLinkEntry {
  arcane?: string;
  divine?: string;
  [key: string]: string | undefined;
}

export type LevelConfigFeatEntry = string | { id: string; option?: string } | null | undefined;

export interface LevelConfigDraft {
  level?: number;
  classType: string;
  hpRoll?: string | number;
  abilityIncrease?: string | null;
  isHistoricalRanks?: boolean;
  skills?: Record<string, number>;
  craftSpecialty?: string;
  skillTricks?: string[];
  feats?: LevelConfigFeatEntry[];
  featOptions?: Record<number, string> | string[];
  acfs?: string[];
  spells?: string[];
  prestigeSpellLinks?: Record<string, string | PrestigeSpellLinkEntry>;
  prestigeSpecialTextConfirmed?: Record<string, boolean>;
  dragonTotem?: string;
  wizardSpecialization?: string;
  wizardProhibited1?: string;
  wizardProhibited2?: string;
}

export interface LevelUpDraftState {
  totalCurrentLevel: number;
  newLevel: number;
  newLevelIndex: number;
  baseStats: { str: number; dex: number; con: number; int: number; wis: number; cha: number };
  selectedRace: string;
  levelConfigs: LevelConfigDraft[];
  prevDraft: ReturnType<typeof getDraftPCState>;
}

type LevelUpSourcePC = Partial<Combatant> & {
  levelIncreases?: Record<string, number>;
};

function getStatBase(stat: number | StatBlock | undefined): number {
  if (typeof stat === 'number') return stat;
  return stat?.base ?? 10;
}

export function createLevelUpDraft(activePC: LevelUpSourcePC): LevelUpDraftState {
  const selectedRace = activePC.race || 'human';
  
  // Extract pure base stats (without racial modifiers and without levelIncreases)
  const baseStats = {
    str: getStatBase(activePC.str),
    dex: getStatBase(activePC.dex),
    con: getStatBase(activePC.con),
    int: getStatBase(activePC.int),
    wis: getStatBase(activePC.wis),
    cha: getStatBase(activePC.cha),
  };

  // Flatten classes into array of classType strings per level
  const classProgression: string[] = [];
  (activePC.classes || []).forEach((c) => {
    const count = c.level || 0;
    for (let i = 0; i < count; i++) {
      classProgression.push(c.classType);
    }
  });

  const totalCurrentLevel = Math.max(1, classProgression.length);
  const newLevel = totalCurrentLevel + 1;
  const newLevelIndex = totalCurrentLevel; // 0-indexed index for new level

  // Existing skills snapshot
  const currentSkills: Record<string, number> = {};
  if (activePC.skills && typeof activePC.skills === 'object') {
    Object.entries(activePC.skills).forEach(([sKey, sVal]) => {
      const ranks = typeof sVal === 'object' ? (sVal.ranks || 0) : (Number(sVal) || 0);
      if (ranks > 0) {
        currentSkills[sKey] = ranks;
      }
    });
  }

  // Existing skill tricks snapshot
  const currentTricks = (activePC.skillTricks || []).map((t) => typeof t === 'object' ? t.id : t).filter(Boolean);

  // Existing feats snapshot
  const currentFeatIds = (activePC.feats || []).map((f) => typeof f === 'object' ? f.id : f).filter(Boolean);
  const currentFeatOptions: Record<number, string> = {};
  (activePC.feats || []).forEach((f, fIdx) => {
    if (f && typeof f === 'object' && f.option) {
      currentFeatOptions[fIdx] = String(f.option);
    }
  });

  // Existing ACFs snapshot
  const currentACFs = Array.isArray(activePC.acfs) ? [...activePC.acfs] : [];

  // Build past levelConfigs (0 to totalCurrentLevel - 1)
  const levelConfigs: LevelConfigDraft[] = [];
  for (let i = 0; i < totalCurrentLevel; i++) {
    const clsType = classProgression[i] || 'fighter';
    const clsDef = CombatRules.CLASSES.find((c) => c.key === clsType);
    const hitDie = clsDef?.hitDie || 8;
    const defaultHp = i === 0 ? hitDie : Math.max(1, Math.floor(hitDie / 2) + 1);

    levelConfigs.push({
      level: i + 1,
      classType: clsType,
      hpRoll: defaultHp,
      abilityIncrease: null,
      isHistoricalRanks: i === 0,
      skills: i === 0 ? { ...currentSkills } : {}, // assign all historical skill ranks to base
      craftSpecialty: i === 0 && typeof activePC.skills?.craft === 'object' ? activePC.skills.craft.specialty : undefined,
      skillTricks: i === 0 ? [...currentTricks] : [],
      feats: i === 0 ? [...currentFeatIds] : [],
      featOptions: i === 0 && Object.keys(currentFeatOptions).length > 0 ? { ...currentFeatOptions } : undefined,
      acfs: i === 0 ? [...currentACFs] : [],
      prestigeSpellLinks: activePC.prestigeSpellLinks
        ? (activePC.prestigeSpellLinks as Record<string, string>)
        : undefined,
    });
  }

  // Populate level increases from activePC.levelIncreases
  const levelIncreases = activePC.levelIncreases;
  if (levelIncreases && typeof levelIncreases === 'object') {
    const statKeys = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
    let milestoneIndex = 0;
    statKeys.forEach(k => {
      const count = levelIncreases[k] || 0;
      for (let c = 0; c < count; c++) {
        // Find milestone levels (4, 8, 12, 16, 20)
        const targetLvl = (milestoneIndex + 1) * 4;
        if (targetLvl <= totalCurrentLevel && levelConfigs[targetLvl - 1]) {
          levelConfigs[targetLvl - 1].abilityIncrease = k;
          milestoneIndex++;
        }
      }
    });
  }

  // Default class for the new level = last class
  const defaultNewClass = classProgression[classProgression.length - 1] || 'fighter';
  const newClsDef = CombatRules.CLASSES.find((c) => c.key === defaultNewClass);
  const newHitDie = newClsDef?.hitDie || 8;

  // New level configuration (index newLevelIndex)
  levelConfigs.push({
    level: newLevel,
    classType: defaultNewClass,
    hpRoll: Math.max(1, Math.floor(newHitDie / 2) + 1),
    abilityIncrease: null,
    skills: {},
    skillTricks: [],
    feats: [],
    acfs: [],
    prestigeSpellLinks: activePC.prestigeSpellLinks
      ? (activePC.prestigeSpellLinks as Record<string, string>)
      : undefined,
  });

  const prevDraft = getDraftPCState(newLevelIndex - 1, baseStats, selectedRace, levelConfigs, activePC?.alignment);

  return {
    totalCurrentLevel,
    newLevel,
    newLevelIndex,
    baseStats,
    selectedRace,
    levelConfigs,
    prevDraft,
  };
}
