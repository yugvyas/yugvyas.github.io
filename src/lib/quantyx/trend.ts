// Geometry and words for the quantyx skills chart (SkillTrend.astro). Pure, so it is unit-tested.
import { formatISTDate } from '../ist';

export interface TrendFile {
  source: {
    repo: string;
    commit: string;
    path: string;
    key: string;
    command: string;
    generated_at: string;
    run_date: string;
  };
  skill_trend: { week: string; skill: string; share: number }[];
}

export interface Series {
  skill: string;
  /** "SQL 22%": the direct label at the line's end. */
  label: string;
  first: number;
  last: number;
  path: string;
  points: [number, number][];
  labelY: number;
}

// The SVG stretches to its box (preserveAspectRatio none) and its labels are HTML, positioned in
// percent of this frame, so the vertical spacing below is in the same units at every width.
export const W = 600;
export const H = 300;
const PAD = { top: 12, right: 0, bottom: 12, left: 0 };
const LABEL_GAP = 22;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const day = (iso: string) => formatISTDate(new Date(`${iso}T12:00:00+05:30`));

export function trendView(file: TrendFile) {
  if (!/^[0-9a-f]{40}$/.test(file.source.commit)) throw new Error('Trend source must be pinned to a full SHA');
  const weeks = [...new Set(file.skill_trend.map((r) => r.week))].sort();
  const skills = [...new Set(file.skill_trend.map((r) => r.skill))];
  const max = Math.ceil(Math.max(...file.skill_trend.map((r) => r.share)) * 10) / 10;
  const x = (i: number) => PAD.left + (i * (W - PAD.left - PAD.right)) / (weeks.length - 1);
  const y = (s: number) => PAD.top + (1 - s / max) * (H - PAD.top - PAD.bottom);

  const series: Series[] = skills
    .map((skill) => {
      const shares = weeks.map((w) => file.skill_trend.find((r) => r.week === w && r.skill === skill)?.share ?? 0);
      const points = shares.map((s, i): [number, number] => [+x(i).toFixed(1), +y(s).toFixed(1)]);
      return {
        skill,
        label: `${skill} ${pct(shares.at(-1)!)}`,
        first: shares[0],
        last: shares.at(-1)!,
        points,
        path: points.map(([px, py], i) => `${i ? 'L' : 'M'}${px} ${py}`).join(' '),
        labelY: points.at(-1)![1],
      };
    })
    .sort((a, b) => b.last - a.last);

  // Push labels apart, top to bottom, so none overlap.
  for (let i = 1; i < series.length; i++) {
    series[i].labelY = Math.max(series[i].labelY, series[i - 1].labelY + LABEL_GAP);
  }

  const ticks = [0, max / 2, max].map((t) => ({ y: +y(t).toFixed(1), text: pct(t) }));
  const firstWeek = day(weeks[0]);
  const lastWeek = day(weeks.at(-1)!);
  const top = series[0];
  const fell = [...series].sort((a, b) => a.last - a.first - (b.last - b.first))[0];
  const summary =
    `Share of open postings naming each skill, week by week, from ${firstWeek} to ${lastWeek}. ` +
    `${top.skill} stays the most asked-for, in ${pct(top.first)} then ${pct(top.last)} of postings. ` +
    `${fell.skill} falls the most, from ${pct(fell.first)} to ${pct(fell.last)}. ` +
    series.map((s) => `${s.skill}: ${pct(s.first)} to ${pct(s.last)}`).join('; ') +
    '.';

  return {
    weeks,
    series,
    ticks,
    summary,
    firstWeek,
    lastWeek,
    labelGap: LABEL_GAP,
    /** Percent from the top of the frame, for HTML positioning. */
    pctY: (yy: number) => +((yy / H) * 100).toFixed(2),
    axis: { x0: PAD.left, x1: W - PAD.right, yBottom: H - PAD.bottom },
  };
}
