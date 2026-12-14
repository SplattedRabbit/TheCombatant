/**
 * @module    CampaignCloudRepo
 * @summary   Cloud persistence & optimistic-locking operations for the Supabase `campaigns` table.
 * @exports   saveActiveCampaign, saveCampaign, loadCampaign, listCampaigns, deleteCampaign
 * @reads     Supabase `campaigns` table, activeCampaignId, knownUpdatedAt
 * @stateOps  keine (updates activeCampaignId & knownUpdatedAt via CloudRepoContext)
 * @depends   CharacterCloudRepo (CloudRepoContext, CloudSaveResult), CampaignSummary, uuid, logger
 * @notHere   Debounce timers, SyncStatus notifications, or `characters` table queries
 */

import type { CampaignSummary } from '../../types/campaign.ts';
import type { Json } from '../supabase/database.types.ts';
import type { StoredState } from './IStorageAdapter.ts';
import type { CloudRepoContext, CloudSaveResult } from './CharacterCloudRepo.ts';
import { generateUUID, generateInviteCode } from '../../utils/uuid.ts';
import { logger } from '../../utils/logger.ts';

export async function saveActiveCampaign(
  ctx: CloudRepoContext,
  state: StoredState
): Promise<CloudSaveResult> {
  const activeCampaignId = ctx.getActiveCampaignId();
  if (!activeCampaignId) {
    logger.warn(
      '[SupabaseStorage] No active campaign selected, skipping cloud save to prevent overwriting another campaign.'
    );
    return { skipped: true };
  }

  const encounterName = state?.meta?.begegnung || 'Campaign';
  const campVersionKey = `camp:${activeCampaignId}`;
  const expectedUpdatedAt = ctx.knownUpdatedAt.get(campVersionKey);
  const nextUpdatedAt = new Date().toISOString();

  const query = ctx.client
    .from('campaigns')
    .update({
      name: encounterName,
      active_encounter_state: state as unknown as Json,
      updated_at: nextUpdatedAt,
    })
    .eq('id', activeCampaignId)
    .eq('dm_user_id', ctx.userId);

  if (expectedUpdatedAt && typeof query.select === 'function') {
    const { data: updatedRow, error } = await query
      .eq('updated_at', expectedUpdatedAt)
      .select('updated_at')
      .maybeSingle();

    if (error) throw error;
    if (!updatedRow) {
      logger.warn('[SupabaseStorage] Optimistic locking conflict for campaign:', activeCampaignId);
      return { conflict: true, conflictMessage: 'Newer campaign changes exist in the cloud.' };
    }
    ctx.knownUpdatedAt.set(campVersionKey, updatedRow?.updated_at || nextUpdatedAt);
  } else if (typeof query.select === 'function') {
    const { data: updatedRow, error } = await query.select('updated_at').maybeSingle();
    if (error) throw error;
    ctx.knownUpdatedAt.set(campVersionKey, updatedRow?.updated_at || nextUpdatedAt);
  } else {
    const { error } = await query;
    if (error) throw error;
    ctx.knownUpdatedAt.set(campVersionKey, nextUpdatedAt);
  }

  logger.log('%c[SupabaseStorage] Updated active campaign successfully:', 'color: #059669;', activeCampaignId);
  return {};
}

export async function saveCampaign(
  ctx: CloudRepoContext,
  campaignId: string,
  encounterState: StoredState,
  metadata?: { name?: string; description?: string; inviteCode?: string }
): Promise<void> {
  const validId = campaignId || ctx.getActiveCampaignId() || generateUUID();
  const encounterName = metadata?.name || encounterState?.meta?.begegnung || 'Campaign';
  const cleanInviteCode =
    metadata?.inviteCode ||
    (encounterState as StoredState & { inviteCode?: string })?.inviteCode ||
    generateInviteCode(encounterName);
  const description = metadata?.description ?? ((encounterState?.meta as { description?: string } | undefined)?.description || '');

  logger.log(
    `%c[SupabaseStorage] Saving campaign ${validId} ("${encounterName}" | ${cleanInviteCode}) for DM: ${ctx.userId}`,
    'color: #0284c7;'
  );
  const nextUpdatedAt = new Date().toISOString();
  const upsertQuery = ctx.client
    .from('campaigns')
    .upsert(
      {
        id: validId,
        dm_user_id: ctx.userId,
        name: encounterName,
        description,
        invite_code: cleanInviteCode,
        active_encounter_state: encounterState as unknown as Json,
        is_active: true,
        updated_at: nextUpdatedAt,
      },
      { onConflict: 'id' }
    );

  if (typeof upsertQuery.select === 'function') {
    const { data: upsertedRow, error } = await upsertQuery.select('updated_at').maybeSingle();
    if (error) throw error;
    ctx.knownUpdatedAt.set(`camp:${validId}`, upsertedRow?.updated_at || nextUpdatedAt);
  } else {
    const { error } = await upsertQuery;
    if (error) throw error;
    ctx.knownUpdatedAt.set(`camp:${validId}`, nextUpdatedAt);
  }
  logger.log('%c[SupabaseStorage] Campaign saved successfully:', 'color: #059669;', validId);
}

export async function loadCampaign(ctx: CloudRepoContext, campaignId: string): Promise<StoredState | null> {
  logger.log(`%c[SupabaseStorage] Loading campaign ${campaignId} for DM: ${ctx.userId}`, 'color: #0284c7;');
  const { data, error } = await ctx.client
    .from('campaigns')
    .select('active_encounter_state, updated_at')
    .eq('id', campaignId)
    .eq('dm_user_id', ctx.userId)
    .single();

  if (error) throw error;
  if (data?.updated_at) {
    ctx.knownUpdatedAt.set(`camp:${campaignId}`, data.updated_at);
  }
  logger.log('%c[SupabaseStorage] Campaign loaded successfully:', 'color: #059669;', campaignId);
  return (data?.active_encounter_state as unknown as StoredState) ?? null;
}

interface CampaignListRow {
  id: string;
  dm_user_id: string;
  name: string | null;
  description: string | null;
  invite_code: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const DEFAULT_CAMPAIGN_LIST_LIMIT = 50;

export async function listCampaigns(
  ctx: CloudRepoContext,
  limit = DEFAULT_CAMPAIGN_LIST_LIMIT
): Promise<CampaignSummary[]> {
  const activeCampaignId = ctx.getActiveCampaignId();
  logger.log(`%c[SupabaseStorage] Listing campaigns for DM: ${ctx.userId}`, 'color: #0284c7;');
  const { data, error } = await ctx.client
    .from('campaigns')
    .select('id, dm_user_id, name, description, invite_code, is_active, created_at, updated_at')
    .eq('dm_user_id', ctx.userId)
    .eq('is_active', true)
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  const rows = (data || []) as CampaignListRow[];
  logger.log(`%c[SupabaseStorage] Loaded ${rows.length} campaigns from cloud`, 'color: #059669;');

  return rows.map((row) => ({
    id: row.id,
    dmUserId: row.dm_user_id,
    name: row.name || 'Campaign',
    description: row.description || '',
    inviteCode: row.invite_code,
    memberCount: 1,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isCurrentActive: row.id === activeCampaignId,
  }));
}

export async function deleteCampaign(ctx: CloudRepoContext, campaignId: string): Promise<void> {
  const { error } = await ctx.client
    .from('campaigns')
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', campaignId)
    .eq('dm_user_id', ctx.userId);

  if (error) throw error;

  if (ctx.getActiveCampaignId() === campaignId) {
    ctx.setActiveCampaignId(null);
  }
}
