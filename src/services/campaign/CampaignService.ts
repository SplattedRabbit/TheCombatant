/**
 * @module    CampaignService
 * @summary   Central service for Dungeon Master multi-campaign management and session isolation.
 *            Coordinates campaign listing, creation, duplication, deletion,
 *            invite-code generation, and zero-loss encounter switching.
 */

import type { CampaignSummary, CampaignMember, CampaignCreateInput, CampaignFilterOptions } from '../../types/campaign.ts';
import { storageService } from '../storage/StorageService.ts';
import { supabase as defaultSupabaseClient, isSupabaseConfigured } from '../supabase/supabaseClient.ts';
import { generateUUID, generateInviteCode } from '../../utils/uuid.ts';
import { logger } from '../../utils/logger.ts';
import { applyLoadedState, CombatState, getState, StateEvents } from '../../../js/state.js';
import { createInitialState } from '../../../js/models/model-core.js';
import { clearSyncCaches } from '../network/RealtimeSyncBridge.ts';
import { realtimeManager } from '../network/RealtimeManager.ts';

export { generateInviteCode };

import type { StoredState } from '../storage/IStorageAdapter.ts';

export class CampaignService {
  private static instance: CampaignService | null = null;

  public static getInstance(): CampaignService {
    if (!CampaignService.instance) {
      CampaignService.instance = new CampaignService();
    }
    return CampaignService.instance;
  }

