import { describe, it, expect } from 'vitest';
import strings from '../../src/data/projects/pricexplain/dimension_strings.json';
import { formatInr, formatEffect } from '../../src/lib/pricexplain/money';
import { dimensionView, validateListing, type DimensionFile, type Listing } from '../../src/lib/pricexplain/dimension';
import { getClaim, formatClaim } from '../../src/lib/claims/registry';

const file = (): DimensionFile => structuredClone(strings) as DimensionFile;
const first = (): Listing => file().listings[0];

describe('formatInr: rupees in lakh and crore, three significant figures', () => {
  it('writes lakh below one crore', () => {
    expect(formatInr(6671536.5)).toBe('₹66.7 lakh');
    expect(formatInr(4861000)).toBe('₹48.6 lakh');
    expect(formatInr(2075000)).toBe('₹20.8 lakh');
    expect(formatInr(965000)).toBe('₹9.65 lakh');
    expect(formatInr(100000)).toBe('₹1.00 lakh');
  });

  it('writes crore from one crore up', () => {
    expect(formatInr(12400000)).toBe('₹1.24 crore');
    expect(formatInr(17869680)).toBe('₹1.79 crore');
    expect(formatInr(10000000)).toBe('₹1.00 crore');
    expect(formatInr(123456789)).toBe('₹12.3 crore');
    expect(formatInr(1234567890)).toBe('₹123 crore');
  });

  it('moves to the next unit when rounding reaches it', () => {
    expect(formatInr(9996000)).toBe('₹1.00 crore');
    expect(formatInr(99999.6)).toBe('₹1.00 lakh');
  });

  it('rounds ties half away from zero, as written in decimal', () => {
    expect(formatInr(6665000)).toBe('₹66.7 lakh');
    expect(formatInr(6664999)).toBe('₹66.6 lakh');
  });

  it('writes amounts under a lakh in rupees with Indian grouping', () => {
    expect(formatInr(95000)).toBe('₹95,000');
    expect(formatInr(0)).toBe('₹0');
  });

  it('refuses negative and non-finite amounts', () => {
    expect(() => formatInr(-1)).toThrow();
    expect(() => formatInr(Number.NaN)).toThrow();
    expect(() => formatInr(Number.POSITIVE_INFINITY)).toThrow();
  });
});

describe('formatEffect: a signed percentage with a true minus sign', () => {
  it('shows one decimal', () => {
    expect(formatEffect(4.86)).toBe('+4.9%');
    expect(formatEffect(-12.07)).toBe('−12.1%');
    expect(formatEffect(125.34)).toBe('+125.3%');
    expect(formatEffect(-0.08)).toBe('−0.1%');
  });

  it('keeps two decimals when one would read as zero', () => {
    expect(formatEffect(0.02)).toBe('+0.02%');
    expect(formatEffect(-0.01)).toBe('−0.01%');
    expect(formatEffect(0)).toBe('0%');
  });
});

describe('validateListing', () => {
  it('accepts every listing in the committed file', () => {
    for (const l of file().listings) expect(() => validateListing(l)).not.toThrow();
  });

  it('refuses a step whose running price does not follow from its effect', () => {
    const l = first();
    l.steps[2].running_price *= 1.001;
    expect(() => validateListing(l)).toThrow(/running price/);
  });

  it('refuses a chain that does not end on the fair price', () => {
    const l = first();
    l.fair_price += 2;
    expect(() => validateListing(l)).toThrow(/fair price/);
  });

  it('refuses a listing with no steps', () => {
    const l = first();
    l.steps = [];
    expect(() => validateListing(l)).toThrow(/no steps/);
  });

  it('refuses a non-positive price', () => {
    const l = first();
    l.base_price = 0;
    expect(() => validateListing(l)).toThrow();
  });
});

