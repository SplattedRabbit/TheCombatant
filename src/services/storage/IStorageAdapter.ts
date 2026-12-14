/**
 * @module    IStorageAdapter
 * @summary   Interface and type contracts for storage adapters (LocalStorage, Supabase, etc.)
 *            supporting full state persistence, entity-level hooks, multi-character/multi-campaign
 *            indexes, and sync status events.
 */

import type { CharacterSummary } from '../../types/character.ts';
import type { CampaignSummary } from '../../types/campaign.ts';
import type { Combatant, EncounterMeta, SessionInfo, Concentration, CombatLogEntry } from '../../types/combat.ts';

export type StoredState = {
  combatants?: Array<Partial<Combatant>>;
  meta?: Partial<EncounterMeta>;
  session?: Partial<SessionInfo>;
  concentrations?: Concentration[];
  combatLog?: CombatLogEntry[];
  mode?: string;
  round?: number;
  turn?: number;
  activeIdx?: number;
  inviteCode?: string;
  name?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
};
export type StoredCharacterData = StoredState | Partial<Combatant>;

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

export interface SyncStatusEvent {
  status: SyncStatus;
  adapterName: string;
  error?: Error | null;
  lastSyncedAt?: Date | null;
}

export type SyncStatusListener = (event: SyncStatusEvent) => void;

export interface SaveStateOptions {
  /**
   * Persist to the local cache only and skip any cloud write.
   * Used for state received from the network (e.g. DM diffs) that must not trigger a cloud save.
   */
  localOnly?: boolean;
}

export interface IStorageAdapter {
  /**
   * Unique name of the adapter (e.g. 'local', 'supabase')
   */
  readonly name: string;

  /**
   * Saves the entire application / combat state.
   */
  saveState(state: StoredState, options?: SaveStateOptions): Promise<void> | void;

  /**
   * Loads the combat state from storage.
   * Returns parsed state or null if empty / corrupted.
   */
  loadState(): Promise<StoredState | null> | StoredState | null;

  /**
   * Clears the stored state.
   */
  clearState(): Promise<void> | void;

  /**
   * Optional entity hook: Save an individual character (for multi-character roster).
   */
  saveCharacter?(characterId: string, characterData: StoredCharacterData): Promise<void> | void;

  /**
   * Optional entity hook: Load an individual character.
   */
  loadCharacter?(characterId: string): Promise<StoredCharacterData | null> | StoredCharacterData | null;

  /**
   * Optional entity hook: List all characters available in this storage adapter.
   */
  listCharacters?(): Promise<CharacterSummary[]> | CharacterSummary[];

  /**
   * Optional entity hook: Delete a character by ID.
   */
  deleteCharacter?(characterId: string): Promise<void> | void;

  /**
   * Optional active character ID tracking.
   */
  getActiveCharacterId?(): string | null;
  setActiveCharacterId?(characterId: string | null): void;

  /**
   * Optional entity hook: Save an individual campaign / encounter state.
   */
  saveCampaign?(
    campaignId: string,
    encounterState: StoredState,
    metadata?: { name?: string; description?: string; inviteCode?: string }
  ): Promise<void> | void;

  /**
   * Optional entity hook: Load an individual campaign.
   */
  loadCampaign?(campaignId: string): Promise<StoredState | null> | StoredState | null;

  /**
   * Optional entity hook: List all campaigns available in this storage adapter.
   */
  listCampaigns?(): Promise<CampaignSummary[]> | CampaignSummary[];

  /**
   * Optional entity hook: Delete a campaign by ID.
   */
  deleteCampaign?(campaignId: string): Promise<void> | void;

  /**
   * Optional active campaign ID tracking.
   */
  getActiveCampaignId?(): string | null;
  setActiveCampaignId?(campaignId: string | null): void;

  /**
   * Subscribes to sync status changes. Returns an unsubscribe function.
   */
  onSyncStatusChange?(listener: SyncStatusListener): () => void;

  /**
   * Flushes any pending / debounced save operations immediately.
   */
  flushPendingSaves?(): Promise<void>;

  /**
   * Status of the most recent save attempt (e.g. 'conflict' after a rejected cloud write).
   */
  getLastStatus?(): SyncStatus;

  /**
   * Flushes pending saves and overwrites the cloud copy, ignoring optimistic-lock conflicts.
   */
  forceFlushPendingSaves?(stateOverride?: StoredState): Promise<void>;
}
