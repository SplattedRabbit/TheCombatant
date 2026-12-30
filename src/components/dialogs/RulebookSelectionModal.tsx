/**
 * @module    RulebookSelectionModal
 * @summary   Portal modal for selecting allowed D&D 3.5e rulebooks per character (mandatory first-time prompt or editable from System menu).
 * @exports   RulebookSelectionModal
 * @reads     initialSources, isRequired
 * @stateOps  onSave
 * @depends   RULEBOOK_SOURCES, ALL_CHARACTER_SOURCES, ensureValidAllowedSources, createPortal
 * @notHere   Context storage -> RulebookContext.tsx
 */

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ALL_CHARACTER_SOURCES,
  RULEBOOK_SOURCES,
  ensureValidAllowedSources,
  type RulebookSourceId,
} from '@core/rules.js';

interface RulebookSelectionModalProps {
  isOpen: boolean;
  characterName?: string;
  initialSources?: RulebookSourceId[];
  isRequired?: boolean;
  onSave: (sources: RulebookSourceId[]) => void;
  onClose?: () => void;
}

export const RulebookSelectionModal: React.FC<RulebookSelectionModalProps> = ({
  isOpen,
  characterName,
  initialSources,
  isRequired = false,
  onSave,
  onClose,
}) => {
  const [selected, setSelected] = useState<RulebookSourceId[]>(() =>
    ensureValidAllowedSources(initialSources ?? ALL_CHARACTER_SOURCES)
  );

  useEffect(() => {
    if (isOpen) {
      setSelected(ensureValidAllowedSources(initialSources ?? ALL_CHARACTER_SOURCES));
    }
  }, [isOpen, initialSources]);

  if (!isOpen) return null;

  const toggleSource = (id: RulebookSourceId, required: boolean) => {
    if (required) return;
    setSelected((prev) =>
      prev.includes(id)
        ? ensureValidAllowedSources(prev.filter((s) => s !== id))
        : ensureValidAllowedSources([...prev, id])
    );
  };

  const content = (
    <div
      id="rulebookSelectionOverlay"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(15, 10, 5, 0.74)',
        backdropFilter: 'blur(3px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        boxSizing: 'border-box',
      }}
      onClick={(e) => {
        if (!isRequired && onClose && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="custom-alert-box"
        style={{
          width: '480px',
          maxWidth: '95vw',
          background: 'var(--p, #fdf6e2)',
          border: '2px solid var(--pb, #c8a96e)',
          borderRadius: '8px',
          padding: '18px 20px',
          boxShadow: '0 16px 48px rgba(0,0,0,0.55)',
          color: 'var(--ink)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          boxSizing: 'border-box',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1.5px solid var(--pb)', paddingBottom: '8px' }}>
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-title)', fontSize: '16px', color: 'var(--red)' }}>
              📚 Allowed Rulebooks
            </h2>
            <div style={{ fontSize: '11.5px', color: 'var(--inkm)', marginTop: '2px' }}>
              {isRequired
                ? `Choose which D&D 3.5e books ${characterName || 'this character'} uses.`
                : `Update allowed sources for ${characterName || 'this character'}.`}
            </div>
          </div>
          {!isRequired && onClose && (
            <button type="button" className="btn" onClick={onClose} style={{ padding: '2px 8px', fontSize: '13px' }}>
              ✕
            </button>
          )}
        </div>

        {/* Presets */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            style={{ fontSize: '11px', padding: '4px 10px' }}
            onClick={() => setSelected(['phb', 'dmg'])}
          >
            Core Only (PHB + DMG)
          </button>
          <button
            type="button"
            className="btn"
            style={{ fontSize: '11px', padding: '4px 10px' }}
            onClick={() => setSelected([...ALL_CHARACTER_SOURCES])}
          >
            All Books ({RULEBOOK_SOURCES.length})
          </button>
        </div>

        {/* Source Checkboxes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {RULEBOOK_SOURCES.map((src) => {
            const isChecked = selected.includes(src.id);
            return (
              <label
                key={src.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: isChecked ? '1.5px solid var(--red)' : '1px solid var(--pb)',
                  background: isChecked ? 'rgba(139, 26, 26, 0.08)' : 'rgba(200, 169, 110, 0.1)',
                  cursor: src.required ? 'default' : 'pointer',
                  fontSize: '12.5px',
                }}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={src.required}
                  onChange={() => toggleSource(src.id, src.required)}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--red)' }}
                />
                <span style={{ fontFamily: 'var(--font-title)', fontWeight: 700, color: 'var(--red)', minWidth: '42px' }}>
                  {src.shortLabel}
                </span>
                <span style={{ flex: 1, color: 'var(--ink)' }}>{src.label}</span>
                {src.required && (
                  <span style={{ fontSize: '10px', color: 'var(--inkm)', fontStyle: 'italic' }}>Required</span>
                )}
              </label>
            );
          })}
        </div>

        <div style={{ fontSize: '11px', color: 'var(--inkm)', fontStyle: 'italic' }}>
          Existing classes, feats, and spells on your character are never deleted. Party auras and custom homebrew always remain available.
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '4px' }}>
          {!isRequired && onClose && (
            <button type="button" className="btn" onClick={onClose} style={{ padding: '6px 14px', fontSize: '12px' }}>
              Cancel
            </button>
          )}
          <button
            type="button"
            className="btn btn-p"
            onClick={() => {
              onSave(ensureValidAllowedSources(selected));
              onClose?.();
            }}
            style={{ padding: '6px 18px', fontSize: '12px', fontFamily: 'var(--font-title)', fontWeight: 700 }}
          >
            Save Rulebooks
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
};
