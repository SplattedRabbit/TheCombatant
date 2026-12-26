import React from 'react';
import { DialogOverlay } from './DialogOverlay';

interface FavoredEnemyFooterProps {
  error: string | null;
  onClose: () => void;
  onSave: () => void;
}

export const FavoredEnemyFooter: React.FC<FavoredEnemyFooterProps> = ({
  error,
  onClose,
  onSave,
}) => (
  <>
    {error && (
      <div
        style={{
          background: 'rgba(139, 26, 26, 0.08)',
          border: '0.5px solid var(--red)',
          borderRadius: '2px',
          padding: '5px 8px',
          fontSize: '9.5px',
          color: 'var(--red)',
          marginBottom: '10px',
          textAlign: 'left',
        }}
      >
        ⚠️ {error}
      </div>
    )}

    <div
      style={{
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '8px',
        borderTop: '1px solid var(--pb)',
        paddingTop: '10px',
      }}
    >
      <button
        type="button"
        onClick={onClose}
        className="btn btn-s"
        style={{
          padding: '5px 12px',
          fontSize: '10px',
          fontFamily: 'var(--font-title)',
          cursor: 'pointer',
        }}
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onSave}
        className="btn btn-p"
        style={{
          padding: '5px 14px',
          fontSize: '10px',
          fontWeight: 'bold',
          fontFamily: 'var(--font-title)',
          cursor: 'pointer',
        }}
      >
        Save Favored Enemies
      </button>
    </div>
  </>
);

export { DialogOverlay };
