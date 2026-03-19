
DROP POLICY IF EXISTS "Users can view relevant matches" ON public.matches;

CREATE POLICY "Users can view relevant matches"
  ON public.matches FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.lost_reports
      WHERE id = matches.lost_report_id
        AND student_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'staff'::app_role)
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );
