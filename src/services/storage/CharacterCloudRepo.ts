/**
 * @module    CharacterCloudRepo
 * @summary   Cloud persistence & local-PC isolation for the Supabase `characters` table.
 * @exports   CloudRepoContext, resolveLocalPC, isolateCharacterState, saveActiveCharacter, loadActiveCharacterState, saveCharacter, loadCharacter, listCharacters, deleteCharacter
 * @reads     Supabase `characters` table, `dd_local_pc_id` in localStorage, activeCharacterId
 * @stateOps  keine (updates activeCharacterId & knownUpdatedAt via CloudRepoContext)
 * @depends   @supabase/supabase-js, CharacterSummary, uuid, logger
 * @notHere   Debounce timers, SyncStatus notifications, or `campaigns` table queries
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '../supabase/database.types.ts';
import type { CharacterSummary } from '../../types/character.ts';
import type { Combatant } from '../../types/combat.ts';
import type { StoredCharacterData, StoredState } from './IStorageAdapter.ts';
import { generateUUID } from '../../utils/uuid.ts';
import { logger } from '../../utils/logger.ts';

export interface CloudRepoContext {
  client: SupabaseClient<Database>;
  userId: string;
  knownUpdatedAt: Map<string, string>;
  getActiveCharacterId: () => string | null;
  setActiveCharacterId: (id: string | null) => void;
  getActiveCampaignId: () => string | null;
  setActiveCampaignId: (id: string | null) => void;
}

export type CloudSaveResult = {
  conflict?: boolean;
  conflictMessage?: string;
  skipped?: boolean;
};

export function readStoredLocalPcId(
  customStorage?: { getItem: (key: string) => string | null } | null
): string | null {
  try {
    if (customStorage) {
      return customStorage.getItem('dd_local_pc_id');
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem('dd_local_pc_id');
    }
  } catch {}
  return null;
}

export function resolveLocalPC(
  combatants: Array<Partial<Combatant>>,
  targetId: string | null,
  options?: { allowSingleFallback?: boolean; localId?: string | null }
): { pc: Partial<Combatant> | null; allPCs: Array<Partial<Combatant>> } {
  const localId = options?.localId !== undefined ? options.localId : readStoredLocalPcId();
  const allPCs = combatants.filter((c) => c.type === 'p');
  const allowSingle = options?.allowSingleFallback ?? true;

  const pc =
    allPCs.find(
      (c) =>
        (targetId && (c.id === targetId || c.characterId === targetId)) ||
        (localId && c.id === localId)
    ) ||
    (allowSingle && allPCs.length === 1 ? allPCs[0] : null);

  return { pc, allPCs };
}

export function isolateCharacterState(state: StoredState, pc: Partial<Combatant> | null): StoredState {
  const combatants = Array.isArray(state?.combatants) ? state.combatants : [];
  return {
    ...state,
    combatants: pc ? [pc as Combatant] : combatants.slice(0, 1),
    session: { active: false, role: 'player', roomCode: '' },
    mode: 'player',
  };
}

export async function saveActiveCharacter(
  ctx: CloudRepoContext,
  state: StoredState
): Promise<CloudSaveResult> {
  const activeCharacterId = ctx.getActiveCharacterId();
  const combatants = Array.isArray(state?.combatants) ? state.combatants : [];
  const { pc, allPCs } = resolveLocalPC(combatants, activeCharacterId, {
    allowSingleFallback: !activeCharacterId,
  });

  if (!pc && allPCs.length > 0) {
    logger.warn(
      '[SupabaseStorage] Player combatants exist, but none matched activeCharacterId or local PC ID. Skipping cloud save to prevent cross-character corruption.'
    );
    return { skipped: true };
  }

  if (!pc) {
    logger.warn('[SupabaseStorage] No local PC found to save. Skipping cloud save.');
    return { skipped: true };
  }

  // SAFETY LOCK: If activeCharacterId is NOT set and multiple combatants exist, NEVER auto-create a character row!
  if (!activeCharacterId && allPCs.length > 1) {
    logger.warn(
      '[SupabaseStorage] Refusing to auto-create character row while connected to a multiplayer table with multiple combatants.'
    );
    return { skipped: true };
  }

  const charName = pc?.name || 'Hero';
  const charLevel = typeof pc?.level === 'number' ? pc.level : 1;
  const classSummary =
    pc?.classSummary ||
    pc?.class_summary ||
    (Array.isArray(pc?.classes)
      ? pc.classes.map((c) => `${(c as { name?: string; classType: string }).name || c.classType} ${c.level}`).join(' / ')
      : '');

  const isolatedCharacterState = isolateCharacterState(state, pc);

  if (activeCharacterId) {
    const charVersionKey = `char:${activeCharacterId}`;
    const expectedUpdatedAt = ctx.knownUpdatedAt.get(charVersionKey);
    const nextUpdatedAt = new Date().toISOString();

    const query = ctx.client
      .from('characters')
      .update({
        name: charName,
        level: charLevel,
        class_summary: classSummary,
        character_data: isolatedCharacterState as unknown as Json,
        updated_at: nextUpdatedAt,
      })
      .eq('id', activeCharacterId)
      .eq('user_id', ctx.userId);

    if (expectedUpdatedAt && typeof query.select === 'function') {
      const { data: updatedRow, error } = await query
        .eq('updated_at', expectedUpdatedAt)
        .select('updated_at')
        .maybeSingle();

      if (error) throw error;
      if (!updatedRow) {
        logger.warn('[SupabaseStorage] Optimistic locking conflict for character:', activeCharacterId);
        return { conflict: true, conflictMessage: 'Newer character changes exist in the cloud.' };
      }
      ctx.knownUpdatedAt.set(charVersionKey, updatedRow?.updated_at || nextUpdatedAt);
    } else if (typeof query.select === 'function') {
      const { data: updatedRow, error } = await query.select('updated_at').maybeSingle();
      if (error) throw error;
      ctx.knownUpdatedAt.set(charVersionKey, updatedRow?.updated_at || nextUpdatedAt);
    } else {
      const { error } = await query;
      if (error) throw error;
      ctx.knownUpdatedAt.set(charVersionKey, nextUpdatedAt);
    }
    logger.log('%c[SupabaseStorage] Updated character successfully:', 'color: #059669;', activeCharacterId);
    return {};
  }

  const newCharId = generateUUID();
  const nextUpdatedAt = new Date().toISOString();
  const { data, error } = await ctx.client
    .from('characters')
    .upsert(
      {
        id: newCharId,
        user_id: ctx.userId,
        name: charName,
        level: charLevel,
        class_summary: classSummary,
        character_data: isolatedCharacterState as unknown as Json,
        is_active: true,
        updated_at: nextUpdatedAt,
      },
      { onConflict: 'id' }
    )
    .select('id, updated_at')
    .single();

  if (error) throw error;
  if (data?.id) {
    ctx.setActiveCharacterId(data.id);
    ctx.knownUpdatedAt.set(`char:${data.id}`, data.updated_at || nextUpdatedAt);
  }
  logger.log('%c[SupabaseStorage] Created/saved character successfully:', 'color: #059669;', ctx.getActiveCharacterId());
  return {};
}

export async function loadActiveCharacterState(ctx: CloudRepoContext): Promise<StoredCharacterData | null> {
  const activeCharacterId = ctx.getActiveCharacterId();
  if (activeCharacterId) {
    const { data, error } = await ctx.client
      .from('characters')
      .select('character_data, updated_at')
      .eq('id', activeCharacterId)
      .eq('user_id', ctx.userId)
      .single();

    if (!error && data?.character_data) {
      if (data.updated_at) {
        ctx.knownUpdatedAt.set(`char:${activeCharacterId}`, data.updated_at);
      }
      return data.character_data as unknown as StoredCharacterData;
    }
  }

  const { data, error } = await ctx.client
    .from('characters')
    .select('id, character_data, updated_at')
    .eq('user_id', ctx.userId)
    .eq('is_active', true)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!error && data?.character_data) {
    ctx.setActiveCharacterId(data.id);
    if (data.updated_at) {
      ctx.knownUpdatedAt.set(`char:${data.id}`, data.updated_at);
    }
    return data.character_data as unknown as StoredCharacterData;
  }

  return null;
}

export async function saveCharacter(
  ctx: CloudRepoContext,
  characterId: string,
  characterData: StoredCharacterData
): Promise<{ skipped?: boolean }> {
  const activeCharacterId = ctx.getActiveCharacterId();
  const validId = characterId || activeCharacterId || generateUUID();
  const localId = readStoredLocalPcId();

  const asSnapshot = characterData as StoredState;
  const combatants = Array.isArray(asSnapshot?.combatants) ? asSnapshot.combatants : [];
  const allPCs = combatants.filter((c) => c.type === 'p');

  let pc: Partial<Combatant> | null;
  if (allPCs.length > 0) {
    pc =
      allPCs.find(
        (c) =>
          (validId && (c.id === validId || c.characterId === validId)) ||
          (localId && c.id === localId)
      ) ||
      (allPCs.length === 1 && (!allPCs[0].characterId || allPCs[0].characterId === validId)
        ? allPCs[0]
        : null);

    if (!pc) {
      logger.warn(
        `[SupabaseStorageAdapter] Refusing to overwrite character row ${validId}: None of the ${allPCs.length} combatant(s) matched target ID.`
      );
      return { skipped: true };
    }
  } else {
    pc = characterData as Partial<Combatant>;
  }

  const charFallback = characterData as Partial<Combatant>;
  const charName = pc?.name || charFallback?.name || 'Held';
  const charLevel = typeof pc?.level === 'number' ? pc.level : charFallback?.level || 1;
  const classSummary = pc?.classSummary || pc?.class_summary || charFallback?.class_summary || '';
  const isolatedState = Array.isArray(asSnapshot?.combatants)
    ? isolateCharacterState(asSnapshot, pc)
    : characterData;

  const nextUpdatedAt = new Date().toISOString();
  const { error } = await ctx.client
    .from('characters')
    .upsert(
      {
        id: validId,
        user_id: ctx.userId,
        name: charName,
        level: charLevel,
        class_summary: classSummary,
        character_data: isolatedState as unknown as Json,
        is_active: true,
        updated_at: nextUpdatedAt,
      },
      { onConflict: 'id' }
    );

  if (error) throw error;
  ctx.knownUpdatedAt.set(`char:${validId}`, nextUpdatedAt);
  if (!activeCharacterId) {
    ctx.setActiveCharacterId(validId);
  }
  return {};
}

export async function loadCharacter(ctx: CloudRepoContext, characterId: string): Promise<StoredCharacterData | null> {
  const { data, error } = await ctx.client
    .from('characters')
    .select('character_data, updated_at')
    .eq('id', characterId)
    .eq('user_id', ctx.userId)
    .single();

  if (error) throw error;
  if (data?.updated_at) {
    ctx.knownUpdatedAt.set(`char:${characterId}`, data.updated_at);
  }
  return (data?.character_data as unknown as StoredCharacterData) ?? null;
}

interface CharacterListRow {
  id: string;
  user_id: string;
  name: string | null;
  class_summary: string | null;
  level: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const DEFAULT_CHARACTER_LIST_LIMIT = 100;

export async function listCharacters(
  ctx: CloudRepoContext,
  limit = DEFAULT_CHARACTER_LIST_LIMIT
): Promise<CharacterSummary[]> {
  const activeCharacterId = ctx.getActiveCharacterId();
  const { data, error } = await ctx.client
    .from('characters')
    .select('id, user_id, name, class_summary, level, is_active, created_at, updated_at')
    .eq('user_id', ctx.userId)
    .eq('is_active', true)
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  const rows = (data || []) as CharacterListRow[];

  return rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    name: row.name || 'Hero',
    classSummary: row.class_summary || '',
    level: typeof row.level === 'number' ? row.level : 1,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isCurrentActive: row.id === activeCharacterId,
  }));
}

export async function deleteCharacter(ctx: CloudRepoContext, characterId: string): Promise<void> {
  const { error } = await ctx.client
    .from('characters')
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', characterId)
    .eq('user_id', ctx.userId);

  if (error) throw error;

  if (ctx.getActiveCharacterId() === characterId) {
    ctx.setActiveCharacterId(null);
  }
}
