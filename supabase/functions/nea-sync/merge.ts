export interface ClosureRow {
  serial_no: string;
  name: string;
  start_date: string;
  end_date: string;
  remarks: string;
}

/**
 * The table is unique on (serial_no, start_date). If a centre's quarterly cleaning and
 * its "other works" closure start on the same day, one upsert would hit the same row
 * twice and Postgres would reject the whole batch. Merge such pairs into one row that
 * covers the longer window and keeps both remarks.
 */
export function mergeSameStart(rows: ClosureRow[]): ClosureRow[] {
  const byKey = new Map<string, ClosureRow>();
  for (const r of rows) {
    const key = `${r.serial_no}|${r.start_date}`;
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, { ...r });
      continue;
    }
    if (r.end_date > prev.end_date) prev.end_date = r.end_date;
    const remarks = [prev.remarks, r.remarks].filter((x) => x && x.toLowerCase() !== "nil");
    prev.remarks = [...new Set(remarks)].join("; ");
  }
  return [...byKey.values()];
}
