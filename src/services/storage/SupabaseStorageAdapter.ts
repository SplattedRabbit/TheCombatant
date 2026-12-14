/**
 * @module    SupabaseStorageAdapter
 * @summary   Fassade — implements IStorageAdapter for Supabase PostgreSQL via DebouncedSaveQueue, CharacterCloudRepo, and CampaignCloudRepo.
 * @exports   SupabaseStorageAdapter, CLOUD_CACHE_PREFIX, DEFAULT_DEBOUNCE_MS
 * @reads     localStorage (`dd_cloud_cache_*`, `dnd_active_char_*`, `dnd_active_camp_*`), CombatState via isHostSession
 * @stateOps  keine (receives state snapshots via saveState / returns loaded state)
 * @depends   DebouncedSaveQueue, CharacterCloudRepo, CampaignCloudRepo, IStorageAdapter, supabaseClient, isHostSession
 * @notHere   Raw Supabase table queries (see CharacterCloudRepo.ts, CampaignCloudRepo.ts) or debounce timer internals (see DebouncedSaveQueue.ts)
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase as defaultSupabaseClient } from '../supabase/supabaseClient.ts';
import type {
  IStorageAdapter,
  SaveStateOptions,
  StoredCharacterData,
  StoredState,
  SyncStatus,
  SyncStatusEvent,
  SyncStatusListener,
} from './IStorageAdapter.ts';
import type { Database } from '../supabase/database.types.ts';
import { getErrorMessage } from '../../utils/errorUtils.ts';
import type { CharacterSummary } from '../../types/character.ts';
import type { CampaignSummary } from '../../types/campaign.ts';
import { logger } from '../../utils/logger.ts';
import { isHostSession } from '../../../js/state.js';
import { DebouncedSaveQueue } from './DebouncedSaveQueue.ts';
import {
  type CloudRepoContext,
  resolveLocalPC,
  isolateCharacterState,
  saveActiveCharacter,
  loadActiveCharacterState,
  saveCharacter as repoSaveCharacter,
  loadCharacter as repoLoadCharacter,
  listCharacters as repoListCharacters,
  deleteCharacter as repoDeleteCharacter,
} from './CharacterCloudRepo.ts';
import {
  saveActiveCampaign,
  saveCampaign as repoSaveCampaign,
  loadCampaign as repoLoadCampaign,
  listCampaigns as repoListCampaigns,
  deleteCampaign as repoDeleteCampaign,
} from './CampaignCloudRepo.ts';

export const CLOUD_CACHE_PREFIX = 'dd_cloud_cache_';
export const DEFAULT_DEBOUNCE_MS = 800;

export class SupabaseStorageAdapter implements IStorageAdapter {
  readonly name = 'supabase';

  private userId: string;
  private activeCharacterId: string | null = null;
  private activeCampaignId: string | null = null;
  private client: SupabaseClient<Database>;
  private saveQueue: DebouncedSaveQueue;

  private listeners: Set<SyncStatusListener> = new Set();
  private lastStatus: SyncStatus = 'idle';
  private lastSyncedAt: Date | null = null;
  private idleResetTimer: ReturnType<typeof setTimeout> | null = null;
  private knownUpdatedAt = new Map<string, string>();

  constructor(
    userId: string,
    options?: {
      client?: SupabaseClient<Database>;
      activeCharacterId?: string | null;
      activeCampaignId?: string | null;
      debounceMs?: number;
    }
  ) {
    this.userId = userId;
    this.client = options?.client || defaultSupabaseClient;
    const storedCharId = typeof localStorage !== 'undefined' ? localStorage.getItem(`dnd_active_char_${userId}`) : null;
    const storedCampId = typeof localStorage !== 'undefined' ? localStorage.getItem(`dnd_active_camp_${userId}`) : null;
    this.activeCharacterId = options?.activeCharacterId || storedCharId || null;
    this.activeCampaignId = options?.activeCampaignId || storedCampId || null;
    this.saveQueue = new DebouncedSaveQueue(options?.debounceMs ?? DEFAULT_DEBOUNCE_MS);
  }

  private get repoContext(): CloudRepoContext {
    return {
      client: this.client,
      userId: this.userId,
      knownUpdatedAt: this.knownUpdatedAt,
      getActiveCharacterId: () => this.activeCharacterId,
      setActiveCharacterId: (id) => this.setActiveCharacterId(id),
      getActiveCampaignId: () => this.activeCampaignId,
      setActiveCampaignId: (id) => this.setActiveCampaignId(id),
    };
  }

  public setCharacterId(characterId: string | null): void {
    this.setActiveCharacterId(characterId);
  }

  public getCharacterId(): string | null {
    return this.activeCharacterId;
  }

  public setActiveCharacterId(characterId: string | null): void {
    this.activeCharacterId = characterId;
    try {
      if (typeof localStorage !== 'undefined') {
        if (characterId) {
          localStorage.setItem(`dnd_active_char_${this.userId}`, characterId);
        } else {
          localStorage.removeItem(`dnd_active_char_${this.userId}`);
        }
      }
    } catch {}
  }

  public getActiveCharacterId(): string | null {
    return this.activeCharacterId;
  }

  public setCampaignId(campaignId: string | null): void {
    this.setActiveCampaignId(campaignId);
  }

  public getCampaignId(): string | null {
    return this.activeCampaignId;
  }

  public setActiveCampaignId(campaignId: string | null): void {
    this.activeCampaignId = campaignId;
    try {
      if (typeof localStorage !== 'undefined') {
        if (campaignId) {
          localStorage.setItem(`dnd_active_camp_${this.userId}`, campaignId);
        } else {
          localStorage.removeItem(`dnd_active_camp_${this.userId}`);
        }
      }
    } catch {}
  }

  public getActiveCampaignId(): string | null {
    return this.activeCampaignId;
  }

  private getCacheKey(): string {
    return `${CLOUD_CACHE_PREFIX}${this.userId}`;
  }

  private getLocalStorage(): Storage | null {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
    return null;
  }

  private saveToLocalCache(data: StoredState | StoredCharacterData): void {
    try {
      this.getLocalStorage()?.setItem(this.getCacheKey(), JSON.stringify(data));
    } catch (err) {
      console.warn('[SupabaseStorageAdapter] Failed to write local cache:', err);
    }
  }

  private loadFromLocalCache(): StoredState | null {
    try {
      const raw = this.getLocalStorage()?.getItem(this.getCacheKey());
      return raw ? (JSON.parse(raw) as StoredState) : null;
    } catch {
      return null;
    }
  }

  private notify(status: SyncStatus, error?: Error): void {
    this.lastStatus = status;
    if (status === 'saved') {
      this.lastSyncedAt = new Date();
      this.saveQueue.clearConflict();
    }

    const event: SyncStatusEvent = {
      status,
      adapterName: this.name,
      lastSyncedAt: this.lastSyncedAt,
      error: error || null,
    };

    this.listeners.forEach((listener) => {
      try {
        listener(event);
      } catch (err) {
        console.error('[SupabaseStorageAdapter] Listener error:', err);
      }
    });

    if (status === 'saved') {
      if (this.idleResetTimer) clearTimeout(this.idleResetTimer);
      this.idleResetTimer = setTimeout(() => {
        this.notify('idle');
      }, 2000);
    }
  }

  saveState(state: StoredState, options?: SaveStateOptions): void {
    const isDmSession = isHostSession(state);
    if (!isDmSession && Array.isArray(state?.combatants) && state.combatants.length > 1) {
      const { pc } = resolveLocalPC(state.combatants, this.activeCharacterId, {
        allowSingleFallback: true,
      });
      if (pc) {
        this.saveToLocalCache(isolateCharacterState(state, pc));
      } else {
        return;
      }
    } else {
      this.saveToLocalCache(state);
    }

    if (options?.localOnly) {
      return;
    }

    // Pause automatic cloud writes while an unresolved conflict is active;
    // keep local cache and conflictState up to date until user resolves it.
    if (this.lastStatus === 'conflict') {
      this.saveQueue.setConflictState(state);
      return;
    }

    this.notify('saving');
    this.saveQueue.schedule(state, () => this.flushPendingSaves());
  }

  public getLastStatus(): SyncStatus {
    return this.lastStatus;
  }

  public async forceFlushPendingSaves(stateOverride?: StoredState): Promise<void> {
    await this.saveQueue.forceFlush(
      () => {
        if (this.activeCharacterId) this.knownUpdatedAt.delete(`char:${this.activeCharacterId}`);
        if (this.activeCampaignId) this.knownUpdatedAt.delete(`camp:${this.activeCampaignId}`);
      },
      (state) => this.performCloudSave(state),
      stateOverride
    );
  }

  async flushPendingSaves(): Promise<void> {
    if (this.lastStatus === 'conflict') {
      return;
    }
    await this.saveQueue.flush((state) => this.performCloudSave(state));
  }

  private async performCloudSave(state: StoredState): Promise<void> {
    try {
      this.notify('saving');
      const isDmSession = isHostSession(state);
      logger.log(
        `%c[SupabaseStorage] Performing cloud save (${isDmSession ? 'DM Campaign: ' + (this.activeCampaignId || 'new') : 'PC Character: ' + (this.activeCharacterId || 'new')}) for user: ${this.userId}`,
        'color: #0284c7;'
      );

      const result = isDmSession
        ? await saveActiveCampaign(this.repoContext, state)
        : await saveActiveCharacter(this.repoContext, state);

      if (result.conflict) {
        this.saveQueue.setConflictState(state);
        this.notify('conflict', new Error(result.conflictMessage || 'Newer changes exist in the cloud.'));
        return;
      }

      this.notify('saved');
    } catch (err: unknown) {
      const pgErr = err as { code?: string; message?: string; details?: string; hint?: string };
      this.saveQueue.setPendingState(state);
      console.error(
        '[SupabaseStorage] Cloud save failed | Code:',
        pgErr?.code,
        '| Message:',
        pgErr?.message,
        '| Details:',
        pgErr?.details,
        '| Hint:',
        pgErr?.hint,
        err
      );
      this.notify('error', err instanceof Error ? err : new Error(getErrorMessage(err)));
    }
  }

  async loadState(): Promise<StoredState | null> {
    const cached = this.loadFromLocalCache();
    try {
      if (this.activeCampaignId && isHostSession(cached)) {
        const campData = await repoLoadCampaign(this.repoContext, this.activeCampaignId);
        if (campData) {
          this.saveToLocalCache(campData);
          this.notify('saved');
          return campData;
        }
        return cached;
      }

      const cloudData = await loadActiveCharacterState(this.repoContext);
      if (cloudData) {
        const snapshot = cloudData as StoredState;
        // Loading a character row must never flip a player/choice session back into DM/host mode
        const cachedRole = cached?.session?.role || cached?.mode;
        if (cachedRole === 'choice' || cachedRole === 'player' || isHostSession(snapshot)) {
          const targetMode = cachedRole === 'choice' ? 'choice' : 'player';
          snapshot.mode = targetMode;
          snapshot.session = { ...(snapshot.session || {}), role: targetMode };
        }
        this.saveToLocalCache(snapshot);
        this.notify('saved');
        return snapshot;
      }
    } catch (err) {
      console.warn('[SupabaseStorageAdapter] Cloud load failed, attempting local cache fallback:', err);
    }

    return cached;
  }

  async clearState(): Promise<void> {
    this.saveQueue.clear();
    try {
      this.getLocalStorage()?.removeItem(this.getCacheKey());
      this.notify('idle');
    } catch (err) {
      console.error('[SupabaseStorageAdapter] Failed to clear state:', err);
    }
  }

  async saveCharacter(characterId: string, characterData: StoredCharacterData): Promise<void> {
    try {
      this.notify('saving');
      const result = await repoSaveCharacter(this.repoContext, characterId, characterData);
      if (result.skipped) return;
      this.notify('saved');
    } catch (err: unknown) {
      console.error(`[SupabaseStorageAdapter] Failed to save character ${characterId}:`, err);
      this.notify('error', err instanceof Error ? err : new Error(getErrorMessage(err)));
      throw err;
    }
  }

  async loadCharacter(characterId: string): Promise<StoredCharacterData | null> {
    try {
      return await repoLoadCharacter(this.repoContext, characterId);
    } catch (err) {
      console.error(`[SupabaseStorageAdapter] Failed to load character ${characterId}:`, err);
      return null;
    }
  }

  async listCharacters(): Promise<CharacterSummary[]> {
    try {
      return await repoListCharacters(this.repoContext);
    } catch (err) {
      console.error('[SupabaseStorageAdapter] Failed to list characters from cloud:', err);
      return [];
    }
  }

  async deleteCharacter(characterId: string): Promise<void> {
    try {
      this.notify('saving');
      await repoDeleteCharacter(this.repoContext, characterId);
      this.notify('saved');
    } catch (err: unknown) {
      console.error(`[SupabaseStorageAdapter] Failed to delete character ${characterId}:`, err);
      this.notify('error', err instanceof Error ? err : new Error(getErrorMessage(err)));
    }
  }

  async saveCampaign(
    campaignId: string,
    encounterState: StoredState,
    metadata?: { name?: string; description?: string; inviteCode?: string }
  ): Promise<void> {
    try {
      this.notify('saving');
      await repoSaveCampaign(this.repoContext, campaignId, encounterState, metadata);
      this.notify('saved');
    } catch (err: unknown) {
      console.error('[SupabaseStorage] Failed to save campaign:', campaignId, '| Error:', getErrorMessage(err), err);
      this.notify('error', err instanceof Error ? err : new Error(getErrorMessage(err)));
      throw err;
    }
  }

  async loadCampaign(campaignId: string): Promise<StoredState | null> {
    try {
      return await repoLoadCampaign(this.repoContext, campaignId);
    } catch (err: unknown) {
      console.error('[SupabaseStorage] Failed to load campaign:', campaignId, '| Error:', getErrorMessage(err), err);
      return null;
    }
  }

  async listCampaigns(): Promise<CampaignSummary[]> {
    try {
      return await repoListCampaigns(this.repoContext);
    } catch (err: unknown) {
      console.error('[SupabaseStorage] Failed to list campaigns from cloud | Error:', getErrorMessage(err), err);
      return [];
    }
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    try {
      this.notify('saving');
      await repoDeleteCampaign(this.repoContext, campaignId);
      this.notify('saved');
    } catch (err: unknown) {
      console.error(`[SupabaseStorageAdapter] Failed to delete campaign ${campaignId}:`, err);
      this.notify('error', err instanceof Error ? err : new Error(getErrorMessage(err)));
    }
  }

  onSyncStatusChange(listener: SyncStatusListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
