import { describe, expect, it } from 'vitest';
import { computeBill, formatSgd, parsePriceToCents } from './bill';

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
  ])('reads %j as %i cents', (input, cents) => {
    expect(parsePriceToCents(input)).toBe(cents);
  });

  it.each(['', 'abc', '-5', '12.345', '1.2.3', '12,50.5x'])('rejects %j', (input) => {
    expect(parsePriceToCents(input)).toBeNull();
  });
});

describe('computeBill', () => {
  it('adds 10% service charge, then 9% GST on price plus service charge', () => {
    expect(computeBill(1000, both)).toEqual({ priceCents: 1000, serviceChargeCents: 100, gstCents: 99, totalCents: 1199 });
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
