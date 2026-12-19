import { describe, it, expect } from 'vitest';
import trendFile from '../../src/data/projects/quantyx/skill_trend.json';
import lastGood from '../../src/data/live/quantyx.last-good.json';
import { trendView, type TrendFile } from '../../src/lib/quantyx/trend';
import { stripView } from '../../src/lib/quantyx/strip';
import { runSuccess, fetchRunSuccess } from '../../src/lib/live/quantyx-runs';
import type { QuantyxLive } from '../../src/lib/live/quantyx';

const file = trendFile as TrendFile;

describe('trendView', () => {
  const v = trendView(file);
  it('draws one line per skill, about five, each labelled directly', () => {
    expect(v.series.length).toBe(5);
    for (const s of v.series) {
      expect(s.label).toMatch(/^[A-Za-z ]+ \d+%$/);
      expect(s.path.startsWith('M')).toBe(true);
      expect(s.points.length).toBe(v.weeks.length);
    }
  });
  it('orders series by last share, highest first, with labels that do not overlap', () => {
    const last = v.series.map((s) => s.last);
    expect([...last].sort((a, b) => b - a)).toEqual(last);
    const ys = v.series.map((s) => s.labelY);
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(v.labelGap - 1e-9);
  });
  it('states the takeaway in words with the first and last weeks', () => {
    expect(v.summary).toContain('Machine Learning');
    expect(v.summary).toContain('SQL');
    expect(v.summary).toMatch(/3 Aug 2026/);
    expect(v.summary).toMatch(/14 Dec 2026/);
  });
  it('rejects a source not pinned to a full SHA', () => {
    expect(() => trendView({ ...file, source: { ...file.source, commit: 'f6ef8ee' } })).toThrow(/SHA/);
  });
});

const live = (over: Partial<QuantyxLive>): QuantyxLive =>
  ({ ...(lastGood as unknown as QuantyxLive), stale: true, ...over }) as QuantyxLive;

describe('stripView', () => {
  it('stale: shows the last run date, a plain note and the pinned commit', () => {
    const s = stripView(live({ stale: true }), null, new Date('2026-12-19T06:00:00Z'));
    expect(s.date).toBe('18 Dec 2026');
    expect(s.note).toBe('Roles, companies and days are from 18 Dec 2026; today’s numbers couldn’t be fetched.');
    expect(s.commitHref).toBe(
      'https://github.com/yugvyas/quantyx/commit/f6ef8eea1910ad30a2ef819c31cedfc1056dd93a',
    );
    expect(s.rate).toBeNull();
  });
  it('fresh: no note, links the fetched commit, shows the run rate with its window', () => {
    const sha = 'a'.repeat(40);
    const s = stripView(live({ stale: false, commit: sha, generated_at: '2027-01-02T03:00:00+00:00' }), {
      success: 29,
      total: 30,
    }, new Date('2027-01-02T06:00:00Z'));
    expect(s.note).toBeNull();
    expect(s.date).toBe('2 Jan 2027');
    expect(s.commitHref).toContain(sha);
    expect(s.rate).toEqual({ text: '29 of the last 30 runs succeeded', asOf: 'as of 2 Jan 2027' });
  });
});

describe('run success', () => {
  it('counts completed runs only', () => {
    expect(
      runSuccess([
        { status: 'completed', conclusion: 'success' },
        { status: 'completed', conclusion: 'failure' },
        { status: 'in_progress', conclusion: null },
      ]),
    ).toEqual({ success: 1, total: 2 });
    expect(runSuccess([])).toBeNull();
  });
  it('returns null when the API fails, never throws', async () => {
    const bad = (async () => new Response('no', { status: 500 })) as unknown as typeof fetch;
    expect(await fetchRunSuccess(bad)).toBeNull();
    const boom = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    expect(await fetchRunSuccess(boom)).toBeNull();
  });
  it('reads workflow_runs from the API', async () => {
    const ok = (async () =>
      new Response(JSON.stringify({ workflow_runs: [{ status: 'completed', conclusion: 'success' }] }))) as unknown as typeof fetch;
    expect(await fetchRunSuccess(ok)).toEqual({ success: 1, total: 1 });
  });
});

describe('stale strip with a live run rate', () => {
  it('dates the rate by the build, separately from the stale figures', () => {
    const s = stripView(live({ stale: true }), { success: 30, total: 30 }, new Date('2026-12-19T06:00:00Z'));
    expect(s.note).toContain('from 18 Dec 2026');
    expect(s.rate).toEqual({ text: '30 of the last 30 runs succeeded', asOf: 'as of 19 Dec 2026' });
  });
});