describe('dimensionView', () => {
  const view = dimensionView(file());

  it('has all eight listings, two per city', () => {
    expect(view.listings).toHaveLength(8);
    const cities = view.listings.map((l) => l.city);
    expect(new Set(cities)).toEqual(new Set(['Bangalore', 'Chennai', 'Delhi NCR', 'Hyderabad']));
    for (const c of new Set(cities)) expect(cities.filter((x) => x === c)).toHaveLength(2);
  });

  it('names each listing for the picker', () => {
    expect(view.listings[0].name).toBe('Bangalore · Electronic City Phase 2 · 3 BHK · 1,332 sq ft');
  });

  it('starts at the base price and steps through every factor', () => {
    const l = view.listings[0];
    expect(l.base).toBe('₹73.6 lakh');
    expect(l.steps.map((s) => s.label)).toEqual([
      'Locality price level',
      'Position in city',
      'Amenities',
      'Floor area',
      'Bedrooms',
      'City',
      'Listing type',
    ]);
    expect(l.steps[0]).toMatchObject({ effect: '−12.1%', price: '₹64.7 lakh', direction: 'down' });
    expect(l.steps[2]).toMatchObject({ effect: '+4.9%', direction: 'up' });
  });

  it('ends every chain on the fair price text', () => {
    for (const l of view.listings) expect(l.steps.at(-1)!.price).toBe(l.fair);
  });

  it('states listed against fair, with the gap computed from the data', () => {
    const l = view.listings[0];
    expect(l.listed).toBe('₹48.6 lakh');
    expect(l.fair).toBe('₹66.7 lakh');
    expect(l.gap).toBe('listed 27% below fair');
    expect(l.summary).toBe('Listed ₹48.6 lakh · fair ₹66.7 lakh · listed 27% below fair');
    // Noida: (39.87 - 21.15) / 39.87 lakh.
    expect(view.listings[5].gap).toBe('listed 47% below fair');
  });

  it('places each segment between the previous and the new price on one scale per listing', () => {
    for (const l of view.listings) {
      for (const s of [l.baseBar, l.fairBar, ...l.steps.map((x) => x.bar)]) {
        expect(s.start).toBeGreaterThanOrEqual(0);
        expect(s.frac).toBeGreaterThanOrEqual(0);
        expect(s.start + s.frac).toBeLessThanOrEqual(1 + 1e-12);
      }
      expect(l.baseBar.start).toBe(0);
      expect(l.fairBar.start).toBe(0);
    }
    const l = view.listings[0];
    // A decrease runs from the new price up to the old one.
    const down = l.steps[0].bar;
    expect(down.start + down.frac).toBeCloseTo(l.baseBar.frac, 12);
  });

  it('writes what the live region says', () => {
    expect(view.listings[0].announcement).toBe(
      'Bangalore, Electronic City Phase 2: from a base of ₹73.6 lakh to a fair asking price of ₹66.7 lakh. Listed ₹48.6 lakh, 27% below fair.',
    );
  });

  it('carries the file’s note and data line', () => {
    expect(view.note).toBe('2020 asking prices, not transaction prices');
    expect(view.data).toContain('ruchi798');
    expect(view.regenerate).toBe('.venv/bin/python -m scripts.export_portfolio');
  });
});

describe('PriceXplain claims', () => {
  it('leads with MdAPE and R² on log price', () => {
    expect(formatClaim(getClaim('pricexplain.mdape'))).toBe('15.3%');
    expect(formatClaim(getClaim('pricexplain.r2log'))).toBe('0.714');
    expect(formatClaim(getClaim('pricexplain.mdape.linear'))).toBe('22.8%');
  });

  it('keeps the leakage pair on its own metric, separate from the real-data R²', () => {
    const before = getClaim('pricexplain.leak.r2.before');
    const after = getClaim('pricexplain.leak.r2.after');
    expect(formatClaim(before)).toBe('0.967');
    expect(formatClaim(after)).toBe('0.931');
    expect(before.metric).toBe(after.metric);
    expect(before.metric).not.toBe(getClaim('pricexplain.r2log').metric);
    for (const c of [before, after]) {
      expect(c.source).toMatchObject({ kind: 'lines', commit: '2e718e9d1469ad98810496af0456da34d5c1d4a0' });
    }
  });
});
