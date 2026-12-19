// What the quantyx live strip says, for fresh and stale data alike.
import { formatISTDate } from '../ist';
import type { QuantyxLive } from '../live/quantyx';
import { RUN_WINDOW, type RunSuccess } from '../live/quantyx-runs';

export function stripView(live: QuantyxLive, runs: RunSuccess | null) {
  if (!/^[0-9a-f]{40}$/.test(live.commit)) throw new Error('quantyx commit must be a full SHA');
  const date = formatISTDate(new Date(live.generated_at));
  return {
    date,
    datetime: live.generated_at,
    commit: live.commit,
    short: live.commit.slice(0, 7),
    commitHref: `https://github.com/yugvyas/quantyx/commit/${live.commit}`,
    note: live.stale ? `Last updated ${date}; today’s numbers couldn’t be fetched.` : null,
    rate: runs ? { text: `${runs.success} of ${runs.total}`, window: `last ${Math.min(runs.total, RUN_WINDOW)} runs` } : null,
  };
}
