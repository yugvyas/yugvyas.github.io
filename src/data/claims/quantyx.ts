import type { Claim, PublicSource } from '../../lib/claims/types';

const REPO = 'yugvyas/quantyx';
// main at "docs: refresh pipeline statistics" (2026-12-18). Pushed.
const COMMIT = '8e375cd39a889f930dfe786b83059d3edbc2f710';
const lines = (path: string, from: number, to = from): PublicSource => ({
  kind: 'lines',
  repo: REPO,
  path,
  commit: COMMIT,
  lines: [from, to],
});
const project = 'quantyx';

// The live numbers (postings, companies, days) are registered at build time by
// src/lib/live/quantyx.ts. These are fixed facts about the code.
export const quantyxStaticClaims: Claim[] = [
  {
    id: 'quantyx.skills',
    value: 109,
    format: 'int',
    metric: 'Skills in the regex dictionary',
    unit: 'skills',
    project,
    source: lines('dbt/seeds/skills_dictionary.csv', 2, 110),
    note: 'One row per skill, after the header.',
  },
  {
    id: 'quantyx.dbt_tests',
    value: 41,
    format: 'int',
    metric: 'dbt data tests',
    unit: 'tests',
    project,
    source: lines('README.md', 88),
  },
  {
    id: 'quantyx.pytest',
    value: 126,
    format: 'int',
    metric: 'pytest tests, none touching the network',
    unit: 'tests',
    project,
    source: lines('README.md', 149),
  },
];
