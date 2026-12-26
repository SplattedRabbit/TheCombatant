import React from 'react';
import { CombatState } from '@core/state.js';
import { WeaponEditorModal } from '../dialogs/modals/WeaponEditorModal';
import { ArmorEditorModal } from '../dialogs/modals/ArmorEditorModal';
import { ItemEditorModal } from '../dialogs/modals/ItemEditorModal';
import { DistributeItemModal } from '../dialogs/modals/DistributeItemModal';
import { ImportInventoryPackageModal } from '../dialogs/modals/ImportInventoryPackageModal';
import type { Armor, Combatant, Item, Weapon } from '../../types/combat';

type StashCategory = 'weapons' | 'armors' | 'items';

export interface StashEditEntry<T> {
  item?: T;
  index?: number;
}

export interface StashDistributeData {
  itemName: string;
  category: StashCategory;
  index: number;
}

interface DMStashModalsProps {
  pcs: Combatant[];
  editingWeapon: StashEditEntry<Weapon> | null;
  setEditingWeapon: (val: StashEditEntry<Weapon> | null) => void;
  editingArmor: StashEditEntry<Armor> | null;
  setEditingArmor: (val: StashEditEntry<Armor> | null) => void;
  editingItem: StashEditEntry<Item> | null;
  setEditingItem: (val: StashEditEntry<Item> | null) => void;
  distributeData: StashDistributeData | null;
  setDistributeData: (val: StashDistributeData | null) => void;
  isImportModalOpen: boolean;
  setIsImportModalOpen: (val: boolean) => void;
}

export const DMStashModals: React.FC<DMStashModalsProps> = ({
  pcs,
  editingWeapon,
  setEditingWeapon,
  editingArmor,
  setEditingArmor,
  editingItem,
  setEditingItem,
  distributeData,
  setDistributeData,
  isImportModalOpen,
  setIsImportModalOpen,
}) => (
  <>
    {editingWeapon && (
      <WeaponEditorModal
        weapon={editingWeapon.item}
        onSave={(weaponData) => {
          if (editingWeapon.index !== undefined) CombatState.updateStashItem('weapons', editingWeapon.index, weaponData);
          else CombatState.addStashItem('weapons', weaponData);
        }}
        onClose={() => setEditingWeapon(null)}
      />
    )}

    {editingArmor && (
      <ArmorEditorModal
        armor={editingArmor.item}
        onSave={(armorData) => {
          if (editingArmor.index !== undefined) CombatState.updateStashItem('armors', editingArmor.index, armorData);
          else CombatState.addStashItem('armors', armorData);
        }}
        onClose={() => setEditingArmor(null)}
      />
    )}

    {editingItem && (
      <ItemEditorModal
        item={editingItem.item}
        onSave={(itemData) => {
          if (editingItem.index !== undefined) CombatState.updateStashItem('items', editingItem.index, itemData);
          else CombatState.addStashItem('items', itemData);
        }}
        onClose={() => setEditingItem(null)}
      />
    )}

    {distributeData && (
      <DistributeItemModal
        itemName={distributeData.itemName}
        category={distributeData.category}
        index={distributeData.index}
        pcs={pcs}
        onClose={() => setDistributeData(null)}
      />
    )}

    {isImportModalOpen && (
      <ImportInventoryPackageModal
        target="stash"
        onClose={() => setIsImportModalOpen(false)}
      />
    )}
  </>
);
