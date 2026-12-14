/**
 * @module    WizardFeatRow
 * @summary   Individual feat row in the Wizard Feats tab showing eligibility state, tree indentation, badges, and prerequisites.
 * @exports   WizardFeatRow
 * @reads     feat, depth, currentConfig, currentDraft, activeFeatSlot, expandedParents
 * @stateOps  Calls onSelectFeat / onDeselectFeat / onToggleParent
 * @depends   feats-data, constants, skillFeatsHelper
 * @notHere   Feat filtering & option selection banner -> FeatsTabContent.tsx, FeatOptionBanner.tsx
 */

import React from 'react';
import { checkFeatPrerequisites, CombatFeats } from '@core/data/feats-data.js';
import { translatePrereq } from './constants';
import { isTotemFeat } from '../feats/skillFeatsHelper';
import type { FeatDefinition } from '../../../types/combat';
import type { LevelConfigDraft, LevelConfigFeatEntry } from '../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from './helpers';
import type { FeatSlotDefinition } from './helpers.feats';

interface WizardFeatRowProps {
  feat: FeatDefinition;
  depth: number;
  currentConfig: LevelConfigDraft;
  currentDraft: DraftPCState | null;
  featSelectSlotIndex: number | null;
  activeFeatSlot: FeatSlotDefinition | null;
  currentSlotFeatId: string | null;
  currentSlotOption: string;
  reqFeats: string[];
  classGrantedFeatIds: Set<string>;
  expandedParents: Set<string>;
  totemKey?: string;
  totemName: string;
  onToggleParent: (featId: string, e: React.MouseEvent) => void;
  onSelectFeat: (featId: string) => void;
  onDeselectFeat: () => void;
}

