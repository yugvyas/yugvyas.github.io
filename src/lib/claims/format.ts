import type { Claim, PublicSource } from './types';

/** Round half away from zero at `digits` decimal places. */
function roundHalfAway(x: number, digits: number): number {
  const f = 10 ** digits;
  return (Math.sign(x) * Math.round(Math.abs(x) * f)) / f;
}

export function formatClaim(c: Claim): string {
  switch (c.format) {
    case 'pct0':
      return `${roundHalfAway(c.value * 100, 0)}%`;
    case 'dec2':
      return roundHalfAway(c.value, 2).toFixed(2);
    case 'int':
      return String(roundHalfAway(c.value, 0));
    case 'intComma':
      return roundHalfAway(c.value, 0).toLocaleString('en-US');
  }
}

export function sourceUrl(s: PublicSource): string {
  const base = `https://github.com/${s.repo}/blob/${s.commit}/${s.path}`;
  return s.lines ? `${base}#L${s.lines[0]}-L${s.lines[1]}` : base;
}
