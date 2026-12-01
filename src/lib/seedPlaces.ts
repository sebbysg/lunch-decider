import csvRaw from './lunch-decider-seed-places_vC_20261130.csv?raw';

export type AccessLevel = 'public' | 'visitor_registration' | 'unknown';
export type PlaceKind = 'hawker_centre' | 'food_court' | 'restaurant' | 'cafe' | 'mall' | 'canteen';
export type VegetarianLevel = 'vegetarian_only' | 'has_vegetarian' | 'unknown' | 'none';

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
  walkMin: number | null;
  mrtMin: number | null;
  busMin: number | null;
  driveMin: number | null;
  statusNote: string;
  sourceUrl: string;
}

/** Minimal CSV parser handling quoted fields with embedded commas. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.length > 1 || row[0] !== '') rows.push(row);
  return rows;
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
    halal: col('halal_note'),
    walk: col('walk_min'),
    mrt: col('mrt_min'),
    bus: col('bus_min'),
    drive: col('drive_min'),
    note: col('status_note'),
    url: col('source_url'),
  };

  return rows.slice(1).map((r) => {
    const kind = KINDS.includes(r[c.kind].trim() as PlaceKind) ? (r[c.kind].trim() as PlaceKind) : 'restaurant';
    const veg = VEG.includes(r[c.veg].trim() as VegetarianLevel) ? (r[c.veg].trim() as VegetarianLevel) : 'unknown';
    const access = ACCESS.includes(r[c.access].trim() as AccessLevel) ? (r[c.access].trim() as AccessLevel) : 'public';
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
      halalNote: r[c.halal].trim(),
      walkMin: num(r[c.walk]),
      mrtMin: num(r[c.mrt]),
      busMin: num(r[c.bus]),
      driveMin: num(r[c.drive]),
      statusNote: r[c.note].trim(),
      sourceUrl: r[c.url].trim(),
    };
  });
}

// All 98 researched places (vC list), parsed straight from the CSV so no row is retyped.
export const SEED_PLACES: SeedPlace[] = parseSeedPlaces(csvRaw);
