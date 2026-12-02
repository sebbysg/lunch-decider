import { describe, expect, it } from 'vitest';
import { pickIndex, readPickMethod, savePickMethod } from '@/lib/pick';

describe('pickIndex', () => {
  it('maps the random number evenly onto the options', () => {
    expect(pickIndex(4, () => 0)).toBe(0);
    expect(pickIndex(4, () => 0.2499)).toBe(0);
    expect(pickIndex(4, () => 0.25)).toBe(1);
    expect(pickIndex(4, () => 0.9999)).toBe(3);
  });

  it('never goes past the last option', () => {
    expect(pickIndex(3, () => 1)).toBe(2);
  });

  it('refuses an empty list', () => {
    expect(() => pickIndex(0)).toThrow();
  });

  it('gives every option a fair share', () => {
    const counts = [0, 0, 0, 0, 0];
    let seed = 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 50000; i++) counts[pickIndex(5, rand)]++;
    for (const c of counts) expect(Math.abs(c - 10000)).toBeLessThan(400);
  });
});

describe('remembered pick method', () => {
  const memory = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };

  it('defaults to the wheel', () => {
    expect(readPickMethod(memory())).toBe('wheel');
    expect(readPickMethod(null)).toBe('wheel');
  });

  it('remembers the scratch card', () => {
    const s = memory();
    savePickMethod('card', s);
    expect(readPickMethod(s)).toBe('card');
    savePickMethod('wheel', s);
    expect(readPickMethod(s)).toBe('wheel');
  });

  it('falls back to the wheel when storage is blocked', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readPickMethod(blocked)).toBe('wheel');
    expect(() => savePickMethod('card', blocked)).not.toThrow();
  });

  it('ignores unexpected saved values', () => {
    const s = memory();
    s.setItem('pickMethod', 'dice');
    expect(readPickMethod(s)).toBe('wheel');
  });
});
