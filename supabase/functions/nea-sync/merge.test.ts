import { describe, expect, it } from 'vitest';
import { mergeSameStart, type ClosureRow } from './merge.ts';

const row = (serial_no: string, start_date: string, end_date: string, remarks: string): ClosureRow => ({
  serial_no,
  name: 'Test Centre',
  start_date,
  end_date,
  remarks,
});

describe('mergeSameStart', () => {
  it('leaves distinct windows alone', () => {
    const rows = [row('1', '2026-12-07', '2026-12-08', 'nil'), row('1', '2027-03-01', '2027-03-02', 'nil')];
    expect(mergeSameStart(rows)).toHaveLength(2);
  });

  it('merges two windows that start on the same day into the longer one', () => {
    const merged = mergeSameStart([
      row('1', '2026-12-07', '2026-12-08', 'nil'),
      row('1', '2026-12-07', '2027-01-31', 'Repair and redecoration works'),
    ]);
    expect(merged).toEqual([row('1', '2026-12-07', '2027-01-31', 'Repair and redecoration works')]);
  });

  it('keeps both remarks when they differ', () => {
    const [m] = mergeSameStart([row('1', '2026-12-07', '2026-12-08', 'Spring cleaning'), row('1', '2026-12-07', '2026-12-09', 'Re-roofing')]);
    expect(m.remarks).toBe('Spring cleaning; Re-roofing');
  });

  it('does not merge across different centres', () => {
    expect(mergeSameStart([row('1', '2026-12-07', '2026-12-08', ''), row('2', '2026-12-07', '2026-12-08', '')])).toHaveLength(2);
  });
});
