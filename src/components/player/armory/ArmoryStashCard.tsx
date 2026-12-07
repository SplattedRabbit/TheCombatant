/**
 * @module    ArmoryStashCard
 * @summary   Right-hand Armory panel hosting Backpack / Compendium mode toggle, search/filter controls, loadout actions, and item lists.
 * @exports   ArmoryStashCard
 * @reads     rightPanelMode, search, slotFilter, backpackEntries, filteredBackpack, filteredCompendium
 * @stateOps  Calls parent callbacks for item equip/delete/reorder/use, compendium add, custom editor, and import/export
 * @depends   BaseCard, BackpackPanel, CompendiumPanel, armoryHelpers
 * @notHere   Paperdoll slots & modals -> ArmoryTab.tsx, PaperdollPanel.tsx
 */

import React from 'react';
import { BaseCard } from '../../shared/BaseCard';
import { BackpackPanel } from './BackpackPanel';
import { CompendiumPanel } from './CompendiumPanel';
import { FILTER_CHIPS } from './armoryHelpers';

interface ArmoryStashCardProps {
  rightPanelMode: 'backpack' | 'compendium';
  setRightPanelMode: (mode: 'backpack' | 'compendium') => void;
  search: string;
  setSearch: (val: string) => void;
  slotFilter: string;
  setSlotFilter: (val: string) => void;
  backpackCount: number;
  filteredBackpack: Array<{ item: any; idx: number; isArmor?: boolean; armorIdx?: number }>;
  filteredCompendium: any[];
  selectedTiers: Record<string, string>;
  draggedBackpackIdx: number | null;
  dragOverBackpackIdx: number | null;
  setDraggedBackpackIdx: (idx: number | null) => void;
  setDragOverBackpackIdx: (idx: number | null) => void;
  onSelectTier: (entryId: string, presetKey: string) => void;
  onAddBackpack: (presetKey: string) => void;
  onAddAndEquip: (presetKey: string) => void;
  onUseItem: (idx: number) => void;
  onEquipItem: (idx: number, slot: string, isArmor?: boolean, armorIdx?: number) => void;
  onEditItem: (data: { item?: any; itemIdx?: number; isArmor?: boolean; armorIdx?: number; defaultSlot?: string }) => void;
  onDeleteItem: (idx: number, isArmor?: boolean, armorIdx?: number) => void;
  onReorderItems: (from: number, to: number) => void;
  onOpenImportModal: () => void;
  onExportGear: () => void;
}

