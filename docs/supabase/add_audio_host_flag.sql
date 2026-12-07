-- ====================================================================
-- IDEMPOTENT MIGRATION: DM TABLE AUDIO BROADCAST FEATURE FLAG
-- ====================================================================
-- Adds `can_stream_audio` to `public.profiles` (default: false) and
-- prevents regular authenticated clients from self-elevating the flag.
-- Only the Supabase SQL Editor / Table Editor (postgres / service_role)
-- can enable or disable DM audio streaming per account at any time.
-- ====================================================================

-- 1. Add feature flag column (idempotent)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS can_stream_audio boolean NOT NULL DEFAULT false;

-- 2. Anti-tampering trigger: block self-elevation via client-side UPDATE/INSERT
CREATE OR REPLACE FUNCTION public.prevent_self_audio_flag_elevation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'authenticated' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.can_stream_audio := false;
    ELSIF TG_OP = 'UPDATE' AND NEW.can_stream_audio IS DISTINCT FROM OLD.can_stream_audio THEN
      NEW.can_stream_audio := OLD.can_stream_audio;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_self_audio_flag_elevation ON public.profiles;
CREATE TRIGGER trg_prevent_self_audio_flag_elevation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_self_audio_flag_elevation();

-- ====================================================================
-- USAGE (run manually in the Supabase SQL Editor whenever needed):
--   Enable for your DM account:
--     UPDATE public.profiles SET can_stream_audio = true WHERE email = 'your-email@example.com';
--
--   Disable again:
--     UPDATE public.profiles SET can_stream_audio = false WHERE email = 'your-email@example.com';
-- ====================================================================

