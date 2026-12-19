import { describe, it, expect } from 'vitest';
import {
  formatClaim,
  sourceUrl,
  getClaim,
  registerLiveClaims,
  assertPair,
  assertPrivateAllowed,
  validateClaims,
  allClaims,
} from '../../src/lib/claims/registry';
import type { Claim, PublicSource } from '../../src/lib/claims/types';

const pub: PublicSource = {
  kind: 'json',
  repo: 'yugvyas/veridyx',
  path: 'reports/x.json',
  commit: 'a'.repeat(40),
  key: 'k',
};

function claim(over: Partial<Claim>): Claim {
  return {
    id: 't',
    value: 1,
    format: 'int',
    metric: 'm',
    unit: 'u',
    project: 'veridyx',
    source: pub,
    ...over,
  };
}

describe('formatClaim', () => {
  it('formats a fraction as a whole percent from the full value', () => {
    expect(formatClaim(claim({ value: 39 / 51, format: 'pct0' }))).toBe('76%');
  });
  it('formats two decimals', () => {
    expect(formatClaim(claim({ value: 0.8444917967860828, format: 'dec2' }))).toBe('0.84');
    expect(formatClaim(claim({ value: 0.7726604357383474, format: 'dec2' }))).toBe('0.77');
  });
  it('adds thousands separators', () => {
    expect(formatClaim(claim({ value: 2158, format: 'intComma' }))).toBe('2,158');
  });
  it('rounds half away from zero', () => {
    expect(formatClaim(claim({ value: 0.125, format: 'dec2' }))).toBe('0.13');
    expect(formatClaim(claim({ value: -0.125, format: 'dec2' }))).toBe('-0.13');
    expect(formatClaim(claim({ value: 2.5, format: 'int' }))).toBe('3');
  });
});

describe('sourceUrl', () => {
  it('pins to the commit and adds a line anchor for line sources', () => {
    expect(sourceUrl({ ...pub, kind: 'lines', lines: [14, 14] })).toBe(
      `https://github.com/yugvyas/veridyx/blob/${'a'.repeat(40)}/reports/x.json#L14-L14`,
    );
    expect(sourceUrl(pub)).toBe(
      `https://github.com/yugvyas/veridyx/blob/${'a'.repeat(40)}/reports/x.json`,
    );
  });
});

describe('getClaim', () => {
  it('throws for an unknown id', () => {
    expect(() => getClaim('nope')).toThrow('Unknown claim: nope');
  });
  it('finds the home-page claims', () => {
    expect(formatClaim(getClaim('finrag.recall.benchmark'))).toBe('91%');
    expect(formatClaim(getClaim('finrag.recall.real'))).toBe('76%');
    expect(formatClaim(getClaim('veridyx.prauc.naive'))).toBe('0.84');
    expect(formatClaim(getClaim('veridyx.prauc.grouped'))).toBe('0.77');
    expect(formatClaim(getClaim('pricexplain.deals.all'))).toBe('2,158');
    expect(formatClaim(getClaim('pricexplain.deals.credible'))).toBe('1,587');
  });
  it('finds live claims registered later', () => {
    registerLiveClaims([claim({ id: 'live.test', value: 5 })]);
    expect(getClaim('live.test').value).toBe(5);
  });
});

describe('assertPair', () => {
  it('passes when metric and unit match', () => {
    expect(() => assertPair(claim({}), claim({}))).not.toThrow();
  });
  it('throws on metric mismatch', () => {
    expect(() => assertPair(claim({}), claim({ metric: 'other' }))).toThrow(/metric/);
  });
  it('throws on unit mismatch', () => {
    expect(() => assertPair(claim({}), claim({ unit: 'other' }))).toThrow(/unit/);
  });
});

describe('assertPrivateAllowed', () => {
  const priv = claim({ source: { kind: 'private', note: 'private repo' } });
  it('throws for a private claim on the home page', () => {
    expect(() => assertPrivateAllowed(priv, '/')).toThrow(/private/i);
  });
  it('allows private claims on /work/withyou and /about', () => {
    expect(() => assertPrivateAllowed(priv, '/work/withyou')).not.toThrow();
    expect(() => assertPrivateAllowed(priv, '/about')).not.toThrow();
  });
  it('never restricts public claims', () => {
    expect(() => assertPrivateAllowed(claim({}), '/')).not.toThrow();
  });
});

