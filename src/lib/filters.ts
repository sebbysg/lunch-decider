import type { SeedPlace } from '@/lib/seedPlaces';

export type DistanceFilter = 'walk10' | 'ride20' | 'any';
/** lunch: everything except cafes. coffee: cafes only. rich: restaurants only, budget filter ignored. */
export type WheelMode = 'lunch' | 'coffee' | 'rich';

export interface Criteria {
  halal: boolean;
  vegetarian: boolean;
  budget: boolean;
  distance: DistanceFilter;
}

export const defaultCriteria: Criteria = { halal: false, vegetarian: false, budget: false, distance: 'any' };

/** True only when the whole place is halal-certified. */
export function isHalalCertified(place: SeedPlace): boolean {
  return place.halal === 'certified';
}

/**
 * Passes the "Halal options" filter: certified places, food courts with certified stalls,
 * and every hawker centre (owner's rule: hawker centres in Singapore all have halal options).
 */
export function hasHalalOption(place: SeedPlace): boolean {
  return place.halal === 'certified' || place.halal === 'some_stalls_certified' || place.kind === 'hawker_centre';
}

/** Passes the "Vegetarian options" filter: only places recorded as having vegetarian food. */
export function hasVegetarianOption(place: SeedPlace): boolean {
  return place.vegetarian === 'vegetarian_only' || place.vegetarian === 'has_vegetarian';
}

export function quickestMinutes(place: SeedPlace): number | null {
  const times = [place.walkMin, place.mrtMin, place.busMin, place.driveMin].filter((t): t is number => t !== null);
  return times.length ? Math.min(...times) : null;
}

export function applyCriteria(places: SeedPlace[], c: Criteria, mode: WheelMode): SeedPlace[] {
  return places.filter((p) => {
    if (mode === 'coffee' && p.kind !== 'cafe') return false;
    if (mode === 'rich' && p.kind !== 'restaurant') return false;
    if (mode === 'lunch' && p.kind === 'cafe') return false;
    if (c.halal && !hasHalalOption(p)) return false;
    if (c.vegetarian && !hasVegetarianOption(p)) return false;
    if (c.budget && mode !== 'rich' && p.priceBand !== 1) return false;
    if (c.distance === 'walk10' && (p.walkMin === null || p.walkMin > 10)) return false;
    if (c.distance === 'ride20') {
      const t = quickestMinutes(p);
      if (t === null || t > 20) return false;
    }
    return true;
  });
}
