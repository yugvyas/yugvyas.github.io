import type { Claim } from './types';
import { finragClaims } from '../../data/claims/finrag-guard.ts';
import { veridyxClaims } from '../../data/claims/veridyx.ts';
import { pricexplainClaims } from '../../data/claims/pricexplain.ts';
import { quantyxStaticClaims } from '../../data/claims/quantyx.ts';

export { formatClaim, sourceUrl } from './format.ts';

const PRIVATE_ALLOWED_PAGES = ['/work/withyou', '/about'];

/** Load-time checks. A bad entry fails the build, not the reader. */
export function validateClaims(claims: Claim[]): void {
  const seen = new Set<string>();
  for (const c of claims) {
    if (seen.has(c.id)) throw new Error(`Duplicate claim id: ${c.id}`);
    seen.add(c.id);

    if (c.num !== undefined || c.den !== undefined) {
      if (c.num === undefined || c.den === undefined || c.den === 0) {
        throw new Error(`Claim ${c.id}: num and den must both be set, den non-zero`);
      }
      if (Math.abs(c.value - c.num / c.den) > 1e-12) {
        throw new Error(`Claim ${c.id}: value ${c.value} does not equal num/den ${c.num}/${c.den}`);
      }
    }

    const s = c.source;
    if (s.kind === 'private') {
      if (!s.note.trim()) throw new Error(`Claim ${c.id}: private source needs a note`);
      continue;
    }
    if (!/^[0-9a-f]{40}$/.test(s.commit)) {
      throw new Error(`Claim ${c.id}: source commit must be a full 40-character SHA`);
    }
    if (!s.repo || !s.path) throw new Error(`Claim ${c.id}: source needs repo and path`);
    if (s.kind === 'json' && !s.key) throw new Error(`Claim ${c.id}: json source needs a key`);
    if (s.kind === 'lines' && !s.lines) {
      throw new Error(`Claim ${c.id}: lines source needs a lines range`);
    }
  }
}

const staticClaims: Claim[] = [...finragClaims, ...veridyxClaims, ...pricexplainClaims, ...quantyxStaticClaims];
validateClaims(staticClaims);

const staticMap = new Map(staticClaims.map((c) => [c.id, c]));
const liveMap = new Map<string, Claim>();

/**
 * Adds build-time fetched claims (Task 9). Consulted after the static registry.
 * The whole batch is validated first; on any error nothing is inserted.
 */
export function registerLiveClaims(claims: Claim[]): void {
  validateClaims(claims);
  for (const c of claims) {
    if (staticMap.has(c.id) || liveMap.has(c.id)) throw new Error(`Duplicate claim id: ${c.id}`);
  }
  for (const c of claims) liveMap.set(c.id, c);
}

/** Static claims followed by any registered live claims. */
export function allClaims(): Claim[] {
  return [...staticMap.values(), ...liveMap.values()];
}

export function getClaim(id: string): Claim {
  const c = staticMap.get(id) ?? liveMap.get(id);
  if (!c) throw new Error(`Unknown claim: ${id}`);
  return c;
}

export function assertPair(before: Claim, after: Claim): void {
  if (before.metric !== after.metric) {
    throw new Error(
      `Claims ${before.id} and ${after.id} differ in metric: "${before.metric}" vs "${after.metric}"`,
    );
  }
  if (before.unit !== after.unit) {
    throw new Error(
      `Claims ${before.id} and ${after.id} differ in unit: "${before.unit}" vs "${after.unit}"`,
    );
  }
}

export function assertPrivateAllowed(c: Claim, page: string): void {
  if (c.source.kind !== 'private') return;
  const path = page.length > 1 ? page.replace(/\/$/, '') : page;
  if (!PRIVATE_ALLOWED_PAGES.includes(path)) {
    throw new Error(`Private claim ${c.id} may not appear on ${page}`);
  }
}
