import type { SeedPlace } from './seedPlaces';

export type DistanceFilter = 'walk10' | 'ride20' | 'any';
export type WheelMode = 'lunch' | 'coffee';

export interface Criteria {
  halal: boolean;
  vegetarian: boolean;
  budget: boolean;
  distance: DistanceFilter;
}

export const defaultCriteria: Criteria = { halal: false, vegetarian: false, budget: false, distance: 'any' };

export function isHalal(place: SeedPlace): boolean {
  const note = place.halalNote.toLowerCase();
  return note.includes('certified') && !note.includes('not certified');
}

export function quickestMinutes(place: SeedPlace): number | null {
  const times = [place.walkMin, place.mrtMin, place.busMin, place.driveMin].filter((t): t is number => t !== null);
  return times.length ? Math.min(...times) : null;
}

export function applyCriteria(places: SeedPlace[], c: Criteria, mode: WheelMode): SeedPlace[] {
  return places.filter((p) => {
    if (mode === 'coffee' ? p.kind !== 'cafe' : p.kind === 'cafe') return false;
    if (c.halal && !isHalal(p)) return false;
    if (c.vegetarian && p.vegetarian === 'none') return false;
    if (c.budget && p.priceBand !== 1) return false;
    if (c.distance === 'walk10' && (p.walkMin === null || p.walkMin > 10)) return false;
    if (c.distance === 'ride20') {
      const t = quickestMinutes(p);
      if (t === null || t > 20) return false;
    }
    return true;
  });
}
