import { describe, expect, it } from 'vitest';
import { isOpenOn, parseOpenDays } from '@/lib/openDays';
import { applyCriteria, defaultCriteria } from '@/lib/filters';
import { SEED_PLACES } from '@/lib/seedPlaces';

const byId = (id: string) => SEED_PLACES.find((p) => p.csvId === id)!;
const SAT = '2027-01-02';
const SUN = '2027-01-03';
const MON = '2027-01-04';
const TUE = '2027-01-05';

describe('parseOpenDays', () => {
  it('reads daily and weekday ranges', () => {
    expect(parseOpenDays('Daily')).toHaveLength(7);
    expect(parseOpenDays('Mon-Fri')).toEqual([1, 2, 3, 4, 5]);
    expect(parseOpenDays(' Mon-Sat ')).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('reads a range that runs past the weekend', () => {
    expect(parseOpenDays('Wed-Mon')).toEqual([3, 4, 5, 6, 0, 1]);
  });

  it('returns null for blank or unreadable text', () => {
    for (const bad of ['', 'Mon', 'mon-fri', 'Mon-Fri-Sat', 'Mon to Fri', 'Mon-Fry']) expect(parseOpenDays(bad), bad).toBeNull();
  });
});

describe('isOpenOn', () => {
  it('leaves out places on their closed days only', () => {
    const closedTuesday = byId('s002');
    expect(isOpenOn(closedTuesday, MON)).toBe(true);
    expect(isOpenOn(closedTuesday, TUE)).toBe(false);
    const weekdaysOnly = byId('s027');
    expect(isOpenOn(weekdaysOnly, SAT)).toBe(false);
    expect(isOpenOn(weekdaysOnly, MON)).toBe(true);
  });

  it('keeps places whose days nobody has checked', () => {
    expect(byId('s003').openDays).toBeNull();
    expect(isOpenOn(byId('s003'), SUN)).toBe(true);
  });

  it('leaves 16 lunch places out on a Sunday', () => {
    const lunch = applyCriteria(SEED_PLACES, defaultCriteria, 'lunch');
    expect(lunch.filter((p) => !isOpenOn(p, SUN))).toHaveLength(16);
  });
});
