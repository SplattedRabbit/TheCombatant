/**
 * @module    LocalStorageAdapter
 * @summary   Implements IStorageAdapter for synchronous, offline-first localStorage persistence
 *            with safe in-memory fallback for headless or restricted environments.
 *            Supports multi-character and multi-campaign index tracking and summary extraction.
 */

import type { IStorageAdapter, StoredCharacterData, StoredState, SyncStatus, SyncStatusEvent, SyncStatusListener } from './IStorageAdapter.ts';
import { isHostSession } from '../../../js/state.js';
import type { CharacterSummary } from '../../types/character.ts';
import type { CampaignSummary } from '../../types/campaign.ts';
import type { Combatant } from '../../types/combat.ts';

export const LOCAL_STORAGE_KEY = 'dd_combatsheet_state';
export const CHARACTER_PREFIX = 'dd_character_';
export const CAMPAIGN_PREFIX = 'dd_campaign_';
export const CHARACTER_INDEX_KEY = 'dd_character_index';
export const ACTIVE_CHARACTER_KEY = 'dd_active_character_id';
export const CAMPAIGN_INDEX_KEY = 'dd_campaign_index';
export const ACTIVE_CAMPAIGN_KEY = 'dd_active_campaign_id';

export class LocalStorageAdapter implements IStorageAdapter {
  readonly name = 'local';
  private storageKey: string;
  private inMemoryFallback: Map<string, string> = new Map();
  private listeners: Set<SyncStatusListener> = new Set();
  private lastSyncedAt: Date | null = null;
  private activeCharacterId: string | null = null;
  private activeCampaignId: string | null = null;

  constructor(storageKey: string = LOCAL_STORAGE_KEY) {
    this.storageKey = storageKey;
    this.activeCharacterId = this.loadActiveCharacterId();
    this.activeCampaignId = this.loadActiveCampaignId();
  }

