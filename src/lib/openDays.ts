import type { SeedPlace } from '@/lib/seedPlaces';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Reads the CSV's `open_days`: "Daily", or a range such as "Mon-Sat". A range may run past the
 * weekend, so a place closed only on Tuesdays is "Wed-Mon". Returns day numbers (0 = Sunday), or
 * null when the days are blank or can't be read, meaning nobody has checked them.
 */
export function parseOpenDays(text: string): number[] | null {
  const t = text.trim();
  if (t === 'Daily') return [0, 1, 2, 3, 4, 5, 6];
  const [from, to, ...rest] = t.split('-').map((d) => DAYS.indexOf(d));
  if (rest.length || from === undefined || to === undefined || from < 0 || to < 0) return null;
  const length = ((to - from + 7) % 7) + 1;
  return Array.from({ length }, (_, i) => (from + i) % 7);
}

/** False only when the place is known to be closed on that weekday; unchecked places stay in. */
export function isOpenOn(place: SeedPlace, isoDate: string): boolean {
  // The date is already Singapore's, so read its weekday in UTC to stop the phone's zone shifting it.
  return !place.openDays || place.openDays.includes(new Date(`${isoDate}T00:00:00Z`).getUTCDay());
}
