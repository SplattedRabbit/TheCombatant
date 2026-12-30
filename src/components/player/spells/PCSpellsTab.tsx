/**
 * @module    PCSpellsTab
 * @summary   The Arcane Hub: Compact, tablet-optimized all-in-one Grimoire view with on-demand Compendium drawer.
 */

import React, { useState } from 'react';
import { PCSpellsHeaderBar } from './PCSpellsHeaderBar';
import { PCCompactGrimoireView } from './PCCompactGrimoireView';
import { PCSpellLibraryPanel, type SpellLibraryTab } from './PCSpellLibraryPanel';
import { usePC } from '../../../context/PCContext';
import { WizardSpecializationDialog } from '../../dialogs/BaseDialogs';
import { triggerNewDaySpellReset } from './grimoire/grimoireActions';

import type { CharClass } from '../../../types/combat';

interface PCSpellsTabProps {
  onEnterMobileSpells?: () => void;
}

export const PCSpellsTab: React.FC<PCSpellsTabProps> = ({ onEnterMobileSpells }) => {
  const pc = usePC();
  const [, setTick] = useState(0);
  const triggerRender = () => setTick((t) => t + 1);

  const casterClasses = [
    'wizard',
    'cleric',
    'druid',
    'paladin',
    'ranger',
    'sorcerer',
    'bard',
    'duskblade',
    'beguiler',
    'assassin',
  ];
  const hasClasses = Array.isArray(pc.classes) && pc.classes.length > 0;
  const hasCasterClass =
    hasClasses && pc.classes.some((c: CharClass) => casterClasses.includes(c.classType));

  const hasPrepared =
    hasClasses &&
    pc.classes.some((c: CharClass) =>
      ['wizard', 'cleric', 'druid', 'paladin', 'ranger', 'duskblade'].includes(c.classType)
    );

  const isWizard = hasClasses && pc.classes.some((c: CharClass) => c.classType === 'wizard');

  // Library panel sub-tab (Learned Spells vs Compendium vs Alchemist Savant Reagents)
  const [libraryTab, setLibraryTab] = useState<SpellLibraryTab>('spellbook');
  const [isSpecDialogOpen, setIsSpecDialogOpen] = useState(false);

  if (!hasCasterClass) {
    return (
      <div
        style={{
          fontStyle: 'italic',
          color: 'var(--inkl)',
          fontSize: '11px',
          textAlign: 'center',
          padding: '40px 20px',
          background: 'rgba(0,0,0,0.02)',
          border: '0.5px dashed var(--pb)',
          borderRadius: '4px',
          fontFamily: 'var(--font-body)',
        }}
      >
        🔮 This character does not possess any spellcasting classes (e.g., Wizard, Cleric, Bard).
      </div>
    );
  }

  const handleNewDayReset = () => {
    triggerNewDaySpellReset(pc, hasPrepared, triggerRender);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        boxSizing: 'border-box',
        width: '100%',
      }}
    >
      {/* 1. Global Status Bar: Specialization, transparent ASF, and Daily Reset */}
      <PCSpellsHeaderBar
        pc={pc}
        onOpenSpecializationDialog={isWizard ? () => setIsSpecDialogOpen(true) : undefined}
        onNewDayReset={handleNewDayReset}
        onEnterMobileSpells={onEnterMobileSpells}
      />

      {/* 2. Main Body: 2-Column Responsive Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(330px, 1.15fr) minmax(300px, 1fr)',
          gap: '8px',
          alignItems: 'start',
          width: '100%',
        }}
      >
        {/* Left Column: Active Grimoire (Slots & Prepared Spells / Cast View) */}
        <PCCompactGrimoireView
          pc={pc}
          onOpenCompendium={() => setLibraryTab('compendium')}
        />

        {/* Right Column: Spell Library (Learned Spells) & Compendium */}
        <PCSpellLibraryPanel
          pc={pc}
          activeTab={libraryTab}
          onTabChange={setLibraryTab}
        />
      </div>

      {/* Wizard Specialization Modal */}
      {isWizard && (
        <WizardSpecializationDialog
          pc={pc}
          isOpen={isSpecDialogOpen}
          onClose={() => {
            setIsSpecDialogOpen(false);
            triggerRender();
          }}
        />
      )}
    </div>
  );
};