describe('validateClaims', () => {
  it('rejects num/den that disagree with value', () => {
    expect(() => validateClaims([claim({ value: 0.5, num: 1, den: 3 })])).toThrow(/num\/den/);
  });
  it('accepts matching num/den', () => {
    expect(() => validateClaims([claim({ value: 39 / 51, num: 39, den: 51 })])).not.toThrow();
  });
  it('rejects duplicate ids', () => {
    expect(() => validateClaims([claim({}), claim({})])).toThrow(/Duplicate/);
  });
  it('rejects public sources without a full commit SHA', () => {
    expect(() =>
      validateClaims([claim({ source: { ...pub, commit: 'abc1234' } })]),
    ).toThrow(/commit/);
  });
  it('requires a key for json and lines for lines', () => {
    expect(() => validateClaims([claim({ source: { ...pub, key: undefined } })])).toThrow(/key/);
    expect(() =>
      validateClaims([claim({ source: { ...pub, kind: 'lines', key: undefined } })]),
    ).toThrow(/lines/);
  });
});

describe('formatClaim decimal ties', () => {
  it('rounds decimal ties away from zero as written in decimal', () => {
    expect(formatClaim(claim({ value: 0.145, format: 'pct0' }))).toBe('15%');
    expect(formatClaim(claim({ value: 1.005, format: 'dec2' }))).toBe('1.01');
    expect(formatClaim(claim({ value: -1.005, format: 'dec2' }))).toBe('-1.01');
  });
  it('never prints negative zero', () => {
    expect(formatClaim(claim({ value: -0.2, format: 'int' }))).toBe('0');
    expect(formatClaim(claim({ value: -0.001, format: 'dec2' }))).toBe('0.00');
    expect(formatClaim(claim({ value: -0.001, format: 'pct0' }))).toBe('0%');
    expect(formatClaim(claim({ value: -0.2, format: 'intComma' }))).toBe('0');
  });
  it('formats three decimals', () => {
    expect(formatClaim(claim({ value: 0.7137995563569381, format: 'dec3' }))).toBe('0.714');
    expect(formatClaim(claim({ value: 0.9675, format: 'dec3' }))).toBe('0.968');
  });
  it('formats a value already in percent with one decimal', () => {
    expect(formatClaim(claim({ value: 15.323247559893522, format: 'pts1' }))).toBe('15.3%');
    expect(formatClaim(claim({ value: 22.7715686900877, format: 'pts1' }))).toBe('22.8%');
    expect(formatClaim(claim({ value: 10, format: 'pts1' }))).toBe('10.0%');
    expect(formatClaim(claim({ value: -0.01, format: 'pts1' }))).toBe('0.0%');
  });
  it('keeps the home display strings', () => {
    expect(formatClaim(claim({ value: 0.91, format: 'pct0' }))).toBe('91%');
    expect(formatClaim(claim({ value: 1587, format: 'intComma' }))).toBe('1,587');
  });
});

describe('registerLiveClaims atomicity', () => {
  it('rejects a collision with a static claim and inserts nothing', () => {
    const staticId = allClaims().find((c) => c.id !== 'zz-live-ok-1')!.id;
    expect(() =>
      registerLiveClaims([claim({ id: 'zz-live-ok-1' }), claim({ id: staticId })]),
    ).toThrow(/Duplicate claim id/);
    expect(() => getClaim('zz-live-ok-1')).toThrow(/Unknown claim/);
  });
  it('rejects a collision with an already-registered live claim and inserts nothing', () => {
    registerLiveClaims([claim({ id: 'zz-live-a' })]);
    expect(() =>
      registerLiveClaims([claim({ id: 'zz-live-b' }), claim({ id: 'zz-live-a', value: 9 })]),
    ).toThrow(/Duplicate claim id/);
    expect(() => getClaim('zz-live-b')).toThrow(/Unknown claim/);
    expect(getClaim('zz-live-a').value).toBe(1);
  });
});
