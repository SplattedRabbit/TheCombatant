/**
 * @module    FeaturesHeaderBar
 * @summary   Top sub-navigation bar for PCFeaturesTab (Class Features / Companions & Familiars, Class ACFs, New Day Reset).
 * @exports   FeaturesHeaderBar
 * @reads     activeTab, hasCompanionOrFamiliar, hasCompanion, hasFamiliar, hasClasses, activeACFCount
 * @stateOps  Calls parent callbacks for sub-tab switching, ACF modal opening, and New Day Reset
 * @depends   React
 * @notHere   Feature filtering/cards -> PCFeaturesTab.tsx
 */

import React from 'react';

interface FeaturesHeaderBarProps {
  activeTab: 'features' | 'companion' | 'familiar';
  setActiveTab: (tab: 'features' | 'companion' | 'familiar') => void;
  hasCompanionOrFamiliar: boolean;
  hasCompanion: boolean;
  hasFamiliar: boolean;
  hasClasses: boolean;
  activeACFCount: number;
  onOpenACFModal: () => void;
  onNewDayReset: () => void;
}

export const FeaturesHeaderBar: React.FC<FeaturesHeaderBarProps> = ({
  activeTab,
  setActiveTab,
  hasCompanionOrFamiliar,
  hasCompanion,
  hasFamiliar,
  hasClasses,
  activeACFCount,
  onOpenACFModal,
  onNewDayReset
}) => {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '0.5px solid var(--pb)', paddingBottom: '4px', marginBottom: '2px' }}>
      {/* Sub-Navigation Tabs */}
      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => setActiveTab('features')}
          className={`btn ${activeTab === 'features' ? 'btn-p' : ''}`}
          style={{
            fontSize: '9.5px',
            padding: '2px 8px',
            fontFamily: 'var(--font-title)',
            fontWeight: 'bold',
          }}
        >
          ⚔️ Class Features
        </button>

        {hasCompanionOrFamiliar && (
          <>
            {hasCompanion && (
              <button
                type="button"
                onClick={() => setActiveTab('companion')}
                className={`btn ${activeTab === 'companion' ? 'btn-p' : ''}`}
                style={{
                  fontSize: '9.5px',
                  padding: '2px 8px',
                  fontFamily: 'var(--font-title)',
                  fontWeight: 'bold',
                }}
              >
                🐾 Companions &amp; Familiars
              </button>
            )}

            {hasFamiliar && !hasCompanion && (
              <button
                type="button"
                onClick={() => setActiveTab('familiar')}
                className={`btn ${activeTab === 'familiar' ? 'btn-p' : ''}`}
                style={{
                  fontSize: '9.5px',
                  padding: '2px 8px',
                  fontFamily: 'var(--font-title)',
                  fontWeight: 'bold',
                }}
              >
                🦇 Companions &amp; Familiars
              </button>
            )}
          </>
        )}
      </div>

      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        {/* Class ACFs Button */}
        {hasClasses && (
          <button
            type="button"
            onClick={onOpenACFModal}
            className="btn btn-s"
            style={{
              fontSize: '8px',
              padding: '2px 8px',
              fontFamily: 'var(--font-title)',
              fontWeight: 'bold',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
              lineHeight: 1,
            }}
            title="Configure Alternative Class Features"
          >
            <span>🎭</span> Class ACFs {activeACFCount > 0 && `(${activeACFCount})`}
          </button>
        )}

        {/* New Day Reset Button */}
        <button
          onClick={onNewDayReset}
          className="btn btn-new-day"
          style={{
            fontSize: '8px',
            padding: '2px 8px',
            fontFamily: 'var(--font-title)',
            fontWeight: 'bold',
            background: 'linear-gradient(135deg, #c8a96e, #9a7a2e)',
            color: 'white',
            border: '0.5px solid var(--red)',
            borderRadius: '2px',
            cursor: 'pointer',
            lineHeight: 1,
          }}
          title="Restore daily abilities"
        >
          New Day Reset 🌅
        </button>
      </div>
    </div>
  );
};
