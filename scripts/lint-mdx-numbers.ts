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

// Ordered: later patterns see earlier regions already blanked.
const IGNORED: RegExp[] = [
  /^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?=\r?\n|$)/, // frontmatter (top of file only)
  /^[ \t]*(```|~~~)[^\n]*\n[\s\S]*?(?:\n[ \t]*\1[^\n]*|$)/gm, // fenced code
  /<!--[\s\S]*?-->/g, // HTML comments
  /<Plain>[\s\S]*?<\/Plain>/g,
  /<Claim\b[\s\S]*?\/>/g,
  /`[^`\n]*`/g, // inline code
  /^[ \t]*(?:import|export)\s[^\n]*/gm,
  /\]\([^)\n]*\)/g, // markdown link / image URLs
  /https?:\/\/[^\s)>\]"']+/g, // bare URLs
  /[\w:.-]+=(?:"[^"\n]*"|'[^'\n]*')/g, // JSX attribute values
];

// A number: digits with optional , or . groups. Flag when it has 2+ digits.
const NUMBER = /\d+(?:[,.]\d+)*/g;

export function lintMdx(source: string): Finding[] {
  let masked = source;
  for (const re of IGNORED) masked = masked.replace(re, blank);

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
