/**
 * PriceXplain's "dimension string": for one listing, the model's base price, then each grouped
 * SHAP factor scaling the running price, ending on the fair asking price. The data is
 * `reports/portfolio/dimension_strings.json`, copied verbatim into
 * `src/data/projects/pricexplain/`. This checks the file before the page shows it and arranges
 * the display text; every price shown is read from the file.
 *
 * The relation the export writes (scripts/export_portfolio.py) and this checks:
 *   running_price[i] = running_price[i-1] × (1 + effect_pct[i] / 100), from base_price,
 * where effect_pct is rounded to two decimals, so the check allows a relative 1e-4 (a rounded
 * effect is off by at most 0.005 points, 5e-5; the last step is set to the model's own
 * prediction, which the export asserts is within 1e-4 of the chain). The last running price
 * must equal the fair price to the rupee.
 */
import { formatValue } from '../claims/format.ts';
import { formatEffect, formatInr } from './money.ts';

export interface Step {
  group: string;
  label: string;
  effect_pct: number;
  running_price: number;
}

export interface Listing {
  listing_id: number;
  city: string;
  locality: string;
  bhk: number;
  area_sqft: number;
  listed_price: number;
  fair_price: number;
  base_price: number;
  steps: Step[];
}

export interface DimensionFile {
  provenance: { regenerate: string; commit: string; generated: string; data: string; note: string };
  listings: Listing[];
}

/** A bar segment on the listing's own scale, 0 to its highest price: where it starts, how long. */
export interface Bar {
  start: number;
  frac: number;
}

export interface StepView {
  label: string;
  effect: string;
  price: string;
  direction: 'up' | 'down';
  bar: Bar;
  /** "Locality price level, −12.1%, to ₹64.7 lakh", read with the row. */
  spoken: string;
}

export interface ListingView {
  id: number;
  city: string;
  locality: string;
  /** "Bangalore · Electronic City Phase 2 · 3 BHK · 1,332 sq ft" */
  name: string;
  /** "3 BHK · 1,332 sq ft" */
  size: string;
  base: string;
  fair: string;
  listed: string;
  /** "listed 27% below fair" */
  gap: string;
  /** "Listed ₹48.6 lakh · fair ₹66.7 lakh · listed 27% below fair" */
  summary: string;
  baseBar: Bar;
  fairBar: Bar;
  steps: StepView[];
  announcement: string;
}

export interface DimensionView {
  listings: ListingView[];
  note: string;
  data: string;
  regenerate: string;
  generated: string;
}

export const STEP_TOLERANCE = 1e-4;
export const FAIR_TOLERANCE_RUPEES = 1;

const positive = (x: number) => Number.isFinite(x) && x > 0;

export function validateListing(l: Listing): void {
  const name = `Listing ${l.listing_id} (${l.locality})`;
  for (const [field, v] of [
    ['base price', l.base_price],
    ['fair price', l.fair_price],
    ['listed price', l.listed_price],
    ['area', l.area_sqft],
  ] as const) {
    if (!positive(v)) throw new Error(`${name}: ${field} ${v} is not a positive number`);
  }
  if (l.steps.length === 0) throw new Error(`${name}: no steps`);

  let prev = l.base_price;
  l.steps.forEach((s, i) => {
    if (!positive(s.running_price)) throw new Error(`${name}, step ${i + 1}: running price is not positive`);
    const expected = prev * (1 + s.effect_pct / 100);
    const off = Math.abs(s.running_price - expected) / expected;
    if (off > STEP_TOLERANCE) {
      throw new Error(
        `${name}, step ${i + 1} (${s.label}): running price ${s.running_price} is not ${prev} × (1 + ${s.effect_pct}%)`,
      );
    }
    prev = s.running_price;
  });
  if (Math.abs(prev - l.fair_price) > FAIR_TOLERANCE_RUPEES) {
    throw new Error(`${name}: the chain ends on ${prev}, not the fair price ${l.fair_price}`);
  }
}

function listingView(l: Listing): ListingView {
  validateListing(l);
  const top = Math.max(l.base_price, ...l.steps.map((s) => s.running_price));
  const base = formatInr(l.base_price);
  const fair = formatInr(l.fair_price);
  const listed = formatInr(l.listed_price);
  // The Deal Finder's gap: (fair - listed) / fair.
  const share = (l.fair_price - l.listed_price) / l.fair_price;
  const gapPct = formatValue(Math.abs(share), 'pct0');
  const gap = gapPct === '0%' ? 'listed at fair' : `listed ${gapPct} ${share > 0 ? 'below' : 'above'} fair`;
  const size = `${l.bhk} BHK · ${l.area_sqft.toLocaleString('en-IN')} sq ft`;

  let prev = l.base_price;
  const last = l.steps.length - 1;
  const steps = l.steps.map((s, i): StepView => {
    const lo = Math.min(prev, s.running_price);
    const view: StepView = {
      label: s.label,
      effect: formatEffect(s.effect_pct),
      // The chain closes on the fair price, and the page shows the same text for both.
      price: i === last ? fair : formatInr(s.running_price),
      direction: s.running_price >= prev ? 'up' : 'down',
      bar: { start: lo / top, frac: Math.abs(s.running_price - prev) / top },
      spoken: '',
    };
    view.spoken = `${view.label}, ${view.effect}, to ${view.price}`;
    prev = s.running_price;
    return view;
  });
  return {
    id: l.listing_id,
    city: l.city,
    locality: l.locality,
    name: `${l.city} · ${l.locality} · ${size}`,
    size,
    base,
    fair,
    listed,
    gap,
    summary: `Listed ${listed} · fair ${fair} · ${gap}`,
    baseBar: { start: 0, frac: l.base_price / top },
    fairBar: { start: 0, frac: l.fair_price / top },
    steps,
    announcement:
      `${l.city}, ${l.locality}: from a base of ${base} to a fair asking price of ${fair}. ` +
      `Listed ${listed}, ${gap.replace(/^listed /, '')}.`,
  };
}

export function dimensionView(file: DimensionFile): DimensionView {
  if (file.listings.length === 0) throw new Error('dimension_strings.json has no listings');
  const ids = new Set(file.listings.map((l) => l.listing_id));
  if (ids.size !== file.listings.length) throw new Error('dimension_strings.json repeats a listing');
  return {
    listings: file.listings.map(listingView),
    note: file.provenance.note,
    data: file.provenance.data,
    regenerate: file.provenance.regenerate,
    generated: file.provenance.generated,
  };
}
