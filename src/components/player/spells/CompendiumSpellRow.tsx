import React from 'react';
import type { SpellDefinition } from '../../../types/combat';

interface SpellDomainInfo {
  domainName: string;
  level: number;
}

interface WizardBudgetCheck {
  canAddSpell: (level: number) => { allowed: boolean; reason?: string };
}

interface CompendiumSpellRowProps {
  spell: SpellDefinition;
  spellId: string;
  isLearned: boolean;
  isCustom: boolean;
  isEligible: boolean;
  domains: SpellDomainInfo[];
  isPCDomain: boolean;
  quotaType?: string;
  wizBudget?: WizardBudgetCheck;
  onShowDetails: (spell: SpellDefinition) => void;
  onLearnSpell: (spellId: string) => void;
  onDeleteCustomSpell: (spellId: string) => void;
}

export const CompendiumSpellRow: React.FC<CompendiumSpellRowProps> = ({
  spell,
  spellId,
  isLearned,
  isCustom,
  isEligible,
  domains,
  isPCDomain,
  quotaType,
  wizBudget,
  onShowDetails,
  onLearnSpell,
  onDeleteCustomSpell,
}) => {
  const wizCheck = quotaType === 'wizard' && wizBudget
    ? wizBudget.canAddSpell(spell.level ?? 0)
    : { allowed: true };
  const isWizBlocked = !wizCheck.allowed;
  const blocked = !isEligible || isWizBlocked;

  return (
    <div
      className="compendium-spell-item"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(200, 169, 110, 0.08)',
        border: '0.5px solid rgba(200, 169, 110, 0.2)',
        borderRadius: '2px',
        padding: '2px 5px',
        fontSize: '9px',
        minHeight: '22px',
      }}
    >
      <div
        onClick={() => onShowDetails(spell)}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1px',
          cursor: 'pointer',
          flex: 1,
          minWidth: 0,
          marginRight: '6px',
          lineHeight: 1.25,
        }}
        title={spell.shortDesc ? `${spell.shortDesc} — Click for full spell rules` : 'Click for full spell rules'}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', minWidth: 0 }}>
          <span style={{ fontWeight: 600, color: 'var(--red)', fontFamily: 'var(--font-body)', fontSize: '9.5px', whiteSpace: 'nowrap' }}>
            📜 {spell.name}
          </span>
          <span style={{ fontSize: '8px', fontWeight: 'normal', color: 'var(--inkl)', fontStyle: 'italic', whiteSpace: 'nowrap' }}>
            [Level {spell.level} - {spell.school}]
          </span>
          {domains.length > 0 && (
            <span
              style={{
                fontSize: '7px',
                padding: '0.5px 3px',
                borderRadius: '2px',
                background: isPCDomain ? 'rgba(46, 125, 50, 0.12)' : 'rgba(139, 26, 26, 0.08)',
                border: `0.5px solid ${isPCDomain ? 'rgba(46, 125, 50, 0.35)' : 'rgba(139, 26, 26, 0.2)'}`,
                color: isPCDomain ? '#1b5e20' : '#8b1a1a',
                fontWeight: isPCDomain ? 'bold' : 'normal',
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
              }}
              title={domains.map((d) => `${d.domainName} ${d.level}`).join(', ')}
            >
              {isPCDomain ? '✓ ' : ''}Domain: {domains.map((d) => d.domainName).join(', ')}
            </span>
          )}
        </div>
        {spell.shortDesc && (
          <div
            style={{
              fontSize: '8px',
              color: 'var(--inkm)',
              fontStyle: 'italic',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {spell.shortDesc}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '2.5px', alignItems: 'center' }}>
        {isLearned ? (
          <span style={{ fontSize: '8px', color: '#1a5c1a', fontWeight: 'bold', padding: '1px 4px' }}>In Book ✓</span>
        ) : (
          <button
            onClick={() => !blocked && onLearnSpell(spellId)}
            className="btn learn-spell-btn"
            style={{
              fontSize: '7.5px',
              padding: '1px 4px',
              borderColor: blocked ? 'rgba(160, 140, 110, 0.3)' : '#c8a96e',
              color: blocked ? 'var(--inkl)' : '#c8a96e',
              opacity: blocked ? 0.5 : 1,
              fontWeight: 'bold',
              cursor: blocked ? 'not-allowed' : 'pointer',
            }}
            title={
              !isEligible ? 'Not on your class spell list'
              : isWizBlocked ? (wizCheck.reason || 'Spellbook budget reached')
              : 'Add to spellbook'
            }
            disabled={blocked}
          >
            + Book
          </button>
        )}
        {isCustom && (
          <button
            onClick={() => onDeleteCustomSpell(spellId)}
            className="btn delete-custom-spell-btn"
            style={{ fontSize: '8px', padding: '1px 3px', borderColor: 'transparent', color: 'var(--inkl)', cursor: 'pointer' }}
            title="Permanently delete this custom spell"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
};
