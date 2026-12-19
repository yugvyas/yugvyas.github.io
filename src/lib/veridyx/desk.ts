/**
 * The review desk's view of Veridyx's threshold study (`reports/threshold_capacity.json`) and its
 * deployed model (`artifacts/deployment.json`), both copied verbatim into
 * `src/data/projects/veridyx/`. Every number the desk shows is read from those files; this only
 * arranges them, derives false alarms for the desk sizes (the study stores flagged and caught,
 * not false alarms), and refuses files it cannot show honestly.
 */
import { formatValue } from '../claims/format.ts';

interface Outcome {
  threshold: number;
  flagged: number;
  caught: number;
  missed: number;
  precision: number;
  recall: number;
}

interface CapacityRow extends Outcome {
  capacity: number;
}

interface CostChoice extends Outcome {
  false_alarms: number;
  rationale: string;
  expected_cost: number;
}

export interface ThresholdStudy {
  costs: { false_negative: number; false_positive: number; ratio: number };
  n: number;
  n_fraud: number;
  chosen: { minimum_expected_cost: CostChoice; review_capacity: CostChoice };
  capacity_sweep: CapacityRow[];
  model: string;
  regime: string;
}

export interface Deployment {
  operating_threshold: number;
  review_capacity: number;
  test_metrics_at_operating_threshold: {
    precision: number;
    recall: number;
    true_positives: number;
    false_positives: number;
    false_negatives: number;
    n: number;
    n_positive: number;
  };
}

export interface DeskStop {
  /** Reviews a day, or null for the minimum-expected-cost stop. */
  capacity: number | null;
  /** "50 reviews a day" or "Minimum expected cost". */
  label: string;
  /** The short label under the track. */
  tick: string;
  threshold: number;
  flagged: number;
  caught: number;
  missed: number;
  falseAlarms: number;
  precision: number;
  recall: number;
  precisionDisplay: string;
  recallDisplay: string;
  /** The desk size the deployed model's cut-off was chosen for. */
  deployed: boolean;
  /** The slider's aria-valuetext. */
  valueText: string;
  /** What the live region says once the slider settles here. */
  announcement: string;
}

export interface DeskView {
  stops: DeskStop[];
  defaultIndex: number;
  /** Postings in the test fold, and how many of them are fake. */
  nTest: number;
  nFraud: number;
  /** A missed fake is assumed to cost this many times a false alarm. */
  costRatio: number;
  /** The deployed model's own result on the same test fold, at its own cut-off. */
  deployed: { capacity: number; threshold: number; caught: number; falseAlarms: number };
  /** The study's stop at the deployed desk size. */
  studyAtDeployed: DeskStop;
}

export const DEPLOYED_NOTE = 'the rule the deployed model uses';
export const MIN_COST_LABEL = 'Minimum expected cost';

// The study rounds precision and recall to four places.
const ROUNDING = 5e-5 + 1e-12;
const count = (n: number) => formatValue(n, 'intComma');
const pct = (x: number) => formatValue(x, 'pct0');

function toStop(row: Outcome, falseAlarms: number, capacity: number | null, nFraud: number, deployedCapacity: number): DeskStop {
  const label = capacity === null ? MIN_COST_LABEL : `${count(capacity)} reviews a day`;
  if (falseAlarms < 0) throw new Error(`${label}: ${row.caught} caught of ${row.flagged} flagged gives negative false alarms`);
  if (row.caught + row.missed !== nFraud) {
    throw new Error(`${label}: caught ${row.caught} + missed ${row.missed} is not the ${nFraud} fakes in the test fold`);
  }
  if (capacity !== null && row.flagged > capacity) throw new Error(`${label}: ${row.flagged} flagged overfills the desk`);
  if (row.flagged > 0 && Math.abs(row.precision - row.caught / row.flagged) > ROUNDING) {
    throw new Error(`${label}: precision ${row.precision} disagrees with ${row.caught} of ${row.flagged}`);
  }
  if (Math.abs(row.recall - row.caught / nFraud) > ROUNDING) {
    throw new Error(`${label}: recall ${row.recall} disagrees with ${row.caught} of ${nFraud}`);
  }

  const deployed = capacity === deployedCapacity;
  const precisionDisplay = pct(row.precision);
  const recallDisplay = pct(row.recall);
  const counts = `${count(row.flagged)} flagged, ${count(row.caught)} caught`;
  return {
    capacity,
    label,
    tick: capacity === null ? 'Min. cost' : count(capacity),
    threshold: row.threshold,
    flagged: row.flagged,
    caught: row.caught,
    missed: row.missed,
    falseAlarms,
    precision: row.precision,
    recall: row.recall,
    precisionDisplay,
    recallDisplay,
    deployed,
    valueText: `${label}: ${counts}`,
    announcement:
      `${label}${deployed ? `, ${DEPLOYED_NOTE}` : ''}: ${counts}, ${count(row.missed)} missed, ` +
      `${count(falseAlarms)} false alarms. Precision ${precisionDisplay}, recall ${recallDisplay}.`,
  };
}

export function deskView(study: ThresholdStudy, deployment: Deployment): DeskView {
  const nFraud = study.n_fraud;
  const m = deployment.test_metrics_at_operating_threshold;
  if (m.n !== study.n || m.n_positive !== nFraud) {
    throw new Error('The deployed model was measured on a different test fold from the threshold study');
  }

  const sweep = study.capacity_sweep;
  if (sweep.length === 0) throw new Error('The threshold study has no desk sizes');
  sweep.forEach((r, i) => {
    if (i > 0 && r.capacity <= sweep[i - 1].capacity) throw new Error('Desk sizes must rise');
  });

  const capacity = deployment.review_capacity;
  if (!sweep.some((r) => r.capacity === capacity)) {
    throw new Error(`The deployed desk size, ${capacity}, is not one of the study's`);
  }

  const cost = study.chosen.minimum_expected_cost;
  if (cost.false_alarms !== cost.flagged - cost.caught) {
    throw new Error(`${MIN_COST_LABEL}: false alarms ${cost.false_alarms} is not flagged minus caught`);
  }

  const stops = [
    ...sweep.map((r) => toStop(r, r.flagged - r.caught, r.capacity, nFraud, capacity)),
    toStop(cost, cost.false_alarms, null, nFraud, capacity),
  ];
  const defaultIndex = stops.findIndex((s) => s.deployed);
  const studyAtDeployed = stops[defaultIndex];

  // The page explains the deployed model's one-posting gap by where each cut-off was chosen: the
  // study on the test fold itself, the deployed model on validation. That reads true only while
  // the deployed cut-off is the higher one and catches no more.
  if (!(deployment.operating_threshold > studyAtDeployed.threshold && m.true_positives <= studyAtDeployed.caught)) {
    throw new Error('The deployed cut-off is not above the study’s; the note under the slider would be wrong');
  }

  return {
    stops,
    defaultIndex,
    nTest: study.n,
    nFraud,
    costRatio: study.costs.ratio,
    deployed: {
      capacity,
      threshold: deployment.operating_threshold,
      caught: m.true_positives,
      falseAlarms: m.false_positives,
    },
    studyAtDeployed,
  };
}
