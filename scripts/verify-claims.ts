import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Claim, PublicSource } from '../src/lib/claims/types.ts';
import { readKeyPath } from '../src/lib/claims/keypath.ts';
import { allClaims } from '../src/lib/claims/registry.ts';
import { sourceUrl } from '../src/lib/claims/format.ts';

export type Fetcher = (src: PublicSource) => Promise<string>;

export interface Result {
  id: string;
  status: 'ok' | 'mismatch' | 'manual' | 'error' | 'skipped';
  expected?: number;
  actual?: number;
  error?: string;
}

const TOLERANCE = 1e-9;

export async function verifyClaim(c: Claim, fetchText: Fetcher): Promise<Result> {
  const s = c.source;
  if (s.kind === 'private') return { id: c.id, status: 'skipped' };
  if (s.kind === 'lines') return { id: c.id, status: 'manual' };
  try {
    const actual = readKeyPath(JSON.parse(await fetchText(s)), s.key ?? '');
    return Math.abs(actual - c.value) <= TOLERANCE
      ? { id: c.id, status: 'ok', expected: c.value, actual }
      : { id: c.id, status: 'mismatch', expected: c.value, actual };
  } catch (e) {
    return { id: c.id, status: 'error', error: e instanceof Error ? e.message : String(e) };
  }
}

export function remoteUrl(s: PublicSource): string {
  return `https://raw.githubusercontent.com/${s.repo}/${s.commit}/${s.path}`;
}

export function remoteFetcher(timeoutMs = 15_000): Fetcher {
  return async (s) => {
    const res = await fetch(remoteUrl(s), { signal: AbortSignal.timeout(timeoutMs) });
    if (res.status !== 200) throw new Error(`HTTP ${res.status} for ${remoteUrl(s)}`);
    return res.text();
  };
}

type Git = (args: string[]) => string;
const git: Git = (args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });

/** Repo keys match case-insensitively: GitHub repo names are. */
export function localFetcher(repos: Record<string, string>, run: Git = git): Fetcher {
  const byLower = new Map(Object.entries(repos).map(([k, v]) => [k.toLowerCase(), v]));
  return async (s) => {
    const dir = byLower.get(s.repo.toLowerCase());
    if (!dir) throw new Error(`No local path for ${s.repo} in scripts/repos.local.json`);
    return run(['-C', dir, 'show', `${s.commit}:${s.path}`]);
  };
}

export async function runAll(claims: Claim[], fetchText: Fetcher): Promise<{ lines: string[]; code: number }> {
  const out: string[] = [];
  const manual: string[] = [];
  const skipped: string[] = [];
  let bad = 0;
  for (const c of claims) {
    const r = await verifyClaim(c, fetchText);
    if (r.status === 'ok') out.push(`ok  ${r.id}`);
    else if (r.status === 'mismatch') {
      bad++;
      out.push(`MISMATCH ${r.id} expected ${r.expected} actual ${r.actual}`);
    } else if (r.status === 'error') {
      bad++;
      out.push(`ERROR ${r.id}: ${r.error}`);
    } else if (r.status === 'manual' && c.source.kind === 'lines') {
      manual.push(`  ${c.id} ${sourceUrl(c.source)}`);
    } else skipped.push(`  ${c.id} skipped (private)`);
  }
  out.push('manual:', ...(manual.length ? manual : ['  none']));
  if (skipped.length) out.push(...skipped);
  return { lines: out, code: bad ? 1 : 0 };
}

async function main(): Promise<number> {
  const local = process.argv.includes('--local');
  let fetchText: Fetcher;
  if (local) {
    const file = join(fileURLToPath(import.meta.url), '..', 'repos.local.json');
    fetchText = localFetcher(JSON.parse(readFileSync(file, 'utf8')));
  } else {
    fetchText = remoteFetcher();
  }
  const { lines, code } = await runAll(allClaims(), fetchText);
  console.log(lines.join('\n'));
  return code;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = await main();
}
