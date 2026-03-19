-- Enable pg_trgm for text similarity
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Add UNIQUE constraint to matches if it doesn't exist
ALTER TABLE public.matches ADD CONSTRAINT unique_lost_found_match UNIQUE (lost_report_id, found_item_id);

-- Confidence Scoring Function (0-100)
CREATE OR REPLACE FUNCTION public.calculate_match_confidence(p_lost_id uuid, p_found_id uuid)
RETURNS numeric AS $$
DECLARE
    v_lost record;
    v_found record;
    v_score numeric := 0;
    v_days_diff integer;
    v_text_sim numeric;
BEGIN
    SELECT * INTO v_lost FROM public.lost_reports WHERE id = p_lost_id;
    SELECT * INTO v_found FROM public.found_items WHERE id = p_found_id;

    IF v_lost IS NULL OR v_found IS NULL THEN RETURN 0; END IF;

    -- 1. Category Match (25 pts)
    IF lower(trim(v_lost.category)) = lower(trim(v_found.category)) THEN
        v_score := v_score + 25;
    END IF;

    -- 2. Location Match (20 pts)
    IF lower(trim(v_lost.last_seen_location)) = lower(trim(v_found.location_found)) THEN
        v_score := v_score + 20;
    END IF;

    -- 3. Color Match (15 pts)
    IF v_lost.color IS NOT NULL AND v_found.color IS NOT NULL AND 
       lower(trim(v_lost.color)) = lower(trim(v_found.color)) THEN
        v_score := v_score + 15;
    END IF;

    -- 4. Brand Match (15 pts)
    IF v_lost.brand IS NOT NULL AND v_found.brand IS NOT NULL AND 
       lower(trim(v_lost.brand)) = lower(trim(v_found.brand)) THEN
        v_score := v_score + 15;
    END IF;

    -- 5. Text Similarity (Title & Description) (max 15 + 10 = 25 pts)
    -- Using pg_trgm similarity (0-1)
    v_text_sim := similarity(v_lost.title, v_found.title);
    v_score := v_score + (v_text_sim * 15);
    
    v_text_sim := similarity(v_lost.description, v_found.description);
    v_score := v_score + (v_text_sim * 10);

    -- 6. Date Proximity (max 10 pts)
    v_days_diff := abs(extract(day from (v_lost.date_lost::timestamp - v_found.date_found::timestamp)));
    IF v_days_diff <= 1 THEN v_score := v_score + 10;
    ELSIF v_days_diff <= 3 THEN v_score := v_score + 7;
    ELSIF v_days_diff <= 7 THEN v_score := v_score + 4;
    ELSIF v_days_diff <= 14 THEN v_score := v_score + 2;
    END IF;

    RETURN LEAST(round(v_score), 100);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Matching Engine Logic
CREATE OR REPLACE FUNCTION public.process_matching_triggers()
RETURNS TRIGGER AS $$
DECLARE
    r record;
    v_confidence numeric;
    v_lost_id uuid;
    v_found_id uuid;
    v_student_id uuid;
    v_item_title text;
BEGIN
    -- Determine which table triggered the action
    IF TG_TABLE_NAME = 'lost_reports' THEN
        v_lost_id := NEW.id;
        v_student_id := NEW.student_id;
        
        -- Find all active found items
        FOR r IN SELECT id, title FROM found_items WHERE status IN ('STORED', 'MATCHED') LOOP
            v_found_id := r.id;
            v_confidence := calculate_match_confidence(v_lost_id, v_found_id);
            
            IF v_confidence >= 25 THEN
                -- Insert into matches (UPSERT logic handled by UNIQUE constraint if needed, but here simple insert)
                INSERT INTO matches (lost_report_id, found_item_id, confidence)
                VALUES (v_lost_id, v_found_id, v_confidence)
                ON CONFLICT (lost_report_id, found_item_id) DO UPDATE SET confidence = EXCLUDED.confidence;
                
                -- Mark item as matched
                UPDATE found_items SET status = 'MATCHED' WHERE id = v_found_id AND status = 'STORED';
                
                -- Notify student
                INSERT INTO notifications (user_id, title, message, link)
                VALUES (
                    v_student_id,
                    'Potential Match Found!',
                    'We found a potential match for your "' || NEW.title || '" (Confidence: ' || v_confidence || '%)',
                    '/my-matches'
                );
            END IF;
        END LOOP;
        
    ELSIF TG_TABLE_NAME = 'found_items' THEN
        -- Only process if it is STORED
        IF NEW.status != 'STORED' THEN RETURN NEW; END IF;
        
        v_found_id := NEW.id;
        
        -- Find all lost reports
        FOR r IN SELECT id, title, student_id FROM lost_reports LOOP
            v_lost_id := r.id;
            v_confidence := calculate_match_confidence(v_lost_id, v_found_id);
            
            IF v_confidence >= 25 THEN
                INSERT INTO matches (lost_report_id, found_item_id, confidence)
                VALUES (v_lost_id, v_found_id, v_confidence)
                ON CONFLICT (lost_report_id, found_item_id) DO UPDATE SET confidence = EXCLUDED.confidence;
                
                -- Mark self as matched
                NEW.status := 'MATCHED';
                
                -- Notify student
                INSERT INTO notifications (user_id, title, message, link)
                VALUES (
                    r.student_id,
                    'Potential Match Found!',
                    'A new item "' || NEW.title || '" matches your report for "' || r.title || '" (Confidence: ' || v_confidence || '%)',
                    '/my-matches'
                );
            END IF;
        END LOOP;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Drop triggers if they exist
DROP TRIGGER IF EXISTS trigger_match_on_lost_report ON public.lost_reports;
DROP TRIGGER IF EXISTS trigger_match_on_found_item ON public.found_items;

-- Re-run existing entries for matches
-- DO $$
-- BEGIN
--    -- This could be added if you want to backfill matches
-- END;
-- $$;

-- Add triggers
CREATE TRIGGER trigger_match_on_lost_report
AFTER INSERT OR UPDATE ON public.lost_reports
FOR EACH ROW EXECUTE FUNCTION public.process_matching_triggers();

CREATE TRIGGER trigger_match_on_found_item
BEFORE INSERT OR UPDATE OF status ON public.found_items
FOR EACH ROW
WHEN (NEW.status = 'STORED')
EXECUTE FUNCTION public.process_matching_triggers();
