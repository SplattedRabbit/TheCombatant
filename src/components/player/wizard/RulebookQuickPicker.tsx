/**
 * @module    RulebookQuickPicker
 * @summary   Compact inline rulebook pill selector for Character Wizard Step 1.
 * @exports   RulebookQuickPicker
 * @reads     keine
 * @stateOps  onChange
 * @depends   RULEBOOK_SOURCES, ensureValidAllowedSources
 */

import React from 'react';
import {
  ALL_CHARACTER_SOURCES,
  RULEBOOK_SOURCES,
  ensureValidAllowedSources,
  type RulebookSourceId,
} from '@core/rules.js';

interface RulebookQuickPickerProps {
  value: RulebookSourceId[];
  onChange: (next: RulebookSourceId[]) => void;
}

export const RulebookQuickPicker: React.FC<RulebookQuickPickerProps> = ({ value, onChange }) => {
  const toggle = (id: RulebookSourceId, required: boolean) => {
    if (required) return;
    onChange(
      value.includes(id)
        ? ensureValidAllowedSources(value.filter((s) => s !== id))
        : ensureValidAllowedSources([...value, id])
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
        <label style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--red)', letterSpacing: '0.5px' }}>
          📚 Allowed Rulebooks
        </label>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            type="button"
            className="btn"
            style={{ fontSize: '10px', padding: '1px 7px' }}
            onClick={() => onChange(['phb', 'dmg'])}
          >
            Core Only
          </button>
          <button
            type="button"
            className="btn"
            style={{ fontSize: '10px', padding: '1px 7px' }}
            onClick={() => onChange([...ALL_CHARACTER_SOURCES])}
          >
            All ({RULEBOOK_SOURCES.length})
          </button>
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {RULEBOOK_SOURCES.map((src) => {
          const active = value.includes(src.id);
          return (
            <button
              key={src.id}
              type="button"
              disabled={src.required}
              onClick={() => toggle(src.id, src.required)}
              title={`${src.label}${src.required ? ' (Required)' : ''}`}
              style={{
                padding: '4px 10px',
                borderRadius: '14px',
                border: active ? '1px solid var(--red)' : '1px solid var(--pb)',
                background: active ? 'var(--red)' : 'rgba(200, 169, 110, 0.14)',
                color: active ? '#fff' : 'var(--inkm)',
                fontFamily: 'var(--font-title)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: src.required ? 'default' : 'pointer',
                opacity: src.required ? 0.9 : 1,
              }}
            >
              {active ? '✓ ' : ''}{src.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
};
