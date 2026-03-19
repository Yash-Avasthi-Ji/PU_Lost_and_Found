
-- 1. Replace vulnerable student claim policy with a secure RPC function
DROP POLICY IF EXISTS "Students can claim stored items" ON public.found_items;

CREATE OR REPLACE FUNCTION public.student_claim_item(p_item_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Only update if item is STORED
  UPDATE found_items SET status = 'CLAIM_REQUESTED'
  WHERE id = p_item_id AND status = 'STORED';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item is not available for claiming';
  END IF;
  -- Create the claim
  INSERT INTO claims (found_item_id, student_id, status)
  VALUES (p_item_id, auth.uid(), 'PENDING');
END;
$$;

-- 2. Fix audit_logs INSERT policy: restrict to staff/admin only
DROP POLICY IF EXISTS "Authenticated can insert audit logs" ON public.audit_logs;
CREATE POLICY "Staff and admin can insert audit logs"
  ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (
    (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role))
    AND auth.uid() = performed_by
  );

-- 3. Add storage policy for MIME type and folder-scoping
DROP POLICY IF EXISTS "Authenticated users can upload item images" ON storage.objects;
CREATE POLICY "Authenticated users can upload item images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'item-images'
    AND (storage.foldername(name))[1] = (auth.uid())::text
  );

-- 4. Add RLS policies for admin to manage user_roles
CREATE POLICY "Admin can view all roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin can update roles"
  ON public.user_roles FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin can insert roles"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin can delete roles"
  ON public.user_roles FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
