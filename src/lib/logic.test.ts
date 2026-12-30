import { describe, expect, it } from 'vitest';
import { SEED_PLACES, type SeedPlace } from '@/lib/seedPlaces';
import { applyCriteria, defaultCriteria, hasHalalOption, hasVegetarianOption } from '@/lib/filters';
import { closureForPlace, formatDate, formatDateRange, isScheduleStale, nextCleaning, sgToday, type NeaClosure } from '@/lib/neaClosures';

const byId = (id: string): SeedPlace => {
  const p = SEED_PLACES.find((x) => x.csvId === id);
  if (!p) throw new Error(`no place ${id}`);
  return p;
};

const closure = (serial_no: string, start_date: string, end_date: string, name = 'NEA name'): NeaClosure => ({
  serial_no,
  name,
  start_date,
  end_date,
  remarks: 'nil',
  synced_at: '2026-12-01T00:00:00Z',
});

describe('seed data', () => {
  it('loads all 104 places', () => {
    expect(SEED_PLACES).toHaveLength(104);
  });

  it('gives every hawker centre a unique NEA serial number', () => {
    const hawkers = SEED_PLACES.filter((p) => p.kind === 'hawker_centre');
    expect(hawkers.length).toBeGreaterThan(0);
    for (const h of hawkers) expect(h.neaSerialNo, h.name).toBeTruthy();
    const serials = hawkers.map((h) => h.neaSerialNo);
    expect(new Set(serials).size).toBe(serials.length);
  });
});

describe('halal filter', () => {
  it('includes certified places and places with certified stalls', () => {
    expect(hasHalalOption(byId('s011'))).toBe(true); // certified restaurant
    expect(hasHalalOption(byId('s023'))).toBe(true); // food court, some stalls certified
    expect(hasHalalOption(byId('s074'))).toBe(true); // hawker centre, some stalls certified
  });

  it('includes every hawker centre', () => {
    const hawkers = SEED_PLACES.filter((p) => p.kind === 'hawker_centre');
    expect(hawkers).toHaveLength(21);
    expect(hawkers.every(hasHalalOption)).toBe(true);
  });

  it('excludes non-hawker places that are not certified or not halal', () => {
    expect(hasHalalOption(byId('s004'))).toBe(false); // not certified
    expect(hasHalalOption(byId('s007'))).toBe(false); // not halal
  });

  it('applies through applyCriteria', () => {
    const lunch = applyCriteria(SEED_PLACES, { ...defaultCriteria, halal: true }, 'lunch');
    expect(lunch.every(hasHalalOption)).toBe(true);
    expect(lunch.length).toBeGreaterThan(0);
  });
});

describe('vegetarian filter', () => {
  const vegetarian = { ...defaultCriteria, vegetarian: true };

  it('includes only places recorded as having vegetarian food', () => {
    const place = byId('s003');
    expect(hasVegetarianOption({ ...place, vegetarian: 'vegetarian_only' })).toBe(true);
    expect(hasVegetarianOption({ ...place, vegetarian: 'has_vegetarian' })).toBe(true);
    expect(hasVegetarianOption({ ...place, vegetarian: 'unknown' })).toBe(false);
    expect(hasVegetarianOption({ ...place, vegetarian: 'none' })).toBe(false);
  });

  it('narrows every mode but leaves something to pick', () => {
    for (const mode of ['lunch', 'coffee', 'rich'] as const) {
      const all = applyCriteria(SEED_PLACES, defaultCriteria, mode);
      const filtered = applyCriteria(SEED_PLACES, vegetarian, mode);
      expect(filtered.length, mode).toBeGreaterThan(0);
      expect(filtered.length, mode).toBeLessThan(all.length);
      expect(filtered.every(hasVegetarianOption), mode).toBe(true);
    }
  });

  it('leaves out places nobody has checked', () => {
    const ids = applyCriteria(SEED_PLACES, vegetarian, 'lunch').map((p) => p.csvId);
    expect(ids).toContain('s003'); // vegetarian restaurant
    expect(ids).not.toContain('s024'); // bak kut teh, vegetarian food unknown
  });
});

