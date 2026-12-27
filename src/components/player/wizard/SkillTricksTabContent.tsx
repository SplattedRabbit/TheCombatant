import React, { useState } from 'react';
import { SKILL_TRICKS_REGISTRY } from '@core/data/skillTricks-data.js';
import { CombatRules } from '@core/rules.js';
import { showCustomAlert } from '@core/ui/components/dialogs.js';
import type { LevelConfigDraft } from '../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from './helpers';
import { useRulebooks } from '../../../context/RulebookContext';

interface SkillTricksTabContentProps {
  currentConfig: LevelConfigDraft;
  levelConfigs: LevelConfigDraft[];
  currentLevelIndex: number;
  currentDraft: DraftPCState | null;
  currentLevelRemainingSkillPoints: number;
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
}

export const SkillTricksTabContent: React.FC<SkillTricksTabContentProps> = ({
  currentConfig,
  levelConfigs,
  currentLevelIndex,
  currentDraft,
  currentLevelRemainingSkillPoints,
  updateLevelConfig
}) => {
  const { isSourceAllowed } = useRulebooks();
  const isCSAllowed = isSourceAllowed('cs');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const draftPC = currentDraft?.draftPC;
  const maxTricksLimit = draftPC ? CombatRules.getMaxSkillTricksLimit(draftPC) : Math.floor((currentLevelIndex + 1) / 2);

  // Tricks learned at previous levels: map of trickKey -> level (1-indexed)
  const priorLearnedMap: Record<string, number> = {};
  for (let i = 0; i < currentLevelIndex; i++) {
    const cfg = levelConfigs[i];
    if (cfg && Array.isArray(cfg.skillTricks)) {
      cfg.skillTricks.forEach((tKey: string) => {
        priorLearnedMap[tKey] = i + 1;
      });
    }
  }

  const currentLevelTricks: string[] = Array.isArray(currentConfig.skillTricks) ? currentConfig.skillTricks : [];

  // Total learned up to current level
  const totalLearnedCount = Object.keys(priorLearnedMap).length + currentLevelTricks.length;
  const isLimitReached = totalLearnedCount >= maxTricksLimit;

  const handleLearn = (trickKey: string) => {
    if (currentLevelTricks.includes(trickKey)) return;
    if (currentLevelRemainingSkillPoints < 2) {
      showCustomAlert("Skill Points Missing", "You need at least 2 remaining Skill Points to learn a Skill Trick.", "OK", "🔒");
      return;
    }
    if (isLimitReached) {
      showCustomAlert("Skill Trick Limit Reached", `You can have at most ${maxTricksLimit} Skill Tricks at Level ${currentLevelIndex + 1} (Max = Level / 2).`, "OK", "🔒");
      return;
    }

    const { met, details } = CombatRules.checkSkillTrickPrerequisites(trickKey, draftPC);
    if (!met) {
      const unmetList = details.filter((d) => !d.met).map((d) => `• ${d.desc}`).join('<br/>');
      showCustomAlert("Prerequisites Missing", `<div style="text-align:left;">You do not meet the prerequisites for this Skill Trick yet:<br/><br/>${unmetList}</div>`, "OK", "🔒");
      return;
    }

    const nextTricks = [...currentLevelTricks, trickKey];
    updateLevelConfig(currentLevelIndex, 'skillTricks', nextTricks);
  };

  const handleRemove = (trickKey: string) => {
    const nextTricks = currentLevelTricks.filter(k => k !== trickKey);
    updateLevelConfig(currentLevelIndex, 'skillTricks', nextTricks);
  };

  const allTricks = Object.values(SKILL_TRICKS_REGISTRY);

  const filteredTricks = isCSAllowed ? allTricks.filter(trick => {
    if (categoryFilter !== 'all' && trick.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = (trick.name || '').toLowerCase().includes(q);
      const matchDesc = (trick.benefit || trick.description || '').toLowerCase().includes(q);
      return matchName || matchDesc;
    }
    return true;
  }) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minHeight: '420px' }}>
      {!isCSAllowed && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '6px',
            border: '1px solid var(--pb)',
            background: 'rgba(200, 169, 110, 0.16)',
            color: 'var(--inkm)',
            fontSize: '12px',
            textAlign: 'center',
          }}
        >
          <strong style={{ color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
            📚 Requires Complete Scoundrel (CS)
          </strong>
          <div style={{ marginTop: '4px' }}>
            Enable <strong>Complete Scoundrel</strong> in your allowed Rulebooks to select new Skill Tricks.
          </div>
        </div>
      )}
      {!currentConfig.classType ? (
        <div style={{ padding: '40px', fontSize: '12px', color: 'var(--inkl)', fontStyle: 'italic', textAlign: 'center' }}>
          Select a class on the left to configure Skill Tricks.
        </div>
      ) : (
        <>
          {/* Symmetrical Search & Filter Row */}
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder={`Search skill trick (${totalLearnedCount} / ${maxTricksLimit} tricks)...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="cinput"
              style={{
                flex: 1,
                padding: '4px 8px',
                fontSize: '11px',
                height: '24px',
                boxSizing: 'border-box'
              }}
            />
            
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="cinput"
              style={{
                width: '120px',
                padding: '0 4px',
                fontSize: '11px',
                height: '24px',
                boxSizing: 'border-box',
                cursor: 'pointer'
              }}
            >
              <option value="all">All Categories</option>
              <option value="movement">Movement</option>
              <option value="interaction">Interaction</option>
              <option value="mental">Mental</option>
              <option value="manipulation">Manipulation</option>
            </select>
          </div>

          {/* Limit / SP Notice */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(0,0,0,0.02)',
              border: '0.5px solid var(--pb)',
              borderRadius: '2px',
              padding: '4px 8px',
              fontSize: '9px',
              fontFamily: 'var(--font-body)'
            }}
          >
            <div>
              <strong>Skill Tricks:</strong> <span style={{ color: 'var(--red)', fontWeight: 'bold' }}>{totalLearnedCount} / {maxTricksLimit}</span> (Cost: 2 SP each)
            </div>
            <div>
              <strong>Available SP:</strong> <span style={{ color: currentLevelRemainingSkillPoints < 2 ? 'var(--red)' : '#2e7d32', fontWeight: 'bold' }}>{currentLevelRemainingSkillPoints} SP</span>
            </div>
          </div>

          {/* Tricks List */}
          <div
            style={{
              flex: 1,
              maxHeight: '380px',
              overflowY: 'auto',
              border: '1px solid var(--pb)',
              borderRadius: '3px',
              background: 'white',
              padding: '4px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}
          >
            {filteredTricks.length === 0 ? (
              <div style={{ padding: '20px', fontSize: '11px', fontStyle: 'italic', color: 'var(--inkl)', textAlign: 'center' }}>
                No skill tricks found matching your filter.
              </div>
            ) : (
              filteredTricks.map((trick) => {
                const trickKey = trick.key || trick.id || '';
                const isPrior = !!priorLearnedMap[trickKey];
                const isCurrent = currentLevelTricks.includes(trickKey);
                const { met, details } = CombatRules.checkSkillTrickPrerequisites(trickKey, draftPC);

                const categoryLabel = (({
                  movement: 'Movement',
                  interaction: 'Interaction',
                  mental: 'Mental',
                  manipulation: 'Manipulation'
                } as Record<string, string>)[trick.category]) || 'General';

                const hasEnoughSP = currentLevelRemainingSkillPoints >= 2;
                const canLearn = !isPrior && !isCurrent && met && !isLimitReached && hasEnoughSP;

                let borderStyle = '0.5px dashed rgba(140, 130, 120, 0.35)';
                let borderLeftStyle = '2.5px solid rgba(140, 130, 120, 0.4)';
                let bgStyle = 'rgba(0, 0, 0, 0.015)';
                let titleColor = 'var(--inkl)';
                let opacity = 0.48;

                if (isCurrent || isPrior) {
                  borderStyle = '0.5px solid rgba(50, 115, 55, 0.35)';
                  borderLeftStyle = '3.5px solid #2e7d32';
                  bgStyle = 'rgba(50, 115, 55, 0.06)';
                  titleColor = '#245e28';
                  opacity = 1;
                } else if (met) {
                  if (hasEnoughSP) {
                    borderStyle = '0.5px solid rgba(184, 134, 11, 0.4)';
                    borderLeftStyle = '3px solid #b8860b';
                    bgStyle = 'rgba(212, 175, 55, 0.07)';
                    titleColor = '#7d5f1a';
                    opacity = 1;
                  } else {
                    borderStyle = '0.5px solid rgba(139, 26, 26, 0.35)';
                    borderLeftStyle = '3px solid var(--red)';
                    bgStyle = 'rgba(139, 26, 26, 0.04)';
                    titleColor = 'var(--red)';
                    opacity = 0.9;
                  }
                }

                return (
                  <div
                    key={trick.key}
                    style={{
                      padding: '6px 8px',
                      borderRadius: '3px',
                      border: borderStyle,
                      borderLeft: borderLeftStyle,
                      background: bgStyle,
                      opacity,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                      boxSizing: 'border-box',
                      transition: 'all 0.15s'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontFamily: 'var(--font-title)', fontSize: '11px', fontWeight: 'bold', color: titleColor }}>
                          🎭 {trick.name}
                        </span>
                        <span style={{ fontSize: '7.5px', background: 'rgba(0,0,0,0.05)', color: met || isCurrent || isPrior ? 'var(--inkm)' : 'var(--inkl)', padding: '0 4px', borderRadius: '1px' }}>
                          {categoryLabel}
                        </span>
                      </div>

                      {/* Action / Status */}
                      <div>
                        {isPrior ? (
                          <span style={{ fontSize: '7.5px', color: '#245e28', fontWeight: 'bold', background: 'rgba(50, 115, 55, 0.12)', border: '0.5px solid rgba(50, 115, 55, 0.35)', padding: '1px 4px', borderRadius: '1.5px' }}>
                            ✓ Lvl {priorLearnedMap[trickKey]}
                          </span>
                        ) : isCurrent ? (
                          <button
                            type="button"
                            onClick={() => handleRemove(trickKey)}
                            className="xbtn"
                            style={{
                              fontSize: '8px',
                              padding: '2px 6px',
                              fontFamily: 'var(--font-title)',
                              background: 'rgba(139, 26, 26, 0.1)',
                              border: '1px solid rgba(139, 26, 26, 0.3)',
                              color: 'var(--red)',
                              cursor: 'pointer',
                              fontWeight: 'bold'
                            }}
                          >
                            ✕ Remove
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (!met) {
                                const unmetList = details.filter((d) => !d.met).map((d) => `• ${d.desc}`).join('<br/>');
                                showCustomAlert(
                                  "Prerequisites Missing",
                                  `<div style="text-align:left;">Prerequisites for <strong>${trick.name}</strong>:<br/><br/>${unmetList}</div>`,
                                  "Understood",
                                  "🔒"
                                );
                              } else {
                                handleLearn(trickKey);
                              }
                            }}
                            className="btn"
                            disabled={!canLearn && met}
                            style={{
                              fontSize: '8.5px',
                              padding: '2px 8px',
                              fontFamily: 'var(--font-title)',
                              background: met ? (hasEnoughSP ? 'rgba(212, 175, 55, 0.15)' : 'rgba(139, 26, 26, 0.08)') : 'transparent',
                              border: `1px solid ${met ? (hasEnoughSP ? 'rgba(184, 134, 11, 0.4)' : 'rgba(139, 26, 26, 0.25)') : 'rgba(0,0,0,0.12)'}`,
                              color: met ? (hasEnoughSP ? '#7d5f1a' : 'var(--red)') : 'var(--inkl)',
                              fontWeight: 'bold',
                              cursor: !met ? 'help' : (canLearn ? 'pointer' : 'not-allowed')
                            }}
                            title={!met ? "Prerequisites missing (click to inspect)" : (canLearn ? "Learn for 2 SP" : "Cannot learn (Need 2 SP or Limit reached)")}
                          >
                            {!met ? '🔒 Locked' : (hasEnoughSP ? '+ Learn (2 SP)' : 'Need 2 SP')}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Prerequisites inline list */}
                    {details.length > 0 && (
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '8px' }}>
                        {details.map((d, idx: number) => (
                          <span
                            key={idx}
                            style={{
                              color: d.met ? '#2e7d32' : 'var(--red)',
                              fontWeight: d.met ? 'normal' : 'bold'
                            }}
                          >
                            {d.met ? '✓' : '✗'} {d.desc}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Benefit description */}
                    <div style={{ fontSize: '9px', color: 'var(--inkm)', fontFamily: 'var(--font-body)', lineHeight: 1.25 }}>
                      {trick.benefit || trick.description}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
};
