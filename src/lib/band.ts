/**
 * The navy band's claim card (spec §7.2 item 4). Everything it shows is read from
 * FinRAG-Guard's exported `band_example.json`; no figure is typed into the page.
 */
import { formatValue } from './claims/format.ts';

export interface BandExample {
  injected: boolean;
  company: string;
  fiscal_year: number;
  sentence: string;
  wrong_value: string;
  filing_value: string;
  verdict: string;
  risk: number;
  evidence: { section: string; section_title: string; passage: string };
}

export interface Split {
  before: string;
  figure: string;
  after: string;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Splits `text` around the one place `value` appears as a whole number, taking in a
 * leading "$" and a trailing scale word ("$74.1 billion"). Throws if it is missing or repeated.
 */
export function splitAtFigure(text: string, value: string): Split {
  const re = new RegExp(
    `(?<![\\d.])\\$?${escape(value)}(?![\\d])(?:\\s(?:thousand|million|billion|trillion)\\b)?`,
    'g',
  );
  const hits = [...text.matchAll(re)];
  if (hits.length === 0) throw new Error(`Figure ${value} not found in: ${text}`);
  if (hits.length > 1) throw new Error(`Figure ${value} appears more than once in: ${text}`);
  const { index } = hits[0];
  const figure = hits[0][0];
  return { before: text.slice(0, index), figure, after: text.slice(index + figure.length) };
}

export interface BandCard {
  company: string;
  filing: string;
  section: string;
  /** The injected sentence, split around the wrong figure. */
  sentence: Split;
  /** The filing's passage, split around its real figure and cut at the end of that clause. */
  evidence: Split & { truncated: boolean };
  risk: number;
  riskDisplay: string;
}

export function bandCard(raw: BandExample): BandCard {
  if (raw.injected !== true) {
    throw new Error('band_example.json: the card is labelled as an injected test, so injected must be true');
  }
  if (raw.verdict !== 'contradicted') {
    throw new Error(`band_example.json: the card shows the contradicted stamp but the verdict is "${raw.verdict}"`);
  }
  if (!(raw.risk >= 0 && raw.risk <= 1)) {
    throw new Error(`band_example.json: risk must be between 0 and 1, got ${raw.risk}`);
  }

  const evidence = splitAtFigure(raw.evidence.passage, raw.filing_value);
  const clauseEnd = evidence.after.search(/[,;.]/);
  const after = clauseEnd === -1 ? evidence.after : evidence.after.slice(0, clauseEnd);

  return {
    company: raw.company,
    filing: `FY${raw.fiscal_year} 10-K`,
    section: `Item ${raw.evidence.section}, ${raw.evidence.section_title}`,
    sentence: splitAtFigure(raw.sentence, raw.wrong_value),
    evidence: { ...evidence, after, truncated: after.length < evidence.after.length },
    risk: raw.risk,
    riskDisplay: formatValue(raw.risk, 'dec2'),
  };
}
