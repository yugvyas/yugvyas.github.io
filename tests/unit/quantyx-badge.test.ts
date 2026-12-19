import { describe, it, expect } from 'vitest';
import { badgeState, FRESH_FOR_MS } from '../../src/lib/live/quantyx';

// 04:00 UTC is 09:30 in India (UTC+5:30).
const RAN = '2026-12-18T04:00:00+00:00';
const ranMs = Date.parse(RAN);

describe('badgeState', () => {
  it('fresh: a run fetched this build reads "Live · ran HH:MM IST"', () => {
    const s = badgeState({ stale: false, generated_at: RAN }, new Date(ranMs + 2 * 3600_000));
    expect(s).toEqual({ stale: false, datetime: RAN, time: '09:30', text: 'Live · ran 09:30 IST' });
  });

  it('stale: a failed fetch (last-good data) reads "Last run D Mon YYYY"', () => {
    const s = badgeState({ stale: true, generated_at: RAN }, new Date(ranMs + 60_000));
    expect(s).toEqual({ stale: true, datetime: RAN, time: '18 Dec 2026', text: 'Last run 18 Dec 2026' });
  });

  it('uses the India date for a stale run (late evening UTC is the next day in India)', () => {
    const late = '2026-12-18T20:00:00+00:00';
    expect(badgeState({ stale: true, generated_at: late }, new Date(late)).text).toBe('Last run 19 Dec 2026');
  });

  it('threshold: a fetched run counts as live up to FRESH_FOR_MS old, and as stale after it', () => {
    expect(FRESH_FOR_MS).toBe(26 * 3600_000);
    expect(badgeState({ stale: false, generated_at: RAN }, new Date(ranMs + FRESH_FOR_MS)).stale).toBe(false);
    const old = badgeState({ stale: false, generated_at: RAN }, new Date(ranMs + FRESH_FOR_MS + 1));
    expect(old.stale).toBe(true);
    expect(old.text).toBe('Last run 18 Dec 2026');
  });
});
