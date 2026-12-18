/**
 * @module    DebouncedSaveQueue
 * @summary   Manages debounced cloud-save batching, in-flight promise tracking, and optimistic-locking conflict recovery.
 * @exports   DebouncedSaveQueue
 * @reads     pendingStateToSave, conflictStateToSave, activeSavePromise
 * @stateOps  keine (delegates actual save execution via callback)
 * @depends   IStorageAdapter
 * @notHere   Supabase queries, localStorage caching, or character/campaign payload mapping
 */

import type { StoredState } from './IStorageAdapter.ts';
import { logger } from '../../utils/logger.ts';

export class DebouncedSaveQueue {
  private debounceMs: number;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingStateToSave: StoredState | null = null;
  private conflictStateToSave: StoredState | null = null;
  private activeSavePromise: Promise<void> | null = null;

  constructor(debounceMs: number) {
    this.debounceMs = debounceMs;
  }

  public schedule(state: StoredState, onFlush: () => Promise<void>): void {
    this.pendingStateToSave = state;
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = setTimeout(() => {
      onFlush().catch((err) => {
        logger.error('[SupabaseStorageAdapter] Debounced save failed:', err);
      });
    }, this.debounceMs);
  }

  public setPendingState(state: StoredState): void {
    this.pendingStateToSave = state;
  }

  public setConflictState(state: StoredState): void {
    this.conflictStateToSave = state;
  }

  public clearConflict(): void {
    this.conflictStateToSave = null;
  }

  public clear(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.pendingStateToSave = null;
  }

  public async flush(performSave: (state: StoredState) => Promise<void>): Promise<void> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    const stateToSave = this.pendingStateToSave;
    if (!stateToSave) {
      return;
    }

    this.pendingStateToSave = null;
    this.activeSavePromise = performSave(stateToSave);
    try {
      await this.activeSavePromise;
    } catch (err) {
      this.pendingStateToSave = stateToSave;
      throw err;
    } finally {
      this.activeSavePromise = null;
    }
  }

  public async forceFlush(
    clearVersionKeys: () => void,
    performSave: (state: StoredState) => Promise<void>,
    stateOverride?: StoredState
  ): Promise<void> {
    clearVersionKeys();
    const targetState = stateOverride || this.conflictStateToSave || this.pendingStateToSave;
    this.conflictStateToSave = null;
    if (targetState) {
      this.pendingStateToSave = targetState;
    }
    await this.flush(performSave);
  }
}
