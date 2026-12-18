import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { CombatState } from '@core/state.js';
import { showCustomAlert } from '@core/ui/components/dialogs.js';
import { ClassACFSelector } from './ClassACFSelector';
import type { Combatant, DailyAbility } from '../../../types/combat';
import { getErrorMessage } from '../../../utils/errorUtils';
import { logger } from '../../../utils/logger.ts';

interface DruidFeaturesCardProps {
  pc: Combatant;
  level: number;
}

export const DruidFeaturesCard: React.FC<DruidFeaturesCardProps> = ({ pc, level }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [wildshapeRulesOpen, setWildshapeRulesOpen] = useState(false);
  const [showSelectModal, setShowSelectModal] = useState(false);

  const defaultWildMax = level >= 5 ? (level >= 18 ? 6 : (level >= 14 ? 5 : (level >= 10 ? 4 : (level >= 7 ? 3 : (level >= 6 ? 2 : 1))))) : 0;
  const wildAbility = pc.dailyAbilities?.find((a: DailyAbility) => a.name === "Tiergestalt" || a.name === "Wild Shape" || a.name?.includes("Wild Shape") || a.name?.includes("Tiergestalt"));
  const maxUses = wildAbility ? (parseInt(String(wildAbility.max ?? 0), 10) || 0) : defaultWildMax;
  const usedUses = wildAbility ? (parseInt(String(wildAbility.used ?? 0), 10) || 0) : 0;
  const remaining = Math.max(0, maxUses - usedUses);

  let sizeText = 'No Wild Shape (starts at level 5)';
  if (level >= 15) sizeText = 'Tiny, Small, Medium, Large, Huge';
  else if (level >= 11) sizeText = 'Tiny, Small, Medium, Large';
  else if (level >= 8) sizeText = 'Small, Medium, Large';
  else if (level >= 5) sizeText = 'Small, Medium';

  const handleBubbleClick = (idx: number) => {
    CombatState.updatePCBatch((activePC: Combatant) => {
      if (!Array.isArray(activePC.dailyAbilities)) {
        activePC.dailyAbilities = [];
      }
      let ability = activePC.dailyAbilities.find((a: DailyAbility) => a.name === "Tiergestalt" || a.name === "Wild Shape" || a.name?.includes("Wild Shape") || a.name?.includes("Tiergestalt"));
      if (!ability) {
        ability = { name: "Wild Shape", max: defaultWildMax, used: 0 };
        activePC.dailyAbilities.push(ability);
      }
      const used = Number(ability.used) || 0;
      if (idx <= used) {
        ability.used = Math.max(0, idx - 1);
      } else {
        ability.used = Math.min(ability.max, idx);
      }
    });
  };

  const handleRevertShape = () => {
    try {
      CombatState.updatePCBatch((activePC: Combatant) => {
        activePC.exitShape?.();
      });
    } catch (err: unknown) {
      logger.error("Error in exitShape:", err);
      showCustomAlert("Wild Shape", "Error exiting Wild Shape: " + getErrorMessage(err), "OK", "⚠️");
    }
  };

  const handleSelectShape = (shape: string) => {
    try {
      CombatState.updatePCBatch((pcToUpdate: Combatant) => {
        if (!Array.isArray(pcToUpdate.dailyAbilities)) {
          pcToUpdate.dailyAbilities = [];
        }
        let innerWild = pcToUpdate.dailyAbilities.find((a: DailyAbility) => a.name === "Tiergestalt" || a.name === "Wild Shape" || a.name?.includes("Wild Shape") || a.name?.includes("Tiergestalt"));
        if (!innerWild) {
          innerWild = { name: "Wild Shape", max: defaultWildMax, used: 0 };
          pcToUpdate.dailyAbilities.push(innerWild);
        }
        const used = parseInt(String(innerWild.used ?? 0), 10) || 0;
        const max = parseInt(String(innerWild.max ?? 0), 10) || 0;
        if (used < max) {
          innerWild.used = used + 1;
          pcToUpdate.enterShape?.(shape);
        } else {
          throw new Error("No Wild Shape uses remaining!");
        }
      });
      setShowSelectModal(false);
    } catch (err: unknown) {
      logger.error("Error in shape selection:", err);
      showCustomAlert("Wild Shape", "Error transforming: " + getErrorMessage(err), "OK", "⚠️");
    }
  };

  const renderActiveShapeSection = () => {
    if (pc.activeShape !== "none") {
      let shapeLabel = 'Unknown';
      if (pc.activeShape === 'wolf') shapeLabel = 'Wolf';
      if (pc.activeShape === 'leopard') shapeLabel = 'Leopard';
      if (pc.activeShape === 'bear') shapeLabel = 'Brown Bear';

      return (
        <div style={{ background: 'rgba(139, 26, 26, 0.08)', border: '0.5px solid var(--red)', borderRadius: '2px', padding: '4px 6px', fontSize: '8px', color: 'var(--red)', textAlign: 'center', fontWeight: 'bold', marginBottom: '4px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span>🐾 Active in {shapeLabel} form!</span>
          <button 
            onClick={handleRevertShape}
            className="btn revert-shape-btn" 
            style={{ fontFamily: 'var(--font-title)', fontSize: '9px', padding: '4px 10px', width: '100%', cursor: 'pointer', borderRadius: '2px', background: 'rgba(139, 26, 26, 0.2)', border: '1px solid var(--red)', color: 'var(--red)', fontWeight: 'bold' }}
          >
            🔴 Exit {shapeLabel} form
          </button>
        </div>
      );
    }

    return (
      <button 
        onClick={() => setShowSelectModal(true)}
        disabled={remaining <= 0}
        className="btn show-transform-dialog-btn" 
        style={{
          fontFamily: 'var(--font-title)',
          fontSize: '9px',
          padding: '4px 10px',
          width: '100%',
          cursor: remaining <= 0 ? 'not-allowed' : 'pointer',
          borderRadius: '2px',
          background: remaining <= 0 ? 'rgba(0,0,0,0.05)' : 'rgba(46, 125, 50, 0.1)',
          border: `1px solid ${remaining <= 0 ? 'rgba(200, 169, 110, 0.15)' : 'rgba(46, 125, 50, 0.4)'}`,
          color: remaining <= 0 ? 'var(--inkl)' : '#2e7d32',
          fontWeight: 'bold',
          textShadow: remaining <= 0 ? 'none' : '0 0 4px rgba(46, 125, 50, 0.2)',
          transition: 'background-color 0.15s'
        }}
      >
        🐾 Wild Shape
      </button>
    );
  };

  return (
    <div className={`class-card ${isExpanded ? 'expanded' : ''}`} style={{ border: '0.5px solid var(--pb)', borderRadius: '3px', marginBottom: '5px', background: 'rgba(200, 169, 110, 0.03)', width: '100%' }}>
      <div 
        className="class-card-hdr" 
        onClick={() => setIsExpanded(!isExpanded)}
        style={{ background: 'rgba(200, 169, 110, 0.1)', padding: '5px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--font-title)', fontSize: '9px', fontWeight: 'bold', color: 'var(--red)', cursor: 'pointer', userSelect: 'none' }}
      >
        <span>🎭 Druid (Level {level})</span>
        <span style={{ fontSize: '8px', color: 'var(--inkl)', transition: 'transform 0.2s ease' }}>{isExpanded ? '▲' : '▼'}</span>
      </div>
      {isExpanded && (
        <div className="class-card-body" style={{ display: 'flex', padding: '6px', alignItems: 'start', width: '100%', borderTop: '0.5px solid rgba(200, 169, 110, 0.2)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
          {/* Active ACF Highlights */}
          {Array.isArray(pc.acfs) && pc.acfs.includes('druid_spontaneous_rejuvenation') && (
            <div style={{ background: 'rgba(139, 26, 26, 0.08)', border: '0.5px solid var(--red)', borderRadius: '2px', padding: '4px', fontSize: '7.5px', color: 'var(--red)', lineHeight: 1.25, marginTop: '2px' }}>
              <strong>⚡ Spontaneous Rejuvenation (Active):</strong> Replaces Spontaneous Summon Nature's Ally. Sacrifice a prepared spell to grant all allies within 30 ft Fast Healing equal to spell level for 3 rounds.
            </div>
          )}

          {Array.isArray(pc.acfs) && pc.acfs.includes('druid_shapeshift') ? (
            <div style={{ background: 'rgba(46, 125, 50, 0.08)', border: '0.5px solid rgba(46, 125, 50, 0.4)', borderRadius: '2px', padding: '5px 7px', fontSize: '7.5px', color: '#2e7d32', lineHeight: 1.3, marginTop: '2px' }}>
              <strong style={{ fontSize: '8px' }}>⚡ Shapeshift (Replaces Wild Shape & Animal Companion):</strong><br />
              Change form as a <strong>Swift Action</strong> at will (no daily limit).<br />
              <span style={{ color: 'var(--ink)' }}>
                • <strong>Predator Form (Lvl 1+):</strong> +4 STR, +4 Reflex, Bite 1d6.<br />
                {level >= 7 && <>• <strong>Aerial Form (Lvl 7+):</strong> Fly 60 ft (good), +2 STR, +2 Reflex, Talon 1d6.<br /></>}
                {level >= 9 && <>• <strong>Ferocious Form (Lvl 9+):</strong> +8 STR, +4 Fort, Claws 1d8 / Bite 1d6.<br /></>}
                {level >= 12 && <>• <strong>Forest Avenger (Lvl 12+):</strong> +12 STR, +4 Fort, +4 AC, Slam 1d10.<br /></>}
                {level >= 16 && <>• <strong>Elemental Form (Lvl 16+):</strong> +16 STR, +4 AC, Fly/Burrow/Swim 40 ft, Elemental Immunities.</>}
              </span>
            </div>
          ) : maxUses > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
              <div style={{ display: 'flex', flexDirection: 'column', borderBottom: '0.5px dashed rgba(200,169,110,0.15)', paddingBottom: '4px', marginBottom: '2px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '8px', paddingTop: '1px', marginBottom: '2px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span><strong>Wild Shape:</strong></span>
                    <button 
                      onClick={() => setWildshapeRulesOpen(!wildshapeRulesOpen)}
                      className="btn btn-toggle-rules-wildshape" 
                      style={{ fontSize: '8px', padding: '2px 5px', borderRadius: '2px', cursor: 'pointer', background: 'rgba(200, 169, 110, 0.08)', border: '0.5px solid var(--pb)', color: 'var(--inkm)', fontFamily: 'var(--font-title)', fontWeight: 'bold', height: '15px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }} 
                      title="Show rules"
                    >
                      📖 {wildshapeRulesOpen ? '▲' : '▼'}
                    </button>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                    <div style={{ display: 'flex' }}>
                      {Array.from({ length: maxUses }).map((_, i) => {
                        const bubbleIdx = i + 1;
                        const spent = bubbleIdx <= usedUses;
                        return (
                          <span 
                            key={bubbleIdx}
                            onClick={() => handleBubbleClick(bubbleIdx)}
                            className={`druid-wild-bubble use-icon use-icon-wild ${spent ? 'used' : ''}`} 
                            style={{ cursor: 'pointer' }}
                            title={spent ? 'Used' : 'Available'}
                          >
                            🐾
                          </span>
                        );
                      })}
                    </div>
                    <span>({remaining})</span>
                  </div>
                </div>
                {wildshapeRulesOpen && (
                  <div className="wildshape-rules-box" style={{ background: 'rgba(0, 0, 0, 0.02)', border: '0.5px solid rgba(200, 169, 110, 0.25)', borderRadius: '2px', padding: '4px', fontSize: '7.5px', color: 'var(--inkm)', lineHeight: 1.25, marginTop: '3px', fontFamily: 'var(--font-body)', marginBottom: '3px' }}>
                    <strong style={{ color: 'var(--red)', fontFamily: 'var(--font-title)' }}>Wild Shape:</strong><br />
                    Starting at level 5, the druid can take the form of an animal.<br />
                    • <strong>Effect (3.5e RAW):</strong> Physical attributes (STR, DEX, CON) are replaced by those of the form. Mental attributes (INT, WIS, CHA) remain unchanged. Caster receives the natural armor of the form.<br />
                    • <strong>Equipment:</strong> Armor and shields merge with the body and lose their function.
                  </div>
                )}
              </div>
              
              {renderActiveShapeSection()}

              <div style={{ background: 'rgba(200, 169, 110, 0.1)', border: '0.5px solid var(--pb)', borderRadius: '2px', padding: '3px', fontSize: '7.5px', color: 'var(--red)', lineHeight: 1.3, marginTop: '3px', marginBottom: '3px' }}>
                • <strong>Sizes:</strong> {sizeText}<br />
                {level >= 12 && <>• <strong>Plant Shape active!</strong><br /></>}
                {level >= 15 && <>• <strong>Elemental Shape (Huge)!</strong></>}
              </div>
              
              <div style={{ fontSize: '6.8px', border: '0.5px solid rgba(200, 169, 110, 0.2)', padding: '4px', borderRadius: '2px', lineHeight: 1.3, background: 'rgba(255,255,255,0.3)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <strong style={{ color: 'var(--red)', fontFamily: 'var(--font-title)' }}>Beast Forms (Reference):</strong>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '0.5px dashed rgba(200, 169, 110, 0.15)', paddingBottom: '2px' }}>
                  <span>🐾 <strong>Wolf:</strong> STR 13, DEX 15, CON 15 | Bite 1d6+1</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '0.5px dashed rgba(200, 169, 110, 0.15)', paddingBottom: '2px' }}>
                  <span>🐾 <strong>Leopard:</strong> STR 16, DEX 19, CON 15 | Bite 1d6+3</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>🐾 <strong>Brown Bear:</strong> STR 27, DEX 13, CON 19 | Claw 1d8+8</span>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: '7.5px', color: 'var(--inkl)', fontStyle: 'italic', textAlign: 'center', padding: '10px 0' }}>
              Wild Shape is unlocked at level 5.
            </div>
          )}

          <ClassACFSelector pc={pc} classKey="druid" level={level} />
        </div>
      </div>
      )}

      {/* Wild Shape Select Modal */}
      {showSelectModal && typeof document !== 'undefined' && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(18, 11, 5, 0.55)', backdropFilter: 'blur(2px)', zIndex: 2500, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="custom-alert-box" style={{
            background: 'var(--p)',
            border: '2px solid var(--pb)',
            borderRadius: '4px',
            padding: '14px 18px',
            width: '270px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5), inset 0 0 15px rgba(200,169,110,0.08)',
            fontFamily: 'var(--font-title)',
            position: 'relative',
          }}>
            <div style={{ position: 'absolute', inset: '3px', border: '0.5px dashed rgba(200, 169, 110, 0.3)', pointerEvents: 'none', borderRadius: '2px' }}></div>
            
            <div style={{ fontSize: '13px', color: 'var(--red)', fontWeight: 'bold', textAlign: 'center', marginBottom: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
              🐾 Select Wild Shape Form
            </div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: '9px', color: 'var(--inkl)', textAlign: 'center', margin: '0 auto 6px', display: 'block' }}>
              Cost: 1 daily use ({remaining} remaining)
            </div>
            <hr style={{ border: 'none', borderTop: '0.5px solid rgba(200, 169, 110, 0.3)', margin: '3px 0 8px' }} />
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginBottom: '10px' }}>
              {/* WOLF */}
              <div 
                onClick={() => handleSelectShape('wolf')}
                className="beast-card" 
                style={{
                  background: 'rgba(200, 169, 110, 0.05)',
                  border: '1px solid var(--pb)',
                  borderRadius: '3px',
                  padding: '5px 7px',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: '9.5px', color: 'var(--red)', fontWeight: 'bold', display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>🐺 Wolf</span>
                  <span style={{ fontSize: '7.5px', background: 'rgba(46, 125, 50, 0.1)', color: '#2e7d32', border: '0.5px solid rgba(46, 125, 50, 0.3)', borderRadius: '2px', padding: '0 3px' }}>Level 5+</span>
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '7.5px', color: 'var(--ink)', lineHeight: 1.2, marginTop: '1px' }}>
                  • STR 13, DEX 15, CON 15 | AC: 14<br />
                  • Bite +3 (1d6+1 + Trip)
                </div>
              </div>

              {/* LEOPARD */}
              <div 
                onClick={() => handleSelectShape('leopard')}
                className="beast-card" 
                style={{
                  background: 'rgba(200, 169, 110, 0.05)',
                  border: '1px solid var(--pb)',
                  borderRadius: '3px',
                  padding: '5px 7px',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: '9.5px', color: 'var(--red)', fontWeight: 'bold', display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>🐆 Leopard</span>
                  <span style={{ fontSize: '7.5px', background: 'rgba(46, 125, 50, 0.1)', color: '#2e7d32', border: '0.5px solid rgba(46, 125, 50, 0.3)', borderRadius: '2px', padding: '0 3px' }}>Level 6+</span>
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '7.5px', color: 'var(--ink)', lineHeight: 1.2, marginTop: '1px' }}>
                  • STR 16, DEX 19, CON 15 | AC: 15<br />
                  • Bite +6 (1d6+3) & 2 Claws +1 (1d3+1)
                </div>
              </div>

              {/* BEAR */}
              {level >= 8 ? (
                <div 
                  onClick={() => handleSelectShape('bear')}
                  className="beast-card" 
                  style={{
                    background: 'rgba(200, 169, 110, 0.05)',
                    border: '1px solid var(--pb)',
                    borderRadius: '3px',
                    padding: '5px 7px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '9.5px', color: 'var(--red)', fontWeight: 'bold', display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>🐻 Brown Bear</span>
                    <span style={{ fontSize: '7.5px', background: 'rgba(46, 125, 50, 0.1)', color: '#2e7d32', border: '0.5px solid rgba(46, 125, 50, 0.3)', borderRadius: '2px', padding: '0 3px' }}>Level 8+</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: '7.5px', color: 'var(--ink)', lineHeight: 1.2, marginTop: '1px' }}>
                    • STR 27, DEX 13, CON 19 | AC: 15<br />
                    • 2 Claws +11 (1d8+8) & Bite +6 (2d6+4)
                  </div>
                </div>
              ) : (
                <div 
                  className="beast-card locked" 
                  style={{
                    background: 'rgba(0,0,0,0.02)',
                    border: '1px solid rgba(0,0,0,0.08)',
                    borderRadius: '3px',
                    padding: '5px 7px',
                    cursor: 'not-allowed',
                    opacity: 0.6
                  }}
                >
                  <div style={{ fontSize: '9.5px', color: 'var(--inkl)', fontWeight: 'bold', display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>🐻 Brown Bear</span>
                    <span style={{ fontSize: '7.5px', background: 'rgba(0,0,0,0.05)', color: 'var(--inkl)', border: '0.5px solid rgba(0,0,0,0.08)', borderRadius: '2px', padding: '0 3px' }}>Level 8+</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: '7.5px', color: 'var(--inkl)', lineHeight: 1.2, marginTop: '1px' }}>
                    • Requires Druid level 8.
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button 
                onClick={() => setShowSelectModal(false)}
                className="btn pc-cancel-btn" 
                style={{
                  fontFamily: 'var(--font-title)',
                  fontSize: '8px',
                  padding: '3px 14px',
                  cursor: 'pointer',
                  background: 'transparent',
                  border: '1px solid var(--pb)',
                  borderRadius: '2px',
                  color: 'var(--inkl)',
                  transition: 'background-color 0.15s',
                  outline: 'none',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
