import React, { useState } from 'react';
import { useSyncStatus } from '../../hooks/useSyncStatus.ts';
import { storageService } from '../../services/storage/StorageService.ts';
import { showCustomAlert, showCustomConfirm } from '@core/ui/components/dialogs.js';
import { getErrorMessage } from '../../utils/errorUtils';
import { logger } from '../../utils/logger.ts';

export const SyncIndicator: React.FC = () => {
  const { status, adapterName, lastSyncedAt, error, flushPendingSaves } = useSyncStatus();
  const [isFlushing, setIsFlushing] = useState(false);

  const handleManualSync = async () => {
    try {
      if (adapterName === 'local') {
        if (typeof showCustomAlert === 'function') {
          showCustomAlert(
            'Local Storage Mode',
            'Your characters and encounters are saved safely in your local browser storage. To sync across multiple devices and access live DM campaigns, click "Sign In" with Google.'
          );
        }
        return;
      }

      if (status === 'conflict') {
        if (typeof showCustomConfirm === 'function') {
          showCustomConfirm(
            'Cloud Sync Conflict',
            'A newer version of this data is saved in the cloud (e.g. from another tab or device).<br/><br/>• <b>Load Cloud Version:</b> Reload the page and load the latest cloud state.<br/>• <b>Keep Local & Overwrite:</b> Keep your local changes and overwrite the cloud version.',
            () => window.location.reload(),
            () => {
              storageService.forceFlushPendingSaves().catch((err) => {
                logger.error('[SyncIndicator] Force flush failed:', err);
              });
            },
            'Load Cloud Version',
            'Keep Local & Overwrite'
          );
        }
        return;
      }

      setIsFlushing(true);
      await flushPendingSaves();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert(
          'Cloud Synchronization',
          'Cloud sync completed successfully. All active character changes are backed up.'
        );
      }
    } catch (err: unknown) {
      logger.error('[SyncIndicator] Manual sync failed:', err);
      if (typeof showCustomAlert === 'function') {
        showCustomAlert(
          'Sync Error',
          `Could not synchronize with cloud: ${getErrorMessage(err, 'Network error')}. Local cache is still active.`
        );
      }
    } finally {
      setTimeout(() => setIsFlushing(false), 500);
    }
  };

  // Format last sync time string
  const formatTime = (d: Date | null) => {
    if (!d) return null;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const timeStr = formatTime(lastSyncedAt);

  // Configuration based on adapter and status
  let icon = '☁️';
  let label = 'Cloud';
  let title = 'Cloud synchronization active. Click for details.';

  if (adapterName === 'local') {
    icon = '💾';
    label = 'Local';
    title = 'Local Guest Mode: Data stored in browser. Click for info.';
  } else if (status === 'saving' || isFlushing) {
    icon = '🔄';
    label = 'Saving...';
    title = 'Saving changes to cloud...';
  } else if (status === 'saved') {
    icon = '✓';
    label = 'Saved';
    title = timeStr ? `Saved to cloud (${timeStr}). Click to force sync.` : 'Saved to cloud. Click to force sync.';
  } else if (status === 'conflict') {
    icon = '⚠️';
    label = 'Conflict';
    title = 'Sync conflict: newer changes exist in the cloud. Click to resolve.';
  } else if (status === 'error') {
    icon = '⚠️';
    label = 'Offline';
    title = error ? `Sync Error: ${error.message}. Local cache active.` : 'Sync Error: Local cache active.';
  }

  const showLabel =
    status === 'saving' ||
    isFlushing ||
    status === 'conflict' ||
    status === 'error';

  return (
    <button
      type="button"
      onClick={handleManualSync}
      className="hdr-action-btn"
      title={title}
      style={{
        cursor: 'pointer',
        userSelect: 'none',
        padding: showLabel ? undefined : '2px 6px',
      }}
    >
      <span
        style={{
          display: 'inline-block',
          fontSize: status === 'saved' ? '11px' : '10px',
          animation: status === 'saving' || isFlushing ? 'spin 1s linear infinite' : 'none',
        }}
      >
        {icon}
      </span>
      {showLabel && <span>{label}</span>}
    </button>
  );
};
