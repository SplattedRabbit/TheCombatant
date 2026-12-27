/**
 * @module    PlayerSheet
 * @summary   Player Character sheet component managing tab navigation, local states, and system options dropdown.
 * @exports   PlayerSheet
 * @reads     pc
 * @stateOps  CombatState.setRole, CombatState.clearActivePC, CombatState.loadSampleData
 * @depends   React, useCombatState, PCHeader, PCHealthGlobe, PCAttributes, PCOffenseTab, PCSkillsTab, PCDefenses, PCFeatsTab, PCMagicItemsTab, PCSpellsTab, PCFeaturesTab
 */

import React, { useState, useRef, useEffect } from 'react';
import { CombatState } from '@core/state.js';
import { CharacterService } from '../../services/character/CharacterService';
import type { Combatant } from '../../types/combat';
import { PCProvider } from '../../context/PCContext';
import { PCHeader } from './header/PCHeader';
import { PCHealthGlobe } from './attributes/PCHealthGlobe';
import { PCAttributes } from './attributes/PCAttributes';
import { PCOffenseTab } from './offense/PCOffenseTab';
import { PCSkillsTab } from './skills/PCSkillsTab';
import { PCDefenses } from './defenses/PCDefenses';
import { PCFeatsTab } from './feats/PCFeatsTab';
import { PCMagicItemsTab } from './armory/PCMagicItemsTab';
import { BaseCard } from '../shared/BaseCard';
import { PCSpellsTab } from './spells/PCSpellsTab';
import { realtimeManager } from '../../services/network/RealtimeManager.ts';
import { PCFeaturesTab } from './features/PCFeaturesTab';
import { LevelUpDialog } from './levelup/LevelUpDialog';
import { PrintableCharacterSheetModal } from './print/PrintableCharacterSheetModal';
import { RulebookSelectionModal } from '../dialogs/RulebookSelectionModal';
import { useRulebooks } from '../../context/RulebookContext';
import { showCustomConfirm, showCustomAlert, showCustomPrompt, showSampleChoiceDialog } from '@core/ui/components/dialogs.js';
import { logger } from '../../utils/logger';
import { getErrorMessage } from '../../utils/errorUtils';

interface PlayerSheetProps {
  pc: Combatant;
  onEnterMobileSpells?: () => void;
  onEnterMobileLevelUp?: () => void;
}

type TabType = 'overview' | 'skills' | 'feats' | 'offense' | 'magicitems' | 'spells' | 'features';

