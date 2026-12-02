import { describe, expect, it } from 'vitest';
import { computeBill, formatSgd, parsePriceToCents } from '@/lib/bill';

const both = { serviceCharge: true, gst: true };

describe('parsePriceToCents', () => {
  it.each([
    ['10', 1000],
    ['18.9', 1890],
    ['18.90', 1890],
    ['$12.50', 1250],
    ['S$1,200', 120000],
    [' 7.05 ', 705],
    ['.5', 50],
    ['0', 0],
    ['18,90', 1890],
    ['18,9', 1890],
    ['1,200', 120000],
    ['1,200.50', 120050],
    ['S$18,90', 1890],
    ['18,905', 1890500],
    ['12,345.60', 1234560],
  ])('reads %j as %i cents', (input, cents) => {
    expect(parsePriceToCents(input)).toBe(cents);
  });

  it.each(['', 'abc', '-5', '12.345', '1.2.3', '12,50.5x', '1,2,3', '12,3456', '1,20.50'])('rejects %j', (input) => {
    expect(parsePriceToCents(input)).toBeNull();
  });
});

describe('computeBill', () => {
  it('adds 10% service charge, then 9% GST on price plus service charge', () => {
    expect(computeBill(1000, both)).toEqual({ priceCents: 1000, serviceChargeCents: 100, gstCents: 99, totalCents: 1199 });
  });

  it("matches IRAS's worked example: S$100 + S$10 service charge + S$9.90 GST = S$119.90", () => {
    expect(computeBill(10000, both)).toEqual({ priceCents: 10000, serviceChargeCents: 1000, gstCents: 990, totalCents: 11990 });
  });

  it('rounds each line to the cent like a printed bill', () => {
    // 18.90 -> SC 1.89 -> GST 9% of 20.79 = 1.8711 -> 1.87 -> total 22.66
    expect(computeBill(1890, both)).toEqual({ priceCents: 1890, serviceChargeCents: 189, gstCents: 187, totalCents: 2266 });
  });

  it('can leave out service charge', () => {
    expect(computeBill(1000, { serviceCharge: false, gst: true })).toEqual({ priceCents: 1000, serviceChargeCents: 0, gstCents: 90, totalCents: 1090 });
  });

  it('can leave out GST', () => {
    expect(computeBill(1000, { serviceCharge: true, gst: false }).totalCents).toBe(1100);
  });

  it('adds nothing when both are off', () => {
    expect(computeBill(450, { serviceCharge: false, gst: false }).totalCents).toBe(450);
  });
});

describe('formatSgd', () => {
  it('formats cents as Singapore dollars', () => {
    expect(formatSgd(1199)).toBe('S$11.99');
    expect(formatSgd(5)).toBe('S$0.05');
    expect(formatSgd(123456)).toBe('S$1,234.56');
  });
});
