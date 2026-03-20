-- Prevent multiple students from holding a pending claim on the same item at once.
CREATE UNIQUE INDEX IF NOT EXISTS claims_one_pending_per_item_idx
ON public.claims (found_item_id)
WHERE status = 'PENDING'::claim_status;

DROP FUNCTION IF EXISTS public.student_claim_item(uuid);

CREATE OR REPLACE FUNCTION public.student_claim_item(
  p_item_id uuid,
  p_lost_report_id uuid DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item_status public.item_status;
  v_pending_claim public.claims%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_lost_report_id IS NOT NULL THEN
    PERFORM 1
    FROM public.lost_reports
    WHERE id = p_lost_report_id
      AND student_id = auth.uid();

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Lost report not found for current user';
    END IF;

    PERFORM 1
    FROM public.matches
    WHERE found_item_id = p_item_id
      AND lost_report_id = p_lost_report_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'This lost report is not matched to the selected item';
    END IF;
  END IF;

  SELECT status
  INTO v_item_status
  FROM public.found_items
  WHERE id = p_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item not found';
  END IF;

  IF v_item_status NOT IN ('STORED'::public.item_status, 'MATCHED'::public.item_status) THEN
    RAISE EXCEPTION 'Item is not available for claiming';
  END IF;

  SELECT *
  INTO v_pending_claim
  FROM public.claims
  WHERE found_item_id = p_item_id
    AND status = 'PENDING'::public.claim_status
  LIMIT 1;

  IF FOUND THEN
    IF v_pending_claim.student_id = auth.uid()
       AND v_pending_claim.lost_report_id IS NOT DISTINCT FROM p_lost_report_id THEN
      RAISE EXCEPTION 'You already have a pending claim for this item';
    END IF;

    RAISE EXCEPTION 'This item already has a pending claim';
  END IF;

  UPDATE public.found_items
  SET status = 'CLAIM_REQUESTED'::public.item_status
  WHERE id = p_item_id;

  INSERT INTO public.claims (found_item_id, lost_report_id, student_id, status)
  VALUES (p_item_id, p_lost_report_id, auth.uid(), 'PENDING'::public.claim_status);
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'This item already has a pending claim';
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_item_claim(p_claim_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_claim public.claims%ROWTYPE;
  v_next_status public.item_status;
BEGIN
  IF auth.uid() IS NULL
     OR NOT (
       public.has_role(auth.uid(), 'staff'::public.app_role)
       OR public.has_role(auth.uid(), 'admin'::public.app_role)
     ) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  SELECT *
  INTO v_claim
  FROM public.claims
  WHERE id = p_claim_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Claim not found';
  END IF;

  IF v_claim.status <> 'PENDING'::public.claim_status THEN
    RAISE EXCEPTION 'Only pending claims can be rejected';
  END IF;

  UPDATE public.claims
  SET status = 'REJECTED'::public.claim_status
  WHERE id = p_claim_id;

  SELECT CASE
    WHEN EXISTS (
      SELECT 1
      FROM public.matches
      WHERE found_item_id = v_claim.found_item_id
    ) THEN 'MATCHED'::public.item_status
    ELSE 'STORED'::public.item_status
  END
  INTO v_next_status;

  UPDATE public.found_items
  SET status = v_next_status
  WHERE id = v_claim.found_item_id;

  INSERT INTO public.notifications (user_id, title, message, link)
  VALUES (
    v_claim.student_id,
    'Claim Rejected',
    'Your claim request was rejected by staff. Please contact the lost and found desk if you need more details.',
    '/my-claims'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.finalise_item_return(
  p_claim_id uuid,
  p_student_name text,
  p_student_email text,
  p_student_id_card_number text,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_claim public.claims%ROWTYPE;
  v_staff_id uuid;
BEGIN
  IF auth.uid() IS NULL
     OR NOT (
       public.has_role(auth.uid(), 'staff'::public.app_role)
       OR public.has_role(auth.uid(), 'admin'::public.app_role)
     ) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  IF NULLIF(trim(p_student_name), '') IS NULL THEN
    RAISE EXCEPTION 'Student name is required';
  END IF;

  IF NULLIF(trim(p_student_email), '') IS NULL THEN
    RAISE EXCEPTION 'Student email is required';
  END IF;

  IF NULLIF(trim(p_student_id_card_number), '') IS NULL THEN
    RAISE EXCEPTION 'Student ID card number is required';
  END IF;

  v_staff_id := auth.uid();

  SELECT *
  INTO v_claim
  FROM public.claims
  WHERE id = p_claim_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Claim not found';
  END IF;

  IF v_claim.status <> 'PENDING'::public.claim_status THEN
    RAISE EXCEPTION 'Only pending claims can be finalized';
  END IF;

  UPDATE public.claims
  SET status = 'APPROVED'::public.claim_status
  WHERE id = p_claim_id;

  UPDATE public.found_items
  SET status = 'RETURNED'::public.item_status
  WHERE id = v_claim.found_item_id;

  INSERT INTO public.return_records (
    found_item_id,
    student_id,
    student_name,
    student_email,
    student_id_card_number,
    staff_verifier,
    notes
  )
  VALUES (
    v_claim.found_item_id,
    v_claim.student_id,
    trim(p_student_name),
    trim(p_student_email),
    trim(p_student_id_card_number),
    v_staff_id,
    NULLIF(trim(COALESCE(p_notes, '')), '')
  );

  INSERT INTO public.notifications (user_id, title, message, link)
  VALUES (
    v_claim.student_id,
    'Item Returned',
    'Your claim has been verified and the item was marked as returned.',
    '/my-claims'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.student_claim_item(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reject_item_claim(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.finalise_item_return(uuid, text, text, text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.student_claim_item(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_item_claim(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.finalise_item_return(uuid, text, text, text, text) TO authenticated;