export const PlayerSheet: React.FC<PlayerSheetProps> = ({ pc, onEnterMobileSpells, onEnterMobileLevelUp }) => {
  const { allowedSources, saveAllowedSources } = useRulebooks();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isSystemOpen, setIsSystemOpen] = useState(false);
  const [isLevelUpOpen, setIsLevelUpOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isRulebooksOpen, setIsRulebooksOpen] = useState(false);
  const systemBtnRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const casterClasses = ['wizard', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'bard'];
  const hasCasterClass = Array.isArray(pc.classes) && pc.classes.some((c) => casterClasses.includes(c.classType || ''));

  const handleSwapRole = () => {
    setIsSystemOpen(false);
    realtimeManager.leaveCampaign();
    CombatState.updateSession(false, 'choice', '');
    CombatState.setRole('choice');
  };

  const handlePrint = () => {
    setIsSystemOpen(false);
    setIsPrintModalOpen(true);
  };

  const handleExport = () => {
    setIsSystemOpen(false);
    const encounterName = pc.name.trim() || 'character';
    const safeName = encounterName.replace(/[^a-zA-Z0-9]/gi, '_').toLowerCase();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(CombatState.getState(), null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `dnd_35e_${safeName || 'pc'}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportClick = () => {
    setIsSystemOpen(false);
    const picker = document.getElementById('playerImportFile');
    if (picker) picker.click();
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const rawContent = evt.target?.result as string;
        const charService = CharacterService.getInstance();
        let parsedInfo;
        try {
          parsedInfo = charService.parseImportData(rawContent);
        } catch (parseErr: unknown) {
          showCustomAlert("Import Character", "Invalid file format: " + getErrorMessage(parseErr), "OK", "⚠️");
          return;
        }

        const existing = await charService.findExistingCharacterByName(parsedInfo.originalName);

        const executeImport = async (chosenName: string) => {
          try {
            const imported = await charService.importCharacterFromJson(rawContent, chosenName);
            showCustomConfirm(
              "Import Character",
              `Character <strong>"${imported.name}"</strong> was successfully added to your Roster!<br/><br/>Would you like to switch to this character now?`,
              async () => {
                await charService.switchActiveCharacter(imported.id);
              },
              () => {
                // Keep current character active
              }
            );
          } catch (err: unknown) {
            showCustomAlert("Import Error", "Failed to save character: " + getErrorMessage(err), "OK", "⚠️");
          }
        };

        if (existing) {
          showCustomPrompt(
            "Character Already Exists",
            `You already have a Character named <strong>"${parsedInfo.originalName}"</strong> in your Roster.<br/><br/>Would you like to rename the imported character?`,
            `${parsedInfo.originalName} (Copy)`,
            "Import",
            (enteredName: string) => {
              executeImport(enteredName || parsedInfo.originalName);
            }
          );
        } else {
          await executeImport(parsedInfo.originalName);
        }
      } catch (err: unknown) {
        showCustomAlert("Import Error", "Error reading file: " + getErrorMessage(err), "OK", "⚠️");
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Clear picker
  };

  const handleLoadSample = () => {
    setIsSystemOpen(false);
    showSampleChoiceDialog(true, async (choice: string) => {
      await CharacterService.getInstance().loadSampleCharacter(choice);
    });
  };

  const handleClearStorage = () => {
    setIsSystemOpen(false);
    showCustomConfirm(
      "Clear App Data",
      "Do you really want to completely clear the entire app storage and cache? This will delete all saved characters, encounters, settings, and the service worker cache, and reload the app fresh.",
      async () => {
        localStorage.clear();
        if ('caches' in window) {
          try {
            const keys = await caches.keys();
            await Promise.all(keys.map(key => caches.delete(key)));
            logger.log('Caches cleared.');
          } catch (err) {
            logger.error('Error clearing caches:', err);
          }
        }
        if ('serviceWorker' in navigator) {
          try {
            const registrations = await navigator.serviceWorker.getRegistrations();
            await Promise.all(registrations.map(reg => reg.unregister()));
            logger.log('Service Workers unregistered.');
          } catch (err) {
            logger.error('Error unregistering service workers:', err);
          }
        }
        window.location.reload();
      }
    );
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        isSystemOpen &&
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        systemBtnRef.current &&
        !systemBtnRef.current.contains(e.target as Node)
      ) {
        setIsSystemOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isSystemOpen]);

  // Force scale and height recalculation after tab changes
  useEffect(() => {
    const timer = setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 50);
    return () => clearTimeout(timer);
  }, [activeTab]);



  return (
    <PCProvider pc={pc}>
      <div id="playerScreen" className="sheet" style={{ display: 'block' }}>
        {/* PCHeader at the very top */}
        <PCHeader
          activeTab={activeTab}
        onOpenWizard={() => CombatState.setRole('wizard')}
        onOpenLevelUp={() => setIsLevelUpOpen(true)}
      />

      {/* Tab Bar */}
      <div className="player-tab-bar no-print" id="playerTabBar" style={{ position: 'relative', zIndex: 100 }}>
        <button onClick={() => setActiveTab('overview')} className={`player-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}>
          🛡️ Overview
        </button>
        <button onClick={() => setActiveTab('skills')} className={`player-tab-btn ${activeTab === 'skills' ? 'active' : ''}`}>
          📜 Skills
        </button>
        <button onClick={() => setActiveTab('feats')} className={`player-tab-btn ${activeTab === 'feats' ? 'active' : ''}`}>
          🎓 Feats
        </button>
        <button onClick={() => setActiveTab('offense')} className={`player-tab-btn ${activeTab === 'offense' ? 'active' : ''}`}>
          ⚔️ Combat & Weapons
        </button>
        <button onClick={() => setActiveTab('magicitems')} className={`player-tab-btn ${activeTab === 'magicitems' ? 'active' : ''}`}>
          ✨ Armory (Magic Items)
        </button>
        {hasCasterClass && (
          <button onClick={() => setActiveTab('spells')} className={`player-tab-btn ${activeTab === 'spells' ? 'active' : ''}`}>
            🔮 Spellbook
          </button>
        )}
        <button onClick={() => setActiveTab('features')} className={`player-tab-btn ${activeTab === 'features' ? 'active' : ''}`}>
          🐾 Class &amp; Companion
        </button>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <button 
            ref={systemBtnRef}
            onClick={() => setIsSystemOpen(!isSystemOpen)}
            className={`player-tab-btn ${isSystemOpen ? 'active' : ''}`}
            style={{ margin: 0 }}
          >
            ⚙️ System
          </button>
          {isSystemOpen && (
            <div 
              className="system-dropdown no-print open" 
              ref={dropdownRef}
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                display: 'flex',
                zIndex: 2200,
                transform: 'translateY(4px)',
                transformOrigin: 'top right',
                opacity: 1,
                pointerEvents: 'auto',
              }}
            >
              <div style={{
                fontFamily: 'var(--font-title)',
                fontSize: '10px',
                color: 'var(--red)',
                fontWeight: 'bold',
                letterSpacing: '1px',
                marginBottom: '5px',
                borderBottom: '0.5px solid var(--pb)',
                paddingBottom: '3px',
                textAlign: 'center'
              }}>
                📜 System Options
              </div>
              <button className="fab-item" onClick={() => { setIsSystemOpen(false); CombatState.setRole('wizard'); }}>🧙‍♂️ Character Wizard</button>
              <button className="fab-item" onClick={() => { setIsSystemOpen(false); setIsRulebooksOpen(true); }}>📚 Rulebooks</button>
              {hasCasterClass && onEnterMobileSpells && (
                <button className="fab-item" onClick={() => { setIsSystemOpen(false); onEnterMobileSpells(); }}>📱 Mobile Spell View</button>
              )}
              <button className="fab-item" onClick={handleSwapRole}>🎭 Change Role</button>
              <button className="fab-item" onClick={handlePrint}>🖨 Print (A4)</button>
              <button className="fab-item" onClick={handleExport}>💾 Export</button>
              <button className="fab-item" onClick={handleImportClick}>📂 Import</button>
              <button className="fab-item" onClick={handleLoadSample}>📋 Sample Data</button>
              <button 
                className="fab-item" 
                onClick={handleClearStorage} 
                style={{ background: 'rgba(139, 26, 26, 0.12)', color: 'var(--red)', fontWeight: 'bold', borderColor: 'var(--red)' }}
              >
                🗑️ Clear App Data
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tab Panels */}
      <div className="player-tab-contents">
        {/* Tab 1: Overview */}
        <div className={`player-tab-panel ${activeTab === 'overview' ? 'active' : ''}`} id="tabPanelOverview">
          <div className="overview-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <PCAttributes />
              <PCHealthGlobe />
            </div>
            <PCDefenses />
          </div>
        </div>

        {/* Tab 2: Skills */}
        <div className={`player-tab-panel ${activeTab === 'skills' ? 'active' : ''}`} id="tabPanelSkills">
          <PCSkillsTab />
        </div>

        {/* Tab 3: Feats */}
        <div className={`player-tab-panel ${activeTab === 'feats' ? 'active' : ''}`} id="tabPanelFeats">
          <BaseCard title="🎓 Feats">
            <PCFeatsTab />
          </BaseCard>
        </div>

        {/* Tab 3: Weapons / Offense */}
        <div className={`player-tab-panel ${activeTab === 'offense' ? 'active' : ''}`} id="tabPanelOffense">
          <PCOffenseTab />
        </div>

        {/* Tab: Magic Items */}
        <div className={`player-tab-panel ${activeTab === 'magicitems' ? 'active' : ''}`} id="tabPanelMagicItems">
          <PCMagicItemsTab />
        </div>

        {/* Tab 4: Spellbook & Compendium */}
        <div className={`player-tab-panel ${activeTab === 'spells' ? 'active' : ''}`} id="tabPanelSpells">
          {hasCasterClass && <PCSpellsTab onEnterMobileSpells={onEnterMobileSpells} />}
        </div>

        {/* Tab 5: Features & Companions */}
        <div className={`player-tab-panel ${activeTab === 'features' ? 'active' : ''}`} id="tabPanelFeatures">
          <PCFeaturesTab />
        </div>
      </div>

      {/* Guided Level-Up Dialog */}
      <LevelUpDialog 
        activePC={pc} 
        isOpen={isLevelUpOpen} 
        onClose={() => setIsLevelUpOpen(false)}
        onSwitchToMobile={onEnterMobileLevelUp}
      />
      <RulebookSelectionModal
        isOpen={isRulebooksOpen}
        characterName={pc.name}
        initialSources={allowedSources}
        onSave={saveAllowedSources}
        onClose={() => setIsRulebooksOpen(false)}
      />

      {/* Printable Character Sheet Folio Modal (A4 / PDF) */}
      <PrintableCharacterSheetModal
        pc={pc}
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
      />

      {/* Hidden file input for Import */}
      <input 
        type="file" 
        id="playerImportFile" 
        accept=".json" 
        onChange={handleImportFileChange} 
        style={{ display: 'none' }} 
      />
      </div>
    </PCProvider>
  );
};
