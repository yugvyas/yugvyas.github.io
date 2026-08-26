# Portfolio Website — Design Spec

**Date:** 2026-08-22
**Owner:** Yug Paresh Vyas
**Status:** Approved for planning

## 1. Purpose

A personal portfolio at the visual register of a newspaper front page, modelled on
nytimes.com. The site argues one thing: **Yug Vyas is a data scientist.** Every
layout decision below serves that claim.

The newspaper form is not decoration. A front page is a ranked argument — what
leads, what gets a photo, what is relegated to a sidebar. That ranking is the
portfolio's actual content. A recruiter reading only the top third should come
away knowing the strongest work.

### Non-goals

- Not a CMS, blog engine, or comment system.
- Not a full newspaper site. No per-section landing pages (see §3).
- No analytics, tracking, or third-party embeds.
- Not a résumé replacement. It links to the PDF; it does not duplicate it.

## 2. Positioning

Primary claim: **Data Scientist & Developer**, targeting AI/ML, Data Science, Data
Analyst, and Business Analyst internships.

Design and product work appear as *evidence of communication ability*, not as a
second identity. They live in the right rail, where the NYT runs Cooking and
Wirecutter — visually prominent, hierarchically secondary.

### Excluded from the public site

| Excluded | Reason |
|---|---|
| `github.com/<third-party>/<placeholder>`, `<placeholder-demo>.example.com` | Placeholder links pointing at a third party. Must never be published. Veridyx ships with **no links** until real ones exist. |
| CGPA | Does not strengthen the claim. |
| Diet, gym, physical build | No professional relevance; inappropriate on a public page. |
| Full-Stack Software Developer as headline framing | Contradicts §2. Appears only inside the Neurix entry as job history. |

Languages (English, Gujarati, Hindi) **are** included, in About.

## 3. Architecture

Static HTML/CSS/JS. No build step, no dependencies, no framework.

**Front page + article pages.** `index.html` is the front page; each major project
gets an article page styled as genuine editorial. Section nav anchor-scrolls within
the front page rather than resolving to separate section pages — eight projects
cannot fill six section landing pages, and thin section pages read worse than none.

```
index.html
work/quantyx.html
work/withyou.html
work/veridyx.html
work/chaar-chithhi.html
work/prismkey.html
work/neurix.html
assets/css/main.css
assets/js/date.js
assets/fonts/chomsky.woff
assets/img/
resume.pdf
```

Deploy: GitHub Pages.

## 4. NYT element mapping

| NYT | This site |
|---|---|
| The New York Times | **Yug Vyas** (Chomsky blackletter, `<h1>`) |
| U.S. / INTERNATIONAL / CANADA | GitHub · LinkedIn · Email |
| SUBSCRIBE FOR ₹25/WEEK | **HIRE ME** (mailto, NYT blue `#567b95`) |
| LOG IN | **RÉSUMÉ** (PDF) |
| Saturday, August 22, 2026 · Today's Paper | Live date · "Today's Work" → newest project |
| Dow +0.98% ↑ | quantyx pipeline stat (see §6) |
| Section nav | WORK · DATA & ML · PRODUCT · EXPERIMENTS · ABOUT · CONTACT |
| ANALYSIS kicker | `CASE STUDY`, `MACHINE LEARNING`, `FIELD RESEARCH`, `OPEN SOURCE`, `IN PROGRESS` |
| 4 MIN READ | Actual reading time |
| Opinion section | Ideas at design/brainstorm stage — reached by the `EXPERIMENTS` nav item, see §5 |

All six nav items are same-page anchors. `ABOUT` scrolls to the About block on the
front page; there is no separate about page.

## 5. Front page content hierarchy

### Main well (2 columns)

1. **LEAD — quantyx.** `CASE STUDY`. Large dashboard screenshot.
   Self-updating pipeline measuring the Indian data/AI job market. Four official
   APIs (Adzuna India, Greenhouse, Lever, Ashby) across a 90-board registry.
   GitHub Actions cron 02:30 UTC → JSONL → dbt on DuckDB → Evidence.dev, republished
   only if four drift tests pass. 126 pytest + 53 dbt tests.
   *Leads because it is the strongest data-engineering signal on file: live, tested,
   automated, and independently verifiable.*
   Links: repo, live dashboard.

2. **WithYou.** `FIELD RESEARCH`. Flagship product work.
   Kotlin/Jetpack Compose, Node.js, Supabase/PostgreSQL, Redis, Firebase. Time-aware
   16-slot safety scoring matrix. Grounded in research with ~50 women plus a
   parent-persona framework separating the "fear half" from the "missing-you half"
   of parental concern, with separate product channels for each.
   In progress: SHAP/XGBoost explainability layer over the scoring matrix using NCRB
   crime data and OSM features (standalone repo).
   Links: landing page.

3. **Veridyx.** `MACHINE LEARNING`. ML Bubble 2026, TE-BE Advanced Track.
   ~18,000 job postings, ~5% fraudulent — class-imbalanced. Three architectures
   compared: TF-IDF + logistic regression, gradient boosting on text+metadata,
   DistilBERT fine-tune. Precision/Recall/F1/PR-AUC, SHAP attribution, cost-optimal
   threshold, hosted inference with drift monitoring and human review.
   **No links.** Status line reads "Implementation underway."

4. **Two-up row:** Chaar Chithhi · PrismKey.

### Right rail — communication and craft

