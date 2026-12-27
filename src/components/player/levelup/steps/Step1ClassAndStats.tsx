import React, { useState } from 'react';
import { CLASSES_LIST } from '../../wizard/constants';
import { CLASSES } from '@core/rules/RulesData.js';
import { CombatRules, validatePrestigeClassPrereqs, isOnlySpecialTextUnmet } from '@core/rules.js';
import { showCustomAlert, showCustomConfirm } from '@core/ui/components/dialogs.js';
import { PrestigeSpellLinkSection } from '../../wizard/levelConfig/PrestigeSpellLinkSection';
import { getAblMod } from '../../attributeHelper';
import { SafeNumberInput } from '../../../shared/SafeNumberInput';
import { useRulebooks } from '../../../../context/RulebookContext';
import type { CharClass, Combatant } from '../../../../types/combat';
import type { LevelConfigDraft, LevelUpDraftState } from '../../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from '../../wizard/helpers';

export interface Step1ClassAndStatsProps {
  activePC?: Partial<Combatant>;
  initialDraft?: LevelUpDraftState & { draftPC?: Combatant };
  currentConfig: LevelConfigDraft;
  currentLevelIndex: number;
  targetLevel: number;
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
  getClassHitDie: (cls: string) => number;
  currentDraft: DraftPCState | null;
  prevDraft: DraftPCState | null;
  completedDraft: DraftPCState | null;
  levelConfigs?: LevelConfigDraft[];
}

