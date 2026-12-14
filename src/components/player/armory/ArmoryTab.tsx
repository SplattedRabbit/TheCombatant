/**
 * @module    ArmoryTab
 * @summary   Main container for the D&D 3.5e Magic Items Armory tab (Paperdoll, Backpack Stash, Compendium & Modals).
 * @exports   ArmoryTab, isConsumableItem, getItemTypeIcon
 */

import React, { useState, useRef } from 'react';
import { CombatState } from '@core/state.js';
import { CONSOLIDATED_COMPENDIUM, MAGIC_ITEMS_REGISTRY, ITEM_SLOTS } from '@core/data/magicItems-data.js';
import { calculateItemSetBonuses, getItemStackingBreakdown } from '@core/rules.js';
import { getHealingFormulaDetails, getDamageFormulaDetails } from '@core/rules/RulesItems.js';
import { showHealingRollDialog, showItemDamageDialog } from '@core/ui/components/dialogs.js';
import { PaperdollPanel } from './PaperdollPanel';
import { ArmoryStashCard } from './ArmoryStashCard';
import { SlotEquipModal } from './SlotEquipModal';
import { ItemEditorModal } from './ItemEditorModal';
import { ItemInspectorModal } from '../../dialogs/modals/ItemInspectorModal';
import { ArmorEditorModal } from '../../dialogs/modals/ArmorEditorModal.tsx';
import { ImportInventoryPackageModal } from '../../dialogs/modals/ImportInventoryPackageModal';
import {
  isConsumableItem,
  getItemTypeIcon,
  type ArmoryEditData,
  type ArmoryEquippedEntry,
} from './armoryHelpers';
import { isShieldItem } from '@core/models/model-core.js';
import type { Combatant, Item } from '../../../types/combat';

// Re-export helpers for backward compatibility across the app
export { isConsumableItem, getItemTypeIcon };

interface ArmoryTabProps {
  pc: Combatant;
}

