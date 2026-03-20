CREATE OR REPLACE FUNCTION public.refresh_my_matches(
  p_lost_report_id UUID DEFAULT NULL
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
  v_user_id UUID := auth.uid();
  v_lost_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_lost_report_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.lost_reports
      WHERE id = p_lost_report_id
        AND student_id = v_user_id
    ) THEN
      RAISE EXCEPTION 'Lost report not found';
    END IF;

    RETURN QUERY
    SELECT *
    FROM public.run_advanced_matching(p_lost_report_id, NULL, true);
    RETURN;
  END IF;

  FOR v_lost_id IN
    SELECT id
    FROM public.lost_reports
    WHERE student_id = v_user_id
  LOOP
    RETURN QUERY
    SELECT *
    FROM public.run_advanced_matching(v_lost_id, NULL, true);
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.refresh_found_item_matches(
  p_found_item_id UUID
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
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT (
    public.has_role(v_user_id, 'staff'::public.app_role)
    OR public.has_role(v_user_id, 'admin'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Only staff and admin can refresh found item matches';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.found_items
    WHERE id = p_found_item_id
  ) THEN
    RAISE EXCEPTION 'Found item not found';
  END IF;

  RETURN QUERY
  SELECT *
  FROM public.run_advanced_matching(NULL, p_found_item_id, true);
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_my_matches(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.refresh_found_item_matches(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.refresh_my_matches(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_found_item_matches(UUID) TO authenticated;
