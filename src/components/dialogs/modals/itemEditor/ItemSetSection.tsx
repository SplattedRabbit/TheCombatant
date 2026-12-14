/**
 * @module    ItemSetSection
 * @summary   Item Set assignment and custom item set editor section for ItemEditorModal.
 * @exports   ItemSetSection, CustomSetDraft
 */

import React, { useState } from 'react';
import { getItemSetRegistry } from '@core/rules.js';

import type { Combatant, ItemEffect } from '../../../../types/combat';

export interface CustomSetBonusDraft {
  requiredPieces: number;
  description: string;
  effects?: ItemEffect[];
}

export interface CustomSetDraft {
  id: string;
  name: string;
  totalPieces: number;
  description?: string;
  bonuses: CustomSetBonusDraft[];
}

interface ItemSetSectionProps {
  pc: Partial<Combatant> | null | undefined;
  setId: string;
  onSetIdChange: (nextSetId: string) => void;
  customSetDraft: CustomSetDraft | null;
  onCustomSetDraftChange: (draft: CustomSetDraft | null) => void;
}

function slugifySetId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return base || `custom_set_${Date.now().toString(36)}`;
}

export const ItemSetSection: React.FC<ItemSetSectionProps> = ({
  pc,
  setId,
  onSetIdChange,
  customSetDraft,
  onCustomSetDraftChange,
}) => {
  const registry = getItemSetRegistry(pc);
  const allSets = Object.values(registry);
  const selectedSet = setId ? registry[setId] : null;
  const isCustomSelected = Boolean(selectedSet?.isCustom || (customSetDraft && customSetDraft.id === setId));
  const [editorOpen, setEditorOpen] = useState(false);

  const handleOpenNewSet = () => {
    const draftId = `custom_set_${Date.now().toString(36)}`;
    const draft: CustomSetDraft = {
      id: draftId,
      name: '',
      totalPieces: 4,
      bonuses: [{ requiredPieces: 2, description: '', effects: [] }],
    };
    onCustomSetDraftChange(draft);
    onSetIdChange(draftId);
    setEditorOpen(true);
  };

  const handleEditSelectedCustomSet = () => {
    if (!selectedSet) return;
    onCustomSetDraftChange({
      id: selectedSet.id,
      name: selectedSet.name || '',
      totalPieces: Number(selectedSet.totalPieces) || 4,
      description: selectedSet.description || '',
      bonuses: Array.isArray(selectedSet.bonuses) && selectedSet.bonuses.length > 0
        ? JSON.parse(JSON.stringify(selectedSet.bonuses))
        : [{ requiredPieces: 2, description: '', effects: [] }],
    });
    setEditorOpen(true);
  };

  const updateDraft = (updater: (prev: CustomSetDraft) => CustomSetDraft) => {
    if (!customSetDraft) return;
    onCustomSetDraftChange(updater(customSetDraft));
  };

  const handleSelectChange = (nextId: string) => {
    onSetIdChange(nextId);
    if (!nextId) {
      onCustomSetDraftChange(null);
      setEditorOpen(false);
    } else if (customSetDraft && customSetDraft.id !== nextId) {
      setEditorOpen(false);
    }
  };

  return (
    <div
      style={{
        background: 'rgba(21, 128, 61, 0.06)',
        border: '1px solid rgba(21, 128, 61, 0.28)',
        borderLeft: '3px solid #15803d',
        borderRadius: '4px',
        padding: '8px 10px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <label
          style={{
            fontSize: '10px',
            fontWeight: 'bold',
            fontFamily: 'var(--font-title)',
            color: '#15803d',
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
          }}
        >
          🧩 Item Set Membership (Optional)
        </label>
        <div style={{ display: 'flex', gap: '4px' }}>
          {isCustomSelected && !editorOpen && (
            <button
              type="button"
              onClick={handleEditSelectedCustomSet}
              className="btn"
              style={{ fontSize: '9px', padding: '1px 6px' }}
            >
              ✏️ Edit Set
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenNewSet}
            className="btn"
            style={{ fontSize: '9px', padding: '1px 6px', borderColor: '#15803d', color: '#15803d' }}
          >
            + New Custom Set
          </button>
        </div>
      </div>

      <select
        value={setId}
        onChange={(e) => handleSelectChange(e.target.value)}
        className="cinput"
        style={{
          width: '100%',
          padding: '4px 8px',
          fontSize: '11px',
          fontFamily: 'var(--font-body)',
          color: 'var(--ink)',
          background: 'rgba(255, 255, 255, 0.85)',
          border: '1px solid var(--pb)',
          borderRadius: '3px',
        }}
      >
        <option value="">— No Item Set —</option>
        {allSets.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({s.isCustom ? 'Custom' : 'MIC'})
          </option>
        ))}
        {customSetDraft && !registry[customSetDraft.id] && (
          <option value={customSetDraft.id}>
            {customSetDraft.name.trim() || 'New Custom Set'} (Unsaved)
          </option>
        )}
      </select>

      {editorOpen && customSetDraft && (
        <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed rgba(21, 128, 61, 0.3)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: '6px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '9px', fontWeight: 'bold', color: 'var(--inkm)', marginBottom: '2px' }}>
                Set Name:
              </label>
              <input
                type="text"
                value={customSetDraft.name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  updateDraft((prev) => {
                    const isAutoSlug = !registry[prev.id];
                    const nextId = isAutoSlug && nextName.trim() ? slugifySetId(nextName) : prev.id;
                    if (nextId !== prev.id) {
                      onSetIdChange(nextId);
                    }
                    return { ...prev, id: nextId, name: nextName };
                  });
                }}
                placeholder="e.g. Armor of the Awakened Core"
                className="cinput"
                style={{ width: '100%', padding: '3px 6px', fontSize: '11px' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '9px', fontWeight: 'bold', color: 'var(--inkm)', marginBottom: '2px' }}>
                Total Pieces:
              </label>
              <input
                type="number"
                min={2}
                max={12}
                value={customSetDraft.totalPieces}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    totalPieces: Math.max(2, Math.min(12, parseInt(e.target.value, 10) || 4)),
                  }))
                }
                className="cinput"
                style={{ width: '100%', padding: '3px 6px', fontSize: '11px' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '9px', fontWeight: 'bold', color: 'var(--inkm)' }}>
              Set Bonuses (by Equipped Pieces):
            </span>
            <button
              type="button"
              onClick={() =>
                updateDraft((prev) => ({
                  ...prev,
                  bonuses: [...prev.bonuses, { requiredPieces: Math.min(prev.totalPieces, prev.bonuses.length + 2), description: '', effects: [] }],
                }))
              }
              className="btn"
              style={{ fontSize: '9px', padding: '1px 6px' }}
            >
              + Add Threshold
            </button>
          </div>

          {customSetDraft.bonuses.map((bonus, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '62px 1fr 24px', gap: '4px', alignItems: 'center' }}>
              <input
                type="number"
                min={2}
                max={customSetDraft.totalPieces}
                value={bonus.requiredPieces}
                onChange={(e) => {
                  const req = Math.max(2, parseInt(e.target.value, 10) || 2);
                  updateDraft((prev) => ({
                    ...prev,
                    bonuses: prev.bonuses.map((b, i) => (i === idx ? { ...b, requiredPieces: req } : b)),
                  }));
                }}
                title="Required equipped pieces"
                className="cinput"
                style={{ padding: '3px 5px', fontSize: '10.5px' }}
              />
              <input
                type="text"
                value={bonus.description}
                onChange={(e) => {
                  const desc = e.target.value;
                  updateDraft((prev) => ({
                    ...prev,
                    bonuses: prev.bonuses.map((b, i) => (i === idx ? { ...b, description: desc } : b)),
                  }));
                }}
                placeholder="e.g. Overflowing Life Essence: Gain 2x spell level temp HP..."
                className="cinput"
                style={{ padding: '3px 6px', fontSize: '10.5px' }}
              />
              <button
                type="button"
                onClick={() =>
                  updateDraft((prev) => ({
                    ...prev,
                    bonuses: prev.bonuses.filter((_, i) => i !== idx),
                  }))
                }
                className="xbtn"
                style={{ fontSize: '9px', padding: '2px 4px' }}
                title="Remove threshold"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
