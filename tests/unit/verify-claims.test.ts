import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readKeyPath } from '../../src/lib/claims/keypath';
import { verifyClaim, localFetcher, remoteUrl } from '../../scripts/verify-claims';
import type { Claim, PublicSource } from '../../src/lib/claims/types';

const fixture = readFileSync(new URL('../fixtures/leakage_inflation.json', import.meta.url), 'utf8');
const KEY = 'rows[model=lightgbm,regime=portable].naive_pr_auc';

const src: PublicSource = {
  kind: 'json',
  repo: 'yugvyas/veridyx',
  path: 'reports/leakage_inflation.json',
  commit: 'a'.repeat(40),
  key: KEY,
};
const claim = (over: Partial<Claim> = {}): Claim => ({
  id: 't',
  value: 0.8444917967860828,
  format: 'dec2',
  metric: 'm',
  unit: 'u',
  project: 'veridyx',
  source: src,
  ...over,
});
const fetchFixture = async () => fixture;

describe('readKeyPath', () => {
  const obj = JSON.parse(fixture);
  it('resolves a selector path', () => {
    expect(readKeyPath(obj, 'rows[model=lightgbm,regime=portable].grouped_pr_auc')).toBe(
      0.7726604357383474,
    );
  });
  it('resolves dot paths and numeric indexes', () => {
    expect(readKeyPath({ a: { b: [5, 6] } }, 'a.b[1]')).toBe(6);
  });
  it('throws naming the path when nothing matches', () => {
    expect(() => readKeyPath(obj, 'rows[model=nope].naive_pr_auc')).toThrow(
      /Key path not found: rows\[model=nope\]\.naive_pr_auc/,
    );
    expect(() => readKeyPath(obj, 'rows[model=lightgbm,regime=portable].zzz')).toThrow(
      /Key path not found/,
    );
  });
  it('throws "ambiguous" when a selector matches several elements', () => {
    expect(() => readKeyPath(obj, 'rows[model=lightgbm].naive_pr_auc')).toThrow(/ambiguous/);
  });
  it('compares selector values as strings', () => {
    expect(readKeyPath({ r: [{ n: 3, v: 7 }] }, 'r[n=3].v')).toBe(7);
  });
  it('requires a finite number', () => {
    expect(() => readKeyPath({ a: 'x' }, 'a')).toThrow(/not a finite number/);
    expect(() => readKeyPath({ a: null }, 'a')).toThrow(/not a finite number/);
    expect(() => readKeyPath({ a: { b: 1 } }, 'a')).toThrow(/not a finite number/);
  });
});

describe('verifyClaim', () => {
  it('passes when the value matches', async () => {
    expect(await verifyClaim(claim(), fetchFixture)).toMatchObject({ id: 't', status: 'ok' });
  });
  it('detects a 1e-6 mismatch', async () => {
    const r = await verifyClaim(claim({ value: 0.8444917967860828 + 1e-6 }), fetchFixture);
    expect(r.status).toBe('mismatch');
    expect(r.actual).toBe(0.8444917967860828);
  });
  it('tolerates differences up to 1e-9', async () => {
    const r = await verifyClaim(claim({ value: 0.8444917967860828 + 1e-10 }), fetchFixture);
    expect(r.status).toBe('ok');
  });
  it('compares value for num/den claims', async () => {
    const c = claim({ value: 0.5, num: 1, den: 2 });
    expect((await verifyClaim(c, async () => JSON.stringify({ rows: [{ model: 'lightgbm', regime: 'portable', naive_pr_auc: 0.5 }] }))).status).toBe('ok');
  });
  it('reports a missing key as error', async () => {
    const r = await verifyClaim(
      claim({ source: { ...src, key: 'rows[model=x].naive_pr_auc' } }),
      fetchFixture,
    );
    expect(r.status).toBe('error');
    expect(r.error).toMatch(/Key path not found/);
  });
  it('reports fetch failures and bad JSON as error', async () => {
    const boom = await verifyClaim(claim(), async () => {
      throw new Error('HTTP 404');
    });
    expect(boom).toMatchObject({ status: 'error', error: 'HTTP 404' });
    const bad = await verifyClaim(claim(), async () => 'not json');
    expect(bad.status).toBe('error');
  });
  it('marks lines claims manual without fetching', async () => {
    let called = false;
    const r = await verifyClaim(
      claim({ source: { ...src, kind: 'lines', key: undefined, lines: [1, 2] } }),
      async () => {
        called = true;
        return '';
      },
    );
    expect(r.status).toBe('manual');
    expect(called).toBe(false);
  });
  it('skips private claims', async () => {
    const r = await verifyClaim(claim({ source: { kind: 'private', note: 'n' } }), fetchFixture);
    expect(r.status).toBe('skipped');
  });
});

describe('fetchers', () => {
  it('builds the raw.githubusercontent URL', () => {
    expect(remoteUrl(src)).toBe(
      `https://raw.githubusercontent.com/yugvyas/veridyx/${'a'.repeat(40)}/reports/leakage_inflation.json`,
    );
  });
  it('matches local repo keys case-insensitively and errors on unknown repos', async () => {
    const calls: string[][] = [];
    const f = localFetcher({ 'yugvyas/Veridyx': '/x/v' }, (args) => {
      calls.push(args);
      return 'out';
    });
    expect(await f(src)).toBe('out');
    expect(calls[0]).toEqual(['-C', '/x/v', 'show', `${'a'.repeat(40)}:reports/leakage_inflation.json`]);
    await expect(f({ ...src, repo: 'yugvyas/other' })).rejects.toThrow(/No local path/);
  });
});
