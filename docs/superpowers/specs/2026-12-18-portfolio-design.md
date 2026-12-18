# Yug Vyas: data science portfolio site — design

Date: 2026-12-18 · Status: **approved by Yug, 2026-12-18**

---

## 1. Intent

Yug Vyas is a data science / ML student in Vadodara, India, doing two degrees in parallel
(both finishing 2028):

- **B.Tech in Computer Science, ITM (SLS) Baroda**: in person, 10:00–16:30. CGPA 7.55. Hosts
  competitive-programming workshops for a college club.
- **BS in Applied AI & Data Science, IIT Jodhpur (online)**: live lectures from 17:00 most
  evenings, weekly recorded lectures, assignments and quizzes, end-of-semester exams taken in
  person at IIT Jodhpur. CGPA 7.55. Courses include data mining, data analytics, pattern
  recognition, machine learning, deep learning and programming for data science.

The site exists to get him **a data science / ML internship or job** (Summer 2027 internships
first) and to support **master's applications abroad** (applications open around autumn 2027).
Success, in his words: recruiters open his projects, and the site helps land the internship or
the admission.

### Two readers

| Reader | Time on site | Wants |
|---|---|---|
| Recruiter / hiring engineer | ~90 seconds | What did he build, is it real, is it relevant. Clicks a demo and GitHub, then leaves. |
| Admissions committee / research-minded reader | Minutes | Research-style thinking: did he question his results, measure carefully, explain clearly. |

Every project therefore has a **one-screen summary for recruiters on top** and a **full
write-up for admissions readers below it** (Yug confirmed this shape).

### The idea the whole site is built on

In nearly every project, the headline number got smaller when Yug checked it properly, and he
published the smaller one. The site's headline says so:

> **Every number on this site got _smaller_ when I checked it.**

That promise has a consequence for the build: **every number on the site links to the file it
comes from**, and the build refuses to ship a number without a source (see §7).

---

## 2. Goals, non-goals, anti-goals

**Goals**
- A recruiter understands who Yug is, what he does and sees proof within the first screen.
- Each project page makes the result checkable: links to code, data file, and (where it
  exists) a working demo.
- Each project has one interactive piece built on its real committed results.
- Motion that explains something (Yug: "it better have motions"), never decoration.
- Fast on a mid-range Android phone on Indian mobile data.
- Easy for Yug to update: projects and numbers live in content/data files, not in layout code.

**Non-goals**
- No blog at launch (the structure should allow one later).
- No contact form, no CMS, no backend, no user accounts.
- No hosted ML demos built for this site; it links to demos that already exist.

**Anti-goals (would make it a failure even if it works)**
- Any number that an interviewer could check and find inflated, mismatched or unsourced.
- Looking like a template or an "AI-generated portfolio" (skill bars, generic bento grid,
  01/02 section numbering, eyebrow labels on every heading, emoji icons).
- Motion that slows reading, plays on every scroll, or can't be turned off.
- Claims the project notes forbid (see §8).

---

## 3. Constraints

- **Honesty rules** from the five project notes (summarised in §8). They override any copy in
  this doc.
- **Privacy:** never show WithYou beta testers' names, numbers or locations; never link the
  private WithYou repo. Public contact email is `vyasyug1@gmail.com` (from his résumé).
- **Don't mention Futurense** (the partner that runs the IIT Jodhpur programme). The degree is
  "BS in Applied AI & Data Science, IIT Jodhpur (online)". The "(online)" is stated openly,
  next to the fact that it runs alongside a full-time in-person B.Tech.
