# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A personal portfolio for Yug Vyas, built as a New York Times–style newspaper front page.
Hand-written static HTML/CSS/JS — **no framework, no build step, no runtime dependencies**.
Deployed to GitHub Pages. Do not introduce npm, bundlers, or a site dependency; dev-only
tooling (`python3`, `npx`) is fine.

## Commands

```bash
./verify.sh                       # full check: forbidden URLs, excluded content, masthead, theme parity, links
python3 scripts/check_links.py    # internal-link resolution only
python3 scripts/check_theme.py    # evening-palette parity only
python3 -m http.server 8000       # serve locally, then open http://localhost:8000
```

`./verify.sh` is the test suite. There is no unit-test framework by design (see the spec's
§9 — unit tests over static markup would be theatre). **Run `./verify.sh` before every
commit**; it exits non-zero on failure and prints the offending lines.

## Architecture

```
index.html            front page — the only page with the grid, rail, and section anchors
work/*.html           six article pages (quantyx, withyou, veridyx, chaar-chithhi, prismkey, neurix)
assets/css/main.css   design tokens, typography, themes, shared elements
assets/css/front.css  front-page grid + story blocks only
assets/css/article.css article-page layout only
assets/js/dateline.js live date in the meta row
assets/js/ticker.js   fetches quantyx README stats; hides the ticker on any failure
assets/js/theme.js    the edition (light/dark) switch
assets/fonts/chomsky.woff  self-hosted masthead blackletter
scripts/check_links.py, scripts/check_theme.py, verify.sh
docs/superpowers/specs/2026-08-22-portfolio-design.md   the design spec — read before changing layout or copy
docs/superpowers/plans/2026-08-22-portfolio-website.md  task-by-task implementation plan
```

The three-way CSS split is deliberate: front page and article pages share tokens
(`main.css`) but no layout rules, so a grid change cannot break article typography.
Theming is entirely CSS custom properties — never hard-code a color in a rule.

## Editions (theming)

Light is the **morning edition** and the default; dark is the **evening edition**. Three
token blocks in `main.css`, in this order:

1. `:root` — the light palette, always defined.
2. `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }` — the system
   preference, which an explicit light choice can override.
3. `:root[data-theme="dark"]` — an explicit dark choice, which outranks the system.

**Blocks 2 and 3 are byte-identical by necessity and hand-maintained**, because a rule
inside `@media` cannot be merged with one outside it. `scripts/check_theme.py` fails the
build if they drift, so change both or neither. Each block also sets `color-scheme`, which
is what themes the scrollbars, caret, and other browser-drawn surfaces.

`assets/js/theme.js` drives the switch (`#edition`); the button always names the edition you
would turn *to*, and the choice persists in `localStorage` under `edition`. Every page also
carries a tiny inline `<script>` in `<head>`, before the stylesheets, that applies the stored
choice before first paint — without it the page flashes the wrong edition on load. **A new
page needs both that inline script and `theme.js`.** The button ships with the `hidden`
attribute and is revealed by JS, matching the ticker's idiom: no JS, no dead control.

All six nav items in `index.html` are same-page anchors (`#work`, `#data`, `#product`,
`#experiments`, `#about`, `#contact`). There are no section landing pages, and adding
them was explicitly rejected in the spec.

Article pages use relative paths (`../assets/...`, `../index.html`) and each ends with a
"More from Yug Vyas" block linking three siblings. Front-page hed/dek copy and the
article's own hed/dek are duplicated by hand — when editing one, update the other.

## Hard constraints (enforced by verify.sh or the spec)

- **Forbidden URLs / excluded content:** the actual terms live in `.verify-terms`, which is
  **gitignored on purpose** — this repo is public, and a committed list of banned strings is
  itself a readable inventory of what it exists to suppress. `verify.sh` reads that file and
  says loudly that the guards did not run if it is missing, rather than passing by default.
  Veridyx ships with **no links at all** until real ones exist. The guards scan `*.md` too, so
  never quote a banned term in documentation — use a placeholder.
  The excluded categories are academic scores and anything about diet, gym, or physical build.
- **"Full-Stack Software Developer"** may appear only inside the Neurix entry as job history,
  never as headline framing — it contradicts the positioning below.
- **Masthead is real text in `<h1 class="masthead">`** — never an image, never a
  `background-image`. Screen readers must announce "Yug Vyas".
- **quantyx figures come from the live README stats block**
  (`https://raw.githubusercontent.com/yugvyas/quantyx/main/README.md`, between
  `<!-- STATS:START -->` / `<!-- STATS:END -->`) — never hand-typed, never rounded. If the
  fetch fails, the ticker stays `hidden`; do not substitute an approximation.
- **No analytics, tracking, or third-party embeds.** Google Fonts is the one external
  request; Chomsky is self-hosted so a CDN outage cannot remove the name from the page.
- **Standfirst copy, verbatim:** `Yug Vyas · Data Scientist & Developer · Vadodara, India`
- Type scale: lead hed 44 · secondary 28 · rail 22 · article body 17 · dek 15 · kicker 10 ·
  byline 11. Palette: `#121212` text · `#363636` dek · `#666` meta · `#567b95` link ·
  `#e2e2e2` hairlines · `#148033` positive.
- Accessibility: contrast ≥ 4.5:1 in both themes, Lighthouse a11y ≥ 95, visible focus rings,
  semantic landmarks, alt text on every image, page must stay readable with webfonts blocked.

## Positioning

The site argues one claim: **Yug Vyas is a data scientist.** Ranking is the content —
what leads, what sits in the right rail. Design/product work appears as evidence of
communication ability, not as a second identity, which is why it lives in the rail.
Before restructuring the front page or rewriting copy, read the spec's §2 and §5.
