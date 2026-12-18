// Every number in case-study prose must come from the claims registry
// (<Claim id=".." page=".." />) or be explicitly marked <Plain>..</Plain>.
// Run: node scripts/lint-mdx-numbers.ts  (scans src/content/**/*.mdx)
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface Finding {
  line: number;
  text: string;
}

// Replace every character with a space but keep newlines, so offsets and
// line numbers in the masked copy match the original source.
const blank = (s: string) => s.replace(/[^\r\n]/g, ' ');

const FRONTMATTER = /^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?=\r?\n|$)/;

// Fenced code, line-based: a closing fence is the same character, at least as
// long as the opener, with nothing after it. An unclosed fence runs to the end.
function maskFences(lines: string[]): void {
  let open: { ch: string; len: number } | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/\r$/, '');
    if (open) {
      const close = line.match(/^[ \t]{0,3}(`{3,}|~{3,})[ \t]*$/);
      if (close && close[1][0] === open.ch && close[1].length >= open.len) open = null;
      lines[i] = blank(lines[i]);
      continue;
    }
    const start = line.match(/^[ \t]{0,3}(`{3,}|~{3,})/);
    if (start) {
      open = { ch: start[1][0], len: start[1].length };
      lines[i] = blank(lines[i]);
    }
  }
}

// ESM only counts at the start of a paragraph and only in an import/export
// shape, so prose that begins with "export job ..." is still checked.
const ESM_START =
  /^(?:import\s*['"]|import\s+[\w*{][^'"]*?\bfrom\s*['"]|import\s*\{|import\s+[\w*]+\s*,?\s*(?:\{|$)|export\s+(?:const|let|var|function|class|default|async|\{|\*))/;

function maskEsm(lines: string[]): void {
  for (let i = 0; i < lines.length; i++) {
    if (i > 0 && lines[i - 1].trim() !== '') continue;
    if (!ESM_START.test(lines[i])) continue;
    const isImport = lines[i].startsWith('import');
    let depth = 0;
    for (let j = i; j < lines.length && (j === i || lines[j].trim() !== ''); j++) {
      const l = lines[j].replace(/\r$/, '');
      for (const c of l) depth += '{(['.includes(c) ? 1 : '})]'.includes(c) ? -1 : 0;
      lines[j] = blank(lines[j]);
      if (isImport ? /['"][ \t]*;?[ \t]*$/.test(l) : depth <= 0) break;
    }
  }
}

const TAG = /<[A-Za-z][\w.:-]*(?:"[^"]*"|'[^']*'|\{[^}]*\}|[^>"'{])*>/g;
const ATTR_VALUE = /("[^"]*"|'[^']*')/g;

// Ordered: later patterns see earlier regions already blanked.
const IGNORED: [RegExp, (m: string) => string][] = [
  [/<!--[\s\S]*?-->/g, blank],
  [/<Plain>[\s\S]*?<\/Plain>/g, blank],
  [/<Claim\b[\s\S]*?\/>/g, blank],
  [/`[^`\n]*`/g, blank], // inline code
  [/\]\(\s*(?:<[^>\n]*>|[^)\s\n]*)/g, (m) => '](' + blank(m.slice(2))], // link URL, not its title
  [/https?:\/\/[^\s)>\]"']+/g, blank], // bare URLs
  [TAG, (m) => m.replace(ATTR_VALUE, blank)], // JSX attribute values, inside tags only
];

// A number: digits with optional , or . groups. Flag when it has 2+ digits.
const NUMBER = /\d+(?:[,.]\d+)*/g;

export function lintMdx(source: string): Finding[] {
  const lines = source.replace(FRONTMATTER, blank).split('\n');
  maskFences(lines);
  maskEsm(lines);
  let masked = lines.join('\n');
  for (const [re, fn] of IGNORED) masked = masked.replace(re, fn);

  const original = source.split('\n');
  const findings: Finding[] = [];
  masked.split('\n').forEach((line, i) => {
    const hit = (line.match(NUMBER) ?? []).some((n) => n.replace(/\D/g, '').length >= 2);
    if (hit) findings.push({ line: i + 1, text: original[i].replace(/\r$/, '').trim() });
  });
  return findings;
}

function* walk(dir: string): Generator<string> {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return; // directory absent: nothing to lint
  }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.mdx')) yield p;
  }
}

function main(): number {
  const root = join(fileURLToPath(import.meta.url), '..', '..');
  let count = 0;
  for (const file of walk(join(root, 'src', 'content'))) {
    for (const f of lintMdx(readFileSync(file, 'utf8'))) {
      console.log(`${relative(root, file)}:${f.line}: ${f.text}`);
      count++;
    }
  }
  return count ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main();
}
