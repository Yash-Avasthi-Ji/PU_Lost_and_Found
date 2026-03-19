
-- Allow the matching engine (service role) to insert matches and notifications
-- Also allow students to insert notifications for themselves (via edge function with service role)
-- Add policy for notifications insert by service role (already handled by service role bypassing RLS)

-- Allow students to also claim items directly from found items page
-- Update found_items status update policy to include students updating CLAIM_REQUESTED
DROP POLICY IF EXISTS "Staff can update found items" ON public.found_items;
CREATE POLICY "Authenticated can update found item status"
ON public.found_items FOR UPDATE TO authenticated
USING (true)
WITH CHECK (true);
