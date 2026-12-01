const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DATASET_ID = "d_bda4baa634dd1cc7a6c7cad5f19e2d68";
const API_BASE = "https://api-open.data.gov.sg/v1/public/api/datasets";

interface ClosureRow {
  serial_no: string;
  name: string;
  start_date: string;
  end_date: string;
  remarks: string;
}

function parseDate(v: unknown): string | null {
  if (typeof v !== "string" || !v.trim()) return null;
  const t = v.trim();
  if (t.toUpperCase() === "TBC" || t.toUpperCase() === "NA") return null;
  // Dataset dates are DD/MM/YYYY.
  const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const [, d, mo, y] = m;
    return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  const d = new Date(t);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** Constant-time-ish comparison so the check does not leak the key byte by byte. */
function secretsMatch(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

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

  // This endpoint rewrites the whole closure table with the service role, so only
  // a caller holding the service-role key (scheduled job / operator) may run it.
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const presented = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!serviceKey || !presented || !secretsMatch(presented, serviceKey)) {
    return new Response(JSON.stringify({ error: "Not authorized." }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { createClient } = await import("npm:@supabase/supabase-js@2.57.4");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      serviceKey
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

    // Minimal CSV parsing with quoted-field support.
    function parseCsv(text: string): string[][] {
      const rows: string[][] = [];
      let row: string[] = [];
      let field = "";
      let inQuotes = false;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inQuotes) {
          if (ch === '"') {
            if (text[i + 1] === '"') { field += '"'; i++; } else { inQuotes = false; }
          } else field += ch;
        } else if (ch === '"') inQuotes = true;
        else if (ch === ",") { row.push(field); field = ""; }
        else if (ch === "\n" || ch === "\r") {
          if (ch === "\r" && text[i + 1] === "\n") i++;
          row.push(field); field = "";
          if (row.length > 1 || row[0] !== "") rows.push(row);
          row = [];
        } else field += ch;
      }
      row.push(field);
      if (row.length > 1 || row[0] !== "") rows.push(row);
      return rows;
    }

    const rows = parseCsv(csvText);
    if (rows.length < 2) throw new Error("dataset empty");
    const header = rows[0].map((h) => h.trim());
    const col = (n: string) => header.indexOf(n);
    const c = {
      serial: col("serial_no"),
      name: col("name"),
      q: [1, 2, 3, 4].map((q) => ({
        start: col(`q${q}_cleaningstartdate`),
        end: col(`q${q}_cleaningenddate`),
        remarks: col(`remarks_q${q}`),
      })),
      otherStart: col("other_works_startdate"),
      otherEnd: col("other_works_enddate"),
      otherRemarks: col("remarks_other_works"),
    };
    if (c.serial < 0 || c.name < 0) {
      throw new Error(`unexpected dataset columns: ${header.join(", ")}`);
    }

    const closures: ClosureRow[] = [];
    for (const r of rows.slice(1)) {
      const serial = (r[c.serial] ?? "").trim();
      const name = (r[c.name] ?? "").trim();
      if (!serial || !name) continue;
      const windows = [
        ...c.q.map((q) => ({
          start: parseDate(r[q.start]),
          end: parseDate(r[q.end]),
          remarks: (r[q.remarks] ?? "").trim(),
        })),
        {
          start: parseDate(r[c.otherStart]),
          end: parseDate(r[c.otherEnd]),
          remarks: (r[c.otherRemarks] ?? "").trim(),
        },
      ];
      for (const w of windows) {
        if (w.start && w.end && w.start <= w.end) {
          closures.push({ serial_no: serial, name, start_date: w.start, end_date: w.end, remarks: w.remarks });
        }
      }
    }

    const { error: upsertErr } = await supabase
      .from("nea_closures")
      .upsert(
        closures.map((c) => ({ ...c, synced_at: new Date().toISOString() })),
        { onConflict: "serial_no,start_date" }
      );
    if (upsertErr) throw upsertErr;

    // Drop rows no longer present in the published file.
    const keep = new Set(closures.map((c) => `${c.serial_no}|${c.start_date}`));
    const { data: existing, error: readErr } = await supabase
      .from("nea_closures")
      .select("id, serial_no, start_date");
    if (readErr) throw readErr;
    const stale = (existing ?? [])
      .filter((e: { id: string; serial_no: string; start_date: string }) => !keep.has(`${e.serial_no}|${e.start_date}`))
      .map((e: { id: string }) => e.id);
    if (stale.length) {
      const { error: delErr } = await supabase.from("nea_closures").delete().in("id", stale);
      if (delErr) throw delErr;
    }

    return new Response(
      JSON.stringify({ ok: true, closures: closures.length, synced_at: new Date().toISOString() }),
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
