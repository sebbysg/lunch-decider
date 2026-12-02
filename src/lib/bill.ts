/** Singapore restaurant bill maths. All amounts are whole cents to avoid floating-point drift. */

export const SERVICE_CHARGE_RATE = 0.1;
export const GST_RATE = 0.09;

export interface BillOptions {
  serviceCharge: boolean;
  gst: boolean;
}

export interface Bill {
  priceCents: number;
  serviceChargeCents: number;
  gstCents: number;
  totalCents: number;
}

/**
 * Parses what someone typed as a menu price ("12.5", "$12.50", "S$1,200") into cents.
 * Phones set to some locales (e.g. Indonesian, German, French) put a comma on the number
 * pad instead of a decimal point, so a single comma followed by one or two digits at the
 * end ("18,90", "18,9") is read as the decimal point. Other commas are thousands separators.
 * Returns null for anything that isn't a non-negative amount with at most two decimals.
 */
export function parsePriceToCents(input: string): number | null {
  let cleaned = input.trim().replace(/^s\$|^\$/i, '').trim();
  if (!cleaned.includes('.') && /^\d+,\d{1,2}$/.test(cleaned)) cleaned = cleaned.replace(',', '.');
  // Any remaining commas must be proper thousands groups ("1,200", "12,345.60").
  if (cleaned.includes(',') && !/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(cleaned)) return null;
  cleaned = cleaned.replace(/,/g, '');
  if (!/^\d+(\.\d{0,2})?$|^\.\d{1,2}$/.test(cleaned)) return null;
  const cents = Math.round(Number(cleaned) * 100);
  return Number.isFinite(cents) && cents >= 0 ? cents : null;
}

/**
 * Service charge is 10% of the menu price. GST is 9% of the price plus service charge,
 * because in Singapore GST is charged on the service charge too. Each line is rounded
 * to the cent, and the total is the sum of the rounded lines, like a printed bill.
 */
export function computeBill(priceCents: number, opts: BillOptions): Bill {
  const serviceChargeCents = opts.serviceCharge ? Math.round(priceCents * SERVICE_CHARGE_RATE) : 0;
  const gstCents = opts.gst ? Math.round((priceCents + serviceChargeCents) * GST_RATE) : 0;
  return {
    priceCents,
    serviceChargeCents,
    gstCents,
    totalCents: priceCents + serviceChargeCents + gstCents,
  };
}

export function formatSgd(cents: number): string {
  const dollars = Math.floor(cents / 100).toLocaleString('en-SG');
  return `S$${dollars}.${String(cents % 100).padStart(2, '0')}`;
}
