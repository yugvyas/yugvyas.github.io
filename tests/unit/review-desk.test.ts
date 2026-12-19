import { describe, it, expect } from 'vitest';
import study from '../../src/data/projects/veridyx/threshold_capacity.json';
import deployment from '../../src/data/projects/veridyx/deployment.json';
import leakage from '../../src/data/projects/veridyx/leakage_inflation.json';
import duplicates from '../../src/data/projects/veridyx/duplicate_leakage.json';
import { deskView, type Deployment, type ThresholdStudy } from '../../src/lib/veridyx/desk';
import { getClaim, formatClaim } from '../../src/lib/claims/registry';
import { readKeyPath } from '../../src/lib/claims/keypath';
import { formatValue } from '../../src/lib/claims/format';

const s = (): ThresholdStudy => structuredClone(study) as ThresholdStudy;
const d = (): Deployment => structuredClone(deployment) as Deployment;

describe('deskView', () => {
  const view = deskView(s(), d());

  it('has seven stops: the six desk sizes, then the minimum expected cost', () => {
    expect(view.stops.map((x) => x.capacity)).toEqual([10, 25, 50, 100, 200, 500, null]);
    expect(view.stops.map((x) => x.tick)).toEqual(['10', '25', '50', '100', '200', '500', 'Min. cost']);
    expect(view.stops[6].label).toBe('Minimum expected cost');
    expect(view.stops[2].label).toBe('50 reviews a day');
  });

  it('derives false alarms as flagged minus caught for the desk sizes', () => {
    expect(view.stops.map((x) => x.falseAlarms)).toEqual([0, 0, 0, 17, 95, 381, 671]);
    for (const x of view.stops) expect(x.caught + x.missed).toBe(133);
  });

  it('at 50 a day: 34 flagged, 34 caught, 0 false alarms, precision 100%', () => {
    const x = view.stops[2];
    expect([x.flagged, x.caught, x.missed, x.falseAlarms]).toEqual([34, 34, 99, 0]);
    expect(x.precisionDisplay).toBe('100%');
    expect(x.recallDisplay).toBe('26%');
  });

  it('at the minimum expected cost: 801 flagged at 16% precision', () => {
    const x = view.stops[6];
    expect([x.flagged, x.caught, x.missed, x.falseAlarms]).toEqual([801, 130, 3, 671]);
    expect(x.precisionDisplay).toBe('16%');
    expect(x.recallDisplay).toBe('98%');
  });

  it('marks 50 a day as the deployed rule and starts there', () => {
    expect(view.stops.filter((x) => x.deployed).map((x) => x.capacity)).toEqual([50]);
    expect(view.defaultIndex).toBe(2);
  });

  it('writes the value text and the longer announcement', () => {
    expect(view.stops[2].valueText).toBe('50 reviews a day: 34 flagged, 34 caught');
    expect(view.stops[6].valueText).toBe('Minimum expected cost: 801 flagged, 130 caught');
    expect(view.stops[2].announcement).toBe(
      '50 reviews a day, the rule the deployed model uses: 34 flagged, 34 caught, 99 missed, 0 false alarms. Precision 100%, recall 26%.',
    );
  });

  it('reads the deployed result and the cost framing from the files', () => {
    expect(view.costRatio).toBe(200);
    expect(view.nTest).toBe(2554);
    expect(view.nFraud).toBe(133);
    expect(view.deployed).toMatchObject({ caught: 33, falseAlarms: 0, capacity: 50 });
    expect(view.studyAtDeployed.caught).toBe(34);
  });

  it('refuses a desk stop with more caught than flagged', () => {
    const bad = s();
    bad.capacity_sweep[1].caught = 30;
    bad.capacity_sweep[1].missed = 103;
    expect(() => deskView(bad, d())).toThrow(/false alarms/);
  });

  it('refuses counts that do not add up to the fakes in the test fold', () => {
    const bad = s();
    bad.capacity_sweep[0].missed = 1;
    expect(() => deskView(bad, d())).toThrow(/133/);
  });

  it('refuses a precision that disagrees with the counts', () => {
    const bad = s();
    bad.capacity_sweep[3].precision = 0.9;
    expect(() => deskView(bad, d())).toThrow(/precision/);
  });

  it('refuses a deployment measured on a different test fold, or at a desk size not in the study', () => {
    const other = d();
    other.test_metrics_at_operating_threshold.n = 2000;
    expect(() => deskView(s(), other)).toThrow(/test fold/);
    const size = d();
    size.review_capacity = 60;
    expect(() => deskView(s(), size)).toThrow(/60/);
  });

  it('refuses the explanation of the one-posting gap when the deployed cut-off is not the higher one', () => {
    const low = d();
    low.operating_threshold = 0.5;
    expect(() => deskView(s(), low)).toThrow(/cut-off/);
  });
});

describe('Veridyx claims', () => {
  it('formats recall to one decimal: 24.8%', () => {
    expect(formatValue(0.24812030075187969, 'pct1')).toBe('24.8%');
    expect(formatValue(0.4677, 'pct1')).toBe('46.8%');
    expect(formatValue(1, 'pct1')).toBe('100.0%');
    expect(formatValue(0.00049, 'pct1')).toBe('0.0%');
  });

  it('the deployed result: 33 caught, 0 false alarms, 100% precision, 24.8% recall', () => {
    expect(formatClaim(getClaim('veridyx.deployed.caught'))).toBe('33');
    expect(formatClaim(getClaim('veridyx.deployed.false_alarms'))).toBe('0');
    expect(formatClaim(getClaim('veridyx.deployed.precision'))).toBe('100%');
    expect(formatClaim(getClaim('veridyx.deployed.recall'))).toBe('24.8%');
    expect(formatClaim(getClaim('veridyx.deployed.fakes'))).toBe('133');
  });

  // The copied files are the ones the claims point at: each claim reads the same value from them.
  const copies: Record<string, unknown> = {
    'artifacts/deployment.json': deployment,
    'reports/threshold_capacity.json': study,
    'reports/leakage_inflation.json': leakage,
    'reports/duplicate_leakage.json': duplicates,
  };
  it('every Veridyx claim on a copied file matches the copy', () => {
    let checked = 0;
    for (const id of [
      'veridyx.deployed.caught',
      'veridyx.deployed.false_alarms',
      'veridyx.deployed.precision',
      'veridyx.deployed.recall',
      'veridyx.deployed.fakes',
      'veridyx.prauc.naive',
      'veridyx.prauc.grouped',
      'veridyx.dup.fraud_share',
      'veridyx.cost.ratio',
      'veridyx.mincost.flagged',
      'veridyx.mincost.precision',
    ]) {
      const c = getClaim(id);
      if (c.source.kind !== 'json') throw new Error(`${id} is not a json claim`);
      expect(c.source.commit).toBe('ca92da825ba556075fd2ac273a5b0257e3bbe1e9');
      const copy = copies[c.source.path];
      expect(copy, `${id}: ${c.source.path} is not copied`).toBeDefined();
      expect(readKeyPath(copy, c.source.key!)).toBe(c.value);
      checked++;
    }
    expect(checked).toBe(11);
  });
});
