import { describe, it, expect } from 'vitest';
import { lintMdx } from '../../scripts/lint-mdx-numbers';

const lines = (src: string) => lintMdx(src).map((f) => f.line);

describe('lintMdx', () => {
  it('flags a bare percentage in prose', () => {
    expect(lintMdx('caught 76% of regressions')).toEqual([
      { line: 1, text: 'caught 76% of regressions' },
    ]);
  });

  it('flags thousands separators and decimals', () => {
    expect(lines('about 12,000 rows')).toEqual([1]);
    expect(lines('recall of 0.93 overall')).toEqual([1]);
    expect(lines('shipped in 2028')).toEqual([1]);
  });

  it('does not flag a single digit', () => {
    expect(lintMdx('I compared 3 models')).toEqual([]);
  });

  it('ignores <Claim /> including multi-line and attribute values', () => {
    expect(lintMdx('Recall was <Claim id="finrag-recall-2026" page="finrag" /> here')).toEqual([]);
    expect(lintMdx('Recall <Claim\n  id="finrag-recall-2026"\n  page="finrag"\n/> ok')).toEqual([]);
  });

  it('ignores <Plain>, including multi-line, but not text after it', () => {
    expect(lintMdx('Founded in <Plain>2028</Plain>.')).toEqual([]);
    expect(lintMdx('Founded <Plain>\n2028\n</Plain> and 99 more')).toEqual([
      { line: 3, text: '</Plain> and 99 more' },
    ]);
  });

  it('ignores fenced code (backtick and tilde) and resumes after', () => {
    const src = ['text', '```py', 'x = 12345', '```', '~~~', '9999', '~~~', 'after 77'].join('\n');
    expect(lines(src)).toEqual([8]);
  });

  it('ignores inline code', () => {
    expect(lintMdx('set `max_tokens=4096` here')).toEqual([]);
  });

  it('ignores frontmatter only at the top', () => {
    const src = '---\ntitle: "Q4 2026"\nyear: 2026\n---\nbody 55';
    expect(lintMdx(src)).toEqual([{ line: 5, text: 'body 55' }]);
    expect(lines('intro\n---\nyear: 2026\n---')).toEqual([3]);
  });

  it('ignores import and export lines', () => {
    expect(lintMdx("import Chart from '../../c/Chart2026.astro';\nexport const n = 100;")).toEqual([]);
  });

  it('ignores URLs in markdown links and bare URLs', () => {
    expect(lintMdx('see [repo](https://x/2026) now')).toEqual([]);
    expect(lintMdx('see https://example.com/2026/05 now')).toEqual([]);
    expect(lines('[repo 2026](https://x/2026)')).toEqual([1]);
  });

  it('ignores JSX attribute values', () => {
    expect(lintMdx('<Figure src="/img/a-2026.png" alt=\'v 2026\' />')).toEqual([]);
  });

  it('ignores HTML comments, including multi-line', () => {
    expect(lintMdx('a <!-- 2026 --> b')).toEqual([]);
    expect(lines('<!--\nnote 2026\n-->\nreal 88')).toEqual([4]);
  });

  it('reports 1-based line numbers from the original source', () => {
    const src = '---\nt: x\n---\n\n```\n1234\n```\n\n<Plain>\n2028\n</Plain>\n\nlate 42%\n';
    expect(lintMdx(src)).toEqual([{ line: 13, text: 'late 42%' }]);
  });

  it('handles CRLF line endings', () => {
    expect(lines('a\r\nb 55\r\n')).toEqual([2]);
  });

  it('masks multi-line fences and checks prose after the closing fence', () => {
    const src = 'a\n```\nx=1\ny = 12345\nz = 6789\n```\nprose hit 99% here\nmore 88';
    expect(lines(src)).toEqual([7, 8]);
  });

  it('handles two fences with prose between, longer fences and ~~~', () => {
    const src = ['```', '11', '```', 'mid 22', '~~~~', '33', '~~~', '44', '~~~~', 'end 55'].join('\n');
    expect(lines(src)).toEqual([4, 10]);
  });

  it('masks an unclosed fence to the end of the file', () => {
    expect(lines('x\n```\n1234\n5678')).toEqual([]);
  });

  it('checks prose lines that merely start with import/export', () => {
    expect(lines('we saw the\nexport job handle 500 rows')).toEqual([2]);
    expect(lines('so\n\nimport 500 rows now')).toEqual([3]);
  });

  it('masks multi-line import and export statements', () => {
    const src = "import {\n  A2026,\n  B2027,\n} from '../x.astro';\n\nexport const meta = {\n  year: 2026,\n};\n\nreal 77";
    expect(lines(src)).toEqual([10]);
  });

  it('checks link title text but not the URL', () => {
    expect(lines('[a](https://x/2026 "76% faster")')).toEqual([1]);
  });

  it('masks attribute values only inside JSX tags, not in prose', () => {
    expect(lines('he said x="2026" loudly')).toEqual([1]);
    expect(lines('<Figure\n  alt="v 2026"\n  src="/a-2027.png"\n/>')).toEqual([]);
  });
});
