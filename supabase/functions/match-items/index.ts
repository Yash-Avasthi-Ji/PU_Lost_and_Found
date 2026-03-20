import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type LostReport = {
  id: string;
  student_id: string;
  title: string;
  description: string | null;
  category: string | null;
  color: string | null;
  brand: string | null;
  last_seen_location: string | null;
  date_lost: string;
};

type FoundItem = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  color: string | null;
  brand: string | null;
  location_found: string | null;
  date_found: string;
};

type MatchInsert = {
  lost_report_id: string;
  found_item_id: string;
  confidence: number;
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
  if (Number.isNaN(da) || Number.isNaN(db)) return Number.POSITIVE_INFINITY;
  return Math.abs(da - db) / (1000 * 60 * 60 * 24);
}

function computeConfidence(lost: LostReport, found: FoundItem): number {
  let score = 0;
  if (normalize(lost.category) === normalize(found.category)) score += 25;
  if (normalize(lost.last_seen_location) === normalize(found.location_found)) score += 20;
  if (lost.color && found.color && normalize(lost.color) === normalize(found.color)) score += 15;
  if (lost.brand && found.brand && normalize(lost.brand) === normalize(found.brand)) score += 15;
  score += wordOverlap(lost.title, found.title) * 15;
  score += wordOverlap(lost.description, found.description) * 10;
  const daysDiff = dateDiffDays(lost.date_lost, found.date_found);
  if (daysDiff <= 1) score += 10;
  else if (daysDiff <= 3) score += 7;
  else if (daysDiff <= 7) score += 4;
  else if (daysDiff <= 14) score += 2;
  return Math.min(Math.round(score), 100);
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error("Missing Supabase environment configuration");
    }

    // Authenticate the caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    // Verify caller has staff or admin role
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!roleData || !["staff", "admin"].includes(roleData.role)) {
      return jsonResponse({ error: "Forbidden" }, 403);
    }

    let lostReportId: string | null = null;
    try {
      const body = await req.json();
      if (body?.lost_report_id !== undefined && typeof body.lost_report_id !== "string") {
        return jsonResponse({ error: "lost_report_id must be a string" }, 400);
      }
      lostReportId = body?.lost_report_id || null;
    } catch {
      // Requests without a JSON body are treated as a full backfill run.
    }

    let lostQuery = supabase.from("lost_reports").select("*");
    if (lostReportId) lostQuery = lostQuery.eq("id", lostReportId);
    const { data: lostReports, error: lostErr } = await lostQuery.returns<LostReport[]>();
    if (lostErr) throw lostErr;

    const { data: foundItems, error: foundErr } = await supabase
      .from("found_items")
      .select("*")
      .in("status", ["STORED", "MATCHED"])
      .returns<FoundItem[]>();
    if (foundErr) throw foundErr;

    if (!lostReports?.length || !foundItems?.length) {
      return jsonResponse({ matched: 0, matches: [] });
    }

    const { data: existingMatches } = await supabase
      .from("matches")
      .select("lost_report_id, found_item_id")
      .returns<Array<{ lost_report_id: string; found_item_id: string }>>();

    const existingSet = new Set(
      (existingMatches || []).map(
        (match) => `${match.lost_report_id}:${match.found_item_id}`
      )
    );

    const newMatches: MatchInsert[] = [];
    const THRESHOLD = 25;

    for (const lost of lostReports) {
      for (const found of foundItems) {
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
        .upsert(newMatches, {
          onConflict: "lost_report_id,found_item_id",
          ignoreDuplicates: true,
        });
      if (insertErr) throw insertErr;

      const notifData = [];
      for (const m of newMatches) {
        const lost = lostReports.find((report) => report.id === m.lost_report_id);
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
        const { error: notificationErr } = await supabase
          .from("notifications")
          .insert(notifData);
        if (notificationErr) {
          console.error("match-items notification insert failed", notificationErr);
        }
      }

      const matchedFoundIds = [...new Set(newMatches.map((match) => match.found_item_id))];
      const { error: statusErr } = await supabase
        .from("found_items")
        .update({ status: "MATCHED" })
        .in("id", matchedFoundIds)
        .eq("status", "STORED");
      if (statusErr) {
        console.error("match-items found_items status update failed", statusErr);
      }
    }

    return jsonResponse({ matched: newMatches.length, matches: newMatches });
  } catch (err) {
    console.error("match-items failed", err);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});