- **Neurix explainer film** (top, image-forward with video thumbnail). 60–90s,
  dark cinematic research-lab tone, built in Jitter. Also: full-stack MERN
  developer at the studio.
- **Chaar Chithhi.** React, Vite, Socket.io, Supabase on Railway + Vercel. Google
  OAuth, Elo ratings, 10-tier rank titles, Figma-designed UI. Live. Honest note:
  playtesting surfaced round-repetitiveness, still being solved.
- **Hacker House Goa 2026 frame generator.** Photo → branded graphic, share to X,
  OG preview, mobile-first, no login wall, any aspect ratio.
- **Competitive Programming workshop.** Co-host and presenter; 15-slide deck with
  stage scripts covering Codeforces, CodeChef, LeetCode.

### Opinion — ideas in progress

Explicitly labelled as not-yet-built. The Opinion section is the honest home for
these, and signals research taste rather than padding the work count.

- Explainable AI for insurance risk pricing — SHAP, LIME, Fairlearn, DiCE
  counterfactuals; 14-week plan targeting FAccT/AIES.
- Growth curator — agentic recommender optimizing for human potential over attention.
- Code comprehension tool — explains an unfamiliar local codebase in detail.
- Energy innovation challenge — satellite methane and gas-flare monitoring.

### About

B.Tech CSE at ITM (SLS) Baroda University / VIER, expected 2028, alongside a BS in
Applied AI and Data Science at IIT Jodhpur, expected 2028 — two degrees in parallel,
which is itself the story. Vadodara, Gujarat. Languages: English, Gujarati, Hindi.
Freelance web development and print/graphic design via Freelancer.com.

## 6. Type system

| Role | Font | Detail |
|---|---|---|
| Masthead | **Chomsky** | `clamp(38px, 7vw, 72px)`, `letter-spacing: .035em`, self-hosted woff (118 KB) |
| Headlines + body | **Source Serif 4** | Variable, optical sizing 8–60 |
| Furniture | **Libre Franklin** | Kickers, nav, bylines, buttons, captions |

Chomsky is an open-source recreation of the NYT masthead lettering. NYT's own
Cheltenham, Imperial, and Franklin are licensed to them and are not used here.
Self-hosted rather than CDN-linked: a third-party outage must not remove the name
from the homepage.

**Standfirst (required).** Blackletter capitals are ambiguous — `Y` reads near `P`,
`V` near `B`. NYT can afford that because readers already know the name; a portfolio
cannot, because the reader is learning it. Directly beneath the masthead, on a
hairline rule:

> `YUG VYAS · DATA SCIENTIST & DEVELOPER · VADODARA, INDIA`

Small-caps Libre Franklin, 10px, `letter-spacing: .16em`. This is standard newspaper
furniture, not a caption compensating for the logo. `<title>`, meta description, and
OG tags carry the name in plain text.

**Scale:** lead hed 44 · secondary 28 · rail 22 · article body 17 · dek 15 ·
kicker 10 · byline 11

**Palette:** `#121212` text · `#363636` dek · `#666` meta · `#567b95` link blue ·
`#e2e2e2` hairlines · `#148033` ticker positive

### Ticker

Replaces the Dow. Reads from the quantyx README stats block — e.g.
`QUANTYX · 90 boards · last run 02:30 UTC ✓`.

**Values are pulled from the live README stats block, never hand-typed and never
rounded.** If the source is unavailable at build time, the ticker is omitted
rather than filled with an approximation.

## 7. Layout

**Front page.** 1200px max width. CSS Grid: main well (2 columns) + right rail,
vertical hairline between. Lead headline sits left with its image spanning right.
Story blocks separated by hairlines. Rail is image-forward.

**Article page.** 720px single column. Kicker → headline → dek → byline/date → lede
image with italic caption and credit → drop cap → body with subheads and pull
quotes. Footer: "More from Yug Vyas," three related stories.

**Responsive.** 3-col → 2-col at 1024px → single column at 768px. Masthead scales
via `clamp()`. Nav becomes horizontally scrollable.

**Dark mode.** `prefers-color-scheme`. In character — NYT ships one.

## 8. Accessibility

- Masthead is **real text in an `<h1>`, never an image**, so screen readers announce
  "Yug Vyas" regardless of letterform ornamentation.
- Semantic landmarks (`header`, `nav`, `main`, `aside`, `footer`), correct heading order.
- Alt text on every image; decorative rules marked `aria-hidden`.
- Visible focus rings; keyboard-navigable throughout.
- Contrast ≥ 4.5:1 in both themes.
- Fallback stacks (Georgia, system-ui) keep the page readable if webfonts fail.

## 9. Verification

No unit-test framework — this is a static document, and unit tests on markup would
be theatre. Verification is:

1. Renders correctly at 1440 / 1024 / 375px, light and dark.
2. HTML validates (W3C); no broken internal links.
3. Lighthouse accessibility ≥ 95.
4. Page readable with webfonts blocked.
5. **Link audit before publish:** every outbound URL resolves, and no excluded URL
   from §2 appears anywhere in the source.
6. quantyx figures match the live README stats block.

## 10. Open items

- Résumé PDF: current version leads with "Full-Stack Software Developer." Needs to
  lead with Data Scientist before being linked. Site links it regardless; content
  is Yug's to update.
- Images: dashboard screenshot, WithYou UI, Chaar Chithhi UI, Neurix film still.
  Placeholders used until supplied.
- Reading times: computed once real article copy exists.
