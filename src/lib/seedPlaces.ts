import csvRaw from '@/lib/lunch-decider-seed-places_vI_20261230.csv?raw';
import { parseCsv } from '@/lib/csv';
import { parseOpenDays } from '@/lib/openDays';

export type AccessLevel = 'public' | 'visitor_registration' | 'unknown';
export type PlaceKind = 'hawker_centre' | 'food_court' | 'restaurant' | 'cafe' | 'mall' | 'canteen';
export type VegetarianLevel = 'vegetarian_only' | 'has_vegetarian' | 'unknown' | 'none';
/**
 * certified: the whole place is halal-certified.
 * some_stalls_certified: a food court or hawker centre with at least one certified stall.
 * some_stalls_unverified: has halal stalls, but certification is not recorded.
 */
export type HalalLevel = 'certified' | 'some_stalls_certified' | 'some_stalls_unverified' | 'no' | 'unknown';

export interface SeedPlace {
  csvId: string;
  name: string;
  zone: string;
  kind: PlaceKind;
  address: string;
  cuisine: string;
  priceBand: 1 | 2 | 3;
  access: AccessLevel;
  vegetarian: VegetarianLevel;
  halalNote: string;
  halal: HalalLevel;
  walkMin: number | null;
  mrtMin: number | null;
  busMin: number | null;
  driveMin: number | null;
  /** Weekdays the place opens (0 = Sunday), or null when nobody has checked. */
  openDays: number[] | null;
  statusNote: string;
  /** NEA's serial_no for this hawker centre in the data.gov.sg closure dataset; null for other kinds. */
  neaSerialNo: string | null;
  sourceUrl: string;
  /** A food blog's review of this place, or null. The app links to it and never copies from it. */
  reviewUrl: string | null;
}

function num(v: string): number | null {
  const t = v.trim();
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

const KINDS: PlaceKind[] = ['hawker_centre', 'food_court', 'restaurant', 'cafe', 'mall', 'canteen'];
const VEG: VegetarianLevel[] = ['vegetarian_only', 'has_vegetarian', 'unknown', 'none'];
const ACCESS: AccessLevel[] = ['public', 'visitor_registration', 'unknown'];
const HALAL: HalalLevel[] = ['certified', 'some_stalls_certified', 'some_stalls_unverified', 'no', 'unknown'];

function parseSeedPlaces(text: string): SeedPlace[] {
  const rows = parseCsv(text);
  const header = rows[0];
  const col = (name: string) => header.indexOf(name);
  const c = {
    id: col('id'),
    name: col('name'),
    zone: col('zone'),
    kind: col('kind'),
    address: col('address'),
    cuisine: col('cuisine'),
    price: col('price_band'),
    access: col('access'),
    veg: col('vegetarian'),
    halalNote: col('halal_note'),
    halal: col('halal'),
    walk: col('walk_min'),
    mrt: col('mrt_min'),
    bus: col('bus_min'),
    drive: col('drive_min'),
    openDays: col('open_days'),
    note: col('status_note'),
    nea: col('nea_serial_no'),
    url: col('source_url'),
    review: col('review_url'),
  };
  const missing = Object.entries(c).filter(([, i]) => i < 0).map(([k]) => k);
  if (missing.length) throw new Error(`Seed CSV is missing columns: ${missing.join(', ')}`);

  return rows.slice(1).map((r) => {
    const kind = KINDS.includes(r[c.kind].trim() as PlaceKind) ? (r[c.kind].trim() as PlaceKind) : 'restaurant';
    const veg = VEG.includes(r[c.veg].trim() as VegetarianLevel) ? (r[c.veg].trim() as VegetarianLevel) : 'unknown';
    const access = ACCESS.includes(r[c.access].trim() as AccessLevel) ? (r[c.access].trim() as AccessLevel) : 'public';
    const halal = HALAL.includes(r[c.halal].trim() as HalalLevel) ? (r[c.halal].trim() as HalalLevel) : 'unknown';
    const price = num(r[c.price]) ?? 2;
    return {
      csvId: r[c.id].trim(),
      name: r[c.name].trim(),
      zone: r[c.zone].trim(),
      kind,
      address: r[c.address].trim(),
      cuisine: r[c.cuisine].trim(),
      priceBand: (price === 1 || price === 2 || price === 3 ? price : 2) as 1 | 2 | 3,
      access,
      vegetarian: veg,
      halalNote: r[c.halalNote].trim(),
      halal,
      walkMin: num(r[c.walk]),
      mrtMin: num(r[c.mrt]),
      busMin: num(r[c.bus]),
      driveMin: num(r[c.drive]),
      openDays: parseOpenDays(r[c.openDays]),
      statusNote: r[c.note].trim(),
      neaSerialNo: r[c.nea].trim() || null,
      sourceUrl: r[c.url].trim(),
      reviewUrl: r[c.review].trim() || null,
    };
  });
}

// All 108 researched places (vI list), parsed straight from the CSV so no row is retyped.
export const SEED_PLACES: SeedPlace[] = parseSeedPlaces(csvRaw);