  private getStorage(): {
    getItem: (key: string) => string | null;
    setItem: (key: string, value: string) => void;
    removeItem: (key: string) => void;
  } {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
        return globalThis.localStorage;
      }
    } catch {
      // Fallback to memory if localStorage is restricted
    }

    return {
      getItem: (key: string) => this.inMemoryFallback.get(key) ?? null,
      setItem: (key: string, value: string) => {
        this.inMemoryFallback.set(key, value);
      },
      removeItem: (key: string) => {
        this.inMemoryFallback.delete(key);
      },
    };
  }

  private loadActiveCharacterId(): string | null {
    try {
      const storage = this.getStorage();
      return storage.getItem(ACTIVE_CHARACTER_KEY) || null;
    } catch {
      return null;
    }
  }

  public getActiveCharacterId(): string | null {
    return this.activeCharacterId;
  }

  public setActiveCharacterId(characterId: string | null): void {
    this.activeCharacterId = characterId;
    try {
      const storage = this.getStorage();
      if (characterId) {
        storage.setItem(ACTIVE_CHARACTER_KEY, characterId);
      } else {
        storage.removeItem(ACTIVE_CHARACTER_KEY);
      }
    } catch (err) {
      console.warn('[LocalStorageAdapter] Failed to store active character id:', err);
    }
  }

  private loadActiveCampaignId(): string | null {
    try {
      const storage = this.getStorage();
      return storage.getItem(ACTIVE_CAMPAIGN_KEY) || null;
    } catch {
      return null;
    }
  }

  public getActiveCampaignId(): string | null {
    return this.activeCampaignId;
  }

  public setActiveCampaignId(campaignId: string | null): void {
    this.activeCampaignId = campaignId;
    try {
      const storage = this.getStorage();
      if (campaignId) {
        storage.setItem(ACTIVE_CAMPAIGN_KEY, campaignId);
      } else {
        storage.removeItem(ACTIVE_CAMPAIGN_KEY);
      }
    } catch (err) {
      console.warn('[LocalStorageAdapter] Failed to store active campaign id:', err);
    }
  }

  private getCharacterIndex(): string[] {
    try {
      const storage = this.getStorage();
      const raw = storage.getItem(CHARACTER_INDEX_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private setCharacterIndex(index: string[]): void {
    try {
      const storage = this.getStorage();
      storage.setItem(CHARACTER_INDEX_KEY, JSON.stringify(index));
    } catch (err) {
      console.warn('[LocalStorageAdapter] Failed to update character index:', err);
    }
  }

  private getCampaignIndex(): string[] {
    try {
      const storage = this.getStorage();
      const raw = storage.getItem(CAMPAIGN_INDEX_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private setCampaignIndex(index: string[]): void {
    try {
      const storage = this.getStorage();
      storage.setItem(CAMPAIGN_INDEX_KEY, JSON.stringify(index));
    } catch (err) {
      console.warn('[LocalStorageAdapter] Failed to update campaign index:', err);
    }
  }

  private notify(status: SyncStatus, error: Error | null = null) {
    if (status === 'saved') {
      this.lastSyncedAt = new Date();
    }
    const event: SyncStatusEvent = {
      status,
      adapterName: this.name,
      error,
      lastSyncedAt: this.lastSyncedAt,
    };
    this.listeners.forEach((listener) => {
      try {
        listener(event);
      } catch (err) {
        console.error('[LocalStorageAdapter] Listener error:', err);
      }
    });
  }

  saveState(state: StoredState): void {
    try {
      const storage = this.getStorage();
      storage.setItem(this.storageKey, JSON.stringify(state));

      const isDmSession = isHostSession(state);
      if (isDmSession && this.activeCampaignId) {
        this.saveCampaign(this.activeCampaignId, state, undefined, true);
      } else if (this.activeCharacterId) {
        let characterState = state;
        if (Array.isArray(state?.combatants) && state.combatants.length > 1) {
          let localId: string | null = null;
          try {
            const storage = this.getStorage();
            localId = storage.getItem('dd_local_pc_id');
          } catch {}

          const allPCs = state.combatants.filter((c) => c.type === 'p');
          const pc = allPCs.find((c) => 
            (this.activeCharacterId && (c.id === this.activeCharacterId || c.characterId === this.activeCharacterId)) || 
            (localId && c.id === localId)
          ) || (allPCs.length === 1 && !this.activeCharacterId ? allPCs[0] : null);

          if (pc) {
            characterState = {
              ...state,
              combatants: [pc],
              session: { active: false, role: 'player', roomCode: '' },
              mode: 'player',
            };
          } else {
            // Multiple combatants and none matched: skip saving to prevent corrupting local sheet
            return;
          }
        }
        this.saveCharacter(this.activeCharacterId, characterState, true);
      }

      this.notify('saved');
    } catch (err) {
      console.error('[LocalStorageAdapter] Failed to save state:', err);
      this.notify('error', err instanceof Error ? err : new Error(String(err)));
    }
  }

  loadState(): StoredState | null {
    try {
      const storage = this.getStorage();
      const rawData = storage.getItem(this.storageKey);
      const defaultState = rawData ? JSON.parse(rawData) : null;

      // Only load active DM campaign if the latest local session was actually a host/DM session
      if (this.activeCampaignId && isHostSession(defaultState)) {
        const campData = this.loadCampaign(this.activeCampaignId);
        if (campData) return campData;
      }

      if (this.activeCharacterId && !isHostSession(defaultState)) {
        const charData = this.loadCharacter(this.activeCharacterId);
        if (charData && 'combatants' in charData) {
          if (defaultState?.mode === 'choice' || defaultState?.session?.role === 'choice') {
            return {
              ...charData,
              mode: 'choice',
              session: { ...(charData.session || {}), active: false, role: 'choice', roomCode: '' },
            };
          }
          return charData;
        }
      }

      return defaultState;
    } catch (err) {
      console.error('[LocalStorageAdapter] Failed to load state:', err);
      return null;
    }
  }

  clearState(): void {
    try {
      const storage = this.getStorage();
      storage.removeItem(this.storageKey);
      if (this.activeCharacterId) {
        storage.removeItem(`${CHARACTER_PREFIX}${this.activeCharacterId}`);
        this.setActiveCharacterId(null);
      }
      if (this.activeCampaignId) {
        storage.removeItem(`${CAMPAIGN_PREFIX}${this.activeCampaignId}`);
        this.setActiveCampaignId(null);
      }
      this.notify('idle');
    } catch (err) {
      console.error('[LocalStorageAdapter] Failed to clear state:', err);
      this.notify('error', err instanceof Error ? err : new Error(String(err)));
    }
  }

  saveCharacter(characterId: string, characterData: StoredCharacterData, silent: boolean = false): void {
    try {
      const storage = this.getStorage();

      // Clean & isolate if combatant encounter state is passed
      let isolatedState = characterData;
      const asSnapshot = characterData as StoredState;
      if (Array.isArray(asSnapshot?.combatants)) {
        let localId: string | null = null;
        try {
          localId = storage.getItem('dd_local_pc_id');
        } catch {}

        const allPCs = asSnapshot.combatants.filter((c) => c.type === 'p');
        if (allPCs.length > 0) {
          const pc = allPCs.find((c) => 
            (characterId && (c.id === characterId || c.characterId === characterId)) || 
            (localId && c.id === localId)
          ) || (allPCs.length === 1 && (!allPCs[0].characterId || allPCs[0].characterId === characterId) ? allPCs[0] : null);

          if (!pc) {
            // Multiple or non-matching PCs and none matched characterId: skip to avoid overwriting with foreign PC
            return;
          }

          isolatedState = {
            ...asSnapshot,
            combatants: [pc],
            session: { active: false, role: 'player', roomCode: '' },
            mode: 'player',
          };
        }
      }

      storage.setItem(`${CHARACTER_PREFIX}${characterId}`, JSON.stringify(isolatedState));

      // Ensure characterId is present in index
      const index = this.getCharacterIndex();
      if (!index.includes(characterId)) {
        index.push(characterId);
        this.setCharacterIndex(index);
      }

      if (!silent) {
        this.notify('saved');
      }
    } catch (err) {
      console.error(`[LocalStorageAdapter] Failed to save character ${characterId}:`, err);
      this.notify('error', err instanceof Error ? err : new Error(String(err)));
    }
  }

  loadCharacter(characterId: string): StoredCharacterData | null {
    try {
      const storage = this.getStorage();
      const raw = storage.getItem(`${CHARACTER_PREFIX}${characterId}`);
      return raw ? (JSON.parse(raw) as StoredCharacterData) : null;
    } catch (err) {
      console.error(`[LocalStorageAdapter] Failed to load character ${characterId}:`, err);
      return null;
    }
  }

  listCharacters(): CharacterSummary[] {
    const summaries: CharacterSummary[] = [];
    const index = this.getCharacterIndex();

    for (const id of index) {
      const raw = this.loadCharacter(id);
      if (!raw) continue;

      const rawSnapshot = raw as StoredState & { createdAt?: string; updatedAt?: string };
      const rawPC = raw as Partial<Combatant> & { createdAt?: string; updatedAt?: string };
      const allPCs = Array.isArray(rawSnapshot?.combatants)
        ? rawSnapshot.combatants.filter((c) => c.type === 'p')
        : [];
      const pc = allPCs.find((c) => c.id === id) || allPCs[0] || rawPC;
      const name = pc?.name || rawPC?.name || 'Hero';
      const race = pc?.race || 'Human';
      const classSummary = pc?.classSummary || pc?.class_summary || (Array.isArray(pc?.classes) ? pc.classes.map((c) => `${(c as { name?: string; classType: string }).name || c.classType} ${c.level}`).join(' / ') : '');
      const level = typeof pc?.level === 'number' ? pc.level : 1;
      const hpCurrent = typeof pc?.hp === 'number' ? pc.hp : 10;
      const hpMax = typeof pc?.maxHP === 'number' ? pc.maxHP : (typeof pc?.maxHp === 'number' ? pc.maxHp : 10);

      summaries.push({
        id,
        userId: 'local-guest',
        name,
        race,
        classSummary,
        level,
        hp: { current: hpCurrent, max: hpMax },
        isActive: true,
        createdAt: rawSnapshot?.createdAt || new Date().toISOString(),
        updatedAt: rawSnapshot?.updatedAt || new Date().toISOString(),
        isCurrentActive: id === this.activeCharacterId,
      });
    }

    // Fallback: If no characters in index, check default state
    if (summaries.length === 0) {
      const defaultState = this.loadState();
      if (defaultState) {
        const pc = (defaultState?.combatants || []).find((c) => c.type === 'p') || (defaultState as Partial<Combatant>);
        if (pc && (pc.name || Array.isArray(pc.classes) || pc.level)) {
          const name = pc?.name || 'Hero';
          const race = pc?.race || 'Human';
          const classSummary = pc?.classSummary || pc?.class_summary || '';
          const level = typeof pc?.level === 'number' ? pc.level : 1;
          const hpCurrent = typeof pc?.hp === 'number' ? pc.hp : 10;
          const hpMax = typeof pc?.maxHP === 'number' ? pc.maxHP : 10;
          const defaultId = pc?.id || 'local-default';

          summaries.push({
            id: defaultId,
            userId: 'local-guest',
            name,
            race,
            classSummary,
            level,
            hp: { current: hpCurrent, max: hpMax },
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            isCurrentActive: true,
          });
        }
      }
    }

    return summaries;
  }

  deleteCharacter(characterId: string): void {
    try {
      const storage = this.getStorage();
      storage.removeItem(`${CHARACTER_PREFIX}${characterId}`);

      const index = this.getCharacterIndex().filter((id) => id !== characterId);
      this.setCharacterIndex(index);

      if (this.activeCharacterId === characterId) {
        const nextActiveId = index.length > 0 ? index[0] : null;
        this.setActiveCharacterId(nextActiveId);
        if (nextActiveId) {
          const nextData = this.loadCharacter(nextActiveId);
          if (nextData) {
            storage.setItem(this.storageKey, JSON.stringify(nextData));
          } else {
            storage.removeItem(this.storageKey);
          }
        } else {
          storage.removeItem(this.storageKey);
        }
      } else {
        try {
          const raw = storage.getItem(this.storageKey);
          if (raw) {
            const parsed = JSON.parse(raw) as StoredState;
            const pc = (parsed?.combatants || []).find((c) => c.type === 'p') || (parsed as Partial<Combatant>);
            if (pc?.id === characterId) {
              if (index.length > 0) {
                const nextData = this.loadCharacter(index[0]);
                if (nextData) {
                  storage.setItem(this.storageKey, JSON.stringify(nextData));
                } else {
                  storage.removeItem(this.storageKey);
                }
              } else {
                storage.removeItem(this.storageKey);
              }
            }
          }
        } catch {
          // ignore parsing error
        }
      }

      this.notify('saved');
    } catch (err) {
      console.error(`[LocalStorageAdapter] Failed to delete character ${characterId}:`, err);
      this.notify('error', err instanceof Error ? err : new Error(String(err)));
    }
  }

  saveCampaign(
    campaignId: string,
    encounterState: StoredState & { inviteCode?: string },
    metadata?: { name?: string; description?: string; inviteCode?: string },
    silent: boolean = false
  ): void {
    try {
      const storage = this.getStorage();
      if (metadata) {
        if (!encounterState) encounterState = {};
        if (metadata.name && (!encounterState.meta || !encounterState.meta.begegnung)) {
          if (!encounterState.meta) encounterState.meta = {};
          encounterState.meta.begegnung = metadata.name;
        }
        if (metadata.inviteCode && !encounterState.inviteCode) {
          encounterState.inviteCode = metadata.inviteCode;
        }
      }
      storage.setItem(`${CAMPAIGN_PREFIX}${campaignId}`, JSON.stringify(encounterState));

      // Ensure campaignId is present in index
      const index = this.getCampaignIndex();
      if (!index.includes(campaignId)) {
        index.push(campaignId);
        this.setCampaignIndex(index);
      }

      if (!silent) {
        this.notify('saved');
      }
    } catch (err) {
      console.error(`[LocalStorageAdapter] Failed to save campaign ${campaignId}:`, err);
      this.notify('error', err instanceof Error ? err : new Error(String(err)));
    }
  }

  loadCampaign(campaignId: string): StoredState | null {
    try {
      const storage = this.getStorage();
      const raw = storage.getItem(`${CAMPAIGN_PREFIX}${campaignId}`);
      return raw ? (JSON.parse(raw) as StoredState) : null;
    } catch (err) {
      console.error(`[LocalStorageAdapter] Failed to load campaign ${campaignId}:`, err);
      return null;
    }
  }

  listCampaigns(): CampaignSummary[] {
    const summaries: CampaignSummary[] = [];
    const index = this.getCampaignIndex();

    for (const id of index) {
      const raw = this.loadCampaign(id);
      if (!raw) continue;

      const combatants = Array.isArray(raw?.combatants) ? raw.combatants : [];
      const meta = raw?.meta || {};
      const encounterName = meta?.begegnung || raw?.name || 'Unnamed Campaign';
      const location = meta?.ort || 'Dungeon';
      const round = typeof raw?.round === 'number' ? raw.round : 1;
      const turn = typeof raw?.activeIdx === 'number' ? raw.activeIdx : 0;
      const inviteCode = raw?.inviteCode || `LOCAL-${id.slice(-4).toUpperCase()}`;

      summaries.push({
        id,
        dmUserId: 'local-guest',
        name: encounterName,
        description: raw?.description || '',
        inviteCode,
        combatantCount: combatants.length,
        round,
        turn,
        encounterName,
        location,
        memberCount: 1,
        isActive: true,
        createdAt: raw?.createdAt || new Date().toISOString(),
        updatedAt: raw?.updatedAt || new Date().toISOString(),
        isCurrentActive: id === this.activeCampaignId,
      });
    }

    return summaries;
  }

  deleteCampaign(campaignId: string): void {
    try {
      const storage = this.getStorage();
      storage.removeItem(`${CAMPAIGN_PREFIX}${campaignId}`);

      const index = this.getCampaignIndex().filter((id) => id !== campaignId);
      this.setCampaignIndex(index);

      if (this.activeCampaignId === campaignId) {
        this.setActiveCampaignId(index.length > 0 ? index[0] : null);
      }

      this.notify('saved');
    } catch (err) {
      console.error(`[LocalStorageAdapter] Failed to delete campaign ${campaignId}:`, err);
      this.notify('error', err instanceof Error ? err : new Error(String(err)));
    }
  }

  onSyncStatusChange(listener: SyncStatusListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  flushPendingSaves(): Promise<void> {
    return Promise.resolve();
  }
}
