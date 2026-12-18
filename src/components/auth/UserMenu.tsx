/**
 * @module    UserMenu
 * @summary   Header auth button and user profile dropdown for Google Social Login.
 */

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext';
import { SyncIndicator } from '../shared/SyncIndicator.tsx';
import { CharacterRosterDialog } from '../player/CharacterRosterDialog.tsx';
import { CampaignManagerDialog } from '../dm/CampaignManagerDialog.tsx';
import { JoinCampaignDialog } from '../dialogs/JoinCampaignDialog.tsx';

import { showCustomAlert } from '@core/ui/components/dialogs.js';
import { getErrorMessage } from '../../utils/errorUtils';
import { logger } from '../../utils/logger.ts';

export const UserMenu: React.FC = () => {
  const { user, profile, isAuthenticated, isLoading, isConfigured, signInWithGoogle, signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isRosterOpen, setIsRosterOpen] = useState(false);
  const [isCampaignOpen, setIsCampaignOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; right: number }>({ top: 0, right: 0 });
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + 5,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updatePosition();
      window.addEventListener('resize', updatePosition);
      window.addEventListener('scroll', updatePosition, true);
      return () => {
        window.removeEventListener('resize', updatePosition);
        window.removeEventListener('scroll', updatePosition, true);
      };
    }
  }, [isOpen]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current && !menuRef.current.contains(target) &&
        dropdownRef.current && !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSignIn = async () => {
    if (!isConfigured) {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert(
          'Local Storage Mode',
          'Cloud authentication requires Supabase credentials. In offline/local guest mode, your characters and campaigns are saved safely in your browser storage.'
        );
      }
      return;
    }

    try {
      setIsLoggingIn(true);
      const res = await signInWithGoogle();
      if (res?.error) {
        if (typeof showCustomAlert === 'function') {
          showCustomAlert('Sign In Failed', res.error.message || 'Could not connect to Google OAuth.');
        }
      }
    } catch (err: unknown) {
      logger.error('[UserMenu] Login failed:', err);
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Sign In Error', getErrorMessage(err, 'Unexpected login error.'));
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const displayName = profile?.name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Adventurer';
  const shortDisplayName = displayName.replace(/\s*\([^)]*\)\s*$/, '').trim() || displayName;
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;

  // Not logged in: Always show Login Button alongside SyncIndicator
  if (!isAuthenticated) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <SyncIndicator />
        <button
          type="button"
          onClick={handleSignIn}
          disabled={isLoading || isLoggingIn}
          className="hdr-action-btn hdr-action-btn-primary"
          title="Sign in with Google to save characters to the cloud"
        >
          <span>🔑</span>
          <span>{isLoggingIn ? 'Signing In...' : 'Sign In'}</span>
        </button>
      </div>
    );
  }

  // Logged in: Show Avatar / User Menu Dropdown
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      <SyncIndicator />

      <div style={{ position: 'relative' }} ref={menuRef}>
        <button
          ref={btnRef}
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="hdr-action-btn"
          style={isOpen ? { background: 'linear-gradient(180deg, #fdf6e2 0%, #d8be7e 100%)', borderColor: 'var(--gold)' } : undefined}
          title={`Open User Menu (${displayName})`}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '0.5px solid var(--pb)',
                flexShrink: 0,
              }}
            />
          ) : (
            <span style={{ fontSize: '11px', flexShrink: 0 }}>👤</span>
          )}
          <span style={{ maxWidth: '95px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {shortDisplayName}
          </span>
          <span style={{ fontSize: '8px', opacity: 0.7, flexShrink: 0 }}>▼</span>
        </button>

        {isOpen &&
          createPortal(
            <div
              ref={dropdownRef}
              style={{
                position: 'fixed',
                top: `${dropdownPos.top}px`,
                right: `${dropdownPos.right}px`,
                width: '215px',
                backgroundColor: '#f4e8c1',
                border: '2px solid var(--pb)',
                borderRadius: '4px',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5), inset 0 0 15px rgba(200, 169, 110, 0.1)',
                padding: '8px 10px',
                zIndex: 99999,
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                pointerEvents: 'auto',
              }}
            >
              {/* User Info Header */}
              <div style={{ borderBottom: '0.5px solid var(--pb)', paddingBottom: '6px' }}>
                <div style={{ fontFamily: 'var(--font-title)', fontSize: '12px', fontWeight: 'bold', color: 'var(--red)' }}>
                  {displayName}
                </div>
                {user?.email && (
                  <div style={{ fontSize: '9.5px', color: 'var(--inkm)', fontFamily: 'var(--font-body)', wordBreak: 'break-all' }}>
                    {user.email}
                  </div>
                )}
                <div style={{ fontSize: '8.5px', color: '#065f46', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                  <span>🟢</span>
                  <span>Cloud Connected (Frankfurt)</span>
                </div>
              </div>

              {/* Actions */}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsRosterOpen(true);
                }}
                className="btn btn-p"
                style={{
                  width: '100%',
                  fontSize: '10.5px',
                  padding: '4px 8px',
                  fontFamily: 'var(--font-title)',
                  background: 'linear-gradient(135deg, #c8a96e, #9a7a2e)',
                  border: '1px solid #8b6914',
                  color: '#ffffff',
                  fontWeight: 'bold',
                  textAlign: 'center',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                }}
              >
                <span>📜</span>
                <span>Character Roster</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsCampaignOpen(true);
                }}
                className="btn"
                style={{
                  width: '100%',
                  fontSize: '10.5px',
                  padding: '4px 8px',
                  fontFamily: 'var(--font-title)',
                  background: 'rgba(200, 169, 110, 0.15)',
                  border: '1px solid var(--pb)',
                  color: 'var(--ink)',
                  fontWeight: 'bold',
                  textAlign: 'center',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                }}
              >
                <span>🎲</span>
                <span>Campaigns (DM)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsJoinOpen(true);
                }}
                className="btn"
                style={{
                  width: '100%',
                  fontSize: '10.5px',
                  padding: '4px 8px',
                  fontFamily: 'var(--font-title)',
                  background: 'rgba(200, 169, 110, 0.1)',
                  border: '1px solid var(--pb)',
                  color: 'var(--ink)',
                  textAlign: 'center',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                }}
              >
                <span>🔗</span>
                <span>Join Campaign</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  signOut();
                }}
                className="btn"
                style={{
                  width: '100%',
                  fontSize: '10px',
                  padding: '4px 8px',
                  fontFamily: 'var(--font-title)',
                  background: 'rgba(139, 26, 26, 0.08)',
                  borderColor: 'rgba(139, 26, 26, 0.4)',
                  color: 'var(--red)',
                  fontWeight: 'bold',
                  textAlign: 'center',
                  cursor: 'pointer',
                }}
              >
                🚪 Sign Out
              </button>
            </div>,
            document.body
          )}
      </div>
      <CharacterRosterDialog isOpen={isRosterOpen} onClose={() => setIsRosterOpen(false)} />
      <CampaignManagerDialog isOpen={isCampaignOpen} onClose={() => setIsCampaignOpen(false)} />
      <JoinCampaignDialog isOpen={isJoinOpen} onClose={() => setIsJoinOpen(false)} />
    </div>
  );
};
