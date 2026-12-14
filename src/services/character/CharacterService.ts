/**
 * @module    CharacterService
 * @summary   Central service for player character roster management.
 *            Coordinates character listing, creation, duplication, deletion,
 *            1-click local import, and zero-loss character switching.
 */

import type { CharacterSummary, CharacterCreateInput, CharacterFilterOptions } from '../../types/character.ts';
import { storageService } from '../storage/StorageService.ts';
import { generateUUID } from '../../utils/uuid.ts';
import { applyLoadedState, migrateLoadedState, getState, StateEvents, getActivePC, setLocalPCId } from '../../../js/state.js';
import { createInitialState, createCombatant } from '../../../js/models/model-core.js';
import { broadcastActivePC } from '../network/RealtimeSyncBridge.ts';
import {
  aranisSample,
  wizardLvl10Sample,
  rangerLvl10Sample,
  paladinLvl10Sample,
  arcaneTricksterLvl11Sample,
  spellwarpSniperLvl10Sample,
  battleTricksterLvl13Sample
} from '../../../js/data/encounter-samples.js';
import type { StoredCharacterData, StoredState } from '../storage/IStorageAdapter.ts';
import type { Combatant } from '../../types/combat.ts';

export class CharacterService {
  private static instance: CharacterService | null = null;
  private cachedSummaries: CharacterSummary[] | null = null;
  private lastCacheTime: number = 0;
  private lastAdapter: unknown = null;
  private inFlightListPromise: Promise<CharacterSummary[]> | null = null;
  private readonly CACHE_TTL_MS = 60_000;

  public static getInstance(): CharacterService {
    if (!CharacterService.instance) {
      CharacterService.instance = new CharacterService();
    }
    return CharacterService.instance;
  }

  /**
   * Invalidates the in-memory roster cache so the next request fetches fresh data.
   */
  public invalidateCache(): void {
    this.cachedSummaries = null;
    this.lastCacheTime = 0;
    this.inFlightListPromise = null;
  }

  /**
   * Returns list of all available characters from the active storage adapter.
   * Utilizes in-memory caching (60s TTL) and in-flight request pooling to prevent duplicate calls.
   */
  public async listCharacters(filter?: CharacterFilterOptions, forceRefresh = false): Promise<CharacterSummary[]> {
    const now = Date.now();
    const adapter = storageService.getAdapter();
    if (this.lastAdapter !== adapter) {
      this.invalidateCache();
      this.lastAdapter = adapter;
    }
    const currentActiveId = typeof adapter.getActiveCharacterId === 'function' ? adapter.getActiveCharacterId() : null;

    let baseCharacters: CharacterSummary[];

    if (!forceRefresh && this.cachedSummaries && now - this.lastCacheTime < this.CACHE_TTL_MS) {
      baseCharacters = this.cachedSummaries;
    } else if (!forceRefresh && this.inFlightListPromise) {
      baseCharacters = await this.inFlightListPromise;
    } else {
      const fetchPromise = (async () => {
        let characters: CharacterSummary[] = [];
        if (typeof adapter.listCharacters === 'function') {
          const res = adapter.listCharacters();
          characters = res instanceof Promise ? await res : res;
        }
        this.cachedSummaries = characters;
        this.lastCacheTime = Date.now();
        return characters;
      })();

      this.inFlightListPromise = fetchPromise;
      try {
        baseCharacters = await fetchPromise;
      } finally {
        if (this.inFlightListPromise === fetchPromise) {
          this.inFlightListPromise = null;
        }
      }
    }

    // Always dynamically synchronize isCurrentActive with the current active character pointer
    let characters = baseCharacters.map((c) => ({
      ...c,
      isCurrentActive: currentActiveId ? c.id === currentActiveId : c.isCurrentActive,
    }));

    // Apply filtering & sorting
    if (filter?.searchQuery) {
      const q = filter.searchQuery.toLowerCase().trim();
      characters = characters.filter((c) => c.name.toLowerCase().includes(q) || c.classSummary.toLowerCase().includes(q) || (c.race && c.race.toLowerCase().includes(q)));
    }

    if (filter?.sortBy) {
      const dir = filter.sortDirection === 'asc' ? 1 : -1;
      characters.sort((a, b) => {
        if (filter.sortBy === 'name') {
          return a.name.localeCompare(b.name) * dir;
        }
        if (filter.sortBy === 'level') {
          return (a.level - b.level) * dir;
        }
        return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * dir;
      });
    }

    return characters;
  }

