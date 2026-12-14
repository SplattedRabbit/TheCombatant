import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockRpc = vi.fn();
const mockFrom = vi.fn();
const mockIsSupabaseConfigured = vi.fn(() => true);
const mockGetCurrentUserId = vi.fn<() => string | null>(() => 'user-1');

vi.mock('../services/supabase/supabaseClient.ts', () => ({
  isSupabaseConfigured: () => mockIsSupabaseConfigured(),
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

vi.mock('../services/storage/StorageService.ts', () => ({
  storageService: {
    getCurrentUserId: () => mockGetCurrentUserId(),
    getAdapter: () => ({}),
  },
}));

import { CampaignService, generateInviteCode } from '../services/campaign/CampaignService.ts';

describe('CampaignService — Invite Entropy & Online Join Hardening', () => {
  let service: CampaignService;

  beforeEach(() => {
    vi.clearAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(true);
    mockGetCurrentUserId.mockReturnValue('user-1');
    service = CampaignService.getInstance();
  });

  it('generateInviteCode produces 6-char unambiguous alphanumeric suffix using crypto.getRandomValues', () => {
    const samples = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const code = generateInviteCode('Curse of Strahd');
      expect(code).toMatch(/^CURSE-[A-HJ-NP-Z2-9]{6}$/);
      samples.add(code);
    }
    expect(samples.size).toBe(20);
  });

  it('throws on empty invite code', async () => {
    await expect(service.joinCampaignByCode('   ')).rejects.toThrow('Please enter an invite code.');
  });

  it('returns null in online mode when invite code does not exist (no silent dummy join)', async () => {
    mockRpc.mockResolvedValue({ data: [], error: null });

    const result = await service.joinCampaignByCode('STRAHD-XXXXXX', 'char-1');
    expect(result).toBeNull();
    expect(mockRpc).toHaveBeenCalledWith('lookup_campaign_by_invite', {
      p_invite_code: 'STRAHD-XXXXXX',
    });
  });

  it('throws explicit error in online mode when cloud lookup fails', async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { code: '500', message: 'network timeout' },
    });

    await expect(service.joinCampaignByCode('RAVEN-7K9P2M', 'char-1')).rejects.toThrow(
      'Could not verify invite code.'
    );
  });

  it('throws explicit error when authenticated member upsert fails', async () => {
    mockRpc.mockResolvedValue({
      data: [{ id: 'camp-uuid-1', name: 'Ravenloft' }],
      error: null,
    });
    mockFrom.mockReturnValue({
      upsert: () => ({
        select: () => ({
          single: async () => ({ data: null, error: { message: 'RLS denied' } }),
        }),
      }),
    });

    await expect(service.joinCampaignByCode('RAVEN-7K9P2M', 'char-1')).rejects.toThrow(
      'Could not register campaign membership.'
    );
  });

  it('returns persisted CampaignMember in online mode when invite and upsert succeed', async () => {
    mockRpc.mockResolvedValue({
      data: [{ id: 'camp-uuid-1', name: 'Ravenloft' }],
      error: null,
    });
    mockFrom.mockReturnValue({
      upsert: () => ({
        select: () => ({
          single: async () => ({
            data: {
              id: 'member-1',
              campaign_id: 'camp-uuid-1',
              user_id: 'user-1',
              character_id: 'char-1',
              role: 'PLAYER',
              joined_at: '2026-12-14T10:00:00Z',
            },
            error: null,
          }),
        }),
      }),
    });

    const member = await service.joinCampaignByCode(' raven 7k9p2m ', 'char-1');
    expect(member).toEqual({
      id: 'member-1',
      campaignId: 'RAVEN-7K9P2M',
      userId: 'user-1',
      characterId: 'char-1',
      role: 'PLAYER',
      joinedAt: '2026-12-14T10:00:00Z',
    });
  });

  it('allows guest room join in offline mode when Supabase is not configured', async () => {
    mockIsSupabaseConfigured.mockReturnValue(false);
    mockGetCurrentUserId.mockReturnValue(null);

    const member = await service.joinCampaignByCode('LOCAL-TEST', 'char-1');
    expect(member).not.toBeNull();
    expect(member?.campaignId).toBe('LOCAL-TEST');
    expect(member?.userId).toMatch(/^guest-/);
    expect(mockRpc).not.toHaveBeenCalled();
  });
});
