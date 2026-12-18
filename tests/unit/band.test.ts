import { describe, it, expect } from 'vitest';
import raw from '../../src/data/projects/finrag/band_example.json';
import { bandCard, splitAtFigure } from '../../src/lib/band';

describe('splitAtFigure', () => {
  it('finds the figure with its currency sign and scale word', () => {
    expect(splitAtFigure('Sales were $74.1 billion in 2025.', '74.1')).toEqual({
      before: 'Sales were ',
      figure: '$74.1 billion',
      after: ' in 2025.',
    });
  });

  it('finds a bare figure', () => {
    expect(splitAtFigure('Margin was 12.5 points.', '12.5')).toEqual({
      before: 'Margin was ',
      figure: '12.5',
      after: ' points.',
    });
  });

  it('does not match the value inside a longer number', () => {
    expect(() => splitAtFigure('Sales were $174.12 billion.', '74.1')).toThrow(/not found/);
  });

  it('refuses a value that appears more than once', () => {
    expect(() => splitAtFigure('$74.1 billion, then $74.1 billion.', '74.1')).toThrow(/more than once/);
  });
});

describe('bandCard', () => {
  const card = bandCard(raw);

  it('reads the company, filing and section from the file', () => {
    expect(card.company).toBe('Walmart Inc.');
    expect(card.filing).toBe('FY2025 10-K');
    expect(card.section).toBe('Item 1, Business');
  });

  it('marks the wrong figure inside the injected sentence, text unchanged', () => {
    expect(card.sentence.figure).toBe('$74.1 billion');
    expect(card.sentence.before + card.sentence.figure + card.sentence.after).toBe(raw.sentence);
  });

  it("quotes the filing's figure from the evidence passage, up to the end of its clause", () => {
    expect(card.evidence.figure).toBe('$90.2 billion');
    expect(card.evidence.before).toBe("Sam's Club U.S. had net sales of ");
    expect(card.evidence.after).toBe(' for fiscal 2025');
    expect(raw.evidence.passage.startsWith(card.evidence.before + card.evidence.figure + card.evidence.after)).toBe(true);
    expect(card.evidence.truncated).toBe(true);
  });

  it('shows the risk to two decimals, rounded from the full value', () => {
    expect(card.risk).toBe(0.818);
    expect(card.riskDisplay).toBe('0.82');
  });

  it('refuses an example that was not injected or not contradicted', () => {
    expect(() => bandCard({ ...raw, injected: false })).toThrow(/injected/);
    expect(() => bandCard({ ...raw, verdict: 'supported' })).toThrow(/contradicted/);
  });

  it('refuses a risk outside 0 to 1', () => {
    expect(() => bandCard({ ...raw, risk: 1.2 })).toThrow(/risk/);
  });
});
