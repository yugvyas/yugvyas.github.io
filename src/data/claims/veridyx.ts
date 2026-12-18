import type { Claim, PublicSource } from '../../lib/claims/types';

const file = (key: string): PublicSource => ({
  kind: 'json',
  repo: 'yugvyas/veridyx',
  path: 'reports/leakage_inflation.json',
  commit: 'ca92da825ba556075fd2ac273a5b0257e3bbe1e9',
  key: `rows[model=lightgbm,regime=portable].${key}`,
});

const metric = 'PR-AUC, LightGBM (portable features)';
const unit = 'PR-AUC';

export const veridyxClaims: Claim[] = [
  {
    id: 'veridyx.prauc.naive',
    value: 0.8444917967860828,
    format: 'dec2',
    metric,
    unit,
    project: 'veridyx',
    source: file('naive_pr_auc'),
    note: 'Random split.',
  },
  {
    id: 'veridyx.prauc.grouped',
    value: 0.7726604357383474,
    format: 'dec2',
    metric,
    unit,
    project: 'veridyx',
    source: file('grouped_pr_auc'),
    note: 'Leak-free grouped split.',
  },
];
