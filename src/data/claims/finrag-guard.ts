import type { Claim, PublicSource } from '../../lib/claims/types';

// The JSON reports are gitignored in that repo, so the source is the committed Markdown report.
const report = (line: number): PublicSource => ({
  kind: 'lines',
  repo: 'yugvyas/FinRAG-Guard',
  path: 'eval/reports/checker_2026-12-18.md',
  commit: 'b51c9bae8a1be68d98de4cd1610ec2bfe9de4759',
  lines: [line, line],
});

const metric = 'Share of errors caught';
const unit = 'share of errors';

export const finragClaims: Claim[] = [
  {
    id: 'finrag.recall.benchmark',
    value: 0.909,
    format: 'pct0',
    metric,
    unit,
    project: 'finrag-guard',
    source: report(14),
    note: 'Default detector recall on the synthetic benchmark (planted errors).',
  },
  {
    id: 'finrag.recall.real',
    value: 39 / 51,
    num: 39,
    den: 51,
    format: 'pct0',
    metric,
    unit,
    project: 'finrag-guard',
    source: report(90),
    note: 'Caught 39 of 51 real LLM hallucinations.',
  },
];
