import type { Claim, Format, PublicSource } from './types';

/**
 * Round half away from zero as the number is written in decimal. The product is
 * pre-rounded to 15 significant digits so 1.005 * 100 (100.49999999999999) ties correctly.
 * Never returns negative zero.
 */
function roundHalfAway(x: number, digits: number): number {
  const f = 10 ** digits;
  const r = (Math.sign(x) * Math.round(Number(Math.abs(x * f).toPrecision(15)))) / f;
  return r === 0 ? 0 : r;
}

/** Formats a raw number by one of the registry's display formats. */
export function formatValue(value: number, format: Format): string {
  switch (format) {
    case 'pct0':
      return `${roundHalfAway(value * 100, 0)}%`;
    case 'pct1':
      return `${roundHalfAway(value * 100, 1).toFixed(1)}%`;
    case 'pts1':
      return `${roundHalfAway(value, 1).toFixed(1)}%`;
    case 'dec2':
      return roundHalfAway(value, 2).toFixed(2);
    case 'dec3':
      return roundHalfAway(value, 3).toFixed(3);
    case 'int':
      return String(roundHalfAway(value, 0));
    case 'intComma':
      return roundHalfAway(value, 0).toLocaleString('en-US');
  }
}

export function formatClaim(c: Claim): string {
  return formatValue(c.value, c.format);
}

export function sourceUrl(s: PublicSource): string {
  const base = `https://github.com/${s.repo}/blob/${s.commit}/${s.path}`;
  return s.lines ? `${base}#L${s.lines[0]}-L${s.lines[1]}` : base;
}
