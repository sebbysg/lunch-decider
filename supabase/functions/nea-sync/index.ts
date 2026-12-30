import { adminKey, isAuthorised, readServerKeys } from "./keys.ts";
import { readSchedule, refuseIfShrunk } from "./schedule.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DATASET_ID = "d_bda4baa634dd1cc7a6c7cad5f19e2d68";
const API_BASE = "https://api-open.data.gov.sg/v1/public/api/datasets";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed." }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // This endpoint rewrites the whole closure table with full database access, so only
  // a caller holding a server key (scheduled job / operator) may run it.
  const keys = readServerKeys((name) => Deno.env.get(name));
  if (!isAuthorised(req.headers, keys)) {
    return new Response(JSON.stringify({ error: "Not authorized." }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { createClient } = await import("npm:@supabase/supabase-js@2.57.4");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      adminKey(keys)
    );

    // data.gov.sg poll-download: first call returns a temp URL, then we fetch it.
    const pollRes = await fetch(`${API_BASE}/${DATASET_ID}/poll-download`);
    if (!pollRes.ok) throw new Error(`poll-download failed (${pollRes.status})`);
    const pollJson = await pollRes.json();
    if (pollJson.code !== 0 || !pollJson?.data?.url) {
      throw new Error(pollJson.errMsg ?? "no download url returned");
    }
    const fileRes = await fetch(pollJson.data.url);
    if (!fileRes.ok) throw new Error(`dataset download failed (${fileRes.status})`);
    const csvText = await fileRes.text();

    // Stops here, before anything is written, if the file doesn't look like a real schedule.
    const { closures, centres } = readSchedule(csvText);
    const syncedAt = new Date().toISOString();

    const { data: existing, error: readErr } = await supabase
      .from("nea_closures")
      .select("id, serial_no, start_date");
    if (readErr) throw readErr;
    refuseIfShrunk(centres, new Set((existing ?? []).map((e: { serial_no: string }) => e.serial_no)).size);

    const { error: upsertErr } = await supabase
      .from("nea_closures")
      .upsert(
        closures.map((c) => ({ ...c, synced_at: syncedAt })),
        { onConflict: "serial_no,start_date" }
      );
    if (upsertErr) throw upsertErr;

    // Drop rows no longer present in the published file.
    const keep = new Set(closures.map((c) => `${c.serial_no}|${c.start_date}`));
    const stale = (existing ?? [])
      .filter((e: { id: string; serial_no: string; start_date: string }) => !keep.has(`${e.serial_no}|${e.start_date}`))
      .map((e: { id: string }) => e.id);
    if (stale.length) {
      const { error: delErr } = await supabase.from("nea_closures").delete().in("id", stale);
      if (delErr) throw delErr;
    }

    return new Response(
      JSON.stringify({ ok: true, closures: closures.length, synced_at: syncedAt }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("nea-sync failed", err);
    return new Response(
      JSON.stringify({ error: "Could not refresh the cleaning schedule." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
