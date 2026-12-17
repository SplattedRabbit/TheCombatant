/**
 * @module    MobileSpellView
 * @summary   Intentional Mobile Spell Companion root view for thumb-friendly tabletop spell tracking.
 * @exports   MobileSpellView
 * @reads     pc
 * @stateOps  triggerNewDaySpellReset
 * @depends   MobileCastTab, MobilePrepareTab, MobileSpellCompendiumTab, getCasterProfile, grimoireActions
 */

import React, { useEffect, useMemo, useState } from 'react';
import { getCasterProfile } from './mobileSpellUtils';
import { MobileCastTab } from './MobileCastTab';
import { MobilePrepareTab } from './MobilePrepareTab';
import { MobileSpellCompendiumTab } from './MobileSpellCompendiumTab';
import { MobileSpellDetailPage, type MobileSpellSelection } from './MobileSpellDetailPage';
import { triggerNewDaySpellReset } from '../player/spells/grimoire/grimoireActions';
import type { Combatant } from '../../types/combat';

export type MobileSpellTab = 'cast' | 'prepare' | 'spells';

interface MobileSpellViewProps {
  pc: Combatant;
  onExitMobile: () => void;
}

export const MobileSpellView: React.FC<MobileSpellViewProps> = ({ pc, onExitMobile }) => {
  const [activeTab, setActiveTab] = useState<MobileSpellTab>('cast');
  const [selectedSpell, setSelectedSpell] = useState<MobileSpellSelection | null>(null);
  const [, setTick] = useState(0);

  const profile = useMemo(() => getCasterProfile(pc), [pc]);

  useEffect(() => {
    document.body.classList.add('mobile-spell-mode');
    return () => {
      document.body.classList.remove('mobile-spell-mode');
    };
  }, []);

  const handleNewDay = () => {
    triggerNewDaySpellReset(pc, profile.hasPrepared, () => setTick((t) => t + 1));
  };

  return (
    <div className="mobile-spell-shell">
      {/* Minimal Sticky Header */}
      <header className="mobile-spell-header">
        <div className="mobile-spell-header-title">
          <div className="mobile-spell-header-name">{pc.name || 'Unnamed Caster'}</div>
          <div className="mobile-spell-header-sub">{profile.casterSummary}</div>
        </div>

        <div className="mobile-spell-header-actions">
          <button
            type="button"
            className="mobile-hdr-btn"
            onClick={handleNewDay}
            title="Restore spent spell slots and begin a new day"
          >
            🌅 Rest
          </button>
          <button
            type="button"
            className="mobile-hdr-btn"
            onClick={onExitMobile}
            title="Return to full character sheet"
          >
            🖥️ Full
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mobile-spell-body">
        {!profile.hasCasterClass ? (
          <div
            style={{
              textAlign: 'center',
              padding: '32px 16px',
              color: 'var(--inkm)',
              fontSize: '14px',
              lineHeight: 1.5,
            }}
          >
            <p style={{ marginBottom: '12px' }}>
              🔮 This character has no spellcasting classes.
            </p>
            <button type="button" className="mobile-hdr-btn" onClick={onExitMobile}>
              🖥️ Return to Full Sheet
            </button>
          </div>
        ) : selectedSpell ? (
          <MobileSpellDetailPage
            pc={pc}
            profile={profile}
            selection={selectedSpell}
            onBack={() => setSelectedSpell(null)}
          />
        ) : activeTab === 'cast' ? (
          <MobileCastTab
            pc={pc}
            profile={profile}
            onGoPrepare={() => setActiveTab('prepare')}
            onSelectSpell={setSelectedSpell}
          />
        ) : activeTab === 'prepare' ? (
          <MobilePrepareTab
            pc={pc}
            profile={profile}
            onOpenSpells={() => setActiveTab('spells')}
            onSelectSpell={setSelectedSpell}
          />
        ) : (
          <MobileSpellCompendiumTab
            pc={pc}
            profile={profile}
            onSelectSpell={setSelectedSpell}
          />
        )}
      </main>

      {/* Thumb-Zone Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Mobile Spell Navigation">
        <button
          type="button"
          className={`mobile-bottom-tab ${!selectedSpell && activeTab === 'cast' ? 'active' : ''}`}
          onClick={() => {
            setSelectedSpell(null);
            setActiveTab('cast');
          }}
        >
          <span>⚡</span>
          <span>Cast</span>
        </button>
        <button
          type="button"
          className={`mobile-bottom-tab ${!selectedSpell && activeTab === 'prepare' ? 'active' : ''}`}
          onClick={() => {
            setSelectedSpell(null);
            setActiveTab('prepare');
          }}
        >
          <span>📝</span>
          <span>{profile.hasPrepared ? 'Prepare' : 'Slots'}</span>
        </button>
        <button
          type="button"
          className={`mobile-bottom-tab ${!selectedSpell && activeTab === 'spells' ? 'active' : ''}`}
          onClick={() => {
            setSelectedSpell(null);
            setActiveTab('spells');
          }}
        >
          <span>📚</span>
          <span>Spells</span>
        </button>
      </nav>
    </div>
  );
};
