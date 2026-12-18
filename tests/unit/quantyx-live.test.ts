import { describe, it, expect, beforeEach, vi } from 'vitest';
import lastGood from '../../src/data/live/quantyx.last-good.json';
import {
  getQuantyxLive,
  resetQuantyxLive,
  validateStats,
  quantyxClaims,
  registerQuantyxClaims,
  type QuantyxLive,
} from '../../src/lib/live/quantyx';
import { getClaim, formatClaim } from '../../src/lib/claims/registry';

const SHA = 'b'.repeat(40);
const stats = {
  companies: 3000,
  currently_open: 1500,
  days_of_history: 200,
  generated_at: '2027-01-02T04:00:00+00:00',
  run_date: '2027-01-02',
  skill_trend: [{ share: 0.5, skill: 'SQL', week: '2026-12-28' }],
  sources: 4,
  top_skills: [{ postings: 10, skill: 'Python' }],
  total_observations: 99999,
  unique_postings: 12345,
};

const json = (body: unknown, status = 200) =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

function fakeFetcher(statsRes: () => Response | Promise<Response>, commitRes?: () => Response) {
  const calls: string[] = [];
  const fn = (async (url: string | URL | Request) => {
    const u = String(url);
    calls.push(u);
    if (u.startsWith('https://api.github.com/')) return (commitRes ?? (() => json({ sha: SHA })))();
    return statsRes();
  }) as unknown as typeof fetch;
  return { fn, calls };
}

const noWrite = () => {
  throw new Error('must not write');
};

beforeEach(() => resetQuantyxLive());

describe('getQuantyxLive', () => {
  it('success: fresh values, commit set, stale false, requests built as specified', async () => {
    const { fn, calls } = fakeFetcher(() => json(stats));
    const live = await getQuantyxLive(fn, { writeLastGood: () => {} });
    expect(live.stale).toBe(false);
    expect(live.commit).toBe(SHA);
    expect(live.unique_postings).toBe(12345);
    expect(live.fetchedAt).toBe(stats.generated_at);
    expect(calls[0]).toBe('https://api.github.com/repos/yugvyas/quantyx/commits/main');
    expect(calls[1]).toBe(`https://raw.githubusercontent.com/yugvyas/quantyx/${SHA}/site/stats.json`);
  });

  it('success rewrites last-good only when writing is enabled', async () => {
    const writer = vi.fn();
    const { fn } = fakeFetcher(() => json(stats));
    const live = await getQuantyxLive(fn, { writeLastGood: writer });
    expect(writer).toHaveBeenCalledTimes(1);
    expect(writer.mock.calls[0][0]).toMatchObject({ commit: SHA, unique_postings: 12345 });
    expect(writer.mock.calls[0][0]).not.toHaveProperty('stale');
    expect(live.stale).toBe(false);
  });

  it('network error: last-good, stale, nothing written', async () => {
    const { fn } = fakeFetcher(() => {
      throw new TypeError('fetch failed');
    });
    const live = await getQuantyxLive(fn, { writeLastGood: noWrite });
    expect(live.stale).toBe(true);
    expect(live.commit).toBe(lastGood.commit);
    expect(live.unique_postings).toBe(lastGood.unique_postings);
  });

  it('commit API 404 (the real situation today): last-good, stale', async () => {
    const { fn, calls } = fakeFetcher(
      () => json(stats),
      () => json({ message: 'Not Found' }, 404),
    );
    const live = await getQuantyxLive(fn, { writeLastGood: noWrite });
    expect(live.stale).toBe(true);
    expect(live.commit).toBe(lastGood.commit);
    expect(calls).toHaveLength(1);
  });

  it('stats file 404: last-good, stale', async () => {
    const { fn } = fakeFetcher(() => json('404: Not Found', 404));
    const live = await getQuantyxLive(fn, { writeLastGood: noWrite });
    expect(live.stale).toBe(true);
    expect(live.commit).toBe(lastGood.commit);
  });

  it('malformed JSON: last-good, stale', async () => {
    const { fn } = fakeFetcher(() => json('{not json'));
    const live = await getQuantyxLive(fn, { writeLastGood: noWrite });
    expect(live.stale).toBe(true);
    expect(live.unique_postings).toBe(lastGood.unique_postings);
  });

  it('missing top_skills: last-good, stale', async () => {
    const { top_skills: _omit, ...rest } = stats;
    const { fn } = fakeFetcher(() => json(rest));
    const live = await getQuantyxLive(fn, { writeLastGood: noWrite });
    expect(live.stale).toBe(true);
    expect(live.commit).toBe(lastGood.commit);
  });

  it('timeout or abort: last-good, stale', async () => {
    const { fn } = fakeFetcher(() => {
      throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
    });
    const live = await getQuantyxLive(fn, { writeLastGood: noWrite });
    expect(live.stale).toBe(true);
  });

  it('passes an abort signal to every request', async () => {
    const signals: unknown[] = [];
    const fn = (async (url: string, init?: RequestInit) => {
      signals.push(init?.signal);
      return String(url).startsWith('https://api.github.com/') ? json({ sha: SHA }) : json(stats);
    }) as unknown as typeof fetch;
    await getQuantyxLive(fn, { writeLastGood: () => {} });
    expect(signals).toHaveLength(2);
    for (const s of signals) expect(s).toBeInstanceOf(AbortSignal);
  });

  it('rejects a commit that is not a 40-char sha', async () => {
    const { fn } = fakeFetcher(() => json(stats), () => json({ sha: 'main' }));
    const live = await getQuantyxLive(fn, { writeLastGood: noWrite });
    expect(live.stale).toBe(true);
  });

  it('memoises: many calls fetch once', async () => {
    const { fn, calls } = fakeFetcher(() => json(stats));
    const [a, b] = await Promise.all([
      getQuantyxLive(fn, { writeLastGood: () => {} }),
      getQuantyxLive(fn, { writeLastGood: () => {} }),
    ]);
    await getQuantyxLive(fn);
    expect(a).toBe(b);
    expect(calls).toHaveLength(2);
  });

  it('never writes under test by default', async () => {
    const { fn } = fakeFetcher(() => json(stats));
    const live = await getQuantyxLive(fn);
    expect(live.stale).toBe(false);
  });
});

