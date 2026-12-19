/**
 * The claim inspector's view of FinRAG-Guard's exported checked answer
 * (`src/data/projects/finrag/checked_answer.json`, copied verbatim). Everything the inspector
 * shows is read from that file; this only arranges it and refuses a file it cannot show honestly.
 */
import { splitAtFigure, type Split } from '../band.ts';
import { formatValue } from '../claims/format.ts';

export type Verdict = 'supported' | 'contradicted' | 'unverifiable';

const LABELS: Record<Verdict, string> = {
  supported: 'Supported',
  contradicted: 'Contradicted',
  unverifiable: 'Unverifiable',
};

interface RawEvidence {
  chunk_id: string;
  ticker: string;
  fiscal_year: number;
  section: string;
  section_title: string;
  passage: string;
}

interface RawClaim {
  id: number;
  text: string;
  verdict: string;
  risk: number;
  evidence: RawEvidence;
}

export interface CheckedAnswer {
  provenance: { command: string; commit: string; date: string };
  question: string;
  answer: string;
  claims: RawClaim[];
  injected: {
    answer: string;
    kind: string;
    wrong_value: string;
    filing_value: string;
    changed_claim_id: number;
    claims: RawClaim[];
  };
}

export interface InspectorClaim {
  /** Unique across both answers, e.g. "injected-1". */
  key: string;
  id: number;
  text: string;
  /** The citation markers that follow the claim in the answer, e.g. "[2]". */
  cite: string;
  verdict: Verdict;
  label: string;
  risk: number;
  riskDisplay: string;
  passage: string;
  source: { ticker: string; year: string; section: string; title: string };
  /** Only on the claim changed on purpose: the wrong figure and the filing's figure. */
  changed?: { wrong: string; filing: string };
  /** The claim's text split around the wrong figure (changed claim only). */
  textParts?: Split;
  /** The evidence passage split around the filing's figure (changed claim only). */
  passageParts?: Split;
}

export interface InspectorSet {
  kind: 'offline' | 'injected';
  label: string;
  claims: InspectorClaim[];
}

export interface InspectorView {
  question: string;
  sets: [InspectorSet, InspectorSet];
}

export const SET_LABELS = {
  // The answer is from the offline backend, which quotes the filing: not an LLM's answer.
  offline: 'Offline answer',
  injected: 'Injected test: one figure changed on purpose',
} as const;

const isVerdict = (v: string): v is Verdict => v in LABELS;

/** The citation markers after each claim, read from the answer in order. */
function citations(answer: string, claims: RawClaim[]): string[] {
  let at = 0;
  const stems = claims.map((c) => {
    const stem = c.text.replace(/\.$/, '');
    const i = answer.indexOf(stem, at);
    if (i < 0) throw new Error(`Claim ${c.id} not found in its answer, in order: ${c.text}`);
    at = i + stem.length;
    return at;
  });
  return stems.map((end, k) => {
    const next = k + 1 < claims.length ? answer.indexOf(claims[k + 1].text.replace(/\.$/, ''), end) : answer.length;
    const between = answer.slice(end, next);
    if (!/^(?:\s*\[\d+\])*\s*\.?\s*$/.test(between)) {
      throw new Error(`Unexpected text after claim ${claims[k].id}: ${between}`);
    }
    return (between.match(/\[\d+\]/g) ?? []).join(' ');
  });
}

function toClaim(kind: InspectorSet['kind'], c: RawClaim, cite: string): InspectorClaim {
  if (!isVerdict(c.verdict)) throw new Error(`Claim ${c.id}: unknown verdict "${c.verdict}"`);
  if (!(c.risk >= 0 && c.risk <= 1)) throw new Error(`Claim ${c.id}: risk ${c.risk} is outside 0..1`);
  const e = c.evidence;
  return {
    key: `${kind}-${c.id}`,
    id: c.id,
    text: c.text,
    cite,
    verdict: c.verdict,
    label: LABELS[c.verdict],
    risk: c.risk,
    riskDisplay: formatValue(c.risk, 'dec2'),
    passage: e.passage,
    source: { ticker: e.ticker, year: `FY${e.fiscal_year}`, section: `Item ${e.section}`, title: e.section_title },
  };
}

function toSet(kind: InspectorSet['kind'], answer: string, raw: RawClaim[]): InspectorSet {
  const cites = citations(answer, raw);
  return { kind, label: SET_LABELS[kind], claims: raw.map((c, i) => toClaim(kind, c, cites[i])) };
}

export function inspectorView(raw: CheckedAnswer): InspectorView {
  const offline = toSet('offline', raw.answer, raw.claims);
  const injected = toSet('injected', raw.injected.answer, raw.injected.claims);

  const inj = raw.injected;
  const changed = injected.claims.find((c) => c.id === inj.changed_claim_id);
  if (!changed) throw new Error(`Injected example: no claim ${inj.changed_claim_id}`);
  if (changed.verdict !== 'contradicted') {
    throw new Error('Injected example: the changed claim must be contradicted to be shown as caught');
  }
  changed.textParts = splitAtFigure(changed.text, inj.wrong_value);
  changed.passageParts = splitAtFigure(changed.passage, inj.filing_value);
  changed.changed = { wrong: changed.textParts.figure, filing: changed.passageParts.figure };

  return { question: raw.question, sets: [offline, injected] };
}
