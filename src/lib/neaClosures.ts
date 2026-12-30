import { useEffect, useState } from 'react';
import type { SeedPlace } from '@/lib/seedPlaces';
import { supabaseHeaders } from '@/lib/supabaseHeaders';

export interface NeaClosure {
  serial_no: string;
  name: string;
  start_date: string;
  end_date: string;
  remarks: string;
  synced_at: string;
}

/** A sync older than this means the schedule may be out of date. */
export const STALE_AFTER_DAYS = 14;

/** Today's date in Singapore as YYYY-MM-DD, comparable with the closure dates. */
export function sgToday(now: Date = new Date()): string {
  return now.toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-08" -> "8 Dec 2026". Parsed by hand so the date can't shift with the phone's time zone. */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

/** "8 Dec 2026", or "8 to 9 Dec 2026" / "30 Dec 2026 to 2 Jan 2027" for a range. */
export function formatDateRange(start: string, end: string): string {
  if (start === end) return formatDate(start);
  const [sd, sm, sy] = formatDate(start).split(' ');
  const [, em, ey] = formatDate(end).split(' ');
  if (sy === ey && sm === em) return `${sd} to ${formatDate(end)}`;
  if (sy === ey) return `${sd} ${sm} to ${formatDate(end)}`;
  return `${formatDate(start)} to ${formatDate(end)}`;
}

export interface NeaClosuresState {
  closures: NeaClosure[];
  loading: boolean;
  failed: boolean;
  /** When the schedule was last refreshed from data.gov.sg, or null if there are no rows. */
  lastSynced: string | null;
}

export function useNeaClosures(): NeaClosuresState {
  const [state, setState] = useState<NeaClosuresState>({ closures: [], loading: true, failed: false, lastSynced: null });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/nea_closures?select=serial_no,name,start_date,end_date,remarks,synced_at&end_date=gte.${sgToday()}`;
        // The new publishable key if there is one, otherwise the old anon key.
        const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '';
        const res = await fetch(url, { headers: supabaseHeaders(key) });
        if (!res.ok) throw new Error(`closure fetch failed (${res.status})`);
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error('unexpected closure response');
        const closures = data as NeaClosure[];
        const lastSynced = closures.reduce<string | null>((max, c) => (!max || c.synced_at > max ? c.synced_at : max), null);
        if (!cancelled) setState({ closures, loading: false, failed: false, lastSynced });
      } catch (err) {
        console.error('nea closures load failed', err);
        if (!cancelled) setState({ closures: [], loading: false, failed: true, lastSynced: null });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

/** True when the schedule loaded but looks out of date (no future rows, or not synced recently). */
export function isScheduleStale(state: NeaClosuresState, now: Date = new Date()): boolean {
  if (state.loading || state.failed) return false;
  if (!state.lastSynced) return true;
  const ageMs = now.getTime() - new Date(state.lastSynced).getTime();
  return ageMs > STALE_AFTER_DAYS * 24 * 60 * 60 * 1000;
}

/** Closures for a hawker centre, matched on NEA's serial number (never on name). */
function closuresFor(place: SeedPlace, closures: NeaClosure[]): NeaClosure[] {
  if (place.kind !== 'hawker_centre' || !place.neaSerialNo) return [];
  return closures.filter((c) => c.serial_no === place.neaSerialNo);
}

/** The closure in effect on `today`, if any. */
export function closureForPlace(place: SeedPlace, closures: NeaClosure[], today: string): NeaClosure | null {
  return closuresFor(place, closures).find((c) => c.start_date <= today && today <= c.end_date) ?? null;
}

/** The current or next upcoming closure, if any. */
export function nextCleaning(place: SeedPlace, closures: NeaClosure[], today: string): NeaClosure | null {
  return (
    closuresFor(place, closures)
      .filter((c) => c.end_date >= today)
      .sort((a, b) => a.start_date.localeCompare(b.start_date))[0] ?? null
  );
}
