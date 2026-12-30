import { describe, expect, it } from 'vitest';
import { parseDate, readSchedule, refuseIfShrunk } from './schedule.ts';

const HEADER =
  'serial_no,name,q1_cleaningstartdate,q1_cleaningenddate,remarks_q1,q2_cleaningstartdate,q2_cleaningenddate,remarks_q2,' +
  'q3_cleaningstartdate,q3_cleaningenddate,remarks_q3,q4_cleaningstartdate,q4_cleaningenddate,remarks_q4,' +
  'other_works_startdate,other_works_enddate,remarks_other_works,status';
const TBC = 'TBC,TBC,nil';
const centre = (serial: string, q1: string) => `${serial},"Centre ${serial}, Blk 1",${q1},${TBC},${TBC},${TBC},${TBC},Existing`;
const file = (...lines: string[]) => [HEADER, ...lines].join('\r\n') + '\r\n';
const GOOD = file(centre('84', '4/1/2027,05/01/2027,nil'), centre('85', '15/03/2027,16/03/2027,nil'), centre('86', TBC));

describe('parseDate', () => {
  it('reads day-first and ISO dates', () => {
    expect(parseDate('4/1/2027')).toBe('2027-01-04');
    expect(parseDate('15/03/2027')).toBe('2027-03-15');
    expect(parseDate('2027-01-04')).toBe('2027-01-04');
  });

  it('refuses text and dates that do not exist', () => {
    for (const bad of ['', 'TBC', 'NA', 'week 1', 'Jan 2027', '31/02/2027', '1/13/2027']) expect(parseDate(bad), bad).toBeNull();
  });
});

describe('readSchedule', () => {
  it('reads dates, skips TBC and counts every centre', () => {
    expect(readSchedule(GOOD)).toEqual({
      closures: [
        { serial_no: '84', name: 'Centre 84, Blk 1', start_date: '2027-01-04', end_date: '2027-01-05', remarks: 'nil' },
        { serial_no: '85', name: 'Centre 85, Blk 1', start_date: '2027-03-15', end_date: '2027-03-16', remarks: 'nil' },
      ],
      centres: 3,
    });
  });

  it('copes with a byte-order mark at the start of the file', () => {
    expect(readSchedule(`\uFEFF${GOOD}`).centres).toBe(3);
  });

  it('refuses a file whose date columns were renamed, and names them', () => {
    expect(() => readSchedule(GOOD.replace('q3_cleaningstartdate', 'q3_start'))).toThrow('missing columns: q3_cleaningstartdate');
    expect(() => readSchedule(GOOD.replace('other_works_enddate', 'works_end'))).toThrow('missing columns: other_works_enddate');
  });

  it('refuses a file whose dates it mostly cannot read', () => {
    const bad = 'week 1,week 2,nil';
    expect(() => readSchedule(file(centre('84', bad), centre('85', bad), centre('86', '4/1/2027,5/1/2027,nil')))).toThrow('only 1 of 3');
  });

  it('refuses an empty file, a header alone and a web page', () => {
    expect(() => readSchedule('')).toThrow('dataset empty');
    expect(() => readSchedule(file())).toThrow('dataset empty');
    expect(() => readSchedule('<html>\n<body>Down for maintenance</body>\n</html>')).toThrow('missing columns');
  });
});

describe('refuseIfShrunk', () => {
  it('refuses a file with under half the stored centres, and allows the rest', () => {
    expect(() => refuseIfShrunk(60, 123)).toThrow('60 centres but 123');
    expect(() => refuseIfShrunk(120, 123)).not.toThrow();
    expect(() => refuseIfShrunk(123, 0)).not.toThrow();
  });
});
