import { useEffect, useState } from 'react';
import { SEED_PLACES, type SeedPlace } from './seedPlaces';

export interface NeaClosure {
  name: string;
  start_date: string;
  end_date: string;
  remarks: string;
}

/** NEA names differ from our list ("Ghim Moh Road Blk 20" vs "Ghim Moh Market & Food Centre"), so compare on significant words only. */
export function namesMatch(a: string, b: string): boolean {
  const STOP = new Set(['market', 'food', 'centre', 'center', 'and', 'blk', 'block', 'hawker', 'sq', 'square', 'the']);
  const words = (s: string) =>
    s
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .split(' ')
      .filter((w) => w && !STOP.has(w) && !/^\d+$/.test(w));
  const wa = words(a);
  const wb = words(b);
  if (!wa.length || !wb.length) return false;
  return wa.every((w) => wb.includes(w)) || wb.every((w) => wa.includes(w));
}

export function useNeaClosures(): { closures: NeaClosure[]; loading: boolean; failed: boolean } {
  const [closures, setClosures] = useState<NeaClosure[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/nea_closures?select=name,start_date,end_date,remarks&end_date=gte.${new Date().toISOString().slice(0, 10)}`;
        const res = await fetch(url, {
          headers: {
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
        });
        if (!res.ok) throw new Error(`closure fetch failed (${res.status})`);
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error('unexpected closure response');
        if (!cancelled) setClosures(data as NeaClosure[]);
      } catch (err) {
        console.error('nea closures load failed', err);
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { closures, loading, failed };
}

export function closureForPlace(place: SeedPlace, closures: NeaClosure[], today: string): NeaClosure | null {
  if (place.kind !== 'hawker_centre') return null;
  return (
    closures.find(
      (c) => namesMatch(place.name, c.name) && c.start_date <= today && today <= c.end_date
    ) ?? null
  );
}

export function hawkerCount(): number {
  return SEED_PLACES.filter((p) => p.kind === 'hawker_centre').length;
}