  /**
   * Returns list of all available campaigns from the active storage adapter.
   */
  public async listCampaigns(filter?: CampaignFilterOptions): Promise<CampaignSummary[]> {
    const adapter = storageService.getAdapter();
    let campaigns: CampaignSummary[] = [];

    if (typeof adapter.listCampaigns === 'function') {
      const res = adapter.listCampaigns();
      campaigns = res instanceof Promise ? await res : res;
    }

    // Apply filtering & sorting
    if (filter?.searchQuery) {
      const q = filter.searchQuery.toLowerCase().trim();
      campaigns = campaigns.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q)) ||
          c.inviteCode.toLowerCase().includes(q) ||
          (c.location && c.location.toLowerCase().includes(q))
      );
    }

    if (filter?.sortBy) {
      const dir = filter.sortDirection === 'asc' ? 1 : -1;
      campaigns.sort((a, b) => {
        if (filter.sortBy === 'name') {
          return a.name.localeCompare(b.name) * dir;
        }
        if (filter.sortBy === 'round') {
          return ((a.round ?? 0) - (b.round ?? 0)) * dir;
        }
        return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * dir;
      });
    }

    return campaigns;
  }

  /**
   * Fetches full campaign encounter state by ID.
   */
  public async getCampaign(campaignId: string): Promise<StoredState | null> {
    const adapter = storageService.getAdapter();
    if (typeof adapter.loadCampaign === 'function') {
      const res = adapter.loadCampaign(campaignId);
      return res instanceof Promise ? await res : res;
    }
    return null;
  }

  /**
   * Creates a new campaign in the active storage adapter.
   */
  public async createCampaign(input: CampaignCreateInput): Promise<CampaignSummary> {
    const adapter = storageService.getAdapter();
    const campaignId = generateUUID();
    const inviteCode = input.inviteCode || generateInviteCode(input.name);

    let encounterState = input.initialState;
    if (!encounterState) {
      const fresh = createInitialState();
      fresh.session = { role: 'host' };
      fresh.meta = {
        begegnung: input.name,
        ort: 'Dungeon',
        xpBudget: '',
        xpVerteilt: '',
        sitzung: '1',
      };
      fresh.combatants = [];
      fresh.round = 1;
      fresh.activeIdx = 0;
      encounterState = fresh;
    }

    if (typeof adapter.saveCampaign === 'function') {
      const res = adapter.saveCampaign(campaignId, encounterState, {
        name: input.name,
        description: input.description,
        inviteCode,
      });
      if (res instanceof Promise) await res;
    }

    const summary: CampaignSummary = {
      id: campaignId,
      dmUserId: storageService.getCurrentUserId() || 'local-guest',
      name: input.name,
      description: input.description || '',
      inviteCode,
      combatantCount: Array.isArray(encounterState?.combatants) ? encounterState.combatants.length : 0,
      round: typeof encounterState?.round === 'number' ? encounterState.round : 1,
      turn: typeof encounterState?.activeIdx === 'number' ? encounterState.activeIdx : 0,
      encounterName: encounterState?.meta?.begegnung || input.name,
      location: encounterState?.meta?.ort || 'Dungeon',
      memberCount: 1,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isCurrentActive: false,
    };

    return summary;
  }

  /**
   * Duplicates an existing campaign with all monsters, initiative, and encounters cloned.
   */
  public async duplicateCampaign(campaignId: string, newName?: string): Promise<CampaignSummary> {
    const existing = await this.getCampaign(campaignId);
    if (!existing) {
      throw new Error(`Campaign ${campaignId} not found.`);
    }

    const cloned = JSON.parse(JSON.stringify(existing));
    const targetName = newName || `${existing?.meta?.begegnung || 'Campaign'} (Copy)`;
    if (cloned.meta) {
      cloned.meta.begegnung = targetName;
    }

    const adapter = storageService.getAdapter();
    let existingInviteCode = '';
    if (typeof adapter.listCampaigns === 'function') {
      const all = await adapter.listCampaigns();
      const match = all.find((c) => c.id === campaignId);
      if (match?.inviteCode) existingInviteCode = match.inviteCode;
    }

    let dupCode = generateInviteCode(targetName);
    let attempts = 0;
    while (existingInviteCode && dupCode === existingInviteCode && attempts < 10) {
      dupCode = generateInviteCode(targetName);
      attempts++;
    }

    return this.createCampaign({
      name: targetName,
      description: `Copy of campaign ${campaignId}`,
      inviteCode: dupCode,
      initialState: cloned,
    });
  }

  /**
   * Deletes a campaign by ID. If active, switches to fallback or creates default.
   */
  public async deleteCampaign(campaignId: string): Promise<void> {
    const adapter = storageService.getAdapter();
    const currentActiveId = typeof adapter.getActiveCampaignId === 'function' ? adapter.getActiveCampaignId() : null;

    if (typeof adapter.deleteCampaign === 'function') {
      const res = adapter.deleteCampaign(campaignId);
      if (res instanceof Promise) await res;
    }

    if (currentActiveId === campaignId) {
      const remaining = await this.listCampaigns();
      if (remaining.length > 0) {
        await this.switchActiveCampaign(remaining[0].id);
      } else {
        if (typeof adapter.setActiveCampaignId === 'function') {
          adapter.setActiveCampaignId(null);
        }
        const fresh = createInitialState();
        fresh.session = { role: 'host' };
        fresh.combatants = [];
        applyLoadedState(fresh);
        StateEvents.emit('state_changed', getState());
        StateEvents.emit('encounter_changed', getState());
      }
    }
  }

  /**
   * Zero-Loss Campaign & Encounter Switching:
   * Flushes current encounter saves -> loads target encounter state -> updates activeCampaignId -> hydriert CombatState.
   */
  public async switchActiveCampaign(
    campaignId: string,
    options?: { inviteCode?: string; connectRealtime?: boolean }
  ): Promise<boolean> {
    try {
      const adapter = storageService.getAdapter();

      // 0. Flush pending saves and clean sync caches
      await storageService.flushPendingSaves();
      clearSyncCaches();

      // 1. Load target campaign encounter state from storage
      const targetState = await this.getCampaign(campaignId);
      if (!targetState) {
        console.warn(`[CampaignService] Could not find encounter state for campaign ${campaignId}`);
        return false;
      }

      // Resolve canonical roomCode (always prefer inviteCode over UUID)
      let roomCode = options?.inviteCode || targetState?.inviteCode || targetState?.session?.roomCode;
      if (!roomCode) {
        const all = await this.listCampaigns();
        roomCode = all.find((c) => c.id === campaignId)?.inviteCode || campaignId;
      }

      // 2. Update adapter pointer to target campaign
      if (typeof adapter.setActiveCampaignId === 'function') {
        adapter.setActiveCampaignId(campaignId);
      }

      // 3. Clear any prior player localPCId before hydrating DM campaign state
      if (typeof CombatState?.updateSession === 'function') {
        CombatState.updateSession(true, 'host', roomCode);
      }

      // 4. Hydrate in-memory state with canonical host session
      const hydratedTarget = {
        ...targetState,
        mode: 'dm',
        session: {
          ...(targetState.session || {}),
          active: true,
          role: 'host',
          roomCode,
        },
      };
      applyLoadedState(hydratedTarget);

      // 4. Switch WebSocket room using inviteCode (never raw UUID if inviteCode exists)
      if (options?.connectRealtime || realtimeManager.getStatus() === 'connected') {
        const userId = storageService.getCurrentUserId() || 'dm-host';
        await realtimeManager.joinCampaign(roomCode, 'host', {
          userId,
          userName: 'Dungeon Master',
        });
      }

      // 5. Emit state change events
      StateEvents.emit('state_changed', getState());
      StateEvents.emit('encounter_changed', getState());

      return true;
    } catch (err) {
      console.error(`[CampaignService] Failed to switch to campaign ${campaignId}:`, err);
      return false;
    }
  }

  /**
   * Allows a player to join a campaign using its unique invite code.
   * In online mode (Supabase configured), verifies the invite code against the cloud DB
   * and throws explicit errors on network/DB/membership failures instead of falling back silently.
   */
  public async joinCampaignByCode(inviteCode: string, characterId?: string | null): Promise<CampaignMember | null> {
    const cleanCode = inviteCode.trim().toUpperCase().replace(/\s+/g, '-');
    if (!cleanCode) {
      throw new Error('Please enter an invite code.');
    }

    const currentUserId = storageService.getCurrentUserId();
    const client = defaultSupabaseClient;

    // 1. Online mode: verify campaign exists in cloud DB via secure RPC
    if (isSupabaseConfigured()) {
      let cloudCampaign: { id: string; name?: string } | null = null;
      let lookupError: unknown = null;

      try {
        const { data: rpcRows, error: rpcError } = await client.rpc('lookup_campaign_by_invite', {
          p_invite_code: cleanCode,
        });

        if (!rpcError) {
          if (Array.isArray(rpcRows) && rpcRows.length > 0) {
            cloudCampaign = rpcRows[0];
          }
        } else {
          // Fallback query only if the RPC itself is unavailable during schema rollout
          const rpcMsg = String(rpcError?.message || '').toLowerCase();
          const isMissingRpc =
            rpcError?.code === 'PGRST202' ||
            rpcError?.code === '42883' ||
            rpcMsg.includes('does not exist') ||
            rpcMsg.includes('could not find the function');

          if (isMissingRpc) {
            const { data: campaign, error } = await client
              .from('campaigns')
              .select('id, name')
              .eq('invite_code', cleanCode)
              .eq('is_active', true)
              .maybeSingle();

            if (error) {
              lookupError = error;
            } else if (campaign) {
              cloudCampaign = campaign;
            }
          } else {
            lookupError = rpcError;
          }
        }
      } catch (cloudErr) {
        lookupError = cloudErr;
      }

      if (lookupError) {
        logger.warn('[CampaignService] Cloud campaign lookup failed:', lookupError);
        throw new Error('Could not verify invite code. Please check your connection and try again.');
      }

      if (!cloudCampaign?.id) {
        return null;
      }

      // 2. If user is authenticated, persist campaign membership in cloud DB
      if (currentUserId) {
        const { data: member, error: memberError } = await client
          .from('campaign_members')
          .upsert(
            {
              campaign_id: cloudCampaign.id,
              user_id: currentUserId,
              character_id: characterId || null,
              role: 'PLAYER',
            },
            { onConflict: 'campaign_id,user_id' }
          )
          .select()
          .single();

        if (memberError || !member) {
          logger.warn('[CampaignService] Cloud member upsert failed:', memberError);
          throw new Error('Could not register campaign membership. Please try again.');
        }

        return {
          id: member.id,
          campaignId: cleanCode,
          userId: member.user_id,
          characterId: member.character_id,
          role: member.role as 'PLAYER',
          joinedAt: member.joined_at,
        };
      }

      // Anonymous table guest joining a verified active cloud campaign
      return {
        id: generateUUID(),
        campaignId: cleanCode,
        userId: 'guest-' + generateUUID().slice(0, 8),
        characterId: characterId || null,
        role: 'PLAYER',
        joinedAt: new Date().toISOString(),
      };
    }

    // 3. Offline / Unconfigured Guest Mode (no Supabase backend): allow direct room join
    return {
      id: generateUUID(),
      campaignId: cleanCode,
      userId: currentUserId || 'guest-' + generateUUID().slice(0, 8),
      characterId: characterId || null,
      role: 'PLAYER',
      joinedAt: new Date().toISOString(),
    };
  }

  /**
   * Returns current active campaign ID.
   */
  public getActiveCampaignId(): string | null {
    const adapter = storageService.getAdapter();
    if (typeof adapter.getActiveCampaignId === 'function') {
      return adapter.getActiveCampaignId();
    }
    return null;
  }
}

export const campaignService = CampaignService.getInstance();
