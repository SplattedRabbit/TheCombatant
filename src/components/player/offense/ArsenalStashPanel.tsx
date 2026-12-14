/**
 * @module    ArsenalStashPanel
 * @summary   Tabbed Weapons & Armor/Shields stash card inside PCOffenseTab with search, creation triggers, and Wild Shape lock notice.
 * @exports   ArsenalStashPanel
 * @reads     pc.activeShape, pc.weapons, pc.armors, arsenalTab, weaponSearchQuery, armorSearchQuery
 * @stateOps  Calls parent handlers for weapon/armor creation, equip toggling, and hand switching
 * @depends   BaseCard, WeaponStashCard, ArmorStashCard
 * @notHere   Active loadout slots & dice rolls -> PCOffenseTab.tsx, ActiveEquipmentSlots.tsx
 */

import React from 'react';
import { BaseCard } from '../../shared/BaseCard';
import { WeaponStashCard } from './WeaponStashCard';
import { ArmorStashCard } from './ArmorStashCard';
import type { Armor, Combatant, Weapon } from '../../../types/combat';

interface RarityStyle {
  border: string;
  background: string;
  boxShadow: string;
  glowClass: string;
}

interface ArsenalStashPanelProps {
  pc: Combatant;
  arsenalTab: 'weapons' | 'armors';
  setArsenalTab: (tab: 'weapons' | 'armors') => void;
  weaponSearchQuery: string;
  setWeaponSearchQuery: (val: string) => void;
  armorSearchQuery: string;
  setArmorSearchQuery: (val: string) => void;
  filteredWeapons: Weapon[];
  filteredArmors: Armor[];
  expandedWeaponIds: Record<string, boolean>;
  onToggleExpandWeapon: (id: string) => void;
  getRarityStyle: (enhancement: number) => RarityStyle;
  handleHandSelectChange: (idx: number, val: string) => void;
  handleWeaponEquipToggle: (idx: number, w: Weapon) => void;
  handleArmorEquipToggle: (idx: number) => void;
  onCreateWeapon: () => void;
  onCreateArmor: () => void;
}

