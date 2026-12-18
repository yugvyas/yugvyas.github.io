# Yug Vyas portfolio site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and launch Yug Vyas's data science portfolio: an Astro static site where every
number is sourced and checked, with four case studies, each carrying one interactive piece
built on real committed results.

**Architecture:** Phase A adds small, tested data exports to three of Yug's project repos
(committed on branches; pushed only with his OK). Phase B builds the Astro site in the existing
`yugvyas/yugvyas.github.io` repo on a `v2` branch: a typed claims registry with a CI verifier,
build-time live data for quantyx, MDX case studies, vanilla-TS islands, and CSS/WAAPI motion.
Phase C adds quality gates and deploys to GitHub Pages via Actions with a daily rebuild.

**Tech Stack:** Node 22.22, Astro 7.5.2, @astrojs/mdx 8.2.0, TypeScript (strict), Vitest 4.14,
Playwright 1.66 + @axe-core/playwright 4.14, @lhci/cli, plain CSS, self-hosted fonts via
Fontsource. Python (each project repo's own environment) for Phase A.

**Spec:** `docs/superpowers/specs/2026-12-18-portfolio-design.md` (approved 2026-12-18).
Reference mockups and the portrait: `docs/design-reference/`. Executors read the spec before
every task; section numbers below (§) refer to it.

## Global Constraints

- Tokens exactly: `--paper #F3F0E8`, `--navy #2a3582`, `--night #0f1433`, `--orange #eb670e`,
  `--ink-soft #4f568a`, white; hairline `rgba(42,53,130,.16)`. No other hues (§6.1).
- Orange is never small text on `--paper`; orange text only on `--night` (§6.2).
- Faded "before" numbers ≥ 3:1 and only at large-text sizes (§6.2).
- Mono uppercase only for data labels; no 01/02 numbering; no eyebrows; no all-caps sentences;
  no skill bars, logo walls or emoji icons (§6.4).
- Every result metric and scale fact on the site comes from the claims registry (§7.1); never a
  hand-typed number in copy.
- Honesty rules §8 bind all copy. Never link `github.com/yugvyas/raksha` or any private repo.
  Never mention Futurense. No CGPA on the site.
- Motion: only `transform`/`opacity` (and custom properties feeding `scaleX`); never
  `transition: all`; never `scale(0)`; curves `--ease-out: cubic-bezier(0.23,1,0.32,1)`,
  `--ease-in-out: cubic-bezier(0.77,0,0.175,1)`, `--ease-drawer: cubic-bezier(0.32,0.72,0,1)`;
  full `prefers-reduced-motion` support (§10).
- Budgets: home JS ≤ 50 KB gzipped; LCP < 2.0 s (mobile, simulated 4G); CLS < 0.05;
  Lighthouse ≥ 95 in all four categories (§11).
- No Tailwind, no chart library, no runtime Google Fonts request (§6.3, §11).
- Copy: plain language (`taste-copywriting` skill); capitals only for short labels/buttons.
- Commits in Yug's project repos (Phase A) stay on branch `portfolio-export`; **do not push
  them** — the executor stops and asks Yug at each repo's push step.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Live quantyx data unavailable at build time** (network error, file missing, malformed):
   the build still succeeds, shows the last good values and their date, and says so. Test in
   Task 9.
2. **JavaScript disabled or an island fails to load:** every page shows final-state numbers,
   the full table and readable content; interactives degrade to a static view. Test in Tasks 11
   and 13–16.
3. **Narrow phones (360 px):** the before → after table, navy band, status strip and
   interactives never cause horizontal scroll. Test in Tasks 10 and 19.
4. **`prefers-reduced-motion: reduce`:** nothing animates; numbers render final immediately;
   view transitions are instant. Test in Tasks 11 and 12.
5. **Keyboard-only use of interactives:** claim chips, the review-desk slider and the listing
   picker are reachable and operable by keyboard with visible focus. Test in Tasks 13–15.

---

## Phase A — Data exports in Yug's project repos

Each task: create branch `portfolio-export` in that repo, work there, commit, then **stop and
ask Yug before pushing**. Record each export's commit SHA; Phase B pins links to it.

### Task 1: quantyx — daily `site/stats.json` export

**Files** (repo `/Users/pareshvyas/quantyx`):
- Create: `pipeline/export_site.py`
- Create: `tests/test_export_site.py`
- Modify: `.github/workflows/daily.yml` (add a step after the dbt build, before the data commit)

**Interfaces:**
- Produces: `site/stats.json`, committed daily by the pipeline, shape:
  `{ "generated_at": ISO8601, "run_date": "YYYY-MM-DD", "unique_postings": int,
  "total_observations": int, "days_of_history": int, "companies": int, "currently_open": int,
  "sources": int, "top_skills": [{ "skill": str, "postings": int }] (15),
  "skill_trend": [{ "week": "YYYY-MM-DD", "skill": str, "share": float }] (top 5 skills, all weeks) }`

- [ ] **Step 1: Write failing tests** `test_export_matches_readme_stats` (values equal the
  README `<!-- STATS:START -->` block for the same DuckDB), `test_top_skills_sorted_and_15`,
  `test_trend_shares_between_0_and_1`, `test_export_is_deterministic` (two runs → identical
  bytes except `generated_at`).
- [ ] **Step 2:** Run `pytest tests/test_export_site.py -v` → FAIL (module missing).
- [ ] **Step 3:** Implement `export_site(db_path: Path, out_path: Path) -> dict` reading the
  marts `agg_pipeline_stats`, `agg_skill_frequency`, `agg_skill_trends` (same queries the
  README stats block uses; reuse them rather than re-deriving). Keys sorted, 2-space indent.
- [ ] **Step 4:** Run tests → PASS. Run `python -m pipeline.export_site` locally and check
  `site/stats.json` against the README block by eye.
- [ ] **Step 5:** Add the workflow step and include `site/stats.json` in the pipeline's
  data commit.
- [ ] **Step 6:** Commit on `portfolio-export`. **Ask Yug before pushing.**

### Task 2: FinRAG-Guard — checked answer and band example

**Files** (repo `/Users/pareshvyas/Downloads/FinRAG-Guard`, use its `.venv`; real index is
present in `artifacts/index/`):
- Create: `scripts/export_portfolio.py`
- Create: `tests/test_export_portfolio.py`
- Create (generated, committed): `docs/portfolio/checked_answer.json`,
  `docs/portfolio/band_example.json`

**Interfaces:**
- Produces `checked_answer.json`: `{ provenance: { command, commit, date, provider:"offline",
  index_meta }, question, answer, claims: [{ id, text, verdict:"supported"|"contradicted"|
  "unverifiable", risk: float, evidence: { chunk_id, ticker, fiscal_year, section,
  section_title, passage } | null }] }`.
- Produces `band_example.json`: `{ provenance, injected: true, kind, company, fiscal_year,
  section, sentence, wrong_value, filing_value, verdict:"contradicted", risk }`.

- [ ] **Step 1: Write failing tests:** `test_checked_answer_schema`, `test_every_claim_has_verdict_and_risk_in_0_1`,
  `test_band_example_is_contradicted_and_marked_injected`, `test_export_reproducible`
  (same seed → identical claims).
- [ ] **Step 2:** `.venv/bin/pytest tests/test_export_portfolio.py -v` → FAIL.
- [ ] **Step 3:** Implement `main(question_id: str, seed: int = 7) -> None` using
  `Pipeline.from_settings(settings with llm_provider="offline")`, `pipeline.ask(...)`, then
  `finrag.hallucination.perturb.inject(answer, kind="number", seed=seed)` and
  `Checker.from_settings(settings).check(injected_answer, context)`. Pick the question from
  `eval/questions.jsonl` whose offline answer has ≥ 3 claims including ≥ 1 number; record its
  id in provenance.
- [ ] **Step 4:** Tests PASS; open both JSON files and confirm the band example reads naturally
  (a real company, a real figure, the filing's figure differs).
- [ ] **Step 5:** Commit on `portfolio-export`. **Ask Yug before pushing.**

### Task 3: PriceXplain — deal summary and dimension strings

**Files** (repo `/Users/pareshvyas/Downloads/priceXplain`):
- Create venv: `python3.12 -m venv .venv && .venv/bin/pip install -r requirements.txt`
  (versions are pinned; the pickles need them)
- Create: `scripts/export_portfolio.py`
- Create: `tests/test_export_portfolio.py`
- Create (generated, committed): `reports/portfolio/deal_finder_summary.json`,
  `reports/portfolio/dimension_strings.json`
- Modify: `docs/PROJECT_OVERVIEW.md` (replace R² 0.931 / MAPE 12.9% and "web scraping at scale"
  with the current figures and wording from §8 / the notes' table)

**Interfaces:**
- `deal_finder_summary.json`: `{ provenance, threshold_pct: 25, verify_gap_pct: 50,
  deals: int, verify_flagged: int, credible: int, median_gap_pct: float }`.
- `dimension_strings.json`: `{ provenance, listings: [{ listing_id, city, locality, bhk,
  area_sqft, listed_price, fair_price, base_price, steps: [{ group, label, effect_pct,
  running_price }] }] }` — 8 listings.

- [ ] **Step 1: Write failing tests:** `test_summary_counts` asserts `deals == 2158`,
  `verify_flagged == 571`, `credible == 1587` (if the real values differ, **stop and report**
  — the home page row depends on them); `test_chain_closes_on_fair_price` (last
  `running_price` equals `fair_price` within 1e-6 relative); `test_eight_listings_two_per_city`;
  `test_selected_are_credible_deals` (gap 25–50%).
- [ ] **Step 2:** `.venv/bin/pytest tests/test_export_portfolio.py -v` → FAIL.
- [ ] **Step 3:** Implement without Streamlit caching: reuse `models.features.crossfit_predict`,
  the fold explainers and `app.components.plan.grouped_effects` / group labels, mirroring
  `scored_listings()` and `fold_shap()`. Selection: per city, the two credible deals with the
  highest `geo_known` locality listing count, ties by `listing_id` (deterministic).
- [ ] **Step 4:** Tests PASS. Run the full suite `.venv/bin/pytest` → 27 existing + new pass.
- [ ] **Step 5:** Commit on `portfolio-export` (exports + doc fix). **Ask Yug before pushing.**

---

## Phase B — The site (repo `yugvyas/yugvyas.github.io`, branch `v2`)

Local path: `/Users/pareshvyas/yugvyas.github.io`.

### Task 4: Repo, scaffold and CI skeleton

**Files:**
- Tag: `v1-newspaper` on current `main` (push the tag; this is the saved old site)
- Create on `v2`: `package.json`, `astro.config.mjs`, `tsconfig.json` (extends
  `astro/tsconfigs/strict`), `vitest.config.ts`, `playwright.config.ts`, `src/pages/index.astro`
  (placeholder), `.github/workflows/ci.yml`, `.gitignore`, `README.md`
- Move in: `docs/superpowers/specs/…`, `docs/superpowers/plans/…`, `docs/design-reference/*`
  from the brainstorm workspace
- Delete on `v2`: the old site's files (they live on in the tag)

**Interfaces:**
- Produces npm scripts: `dev`, `build`, `preview`, `test` (vitest), `test:e2e` (playwright
  against `preview`), `check` (`astro check`), `verify:claims` (Task 8).
- `astro.config.mjs` exports `site` from `src/config.ts` → `SITE_URL` (single place for the
  domain; default `https://yugvyas.github.io`).

- [ ] **Step 1:** `gh repo clone yugvyas/yugvyas.github.io ~/yugvyas.github.io`, tag and push
  `v1-newspaper`, `git switch -c v2`.
- [ ] **Step 2:** Scaffold with pinned versions (Astro 7.5.2, @astrojs/mdx 8.2.0,
  @astrojs/check 0.9.12, vitest 4.14.1, @playwright/test 1.66.1, @axe-core/playwright 4.14.1).
- [ ] **Step 3:** Write `tests/e2e/smoke.spec.ts`: home returns 200 and has `<html lang="en">`.
- [ ] **Step 4:** `npm run build && npm run test:e2e` → PASS.
- [ ] **Step 5:** CI runs `npm ci`, `check`, `test`, `build`, `test:e2e` on push/PR. Push `v2`
  (this repo is the site's own; Yug authorised setup on his account).
- [ ] **Step 6:** Commit.

### Task 5: Tokens, base layout, fonts — and Yug's font pick

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/base.css`, `src/layouts/Base.astro`,
  `src/components/StatusStrip.astro`, `src/components/Footer.astro`,
  `src/pages/dev/fonts.astro` (excluded from production build)
- Test: `tests/e2e/contrast.spec.ts`

**Interfaces:**
- Produces `Base.astro` props `{ title: string; description: string; ogImage?: string;
  dark?: boolean }`; slots `default`. Includes `<ClientRouter />`, skip link, status strip,
  footer. Footer carries the sourcing note: "Every number links to the file it comes from."
- `StatusStrip` renders live IST clock (static time at build, updated by a tiny inline script;
  `Asia/Kolkata`) and "Open to Summer 2027 internships" with orange dot.

- [ ] **Step 1:** Contrast test: computed colours of body text, `--ink-soft` labels and any
  orange text pass AA via axe on `/`.
- [ ] **Step 2:** Implement tokens/base/layout/strip/footer.
- [ ] **Step 3:** Build `/dev/fonts`: the hero headline, a table row and a case-study paragraph
  set in three pairings — Geist + Geist Mono (baseline), Schibsted Grotesk + IBM Plex Mono,
  Familjen Grotesk + JetBrains Mono — each self-hosted via Fontsource.
- [ ] **Step 4: Checkpoint — show Yug `/dev/fonts` and record his pick in the spec §6.3.**
  Remove the unused font packages.
- [ ] **Step 5:** Tests PASS; commit.

### Task 6: Claims registry and formatting

**Files:**
- Create: `src/lib/claims/types.ts`, `src/lib/claims/format.ts`, `src/lib/claims/registry.ts`,
  `src/data/claims/*.ts` (one file per project + `home.ts`), `src/components/Claim.astro`,
  `src/components/BeforeAfter.astro`
- Test: `tests/unit/claims.test.ts`

**Interfaces:**
- `type Format = 'pct0' | 'dec2' | 'int' | 'intComma'`
- `type ProjectSlug = 'finrag-guard' | 'veridyx' | 'pricexplain' | 'quantyx' | 'withyou'` (exported from `types.ts`; Task 12 imports it)
- `interface PublicSource { kind: 'json' | 'lines'; repo: string; path: string; commit: string;
  key?: string; lines?: [number, number] }`
- `interface PrivateSource { kind: 'private'; note: string }`
- `interface Claim { id: string; value: number; num?: number; den?: number; format: Format;
  metric: string; unit: string; project: ProjectSlug; source: PublicSource | PrivateSource;
  note?: string }`
- `formatClaim(c: Claim): string`; `sourceUrl(s: PublicSource): string`
  (`https://github.com/<repo>/blob/<commit>/<path>` + `#L<a>-L<b>` for lines);
  `getClaim(id: string): Claim` (throws `Unknown claim: <id>`);
  `assertPair(before: Claim, after: Claim): void` (throws if `metric`/`unit` differ);
  `assertPrivateAllowed(c: Claim, page: string): void` (allowed only `/work/withyou`, `/about`).
- `<Claim id page />` renders the formatted value wrapped in a link to `sourceUrl` (or plain
  with a `title` note for private).

- [ ] **Step 1: Failing tests:** `formatClaim` → `{value:39/51,format:'pct0'}` gives `"76%"`;
  `0.8444917967860828,'dec2'` → `"0.84"`; `0.7726604357383474,'dec2'` → `"0.77"`;
  `2158,'intComma'` → `"2,158"`; half-away-from-zero (`0.125,'dec2'` → `"0.13"`);
  `assertPair` throws on metric mismatch; private claim on `/` throws; unknown id throws.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement; enter the home-page claims from spec §7.2 with real pinned
  commits (FinRAG `eval/reports/checker_2026-12-18.json`, keys for benchmark recall and
  `real_world.metrics.recall`; Veridyx `reports/leakage_inflation.json` rows where
  `model=lightgbm, regime=portable` — key path syntax supports `rows[model=lightgbm,regime=portable].naive_pr_auc`;
  PriceXplain `reports/portfolio/deal_finder_summary.json` from Task 3).
- [ ] **Step 4:** `npm test` → PASS; commit.

### Task 7: MDX number lint

**Files:** Create `scripts/lint-mdx-numbers.ts`; Test `tests/unit/lint-mdx.test.ts`.

**Interfaces:** `lintMdx(source: string): { line: number; text: string }[]` — flags any run of
≥ 2 digits (incl. `12,000`, `0.93`, `76%`) in prose outside `<Claim …/>`, `<Plain>…</Plain>`,
code blocks, frontmatter, link URLs and import lines. npm script `lint:mdx` exits 1 on findings.

- [ ] **Step 1:** Tests: flags `"caught 76% of"`; ignores `<Claim id="x" />`, `<Plain>2028</Plain>`,
  fenced code, `[repo](https://x/2026)`.
- [ ] **Step 2–4:** FAIL → implement → PASS. Add to CI. Commit.

### Task 8: Claim source verifier

**Files:** Create `scripts/verify-claims.ts`, `src/lib/claims/keypath.ts`;
Test `tests/unit/verify-claims.test.ts` with fixtures in `tests/fixtures/`.

**Interfaces:**
- `readKeyPath(obj: unknown, path: string): number` — dot paths, `[n]` indexes and
  `[field=value,…]` selectors; throws `Key path not found: <path>`.
- `verifyClaim(c: Claim, fetchText: (src: PublicSource) => Promise<string>): Promise<Result>`
  where `Result = { id; status: 'ok' | 'mismatch' | 'manual' | 'error'; expected?; actual? }`
  (`json` → compare with tolerance 1e-9; `lines` → `manual`; `private` → skipped).
- CLI `npm run verify:claims [-- --local]`: remote fetches
  `https://raw.githubusercontent.com/<repo>/<commit>/<path>`; `--local` runs
  `git -C <localPath> show <commit>:<path>` using a repo→path map in `scripts/repos.local.json`
  (gitignored). Exit 1 on any `mismatch`/`error`; print `manual` list as a summary.

- [ ] **Step 1:** Tests: selector path on the leakage fixture returns 0.7726604357383474;
  mismatch detected when value differs by 1e-6; missing key → `error`; `lines` → `manual`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Run `npm run verify:claims -- --local` against Yug's repos → all `ok`.
  Remote mode runs in the deploy workflow on `main` only (Task 21), so it needs Phase A's
  branches pushed before launch; on `v2` CI runs unit tests only. Commit.

### Task 9: Live quantyx data at build time

**Files:** Create `src/lib/live/quantyx.ts`, `src/data/live/quantyx.last-good.json`;
Test `tests/unit/quantyx-live.test.ts`.

**Interfaces:**
- `getQuantyxLive(fetcher?: typeof fetch): Promise<QuantyxLive>` where
  `QuantyxLive = Stats (Task 1 shape) & { commit: string; stale: boolean; fetchedAt: string }`.
  Resolves `main`'s latest commit via `https://api.github.com/repos/yugvyas/quantyx/commits/main`
  (unauthenticated; uses `GITHUB_TOKEN` env if present), then fetches `site/stats.json` at that
  commit. On any failure or schema mismatch: returns last-good with `stale: true`. On success
  during a production build, rewrites last-good.
- Live claims (roles, companies, days) are registry claims whose `source.commit` is filled from
  this result, so they link to the exact commit.

- [ ] **Step 1:** Tests: success → `stale:false`, commit set; network error → last-good,
  `stale:true`; malformed JSON → last-good; missing `top_skills` → last-good.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit.

### Task 10: Home page (static)

**Files:** Create `src/pages/index.astro`, `src/components/home/Hero.astro`,
`src/components/home/HonestTable.astro`, `src/components/home/FeatureBand.astro`,
`src/components/home/WorkList.astro`; Test `tests/e2e/home.spec.ts`.

Copy and order exactly per spec §7.2 (status strip, name line, headline with underlined
"smaller", lede, two buttons, table with coda, navy band from `band_example.json` labelled as an
injected hallucination with company/filing/section, work list with quantyx live badge
"Live · ran <HH:MM> IST · <n> roles" (or "Last run <date>" when `stale`), "Also built: WithYou").
Layout follows `docs/design-reference/direction-v3.html`.

- [ ] **Step 1:** Tests: headline text; three table rows show `91%→76%`, `0.84→0.77`,
  `2,158→1,587` and each value links to `github.com/…/blob/<40-hex>/…`; primary button links
  `/work/finrag-guard`; band contains "Contradicted" and the word "injected"; no link contains
  `yugvyas/raksha`; at 360 px `document.documentElement.scrollWidth <= innerWidth`.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit.

### Task 11: Home motion

**Files:** Create `src/scripts/motion.ts` (shared helpers), `src/scripts/home-motion.ts`;
Modify the home components to add data attributes; Test `tests/e2e/home-motion.spec.ts`.

**Interfaces:** `countDown(el: HTMLElement, from: number, to: number, ms: number,
fmt: (n: number) => string): Animation-like` using ease-out-quart `1-(1-t)^4`;
`onceVisible(el: Element, threshold: number, cb: () => void): void`.

Timings exactly per spec §10 (hero: words 420/560 ms, 45 ms stagger; underline draw; rows
strike → arrow → 900 ms count down, 260 ms stagger; coda last. Band at 45% visibility:
~350 / ~850 / ~1050 / ~1250 ms). Port from `docs/design-reference/motion-v1.html`, including
its fix: set the new value's text and `opacity: 0` with transitions disabled before starting.
Server HTML contains final values; JS hides and replays them only if motion is allowed.

- [ ] **Step 1:** Tests: after 3.5 s all three "after" values show final text; with
  `reducedMotion: 'reduce'` final text is present at 0 ms and no element has a running
  animation (`document.getAnimations().length === 0`); with JS disabled final text present.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit.

### Task 12: Case-study template, content collection, view transitions

**Files:** Create `src/content.config.ts`, `src/content/work/*.mdx` (stubs),
`src/layouts/CaseStudy.astro`, `src/components/case/RecruiterScreen.astro`,
`src/components/case/Provenance.astro`, `src/components/Plain.astro`,
`src/pages/work/[slug].astro`; Test `tests/e2e/case-study.spec.ts`, `tests/unit/content.test.ts`.

**Interfaces:**
- Collection `work` (glob loader) frontmatter schema: `{ title, slug: ProjectSlug, oneLine,
  order: number, tags: string[] (2–4), links: { code?: url, demo?: url }, dates: string,
  role: string, resultClaims: string[] (claim ids), stack: string[], featured?: boolean,
  alsoBuilt?: boolean }`. `links.code` must not match `/yugvyas\/raksha/`.
- Consumes `ProjectSlug` from `src/lib/claims/types.ts` (Task 6).
- Result numbers in the recruiter screen count up once when first visible (reuse `countDown`/`onceVisible` from Task 11); nothing in the write-up body animates.
- Shared element: `transition:name={`title-${slug}`}` on the work-list name and the case-study
  `<h1>`.
- Write-up sections in order (§7.3): Question, Data, Method, Results, What I checked, Limitations,
  What I'd do next, How I built it.

- [ ] **Step 1:** Tests: schema rejects a raksha code link and 5 tags; clicking a work-list
  item lands on the case study whose `<h1>` has `view-transition-name: title-<slug>`; with
  reduced motion the navigation completes without a view transition animation.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit.

### Task 13: FinRAG-Guard case study + claim inspector

**Files:** `src/content/work/finrag-guard.mdx`, `src/data/claims/finrag.ts`,
`src/data/projects/finrag/checked_answer.json` (copied from Task 2 with provenance),
`src/components/islands/ClaimInspector.astro` + `src/scripts/claim-inspector.ts`;
Test `tests/e2e/finrag.spec.ts`.

Content from spec §7.4 and the FinRAG notes; honesty rules §8. Interactive: the answer text
with each claim as a `<button>` chip coloured/labelled by verdict (text label, not colour
alone); selecting shows verdict, risk bar, evidence passage and source line. Without JS:
all claims listed with verdicts and evidence in a `<details>` list.

- [ ] **Step 1:** Tests: Tab reaches the first chip, Enter opens its evidence, focus ring
  visible; JS off → all claims and verdicts visible; `lint:mdx` passes; page contains
  "synthetic benchmark" near "0.93" and the 49% false-flag figure.
- [ ] **Step 2–4:** FAIL → write content + island → PASS. Commit.

### Task 14: Veridyx case study + review-desk slider

**Files:** `src/content/work/veridyx.mdx`, `src/data/claims/veridyx.ts`,
`src/data/projects/veridyx/threshold_capacity.json` (copied, pinned commit in provenance),
`src/components/islands/ReviewDesk.astro` + `src/scripts/review-desk.ts`;
Test `tests/e2e/veridyx.spec.ts`.

Interactive: `<input type="range">` with 7 stops — the 6 `capacity_sweep` entries plus
"minimum expected cost" — showing flagged, caught, missed, false alarms, precision, recall,
with the deployed choice (50/day) marked. Include `reports/` figures redrawn or embedded.

- [ ] **Step 1:** Tests: arrow keys move the slider through all 7 stops; at stop "50" the
  readout shows 34 flagged, 0 false alarms, precision 100%; at "minimum cost" 801 flagged,
  precision 16%; JS off → a static table of all 7 rows.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit.

### Task 15: PriceXplain case study + dimension string

**Files:** `src/content/work/pricexplain.mdx`, `src/data/claims/pricexplain.ts`,
`src/data/projects/pricexplain/dimension_strings.json`,
`src/components/islands/DimensionString.astro` + `src/scripts/dimension-string.ts`;
Test `tests/e2e/pricexplain.spec.ts`.

Leakage story exactly per §7.4 (0.967 → 0.931 on earlier synthetic data, raw price; 0.714 is
R² on log price on real Kaggle data; never "0.97 → 0.71"). Attribution line (Kaggle ruchi798
CC0; © OpenStreetMap contributors, ODbL). Demo link only if the app is public at build time
(frontmatter `links.demo` left empty until Yug confirms).

- [ ] **Step 1:** Tests: listing picker (`<select>` or radio group) keyboard-operable; for each
  listing the last step's price text equals the fair price text; page does not contain
  "0.97 → 0.71" or "web scraping at scale"; JS off → first listing's chain rendered statically.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit.

### Task 16: quantyx case study + live strip + skills chart

**Files:** `src/content/work/quantyx.mdx`, `src/data/claims/quantyx.ts`,
`src/components/case/LiveStrip.astro`, `src/components/charts/SkillTrend.astro` (SVG,
server-rendered; draws once on view); Test `tests/e2e/quantyx.spec.ts`.

Language rules §7.4 ("data-quality / drift tripwires", "regex dictionary of 109 skills" as a
choice). Live strip: last run, roles, companies, days, linking to the exact commit; "stale"
note when applicable. Run success rate only if derivable from the public Actions API
(`gh api repos/yugvyas/quantyx/actions/workflows/daily.yml/runs`), else omitted.

- [ ] **Step 1:** Tests: strip shows a date and links to a 40-hex commit; chart has
  `role="img"` and an accessible summary; page has no "PSI", "KS" or "statistical drift".
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit.

### Task 17: WithYou, About, 404, résumé

**Files:** `src/content/work/withyou.mdx`, `src/data/claims/withyou.ts` (private claims),
`src/pages/about.astro`, `src/pages/404.astro`, `src/assets/portrait-bw.jpg` (from
`docs/design-reference/`), `public/resume.pdf` (Yug supplies; placeholder build warning until
then); Test `tests/e2e/pages.spec.ts`.

WithYou per §7.4 (no repo link; private claims show "from the private repo, available on
request"). About per §7.5: Astro `<Image>` AVIF/WebP + JPEG, width/height set; skills each
linked to the project that proves them; contact links. Headline uses the spec draft unless Yug
changed it.

- [ ] **Step 1:** Tests: About shows "IIT Jodhpur (online)" and "ITM", not "Futurense" or
  "CGPA"; portrait `<img>` has alt and dimensions; WithYou has no link to `yugvyas/raksha`;
  `/does-not-exist` returns the 404 page; footer links to `/resume.pdf`.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit.

---

## Phase C — Quality and launch

### Task 18: SEO, sharing, analytics

**Files:** `src/components/Seo.astro`, `src/pages/og/[slug].png.ts` (build-time OG images via
Astro's image tooling or `satori`, choose the lighter), `public/robots.txt`, sitemap via
`@astrojs/sitemap`, `src/config.ts` (`GOATCOUNTER_CODE` optional);
Test `tests/e2e/seo.spec.ts`.

- [ ] **Step 1:** Tests: every page has unique `<title>`, description, canonical using
  `SITE_URL`, `og:image`; home has `Person` JSON-LD with GitHub and LinkedIn `sameAs`;
  GoatCounter script absent when `GOATCOUNTER_CODE` is unset.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit.

### Task 19: Quality gates in CI

**Files:** `tests/e2e/a11y.spec.ts`, `lighthouserc.json`, `scripts/check-links.ts`,
`scripts/check-budget.ts`; Modify `.github/workflows/ci.yml`.

- [ ] **Step 1:** axe: zero violations on every page (light and the dark band).
- [ ] **Step 2:** Lighthouse CI on `/`, `/work/finrag-guard`, `/about` (mobile preset):
  all categories ≥ 0.95, LCP < 2000 ms, CLS < 0.05.
- [ ] **Step 3:** Link check: every external link returns < 400 (Streamlit apps: allow 303 to
  their own host); fail on any `github.com/yugvyas/raksha`.
- [ ] **Step 4:** Budget: gzipped JS shipped by `/` ≤ 50 KB. Overflow: every page at 360 px has
  `scrollWidth <= innerWidth`.
- [ ] **Step 5:** Screenshots of every page at 375 and 1440 px uploaded as CI artifacts; run
  locally and review them yourself.
- [ ] **Step 6:** All green; commit.

### Task 20: Motion and design review

- [ ] **Step 1:** Run the `improve-animations` skill on the built site; apply fixes it rates
  high priority that stay within §10.
- [ ] **Step 2:** Dispatch the `impeccable-finish-reviewer` agent against spec §6 and the
  reference mockups; fix material findings.
- [ ] **Step 3:** Re-run all tests and gates; commit.

### Task 21: Deploy and daily rebuild

**Files:** `.github/workflows/deploy.yml`, `public/CNAME` (only once the domain exists).

**Interfaces:** Workflow triggers: push to `main`, `workflow_dispatch`, and
`schedule: cron "45 3 * * *"` (09:15 IST, after quantyx's ~08:00 IST run). Steps: build (with
`GITHUB_TOKEN`), `verify:claims` (remote), deploy with `actions/deploy-pages`.

- [ ] **Step 1:** Add the workflow on `v2`.
- [ ] **Step 2: Checkpoint with Yug** — show the `v2` preview (`npm run preview` in the browser
  pane) and get his OK to replace the live site.
- [ ] **Step 3:** Merge `v2` → `main`; switch Pages to Actions:
  `gh api -X PUT repos/yugvyas/yugvyas.github.io/pages -f build_type=workflow`.
- [ ] **Step 4:** Confirm `https://yugvyas.github.io/` serves the new home (status 200, headline
  present) and a manual `workflow_dispatch` run succeeds.
- [ ] **Step 5: Domain (when Yug has bought it):** set `SITE_URL`, add `public/CNAME`, give Yug
  the exact DNS records (apex A/AAAA to GitHub Pages IPs + `www` CNAME to `yugvyas.github.io`),
  then `gh api -X PUT repos/yugvyas/yugvyas.github.io/pages -f cname=<domain>` and enforce HTTPS
  once the certificate is issued.
- [ ] **Step 6:** Hand Yug the remaining personal checklist from spec §9 (PriceXplain app public,
  Veridyx deck links, résumé PDF, screenshots/video, GoatCounter sign-up, pushes of Phase A
  branches if not yet done).
