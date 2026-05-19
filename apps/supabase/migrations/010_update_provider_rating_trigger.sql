-- ══════════════════════════════════════════════════════════════════
-- Ustad G — Dynamic Provider Rating and Stats Trigger
-- ══════════════════════════════════════════════════════════════════
--
-- Migration: 010_update_provider_rating_trigger.sql
-- Description: Automatically calculates provider ratings, trust scores,
--              and completed jobs count from real-time customer reviews
--              and completed booking records.
--
-- ══════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────
-- FUNCTION: update_provider_stats_on_review()
-- ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_provider_stats_on_review()
RETURNS TRIGGER AS $$
DECLARE
  v_provider_id UUID;
  v_avg_rating NUMERIC;
  v_trust_score INT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_provider_id := OLD.provider_id;
  ELSE
    v_provider_id := NEW.provider_id;
  END IF;

  -- Calculate average rating
  SELECT COALESCE(AVG(rating), 0)
  INTO v_avg_rating
  FROM public.reviews
  WHERE provider_id = v_provider_id;

  -- Calculate trust score (average rating * 20, capped between 0 and 100)
  v_trust_score := LEAST(100, GREATEST(0, ROUND(v_avg_rating * 20)));

  -- Update provider profile
  UPDATE public.providers
  SET 
    rating = v_avg_rating,
    trust_score = v_trust_score
  WHERE id = v_provider_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on reviews
DROP TRIGGER IF EXISTS trg_update_provider_stats_on_review ON public.reviews;
CREATE TRIGGER trg_update_provider_stats_on_review
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_provider_stats_on_review();


-- ──────────────────────────────────────────────────────────────────
-- FUNCTION: update_provider_completed_jobs()
-- ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_provider_completed_jobs()
RETURNS TRIGGER AS $$
BEGIN
  -- If booking status is updated to completed
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    UPDATE public.providers
    SET completed_jobs = completed_jobs + 1
    WHERE id = NEW.provider_id;
  -- If booking status is updated from completed to something else
  ELSIF NEW.status != 'completed' AND OLD.status = 'completed' THEN
    UPDATE public.providers
    SET completed_jobs = GREATEST(0, completed_jobs - 1)
    WHERE id = NEW.provider_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on bookings
DROP TRIGGER IF EXISTS trg_update_provider_completed_jobs ON public.bookings;
CREATE TRIGGER trg_update_provider_completed_jobs
  AFTER UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION update_provider_completed_jobs();
