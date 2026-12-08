/**
 * @module    DMHeader
 * @summary   Header-Komponente für den Spielleiter-Bildschirm.
 *            Verwaltet und synchronisiert Begegnungs-Metadaten in Echtzeit.
 * @exports   DMHeader
 * @reads     meta.begegnung, meta.ort, meta.xpBudget, meta.xpVerteilt, meta.sitzung
 * @stateOps  CombatState.updateMeta
 * @depends   React, @core/state.js
 */

import React, { useState, useEffect } from 'react';
import { CombatState } from '@core/state.js';
import type { EncounterMeta } from '../../types/combat';
import { UserMenu } from '../auth/UserMenu';
import { CampaignManagerDialog } from './CampaignManagerDialog.tsx';
import { TablePresenceBar } from '../shared/TablePresenceBar.tsx';
import { HeaderAudioButton } from '../shared/HeaderAudioButton.tsx';
import { campaignService } from '../../services/campaign/CampaignService.ts';
import { realtimeManager } from '../../services/network/RealtimeManager.ts';

interface DMHeaderProps {
  meta: EncounterMeta;
}

export const DMHeader: React.FC<DMHeaderProps> = ({ meta }) => {
  const [isCampaignDialogOpen, setIsCampaignDialogOpen] = useState<boolean>(false);
  const [activeCode, setActiveCode] = useState<string>('');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  useEffect(() => {
    const updateCode = async () => {
      const activeId = campaignService.getActiveCampaignId();
      const campaigns = await campaignService.listCampaigns();
      const current = campaigns.find((c) => c.id === activeId) || campaigns[0];
      if (current?.inviteCode) {
        setActiveCode(current.inviteCode);
      } else if (realtimeManager.getCurrentCampaignId()) {
        setActiveCode(realtimeManager.getCurrentCampaignId() || '');
      }
    };
    updateCode();
  }, [isCampaignDialogOpen]);

  const handleChangeMeta = (key: string, value: string) => {
    CombatState.updateMeta(key, value);
  };

  return (
    <div className="hdr" style={{ textAlign: 'center', marginBottom: '10px', position: 'relative', zIndex: 500 }}>
      {/* Top Utility Bar: Live Table presence, Campaign Dashboard & User Menu */}
      <div 
        className="hdr-top-bar no-print" 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          marginBottom: '6px',
          minHeight: '28px',
          borderBottom: '0.5px solid rgba(200, 169, 110, 0.3)',
          paddingBottom: '4px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ 
            fontFamily: 'var(--font-title)', 
            fontSize: '11px', 
            color: 'var(--red)', 
            letterSpacing: '0.5px', 
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            <span>🏰</span>
            <span>DM Screen · Live Encounter Table</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <HeaderAudioButton />
          <TablePresenceBar />
          {activeCode && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(activeCode);
                setIsCopied(true);
                setTimeout(() => setIsCopied(false), 2000);
              }}
              className="hdr-action-btn"
              style={isCopied ? { background: '#065f46', color: '#ffffff', borderColor: '#059669' } : { fontFamily: 'monospace', fontWeight: 'bold' }}
              title={`Active Campaign Invite Code: ${activeCode}. Click to copy for players.`}
            >
              <span>{isCopied ? '✓' : '📋'}</span>
              <span>{isCopied ? 'Copied!' : activeCode}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsCampaignDialogOpen(true)}
            className="hdr-action-btn"
            title="Open Campaign Dashboard (switch, create, duplicate)"
          >
            <span>🎲</span>
            <span>Campaigns</span>
          </button>
          <UserMenu />
        </div>
      </div>

      <CampaignManagerDialog
        isOpen={isCampaignDialogOpen}
        onClose={() => setIsCampaignDialogOpen(false)}
      />
      <h1 style={{ margin: '2px 0' }}>Dungeon Master Combat Sheet</h1>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', margin: '2px 0' }}>
        <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--pb)', maxWidth: '60px' }} />
        <span style={{ color: 'var(--gold)', fontSize: '11px' }}>✦ ❧ ✦</span>
        <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--pb)', maxWidth: '60px' }} />
      </div>
      <div className="hdr-sub" style={{ fontSize: '10px', color: 'var(--inkl)', fontStyle: 'italic', marginBottom: '8px' }}>
        Dungeons &amp; Dragons · 3rd Edition Revised · Core Rules
      </div>
      
      <div className="hdr-meta" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 12px', fontSize: '9px', color: 'var(--inkm)' }}>
        <span>
          Encounter:{' '}
          <input
            type="text"
            className="cinput"
            value={meta.begegnung}
            onChange={(e) => handleChangeMeta('begegnung', e.target.value)}
            placeholder="e.g. Goblin Ambush"
            style={{ width: '120px', fontSize: '9px', height: '15px', padding: '0 2px' }}
          />
        </span>
        <span>
          Location:{' '}
          <input
            type="text"
            className="cinput"
            value={meta.ort}
            onChange={(e) => handleChangeMeta('ort', e.target.value)}
            placeholder="Dungeon, Level..."
            style={{ width: '90px', fontSize: '9px', height: '15px', padding: '0 2px' }}
          />
        </span>
        <span>
          XP Budget:{' '}
          <input
            type="text"
            className="cinput"
            value={meta.xpBudget}
            onChange={(e) => handleChangeMeta('xpBudget', e.target.value)}
            placeholder="0"
            style={{ width: '45px', fontSize: '9px', height: '15px', padding: '0 2px', textAlign: 'center' }}
          />
        </span>
        <span>
          XP Awarded:{' '}
          <input
            type="text"
            className="cinput"
            value={meta.xpVerteilt}
            onChange={(e) => handleChangeMeta('xpVerteilt', e.target.value)}
            placeholder="0"
            style={{ width: '45px', fontSize: '9px', height: '15px', padding: '0 2px', textAlign: 'center' }}
          />
        </span>
        <span>
          Session:{' '}
          <input
            type="text"
            className="cinput"
            value={meta.sitzung}
            onChange={(e) => handleChangeMeta('sitzung', e.target.value)}
            placeholder="#1"
            style={{ width: '30px', fontSize: '9px', height: '15px', padding: '0 2px', textAlign: 'center' }}
          />
        </span>
      </div>
    </div>
  );
};
