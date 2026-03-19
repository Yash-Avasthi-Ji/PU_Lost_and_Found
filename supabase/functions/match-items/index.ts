import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function normalize(s: string | null | undefined): string {
  return (s || "").toLowerCase().trim();
}

function wordOverlap(a: string, b: string): number {
  const wordsA = new Set(normalize(a).split(/\s+/).filter(Boolean));
  const wordsB = new Set(normalize(b).split(/\s+/).filter(Boolean));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let overlap = 0;
  for (const w of wordsA) if (wordsB.has(w)) overlap++;
  return overlap / Math.max(wordsA.size, wordsB.size);
}

function dateDiffDays(a: string, b: string): number {
  const da = new Date(a).getTime();
  const db = new Date(b).getTime();
  return Math.abs(da - db) / (1000 * 60 * 60 * 24);
}

function computeConfidence(
  lost: Record<string, any>,
  found: Record<string, any>
): number {
  let score = 0;
  if (normalize(lost.category) === normalize(found.category)) score += 25;
  const lostLoc = lost.last_seen_location;
  const foundLoc = found.location_found;
  if (normalize(lostLoc) === normalize(foundLoc)) score += 20;
  if (lost.color && found.color && normalize(lost.color) === normalize(found.color)) score += 15;
  score += wordOverlap(lost.title, found.title) * 20;
  score += wordOverlap(lost.description, found.description) * 10;
  const daysDiff = dateDiffDays(lost.date_lost, found.date_found);
  if (daysDiff <= 1) score += 10;
  else if (daysDiff <= 3) score += 7;
  else if (daysDiff <= 7) score += 4;
  else if (daysDiff <= 14) score += 2;
  return Math.min(Math.round(score), 100);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Authenticate the caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await anonClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify caller has staff or admin role
    const userId = userData.user.id;
    
    // Use service role client for data operations
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle();

    if (!roleData || !['staff', 'admin'].includes(roleData.role)) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let lostReportId: string | null = null;
    try {
      const body = await req.json();
      lostReportId = body.lost_report_id || null;
    } catch { /* no body */ }

    let lostQuery = supabase.from("lost_reports").select("*");
    if (lostReportId) lostQuery = lostQuery.eq("id", lostReportId);
    const { data: lostReports, error: lostErr } = await lostQuery;
    if (lostErr) throw lostErr;

    const { data: foundItems, error: foundErr } = await supabase
      .from("found_items")
      .select("*")
      .in("status", ["STORED", "MATCHED"]);
    if (foundErr) throw foundErr;

    const { data: existingMatches } = await supabase
      .from("matches")
      .select("lost_report_id, found_item_id");
    const existingSet = new Set(
      (existingMatches || []).map(
        (m: any) => `${m.lost_report_id}:${m.found_item_id}`
      )
    );

    const newMatches: any[] = [];
    const THRESHOLD = 25;

    for (const lost of lostReports || []) {
      for (const found of foundItems || []) {
        const key = `${lost.id}:${found.id}`;
        if (existingSet.has(key)) continue;
        const confidence = computeConfidence(lost, found);
        if (confidence >= THRESHOLD) {
          newMatches.push({
            lost_report_id: lost.id,
            found_item_id: found.id,
            confidence,
          });
        }
      }
    }

    if (newMatches.length > 0) {
      const { error: insertErr } = await supabase
        .from("matches")
        .insert(newMatches);
      if (insertErr) throw insertErr;

      const notifData = [];
      for (const m of newMatches) {
        const lost = (lostReports || []).find((r: any) => r.id === m.lost_report_id);
        if (lost) {
          notifData.push({
            user_id: lost.student_id,
            title: "New Match Found!",
            message: `We found a potential match for "${lost.title}" with ${m.confidence}% confidence.`,
            link: "/my-matches",
          });
        }
      }
      if (notifData.length > 0) {
        await supabase.from("notifications").insert(notifData);
      }

      const matchedFoundIds = [...new Set(newMatches.map((m: any) => m.found_item_id))];
      await supabase
        .from("found_items")
        .update({ status: "MATCHED" })
        .in("id", matchedFoundIds)
        .eq("status", "STORED");
    }

    return new Response(
      JSON.stringify({ matched: newMatches.length, matches: newMatches }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
