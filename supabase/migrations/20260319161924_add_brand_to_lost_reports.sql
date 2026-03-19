-- Migration to add brand to lost_reports
ALTER TABLE public.lost_reports ADD COLUMN IF NOT EXISTS brand TEXT;
