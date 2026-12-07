-- ====================================================================
-- STEP 1 (ZERO-DOWNTIME): PREPARE INVITE RPC, INDEXES & PROFILE RLS
-- ====================================================================
-- Run this script FIRST in the Supabase SQL Editor (before or right
-- when deploying the updated frontend).
-- It keeps `campaigns_select_all` intact temporarily so already-open
-- client tabs do not break during rollout.
-- ====================================================================

-- 1. Index for fast invite code lookups
CREATE INDEX IF NOT EXISTS idx_campaigns_invite_lookup
  ON public.campaigns (invite_code, is_active);

-- 2. SECURITY DEFINER RPC for invite-code lookup (returns ONLY id & name)
--    Never exposes active_encounter_state, dm_user_id, or other campaigns.
CREATE OR REPLACE FUNCTION public.lookup_campaign_by_invite(p_invite_code text)
RETURNS TABLE(id uuid, name text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT c.id, c.name
  FROM public.campaigns c
  WHERE upper(trim(c.invite_code)) = upper(trim(p_invite_code))
    AND c.is_active = true
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.lookup_campaign_by_invite(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_campaign_by_invite(text) TO anon, authenticated;

-- 3. SECURITY DEFINER helper to check campaign membership without RLS recursion
CREATE OR REPLACE FUNCTION public.is_campaign_member(target_campaign_id uuid, target_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.campaign_members
    WHERE campaign_id = target_campaign_id
      AND user_id = target_user_id
  );
$$;

-- 4. Restrict public.profiles SELECT to the authenticated user's own row
DROP POLICY IF EXISTS "profiles_select_all" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;

CREATE POLICY "profiles_select_own" ON public.profiles
FOR SELECT TO authenticated
USING (id = auth.uid());