  /**
   * Fetches full character data by ID.
   */
  public async getCharacter(characterId: string): Promise<StoredCharacterData | null> {
    const adapter = storageService.getAdapter();
    if (typeof adapter.loadCharacter === 'function') {
      const res = adapter.loadCharacter(characterId);
      return res instanceof Promise ? await res : res;
    }
    return null;
  }

  /**
   * Creates a new character in the active storage adapter.
   */
  public async createCharacter(input: CharacterCreateInput): Promise<CharacterSummary> {
    const adapter = storageService.getAdapter();
    const charId = generateUUID();

    let stateData = input.initialData;
    if (!stateData) {
      const fresh = createInitialState();
      const rawClass = (input.classSummary || '').trim();
      const classKey = rawClass.toLowerCase().replace(/\s+/g, '_');
      const newPC = createCombatant({
        id: 'pc-' + Date.now(),
        name: input.name || 'Hero',
        race: input.race || 'human',
        type: 'p',
      });
      newPC.classSummary = rawClass;
      newPC.level = input.level || 1;
      if (rawClass) {
        newPC.classes = [{ classType: classKey, level: input.level || 1 }];
      }
      fresh.combatants = [newPC];
      fresh.mode = 'player';
      fresh.session = { active: false, role: 'player', roomCode: '' };
      stateData = fresh;
    } else {
      let localId: string | null = null;
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          localId = window.localStorage.getItem('dd_local_pc_id');
        }
      } catch {}
      const combatants = Array.isArray(stateData.combatants) ? stateData.combatants : [];
      const allPCs = combatants.filter((c) => c.type === 'p');
      const pc = allPCs.find((c) => (localId && c.id === localId)) || (allPCs.length === 1 ? allPCs[0] : null);
      if (pc) {
        if (input.name) pc.name = input.name;
        stateData = {
          ...stateData,
          combatants: [pc as Combatant],
          mode: 'player',
          session: { active: false, role: 'player', roomCode: '' },
        };
      } else if (input.name) {
        const topPC = (stateData?.combatants || []).find((c) => c.type === 'p');
        if (topPC) topPC.name = input.name;
      }
    }

    const topPC = (stateData?.combatants || []).find((c) => c.type === 'p');
    if (topPC) {
      topPC.characterId = charId;
    }

    if (typeof adapter.saveCharacter === 'function') {
      const res = adapter.saveCharacter(charId, stateData);
      if (res instanceof Promise) await res;
    }

    const pc = (stateData?.combatants || []).find((c) => c.type === 'p') || (stateData as Partial<import('../../types/combat').Combatant>);
    const hpCurrent = typeof pc?.hp === 'number' ? pc.hp : 10;
    const hpMax = typeof pc?.maxHP === 'number' ? pc.maxHP : (typeof pc?.maxHp === 'number' ? pc.maxHp : 10);

    const summary: CharacterSummary = {
      id: charId,
      userId: storageService.getCurrentUserId() || 'local-guest',
      name: input.name,
      race: input.race || pc?.race || 'human',
      classSummary: input.classSummary || pc?.classSummary || pc?.class_summary || '',
      level: input.level || (typeof pc?.level === 'number' ? pc.level : 1),
      hp: { current: hpCurrent, max: hpMax },
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isCurrentActive: false,
    };

    this.invalidateCache();
    return summary;
  }

  /**
   * Checks if a character with the given name (case-insensitive) already exists in the roster.
   */
  public async findExistingCharacterByName(name: string): Promise<CharacterSummary | null> {
    const list = await this.listCharacters();
    const cleanName = name.trim().toLowerCase();
    return list.find((c) => c.name.trim().toLowerCase() === cleanName) || null;
  }

  /**
   * Parses raw imported JSON string or object, extracting the PC combatant and complete state shell.
   */
  public parseImportData(rawInput: string | object): { pc: Partial<Combatant>; stateData: StoredState; originalName: string } {
    let parsedRaw = (typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput) as Record<string, unknown>;
    if (parsedRaw && parsedRaw.character_data && typeof parsedRaw.character_data === 'object') {
      parsedRaw = parsedRaw.character_data as Record<string, unknown>;
    }
    const parsed = parsedRaw as StoredState & Partial<Combatant>;

    let pc: Partial<Combatant> | null = null;
    let stateData: StoredState | null = null;

    if (parsed && Array.isArray(parsed.combatants)) {
      pc = parsed.combatants.find((c) => c.type === 'p') || parsed.combatants[0] || null;
      stateData = JSON.parse(JSON.stringify(parsed)) as StoredState;
    } else if (parsed && (parsed.type === 'p' || parsed.name || parsed.classes)) {
      pc = JSON.parse(JSON.stringify(parsed)) as Partial<Combatant>;
      pc.type = 'p';
      stateData = createInitialState();
      stateData.mode = 'player';
      stateData.combatants = [pc as Combatant];
    }

    if (!pc || !stateData) {
      throw new Error('No valid character data found in the imported file.');
    }

    const originalName = pc.name?.trim() || 'Hero';
    return { pc, stateData, originalName };
  }

  /**
   * Safely imports a character from JSON data into the roster without overwriting the currently active character.
   * Generates brand-new unique IDs for both the roster entry and the internal PC combatant.
   */
  public async importCharacterFromJson(rawInput: string | object, customName?: string): Promise<CharacterSummary> {
    const { pc, stateData, originalName } = this.parseImportData(rawInput);
    const finalName = (customName || originalName).trim() || 'Hero';

    // Assign fresh unique IDs to avoid any collision with existing records
    const newCharId = generateUUID();
    const newPcId = 'pc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);

    const cleanState = JSON.parse(JSON.stringify(stateData)) as StoredState;
    migrateLoadedState(cleanState);
    const targetPC = (cleanState.combatants || []).find((c) => c.type === 'p') || cleanState.combatants?.[0];
    if (targetPC) {
      targetPC.id = newPcId;
      targetPC.name = finalName;
    } else {
      pc.id = newPcId;
      pc.name = finalName;
      cleanState.combatants = [pc];
    }
    cleanState.mode = 'player';

    const adapter = storageService.getAdapter();
    if (typeof adapter.saveCharacter === 'function') {
      const res = adapter.saveCharacter(newCharId, cleanState);
      if (res instanceof Promise) await res;
    }

    const hpCurrent = typeof targetPC?.hp === 'number' ? targetPC.hp : 10;
    const hpMax = typeof targetPC?.maxHP === 'number' ? targetPC.maxHP : (typeof targetPC?.maxHp === 'number' ? targetPC.maxHp : 10);

    const summary: CharacterSummary = {
      id: newCharId,
      userId: storageService.getCurrentUserId() || 'local-guest',
      name: finalName,
      race: targetPC?.race || 'human',
      classSummary: targetPC?.classSummary || targetPC?.class_summary || (Array.isArray(targetPC?.classes) ? targetPC.classes.map((c) => `${(c as { name?: string; classType: string }).name || c.classType} ${c.level}`).join(' / ') : ''),
      level: typeof targetPC?.level === 'number' ? targetPC.level : 1,
      hp: { current: hpCurrent, max: hpMax },
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isCurrentActive: false,
    };

    this.invalidateCache();
    return summary;
  }

  /**
   * Duplicates an existing character with a new ID and '(Copy)' suffix.
   */
  public async duplicateCharacter(characterId: string, newName?: string): Promise<CharacterSummary> {
    const existing = await this.getCharacter(characterId);
    if (!existing) {
      throw new Error(`Character ${characterId} not found.`);
    }

    const cloned = JSON.parse(JSON.stringify(existing)) as StoredState;
    const oldPC = (cloned.combatants || []).find((c) => c.type === 'p') || (cloned as Partial<Combatant>);
    const targetName = newName || `${oldPC?.name || 'Hero'} (Copy)`;

    if (oldPC) {
      oldPC.id = 'pc-' + Date.now();
      oldPC.name = targetName;
    }

    return this.createCharacter({
      name: targetName,
      race: oldPC?.race,
      classSummary: oldPC?.classSummary || oldPC?.class_summary,
      level: oldPC?.level || 1,
      initialData: cloned as Partial<import('../../types/combat').CombatStateSnapshot>,
    });
  }

  /**
   * Deletes a character by ID. If active, switches to fallback or creates default.
   */
  public async deleteCharacter(characterId: string): Promise<void> {
    const adapter = storageService.getAdapter();
    const currentActiveId = typeof adapter.getActiveCharacterId === 'function' ? adapter.getActiveCharacterId() : null;
    const currentPC = getActivePC();
    const isCurrentlyActive = currentActiveId === characterId || (currentPC && currentPC.id === characterId);

    if (typeof adapter.deleteCharacter === 'function') {
      const res = adapter.deleteCharacter(characterId);
      if (res instanceof Promise) await res;
    }
    this.invalidateCache();

    if (isCurrentlyActive) {
      const remaining = (await this.listCharacters()).filter((c) => c.id !== characterId);
      if (remaining.length > 0) {
        const switched = await this.switchActiveCharacter(remaining[0].id);
        if (!switched) {
          const fresh = await this.createCharacter({ name: 'Hero' });
          await this.switchActiveCharacter(fresh.id);
        }
      } else {
        const fresh = await this.createCharacter({ name: 'Hero' });
        await this.switchActiveCharacter(fresh.id);
      }
    }
  }

  /**
   * Imports the current local active character into the active cloud adapter.
   */
  public async importFromLocalStorage(): Promise<CharacterSummary | null> {
    try {
      // 1. Read raw local storage data
      let rawData: string | null = null;
      if (typeof window !== 'undefined' && window.localStorage) {
        rawData = window.localStorage.getItem('dd_combatsheet_state');
      } else if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
        rawData = globalThis.localStorage.getItem('dd_combatsheet_state');
      }

      if (!rawData) return null;
      const parsed = JSON.parse(rawData) as StoredState;
      if (!parsed || !Array.isArray(parsed.combatants)) return null;

      const pc = parsed.combatants.find((c) => c.type === 'p') || ({} as Partial<Combatant>);
      const charName = pc.name || 'Imported Hero';

      // 2. Create as new character in active cloud adapter
      const created = await this.createCharacter({
        name: charName,
        race: pc.race || 'human',
        classSummary: pc.classSummary || pc.class_summary || '',
        level: typeof pc.level === 'number' ? pc.level : 1,
        initialData: {
          ...parsed,
          combatants: [pc as Combatant],
          mode: 'player',
          session: { active: false, role: 'player', roomCode: '' },
        },
      });

      // 3. Switch to it
      await this.switchActiveCharacter(created.id);
      return created;
    } catch (err) {
      console.error('[CharacterService] Error importing from local storage:', err);
      return null;
    }
  }

  /**
   * Saves the current in-memory PC state directly to the active cloud adapter and binds activeCharacterId.
   */
  public async saveCurrentPCToCloud(): Promise<CharacterSummary | null> {
    try {
      const state = getState();
      const pc = getActivePC();
      if (!pc) return null;

      const activeId = this.getActiveCharacterId();
      if (activeId) {
        // Character is already saved in cloud roster - update it instead of creating a duplicate row!
        const adapter = storageService.getAdapter();
        if (typeof adapter.saveCharacter === 'function') {
          const res = adapter.saveCharacter(activeId, {
            ...state,
            combatants: [pc as Combatant],
            mode: 'player',
            session: { active: false, role: 'player', roomCode: '' },
          });
          if (res instanceof Promise) await res;
        }
        this.invalidateCache();
        const updatedList = await this.listCharacters();
        return updatedList.find(c => c.id === activeId) || null;
      }

      const created = await this.createCharacter({
        name: pc.name || 'Hero',
        race: pc.race || 'human',
        classSummary: pc.classSummary || pc.class_summary || '',
        level: typeof pc.level === 'number' ? pc.level : 1,
        initialData: {
          ...state,
          combatants: [pc as Combatant],
          mode: 'player',
          session: { active: false, role: 'player', roomCode: '' },
        },
      });

      await this.switchActiveCharacter(created.id);
      return created;
    } catch (err) {
      console.error('[CharacterService] Error saving current PC to cloud:', err);
      return null;
    }
  }

  /**
   * Safe loading of a sample character:
   * Creates a NEW character in the roster based on the sample template and switches to it.
   */
  public async loadSampleCharacter(choice: string): Promise<CharacterSummary | null> {
    try {
      let template: Partial<Combatant> = aranisSample; // fallback
      if (choice === 'wizard_lvl10') template = wizardLvl10Sample;
      else if (choice === 'ranger_lvl10') template = rangerLvl10Sample;
      else if (choice === 'paladin_lvl10') template = paladinLvl10Sample;
      else if (choice === 'trickster_lvl11') template = arcaneTricksterLvl11Sample;
      else if (choice === 'spellwarp_lvl10') template = spellwarpSniperLvl10Sample;
      else if (choice === 'battle_trickster_lvl13') template = battleTricksterLvl13Sample;
      else if (choice === 'paladin_lvl3') template = aranisSample;

      const newPC = createCombatant(template);

      // Create a full combat state shell for the sample character
      const initialState = createInitialState();
      initialState.mode = 'player';
      initialState.combatants = [newPC];

      const created = await this.createCharacter({
        name: template.name || 'Sample Hero',
        race: template.race || 'human',
        classSummary: template.classSummary || template.class_summary || '',
        level: typeof template.level === 'number' ? template.level : 10,
        initialData: initialState,
      });

      await this.switchActiveCharacter(created.id);
      return created;
    } catch (err) {
      console.error('[CharacterService] Error loading sample character:', err);
      return null;
    }
  }

  /**
   * Zero-Loss character switching:
   * Flushes current character saves -> loads target character -> updates adapter pointer -> hydriert state.
   */
  public async switchActiveCharacter(characterId: string): Promise<boolean> {
    try {
      const adapter = storageService.getAdapter();

      // 1. Flush any pending saves on current character
      await storageService.flushPendingSaves();

      // 2. Load target character data
      const targetData = await this.getCharacter(characterId);
      if (!targetData) {
        console.warn(`[CharacterService] Could not find data for character ${characterId}`);
        return false;
      }

      // 3. Update adapter pointer
      if (typeof adapter.setActiveCharacterId === 'function') {
        adapter.setActiveCharacterId(characterId);
      }

      // 4. Set local PC ID and hydrate in-memory state
      const targetPC = (targetData as StoredState)?.combatants?.find((c) => c.type === 'p');
      if (targetPC) {
        targetPC.characterId = characterId;
        if (targetPC.id) {
          setLocalPCId(targetPC.id);
        }
      }
      applyLoadedState(targetData);

      // 5. Emit events to re-render UI
      const currentPC = getActivePC();
      if (currentPC) {
        currentPC.characterId = characterId;
        setLocalPCId(currentPC.id);
      }
      StateEvents.emit('pc_changed', currentPC);
      StateEvents.emit('state_changed', getState());

      // 6. Broadcast new active PC to host/peers
      try {
        broadcastActivePC();
      } catch (syncErr) {
        console.warn('[CharacterService] Could not broadcast active PC switch:', syncErr);
      }

      this.invalidateCache();
      return true;
    } catch (err) {
      console.error(`[CharacterService] Failed to switch to character ${characterId}:`, err);
      return false;
    }
  }

  /**
   * Checks whether the given PC object is merely the unedited initial template
   * (e.g. "Adventurer" or "Hero", level 1, no classes, no inventory).
   */
  public isDefaultOrBlankPC(pc: Partial<import('../../types/combat').Combatant> | null | undefined): boolean {
    if (!pc) return true;
    const hasCustomName = pc.name && pc.name !== 'Adventurer' && pc.name !== 'Hero';
    const hasClasses = Array.isArray(pc.classes) && pc.classes.length > 0;
    const hasHighLevel = typeof pc.level === 'number' && pc.level > 1;
    const hasInventory =
      (Array.isArray(pc.weapons) && pc.weapons.length > 0) ||
      (Array.isArray(pc.items) && pc.items.length > 0) ||
      (Array.isArray(pc.armors) && pc.armors.length > 0);
    const hasSpells = Array.isArray(pc.learnedSpells) && pc.learnedSpells.length > 0;
    const hasCustomRace = pc.race && pc.race !== 'human';
    return !hasCustomName && !hasClasses && !hasHighLevel && !hasInventory && !hasSpells && !hasCustomRace;
  }

  /**
   * Safely auto-loads the most recent cloud character upon login IF the current local
   * in-memory PC is empty/default. If local unsaved edits exist, leaves state intact.
   */
  public async autoLoadRecentCharacter(): Promise<{ loaded: boolean; recentCharacter?: CharacterSummary; hasLocalUnsaved?: boolean }> {
    try {
      const activeId = this.getActiveCharacterId();
      if (activeId) {
        return { loaded: true };
      }

      const list = await this.listCharacters();
      if (!list || list.length === 0) {
        return { loaded: false };
      }

      const sorted = [...list].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      const mostRecent = sorted[0];

      const currentPC = getActivePC();
      const isBlank = this.isDefaultOrBlankPC(currentPC);

      if (isBlank) {
        const success = await this.switchActiveCharacter(mostRecent.id);
        return { loaded: success, recentCharacter: mostRecent };
      } else {
        return { loaded: false, recentCharacter: mostRecent, hasLocalUnsaved: true };
      }
    } catch (err) {
      console.warn('[CharacterService] autoLoadRecentCharacter failed:', err);
      return { loaded: false };
    }
  }

  /**
   * Returns current active character ID.
   */
  public getActiveCharacterId(): string | null {
    const adapter = storageService.getAdapter();
    if (typeof adapter.getActiveCharacterId === 'function') {
      return adapter.getActiveCharacterId();
    }
    return null;
  }
}

export const characterService = CharacterService.getInstance();
