
-- Tighten found_items update policy: staff/admin can update anything, students can only set CLAIM_REQUESTED
DROP POLICY IF EXISTS "Authenticated can update found item status" ON public.found_items;

CREATE POLICY "Staff and admin can update found items"
ON public.found_items FOR UPDATE TO authenticated
USING (has_role(auth.uid(), 'staff'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Students can claim stored items"
ON public.found_items FOR UPDATE TO authenticated
USING (status = 'STORED'::item_status)
WITH CHECK (status = 'CLAIM_REQUESTED'::item_status);
