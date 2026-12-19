/** pct0/pct1 take a fraction (0.248 → 24.8%); pts1 takes a value already in percent (15.3 → 15.3%). */
export type Format = 'pct0' | 'pct1' | 'pts1' | 'dec2' | 'dec3' | 'int' | 'intComma';

export const PROJECT_SLUGS = ['finrag-guard', 'veridyx', 'pricexplain', 'quantyx', 'withyou'] as const;
export type ProjectSlug = (typeof PROJECT_SLUGS)[number];

export interface PublicSource {
  kind: 'json' | 'lines';
  repo: string;
  path: string;
  /** Full 40-character commit SHA. Links never point at a branch. */
  commit: string;
  /** Key path inside a JSON file, e.g. `rows[model=lightgbm,regime=portable].naive_pr_auc`. */
  key?: string;
  /** Inclusive line range for non-JSON sources. */
  lines?: [number, number];
}

export interface PrivateSource {
  kind: 'private';
  note: string;
}

export interface Claim {
  id: string;
  /** Full-precision number. The displayed string is derived from it, never typed. */
  value: number;
  num?: number;
  den?: number;
  format: Format;
  metric: string;
  unit: string;
  project: ProjectSlug;
  source: PublicSource | PrivateSource;
  note?: string;
}
