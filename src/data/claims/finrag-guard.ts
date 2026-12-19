import type { Claim, PublicSource } from '../../lib/claims/types';

const REPO = 'yugvyas/FinRAG-Guard';
// main, after the exact-figure tolerance fix: the commit the reports below were generated at.
const EVAL_COMMIT = 'b51c9bae8a1be68d98de4cd1610ec2bfe9de4759';
// The commit containing the exported checked answer (docs/portfolio/checked_answer.json).
const EXPORT_COMMIT = '2b0f2ac03c7fe6d70a790b76a6c9dad3ffa657d7';

// The JSON reports are gitignored in that repo, so the source is the committed Markdown report.
const report = (from: number, to = from): PublicSource => ({
  kind: 'lines',
  repo: REPO,
  path: 'eval/reports/checker_2026-12-18.md',
  commit: EVAL_COMMIT,
  lines: [from, to],
});

const retrieval = (from: number, to = from): PublicSource => ({
  kind: 'lines',
  repo: REPO,
  path: 'eval/reports/retrieval_2026-12-17.md',
  commit: EVAL_COMMIT,
  lines: [from, to],
});

// The index the exported answer was retrieved from, as recorded in the export's provenance.
const indexMeta = (key: string): PublicSource => ({
  kind: 'json',
  repo: REPO,
  path: 'docs/portfolio/checked_answer.json',
  commit: EXPORT_COMMIT,
  key: `provenance.index_meta.${key}`,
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
  {
    id: 'finrag.f1.benchmark',
    value: 0.932,
    format: 'dec2',
    metric: 'Hallucination detector F1, synthetic benchmark',
    unit: 'F1',
    project: 'finrag-guard',
    source: report(14),
    note: 'Default detector (numeric + NLI + citation) on the held-out test companies of the synthetic benchmark.',
  },
  {
    id: 'finrag.benchmark.claims',
    value: 1216,
    format: 'intComma',
    metric: 'Synthetic benchmark claims on held-out test companies',
    unit: 'claims',
    project: 'finrag-guard',
    source: report(3),
  },
  {
    id: 'finrag.real.claims',
    value: 241,
    format: 'int',
    metric: 'Hand-labelled real LLM claims, held-out test set',
    unit: 'claims',
    project: 'finrag-guard',
    source: report(86),
  },
  {
    id: 'finrag.real.hallucinated',
    value: 51,
    format: 'int',
    metric: 'Real LLM hallucinations in the hand-labelled test set',
    unit: 'claims',
    project: 'finrag-guard',
    source: report(90),
  },
  {
    id: 'finrag.falseflags.real',
    value: 93 / 190,
    num: 93,
    den: 190,
    format: 'pct0',
    metric: 'Correct real claims flagged by mistake',
    unit: 'share of correct claims',
    project: 'finrag-guard',
    source: report(90, 96),
    note: 'Line 90 states 49%; line 96 gives the split of the 190 correct claims: 97 supported, 82 unverifiable, 11 contradicted (93 flagged).',
  },
  {
    id: 'finrag.retrieval.questions',
    value: 50,
    format: 'int',
    metric: 'Hand-written retrieval evaluation questions',
    unit: 'questions',
    project: 'finrag-guard',
    source: retrieval(3),
  },
  {
    id: 'finrag.retrieval.recall6.hybrid',
    value: 0.86,
    format: 'dec2',
    metric: 'Retrieval Recall@6',
    unit: 'Recall@6',
    project: 'finrag-guard',
    source: retrieval(9),
    note: 'Hybrid BM25 + dense retrieval with reciprocal rank fusion, no re-ranking.',
  },
  {
    id: 'finrag.retrieval.recall6.rerank',
    value: 0.92,
    format: 'dec2',
    metric: 'Retrieval Recall@6',
    unit: 'Recall@6',
    project: 'finrag-guard',
    source: retrieval(10),
    note: 'Hybrid retrieval followed by a cross-encoder re-ranker.',
  },
  {
    id: 'finrag.index.chunks',
    value: 13247,
    format: 'intComma',
    metric: 'Chunks in the search index',
    unit: 'chunks',
    project: 'finrag-guard',
    source: indexMeta('n_chunks'),
  },
  {
    id: 'finrag.index.filings',
    value: 20,
    format: 'int',
    metric: 'SEC 10-K filings in the search index',
    unit: 'filings',
    project: 'finrag-guard',
    source: indexMeta('n_filings'),
  },
];
