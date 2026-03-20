CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS match_tier TEXT NOT NULL DEFAULT 'POTENTIAL',
  ADD COLUMN IF NOT EXISTS match_summary TEXT,
  ADD COLUMN IF NOT EXISTS match_reasons TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS score_breakdown JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS last_scored_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'matches_match_tier_check'
      AND conrelid = 'public.matches'::regclass
  ) THEN
    ALTER TABLE public.matches
      ADD CONSTRAINT matches_match_tier_check
      CHECK (match_tier IN ('POTENTIAL', 'STRONG', 'HIGH_CONFIDENCE'));
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS lost_reports_title_trgm_idx
  ON public.lost_reports USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS lost_reports_description_trgm_idx
  ON public.lost_reports USING gin (description gin_trgm_ops);

CREATE INDEX IF NOT EXISTS found_items_title_trgm_idx
  ON public.found_items USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS found_items_description_trgm_idx
  ON public.found_items USING gin (description gin_trgm_ops);

CREATE INDEX IF NOT EXISTS matches_confidence_idx
  ON public.matches (confidence DESC);

CREATE OR REPLACE FUNCTION public.normalize_match_text(p_text TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT trim(
    regexp_replace(
      lower(unaccent(COALESCE(p_text, ''))),
      '[^a-z0-9]+',
      ' ',
      'g'
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.token_overlap_score(p_left TEXT, p_right TEXT)
RETURNS NUMERIC
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  WITH left_tokens AS (
    SELECT DISTINCT token
    FROM unnest(regexp_split_to_array(public.normalize_match_text(p_left), '\s+')) AS token
    WHERE token <> '' AND char_length(token) > 1
  ),
  right_tokens AS (
    SELECT DISTINCT token
    FROM unnest(regexp_split_to_array(public.normalize_match_text(p_right), '\s+')) AS token
    WHERE token <> '' AND char_length(token) > 1
  ),
  counts AS (
    SELECT
      (
        SELECT count(*)
        FROM (
          SELECT token FROM left_tokens
          INTERSECT
          SELECT token FROM right_tokens
        ) AS shared_tokens
      ) AS intersection_count,
      (
        SELECT count(*)
        FROM (
          SELECT token FROM left_tokens
          UNION
          SELECT token FROM right_tokens
        ) AS union_tokens
      ) AS union_count
  )
  SELECT
    CASE
      WHEN union_count = 0 THEN 0
      ELSE round(intersection_count::NUMERIC / union_count::NUMERIC, 4)
    END
  FROM counts;
$$;

CREATE OR REPLACE FUNCTION public.hybrid_text_similarity(p_left TEXT, p_right TEXT)
RETURNS NUMERIC
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT GREATEST(
    COALESCE(similarity(public.normalize_match_text(p_left), public.normalize_match_text(p_right)), 0),
    COALESCE(word_similarity(public.normalize_match_text(p_left), public.normalize_match_text(p_right)), 0),
    COALESCE(public.token_overlap_score(p_left, p_right), 0)
  );
$$;

CREATE OR REPLACE FUNCTION public.date_proximity_score(p_left DATE, p_right DATE)
RETURNS NUMERIC
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_left IS NULL OR p_right IS NULL THEN 0
    WHEN abs(p_left - p_right) <= 1 THEN 12
    WHEN abs(p_left - p_right) <= 3 THEN 10
    WHEN abs(p_left - p_right) <= 7 THEN 7
    WHEN abs(p_left - p_right) <= 14 THEN 4
    WHEN abs(p_left - p_right) <= 30 THEN 1
    ELSE 0
  END;
$$;

CREATE OR REPLACE FUNCTION public.calculate_match_insights(p_lost_id UUID, p_found_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lost public.lost_reports%ROWTYPE;
  v_found public.found_items%ROWTYPE;
  v_category_score NUMERIC := 0;
  v_location_score NUMERIC := 0;
  v_color_score NUMERIC := 0;
  v_brand_score NUMERIC := 0;
  v_title_score NUMERIC := 0;
  v_description_score NUMERIC := 0;
  v_combined_text_score NUMERIC := 0;
  v_date_score NUMERIC := 0;
  v_bonus_score NUMERIC := 0;
  v_title_similarity NUMERIC := 0;
  v_title_overlap NUMERIC := 0;
  v_description_similarity NUMERIC := 0;
  v_description_overlap NUMERIC := 0;
  v_combined_similarity NUMERIC := 0;
  v_brand_similarity NUMERIC := 0;
  v_location_similarity NUMERIC := 0;
  v_summary_reasons TEXT;
  v_summary TEXT;
  v_score NUMERIC := 0;
  v_reasons TEXT[] := ARRAY[]::TEXT[];
  v_threshold NUMERIC := 45;
  v_tier TEXT := 'LOW';
BEGIN
  SELECT * INTO v_lost
  FROM public.lost_reports
  WHERE id = p_lost_id;

  SELECT * INTO v_found
  FROM public.found_items
  WHERE id = p_found_id;

  IF v_lost IS NULL OR v_found IS NULL THEN
    RETURN jsonb_build_object(
      'lost_report_id', p_lost_id,
      'found_item_id', p_found_id,
      'confidence', 0,
      'should_match', false,
      'tier', 'LOW',
      'summary', 'Missing report or found item data.',
      'reasons', jsonb_build_array(),
      'breakdown', '{}'::jsonb
    );
  END IF;

  IF public.normalize_match_text(v_lost.category) <> ''
     AND public.normalize_match_text(v_lost.category) = public.normalize_match_text(v_found.category) THEN
    v_category_score := 20;
    v_reasons := array_append(v_reasons, 'exact category match');
  ELSIF public.hybrid_text_similarity(v_lost.category, v_found.category) >= 0.70 THEN
    v_category_score := 8;
    v_reasons := array_append(v_reasons, 'closely related category');
  END IF;

  v_location_similarity := public.hybrid_text_similarity(v_lost.last_seen_location, v_found.location_found);
  IF public.normalize_match_text(v_lost.last_seen_location) <> ''
     AND public.normalize_match_text(v_lost.last_seen_location) = public.normalize_match_text(v_found.location_found) THEN
    v_location_score := 16;
    v_reasons := array_append(v_reasons, 'same campus location');
  ELSIF v_location_similarity >= 0.55 THEN
    v_location_score := 8;
    v_reasons := array_append(v_reasons, 'similar location wording');
  END IF;

  IF public.normalize_match_text(v_lost.color) <> ''
     AND public.normalize_match_text(v_lost.color) = public.normalize_match_text(v_found.color) THEN
    v_color_score := 8;
    v_reasons := array_append(v_reasons, 'matching color');
  ELSIF public.token_overlap_score(v_lost.color, v_found.color) >= 0.50 THEN
    v_color_score := 4;
    v_reasons := array_append(v_reasons, 'similar color description');
  END IF;

  v_brand_similarity := public.hybrid_text_similarity(v_lost.brand, v_found.brand);
  IF public.normalize_match_text(v_lost.brand) <> ''
     AND public.normalize_match_text(v_lost.brand) = public.normalize_match_text(v_found.brand) THEN
    v_brand_score := 12;
    v_reasons := array_append(v_reasons, 'same brand');
  ELSIF v_brand_similarity >= 0.72 THEN
    v_brand_score := 6;
    v_reasons := array_append(v_reasons, 'similar brand naming');
  END IF;

  v_title_similarity := public.hybrid_text_similarity(v_lost.title, v_found.title);
  v_title_overlap := public.token_overlap_score(v_lost.title, v_found.title);
  v_title_score := LEAST(round(v_title_similarity * 20 + v_title_overlap * 10, 2), 24);
  IF v_title_similarity >= 0.75 OR v_title_overlap >= 0.60 THEN
    v_reasons := array_append(v_reasons, 'strong title similarity');
  ELSIF v_title_similarity >= 0.45 OR v_title_overlap >= 0.35 THEN
    v_reasons := array_append(v_reasons, 'partial title overlap');
  END IF;

  v_description_similarity := public.hybrid_text_similarity(v_lost.description, v_found.description);
  v_description_overlap := public.token_overlap_score(v_lost.description, v_found.description);
  v_description_score := LEAST(round(v_description_similarity * 12 + v_description_overlap * 4, 2), 14);
  IF v_description_similarity >= 0.65 OR v_description_overlap >= 0.45 THEN
    v_reasons := array_append(v_reasons, 'description details line up');
  END IF;

  v_combined_similarity := public.hybrid_text_similarity(
    CONCAT_WS(' ', v_lost.title, v_lost.description, v_lost.brand, v_lost.color),
    CONCAT_WS(' ', v_found.title, v_found.description, v_found.brand, v_found.color)
  );
  v_combined_text_score := LEAST(round(v_combined_similarity * 10, 2), 10);

  v_date_score := public.date_proximity_score(v_lost.date_lost, v_found.date_found);
  IF v_date_score >= 10 THEN
    v_reasons := array_append(v_reasons, 'lost and found dates are very close');
  ELSIF v_date_score >= 4 THEN
    v_reasons := array_append(v_reasons, 'dates are reasonably close');
  END IF;

  IF v_category_score >= 20 AND v_brand_score >= 10 AND v_title_similarity >= 0.65 THEN
    v_bonus_score := 6;
    v_reasons := array_append(v_reasons, 'high-confidence structured signals');
  ELSIF v_location_score >= 8 AND v_date_score >= 7 AND v_title_similarity >= 0.55 THEN
    v_bonus_score := 4;
    v_reasons := array_append(v_reasons, 'time and place strongly reinforce the text match');
  END IF;

  v_score := LEAST(round(
    v_category_score
    + v_location_score
    + v_color_score
    + v_brand_score
    + v_title_score
    + v_description_score
    + v_combined_text_score
    + v_date_score
    + v_bonus_score
  ), 100);

  IF v_score >= 80 THEN
    v_tier := 'HIGH_CONFIDENCE';
  ELSIF v_score >= 60 THEN
    v_tier := 'STRONG';
  ELSIF v_score >= v_threshold THEN
    v_tier := 'POTENTIAL';
  ELSE
    v_tier := 'LOW';
  END IF;

  IF COALESCE(array_length(v_reasons, 1), 0) = 0 THEN
    v_summary_reasons := 'limited matching signals';
  ELSE
    v_summary_reasons := array_to_string(v_reasons[1:LEAST(array_length(v_reasons, 1), 3)], ', ');
  END IF;

  IF v_score >= 80 THEN
    v_summary := 'High-confidence AI match based on ' || v_summary_reasons || '.';
  ELSIF v_score >= 60 THEN
    v_summary := 'Strong match candidate driven by ' || v_summary_reasons || '.';
  ELSIF v_score >= v_threshold THEN
    v_summary := 'Potential match surfaced from ' || v_summary_reasons || '.';
  ELSE
    v_summary := 'Not enough evidence for an automated match.';
  END IF;

  RETURN jsonb_build_object(
    'lost_report_id', p_lost_id,
    'found_item_id', p_found_id,
    'confidence', v_score,
    'should_match', v_score >= v_threshold,
    'tier', v_tier,
    'summary', v_summary,
    'reasons', to_jsonb(v_reasons),
    'breakdown', jsonb_build_object(
      'category', v_category_score,
      'location', v_location_score,
      'color', v_color_score,
      'brand', v_brand_score,
      'title', v_title_score,
      'description', v_description_score,
      'combined_text', v_combined_text_score,
      'date', v_date_score,
      'bonus', v_bonus_score,
      'title_similarity', round(v_title_similarity, 4),
      'title_token_overlap', round(v_title_overlap, 4),
      'description_similarity', round(v_description_similarity, 4),
      'description_token_overlap', round(v_description_overlap, 4),
      'combined_similarity', round(v_combined_similarity, 4),
      'brand_similarity', round(v_brand_similarity, 4),
      'location_similarity', round(v_location_similarity, 4)
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.calculate_match_confidence(p_lost_id UUID, p_found_id UUID)
RETURNS NUMERIC
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((public.calculate_match_insights(p_lost_id, p_found_id) ->> 'confidence')::NUMERIC, 0);
$$;

CREATE OR REPLACE FUNCTION public.sync_found_item_match_status(p_found_item_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_matches BOOLEAN := false;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM public.matches
    WHERE found_item_id = p_found_item_id
  )
  INTO v_has_matches;

  IF v_has_matches THEN
    UPDATE public.found_items
    SET status = 'MATCHED'::public.item_status
    WHERE id = p_found_item_id
      AND status = 'STORED'::public.item_status;
  ELSE
    UPDATE public.found_items
    SET status = 'STORED'::public.item_status
    WHERE id = p_found_item_id
      AND status = 'MATCHED'::public.item_status;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_ai_match_candidate(
  p_lost_id UUID,
  p_found_id UUID,
  p_notify BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_insights JSONB;
  v_confidence NUMERIC := 0;
  v_should_match BOOLEAN := false;
  v_tier TEXT := 'LOW';
  v_summary TEXT := '';
  v_reasons TEXT[] := ARRAY[]::TEXT[];
  v_breakdown JSONB := '{}'::JSONB;
  v_existing BOOLEAN := false;
  v_lost_title TEXT := '';
  v_student_id UUID;
  v_found_status public.item_status;
BEGIN
  SELECT status
  INTO v_found_status
  FROM public.found_items
  WHERE id = p_found_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'lost_report_id', p_lost_id,
      'found_item_id', p_found_id,
      'confidence', 0,
      'should_match', false,
      'tier', 'LOW',
      'summary', 'Found item not available.',
      'reasons', jsonb_build_array(),
      'breakdown', '{}'::jsonb
    );
  END IF;

  v_insights := public.calculate_match_insights(p_lost_id, p_found_id);
  v_confidence := COALESCE((v_insights ->> 'confidence')::NUMERIC, 0);
  v_should_match := COALESCE((v_insights ->> 'should_match')::BOOLEAN, false);
  v_tier := COALESCE(v_insights ->> 'tier', 'LOW');
  v_summary := COALESCE(v_insights ->> 'summary', '');
  v_breakdown := COALESCE(v_insights -> 'breakdown', '{}'::JSONB);

  SELECT COALESCE(array_agg(reason), ARRAY[]::TEXT[])
  INTO v_reasons
  FROM jsonb_array_elements_text(COALESCE(v_insights -> 'reasons', '[]'::JSONB)) AS reason;

  SELECT EXISTS (
    SELECT 1
    FROM public.matches
    WHERE lost_report_id = p_lost_id
      AND found_item_id = p_found_id
  )
  INTO v_existing;

  IF v_should_match AND v_found_status NOT IN ('RETURNED'::public.item_status, 'EXPIRED'::public.item_status) THEN
    INSERT INTO public.matches (
      lost_report_id,
      found_item_id,
      confidence,
      match_tier,
      match_summary,
      match_reasons,
      score_breakdown,
      last_scored_at
    )
    VALUES (
      p_lost_id,
      p_found_id,
      v_confidence,
      v_tier,
      v_summary,
      v_reasons,
      v_breakdown,
      now()
    )
    ON CONFLICT (lost_report_id, found_item_id) DO UPDATE
    SET
      confidence = EXCLUDED.confidence,
      match_tier = EXCLUDED.match_tier,
      match_summary = EXCLUDED.match_summary,
      match_reasons = EXCLUDED.match_reasons,
      score_breakdown = EXCLUDED.score_breakdown,
      last_scored_at = EXCLUDED.last_scored_at;

    PERFORM public.sync_found_item_match_status(p_found_id);

    IF p_notify AND NOT v_existing THEN
      SELECT title, student_id
      INTO v_lost_title, v_student_id
      FROM public.lost_reports
      WHERE id = p_lost_id;

      IF v_student_id IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, title, message, link)
        VALUES (
          v_student_id,
          'AI Match Detected',
          'We found a ' || lower(replace(v_tier, '_', ' ')) || ' match for "' || v_lost_title || '" with ' || v_confidence || '% confidence.',
          '/my-matches'
        );
      END IF;
    END IF;
  ELSIF v_existing AND v_found_status IN ('STORED'::public.item_status, 'MATCHED'::public.item_status) THEN
    DELETE FROM public.matches
    WHERE lost_report_id = p_lost_id
      AND found_item_id = p_found_id;

    PERFORM public.sync_found_item_match_status(p_found_id);
  END IF;

  RETURN v_insights || jsonb_build_object(
    'existing_before', v_existing,
    'exists_now', v_should_match
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.run_advanced_matching(
  p_lost_report_id UUID DEFAULT NULL,
  p_found_item_id UUID DEFAULT NULL,
  p_notify BOOLEAN DEFAULT true
)
RETURNS TABLE (
  lost_report_id UUID,
  found_item_id UUID,
  confidence NUMERIC,
  match_tier TEXT,
  match_summary TEXT,
  should_match BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lost_id UUID;
  v_found_id UUID;
  v_result JSONB;
BEGIN
  IF p_lost_report_id IS NOT NULL AND p_found_item_id IS NOT NULL THEN
    v_result := public.upsert_ai_match_candidate(p_lost_report_id, p_found_item_id, p_notify);
    RETURN QUERY
    SELECT
      (v_result ->> 'lost_report_id')::UUID,
      (v_result ->> 'found_item_id')::UUID,
      COALESCE((v_result ->> 'confidence')::NUMERIC, 0),
      COALESCE(v_result ->> 'tier', 'LOW'),
      COALESCE(v_result ->> 'summary', ''),
      COALESCE((v_result ->> 'should_match')::BOOLEAN, false);
    RETURN;
  END IF;

  IF p_lost_report_id IS NOT NULL THEN
    FOR v_found_id IN
      SELECT id
      FROM public.found_items
      WHERE status IN ('STORED', 'MATCHED', 'CLAIM_REQUESTED', 'VERIFIED')
    LOOP
      v_result := public.upsert_ai_match_candidate(p_lost_report_id, v_found_id, p_notify);
      RETURN QUERY
      SELECT
        (v_result ->> 'lost_report_id')::UUID,
        (v_result ->> 'found_item_id')::UUID,
        COALESCE((v_result ->> 'confidence')::NUMERIC, 0),
        COALESCE(v_result ->> 'tier', 'LOW'),
        COALESCE(v_result ->> 'summary', ''),
        COALESCE((v_result ->> 'should_match')::BOOLEAN, false);
    END LOOP;
    RETURN;
  END IF;

  IF p_found_item_id IS NOT NULL THEN
    FOR v_lost_id IN
      SELECT id
      FROM public.lost_reports
    LOOP
      v_result := public.upsert_ai_match_candidate(v_lost_id, p_found_item_id, p_notify);
      RETURN QUERY
      SELECT
        (v_result ->> 'lost_report_id')::UUID,
        (v_result ->> 'found_item_id')::UUID,
        COALESCE((v_result ->> 'confidence')::NUMERIC, 0),
        COALESCE(v_result ->> 'tier', 'LOW'),
        COALESCE(v_result ->> 'summary', ''),
        COALESCE((v_result ->> 'should_match')::BOOLEAN, false);
    END LOOP;
    RETURN;
  END IF;

  FOR v_lost_id IN
    SELECT id
    FROM public.lost_reports
  LOOP
    FOR v_found_id IN
      SELECT id
      FROM public.found_items
      WHERE status IN ('STORED', 'MATCHED', 'CLAIM_REQUESTED', 'VERIFIED')
    LOOP
      v_result := public.upsert_ai_match_candidate(v_lost_id, v_found_id, p_notify);
      RETURN QUERY
      SELECT
        (v_result ->> 'lost_report_id')::UUID,
        (v_result ->> 'found_item_id')::UUID,
        COALESCE((v_result ->> 'confidence')::NUMERIC, 0),
        COALESCE(v_result ->> 'tier', 'LOW'),
        COALESCE(v_result ->> 'summary', ''),
        COALESCE((v_result ->> 'should_match')::BOOLEAN, false);
    END LOOP;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.process_advanced_matching_triggers()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_TABLE_NAME = 'lost_reports' THEN
    PERFORM public.run_advanced_matching(NEW.id, NULL, true);
  ELSIF TG_TABLE_NAME = 'found_items' THEN
    IF NEW.status NOT IN ('RETURNED'::public.item_status, 'EXPIRED'::public.item_status) THEN
      PERFORM public.run_advanced_matching(NULL, NEW.id, true);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_match_on_lost_report ON public.lost_reports;
DROP TRIGGER IF EXISTS trigger_match_on_found_item ON public.found_items;

CREATE TRIGGER trigger_match_on_lost_report
AFTER INSERT OR UPDATE OF title, description, category, color, brand, last_seen_location, date_lost
ON public.lost_reports
FOR EACH ROW
EXECUTE FUNCTION public.process_advanced_matching_triggers();

CREATE TRIGGER trigger_match_on_found_item
AFTER INSERT OR UPDATE OF title, description, category, color, brand, location_found, date_found, status
ON public.found_items
FOR EACH ROW
EXECUTE FUNCTION public.process_advanced_matching_triggers();

REVOKE ALL ON FUNCTION public.run_advanced_matching(UUID, UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.run_advanced_matching(UUID, UUID, BOOLEAN) TO service_role;
