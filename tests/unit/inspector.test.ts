import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import raw from '../../src/data/projects/finrag/checked_answer.json';
import { inspectorView, type CheckedAnswer } from '../../src/lib/finrag/inspector';
import { getClaim, formatClaim } from '../../src/lib/claims/registry';
import { readKeyPath } from '../../src/lib/claims/keypath';
import { lintMdx } from '../../scripts/lint-mdx-numbers';

const clone = (): CheckedAnswer => structuredClone(raw) as CheckedAnswer;

describe('inspectorView', () => {
  const view = inspectorView(clone());

  it('keeps the question and both answers, in order', () => {
    expect(view.question).toBe(raw.question);
    expect(view.sets.map((s) => s.kind)).toEqual(['offline', 'injected']);
    expect(view.sets[0].claims.map((c) => c.id)).toEqual([1, 2, 3]);
    expect(view.sets[1].claims.map((c) => c.id)).toEqual([1, 2, 3]);
  });

  it('labels each verdict in words and keeps each claim’s citation from the answer', () => {
    expect(view.sets[0].claims.map((c) => c.label)).toEqual(['Supported', 'Supported', 'Supported']);
    expect(view.sets[1].claims.map((c) => c.label)).toEqual(['Contradicted', 'Supported', 'Supported']);
    expect(view.sets[0].claims.map((c) => c.cite)).toEqual(['[2]', '[3]', '[3]']);
  });

  it('formats risk to two decimals and the source line from the evidence', () => {
    const changed = view.sets[1].claims[0];
    expect(changed.risk).toBe(0.818);
    expect(changed.riskDisplay).toBe('0.82');
    expect(view.sets[0].claims[0].riskDisplay).toBe('0.08');
    expect(changed.source).toEqual({ ticker: 'WMT', year: 'FY2025', section: 'Item 1', title: 'Business' });
    expect(view.sets[0].claims[1].source.section).toBe('Item 7');
  });

  it('marks the changed figure in the injected claim and the filing’s figure in its evidence', () => {
    const changed = view.sets[1].claims[0];
    expect(changed.changed).toEqual({ wrong: '$74.1 billion', filing: '$90.2 billion' });
    expect(changed.textParts?.figure).toBe('$74.1 billion');
    expect(changed.passageParts?.figure).toBe('$90.2 billion');
    // The untouched claims carry no marks.
    for (const c of [...view.sets[0].claims, ...view.sets[1].claims.slice(1)]) {
      expect(c.changed).toBeUndefined();
      expect(c.textParts).toBeUndefined();
    }
  });

  it('gives every claim a unique key per answer', () => {
    const keys = view.sets.flatMap((s) => s.claims.map((c) => c.key));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('refuses an unknown verdict', () => {
    const bad = clone();
    bad.claims[1].verdict = 'maybe';
    expect(() => inspectorView(bad)).toThrow(/verdict/);
  });

  it('refuses a claim that is not in its answer', () => {
    const bad = clone();
    bad.claims[2].text = 'Something the answer never said.';
    expect(() => inspectorView(bad)).toThrow(/not found/);
  });

  it('refuses an injected example whose changed claim is not contradicted', () => {
    const bad = clone();
    bad.injected.claims[0].verdict = 'supported';
    expect(() => inspectorView(bad)).toThrow(/contradicted/);
  });

  it('refuses a risk outside 0..1', () => {
    const bad = clone();
    bad.claims[0].risk = 1.4;
    expect(() => inspectorView(bad)).toThrow(/risk/);
  });
});

describe('FinRAG-Guard write-up claims', () => {
  it('index scale comes from the exported file’s provenance, and matches the copy in this repo', () => {
    for (const [id, key, display] of [
      ['finrag.index.chunks', 'provenance.index_meta.n_chunks', '13,247'],
      ['finrag.index.filings', 'provenance.index_meta.n_filings', '20'],
    ] as const) {
      const c = getClaim(id);
      expect(c.source).toMatchObject({
        kind: 'json',
        repo: 'yugvyas/FinRAG-Guard',
        path: 'docs/portfolio/checked_answer.json',
        commit: '2b0f2ac03c7fe6d70a790b76a6c9dad3ffa657d7',
        key,
      });
      expect(readKeyPath(raw, key)).toBe(c.value);
      expect(formatClaim(c)).toBe(display);
    }
  });

  it('benchmark F1 shows as 0.93 and the false-flag rate as 49%, both from the pinned checker report', () => {
    const f1 = getClaim('finrag.f1.benchmark');
    expect(formatClaim(f1)).toBe('0.93');
    const ff = getClaim('finrag.falseflags.real');
    expect(formatClaim(ff)).toBe('49%');
    for (const c of [f1, ff]) {
      expect(c.source).toMatchObject({
        kind: 'lines',
        path: 'eval/reports/checker_2026-12-18.md',
        commit: 'b51c9bae8a1be68d98de4cd1610ec2bfe9de4759',
      });
    }
  });

  it('retrieval Recall@6 with re-ranking shows as 0.92 from the retrieval report', () => {
    const c = getClaim('finrag.retrieval.recall6.rerank');
    expect(formatClaim(c)).toBe('0.92');
    expect(c.source).toMatchObject({ kind: 'lines', path: 'eval/reports/retrieval_2026-12-17.md' });
  });

  it('the write-up passes the number lint and never states a test count', () => {
    const mdx = readFileSync('src/content/work/finrag-guard.mdx', 'utf8');
    expect(lintMdx(mdx)).toEqual([]);
    expect(mdx).not.toMatch(/433/);
  });
});