- **CGPA is not on the site** (it's on the résumé PDF).
- **Accessibility:** WCAG 2.2 AA. Contrast rules in §6.2. Full keyboard use. Respect
  `prefers-reduced-motion`.
- **Licensing/attribution:** PriceXplain data is Kaggle (ruchi798, CC0); locality coordinates
  © OpenStreetMap contributors (ODbL). Knicks colours are fine; no Knicks logos or wordmarks.
- **Budget:** free hosting; the only cost is the domain (~₹900–1,200/yr), which Yug buys.
- **No deadline.** Yug wants it done properly: everything launches together.

---

## 4. Approaches considered

| Approach | Trade-offs | Verdict |
|---|---|---|
| **Astro**, static output, plain CSS, small TypeScript islands for interactive parts | Ships near-zero JS by default; Markdown/MDX content; built-in view transitions; typed content collections make "every number has a source" enforceable at build time. New framework for Yug, but close to HTML. | **Chosen by Yug.** |
| Next.js + React + Motion library | Yug knows React (MERN); Motion is the strongest animation library. Much more JS per visitor for a mostly-reading site; the prototyped motion needs no library. | Not chosen. |
| Plain HTML/CSS/JS, no framework | Nothing to learn; but layout duplicated across pages and numbers typed in several places, the exact drift the site promises against. | Not chosen. |
| Framer (no-code; 4 of his references use it) | Can't easily run interactive pieces on real data; custom domain costs ~$5–15/month; a template proves less than a hand-built site. | Dropped early. |

---

## 5. Information architecture

```
/                       Home
/work/finrag-guard      Case study
/work/veridyx           Case study
/work/pricexplain       Case study
/work/quantyx           Case study
/work/withyou           Short page ("Also built")
/about                  About
/resume.pdf             Résumé (PDF Yug supplies)
/404
```

Top navigation: **Work · About · Résumé**. (Yug's feedback merged "Work" and "Case studies".)

Project order: **FinRAG-Guard, Veridyx, PriceXplain, quantyx**, then **WithYou** under a
smaller "Also built" heading. Reason: FinRAG-Guard is newest and closest to what 2026 ML
internships ask about (RAG, LLM evaluation); Veridyx is the most research-like; PriceXplain is
classic applied ML; quantyx shows he builds the data, not just models; WithYou is his biggest
engineering piece but an Android app, so it would dilute "data science" as a main card.

---

## 6. Visual design (decided with Yug in mockups)

The approved direction is "A with C's navy band": a calm, editorial paper page with one dark
navy band for the single dramatic moment. The approved mockups are saved in
`docs/design-reference/`: `direction-v3.html` (layout and copy of the home page),
`motion-v1.html` (motion timing, with Replay buttons) and `about-photo.html` (About layout).
They are the layout reference Yug signed off; they are throwaway code, not the code to ship.
Where this doc and a mockup disagree, this doc wins (e.g. 0.84 not 0.85).

### 6.1 Tokens

| Token | Value | Use |
|---|---|---|
| `--paper` | `#F3F0E8` | Page background |
| `--navy` | `#2a3582` | Text, rules, primary buttons |
| `--night` | `#0f1433` | The featured-project band background |
| `--orange` | `#eb670e` | Accent: live dots, arrows, underlines; text only on `--night` |
| `--ink-soft` | `#4f568a` | Secondary text, mono labels |
| white | `#ffffff` | Text on navy buttons |

Builder may add 1–2 tints (e.g. hairline rules `rgba(42,53,130,.16)`), no new hues.
Charts follow the `dataviz` skill using these tokens.

### 6.2 Contrast rules (measured)

- Navy on paper 9.55:1, on white 10.88:1. Ink-soft on paper 6.08:1.
- **Orange is never small text on paper** (2.85:1). On paper it's only used for dots, arrows,
  underlines and large decorative marks.
- Orange text is allowed on `--night` (5.55:1).
- Struck-through "before" numbers are intentionally faded but must stay ≥3:1 and only at
  large-text sizes (mockup values: navy at .65 alpha on paper = 3.82:1; paper at .45 alpha on
  night = 4.06:1).

### 6.3 Typography

- Mockups use **Geist + Geist Mono**, with **Archivo** (expanded) in the navy band.
- **Open:** Geist is widely used on AI-built sites. Before building pages, show Yug Geist next
  to 1–2 more distinctive alternatives in the hero and a case-study paragraph, and let him
  pick. Self-host the chosen fonts (no Google Fonts request at runtime).
- Base body size 17–18px, line height ~1.55, measure ≤ 70ch in write-ups.

### 6.4 Style rules (Yug accepted these from the taste-skill review)

- Monospace uppercase labels **only where they label data**: the status strip, table rows,
  chart axes. Not as eyebrows above headings.
- No 01/02 section numbering; few or no kicker labels.
- Paper background stays (deliberate choice, not a default).
- Capitals only for short labels and buttons, never for sentences.
- No skill bars, no logo walls, no emoji icons (SVG icons only where needed).

### 6.5 Photo

Yug's portrait, **black & white**, cropped to head and shoulders (4:5). Original (1086×1448) is
kept out of the public repo, at `.superpowers/assets/portrait-original.jpg` (git-ignored); approved crop:
`docs/design-reference/portrait-bw.jpg` (crop box 318,150 → 918,900, greyscale,
autocontrast + slight contrast lift). Ship as AVIF/WebP + JPEG fallback, with
`width`/`height` set. Used on **About** (not on the home hero). A daylight retake against a
plain wall would be better later; not required for launch.

---

## 7. Content and the numbers registry

### 7.1 Numbers registry (the core mechanism)

All figures shown anywhere on the site come from one typed data source (e.g.
`src/data/claims.ts` or a content collection). Each entry has:

```
id, value, display (formatted string), metric (what it measures), unit,
project, source: { repo, path, commit or date, key/line }, note (optional caveat)
```

- Each displayed registry number links (subtly) to its source file on GitHub **at a pinned
  commit** (not `main`), so the link keeps showing the same value.
- **The build fails** if a referenced claim is missing or has no source.
- A before → after pair must share the same `metric` and `unit`; the build checks this.
- Live/daily numbers (quantyx) are fetched at build time and stamped with their date.

**Scope (Claude's call): what goes through the registry.** Every result metric and every
scale fact (counts of listings, filings, tests, postings, etc.) shown on the home page, a
recruiter screen, or in a write-up. Not in scope: dates and years, step numbers, chart axis
ticks, and values inside an interactive's data file (that file carries one provenance record:
source repo, command, commit, date, shown under the interactive). In MDX, scale facts and
metrics use the registry component; a lint flags bare multi-digit numbers in MDX prose so
they get either a registry reference or an explicit `<Plain>` wrapper (for years etc.).

**Verification depth (Claude's call): real check, not just presence.** For sources that are
JSON in a public repo, CI fetches the file at the pinned commit from
`raw.githubusercontent.com`, reads the value at the given key path, and fails if it differs
from `value` (tolerance 1e-9). For non-JSON sources (Markdown tables, README stats block,
line ranges), the claim stores a pinned line link and the check is schema-only; these are
listed in a CI summary for manual review. The repos are also on Yug's machine, so the same
check runs locally against the local repos at the pinned commit.

**Rounding rule (Claude's call).** `display` is always derived from the raw `value` by a
per-claim format (`pct0`, `dec2`, `int`, `intComma`), never typed. Round half away from
zero from the full-precision value, never from a pre-rounded one. Examples: 39/51 =
0.76470… → **76%**; 0.84449… → **0.84**; 0.77266… → **0.77**.
Counts that are better stated as fractions store `num`/`den` too ("39 of 51").

**Private sources (Claude's call).** A claim may have `source.kind: "private"` (WithYou's
private repo; numbers only in Yug's notes) with a short visible note, e.g. "from the
private repo, available on request". It renders without a link. The build allows it only on
the WithYou page and in About; anywhere else it fails. quantyx's run success rate is shown
only if it can be derived from public data (Actions run list via the public API); otherwise
it is left off.

### 7.2 Home page (approved content, top to bottom)

1. **Status strip:** `Yug Vyas · Data science & ML` | `Work · About · Résumé` |
   `Vadodara · <live IST clock>` | orange dot `Open to Summer 2027 internships`.
2. **Hero:**
   - Name line (bold, larger than body, clearly second to the headline):
     "Yug Vyas" + "Data science & ML student · IIT Jodhpur (online) + ITM Baroda · 2028".
   - Headline: "Every number on this site got <u>smaller</u> when I checked it." (orange
     underline drawn under "smaller").
   - Lede: "I build machine-learning systems, then try to break their results: leakage,
     duplicate data, drift, benchmarks that flatter. What's left is what I publish."
   - Buttons: **Read the FinRAG-Guard case study →** (primary), **See all work ↓**.
3. **Before → after table** (each row: project, what changed, struck old value → new value):

   | Project | Metric / what changed | Before | After | Source |
   |---|---|---|---|---|
   | FinRAG-Guard | Share of errors caught: planted errors (synthetic benchmark) → real LLM hallucinations | 91% | 76% | `FinRAG-Guard/eval/reports/checker_2026-12-18.json` (benchmark default recall 0.909, key path to confirm; `real_world.metrics.recall` 0.7647, 39 of 51) |
   | Veridyx | PR-AUC, LightGBM (portable): random split → leak-free split | 0.84 | 0.77 | `veridyx/reports/leakage_inflation.json` (`naive_pr_auc` 0.844 → `grouped_pr_auc` 0.773) |
   | PriceXplain | Underpriced "deals" found → credible after flagging likely data errors | 2,158 | 1,587 | Needs a committed summary file in the PriceXplain repo (see §9); today it is only "recomputed from the app's scoring" |

   Coda under the table: "Smaller, but true. These are the numbers I stand behind."
   Rounding rule: show 2 decimals as the file rounds them (0.844 → **0.84**, not 0.85; the
   mockup's 0.85 was a rounding slip).
4. **Navy band, fixed on FinRAG-Guard** (no rotation): "It reads AI answers like an analyst
   with the filing open." A real claim card: the sentence, the wrong figure underlined, a
   **Contradicted** stamp, the filing's real figure, the risk score. Must be a real example
   from FinRAG-Guard's demo, labelled honestly as an injected hallucination (the "Inject a
   hallucination" feature), with company, filing and page/section. Buttons: Case study · Code.
5. **Work list:** four rows (FinRAG-Guard, Veridyx, PriceXplain, quantyx), each: name,
   one-line description, 2–4 tags, honest result. quantyx carries a live badge
   ("Live · ran <time> IST · <n> roles"). Then **Also built: WithYou**.
6. **Footer:** email, GitHub, LinkedIn, résumé; a one-line note on how numbers are sourced.

### 7.3 Case-study page template

**Top: recruiter screen (one viewport on desktop)**
- Title, one-line description.
- Links: **Code** · **Demo** (only if publicly reachable without login at launch) ·
  **Write-up ↓**.
- Problem (2 lines) · What I built (2–3 lines) · Honest result (registry numbers) ·
  Stack chips · Dates and role.
- The project's interactive piece (or its static fallback on small screens if needed).

**Below: the write-up (admissions reader)**
Question → Data → Method → Results → What I checked / what broke → Limitations → What I'd do
next → How I built it.

- Write-ups are MDX; source material is the project notes and READMEs. Use `taste-copywriting`
  for plain language.
- **How I built it** includes a plain statement that the project was built with an AI coding
  assistant and that Yug can explain every decision (all five repos show `Co-Authored-By:
  Claude` commits; the notes recommend owning this).
- Images from each repo's existing figures, re-exported or redrawn to the site's style where
  practical.

### 7.4 Per project

**FinRAG-Guard** (repo `github.com/yugvyas/FinRAG-Guard`)
- One line: answers questions about SEC 10-K filings with a source after every sentence, then
  fact-checks its own answer claim by claim (supported / contradicted / unverifiable + risk).
- Key numbers: 20 filings, 10 companies; 13,247 chunks; F1 0.93 synthetic; 76% of real
  hallucinations caught with ~49% of correct claims wrongly flagged (the honest weakness);
  retrieval Recall@6 0.92 with re-rank; 433 tests.
- **Interactive:** a real checked answer; click any claim to see its verdict, evidence
  passage and risk. Data: exported JSON from FinRAG-Guard's offline answerer + checker,
  committed into the site repo with provenance (command, date, commit).
- Media: existing `docs/images/catch.gif`, optional 60–90 s video if Yug records it.

**Veridyx** (repo `github.com/yugvyas/veridyx`, app on Streamlit Community Cloud)
- One line: a fake-job-posting detector that measures why published scores are too good, and
  deploys the model that survives.
- Key numbers: leakage inflation (above); deployed model 100% precision at 24.8% recall
  (33 of 133, 0 false alarms; `artifacts/deployment.json`); live feed 1,006 quantyx postings,
  0 flagged, PSI 0.41 (null result *is* the finding).
- **Interactive:** "review desk" slider over `reports/threshold_capacity.json`
  `capacity_sweep` (6 capacity steps) plus the minimum-expected-cost point: shows flagged,
  caught, missed, false alarms, precision, recall as the desk size changes. (The PR-curve
  file holds only a summary, so a free threshold slider is not possible without a new export.)
- Link to quantyx: show that Veridyx scores quantyx's live postings.

**PriceXplain** (repo URL to confirm, see §9)
- One line: explainable fair-price engine for Indian residential listings; every price is
  broken down factor by factor.
- Key numbers: 14,372 listings, 4 cities; MdAPE 15.3%, R² (log) 0.714; per-city 10–19%;
  27 tests. Lead with MdAPE and R² (log), never R² (₹).
- **Leakage story told accurately:** leaky R² 0.967 → 0.931 after the fix, on the earlier
  synthetic dataset with raw price (commit `2e718e9`). The later 0.714 is a different
  dataset (real Kaggle listings) and metric (R² on log price, commit `a11ad37`). Never present
  0.97 → 0.71 as one change.
- **Interactive:** pick one of ~6–10 real listings; a "dimension string" builds from the base
  price, each grouped SHAP factor scaling it, ending exactly on the fair price. Data: a small
  export from the cross-fit models (`models/artifacts/crossfit.pkl`) to JSON, committed.
- Demo link only once the Streamlit app is public.

**quantyx** (repo `github.com/yugvyas/quantyx`, dashboard `yugvyas.github.io/quantyx/`)
- One line: a self-updating pipeline that measures the Indian data/AI job market every
  morning and refuses to publish when its own data tests fail.
- **Live numbers** at build time from the README `<!-- STATS:START -->` block (unique
  postings, companies, days, last run date). Plus run success rate if obtainable without a
  token, otherwise from the notes with its date.
- **Interactive:** live proof strip + one skills chart from committed data (builder picks the
  source file in the repo; must be reproducible from the repo).
- Language rules: "data-quality / drift tripwires", never "statistical drift detection";
  "regex dictionary of 109 skills", presented as a deliberate choice.

**WithYou** (short page)
- One line: an Android safety app for women in India, built solo (Kotlin/Compose, Node.js,
  Postgres). Private beta with 7 women; ~2,060 automated tests; tested on two real phones.
- Screenshots (test account only) and the demo video when Yug makes them; until then a short
  text page with the architecture and two engineering stories.
- **No repo link** while it's private. Landing page link `raksha-b87a.onrender.com` is
  optional (it sleeps on the free tier).
- Rules: 6 time slots; no NCRB; "16 women surveyed"; "private beta", never "launched";
  the safety score is rule-based, not ML.

### 7.5 About page

- Black & white portrait (§6.5) beside text.
- Draft headline "Two degrees, one evening shift." (open: Yug hasn't reacted yet).
- Both degrees, the daily schedule, the CP workshops, what he's looking for (Summer 2027
  DS/ML internships, then a master's abroad), skills **linked to the project that proves
  them** (e.g. LightGBM → Veridyx, dbt → quantyx, RAG → FinRAG-Guard), plus a short "also
  comfortable with" line (Java, C++ for DSA, MERN, Kotlin).
- Contact: email, GitHub `github.com/yugvyas`, LinkedIn
  `linkedin.com/in/yug-vyas-052b43324/`, résumé PDF.

---

## 8. Honesty rules (from the project notes; binding on all copy)

- No "production", "deployed at scale", "users", "customers", uptime or latency claims for
  any project. Veridyx app and WithYou beta are described exactly as they are.
- FinRAG-Guard: never "detects 93% of hallucinations"; say "F1 0.93 on a synthetic
  benchmark; 76% of real hallucinations caught". No "fine-tuned", no "works with GPT-4/Claude"
  (untested live), no "LLM judge" results.
- Veridyx: don't claim "caught real fraud"; don't say "selected" for ML Bubble.
- PriceXplain: no "web scraping at scale"; "fair asking price" (2020 asking prices), not
  market price; no 0.93/12.9% figures.
- quantyx: no PSI/KS/statistical drift; no ML skill extraction; no cross-source dedup; no
  hosting cost figure.
- WithYou: rules in §7.4.
- Same story everywhere: site, résumé, LinkedIn and READMEs use the same numbers.

---

## 9. Pre-launch housekeeping (outside this repo; blocks the relevant links)

These are in Yug's other repos. The site launches only when its links don't look broken.

**Who does what (Claude's call).** All five repos and their notes are on Yug's machine
(`~/quantyx`, `~/Veridyx`, `~/raksha`, `~/Downloads/priceXplain`,
`~/Downloads/FinRAG-Guard`), so the builder has read access to code, results and notes.
- **Claude** writes the data exports (FinRAG-Guard checked answer + band claim, PriceXplain
  dimension-string JSON and deal-finder summary) and the doc fixes as commits on a branch in
  each repo, using that repo's own environment. No API keys are needed (FinRAG-Guard's
  offline answerer). Yug reviews; nothing is pushed to his other repos without his OK.
- **Yug** does what needs his accounts or hands: making the PriceXplain Streamlit app public,
  pushing, screenshots and video, the résumé PDF, buying the domain.
- The site is built against the real exports. Stub data is allowed only behind a
  `STUB` flag that the build refuses in production.

- **PriceXplain:** make the Streamlit app public (then add the Demo link); update
  `docs/PROJECT_OVERVIEW.md` (old 0.931/12.9%, "web scraping at scale"); commit a
  deal-finder summary file (e.g. `reports/deal_finder_summary.json`: threshold, deals,
  verify-flagged, credible) so the home-page row has a source; export the dimension-string
  JSON; fix Story A wording in his private notes (it conflates the leakage fix with the
  dataset switch). Confirm the public repo URL.
- **quantyx:** push commit `05b81ea`; fix stale numbers in `PRODUCT.md`; set the repo's
  website field.
- **Veridyx:** fix the deck's links to `mayanksharma/trusthire`; make sure the CI badge is
  green; wake the Streamlit app before sharing.
- **FinRAG-Guard:** export the band's example claim and the interactive's checked answer.
  Optional: record the 60–90 s video.
- **WithYou:** screenshots on a test account; optional demo video.
- **Résumé:** update numbers (12,000+ roles, 2,300+ companies, 41 dbt tests, etc.) and export
  the PDF for `/resume.pdf`.
- **Domain:** Yug buys `yugvyas.com` (or `.dev`).

---

## 10. Motion (prototype approved: "feels about right")

Built on CSS transitions/animations and the Web Animations API; a small helper only where a
sequence needs it. Curves from Emil Kowalski's guide:

- `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
- `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`
- `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`

Rules: animate only `transform` and `opacity` (plus CSS custom properties driving
`scaleX`); never `transition: all`; never `scale(0)` (start ≥ 0.95); UI feedback ≤ 300 ms;
nothing animates on high-frequency actions; nothing moves inside write-up body text.

**Home hero (plays once on load):**
1. Headline words rise in: opacity 420 ms, translate 560 ms, ease-out, 45 ms stagger.
2. Orange underline draws under "smaller".
3. Each table row: strike draws across the old value → arrow slides in → new value counts
   **down** from old to new over 900 ms (ease-out-quart). Rows stagger 260 ms.
4. Coda fades in last.

**Navy band (plays once when 45% visible):** underline the wrong figure (~350 ms) →
Contradicted stamp scales 0.95 → 1 (~850 ms) → evidence appears (~1050 ms) → risk bar fills
to its value with a count (~1250 ms).

**Interaction:** buttons press to `scale(.97)` over 160 ms; work-list rows nudge on hover,
only under `(hover: hover) and (pointer: fine)`.

**Page transitions:** Astro view transitions. The project name morphs from the work list into
the case-study title (shared element). Default cross-fade elsewhere, short.

**Case studies:** charts draw once when they enter view; result numbers count once; nothing
else moves.

**Reduced motion:** everything renders in its final state immediately; view transitions
become instant.

Before launch, run the `improve-animations` skill as an audit of the built site.

---

## 11. Technical decisions

| Decision | Choice | Whose call |
|---|---|---|
| Framework | Astro, static output, TypeScript | Yug |
| Styling | Plain CSS with custom properties (tokens §6.1); no Tailwind | Claude |
| Interactive parts | Astro islands in vanilla TS (or Preact if one needs state); hand-built SVG charts, no chart library | Claude |
| Content | MDX case studies in a content collection; numbers from the registry (§7.1) | Claude |
| Repo | New public repo under `github.com/yugvyas` (e.g. `portfolio`); the site's own code is part of the portfolio | Claude |
| Hosting | GitHub Pages via GitHub Actions; custom domain | Claude |
| Daily refresh | GitHub Actions cron rebuilds daily after quantyx's run (~08:00 IST), pulling live numbers; a failed fetch keeps the last good values and shows their date | Claude |
| Analytics | GoatCounter (free, no cookies, no banner) | Claude |
| SEO/sharing | Per-page title/description; Open Graph image per project; `Person` JSON-LD; sitemap | Claude |
| Fonts | Self-hosted; final family per §6.3 | Yug (open) |

**Deployment authority (Yug decided, 2026-12-18):** Claude sets it up on Yug's GitHub
account (`yugvyas`, signed in on this machine): creates the public site repo, turns on
GitHub Pages and the Actions workflows (build, checks, daily rebuild). Yug does what needs
his own sign-up or payment: buying the domain (`.com` vs `.dev` decided at purchase time,
kept configurable in one place until then), adding its DNS records with Claude's exact
values, and creating the GoatCounter account. Pushes to his *other* repos still need his OK
each time (§9).

**Performance budget:** home page JS ≤ 50 KB gzipped; LCP < 2.0 s on a mid-range Android on
4G; CLS < 0.05; Lighthouse ≥ 95 on all four scores; images AVIF/WebP with explicit sizes.

**Quality checks:** the registry check (§7.1) in CI; link check (no broken or private links);
axe accessibility check; Lighthouse CI; a visual check of every page at 375 px and 1440 px.

---

## 12. Open items

1. **Font** (§6.3): Yug picks after a side-by-side.
2. **About headline** "Two degrees, one evening shift.": Yug to react.
3. **FinRAG-Guard band example:** needs a real exported claim (§9).
4. **PriceXplain:** public app, summary file, repo URL (§9).

## 13. Left to the builder

Component structure, file layout, exact spacing scale, responsive breakpoints, chart
details within the tokens, OG image design, 404 copy, and the wording of write-ups from the
project notes (within §8's rules).
