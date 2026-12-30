/**
 * @module    MobileSpellView
 * @summary   Intentional Mobile Spell Companion root view for thumb-friendly tabletop spell tracking.
 * @exports   MobileSpellView
 * @reads     pc
 * @stateOps  triggerNewDaySpellReset
 * @depends   MobileCastTab, MobilePrepareTab, MobileSpellCompendiumTab, getCasterProfile, grimoireActions
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCasterProfile } from './mobileSpellUtils';
import { MobileCastTab } from './MobileCastTab';
import { MobilePrepareTab } from './MobilePrepareTab';
import { MobileSpellCompendiumTab } from './MobileSpellCompendiumTab';
import { MobileSpellDetailPage, type MobileSpellSelection } from './MobileSpellDetailPage';
import { triggerNewDaySpellReset } from '../player/spells/grimoire/grimoireActions';
import { AlchemistComponentsPanel } from '../player/spells/alchemist/AlchemistComponentsPanel';
import { isAlchemistSavant } from '@core/rules.js';
import type { Combatant } from '../../types/combat';

export type MobileSpellTab = 'cast' | 'prepare' | 'spells' | 'reagents';

interface MobileSpellViewProps {
  pc: Combatant;
  onExitMobile: () => void;
  onOpenMobileLevelUp?: () => void;
}

export const MobileSpellView: React.FC<MobileSpellViewProps> = ({ pc, onExitMobile, onOpenMobileLevelUp }) => {
  const [activeTab, setActiveTab] = useState<MobileSpellTab>('cast');
  const [selectedSpell, setSelectedSpell] = useState<MobileSpellSelection | null>(null);
  const [, setTick] = useState(0);

  const savedScrollYRef = useRef(0);
  const hasHistoryEntryRef = useRef(false);
  const restoreScrollOnCloseRef = useRef(false);

  const profile = useMemo(() => getCasterProfile(pc), [pc]);
  const showReagentsTab = isAlchemistSavant(pc);

  useEffect(() => {
    document.body.classList.add('mobile-spell-mode');
    return () => {
      document.body.classList.remove('mobile-spell-mode');
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (hasHistoryEntryRef.current) {
        hasHistoryEntryRef.current = false;
        restoreScrollOnCloseRef.current = true;
        setSelectedSpell(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      hasHistoryEntryRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (selectedSpell) {
      window.scrollTo(0, 0);
      return;
    }

    if (restoreScrollOnCloseRef.current) {
      restoreScrollOnCloseRef.current = false;
      const targetY = savedScrollYRef.current;
      requestAnimationFrame(() => {
        window.scrollTo(0, targetY);
      });
    }
  }, [selectedSpell]);

  const handleOpenSpell = useCallback((selection: MobileSpellSelection) => {
    savedScrollYRef.current = window.scrollY || 0;
    if (!hasHistoryEntryRef.current) {
      window.history.pushState({ mobileSpellDetail: true }, '');
      hasHistoryEntryRef.current = true;
    }
    setSelectedSpell(selection);
  }, []);

  const handleCloseSpell = useCallback((restoreScroll = true) => {
    restoreScrollOnCloseRef.current = restoreScroll;
    if (hasHistoryEntryRef.current) {
      hasHistoryEntryRef.current = false;
      window.history.back();
    }
    setSelectedSpell(null);
  }, []);

  const handleSwitchTab = (nextTab: MobileSpellTab) => {
    if (selectedSpell) {
      handleCloseSpell(false);
    }
    setActiveTab(nextTab);
    window.scrollTo(0, 0);
  };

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
          {onOpenMobileLevelUp && (
            <button
              type="button"
              className="mobile-hdr-btn"
              onClick={onOpenMobileLevelUp}
              title="Open Mobile Level-Up Wizard"
            >
              ⬆️ Lvl
            </button>
          )}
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
            onBack={() => handleCloseSpell(true)}
          />
        ) : activeTab === 'cast' ? (
          <MobileCastTab
            pc={pc}
            profile={profile}
            onGoPrepare={() => handleSwitchTab('prepare')}
            onSelectSpell={handleOpenSpell}
          />
        ) : activeTab === 'prepare' ? (
          <MobilePrepareTab
            pc={pc}
            profile={profile}
            onOpenSpells={() => handleSwitchTab('spells')}
            onSelectSpell={handleOpenSpell}
          />
        ) : activeTab === 'reagents' && showReagentsTab ? (
          <div style={{ padding: '6px 4px' }}>
            <AlchemistComponentsPanel pc={pc} />
          </div>
        ) : (
          <MobileSpellCompendiumTab
            pc={pc}
            profile={profile}
            onSelectSpell={handleOpenSpell}
          />
        )}
      </main>

      {/* Thumb-Zone Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Mobile Spell Navigation">
        <button
          type="button"
          className={`mobile-bottom-tab ${!selectedSpell && activeTab === 'cast' ? 'active' : ''}`}
          onClick={() => handleSwitchTab('cast')}
        >
          <span>⚡</span>
          <span>Cast</span>
        </button>
        <button
          type="button"
          className={`mobile-bottom-tab ${!selectedSpell && activeTab === 'prepare' ? 'active' : ''}`}
          onClick={() => handleSwitchTab('prepare')}
        >
          <span>📝</span>
          <span>{profile.hasPrepared ? 'Prepare' : 'Slots'}</span>
        </button>
        <button
          type="button"
          className={`mobile-bottom-tab ${!selectedSpell && activeTab === 'spells' ? 'active' : ''}`}
          onClick={() => handleSwitchTab('spells')}
        >
          <span>📚</span>
          <span>Spells</span>
        </button>
        {showReagentsTab && (
          <button
            type="button"
            className={`mobile-bottom-tab ${!selectedSpell && activeTab === 'reagents' ? 'active' : ''}`}
            onClick={() => handleSwitchTab('reagents')}
          >
            <span>🧪</span>
            <span>Reagents</span>
          </button>
        )}
      </nav>
    </div>
  );
};
