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
import type { CharacterSummary } from '../../types/character.ts';
import { generateUUID } from '../../utils/uuid.ts';
import { logger } from '../../utils/logger.ts';

export interface CloudRepoContext {
  client: SupabaseClient<any, 'public', any>;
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

function readStoredLocalPcId(): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem('dd_local_pc_id');
    }
  } catch {}
  return null;
}

export function resolveLocalPC(
  combatants: any[],
  targetId: string | null,
  options?: { allowSingleFallback?: boolean }
): { pc: any | null; allPCs: any[] } {
  const localId = readStoredLocalPcId();
  const allPCs = combatants.filter((c: any) => c.type === 'p');
  const allowSingle = options?.allowSingleFallback ?? true;

  const pc =
    allPCs.find(
      (c: any) =>
        (targetId && (c.id === targetId || c.characterId === targetId)) ||
        (localId && c.id === localId)
    ) ||
    (allowSingle && allPCs.length === 1 ? allPCs[0] : null);

  return { pc, allPCs };
}

export function isolateCharacterState(state: any, pc: any): any {
  const combatants = Array.isArray(state?.combatants) ? state.combatants : [];
  return {
    ...state,
    combatants: pc ? [pc] : combatants.slice(0, 1),
    session: { active: false, role: 'player', roomCode: '' },
    mode: 'player',
  };
}

export async function saveActiveCharacter(
  ctx: CloudRepoContext,
  state: any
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
      ? pc.classes.map((c: any) => `${c.name || c.classType} ${c.level}`).join(' / ')
      : '');

  const isolatedCharacterState = isolateCharacterState(state, pc);

  if (activeCharacterId) {
    const charVersionKey = `char:${activeCharacterId}`;
    const expectedUpdatedAt = ctx.knownUpdatedAt.get(charVersionKey);
    const nextUpdatedAt = new Date().toISOString();

    const query: any = ctx.client
      .from('characters')
      .update({
        name: charName,
        level: charLevel,
        class_summary: classSummary,
        character_data: isolatedCharacterState,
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
        character_data: isolatedCharacterState,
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

export async function loadActiveCharacterState(ctx: CloudRepoContext): Promise<any | null> {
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
      return data.character_data;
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
    return data.character_data;
  }

  return null;
}

export async function saveCharacter(
  ctx: CloudRepoContext,
  characterId: string,
  characterData: any
): Promise<{ skipped?: boolean }> {
  const activeCharacterId = ctx.getActiveCharacterId();
  const validId = characterId || activeCharacterId || generateUUID();
  const localId = readStoredLocalPcId();

  const combatants = Array.isArray(characterData?.combatants) ? characterData.combatants : [];
  const allPCs = combatants.filter((c: any) => c.type === 'p');

  let pc: any = null;
  if (allPCs.length > 0) {
    pc =
      allPCs.find(
        (c: any) =>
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
    pc = characterData;
  }

  const charName = pc?.name || characterData?.name || 'Held';
  const charLevel = typeof pc?.level === 'number' ? pc.level : characterData?.level || 1;
  const classSummary = pc?.classSummary || pc?.class_summary || characterData?.class_summary || '';
  const isolatedState = Array.isArray(characterData?.combatants)
    ? isolateCharacterState(characterData, pc)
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
        character_data: isolatedState,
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

export async function loadCharacter(ctx: CloudRepoContext, characterId: string): Promise<any | null> {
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
  return data?.character_data ?? null;
}

export async function listCharacters(ctx: CloudRepoContext): Promise<CharacterSummary[]> {
  const activeCharacterId = ctx.getActiveCharacterId();
  const { data, error } = await ctx.client
    .from('characters')
    .select('id, user_id, name, class_summary, level, is_active, created_at, updated_at, character_data')
    .eq('user_id', ctx.userId)
    .eq('is_active', true)
    .order('updated_at', { ascending: false });

  if (error) throw error;

  return (data || []).map((row: any) => {
    const rawData = row.character_data;
    const allPCs = Array.isArray(rawData?.combatants)
      ? rawData.combatants.filter((c: any) => c.type === 'p')
      : [];
    const pc =
      allPCs.find((c: any) => c.id === row.id || c.characterId === row.id || c.name === row.name) ||
      allPCs[0] ||
      rawData ||
      {};
    const race = pc?.race || 'Mensch';
    const hpCurrent = typeof pc?.hp === 'number' ? pc.hp : 10;
    const hpMax =
      typeof pc?.maxHP === 'number' ? pc.maxHP : typeof pc?.maxHp === 'number' ? pc.maxHp : 10;

    return {
      id: row.id,
      userId: row.user_id,
      name: row.name || pc?.name || 'Held',
      race,
      classSummary: row.class_summary || pc?.classSummary || '',
      level: typeof row.level === 'number' ? row.level : 1,
      hp: { current: hpCurrent, max: hpMax },
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      isCurrentActive: row.id === activeCharacterId,
    };
  });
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