export const ArmoryStashCard: React.FC<ArmoryStashCardProps> = ({
  rightPanelMode,
  setRightPanelMode,
  search,
  setSearch,
  slotFilter,
  setSlotFilter,
  backpackCount,
  filteredBackpack,
  filteredCompendium,
  selectedTiers,
  draggedBackpackIdx,
  dragOverBackpackIdx,
  setDraggedBackpackIdx,
  setDragOverBackpackIdx,
  onSelectTier,
  onAddBackpack,
  onAddAndEquip,
  onUseItem,
  onEquipItem,
  onEditItem,
  onDeleteItem,
  onReorderItems,
  onOpenImportModal,
  onExportGear
}) => {
  return (
    <BaseCard
      title="🎒 Armory Stash & Compendium"
      headerRight={
        <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setRightPanelMode('backpack')}
            className="btn"
            style={{
              fontSize: '9px', padding: '2px 8px', fontFamily: 'var(--font-title)',
              background: rightPanelMode === 'backpack' ? 'var(--pb, #c8a96e)' : 'rgba(253, 246, 226, 0.6)',
              borderColor: rightPanelMode === 'backpack' ? 'var(--red, #8b1a1a)' : 'var(--pb, #c8a96e)',
              color: rightPanelMode === 'backpack' ? 'var(--red, #8b1a1a)' : 'var(--ink, #1a0f00)',
              fontWeight: rightPanelMode === 'backpack' ? 'bold' : 'normal', cursor: 'pointer'
            }}
          >
            🎒 Backpack ({backpackCount})
          </button>
          <button
            type="button"
            onClick={() => setRightPanelMode('compendium')}
            className="btn"
            style={{
              fontSize: '9px', padding: '2px 8px', fontFamily: 'var(--font-title)',
              background: rightPanelMode === 'compendium' ? 'var(--pb, #c8a96e)' : 'rgba(253, 246, 226, 0.6)',
              borderColor: rightPanelMode === 'compendium' ? 'var(--red, #8b1a1a)' : 'var(--pb, #c8a96e)',
              color: rightPanelMode === 'compendium' ? 'var(--red, #8b1a1a)' : 'var(--ink, #1a0f00)',
              fontWeight: rightPanelMode === 'compendium' ? 'bold' : 'normal', cursor: 'pointer'
            }}
          >
            📖 Compendium
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingBottom: '4px' }}>
        {/* Controls Bar: Search, Custom Item & Compact Loadout Buttons */}
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          <input
            type="text"
            placeholder={rightPanelMode === 'backpack' ? 'Search backpack items...' : 'Search compendium items...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="cinput"
            style={{ flex: 1, minWidth: '80px', padding: '3px 7px', fontSize: '10.5px', height: '24px', boxSizing: 'border-box' }}
          />
          <button
            type="button"
            onClick={() => onEditItem({ defaultSlot: slotFilter !== 'all' && slotFilter !== 'rings' ? slotFilter : 'slotless' })}
            className="btn"
            title="Create a custom wondrous item or equipment"
            style={{
              fontSize: '8.5px', padding: '2px 7px', fontFamily: 'var(--font-title)', fontWeight: 'bold',
              whiteSpace: 'nowrap', background: 'rgba(200, 169, 110, 0.15)',
              border: '1px solid var(--pb, #c8a96e)', color: 'var(--ink, #1a0f00)', borderRadius: '2px', cursor: 'pointer'
            }}
          >
            + Item
          </button>
          <button
            type="button"
            onClick={onOpenImportModal}
            className="btn"
            title="Import an equipment package (.json)"
            style={{
              fontSize: '8.5px', padding: '2px 7px', fontFamily: 'var(--font-title)', fontWeight: 'bold',
              whiteSpace: 'nowrap', background: 'rgba(200, 169, 110, 0.15)',
              border: '1px solid var(--pb, #c8a96e)', color: 'var(--ink, #1a0f00)', borderRadius: '2px', cursor: 'pointer'
            }}
          >
            📦 Import
          </button>
          <button
            type="button"
            onClick={onExportGear}
            className="btn"
            title="Save current loadout as a .json package"
            style={{
              fontSize: '8.5px', padding: '2px 7px', fontFamily: 'var(--font-title)', fontWeight: 'bold',
              whiteSpace: 'nowrap', background: 'rgba(200, 169, 110, 0.15)',
              border: '1px solid var(--pb, #c8a96e)', color: 'var(--ink, #1a0f00)', borderRadius: '2px', cursor: 'pointer'
            }}
          >
            💾 Save Gear
          </button>
        </div>

        {/* Compact Slot Filter Chips */}
        <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap', borderBottom: '0.5px solid rgba(200, 169, 110, 0.4)', paddingBottom: '4px' }}>
          {FILTER_CHIPS.map(chip => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setSlotFilter(chip.key)}
              className="btn"
              style={{
                fontSize: '8px', padding: '1px 6px', fontFamily: 'var(--font-title)',
                background: slotFilter === chip.key ? 'linear-gradient(135deg, #c8a96e, #9a7a2e)' : 'rgba(200, 169, 110, 0.08)',
                borderColor: slotFilter === chip.key ? '#8b6914' : 'var(--pb)',
                color: slotFilter === chip.key ? '#ffffff' : 'var(--inkm)',
                fontWeight: slotFilter === chip.key ? 'bold' : 'normal', borderRadius: '2px', cursor: 'pointer'
              }}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* List Content Area */}
        <div style={{ maxHeight: '390px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px', paddingRight: '3px', paddingBottom: '6px' }}>
          {rightPanelMode === 'backpack' ? (
            <BackpackPanel
              filteredBackpack={filteredBackpack}
              slotFilter={slotFilter}
              draggedBackpackIdx={draggedBackpackIdx}
              dragOverBackpackIdx={dragOverBackpackIdx}
              setDraggedBackpackIdx={setDraggedBackpackIdx}
              setDragOverBackpackIdx={setDragOverBackpackIdx}
              onUseItem={onUseItem}
              onEquipItem={onEquipItem}
              onEditItem={onEditItem}
              onDeleteItem={onDeleteItem}
              onReorderItems={onReorderItems}
              onOpenCompendium={() => setRightPanelMode('compendium')}
            />
          ) : (
            <CompendiumPanel
              filteredCompendium={filteredCompendium}
              selectedTiers={selectedTiers}
              onSelectTier={onSelectTier}
              onAddBackpack={onAddBackpack}
              onAddAndEquip={onAddAndEquip}
            />
          )}
        </div>
      </div>
    </BaseCard>
  );
};