describe('validateStats', () => {
  it('accepts the seeded last-good file', () => {
    expect(validateStats(lastGood)).toBe(true);
  });
  it.each([
    ['NaN number', { ...stats, companies: NaN }],
    ['string number', { ...stats, days_of_history: '5' }],
    ['bad run_date', { ...stats, run_date: '2027/01/02' }],
    ['empty top_skills', { ...stats, top_skills: [] }],
    ['bad top_skills item', { ...stats, top_skills: [{ skill: 'x', postings: 'a' }] }],
    ['bad skill_trend item', { ...stats, skill_trend: [{ week: 'w', skill: 's' }] }],
    ['null', null],
  ])('rejects %s', (_n, v) => {
    expect(validateStats(v)).toBe(false);
  });
});

describe('live claims', () => {
  const live: QuantyxLive = { ...stats, commit: SHA, stale: false, fetchedAt: stats.generated_at };

  it('produces three claims sourced at live.commit', () => {
    const cs = quantyxClaims(live);
    expect(cs.map((c) => c.id)).toEqual(['quantyx.postings', 'quantyx.companies', 'quantyx.days']);
    for (const c of cs) {
      expect(c.project).toBe('quantyx');
      expect(c.source).toMatchObject({
        kind: 'json',
        repo: 'yugvyas/quantyx',
        path: 'site/stats.json',
        commit: SHA,
      });
    }
    expect(cs.map((c) => c.value)).toEqual([12345, 3000, 200]);
  });

  it('registerQuantyxClaims is idempotent and makes getClaim work', async () => {
    const { fn } = fakeFetcher(() => json(stats));
    await getQuantyxLive(fn, { writeLastGood: () => {} });
    await registerQuantyxClaims();
    await registerQuantyxClaims();
    expect(formatClaim(getClaim('quantyx.postings'))).toBe('12,345');
    expect(formatClaim(getClaim('quantyx.days'))).toBe('200');
  });
});
