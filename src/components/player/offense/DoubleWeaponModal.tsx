/**
 * @module    DoubleWeaponModal
 * @summary   Confirmation modal for choosing Two-Handed (1.5x STR) vs Double-Weapon (both ends) mode when equipping a double weapon.
 * @exports   DoubleWeaponModal
 * @reads     none
 * @stateOps  Calls onSelectMode(isDouble) or onCancel()
 * @depends   DialogOverlay
 * @notHere   Weapon equip logic -> PCOffenseTab.tsx
 */

import React from 'react';
import { DialogOverlay } from '../../dialogs/modals/DialogOverlay';

interface DoubleWeaponModalProps {
  onSelectMode: (isDouble: boolean) => void;
  onCancel: () => void;
}

export const DoubleWeaponModal: React.FC<DoubleWeaponModalProps> = ({ onSelectMode, onCancel }) => {
  return (
    <DialogOverlay onClose={onCancel} width={280}>
      <div style={{ textAlign: 'center', fontFamily: 'var(--font-title)' }}>
        <div style={{ fontSize: '13px', color: 'var(--red)', fontWeight: 'bold', marginBottom: '4px' }}>
          Equip Double Weapon
        </div>
        <hr style={{ border: 'none', borderTop: '0.5px solid rgba(200, 169, 110, 0.4)', margin: '5px 0 10px' }} />

        <div style={{ fontFamily: 'var(--font-body)', fontSize: '11px', color: 'var(--ink)', lineHeight: '1.4', marginBottom: '12px', fontWeight: 500, textAlign: 'left' }}>
          How should this weapon be wielded?
          <ul style={{ margin: '6px 0', paddingLeft: '14px' }}>
            <li><strong>Two-handed:</strong> Wielded as a single weapon (1.5x Str bonus to damage).</li>
            <li><strong>Double weapon:</strong> Wielded with both ends (Primary side 1.0x Str, Off-hand side 0.5x Str as a light weapon).</li>
          </ul>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <button className="btn btn-p" onClick={() => onSelectMode(false)} style={{ fontSize: '8.5px', padding: '4px', cursor: 'pointer' }}>
            Two-handed (Single Weapon)
          </button>
          <button className="btn btn-p" onClick={() => onSelectMode(true)} style={{ fontSize: '8.5px', padding: '4px', cursor: 'pointer' }}>
            Double Weapon (Both Ends)
          </button>
          <button className="btn" onClick={onCancel} style={{ fontSize: '8.5px', padding: '4px', cursor: 'pointer', border: '1px solid var(--pb)', background: 'transparent', color: 'var(--inkl)' }}>
            Cancel
          </button>
        </div>
      </div>
    </DialogOverlay>
  );
};
