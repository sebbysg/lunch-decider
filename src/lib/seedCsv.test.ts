import { describe, expect, it } from 'vitest';
import csvRaw from '@/lib/lunch-decider-seed-places_vI_20261230.csv?raw';
import { parseCsv } from '@/lib/csv';
import { parseOpenDays } from '@/lib/openDays';

// Guards the CSV's shape, so a re-sorted or hand-edited file fails here with a clear message
// instead of stopping the app from loading.
const HEADER = [
  'id', 'name', 'zone', 'kind', 'address', 'cuisine', 'price_band', 'access', 'vegetarian',
  'halal_note', 'halal', 'walk_min', 'mrt_min', 'bus_min', 'drive_min', 'open_days', 'status_note',
  'nea_serial_no', 'source_url', 'review_url',
];

const rows = parseCsv(csvRaw);

describe('seed CSV format', () => {
  it('has the header on line 1', () => {
    expect(rows[0]).toEqual(HEADER);
  });

  it('has no header row anywhere else', () => {
    const extra = rows.slice(1).filter((r) => r[0] === 'id');
    expect(extra, 'a header row appears below line 1').toHaveLength(0);
  });

  it('gives every row exactly 20 fields', () => {
    const bad = rows.slice(1).filter((r) => r.length !== HEADER.length).map((r) => `${r[0]} (${r.length} fields)`);
    expect(bad).toEqual([]);
  });

  it('has readable open days, or a blank for places nobody has checked', () => {
    const col = HEADER.indexOf('open_days');
    const bad = rows.slice(1).filter((r) => r[col] !== '' && parseOpenDays(r[col]) === null).map((r) => `${r[0]} (${r[col]})`);
    expect(bad).toEqual([]);
  });

  it('has an https review link, or a blank', () => {
    const col = HEADER.indexOf('review_url');
    const bad = rows.slice(1).filter((r) => r[col] !== '' && !/^https:\/\/[^/\s]+\/\S*$/.test(r[col])).map((r) => `${r[0]} (${r[col]})`);
    expect(bad).toEqual([]);
  });

  it('uses unique ids of the form s000', () => {
    const ids = rows.slice(1).map((r) => r[0]);
    expect(ids.filter((id) => !/^s\d{3}$/.test(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
