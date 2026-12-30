import { mergeSameStart, type ClosureRow } from "./merge.ts";

/**
 * "4/1/2027" (NEA's DD/MM/YYYY) or "2027-01-04" to "2027-01-04". Null for TBC, NA, dates that don't
 * exist and anything else: `new Date(text)` would turn even "week 1" into a date.
 */
export function parseDate(text: string): string | null {
  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const iso = dmy ? `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}` : text;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
}

/** Minimal CSV parsing with quoted-field support. */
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

const QUARTERS = [1, 2, 3, 4].map((q) => ({
  start: `q${q}_cleaningstartdate`,
  end: `q${q}_cleaningenddate`,
  remarks: `remarks_q${q}`,
}));
const OTHER_WORKS = { start: "other_works_startdate", end: "other_works_enddate", remarks: "remarks_other_works" };

export interface Schedule {
  closures: ClosureRow[];
  /** How many centres the file lists, with or without dates. */
  centres: number;
}

/**
 * Turns NEA's file into closure rows. Throws instead of returning a partial schedule when a column
 * the sync needs is missing, or when most centres have no readable dates (NEA lists dates for
 * nearly all of them, so that means the date format changed).
 */
export function readSchedule(csvText: string): Schedule {
  const rows = parseCsv(csvText.replace(/^\uFEFF/, ""));
  if (rows.length < 2) throw new Error("dataset empty");
  const header = rows[0].map((h) => h.trim());
  const needed = ["serial_no", "name", ...[...QUARTERS, OTHER_WORKS].flatMap((w) => [w.start, w.end])];
  const missing = needed.filter((n) => !header.includes(n));
  if (missing.length) throw new Error(`dataset is missing columns: ${missing.join(", ")}`);

  const windows: ClosureRow[] = [];
  let centres = 0;
  let dated = 0;
  for (const r of rows.slice(1)) {
    const field = (name: string) => (r[header.indexOf(name)] ?? "").trim();
    const serial_no = field("serial_no");
    const name = field("name");
    if (!serial_no || !name) continue;
    centres++;
    const before = windows.length;
    for (const w of [...QUARTERS, OTHER_WORKS]) {
      const start_date = parseDate(field(w.start));
      const end_date = parseDate(field(w.end));
      if (start_date && end_date && start_date <= end_date) {
        windows.push({ serial_no, name, start_date, end_date, remarks: field(w.remarks) });
      }
    }
    if (windows.length > before) dated++;
  }
  if (dated === 0 || dated < centres / 2) {
    throw new Error(`only ${dated} of ${centres} centres have readable dates`);
  }
  return { closures: mergeSameStart(windows), centres };
}

/** Throws when the file lists fewer than half the centres already stored, as a cut-off download would. */
export function refuseIfShrunk(centres: number, storedCentres: number): void {
  if (centres < storedCentres / 2) {
    throw new Error(`dataset lists ${centres} centres but ${storedCentres} are stored`);
  }
}
