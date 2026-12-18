import type { Claim, PublicSource } from '../../lib/claims/types';

// On the portfolio-export branch of that repo; pushed separately.
const file = (key: string): PublicSource => ({
  kind: 'json',
  repo: 'yugvyas/priceXplain',
  path: 'reports/portfolio/deal_finder_summary.json',
  commit: 'e11234cfa6826e4b0f21a3c593a4b14edd752d06',
  key,
});

const metric = 'Underpriced listings ("deals")';
const unit = 'listings';

export const pricexplainClaims: Claim[] = [
  {
    id: 'pricexplain.deals.all',
    value: 2158,
    format: 'intComma',
    metric,
    unit,
    project: 'pricexplain',
    source: file('deals'),
    note: 'Before flagging likely data errors.',
  },
  {
    id: 'pricexplain.deals.credible',
    value: 1587,
    format: 'intComma',
    metric,
    unit,
    project: 'pricexplain',
    source: file('credible'),
    note: 'After flagging likely data errors.',
  },
];