export const Step1ClassAndStats: React.FC<Step1ClassAndStatsProps> = ({
  activePC,
  initialDraft,
  currentConfig,
  currentLevelIndex,
  targetLevel,
  updateLevelConfig,
  getClassHitDie,
  currentDraft,
  completedDraft,
}) => {
  const { isSourceAllowed } = useRulebooks();
  const [sourceTab, setSourceTab] = useState<'all' | 'phb' | 'phb2' | 'ca' | 'prestige'>('all');

  const startedClassKeys = new Set((activePC?.classes || []).map((c: CharClass) => c.classType));
  const filteredClasses = CLASSES_LIST.filter((c) => {
    if (!isSourceAllowed(c.source) && !startedClassKeys.has(c.key)) return false;
    if (sourceTab === 'prestige' && !c.isPrestige) return false;
    if (sourceTab === 'phb' && (c.isPrestige || c.source !== 'phb')) return false;
    if (sourceTab === 'phb2' && (c.isPrestige || c.source !== 'phb2')) return false;
    if (sourceTab === 'ca' && (c.isPrestige || c.source !== 'ca')) return false;
    return true;
  });

  const isAbilityMilestone = targetLevel % 4 === 0;
  const currentHitDie = getClassHitDie(currentConfig.classType);

  const conMod = completedDraft?.statMods?.con ?? currentDraft?.statMods?.con ?? 0;
  const currentRoll = Number(currentConfig.hpRoll) || 0;
  const gainedHp = Math.max(1, currentRoll + conMod);

  // HP Progression: Active PC base HP + Gained HP (+ retroactive CON if milestone increased CON mod)
  const baseHp = activePC?.maxHP ?? activePC?.maxHp ?? activePC?.hp ?? 10;
  const oldCon = typeof activePC?.con === 'number' ? activePC.con : 10;
  const oldConMod = getAblMod(oldCon);
  const conDiff = conMod - oldConMod;
  const retroactiveConHp = conDiff > 0 ? ((initialDraft?.totalCurrentLevel || (targetLevel - 1)) * conDiff) : 0;
  const targetTotalHp = baseHp + gainedHp + retroactiveConHp;

  // BAB Progression
  const targetBab = completedDraft?.babVal ?? currentDraft?.babVal ?? 0;

  // Base Saves Progression
  let totalFort = 0, totalRef = 0, totalWill = 0;
  const classesList = completedDraft?.classesList ?? currentDraft?.classesList ?? [];
  classesList.forEach((c: CharClass) => {
    const clsDef = CLASSES.find((x) => x.key === c.classType);
    if (clsDef && clsDef.saves) {
      totalFort += CombatRules.calculateSave(clsDef.saves.fort, c.level);
      totalRef += CombatRules.calculateSave(clsDef.saves.ref, c.level);
      totalWill += CombatRules.calculateSave(clsDef.saves.wil || clsDef.saves.will || 'poor', c.level);
    }
  });

  const handleClassChange = (newClsKey: string) => {
    const clsDef = CLASSES_LIST.find((c) => c.key === newClsKey);
    if (!clsDef) return;

    if (clsDef.isPrestige) {
      const currentClassLevel = (initialDraft?.draftPC?.classes || []).find((c: CharClass) => c.classType === newClsKey)?.level || 0;
      const maxAllowedLevel = 'maxLevel' in clsDef ? clsDef.maxLevel : undefined;
      if (maxAllowedLevel && currentClassLevel >= maxAllowedLevel) {
        showCustomAlert(
          `Class Level Cap: ${clsDef.name || clsDef.key}`,
          `<div style="text-align: left;"><p style="color: var(--ink);">This prestige class has a maximum progression of <strong>${maxAllowedLevel} levels</strong> (currently level ${currentClassLevel}). You cannot gain further levels in this class.</p></div>`,
          'OK',
          '⚠️'
        );
        return;
      }

      if (currentDraft?.draftPC) {
        const validation = validatePrestigeClassPrereqs(currentDraft.draftPC, newClsKey);
        if (!validation.success) {
          const lines = (validation.metDetails || [])
            .map((req) => {
              const color = req.met ? '#2e7d32' : '#d32f2f';
              return `<div style="color: ${color}; margin-bottom: 8px;"><strong>${req.label}</strong><br/>[Current: ${req.current} / Required: ${req.required}]</div>`;
            })
            .join('');

          if (isOnlySpecialTextUnmet(validation)) {
            showCustomConfirm(
              `Prerequisites for ${clsDef.name || clsDef.key}`,
              `<div style="text-align: left; max-height: 250px; overflow-y: auto;"><p style="margin-bottom: 10px; color: var(--ink);">Prerequisites are met except for special condition:</p>${lines}<p style="margin-top: 10px; color: var(--ink);">Do you confirm this condition is met?</p></div>`,
              () => {
                updateLevelConfig(currentLevelIndex, 'classType', newClsKey);
                const hdVal = clsDef.hd || 8;
                updateLevelConfig(currentLevelIndex, 'hpRoll', Math.ceil(hdVal / 2) + 1);
              }
            );
          } else {
            showCustomAlert(
              `Prerequisites for ${clsDef.name || clsDef.key}`,
              `<div style="text-align: left; max-height: 250px; overflow-y: auto;"><p style="margin-bottom: 10px; color: var(--ink);">You do not yet meet the prerequisites for this prestige class:</p>${lines}</div>`,
              'OK',
              '🔒'
            );
          }
          return;
        }
      }
    }

    updateLevelConfig(currentLevelIndex, 'classType', newClsKey);
    const hdVal = clsDef.hd || 8;
    updateLevelConfig(currentLevelIndex, 'hpRoll', Math.ceil(hdVal / 2) + 1);
  };

  const handleTabChange = (tab: 'all' | 'phb' | 'phb2' | 'ca' | 'prestige') => {
    setSourceTab(tab);
    if (tab === 'all') return;
    const tabClasses = CLASSES_LIST.filter((c) => {
      if (!isSourceAllowed(c.source) && !startedClassKeys.has(c.key)) return false;
      if (tab === 'prestige') return c.isPrestige;
      if (tab === 'phb') return !c.isPrestige && c.source === 'phb';
      if (tab === 'phb2') return !c.isPrestige && c.source === 'phb2';
      if (tab === 'ca') return !c.isPrestige && c.source === 'ca';
      return true;
    });

    const isCurrentInTab = tabClasses.some((c) => c.key === currentConfig.classType);
    if (!isCurrentInTab && tabClasses.length > 0) {
      if (tab === 'prestige') {
        const qualifiedPrc = tabClasses.find((c) => {
          if (!currentDraft?.draftPC) return false;
          const validation = validatePrestigeClassPrereqs(currentDraft.draftPC, c.key);
          return validation.success;
        });
        const chosenKey = qualifiedPrc ? qualifiedPrc.key : tabClasses[0].key;
        handleClassChange(chosenKey);
      } else {
        handleClassChange(tabClasses[0].key);
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'left' }}>
      {/* 1. Class Selection Card */}
      <div
        style={{
          background: 'rgba(200, 169, 110, 0.12)',
          border: '1px solid rgba(200, 169, 110, 0.5)',
          borderRadius: '6px',
          padding: '12px 14px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', borderBottom: '1px solid rgba(200,169,110,0.3)', paddingBottom: '4px' }}>
          <span style={{ fontFamily: 'var(--font-title)', fontSize: '13px', color: 'var(--red)', fontWeight: 'bold' }}>
            ⚔️ Step 1.1: Choose Class for Level {targetLevel}
          </span>
          <div style={{ display: 'flex', gap: '3px' }}>
            {(['all', 'phb', 'phb2', 'ca', 'prestige'] as const)
              .filter(
                (tab) =>
                  tab === 'all' ||
                  tab === 'prestige' ||
                  isSourceAllowed(tab) ||
                  CLASSES_LIST.some((c) => !c.isPrestige && c.source === tab && startedClassKeys.has(c.key))
              )
              .map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleTabChange(tab)}
                style={{
                  fontSize: '9.5px',
                  padding: '2px 7px',
                  borderRadius: '3px',
                  border: '1px solid var(--pb)',
                  fontFamily: 'var(--font-body)',
                  background: sourceTab === tab ? 'var(--red)' : 'rgba(200, 169, 110, 0.1)',
                  color: sourceTab === tab ? '#ffffff' : 'var(--inkm)',
                  fontWeight: sourceTab === tab ? 'bold' : 'normal',
                  cursor: 'pointer',
                }}
              >
                {tab === 'all' ? 'All' : tab.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <select
          value={currentConfig.classType || ''}
          onChange={(e) => handleClassChange(e.target.value)}
          className="cinput"
          style={{ width: '100%', height: '28px', fontSize: '12px', fontWeight: 600, padding: '2px 8px', cursor: 'pointer' }}
        >
          <option value="" disabled>-- Select a class --</option>
          {[
            { label: 'Core Classes (PHB)', items: filteredClasses.filter((c) => !c.isPrestige && c.source === 'phb') },
            { label: "Player's Handbook II (PHB2)", items: filteredClasses.filter((c) => !c.isPrestige && c.source === 'phb2') },
            { label: 'Complete Adventurer (CA)', items: filteredClasses.filter((c) => !c.isPrestige && c.source === 'ca') },
            { label: 'Prestige Classes', items: filteredClasses.filter((c) => c.isPrestige) },
          ]
            .filter((g) => g.items.length > 0)
            .map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.items.map((cls) => {
                  const isPrestige = cls.isPrestige;
                  const clsName = cls.name || cls.key;
                  const clsHd = cls.hd || 8;
                  return (
                    <option key={cls.key} value={cls.key}>
                      {isPrestige ? '⭐ ' : ''}{clsName} (d{clsHd})
                    </option>
                  );
                })}
              </optgroup>
            ))}
        </select>

        {/* Prestige Spell Link */}
        <PrestigeSpellLinkSection
          currentConfig={currentConfig}
          currentDraft={currentDraft}
          currentLevelIndex={currentLevelIndex}
          updateLevelConfig={updateLevelConfig}
        />
      </div>

      {/* 2. Ability Score Increase Card (if Milestone) */}
      {isAbilityMilestone && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(139, 26, 26, 0.06), rgba(200, 169, 110, 0.14))',
            border: '1.5px solid var(--red)',
            borderRadius: '6px',
            padding: '12px 14px',
            boxShadow: '0 2px 6px rgba(139, 26, 26, 0.1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontFamily: 'var(--font-title)', fontSize: '13px', color: 'var(--red)', fontWeight: 'bold' }}>
              ✨ Step 1.2: Ability Score Increase (Level {targetLevel} Milestone)
            </span>
            <span style={{ fontSize: '11px', color: 'var(--red)', fontWeight: 'bold' }}>
              +1 Point Available
            </span>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--inkm)', marginBottom: '8px', fontFamily: 'var(--font-body)' }}>
            Choose one ability score to permanently increase by +1. This will immediately update your modifiers, HP and skill points.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '6px' }}>
            {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map((stat) => {
              const isSelected = currentConfig.abilityIncrease === stat;
              const baseVal = completedDraft?.stats?.[stat] ?? currentDraft?.stats?.[stat] ?? 10;
              const curMod = getAblMod(baseVal);
              return (
                <button
                  key={stat}
                  type="button"
                  onClick={() => updateLevelConfig(currentLevelIndex, 'abilityIncrease', stat)}
                  style={{
                    padding: '8px 4px',
                    borderRadius: '4px',
                    border: isSelected ? '1.5px solid var(--red)' : '1px solid var(--pb)',
                    background: isSelected ? 'linear-gradient(135deg, #8b1a1a, #661010)' : 'rgba(200, 169, 110, 0.18)',
                    color: isSelected ? '#ffffff' : 'var(--ink)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span style={{ fontFamily: 'var(--font-title)', fontSize: '11px', fontWeight: 'bold' }}>
                    {stat.toUpperCase()}
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 'bold' }}>
                    {baseVal}
                  </span>
                  <span style={{ fontSize: '9.5px', opacity: 0.85 }}>
                    ({curMod >= 0 ? `+${curMod}` : curMod})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Hit Die HP Roll Card */}
      <div
        style={{
          background: 'rgba(200, 169, 110, 0.12)',
          border: '1px solid rgba(200, 169, 110, 0.5)',
          borderRadius: '6px',
          padding: '12px 14px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
        }}
      >
        <span style={{ fontFamily: 'var(--font-title)', fontSize: '13px', color: 'var(--red)', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
          🎲 Step 1.3: Hit Die HP Roll (d{currentHitDie})
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <label style={{ fontSize: '11.5px', fontWeight: 'bold', color: 'var(--inkm)' }}>Roll (1..{currentHitDie}):</label>
            <SafeNumberInput
              min={1}
              max={currentHitDie}
              fallback={Math.ceil(currentHitDie / 2) + 1}
              value={currentConfig.hpRoll || ''}
              onValueChange={(val) => updateLevelConfig(currentLevelIndex, 'hpRoll', val)}
              className="cinput"
              style={{ width: '56px', height: '26px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              type="button"
              onClick={() => updateLevelConfig(currentLevelIndex, 'hpRoll', currentHitDie)}
              className="btn"
              style={{ fontSize: '10px', padding: '3px 8px', fontFamily: 'var(--font-body)' }}
              title="Set to Maximum Die Roll"
            >
              Max ({currentHitDie})
            </button>
            <button
              type="button"
              onClick={() => updateLevelConfig(currentLevelIndex, 'hpRoll', Math.ceil(currentHitDie / 2) + 1)}
              className="btn"
              style={{ fontSize: '10px', padding: '3px 8px', fontFamily: 'var(--font-body)' }}
              title="Set to Average Die Roll"
            >
              Avg ({Math.ceil(currentHitDie / 2) + 1})
            </button>
          </div>

          <div style={{ marginLeft: 'auto', background: 'rgba(200, 169, 110, 0.15)', padding: '4px 10px', borderRadius: '4px', border: '1px solid var(--pb)', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>Gain:</span>
            <strong style={{ color: 'var(--red)', fontSize: '13px' }}>+{gainedHp} HP</strong>
            <span style={{ fontSize: '9.5px', color: 'var(--inkl)' }}>
              ({currentRoll} roll + {conMod >= 0 ? `+${conMod}` : conMod} CON)
            </span>
          </div>
        </div>
      </div>

      {/* 4. Live Progression Summary Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '8px',
          background: 'rgba(200, 169, 110, 0.12)',
          border: '1px solid var(--pb)',
          borderRadius: '6px',
          padding: '8px 12px',
          textAlign: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: '9.5px', color: 'var(--inkl)', textTransform: 'uppercase' }}>Target Level</div>
          <strong style={{ fontSize: '13px', color: 'var(--red)' }}>Level {targetLevel}</strong>
        </div>
        <div>
          <div style={{ fontSize: '9.5px', color: 'var(--inkl)', textTransform: 'uppercase' }}>Target Total HP</div>
          <strong style={{ fontSize: '13px', color: 'var(--ink)' }}>{targetTotalHp} HP</strong>
        </div>
        <div>
          <div style={{ fontSize: '9.5px', color: 'var(--inkl)', textTransform: 'uppercase' }}>Target BAB</div>
          <strong style={{ fontSize: '13px', color: 'var(--ink)' }}>+{targetBab}</strong>
        </div>
        <div>
          <div style={{ fontSize: '9.5px', color: 'var(--inkl)', textTransform: 'uppercase' }}>Target Base Saves</div>
          <strong style={{ fontSize: '12px', color: 'var(--ink)' }}>
            +{totalFort} / +{totalRef} / +{totalWill}
          </strong>
        </div>
      </div>

      {/* 5. Class Progression Overview */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(200, 169, 110, 0.08)',
          border: '1px solid rgba(200, 169, 110, 0.35)',
          borderRadius: '6px',
          padding: '7px 12px',
          fontSize: '11px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '9.5px', color: 'var(--inkl)', textTransform: 'uppercase', fontWeight: 600 }}>Current Classes:</span>
          <span style={{ color: 'var(--ink)', fontWeight: 600 }}>
            {(activePC?.classes || []).map((c: CharClass) => {
              const name = CLASSES_LIST.find((x) => x.key === c.classType)?.name || c.classType;
              return `${name} ${c.level}`;
            }).join(' / ') || 'None'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ color: 'var(--red)', fontWeight: 'bold' }}>➔</span>
          <span style={{ fontSize: '9.5px', color: 'var(--red)', textTransform: 'uppercase', fontWeight: 600 }}>New Build:</span>
          <span style={{ color: 'var(--red)', fontWeight: 'bold' }}>
            {classesList.map((c: CharClass) => {
              const name = CLASSES_LIST.find((x) => x.key === c.classType)?.name || c.classType;
              return `${name} ${c.level}`;
            }).join(' / ')}
          </span>
        </div>
      </div>
    </div>
  );
};
