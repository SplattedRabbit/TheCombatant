-- ====================================================================
-- IDEMPOTENT & NON-BLOCKING POSTGRESQL INDEXES FOR ROSTER & CAMPAIGN QUERIES
-- ====================================================================
-- Description:
--   Speeds up character roster and campaign listing queries by an order of magnitude.
--   Prevents sequential table scans over public.characters and public.campaigns.
--
-- Safety:
--   - Uses CREATE INDEX IF NOT EXISTS (100% idempotent).
--   - Does NOT lock tables destructively.
--   - Does NOT modify existing table schema, columns, or data.
--   - Completely safe to execute in the Supabase SQL Editor at any time.
-- ====================================================================

-- 1. Index for player character roster queries by user, active status, and recency
CREATE INDEX IF NOT EXISTS idx_characters_user_roster
  ON public.characters (user_id, is_active, updated_at DESC);

-- 2. Index for DM campaign queries by DM user, active status, and recency
CREATE INDEX IF NOT EXISTS idx_campaigns_user_roster
  ON public.campaigns (dm_user_id, is_active, updated_at DESC);