describe('NEA closure matching', () => {
  const redhill79 = byId('s087');
  const redhill85 = byId('s088');

  it('matches on serial number, so neighbouring blocks do not collide', () => {
    const closures = [closure(redhill85.neaSerialNo!, '2026-12-10', '2026-12-11', 'Redhill Lane Blk 85')];
    expect(closureForPlace(redhill85, closures, '2026-12-10')).not.toBeNull();
    expect(closureForPlace(redhill79, closures, '2026-12-10')).toBeNull();
  });

  it('only treats the closure as active between its start and end dates', () => {
    const closures = [closure(redhill79.neaSerialNo!, '2026-12-10', '2026-12-11')];
    expect(closureForPlace(redhill79, closures, '2026-12-09')).toBeNull();
    expect(closureForPlace(redhill79, closures, '2026-12-11')).not.toBeNull();
    expect(closureForPlace(redhill79, closures, '2026-12-12')).toBeNull();
  });

  it('ignores closures for places that are not hawker centres', () => {
    const cafe = byId('s001');
    expect(closureForPlace(cafe, [closure('1', '2026-01-01', '2026-12-31')], '2026-06-01')).toBeNull();
  });

  it('reports the earliest current or upcoming closure', () => {
    const s = redhill79.neaSerialNo!;
    const closures = [closure(s, '2027-03-01', '2027-03-02'), closure(s, '2026-11-01', '2026-11-02'), closure(s, '2026-12-20', '2026-12-21')];
    expect(nextCleaning(redhill79, closures, '2026-12-02')?.start_date).toBe('2026-12-20');
  });
});

describe('dates and staleness', () => {
  it('uses the Singapore date, not UTC', () => {
    // 1 Dec 2026 20:00 UTC is already 2 Dec in Singapore.
    expect(sgToday(new Date('2026-12-01T20:00:00Z'))).toBe('2026-12-02');
  });

  it('flags a schedule that is empty or older than 14 days', () => {
    const now = new Date('2026-12-20T00:00:00Z');
    const base = { closures: [], loading: false, failed: false };
    expect(isScheduleStale({ ...base, lastSynced: null }, now)).toBe(true);
    expect(isScheduleStale({ ...base, lastSynced: '2026-12-01T00:00:00Z' }, now)).toBe(true);
    expect(isScheduleStale({ ...base, lastSynced: '2026-12-15T00:00:00Z' }, now)).toBe(false);
    expect(isScheduleStale({ ...base, loading: true, lastSynced: null }, now)).toBe(false);
    expect(isScheduleStale({ ...base, failed: true, lastSynced: null }, now)).toBe(false);
  });
});

describe("I'm rich mode", () => {
  it('spins only restaurants', () => {
    const rich = applyCriteria(SEED_PLACES, defaultCriteria, 'rich');
    expect(rich.length).toBe(SEED_PLACES.filter((p) => p.kind === 'restaurant').length);
    expect(rich.every((p) => p.kind === 'restaurant')).toBe(true);
  });

  it('ignores the budget filter', () => {
    const withBudget = applyCriteria(SEED_PLACES, { ...defaultCriteria, budget: true }, 'rich');
    expect(withBudget).toEqual(applyCriteria(SEED_PLACES, defaultCriteria, 'rich'));
  });

  it('still applies the halal filter', () => {
    const rich = applyCriteria(SEED_PLACES, { ...defaultCriteria, halal: true }, 'rich');
    expect(rich.every((p) => p.kind === 'restaurant' && hasHalalOption(p))).toBe(true);
  });
});

describe('readable dates', () => {
  it('formats a single date', () => {
    expect(formatDate('2026-12-08')).toBe('8 Dec 2026');
    expect(formatDate('2027-01-01')).toBe('1 Jan 2027');
    expect(formatDate('not a date')).toBe('not a date');
  });

  it('formats ranges compactly', () => {
    expect(formatDateRange('2026-12-08', '2026-12-08')).toBe('8 Dec 2026');
    expect(formatDateRange('2026-12-08', '2026-12-09')).toBe('8 to 9 Dec 2026');
    expect(formatDateRange('2026-11-30', '2026-12-02')).toBe('30 Nov to 2 Dec 2026');
    expect(formatDateRange('2026-12-30', '2027-01-02')).toBe('30 Dec 2026 to 2 Jan 2027');
  });
});