export const WizardFeatRow: React.FC<WizardFeatRowProps> = ({
  feat,
  depth,
  currentConfig,
  currentDraft,
  featSelectSlotIndex,
  activeFeatSlot,
  currentSlotFeatId,
  currentSlotOption,
  reqFeats,
  classGrantedFeatIds,
  expandedParents,
  totemKey,
  totemName,
  onToggleParent,
  onSelectFeat,
  onDeselectFeat,
}) => {
  const prereqsResult = currentDraft?.draftPC ? checkFeatPrerequisites(feat.id, currentDraft.draftPC) : { met: true, unmetDescs: [] };
  const isAlreadySelected = Array.isArray(currentConfig?.feats)
    ? currentConfig.feats.some((f: LevelConfigFeatEntry, i: number) => {
        if (i === featSelectSlotIndex) return false;
        const fid = typeof f === 'object' && f !== null ? f.id : f;
        const fOpt = typeof f === 'object' && f !== null ? f.option : (Array.isArray(currentConfig?.featOptions) ? currentConfig.featOptions[i] : currentConfig?.featOptions?.[i]);
        if (fid === 'skill_focus' && feat.id === 'skill_focus') {
          return fOpt && fOpt === currentSlotOption;
        }
        return fid === feat.id;
      })
    : false;
  const isAlreadyLearned = Array.isArray(currentDraft?.featsList)
    ? currentDraft.featsList.some((f: string) => {
        if (f === 'skill_focus' && feat.id === 'skill_focus') {
          return false;
        }
        return f === feat.id;
      })
    : false;
  const isSelectedInThisSlot = featSelectSlotIndex !== null && currentSlotFeatId === feat.id;
  const isSlotCompatible = (!activeFeatSlot?.allowedCategories || activeFeatSlot.allowedCategories.includes(feat.category)) &&
    (!activeFeatSlot?.allowedFeats || activeFeatSlot.allowedFeats.includes(feat.id));
  const isEligible = prereqsResult.met && !isAlreadyLearned && !isAlreadySelected && isSlotCompatible;
  const isTargetFeat = reqFeats.includes(feat.id);

  const childCount = Object.keys(CombatFeats.REGISTRY).filter(childId => CombatFeats.REGISTRY[childId].parent === feat.id).length;
  const hasChildren = childCount > 0;
  const isExpanded = expandedParents.has(feat.id);
  const parentFeatDef = feat.parent ? CombatFeats.REGISTRY[feat.parent] : null;
  const parentName = parentFeatDef ? (parentFeatDef.name) : feat.parent;

  let borderStyle = '0.5px dashed rgba(140, 130, 120, 0.35)';
  let borderLeftStyle = '2.5px solid rgba(140, 130, 120, 0.4)';
  let backgroundStyle = 'rgba(0, 0, 0, 0.015)';
  let titleColor = 'var(--inkl)';
  let rowOpacity = 0.48;

  if (isAlreadyLearned || isAlreadySelected || isSelectedInThisSlot) {
    borderStyle = '0.5px solid rgba(50, 115, 55, 0.35)';
    borderLeftStyle = '3.5px solid #2e7d32';
    backgroundStyle = 'rgba(50, 115, 55, 0.06)';
    titleColor = '#245e28';
    rowOpacity = 1;
  } else if (isEligible) {
    borderStyle = '0.5px solid rgba(184, 134, 11, 0.4)';
    borderLeftStyle = '3px solid #b8860b';
    backgroundStyle = 'rgba(212, 175, 55, 0.07)';
    titleColor = '#7d5f1a';
    rowOpacity = 1;
  }

  const categoryEn = (({ combat: 'Combat', metamagic: 'Metamagic', item_creation: 'Creation', general: 'General' } as Record<string, string>)[feat.category]) || 'General';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        marginBottom: '3px',
        marginLeft: depth > 0 ? `${depth * 14}px` : '0px',
        position: 'relative'
      }}
    >
      {depth > 0 && (
        <div
          style={{
            position: 'absolute',
            left: '-10px',
            top: '11px',
            width: '8px',
            height: '8px',
            borderLeft: '1.5px solid rgba(124, 90, 43, 0.45)',
            borderBottom: '1.5px solid rgba(124, 90, 43, 0.45)',
            borderBottomLeftRadius: '2px',
            pointerEvents: 'none'
          }}
        />
      )}

      <div
        className="comp-feat-row"
        onClick={() => {
          if (isEligible) {
            onSelectFeat(feat.id);
          } else if (isSelectedInThisSlot) {
            onDeselectFeat();
          }
        }}
        style={{
          padding: '5px 7px',
          borderRadius: '3px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '6px',
          minWidth: 0,
          boxSizing: 'border-box',
          transition: 'all 0.15s ease',
          cursor: isEligible || isSelectedInThisSlot ? 'pointer' : 'not-allowed',
          background: backgroundStyle,
          border: borderStyle,
          borderLeft: borderLeftStyle,
          opacity: rowOpacity
        }}
        onMouseEnter={(e) => {
          if (isEligible || isSelectedInThisSlot) {
            e.currentTarget.style.filter = 'brightness(0.97)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.filter = 'none';
        }}
      >
        <span
          onClick={hasChildren ? (e) => onToggleParent(feat.id, e) : undefined}
          style={{
            fontSize: '9.5px',
            color: 'var(--inkm)',
            cursor: hasChildren ? 'pointer' : 'default',
            userSelect: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '14px',
            height: '14px',
            flexShrink: 0,
            lineHeight: 1,
            marginTop: '1px'
          }}
          title={hasChildren ? (isExpanded ? "Collapse sub-feats" : "Expand sub-feats") : undefined}
        >
          {hasChildren ? (isExpanded ? '▾' : '▸') : (depth > 0 ? '•' : null)}
        </span>

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minWidth: 0, gap: '4px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
              <strong style={{ fontFamily: 'var(--font-title)', fontSize: '11px', color: titleColor, whiteSpace: 'nowrap' }}>
                {feat.name || feat.id}
              </strong>
              {totemKey && isTotemFeat(feat, totemKey) && (
                <span
                  style={{
                    fontSize: '7.5px',
                    padding: '1px 4px',
                    borderRadius: '2px',
                    background: 'rgba(139, 26, 26, 0.08)',
                    border: '0.5px solid rgba(139, 26, 26, 0.3)',
                    color: '#8b1a1a',
                    fontWeight: 'bold',
                    whiteSpace: 'nowrap'
                  }}
                  title={`Totem Skill Feat (${totemName})`}
                >
                  Totem Skill
                </span>
              )}
              {isTargetFeat && (
                <span
                  data-testid={`feat-target-badge-${feat.id}`}
                  style={{
                    fontSize: '8px',
                    padding: '1px 5px',
                    borderRadius: '3px',
                    background: isAlreadyLearned || isAlreadySelected ? 'rgba(76, 175, 80, 0.2)' : '#ffe082',
                    color: isAlreadyLearned || isAlreadySelected ? '#2e7d32' : '#795548',
                    fontWeight: 'bold',
                    whiteSpace: 'nowrap'
                  }}
                >
                  ★ Target Class
                </span>
              )}
              {feat.parent && (
                <span style={{ fontSize: '7.5px', color: '#8b6934', background: 'rgba(139, 105, 52, 0.08)', padding: '0 3px', borderRadius: '1px', border: '0.5px solid rgba(139, 105, 52, 0.2)', whiteSpace: 'nowrap', flexShrink: 0 }} title={`Prerequisite / Parent Feat: ${parentName}`}>
                  ↳ {parentName}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '3px', alignItems: 'center', flexShrink: 0 }}>
              {classGrantedFeatIds.has(feat.id) ? (
                <span style={{ fontSize: '7.5px', color: '#1b5e20', fontWeight: 'bold', background: 'rgba(76, 175, 80, 0.22)', border: '0.5px solid #2e7d32', padding: '1px 4px', borderRadius: '1.5px' }}>🛡️ Class Feature</span>
              ) : isAlreadyLearned ? (
                <span style={{ fontSize: '7.5px', color: '#245e28', fontWeight: 'bold', background: 'rgba(50, 115, 55, 0.12)', border: '0.5px solid rgba(50, 115, 55, 0.35)', padding: '1px 4px', borderRadius: '1.5px' }}>✓ Learned</span>
              ) : isAlreadySelected ? (
                <span style={{ fontSize: '7.5px', color: '#245e28', fontWeight: 'bold', background: 'rgba(50, 115, 55, 0.2)', border: '0.5px solid rgba(50, 115, 55, 0.5)', padding: '1px 4px', borderRadius: '1.5px' }}>✓ Selected</span>
              ) : isEligible ? (
                <span style={{ fontSize: '7.5px', color: '#7d5f1a', fontWeight: 'bold', background: 'rgba(212, 175, 55, 0.15)', border: '0.5px solid rgba(184, 134, 11, 0.4)', padding: '1px 4px', borderRadius: '1.5px' }}>Available</span>
              ) : (
                <span style={{ fontSize: '7.5px', color: '#7a7065', fontWeight: 'bold', background: 'rgba(0, 0, 0, 0.04)', border: '0.5px solid rgba(0, 0, 0, 0.12)', padding: '1px 3px', borderRadius: '1.5px' }}>🔒 Locked</span>
              )}
              <span style={{ fontSize: '7px', color: 'var(--inkm)', background: 'rgba(0,0,0,0.05)', padding: '0 3px', borderRadius: '1px', whiteSpace: 'nowrap' }}>{categoryEn}</span>
            </div>
          </div>

          <div style={{ fontFamily: 'var(--font-body)', fontSize: '10px', color: isEligible || isAlreadyLearned || isAlreadySelected ? 'var(--inkm)' : 'var(--inkl)', lineHeight: 1.3, marginTop: '2px' }}>
            {feat.benefit || (typeof feat.description === 'string' ? feat.description : '')}
          </div>

          {feat.prereqs && feat.prereqs.length > 0 && (
            <div style={{ fontSize: '8.5px', marginTop: '2px', borderTop: '0.5px dashed rgba(200, 169, 110, 0.25)', paddingTop: '2px' }}>
              <span style={{ color: prereqsResult.met ? '#2e7d32' : 'var(--red)', fontWeight: 'bold' }}>Prerequisites:</span>{' '}
              {prereqsResult.unmetDescs && prereqsResult.unmetDescs.length > 0 ? (
                <span style={{ color: 'var(--red)', fontStyle: 'italic' }}>
                  Not met: {prereqsResult.unmetDescs.map(translatePrereq).join(', ')}
                </span>
              ) : (
                <span style={{ color: '#2e7d32', fontStyle: 'italic' }}>Met</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