export const ArsenalStashPanel: React.FC<ArsenalStashPanelProps> = ({
  pc,
  arsenalTab,
  setArsenalTab,
  weaponSearchQuery,
  setWeaponSearchQuery,
  armorSearchQuery,
  setArmorSearchQuery,
  filteredWeapons,
  filteredArmors,
  expandedWeaponIds,
  onToggleExpandWeapon,
  getRarityStyle,
  handleHandSelectChange,
  handleWeaponEquipToggle,
  handleArmorEquipToggle,
  onCreateWeapon,
  onCreateArmor,
}) => {
  return (
    <BaseCard
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            onClick={() => setArsenalTab('weapons')}
            style={{
              cursor: 'pointer',
              color: arsenalTab === 'weapons' ? 'var(--red)' : 'var(--inkm)',
              borderBottom: arsenalTab === 'weapons' ? '2px solid var(--red)' : 'none',
              paddingBottom: '2px',
              fontWeight: arsenalTab === 'weapons' ? 'bold' : 'normal',
            }}
          >
            🗡️ Weapons ({Array.isArray(pc.weapons) ? pc.weapons.length : 0})
          </span>
          <span style={{ color: 'var(--pb)' }}>|</span>
          <span
            onClick={() => setArsenalTab('armors')}
            style={{
              cursor: 'pointer',
              color: arsenalTab === 'armors' ? 'var(--red)' : 'var(--inkm)',
              borderBottom: arsenalTab === 'armors' ? '2px solid var(--red)' : 'none',
              paddingBottom: '2px',
              fontWeight: arsenalTab === 'armors' ? 'bold' : 'normal',
            }}
          >
            🛡️ Armor &amp; Shields ({Array.isArray(pc.armors) ? pc.armors.length : 0})
          </span>
        </div>
      }
    >
      {pc.activeShape !== 'none' ? (
        <div style={{ padding: '16px', textAlign: 'center', fontStyle: 'italic', color: 'var(--inkl)', fontSize: '8.5px', fontFamily: 'var(--font-body)' }}>
          In Wild Shape, manufactured weapons and armor are inactive. Use natural attacks from the loadout panel.
        </div>
      ) : arsenalTab === 'weapons' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <input
              type="text"
              placeholder="🔍 Search weapons..."
              value={weaponSearchQuery}
              onChange={(e) => setWeaponSearchQuery(e.target.value)}
              className="cinput"
              style={{ flex: 1, fontSize: '8px', height: '18px', padding: '1px 6px' }}
            />
            <button
              className="btn"
              onClick={onCreateWeapon}
              style={{
                fontFamily: 'var(--font-title)',
                fontSize: '7.5px',
                fontWeight: 'bold',
                padding: '1px 8px',
                height: '18px',
                lineHeight: 1,
                whiteSpace: 'nowrap',
                background: 'linear-gradient(135deg, #c8a96e, #9a7a2e)',
                border: '0.5px solid #8b6914',
                color: '#ffffff',
                borderRadius: '2px',
                cursor: 'pointer'
              }}
            >
              ➕ Weapon
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '340px', overflowY: 'auto', paddingRight: '2px' }}>
            {filteredWeapons.length === 0 ? (
              <div style={{ padding: '12px', textAlign: 'center', color: 'var(--inkl)', fontStyle: 'italic', fontSize: '8px' }}>
                {weaponSearchQuery ? 'No weapons match your search.' : 'No weapons in stash. Click "+ Weapon" to add one.'}
              </div>
            ) : (
              filteredWeapons.map((w) => {
                const originalIdx = pc.weapons.indexOf(w);
                return (
                  <WeaponStashCard
                    key={w.id || originalIdx}
                    w={w}
                    idx={originalIdx}
                    isExpanded={!!expandedWeaponIds[w.id || String(originalIdx)]}
                    onToggleExpand={() => onToggleExpandWeapon(w.id || String(originalIdx))}
                    getRarityStyle={getRarityStyle}
                    handleHandSelectChange={handleHandSelectChange}
                    handleWeaponEquipToggle={handleWeaponEquipToggle}
                  />
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <input
              type="text"
              placeholder="🔍 Search armor & shields..."
              value={armorSearchQuery}
              onChange={(e) => setArmorSearchQuery(e.target.value)}
              className="cinput"
              style={{ flex: 1, fontSize: '8px', height: '18px', padding: '1px 6px' }}
            />
            <button
              className="btn"
              onClick={onCreateArmor}
              style={{
                fontFamily: 'var(--font-title)',
                fontSize: '7.5px',
                fontWeight: 'bold',
                padding: '1px 8px',
                height: '18px',
                lineHeight: 1,
                whiteSpace: 'nowrap',
                background: 'linear-gradient(135deg, #c8a96e, #9a7a2e)',
                border: '0.5px solid #8b6914',
                color: '#ffffff',
                borderRadius: '2px',
                cursor: 'pointer'
              }}
            >
              ➕ Armor
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '340px', overflowY: 'auto', paddingRight: '2px' }}>
            {filteredArmors.length === 0 ? (
              <div style={{ padding: '12px', textAlign: 'center', color: 'var(--inkl)', fontStyle: 'italic', fontSize: '8px' }}>
                {armorSearchQuery ? 'No armors match your search.' : 'No armor or shields in stash. Click "+ Armor" to add one.'}
              </div>
            ) : (
              filteredArmors.map((a) => {
                const originalIdx = (pc.armors || []).indexOf(a);
                return (
                  <ArmorStashCard
                    key={a.id || originalIdx}
                    a={a}
                    idx={originalIdx}
                    getRarityStyle={getRarityStyle}
                    handleArmorEquipToggle={handleArmorEquipToggle}
                  />
                );
              })
            )}
          </div>
        </div>
      )}
    </BaseCard>
  );
};
