import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type MatchRunRow = {
  lost_report_id: string;
  found_item_id: string;
  confidence: number;
  match_tier: string;
  match_summary: string | null;
  should_match: boolean;
};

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

    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!roleData || !["staff", "admin"].includes(roleData.role)) {
      return jsonResponse({ error: "Forbidden" }, 403);
    }

    let lostReportId: string | null = null;
    let foundItemId: string | null = null;
    let notify = true;

    try {
      const body = await req.json();
      if (body?.lost_report_id !== undefined && typeof body.lost_report_id !== "string") {
        return jsonResponse({ error: "lost_report_id must be a string" }, 400);
      }
      if (body?.found_item_id !== undefined && typeof body.found_item_id !== "string") {
        return jsonResponse({ error: "found_item_id must be a string" }, 400);
      }
      if (body?.notify !== undefined && typeof body.notify !== "boolean") {
        return jsonResponse({ error: "notify must be a boolean" }, 400);
      }

      lostReportId = body?.lost_report_id || null;
      foundItemId = body?.found_item_id || null;
      notify = body?.notify ?? true;
    } catch {
      // Empty body means full backfill.
    }

    const { data, error } = await supabase.rpc("run_advanced_matching", {
      p_lost_report_id: lostReportId,
      p_found_item_id: foundItemId,
      p_notify: notify,
    });

    if (error) {
      throw error;
    }

    const rows = (data ?? []) as MatchRunRow[];
    const matchedRows = rows.filter((row) => row.should_match);

    return jsonResponse({
      processed: rows.length,
      matched: matchedRows.length,
      matches: matchedRows,
      results: rows,
    });
  } catch (err) {
    console.error("match-items failed", err);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});
