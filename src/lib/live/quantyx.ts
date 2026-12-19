import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import lastGoodJson from '../../data/live/quantyx.last-good.json';
import { registerLiveClaims } from '../claims/registry.ts';
import { formatIST, formatISTDate } from '../ist';
import type { Claim, PublicSource } from '../claims/types';

export interface SkillCount {
  skill: string;
  postings: number;
}
export interface SkillTrendPoint {
  week: string;
  skill: string;
  share: number;
}
/** Shape of quantyx `site/stats.json`. */
export interface Stats {
  companies: number;
  currently_open: number;
  days_of_history: number;
  generated_at: string;
  run_date: string;
  skill_trend: SkillTrendPoint[];
  sources: number;
  top_skills: SkillCount[];
  total_observations: number;
  unique_postings: number;
}
export type QuantyxLive = Stats & { commit: string; stale: boolean; fetchedAt: string };

export interface LiveOptions {
  /** Persists fresh data as the new last-good. Default writes the file in production builds only. */
  writeLastGood?: (data: Stats & { commit: string; fetchedAt: string }) => void;
}

const REPO = 'yugvyas/quantyx';
const STATS_PATH = 'site/stats.json';
const LAST_GOOD_FILE = 'src/data/live/quantyx.last-good.json';
const TIMEOUT_MS = 10_000;

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function validateStats(v: unknown): v is Stats {
  if (!isObj(v)) return false;
  for (const k of [
    'companies',
    'currently_open',
    'days_of_history',
    'sources',
    'total_observations',
    'unique_postings',
  ]) {
    if (!isNum(v[k])) return false;
  }
  if (!isStr(v.generated_at)) return false;
  if (!isStr(v.run_date) || !/^\d{4}-\d{2}-\d{2}$/.test(v.run_date)) return false;
  const top = v.top_skills;
  if (
    !Array.isArray(top) ||
    top.length === 0 ||
    !top.every((t) => isObj(t) && isStr(t.skill) && isNum(t.postings))
  ) {
    return false;
  }
  const trend = v.skill_trend;
  return (
    Array.isArray(trend) &&
    trend.every((t) => isObj(t) && isStr(t.week) && isStr(t.skill) && isNum(t.share))
  );
}

const lastGood = lastGoodJson as unknown as Stats & { commit: string; fetchedAt: string };

function writeLastGoodFile(data: Stats & { commit: string; fetchedAt: string }): void {
  const dest = join(process.cwd(), LAST_GOOD_FILE);
  const tmp = `${dest}.${process.pid}.tmp`;
  mkdirSync(join(dest, '..'), { recursive: true });
  writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  renameSync(tmp, dest);
}

const isProdBuild = (): boolean =>
  Boolean((import.meta as { env?: { PROD?: boolean } }).env?.PROD) ||
  process.env.NODE_ENV === 'production';

async function fetchFresh(
  fetcher: typeof fetch,
): Promise<Stats & { commit: string; fetchedAt: string }> {
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const c = await fetcher(`https://api.github.com/repos/${REPO}/commits/main`, {
    headers,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!c.ok) throw new Error(`commit lookup HTTP ${c.status}`);
  const sha = ((await c.json()) as { sha?: unknown }).sha;
  if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/.test(sha)) throw new Error('bad commit sha');

  const r = await fetcher(`https://raw.githubusercontent.com/${REPO}/${sha}/${STATS_PATH}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!r.ok) throw new Error(`stats HTTP ${r.status}`);
  const body: unknown = JSON.parse(await r.text());
  if (!validateStats(body)) throw new Error('stats schema mismatch');
  return { ...body, commit: sha, fetchedAt: body.generated_at };
}

let memo: Promise<QuantyxLive> | undefined;

/** Fetched once per build. On any failure, returns last-good with `stale: true`. */
export function getQuantyxLive(
  fetcher: typeof fetch = fetch,
  opts: LiveOptions = {},
): Promise<QuantyxLive> {
  memo ??= (async () => {
    try {
      const fresh = await fetchFresh(fetcher);
      const write = opts.writeLastGood ?? (isProdBuild() ? writeLastGoodFile : undefined);
      try {
        write?.(fresh);
      } catch (e) {
        console.warn(`[quantyx] could not update last-good: ${(e as Error).message}`);
      }
      return { ...fresh, stale: false };
    } catch (e) {
      console.warn(
        `[quantyx] live fetch failed (${(e as Error).message}); using last-good from ${lastGood.fetchedAt}`,
      );
      return { ...lastGood, stale: true };
    }
  })();
  return memo;
}

/** Test hook: forget the memoised result. */
export function resetQuantyxLive(): void {
  memo = undefined;
}

/** The ids quantyxClaims registers, known before the build fetches anything. */
export const QUANTYX_CLAIM_IDS = ['quantyx.postings', 'quantyx.companies', 'quantyx.days'] as const;

export function quantyxClaims(live: QuantyxLive): Claim[] {
  const source = (key: string): PublicSource => ({
    kind: 'json',
    repo: REPO,
    path: STATS_PATH,
    commit: live.commit,
    key,
  });
  return [
    {
      id: 'quantyx.postings',
      value: live.unique_postings,
      format: 'intComma',
      metric: 'Unique job postings tracked',
      unit: 'postings',
      project: 'quantyx',
      source: source('unique_postings'),
    },
    {
      id: 'quantyx.companies',
      value: live.companies,
      format: 'intComma',
      metric: 'Companies tracked',
      unit: 'companies',
      project: 'quantyx',
      source: source('companies'),
    },
    {
      id: 'quantyx.days',
      value: live.days_of_history,
      format: 'int',
      metric: 'Days of history',
      unit: 'days',
      project: 'quantyx',
      source: source('days_of_history'),
    },
  ];
}

let registered: Promise<QuantyxLive> | undefined;

/** Fetches (memoised) and registers the live claims once per build. */
export function registerQuantyxClaims(): Promise<QuantyxLive> {
  registered ??= getQuantyxLive().then((live) => {
    registerLiveClaims(quantyxClaims(live));
    return live;
  });
  return registered;
}

/**
 * How long after its run quantyx's numbers may still be called live. quantyx runs daily;
 * two hours of slack covers a late cron before "Live · ran HH:MM IST" would mean yesterday.
 */
export const FRESH_FOR_MS = 26 * 3600_000;

export interface BadgeState {
  stale: boolean;
  /** The run time, for <time datetime>. */
  datetime: string;
  /** "HH:MM" (IST) when live, else the India date, e.g. "18 Dec 2026". */
  time: string;
  /** The badge's lead text as read: "Live · ran 09:30 IST" or "Last run 18 Dec 2026". */
  text: string;
}

/** Live only if this build fetched the stats and the run is under FRESH_FOR_MS old at `now`. */
export function badgeState(live: Pick<QuantyxLive, 'stale' | 'generated_at'>, now: Date): BadgeState {
  const ran = new Date(live.generated_at);
  const stale = live.stale || now.getTime() - ran.getTime() > FRESH_FOR_MS;
  const time = stale ? formatISTDate(ran) : formatIST(ran);
  return {
    stale,
    datetime: live.generated_at,
    time,
    text: stale ? `Last run ${time}` : `Live · ran ${time} IST`,
  };
}
