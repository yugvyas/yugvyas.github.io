import { describe, it, expect } from 'vitest';
import { workSchema } from '../../src/lib/work/schema';
import { provenance } from '../../src/lib/provenance';
import { QUANTYX_CLAIM_IDS, quantyxClaims, type QuantyxLive } from '../../src/lib/live/quantyx';

const valid = {
  title: 'FinRAG-Guard',
  slug: 'finrag-guard',
  oneLine: 'Answers questions about SEC 10-K filings with a source after every sentence.',
  problem: 'AI answers can sound right and still get a figure wrong.',
  built: 'A question-answering system with a checker that tests each claim against the filing.',
  order: 1,
  tags: ['RAG', 'LLM evaluation', 'Hybrid retrieval'],
  links: { code: 'https://github.com/yugvyas/FinRAG-Guard' },
  dates: 'Dec 2026',
  role: 'Solo project',
  resultClaims: ['finrag.recall.benchmark', 'finrag.recall.real'],
  stack: ['Python'],
};

const issues = (data: unknown) => {
  const r = workSchema.safeParse(data);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};

describe('work collection schema', () => {
  it('accepts a valid entry', () => {
    expect(issues(valid)).toEqual([]);
  });

  it('rejects a code link to the private WithYou repo, in any case', () => {
    expect(issues({ ...valid, links: { code: 'https://github.com/yugvyas/raksha' } })).toEqual(['links.code']);
    expect(issues({ ...valid, links: { code: 'https://github.com/YugVyas/Raksha-ci' } })).toEqual(['links.code']);
  });

  it('rejects 5 tags and 1 tag; accepts 2 and 4', () => {
    expect(issues({ ...valid, tags: ['a', 'b', 'c', 'd', 'e'] })).toEqual(['tags']);
    expect(issues({ ...valid, tags: ['a'] })).toEqual(['tags']);
    expect(issues({ ...valid, tags: ['a', 'b'] })).toEqual([]);
    expect(issues({ ...valid, tags: ['a', 'b', 'c', 'd'] })).toEqual([]);
  });

  it('rejects a run of two or more digits in oneLine, problem and built (numbers must be claims)', () => {
    expect(issues({ ...valid, oneLine: 'Caught 76% of errors.' })).toEqual(['oneLine']);
    expect(issues({ ...valid, problem: 'Over 1,006 postings.' })).toEqual(['problem']);
    expect(issues({ ...valid, built: 'Built in 2026.' })).toEqual(['built']);
    // One digit is not a number claim, and "10-K" is a form name.
    expect(issues({ ...valid, built: 'Runs in 3 steps over 10-K filings.' })).toEqual([]);
  });

  it('requires problem and built', () => {
    const { problem: _p, built: _b, ...rest } = valid;
    expect(issues(rest).sort()).toEqual(['built', 'problem']);
  });

  it('rejects a result claim id the registry does not know', () => {
    expect(issues({ ...valid, resultClaims: ['finrag.recall.made-up'] })).toEqual(['resultClaims.0']);
  });

  it('accepts the live quantyx ids, which are only registered at build time', () => {
    expect(issues({ ...valid, slug: 'quantyx', resultClaims: [...QUANTYX_CLAIM_IDS] })).toEqual([]);
  });

  it('rejects an unknown slug', () => {
    expect(issues({ ...valid, slug: 'raksha' })).toEqual(['slug']);
  });
});

describe('QUANTYX_CLAIM_IDS', () => {
  it('lists exactly the ids quantyxClaims registers', () => {
    const live = { unique_postings: 1, companies: 1, days_of_history: 1, commit: 'a'.repeat(40) } as QuantyxLive;
    expect(quantyxClaims(live).map((c) => c.id)).toEqual([...QUANTYX_CLAIM_IDS]);
  });
});

describe('provenance', () => {
  it('shortens the commit and links the file at the full commit', () => {
    const commit = '2b0f2ac03c7fe6d70a790b76a6c9dad3ffa657d7';
    expect(provenance({ repo: 'yugvyas/FinRAG-Guard', commit, path: 'docs/portfolio/answer.json' })).toEqual({
      short: '2b0f2ac',
      href: `https://github.com/yugvyas/FinRAG-Guard/blob/${commit}/docs/portfolio/answer.json`,
    });
  });

  it('rejects a commit that is not a full SHA (links never point at a branch)', () => {
    expect(() => provenance({ repo: 'yugvyas/veridyx', commit: 'main', path: 'a.json' })).toThrow(/full/);
  });
});