export const ArmoryTab: React.FC<ArmoryTabProps> = ({ pc }) => {
  const [rightPanelMode, setRightPanelMode] = useState<'backpack' | 'compendium'>('backpack');
  const [search, setSearch] = useState('');
  const [slotFilter, setSlotFilter] = useState('all');
  const [selectedTiers, setSelectedTiers] = useState<Record<string, string>>({});
  const [activeEquipSlot, setActiveEquipSlot] = useState<string | null>(null);
  const [editingItemData, setEditingItemData] = useState<ArmoryEditData | null>(null);
  const [inspectingItemData, setInspectingItemData] = useState<ArmoryEditData | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [draggedBackpackIdx, setDraggedBackpackIdx] = useState<number | null>(null);
  const [dragOverBackpackIdx, setDragOverBackpackIdx] = useState<number | null>(null);

  const feedbackTimerRef = useRef<NodeJS.Timeout | null>(null);

  const showToast = (msg: string) => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setActionFeedback(msg);
    feedbackTimerRef.current = setTimeout(() => {
      setActionFeedback(null);
      feedbackTimerRef.current = null;
    }, 3500);
  };

  const handleExportGear = () => {
    const pkg = CombatState.exportPCInventoryPackage();
    if (!pkg) return;
    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = String(pc?.name || 'character').toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    a.href = url;
    a.download = `dnd35e_gear_${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported loadout package (${pkg.weapons.length + pkg.armors.length + pkg.items.length} items).`);
  };

  const handleUseItem = (idx: number) => {
    const item = pc.items && pc.items[idx];
    if (!item) return;

    const healDetails = getHealingFormulaDetails(item);
    if (healDetails) {
      showHealingRollDialog({
        itemName: item.name || 'Potion',
        dice: healDetails.dice,
        bonus: healDetails.bonus,
        formula: healDetails.formula,
        onConfirm: (val: string) => {
          // eslint-disable-next-line react-hooks/rules-of-hooks
          const res = CombatState.usePCItemAction(idx, val);
          if (res && res.message) showToast(`✨ ${res.message}`);
        }
      });
      return;
    }

    const dmgDetails = getDamageFormulaDetails(item);
    if (dmgDetails) {
      showItemDamageDialog({
        itemName: item.name || 'Offensive Item',
        dice: dmgDetails.dice,
        bonus: dmgDetails.bonus,
        formula: dmgDetails.formula,
        damageType: dmgDetails.damageType,
        effectDesc: dmgDetails.effectDesc,
        saveText: dmgDetails.saveText,
        onConfirm: () => {
          // eslint-disable-next-line react-hooks/rules-of-hooks
          const res = CombatState.usePCItemAction(idx);
          if (res && res.message) showToast(`✨ ${res.message}`);
        }
      });
      return;
    }

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const res = CombatState.usePCItemAction(idx);
    if (res && res.message) showToast(`✨ ${res.message}`);
  };

  const items = Array.isArray(pc.items) ? pc.items : [];

  // Map equipped items to slot (excluding consumables)
  const equippedMap: Record<string, ArmoryEquippedEntry> = {};
  const slotlessEquipped: Array<{ item: Partial<Item>; idx: number }> = [];

  items.forEach((item, idx: number) => {
    if (item && item.isEquipped && !isConsumableItem(item)) {
      if (item.slot && item.slot !== 'slotless') {
        equippedMap[item.slot] = { item, idx };
      } else {
        slotlessEquipped.push({ item, idx });
      }
    }
  });

  // Bridge equipped suit of armor from pc.armors into the 'body' slot if not already occupied
  if (Array.isArray(pc.armors)) {
    const equippedArmorIdx = pc.armors.findIndex((a) => a.isEquipped && !isShieldItem(a));
    if (equippedArmorIdx !== -1 && !equippedMap['body']) {
      const equippedArmor = pc.armors[equippedArmorIdx];
      equippedMap['body'] = {
        item: { ...equippedArmor, slot: 'body' },
        idx: equippedArmorIdx,
        isArmor: true,
        armorIdx: equippedArmorIdx
      };
    }
  }

  // Backpack entries: unequipped items + all consumables + unequipped body armors
  const backpackEntries: ArmoryEquippedEntry[] = items
    .map((item, idx: number) => ({ item, idx }))
    .filter(({ item }) => !item.isEquipped || isConsumableItem(item));

  if (Array.isArray(pc.armors)) {
    pc.armors.forEach((a, aIdx: number) => {
      if (!a.isEquipped && !isShieldItem(a)) {
        backpackEntries.push({
          item: { ...a, slot: 'body' },
          idx: aIdx,
          isArmor: true,
          armorIdx: aIdx
        });
      }
    });
  }

  const filteredBackpack = backpackEntries.filter(({ item }) => {
    if (slotFilter !== 'all') {
      if (slotFilter === 'rings') {
        if (item.slot !== 'ring' && item.slot !== 'ring1' && item.slot !== 'ring2') return false;
      } else if (slotFilter === 'relics') {
        if (item.slot !== 'relic' && item.slot !== 'relic1' && item.slot !== 'relic2' && item.slot !== 'relic3') return false;
      } else if (item.slot !== slotFilter) {
        return false;
      }
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = item.name && item.name.toLowerCase().includes(q);
      const matchDesc = item.description && item.description.toLowerCase().includes(q);
      return matchName || matchDesc;
    }
    return true;
  });

  // Consolidated Compendium entries
  const filteredCompendium = CONSOLIDATED_COMPENDIUM.filter((entry) => {
    if (slotFilter !== 'all') {
      if (slotFilter === 'rings') {
        if (entry.slot !== 'ring1' && entry.slot !== 'ring2' && entry.slot !== 'ring') return false;
      } else if (slotFilter === 'relics') {
        if (entry.slot !== 'relic1' && entry.slot !== 'relic2' && entry.slot !== 'relic3' && entry.slot !== 'relic') return false;
      } else if (entry.slot !== slotFilter) {
        return false;
      }
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = (entry.baseName || entry.name || '').toLowerCase().includes(q);
      const matchDesc = entry.description && entry.description.toLowerCase().includes(q);
      return matchName || matchDesc;
    }
    return true;
  });

  const handleSelectTier = (entryId: string, presetKey: string) => {
    setSelectedTiers(prev => ({ ...prev, [entryId]: presetKey }));
  };

  const handleAddBackpack = (presetKey: string) => {
    CombatState.addPCItemFromCompendium(presetKey, false);
    const preset = MAGIC_ITEMS_REGISTRY[presetKey];
    const name = preset?.name || 'Item';
    showToast(`✨ ${name} added to Stash.`);
  };

  const handleAddAndEquip = (presetKey: string) => {
    CombatState.addPCItemFromCompendium(presetKey, true);
    const preset = MAGIC_ITEMS_REGISTRY[presetKey];
    const name = preset?.name || 'Item';
    const slotKey = preset?.slot || '';
    const slotInfo = ITEM_SLOTS[slotKey] || { name: preset?.slot || 'Slot', label: preset?.slot || 'Slot' };
    showToast(`⚡ ${name} equipped to ${slotInfo.name || slotInfo.label}.`);
  };

  const handleUnequipSlot = (target: ArmoryEquippedEntry | number) => {
    if (typeof target === 'object' && target !== null && target.isArmor) {
      const armorIdx = target.armorIdx !== undefined ? target.armorIdx : target.idx;
      CombatState.togglePCArmorEquip(armorIdx);
      showToast(`🥋 ${target.item?.name || 'Armor'} unequipped.`);
      return;
    }
    const idx = typeof target === 'number' ? target : target?.idx;
    const item = pc.items && pc.items[idx];
    CombatState.unequipPCItem(idx);
    if (item) showToast(`🎒 ${item.name} moved to Stash.`);
  };

  const handleEmptySlotClick = (slotKey: string) => {
    const mappedFilter =
      slotKey === 'ring1' || slotKey === 'ring2'
        ? 'rings'
        : (slotKey === 'relic1' || slotKey === 'relic2' || slotKey === 'relic3' ? 'relics' : slotKey);
    setSlotFilter(mappedFilter);
    setRightPanelMode('backpack');
  };

  const setBonusData = calculateItemSetBonuses(pc);
  const stackingBreakdown = getItemStackingBreakdown(pc);

  return (
    <div style={{ marginBottom: '16px' }}>
      {/* Action Feedback Toast */}
      {actionFeedback && (
        <div
          style={{
            position: 'sticky', top: '4px', zIndex: 100, background: 'rgba(253, 246, 226, 0.98)',
            border: '1.5px solid #10b981', boxShadow: '0 3px 10px rgba(0, 0, 0, 0.18)', borderRadius: '4px',
            padding: '7px 14px', marginBottom: '10px', color: '#065f46', fontSize: '11.5px',
            fontFamily: 'var(--font-title)', fontWeight: 'bold', display: 'flex',
            justifyContent: 'space-between', alignItems: 'center', backdropFilter: 'blur(4px)'
          }}
        >
          <span>{actionFeedback}</span>
          <button
            type="button"
            onClick={() => {
              if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
              setActionFeedback(null);
            }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#065f46', fontWeight: 'bold', fontSize: '11px', padding: '0 4px' }}
            title="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}

      <div className="armory-layout-grid">
        {/* === LEFT COLUMN: Paperdoll / Equipped Slots === */}
        <PaperdollPanel
          equippedMap={equippedMap}
          slotlessEquipped={slotlessEquipped}
          setBonusData={setBonusData as unknown as React.ComponentProps<typeof PaperdollPanel>['setBonusData']}
          stackingBreakdown={stackingBreakdown}
          onUnequipSlot={handleUnequipSlot}
          onEditItem={(data) => {
            if (data.item) {
              setInspectingItemData(data);
            } else {
              setEditingItemData(data);
            }
          }}
          onEmptySlotClick={handleEmptySlotClick}
          onUseItem={handleUseItem}
        />

        {/* === RIGHT COLUMN: Armory Stash & Compendium === */}
        <ArmoryStashCard
          rightPanelMode={rightPanelMode}
          setRightPanelMode={setRightPanelMode}
          search={search}
          setSearch={setSearch}
          slotFilter={slotFilter}
          setSlotFilter={setSlotFilter}
          backpackCount={backpackEntries.length}
          filteredBackpack={filteredBackpack}
          filteredCompendium={filteredCompendium}
          selectedTiers={selectedTiers}
          draggedBackpackIdx={draggedBackpackIdx}
          dragOverBackpackIdx={dragOverBackpackIdx}
          setDraggedBackpackIdx={setDraggedBackpackIdx}
          setDragOverBackpackIdx={setDragOverBackpackIdx}
          onSelectTier={handleSelectTier}
          onAddBackpack={handleAddBackpack}
          onAddAndEquip={handleAddAndEquip}
          onUseItem={handleUseItem}
          onEquipItem={(idx, slot, isArmor, armorIdx) => {
            if (isArmor) {
              const aIdx = armorIdx !== undefined ? armorIdx : idx;
              CombatState.togglePCArmorEquip(aIdx);
              const armor = pc.armors && pc.armors[aIdx];
              showToast(`⚡ ${armor?.name || 'Armor'} equipped to Body.`);
              return;
            }
            const item = pc.items && pc.items[idx];
            CombatState.equipPCItem(idx, slot);
            if (item) {
              const slotDef = ITEM_SLOTS[slot] || { name: slot, label: slot };
              showToast(`⚡ ${item.name} equipped to ${slotDef.name}.`);
            }
          }}
          onEditItem={(data) => {
            if (data.item) {
              setInspectingItemData(data);
            } else {
              setEditingItemData(data);
            }
          }}
          onDeleteItem={(idx, isArmor, armorIdx) => {
            if (isArmor) {
              const aIdx = armorIdx !== undefined ? armorIdx : idx;
              const armor = pc.armors && pc.armors[aIdx];
              CombatState.removePCArmor(aIdx);
              showToast(`🗑️ ${armor?.name || 'Armor'} removed from Stash.`);
              return;
            }
            const item = pc.items && pc.items[idx];
            CombatState.deletePCItem(idx);
            if (item) showToast(`🗑️ ${item.name} removed from Stash.`);
          }}
          onReorderItems={(from, to) => CombatState.reorderPCItems(from, to)}
          onOpenImportModal={() => setIsImportModalOpen(true)}
          onExportGear={handleExportGear}
        />

        {/* === MODALS (IF OPENED) === */}
        {activeEquipSlot && (
          <SlotEquipModal
            slotKey={activeEquipSlot}
            pc={pc}
            onClose={() => setActiveEquipSlot(null)}
            onOpenCompendium={(slot) => {
              setSlotFilter(slot || 'all');
              setRightPanelMode('compendium');
            }}
            onOpenCustomEditor={(slot) => setEditingItemData({ defaultSlot: slot || 'slotless' })}
            onFeedback={showToast}
          />
        )}

        {inspectingItemData && inspectingItemData.item && (
          <ItemInspectorModal
            pc={pc}
            item={inspectingItemData.item}
            isArmor={Boolean(inspectingItemData.isArmor)}
            onEdit={() => {
              const nextEdit = inspectingItemData;
              setInspectingItemData(null);
              setEditingItemData(nextEdit);
            }}
            onClose={() => setInspectingItemData(null)}
          />
        )}

        {editingItemData && (
          editingItemData.isArmor ? (
            <ArmorEditorModal
              armor={editingItemData.item}
              onSave={(armorData) => {
                const aIdx = editingItemData.armorIdx !== undefined ? editingItemData.armorIdx : (editingItemData.itemIdx || 0);
                CombatState.updatePCArmorField(aIdx, armorData);
                setEditingItemData(null);
                showToast(`🛡️ ${armorData.name || 'Armor'} updated.`);
              }}
              onClose={() => setEditingItemData(null)}
            />
          ) : (
            <ItemEditorModal
              item={editingItemData.item}
              itemIdx={editingItemData.itemIdx}
              defaultSlot={editingItemData.defaultSlot}
              onClose={() => setEditingItemData(null)}
            />
          )
        )}

        {isImportModalOpen && (
          <ImportInventoryPackageModal
            target="pc"
            onClose={() => setIsImportModalOpen(false)}
            onImported={(res) => {
              showToast(`Imported "${res.packageName}" (${res.totalAdded} items, ${res.equippedCount} equipped).`);
            }}
          />
        )}
      </div>
    </div>
  );
};
