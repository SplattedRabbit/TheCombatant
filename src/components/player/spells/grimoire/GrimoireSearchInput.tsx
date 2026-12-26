import React from 'react';

interface GrimoireSearchInputProps {
  value: string;
  onChange: (value: string) => void;
}

export const GrimoireSearchInput: React.FC<GrimoireSearchInputProps> = ({ value, onChange }) => (
  <div style={{ position: 'relative' }}>
    <input
      type="text"
      placeholder="🔍 Filter..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="cinput"
      style={{
        fontSize: '7.5px',
        height: '17px',
        width: '75px',
        padding: '0 4px',
        borderRadius: '2px',
        borderColor: 'var(--pb)',
      }}
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        style={{
          position: 'absolute',
          right: '2px',
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'transparent',
          border: 'none',
          color: 'var(--inkl)',
          fontSize: '7px',
          cursor: 'pointer',
        }}
      >
        ✕
      </button>
    )}
  </div>
);
