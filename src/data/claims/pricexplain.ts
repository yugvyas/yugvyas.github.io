import type { Claim, PublicSource } from '../../lib/claims/types';

const REPO = 'yugvyas/priceXplain';
// portfolio-export at "record the export commit that contains the script". On a local branch of
// that repo until it is pushed; every file below is committed there.
const COMMIT = 'e11234cfa6826e4b0f21a3c593a4b14edd752d06';
// main at "Fix target leakage and train on log price": the earlier synthetic-data model, whose
// docs record the leaky and the fixed R². Pushed.
const LEAK_COMMIT = '2e718e9d1469ad98810496af0456da34d5c1d4a0';

const json = (path: string, key: string): PublicSource => ({ kind: 'json', repo: REPO, path, commit: COMMIT, key });
const lines = (path: string, at: number, commit = COMMIT): PublicSource => ({
  kind: 'lines',
  repo: REPO,
  path,
  commit,
  lines: [at, at],
});

const deals = (key: string) => json('reports/portfolio/deal_finder_summary.json', key);
const models = (key: string) => json('models/artifacts/model_comparison.json', key);
const modelling = (at: number) => lines('docs/ML_MODELING.md', at);
const pipeline = (at: number) => lines('docs/DATA_PIPELINE.md', at);

const metric = 'Underpriced listings ("deals")';
const unit = 'listings';
const project = 'pricexplain';

export const pricexplainClaims: Claim[] = [
  {
    id: 'pricexplain.deals.all',
    value: 2158,
    format: 'intComma',
    metric,
    unit,
    project,
    source: deals('deals'),
    note: 'Before flagging likely data errors.',
  },
  {
    id: 'pricexplain.deals.credible',
    value: 1587,
    format: 'intComma',
    metric,
    unit,
    project,
    source: deals('credible'),
    note: 'After flagging likely data errors.',
  },
  {
    id: 'pricexplain.deals.verify',
    value: 571,
    format: 'int',
    metric: 'Deals flagged "verify listing" as likely data errors',
    unit,
    project,
    source: deals('verify_flagged'),
  },
  {
    id: 'pricexplain.deals.threshold',
    value: 25,
    format: 'int',
    metric: 'Gap below the fair price at which a listing counts as a deal',
    unit: 'percent',
    project,
    source: deals('threshold_pct'),
  },
  {
    id: 'pricexplain.deals.verify_gap',
    value: 50,
    format: 'int',
    metric: 'Gap at which a deal is flagged "verify listing"',
    unit: 'percent',
    project,
    source: deals('verify_gap_pct'),
  },
  {
    id: 'pricexplain.deals.median_gap',
    value: 40.3,
    format: 'pts1',
    metric: 'Median gap below the fair price among deals',
    unit: 'percent',
    project,
    source: deals('median_gap_pct'),
  },
  {
    id: 'pricexplain.mdape',
    value: 15.323247559893522,
    format: 'pts1',
    metric: 'Typical error (median absolute % error), XGBoost, test set',
    unit: 'percent of asking price',
    project,
    source: models('xgboost.median_ape'),
    note: 'Real listings, test set of 2,875.',
  },
  {
    id: 'pricexplain.mdape.linear',
    value: 22.7715686900877,
    format: 'pts1',
    metric: 'Typical error (median absolute % error), linear regression, test set',
    unit: 'percent of asking price',
    project,
    source: models('linear_regression.median_ape'),
  },
  {
    id: 'pricexplain.r2log',
    value: 0.7137995563569381,
    format: 'dec3',
    metric: 'R² on log price, XGBoost, test set, real listings',
    unit: 'R²',
    project,
    source: models('xgboost.r2_log'),
  },
  {
    id: 'pricexplain.test.listings',
    value: 2875,
    format: 'intComma',
    metric: 'Listings in the test set',
    unit,
    project,
    source: modelling(30),
  },
  {
    id: 'pricexplain.mdape.city.low',
    value: 0.1,
    format: 'pct1',
    metric: 'Typical error by city, out-of-fold: lowest (Hyderabad)',
    unit: 'percent of asking price',
    project,
    source: modelling(54),
  },
  {
    id: 'pricexplain.mdape.city.high',
    value: 0.191,
    format: 'pct1',
    metric: 'Typical error by city, out-of-fold: highest (Bangalore)',
    unit: 'percent of asking price',
    project,
    source: modelling(57),
  },
  {
    id: 'pricexplain.data.raw',
    value: 32963,
    format: 'intComma',
    metric: 'Listings in the source dataset, six cities',
    unit,
    project,
    source: pipeline(43),
  },
  {
    id: 'pricexplain.data.kept_cities',
    value: 15935,
    format: 'intComma',
    metric: 'Listings left after removing duplicates and excluding Mumbai and Kolkata',
    unit,
    project,
    source: pipeline(61),
  },
  {
    id: 'pricexplain.data.kolkata_corr',
    value: 0.17,
    format: 'dec2',
    metric: 'Correlation of log price with log area, Kolkata',
    unit: 'correlation',
    project,
    source: pipeline(57),
    note: 'Approximate: the doc writes ~0.17.',
  },
  {
    id: 'pricexplain.data.outliers',
    value: 1347,
    format: 'intComma',
    metric: 'Listings removed as price-per-sqft outliers against their locality',
    unit,
    project,
    source: pipeline(68),
  },
  {
    id: 'pricexplain.data.listings',
    value: 14372,
    format: 'intComma',
    metric: 'Listings the model is trained and scored on',
    unit,
    project,
    source: pipeline(75),
  },
  {
    id: 'pricexplain.data.localities',
    value: 1027,
    format: 'intComma',
    metric: 'Localities in the cleaned data',
    unit: 'localities',
    project,
    source: pipeline(75),
  },
  // The leakage story, on the earlier synthetic data, R² on price in rupees. A different dataset
  // and a different metric from pricexplain.r2log: never shown as one change.
  {
    id: 'pricexplain.leak.r2.before',
    value: 0.967,
    format: 'dec3',
    metric: 'R² on price in rupees, XGBoost, test set, earlier synthetic data',
    unit: 'R²',
    project,
    source: lines('docs/ML_MODELING.md', 42, LEAK_COMMIT),
    note: 'With the leaked inputs.',
  },
  {
    id: 'pricexplain.leak.r2.after',
    value: 0.931,
    format: 'dec3',
    metric: 'R² on price in rupees, XGBoost, test set, earlier synthetic data',
    unit: 'R²',
    project,
    source: lines('docs/ML_MODELING.md', 35, LEAK_COMMIT),
    note: 'After removing the leaked inputs.',
  },
];
