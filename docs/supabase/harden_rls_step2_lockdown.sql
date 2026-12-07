-- ====================================================================
-- STEP 2 (ZERO-DOWNTIME): LOCK DOWN CAMPAIGNS SELECT POLICY
-- ====================================================================
-- Run this script AFTER the updated frontend (using lookup_campaign_by_invite)
-- has been deployed to GitHub Pages.
-- ====================================================================

DROP POLICY IF EXISTS "campaigns_select_all" ON public.campaigns;
DROP POLICY IF EXISTS "campaigns_select_authorized" ON public.campaigns;

CREATE POLICY "campaigns_select_authorized" ON public.campaigns
FOR SELECT TO authenticated
USING (
  dm_user_id = auth.uid()
  OR public.is_campaign_member(id, auth.uid())
);
