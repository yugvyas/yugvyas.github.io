# Portfolio Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Yug Vyas's portfolio as a New York Times–style newspaper front page with per-project article pages, arguing the positioning "Data Scientist & Developer."

**Architecture:** Hand-written static HTML/CSS/JS. No framework, no build step, no runtime dependencies. `index.html` is the front page; six article pages live under `work/`. All navigation is same-page anchors except article links. One stylesheet drives the whole system through CSS custom properties, with a `prefers-color-scheme` dark theme. Verification is a shell harness (`verify.sh`) plus manual render checks — there is no unit-test framework, because unit tests on static markup would be theatre.

**Tech Stack:** HTML5, CSS3 (Grid, custom properties, `clamp()`), vanilla JS (two small scripts), Chomsky woff (self-hosted), Source Serif 4 + Libre Franklin (Google Fonts), bash + python3 for verification, GitHub Pages for deploy.

**Spec:** `docs/superpowers/specs/2026-08-22-portfolio-design.md`

## Global Constraints

Every task's requirements implicitly include this section.

- **Forbidden URLs.** `github.com/<third-party>/<placeholder>` and `<placeholder-demo>.example.com` must never appear in any file. Veridyx ships with **no links at all**.
- **quantyx figures** are pulled from the live README stats block at `https://raw.githubusercontent.com/yugvyas/quantyx/main/README.md`, never hand-typed and never rounded. If unavailable, the ticker is **omitted**, not approximated.
- **Masthead is real text in an `<h1>`** — never an image, never `background-image`.
- **Excluded content:** CGPA, diet, gym, physical build. "Full-Stack Software Developer" may appear only inside the Neurix entry as job history, never as headline framing.
- **No analytics, no tracking, no third-party embeds.**
- **No build step and no site dependencies.** Dev-only tooling (`npx`, `python3`) is fine.
- **Type:** masthead Chomsky `clamp(38px, 7vw, 72px)` / `letter-spacing: .035em`; headlines and body Source Serif 4; furniture Libre Franklin.
- **Scale:** lead hed 44 · secondary 28 · rail 22 · article body 17 · dek 15 · kicker 10 · byline 11.
- **Palette:** `#121212` text · `#363636` dek · `#666` meta · `#567b95` link blue · `#e2e2e2` hairlines · `#148033` ticker positive.
- **Standfirst copy, verbatim:** `YUG VYAS · DATA SCIENTIST & DEVELOPER · VADODARA, INDIA`
- **Accessibility:** contrast ≥ 4.5:1 both themes, Lighthouse accessibility ≥ 95, visible focus rings, semantic landmarks.
- **Every task ends with `./verify.sh` passing before commit.**

---

## File Structure

| File | Responsibility |
|---|---|
| `index.html` | Front page: header chrome, main well, right rail, opinion, about, footer |
| `work/quantyx.html` … `work/neurix.html` | Six article pages, same structure |
| `assets/css/main.css` | Tokens, typography, themes, base elements |
| `assets/css/front.css` | Front-page grid and story blocks only |
| `assets/css/article.css` | Article page layout only |
| `assets/js/dateline.js` | Renders today's date in the meta row |
| `assets/js/ticker.js` | Fetches quantyx README stats; omits ticker on failure |
| `assets/fonts/chomsky.woff` | Self-hosted masthead font |
| `verify.sh` | Forbidden-URL scan + required-content checks |
| `scripts/check_links.py` | Resolves and validates every internal link |

CSS is split three ways because the front page and article pages share tokens but nothing else; keeping their layout rules apart means a change to the grid cannot break article typography.

---

### Task 1: Repository scaffold, fonts, and verification harness

**Files:**
- Create: `.gitignore`, `verify.sh`, `scripts/check_links.py`, `assets/fonts/chomsky.woff`
- Create: `index.html` (stub only)

**Interfaces:**
- Consumes: nothing (first task)
- Produces: `./verify.sh` exits 0 on pass, 1 on failure. Every later task runs it. `scripts/check_links.py` takes no arguments, scans from repo root.

- [ ] **Step 1: Initialize the repository**

```bash
cd /Users/pareshvyas/YugVyas
git init
mkdir -p assets/css assets/js assets/fonts assets/img work scripts
```

- [ ] **Step 2: Write `.gitignore`**

```
.superpowers/
.DS_Store
*.log
```

- [ ] **Step 3: Download the Chomsky font**

```bash
curl -sL -A "Mozilla/5.0" -e "https://fonts.cdnfonts.com/" \
  -o assets/fonts/chomsky.woff \
  "https://fonts.cdnfonts.com/s/29135/Chomsky.woff"
```

- [ ] **Step 4: Verify the font downloaded intact**

```bash
file assets/fonts/chomsky.woff && ls -l assets/fonts/chomsky.woff
```

Expected: `Web Open Font Format`, size ≈ 118584 bytes. If it is HTML or under 10 KB, the download failed — stop and report rather than proceeding with a broken font.

- [ ] **Step 5: Write `scripts/check_links.py`**

```python
#!/usr/bin/env python3
"""Validate that every internal link in the site resolves to a real file."""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HREF = re.compile(r'(?:href|src)="([^"]+)"')
failures = []

for html in ROOT.rglob("*.html"):
    if ".superpowers" in html.parts:
        continue
    for target in HREF.findall(html.read_text(encoding="utf-8")):
        if target.startswith(("http://", "https://", "mailto:", "#", "data:")):
            continue
        path = target.split("#", 1)[0].split("?", 1)[0]
        if not path:
            continue
        resolved = (html.parent / path).resolve()
        if not resolved.exists():
            failures.append(f"{html.relative_to(ROOT)} -> {target}")

if failures:
    print("FAIL: unresolved internal links")
    for f in failures:
        print(f"  {f}")
    sys.exit(1)

print("PASS: all internal links resolve")
```

- [ ] **Step 6: Write `verify.sh`**

```bash
#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")"
fail=0

echo "== forbidden URLs =="
FORBIDDEN=("<third-party>/<placeholder>" "<placeholder-demo>.example.com")
for url in "${FORBIDDEN[@]}"; do
  hits=$(grep -rn -F "$url" \
      --include='*.html' --include='*.css' --include='*.js' --include='*.md' \
      --exclude-dir='.superpowers' --exclude-dir='docs' --exclude-dir='.git' . || true)
  if [ -n "$hits" ]; then
    echo "FAIL: forbidden URL '$url' found:"
    echo "$hits"
    fail=1
  fi
done
[ "$fail" -eq 0 ] && echo "PASS: no forbidden URLs"

echo "== excluded content =="
EXCLUDED=("CGPA" "7.55" "<diet-term>" "<fitness-term>")
for term in "${EXCLUDED[@]}"; do
  hits=$(grep -rni -F "$term" --include='*.html' \
      --exclude-dir='.superpowers' --exclude-dir='docs' . || true)
  if [ -n "$hits" ]; then
    echo "FAIL: excluded term '$term' found:"
    echo "$hits"
    fail=1
  fi
done
[ "$fail" -eq 0 ] && echo "PASS: no excluded content"

echo "== masthead is real text =="
if [ -f index.html ]; then
  if ! grep -q '<h1[^>]*class="masthead"' index.html; then
    echo "FAIL: index.html has no <h1 class=\"masthead\">"
    fail=1
  else
    echo "PASS: masthead is an h1"
  fi
fi

echo "== internal links =="
python3 scripts/check_links.py || fail=1

echo
if [ "$fail" -ne 0 ]; then
  echo "VERIFY FAILED"
  exit 1
fi
echo "VERIFY PASSED"
```

- [ ] **Step 7: Make scripts executable and create the index stub**

```bash
chmod +x verify.sh scripts/check_links.py
printf '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Yug Vyas — Data Scientist &amp; Developer</title></head>\n<body><h1 class="masthead">Yug Vyas</h1></body>\n</html>\n' > index.html
```

- [ ] **Step 8: Run the harness against a deliberately failing case**

```bash
echo '<a href="https://<placeholder-demo>.example.com">x</a>' >> index.html
./verify.sh
```

Expected: FAIL, naming the forbidden URL. This proves the guard actually fires rather than passing vacuously.

- [ ] **Step 9: Remove the bad line and confirm it passes**

```bash
git checkout index.html 2>/dev/null || printf '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Yug Vyas — Data Scientist &amp; Developer</title></head>\n<body><h1 class="masthead">Yug Vyas</h1></body>\n</html>\n' > index.html
./verify.sh
```

Expected: `VERIFY PASSED`

- [ ] **Step 10: Commit**

```bash
git add .gitignore verify.sh scripts/check_links.py assets/fonts/chomsky.woff index.html
git commit -m "chore: scaffold repo, self-host Chomsky, add verification harness"
```

---

### Task 2: CSS foundation — tokens, fonts, themes

**Files:**
- Create: `assets/css/main.css`
- Modify: `index.html`

**Interfaces:**
- Produces: CSS custom properties consumed by every later task —
  `--fg`, `--fg-dek`, `--fg-meta`, `--bg`, `--rule`, `--rule-strong`, `--link`, `--pos`,
  `--serif`, `--sans`, `--black`.
  Utility classes: `.masthead`, `.standfirst`, `.kicker`, `.hed`, `.dek`, `.byline`, `.wrap`.

- [ ] **Step 1: Write `assets/css/main.css`**

```css
@font-face {
  font-family: 'Chomsky';
  src: url('../fonts/chomsky.woff') format('woff');
  font-display: swap;
}

:root {
  --bg: #ffffff;
  --fg: #121212;
  --fg-dek: #363636;
  --fg-meta: #666666;
  --rule: #e2e2e2;
  --rule-strong: #121212;
  --link: #567b95;
  --pos: #148033;
  --serif: 'Source Serif 4', Georgia, 'Times New Roman', serif;
  --sans: 'Libre Franklin', system-ui, -apple-system, sans-serif;
  --black: 'Chomsky', Georgia, serif;
  --maxw: 1200px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg: #121212;
    --fg: #e9e9e9;
    --fg-dek: #c2c2c2;
    --fg-meta: #9a9a9a;
    --rule: #333333;
    --rule-strong: #e9e9e9;
    --link: #8fb3c9;
    --pos: #4caf6a;
  }
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--serif);
  -webkit-font-smoothing: antialiased;
}

.wrap { max-width: var(--maxw); margin: 0 auto; padding: 0 24px; }

a { color: inherit; text-decoration: none; }
a:hover .hed { text-decoration: underline; text-underline-offset: 3px; }
a:focus-visible { outline: 2px solid var(--link); outline-offset: 3px; }

.masthead {
  font-family: var(--black);
  font-weight: 400;
  font-size: clamp(38px, 7vw, 72px);
  letter-spacing: .035em;
  line-height: 1;
  text-align: center;
  margin: 14px 0 12px;
  white-space: nowrap;
}

.standfirst {
  text-align: center;
  padding-top: 9px;
  margin-bottom: 14px;
  border-top: 1px solid var(--rule);
  font-family: var(--sans);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: .16em;
  text-transform: uppercase;
  color: var(--fg-meta);
}
.standfirst .sep { opacity: .5; margin: 0 7px; }

.kicker {
  font-family: var(--sans);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .09em;
  text-transform: uppercase;
  color: var(--fg);
  display: inline-block;
  padding-bottom: 6px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--rule-strong);
}

.hed { font-weight: 700; line-height: 1.12; letter-spacing: -.006em; margin: 4px 0 8px; }
.dek { font-size: 15px; line-height: 1.5; color: var(--fg-dek); margin: 0 0 10px; }

.byline {
  font-family: var(--sans);
  font-size: 11px;
  letter-spacing: .07em;
  text-transform: uppercase;
  color: var(--fg-meta);
  font-weight: 500;
}

img { max-width: 100%; height: auto; display: block; }
```

- [ ] **Step 2: Link fonts and stylesheet in `index.html`**

Replace the `<head>` contents:

```html
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Yug Vyas — Data Scientist &amp; Developer</title>
<meta name="description" content="Yug Vyas — data scientist and developer based in Vadodara, India. Data pipelines, machine learning, and product work.">
<meta property="og:title" content="Yug Vyas — Data Scientist &amp; Developer">
<meta property="og:description" content="Data pipelines, machine learning, and product work.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400&family=Libre+Franklin:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/main.css">
```

- [ ] **Step 3: Serve the page and confirm the masthead renders in Chomsky**

```bash
python3 -m http.server 8080 &
open http://localhost:8080
```

Expected: "Yug Vyas" in blackletter, centered, tracked. If it renders in Georgia, the `@font-face` path is wrong — check `assets/fonts/chomsky.woff` resolves.

- [ ] **Step 4: Confirm the webfont-failure fallback**

In DevTools → Network, enable "Block request URL" for `chomsky.woff` and reload.
Expected: the name still renders legibly in Georgia. The page must never show invisible or boxed text.

- [ ] **Step 5: Run verification and commit**

```bash
./verify.sh
git add assets/css/main.css index.html
git commit -m "feat: add CSS tokens, typography, and dark theme"
```

---

### Task 3: Header chrome — top row, masthead, standfirst, meta row, nav

**Files:**
- Modify: `index.html`
- Modify: `assets/css/main.css`

**Interfaces:**
- Consumes: tokens and classes from Task 2.
- Produces: `<header class="pageheader">` with `#ticker` span (Task 10 fills it) and `#dateline` span (Task 10 fills it). Nav anchors: `#work`, `#data`, `#product`, `#experiments`, `#about`, `#contact` — later tasks must create sections with exactly these ids.

- [ ] **Step 1: Write the header markup into `<body>`**

```html
<header class="pageheader">
  <div class="wrap">
    <div class="toprow">
      <nav class="social" aria-label="Profiles">
        <a href="https://github.com/yugvyas">GitHub</a>
        <a href="https://linkedin.com/in/yug-vyas">LinkedIn</a>
        <a href="mailto:vyasyug1@gmail.com">Email</a>
      </nav>
      <div class="actions">
        <a class="btn-primary" href="mailto:vyasyug1@gmail.com?subject=Internship%20opportunity">Hire Me</a>
        <a class="btn-ghost" href="resume.pdf">Résumé</a>
      </div>
    </div>

    <h1 class="masthead">Yug Vyas</h1>

    <p class="standfirst">
      Yug Vyas<span class="sep">·</span>Data Scientist &amp; Developer<span class="sep">·</span>Vadodara, India
    </p>

    <div class="metarow">
      <div>
        <span id="dateline"></span><br>
        <a href="#work">Today's Work</a>
      </div>
      <div id="ticker" hidden></div>
    </div>

    <nav class="sections" aria-label="Sections">
      <a href="#work">Work</a>
      <a href="#data">Data &amp; ML</a>
      <a href="#product">Product</a>
      <a href="#experiments">Experiments</a>
      <a href="#about">About</a>
      <a href="#contact">Contact</a>
    </nav>
  </div>
</header>
```

- [ ] **Step 2: Append header styles to `assets/css/main.css`**

```css
.pageheader { padding-top: 14px; }

.toprow {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  font-family: var(--sans);
}
.social a {
  font-size: 10px;
  font-weight: 500;
  letter-spacing: .06em;
  text-transform: uppercase;
  margin-right: 16px;
  color: var(--fg-dek);
}
.social a:hover { text-decoration: underline; }
.actions { display: flex; gap: 8px; }
.btn-primary, .btn-ghost {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .05em;
  padding: 8px 14px;
  border-radius: 2px;
}
.btn-primary { background: var(--link); color: #fff; }
.btn-ghost { border: 1px solid var(--link); color: var(--link); }

.metarow {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  font-family: var(--sans);
  font-size: 11px;
  color: var(--fg-meta);
  line-height: 1.5;
}
.metarow a { text-decoration: underline; text-underline-offset: 2px; }
#ticker .up { color: var(--pos); font-weight: 600; }

.sections {
  display: flex;
  gap: 20px;
  justify-content: center;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 10px 0;
  margin-top: 12px;
  border-top: 1px solid var(--rule-strong);
  border-bottom: 1px solid var(--rule-strong);
  font-family: var(--sans);
  font-size: 12px;
  font-weight: 600;
}
.sections::-webkit-scrollbar { display: none; }
.sections a { white-space: nowrap; }
.sections a:hover { color: var(--link); }

@media (max-width: 640px) {
  .toprow { flex-direction: column; align-items: stretch; gap: 10px; }
  .social { text-align: center; }
  .sections { justify-content: flex-start; }
}
```

- [ ] **Step 3: Render and check at three widths**

```bash
python3 -m http.server 8080
```

Check 1440px, 1024px, 375px. Expected: masthead never wraps or overflows; nav scrolls horizontally on mobile rather than stacking; buttons stay tappable.

- [ ] **Step 4: Confirm the standfirst copy is exact**

```bash
grep -o 'Data Scientist &amp; Developer' index.html
```

Expected: one match. The standfirst is the legibility mitigation for the blackletter masthead — it is required, not decorative.

- [ ] **Step 5: Run verification and commit**

```bash
./verify.sh
git add index.html assets/css/main.css
git commit -m "feat: add masthead, standfirst, and header chrome"
```

---

### Task 4: Front-page grid and lead story (quantyx)

**Files:**
- Create: `assets/css/front.css`
- Modify: `index.html`

**Interfaces:**
- Consumes: tokens from Task 2, `#work` anchor from Task 3.
- Produces: `.frontgrid` (main well + rail), `.story`, `.story-lead`, `.rail` — consumed by Tasks 5–7.

- [ ] **Step 1: Create `assets/css/front.css`**

```css
.frontgrid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 0 28px;
  padding: 22px 0 40px;
}
.well { min-width: 0; }
.rail {
  min-width: 0;
  border-left: 1px solid var(--rule);
  padding-left: 28px;
}

.story { padding: 18px 0; border-top: 1px solid var(--rule); }
.story:first-child { border-top: 0; padding-top: 0; }
.story .hed { font-size: 28px; }

.story-lead { display: grid; grid-template-columns: 1fr 1.35fr; gap: 24px; align-items: start; }
.story-lead .hed { font-size: 44px; }
.story-lead figure { margin: 0; }
.story-lead figcaption {
  font-family: var(--sans);
  font-size: 11px;
  color: var(--fg-meta);
  margin-top: 6px;
  line-height: 1.4;
}

.twoup { display: grid; grid-template-columns: 1fr 1fr; gap: 0 24px; border-top: 1px solid var(--rule); padding-top: 18px; }
.twoup > * + * { border-left: 1px solid var(--rule); padding-left: 24px; }
.twoup .hed { font-size: 20px; }

.links {
  font-family: var(--sans);
  font-size: 11px;
  letter-spacing: .05em;
  text-transform: uppercase;
  font-weight: 600;
}
.links a { color: var(--link); margin-right: 14px; }
.links a:hover { text-decoration: underline; }
.status { font-family: var(--sans); font-size: 11px; color: var(--fg-meta); font-style: normal; }

@media (max-width: 1024px) {
  .frontgrid { grid-template-columns: 1fr; }
  .rail { border-left: 0; padding-left: 0; border-top: 1px solid var(--rule-strong); padding-top: 22px; margin-top: 10px; }
}
@media (max-width: 768px) {
  .story-lead { grid-template-columns: 1fr; }
  .story-lead .hed { font-size: 32px; }
  .twoup { grid-template-columns: 1fr; }
  .twoup > * + * { border-left: 0; padding-left: 0; border-top: 1px solid var(--rule); padding-top: 16px; margin-top: 16px; }
}
```

- [ ] **Step 2: Link the stylesheet in `index.html` `<head>`**

```html
<link rel="stylesheet" href="assets/css/front.css">
```

- [ ] **Step 3: Add the grid and lead story after `</header>`**

```html
<main class="wrap">
  <div class="frontgrid">
    <div class="well" id="work">

      <article class="story story-lead">
        <div>
          <span class="kicker">Case Study</span>
          <h2 class="hed"><a href="work/quantyx.html">A Data Pipeline That Measures India's AI Job Market — and Refuses to Publish When It's Wrong</a></h2>
          <p class="dek">quantyx ingests postings from four official APIs across a 90-board registry, transforms them with dbt on DuckDB, and republishes an Evidence.dev dashboard on a daily cron — but only if four drift tests pass. When they fail, it halts and leaves the last good site standing.</p>
          <p class="byline">By Yug Vyas &nbsp;·&nbsp; <span class="status">Live</span></p>
          <p class="links">
            <a href="https://github.com/yugvyas/quantyx">Repository</a>
            <a href="https://yugvyas.github.io/quantyx">Live dashboard</a>
          </p>
        </div>
        <figure>
          <img src="assets/img/quantyx-dashboard.png" alt="The quantyx dashboard showing hiring trends across the Indian data and AI job market." width="1200" height="750">
          <figcaption>The mission-control console design system, built for quantyx.</figcaption>
        </figure>
      </article>

    </div>
    <aside class="rail" id="product"></aside>
  </div>
</main>
```

- [ ] **Step 4: Add a placeholder image so the link check passes**

```bash
python3 - <<'PY'
import base64, pathlib
png = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)
pathlib.Path("assets/img/quantyx-dashboard.png").write_bytes(png)
PY
```

This is a 1×1 placeholder so the build is valid. Task 11 replaces it with the real screenshot.

- [ ] **Step 5: Render and check the grid**

Expected at 1440px: two-column well plus rail with a vertical hairline. At 1024px the rail drops below the well. At 375px the lead image stacks under the headline.

- [ ] **Step 6: Run verification and commit**

```bash
./verify.sh
git add assets/css/front.css index.html assets/img/quantyx-dashboard.png
git commit -m "feat: add front-page grid and quantyx lead story"
```

---

### Task 5: Main well stories — WithYou, Veridyx, and the two-up row

**Files:**
- Modify: `index.html`

**Interfaces:**
- Consumes: `.story`, `.twoup`, `.links`, `.status` from Task 4.
- Produces: `#data` anchor (on the WithYou/Veridyx group).

**Content rule for this task:** Veridyx carries **no links**. Do not add a repository or demo link to it under any circumstances — see Global Constraints.

- [ ] **Step 1: Add WithYou and Veridyx inside `.well`, after the lead story**

```html
<article class="story" id="data">
  <span class="kicker">Field Research</span>
  <h2 class="hed"><a href="work/withyou.html">Designing for Two Different Fears: What ~50 Women and a Room of Parents Taught Me About Safety Apps</a></h2>
  <p class="dek">WithYou scores risk across a time-aware 16-slot matrix. The harder problem was not the model — it was discovering that parental concern splits cleanly into a "fear half" and a "missing-you half," which want opposite things from a product. Each got its own channel.</p>
  <p class="byline">By Yug Vyas &nbsp;·&nbsp; <span class="status">Kotlin · Jetpack Compose · Node.js · Supabase · Redis</span></p>
  <p class="links"><a href="https://raksha-landing.vercel.app">Landing page</a></p>
</article>

<article class="story">
  <span class="kicker">Machine Learning</span>
  <h2 class="hed"><a href="work/veridyx.html">Catching Fraudulent Job Postings When Only 5 Percent of Them Are Fraudulent</a></h2>
  <p class="dek">Three architectures compared across ~18,000 postings — TF-IDF with logistic regression, gradient boosting on text and metadata, and a DistilBERT fine-tune — scored on PR-AUC rather than accuracy, because on a 5 percent positive class accuracy is a liar.</p>
  <p class="byline">By Yug Vyas &nbsp;·&nbsp; <span class="status">ML Bubble 2026 · Implementation underway</span></p>
</article>
```

- [ ] **Step 2: Add the two-up row after Veridyx**

```html
<div class="twoup">
  <article>
    <span class="kicker">Open Source</span>
    <h2 class="hed"><a href="work/chaar-chithhi.html">Putting a Paper Game Online, Then Discovering It Repeats Itself</a></h2>
    <p class="dek">Chaar Chithhi is live with Google OAuth, Elo ratings, and ten rank tiers. Playtesting surfaced a round-repetitiveness problem that is still unsolved.</p>
    <p class="byline">React · Vite · Socket.io · Supabase</p>
  </article>
  <article>
    <span class="kicker">Machine Learning</span>
    <h2 class="hed"><a href="work/prismkey.html">A Surrogate Model for a Reactor That Will Not Sit Still</a></h2>
    <p class="dek">Predicting product-B yield for a non-isothermal continuous-flow series reactor from five operating features, with 150 training rows, 50 hidden test rows, and exactly one submission.</p>
    <p class="byline">Unstop hackathon · RMSE-scored</p>
  </article>
</div>
```

- [ ] **Step 3: Assert Veridyx has no links**

```bash
python3 - <<'PY'
import re, sys, pathlib
html = pathlib.Path("index.html").read_text(encoding="utf-8")
block = re.search(r'<span class="kicker">Machine Learning</span>.*?Fraudulent.*?</article>', html, re.S)
assert block, "Veridyx block not found"
assert 'class="links"' not in block.group(0), "FAIL: Veridyx must carry no links"
print("PASS: Veridyx carries no links")
PY
```

Expected: `PASS: Veridyx carries no links`

- [ ] **Step 4: Run verification and commit**

```bash
./verify.sh
git add index.html
git commit -m "feat: add WithYou, Veridyx, and two-up front-page stories"
```

---

### Task 6: Right rail — communication and craft

**Files:**
- Modify: `index.html`
- Modify: `assets/css/front.css`

**Interfaces:**
- Consumes: `.rail` from Task 4.
- Produces: `.rail-item`, `.rail-lead` classes.

- [ ] **Step 1: Append rail styles to `assets/css/front.css`**

```css
.rail h2.rail-title {
  font-family: var(--sans);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .09em;
  text-transform: uppercase;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--rule-strong);
  margin: 0 0 14px;
}
.rail-item { padding: 14px 0; border-top: 1px solid var(--rule); }
.rail-item:first-of-type { border-top: 0; padding-top: 0; }
.rail-item .hed { font-size: 18px; }
.rail-lead .hed { font-size: 22px; }
.rail-lead figure { margin: 0 0 10px; }
.rail-lead figcaption {
  font-family: var(--sans);
  font-size: 10px;
  color: var(--fg-meta);
  margin-top: 5px;
}
```

- [ ] **Step 2: Fill the `<aside class="rail" id="product">` from Task 4**

```html
<h2 class="rail-title">Product &amp; Craft</h2>

<article class="rail-item rail-lead">
  <figure>
    <img src="assets/img/neurix-film.png" alt="A still from the Neurix explainer film, showing the dark cinematic research-lab treatment." width="800" height="450">
    <figcaption>Still from the 90-second explainer, animated in Jitter.</figcaption>
  </figure>
  <span class="kicker">Film</span>
  <h3 class="hed"><a href="work/neurix.html">Making a Research Lab Look Like One</a></h3>
  <p class="dek">A 60–90 second explainer for Neurix in a dark, cinematic register — plus full-stack MERN development at the studio.</p>
</article>

<article class="rail-item">
  <span class="kicker">Interface</span>
  <h3 class="hed"><a href="work/chaar-chithhi.html">Chaar Chithhi's Rank System</a></h3>
  <p class="dek">Ten rank tiers and an Elo ladder, designed in Figma and shipped on Railway and Vercel.</p>
</article>

<article class="rail-item">
  <span class="kicker">Tool</span>
  <h3 class="hed">Hacker House Goa 2026 Frame Generator</h3>
  <p class="dek">Upload a photo, get a branded graphic, share to X. Mobile-first, any aspect ratio, OG preview, and no login wall — because a login wall on a share tool defeats the tool.</p>
</article>

<article class="rail-item">
  <span class="kicker">Teaching</span>
  <h3 class="hed">A Competitive Programming Workshop for People Who Have Never Competed</h3>
  <p class="dek">Co-hosted and presented; fifteen slides with stage scripts covering Codeforces, CodeChef, and LeetCode.</p>
</article>
```

- [ ] **Step 3: Add the placeholder film still**

```bash
python3 - <<'PY'
import base64, pathlib
png = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)
pathlib.Path("assets/img/neurix-film.png").write_bytes(png)
PY
```

- [ ] **Step 4: Render and confirm the rail reads as secondary**

Expected: rail headlines are visibly smaller than well headlines; the vertical hairline separates them at ≥1024px. The rail should look important but clearly not the lead — that hierarchy is the whole argument of the page.

- [ ] **Step 5: Run verification and commit**

```bash
./verify.sh
git add index.html assets/css/front.css assets/img/neurix-film.png
git commit -m "feat: add right rail with product and craft work"
```

---

### Task 7: Experiments (Opinion), About, and footer

**Files:**
- Modify: `index.html`
- Modify: `assets/css/front.css`

**Interfaces:**
- Consumes: `.wrap`, tokens.
- Produces: `#experiments`, `#about`, `#contact` anchors — completing the six nav targets promised in Task 3.

- [ ] **Step 1: Append styles to `assets/css/front.css`**

```css
.band { border-top: 1px solid var(--rule-strong); padding: 26px 0; }
.band > h2 {
  font-family: var(--sans);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .09em;
  text-transform: uppercase;
  margin: 0 0 4px;
}
.band > .band-note { font-family: var(--sans); font-size: 12px; color: var(--fg-meta); margin: 0 0 18px; }
.opinions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0 22px; }
.opinions > * + * { border-left: 1px solid var(--rule); padding-left: 22px; }
.opinions .hed { font-size: 17px; font-style: italic; }
.about { display: grid; grid-template-columns: 2fr 1fr; gap: 28px; }
.about p { font-size: 17px; line-height: 1.6; margin: 0 0 14px; }
.about .meta-list { font-family: var(--sans); font-size: 12px; line-height: 1.9; color: var(--fg-dek); }
.sitefoot {
  border-top: 1px solid var(--rule-strong);
  padding: 22px 0 48px;
  font-family: var(--sans);
  font-size: 12px;
  color: var(--fg-meta);
}
@media (max-width: 900px) {
  .opinions { grid-template-columns: 1fr 1fr; gap: 18px; }
  .opinions > * + * { border-left: 0; padding-left: 0; }
  .about { grid-template-columns: 1fr; }
}
@media (max-width: 560px) { .opinions { grid-template-columns: 1fr; } }
```

- [ ] **Step 2: Add the three bands before `</main>`**

```html
<section class="band" id="experiments">
  <h2>Experiments</h2>
  <p class="band-note">Work at the idea and planning stage. Listed because the thinking is real, not because the code is.</p>
  <div class="opinions">
    <article>
      <h3 class="hed">Explainable AI for Insurance Risk Pricing</h3>
      <p class="dek">SHAP, LIME, Fairlearn, and DiCE counterfactuals over pricing models. A 14-week plan aimed at FAccT or AIES.</p>
    </article>
    <article>
      <h3 class="hed">Growth Curator</h3>
      <p class="dek">An agentic recommender that models aspirations and evolving identity, optimizing for human potential instead of attention.</p>
    </article>
    <article>
      <h3 class="hed">Code Comprehension Tool</h3>
      <p class="dek">Point it at a project folder and it explains the codebase in detail — built for work whose author no longer fully knows it.</p>
    </article>
    <article>
      <h3 class="hed">Satellite Methane and Flare Monitoring</h3>
      <p class="dek">A software-only submission for an energy innovation challenge, tracking gas flares from orbit.</p>
    </article>
  </div>
</section>

<section class="band about" id="about">
  <div>
    <h2>About</h2>
    <p>I am a data scientist and developer in Vadodara, Gujarat, reading for two degrees at once: a B.Tech in Computer Science and Engineering at ITM (SLS) Baroda University, and a BS in Applied AI and Data Science at IIT Jodhpur. Both finish in 2028.</p>
    <p>Most of my work sits where data engineering meets product judgement — pipelines that have to keep running unattended, models whose errors cost somebody something, and interfaces that have to explain both. I am looking for internships in data science, machine learning, and analytics.</p>
  </div>
  <div class="meta-list">
    <strong>Based in</strong><br>Vadodara, Gujarat, India<br><br>
    <strong>Languages</strong><br>English, Gujarati, Hindi<br><br>
    <strong>Tools</strong><br>Python, SQL, Node.js, React, Kotlin<br>dbt, DuckDB, Evidence.dev<br>XGBoost, SHAP, pytest<br>PostgreSQL, Redis, Supabase, Figma<br><br>
    <strong>Also</strong><br>Freelance web development and print design
  </div>
</section>

<section class="band" id="contact">
  <h2>Contact</h2>
  <p class="dek" style="font-size:17px">
    <a href="mailto:vyasyug1@gmail.com" style="color:var(--link)">vyasyug1@gmail.com</a> ·
    <a href="https://github.com/yugvyas" style="color:var(--link)">github.com/yugvyas</a> ·
    <a href="https://linkedin.com/in/yug-vyas" style="color:var(--link)">linkedin.com/in/yug-vyas</a>
  </p>
</section>
```

- [ ] **Step 3: Add the footer after `</main>`**

```html
<footer class="sitefoot">
  <div class="wrap">© 2026 Yug Vyas · Vadodara, India · Built by hand, no framework.</div>
</footer>
```

- [ ] **Step 4: Confirm every nav anchor resolves**

```bash
python3 - <<'PY'
import re, pathlib, sys
html = pathlib.Path("index.html").read_text(encoding="utf-8")
nav = re.search(r'<nav class="sections".*?</nav>', html, re.S).group(0)
missing = [a for a in re.findall(r'href="#([^"]+)"', nav) if f'id="{a}"' not in html]
if missing:
    print("FAIL: nav anchors with no target:", missing); sys.exit(1)
print("PASS: all nav anchors resolve")
PY
```

Expected: `PASS: all nav anchors resolve`

- [ ] **Step 5: Run verification and commit**

```bash
./verify.sh
git add index.html assets/css/front.css
git commit -m "feat: add experiments, about, contact, and footer"
```

---

### Task 8: Article page template — quantyx

**Files:**
- Create: `assets/css/article.css`, `work/quantyx.html`

**Interfaces:**
- Consumes: `assets/css/main.css` tokens via `../assets/css/main.css`.
- Produces: the article template every later article copies — `.article`, `.article-hed`, `.lede`, `.dropcap`, `.pull`, `.more`.

**Note on paths:** article pages sit in `work/`, so every asset reference is prefixed `../`.

- [ ] **Step 1: Create `assets/css/article.css`**

```css
.article { max-width: 720px; margin: 0 auto; padding: 30px 24px 60px; }
.article-hed { font-size: 40px; font-weight: 700; line-height: 1.13; letter-spacing: -.01em; margin: 6px 0 14px; }
.article .dek { font-size: 19px; line-height: 1.45; }
.article .byline { display: block; padding: 12px 0; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); margin-bottom: 22px; }
.lede { margin: 0 0 26px; }
.lede figcaption { font-family: var(--sans); font-size: 12px; color: var(--fg-meta); margin-top: 8px; line-height: 1.45; }
.lede figcaption em { font-style: italic; }
.article p { font-size: 17px; line-height: 1.65; margin: 0 0 20px; }
.article h2 { font-size: 24px; line-height: 1.2; margin: 34px 0 12px; }
.dropcap::first-letter { float: left; font-size: 62px; line-height: .82; font-weight: 700; margin: 4px 9px 0 0; }
.pull {
  border-top: 1px solid var(--rule-strong);
  border-bottom: 1px solid var(--rule-strong);
  padding: 16px 0;
  margin: 30px 0;
  font-size: 22px;
  line-height: 1.3;
  font-style: italic;
}
.article ul { font-size: 17px; line-height: 1.65; padding-left: 22px; }
.article li { margin-bottom: 8px; }
.backlink { font-family: var(--sans); font-size: 11px; letter-spacing: .07em; text-transform: uppercase; color: var(--link); }
.more { border-top: 1px solid var(--rule-strong); margin-top: 46px; padding-top: 18px; }
.more h2 { font-family: var(--sans); font-size: 11px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; margin: 0 0 14px; }
.more-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
.more-grid .hed { font-size: 17px; }
@media (max-width: 640px) {
  .article-hed { font-size: 30px; }
  .more-grid { grid-template-columns: 1fr; }
}
```

- [ ] **Step 2: Create `work/quantyx.html`**

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>quantyx — Yug Vyas</title>
<meta name="description" content="A self-updating data pipeline measuring the Indian data and AI job market, with drift gates that halt publication when the data looks wrong.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400&family=Libre+Franklin:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/css/main.css">
<link rel="stylesheet" href="../assets/css/article.css">
</head>
<body>

<header class="pageheader">
  <div class="wrap">
    <h1 class="masthead"><a href="../index.html">Yug Vyas</a></h1>
    <p class="standfirst">Yug Vyas<span class="sep">·</span>Data Scientist &amp; Developer<span class="sep">·</span>Vadodara, India</p>
  </div>
</header>

<main class="article">
  <p><a class="backlink" href="../index.html">← Front page</a></p>
  <span class="kicker">Case Study</span>
  <h2 class="article-hed">A Data Pipeline That Measures India's AI Job Market — and Refuses to Publish When It's Wrong</h2>
  <p class="dek">quantyx ingests postings from four official APIs across a 90-board registry, transforms them with dbt on DuckDB, and republishes an Evidence.dev dashboard daily — but only when four drift tests pass.</p>
  <p class="byline">By Yug Vyas &nbsp;·&nbsp; Python · dbt · DuckDB · GitHub Actions</p>

  <figure class="lede">
    <img src="../assets/img/quantyx-dashboard.png" alt="The quantyx dashboard showing hiring trends across the Indian data and AI job market." width="1200" height="750">
    <figcaption><em>The mission-control console design system, built for quantyx.</em></figcaption>
  </figure>

  <p class="dropcap">Most job-market dashboards are screenshots of a moment. They are built once, published, and quietly rot — the numbers stay frozen while the market moves underneath them. quantyx was built to avoid exactly that failure, which meant the hard requirement was never the charts. It was that nobody should have to touch it.</p>

  <p>A GitHub Actions cron fires at 02:30 UTC. It pulls from four official sources — the Adzuna India API, plus Greenhouse, Lever, and Ashby company boards driven by a registry of ninety boards — and commits the raw responses as JSONL. The raw layer is committed deliberately: when a downstream number looks wrong, the question is always whether the source changed or the transform did, and only versioned raw data can answer it.</p>

  <h2>The part that refuses to publish</h2>

  <p>From there, dbt models the data on DuckDB, and the dashboard rebuilds in Evidence.dev. But the publish step is conditional. Four drift tests run first, and if any of them fails, the pipeline halts and leaves the previous site live.</p>

  <p class="pull">A dashboard that is quietly wrong is worse than a dashboard that is visibly stale.</p>

  <p>That inversion is the design decision I would defend hardest. A silent failure in an automated pipeline does not announce itself — it just publishes a plausible number, and plausible wrong numbers are the ones people act on. Halting is loud, and loud is recoverable.</p>

  <h2>Testing</h2>

  <p>The repository carries 126 pytest tests and 53 dbt tests. The pytest suite covers ingestion — pagination, rate limits, schema changes at the source, and the registry loader. The dbt tests cover the modelled layer: uniqueness, referential integrity, accepted values, and freshness.</p>

  <ul>
    <li><strong>Ingestion:</strong> four APIs, ninety boards, committed as raw JSONL</li>
    <li><strong>Transform:</strong> dbt on DuckDB</li>
    <li><strong>Gate:</strong> four drift tests, publish-or-halt</li>
    <li><strong>Presentation:</strong> Evidence.dev with a custom mission-control design system</li>
  </ul>

  <p class="links" style="margin-top:26px">
    <a href="https://github.com/yugvyas/quantyx">Repository</a>
    <a href="https://yugvyas.github.io/quantyx">Live dashboard</a>
  </p>

  <section class="more">
    <h2>More from Yug Vyas</h2>
    <div class="more-grid">
      <article><h3 class="hed"><a href="withyou.html">Designing for Two Different Fears</a></h3></article>
      <article><h3 class="hed"><a href="veridyx.html">Catching Fraudulent Job Postings</a></h3></article>
      <article><h3 class="hed"><a href="chaar-chithhi.html">Putting a Paper Game Online</a></h3></article>
    </div>
  </section>
</main>

<footer class="sitefoot"><div class="wrap">© 2026 Yug Vyas · Vadodara, India</div></footer>
</body>
</html>
```

- [ ] **Step 3: Link `.links` styling into article pages**

`front.css` holds `.links`. Rather than loading the whole front-page stylesheet into articles, move the `.links` and `.status` rules from `assets/css/front.css` into `assets/css/main.css`, since both page types now use them. Cut the two rule blocks from `front.css` and paste them into `main.css` below `.byline`.

- [ ] **Step 4: Verify the article renders**

Expected: 720px measure, drop cap on the first paragraph, pull quote with rules above and below, masthead links back to the front page. `verify.sh` will fail on the three `more-grid` links until Task 9 creates those files — that is expected and is why Task 9 follows immediately.

- [ ] **Step 5: Commit**

```bash
git add assets/css/article.css assets/css/main.css assets/css/front.css work/quantyx.html
git commit -m "feat: add article template and quantyx case study"
```

---

### Task 9: Remaining article pages

**Files:**
- Create: `work/withyou.html`, `work/veridyx.html`, `work/chaar-chithhi.html`, `work/prismkey.html`, `work/neurix.html`

**Interfaces:**
- Consumes: the exact template from Task 8.

**Method:** copy `work/quantyx.html` and replace the title, meta description, kicker, headline, dek, byline, lede figure, body, links block, and the three `more-grid` entries. Keep every structural element — including the backlink, standfirst, and footer — byte-identical, so the pages stay visually consistent.

- [ ] **Step 1: Create `work/withyou.html`**

Kicker `Field Research`. Headline: *Designing for Two Different Fears: What ~50 Women and a Room of Parents Taught Me About Safety Apps*. Byline: `By Yug Vyas · Kotlin · Jetpack Compose · Node.js · Supabase · Redis · Firebase`. Links: `<a href="https://raksha-landing.vercel.app">Landing page</a>`.

Body must cover, in this order:
1. Drop-cap opening on the research: roughly fifty women interviewed, and what the interviews changed about the original assumption.
2. The time-aware 16-slot safety scoring matrix — why time of day is a first-class input rather than a modifier.
3. **The central finding, as the pull quote:** *"Parents were not describing one feeling. They were describing two, and building for the average of them would have served neither."*
4. The fear-half / missing-you-half framework and the two separate product channels it produced, including the "Ghar Se" section.
5. The in-progress SHAP/XGBoost explainability layer over the scoring matrix, using NCRB crime data and OpenStreetMap features, as a standalone repository. Mark it clearly as in progress.
6. A note that the project began as an open-ended 48-idea brainstorm and was renamed from Raksha.

- [ ] **Step 2: Create `work/veridyx.html`**

Kicker `Machine Learning`. Headline: *Catching Fraudulent Job Postings When Only 5 Percent of Them Are Fraudulent*. Byline: `By Yug Vyas · ML Bubble 2026, TE-BE Advanced Track`.

**This page contains no `<p class="links">` block at all.** Instead, close with:

```html
<p class="status" style="margin-top:26px">Implementation underway. Links will be added when the repository and hosted endpoint are public.</p>
```

Body must cover: the ~18,000-posting EMSCI/Kaggle dataset under an open licence and its ~5 percent positive class; the three architectures (TF-IDF with logistic regression, gradient boosting on text and metadata, DistilBERT fine-tune); why PR-AUC and not accuracy — as the pull quote: *"On a five percent positive class, a model that predicts 'legitimate' every time is ninety-five percent accurate and completely useless."*; SHAP attribution; the cost-optimal threshold; and the hosted inference endpoint with drift monitoring and a human review step.

- [ ] **Step 3: Create `work/chaar-chithhi.html`**

Kicker `Open Source`. Headline: *Putting a Paper Game Online, Then Discovering It Repeats Itself*. Byline: `By Yug Vyas · React · Vite · Socket.io · Supabase`. Links: repository and live site.

Body: the traditional Indian paper game and what translating it to multiplayer changed; Socket.io real-time state; Google OAuth; the Elo rating system and ten rank tiers; the Figma-designed UI; deployment across Railway and Vercel. Close honestly on the unsolved problem, as the pull quote: *"Playtesters stopped playing for the reason I least expected: not difficulty, but sameness."*

- [ ] **Step 4: Create `work/prismkey.html`**

Kicker `Machine Learning`. Headline: *A Surrogate Model for a Reactor That Will Not Sit Still*. Byline: `By Yug Vyas · Unstop hackathon`. No external links.

Body: the non-isothermal continuous-flow series reactor (A→B→C) and why product-B yield is the hard target; the five operating features; 150 training rows against 50 hidden test rows and what that scarcity forces; RMSE scoring with one submission per team; and that judging weights process insight, feature engineering, and robustness over raw score.

- [ ] **Step 5: Create `work/neurix.html`**

Kicker `Film`. Headline: *Making a Research Lab Look Like One*. Byline: `By Yug Vyas · Jitter · MERN`. No external links.

Body: the 60–90 second explainer in a dark, cinematic research-lab register, animated in Jitter; the brief of communicating "Engineering Software that Moves Industries Forward" across four pillars — blockchain development including security audits, AI/ML engineering, agentic AI and automation, and full-stack MERN — plus the General World Models research arm; and the full-stack MERN development work at the studio. Clients may be named: Vadh Tech, Loopify, Axamine AI, JSX Enterprises.

- [ ] **Step 6: Fix cross-links in every article's `more-grid`**

Each article's "More from Yug Vyas" block must link to three *other* articles, never to itself.

```bash
python3 - <<'PY'
import pathlib, re, sys
bad = []
for p in pathlib.Path("work").glob("*.html"):
    block = re.search(r'<section class="more">.*?</section>', p.read_text(encoding="utf-8"), re.S)
    if not block:
        bad.append(f"{p.name}: no more-grid"); continue
    if p.name in block.group(0):
        bad.append(f"{p.name}: links to itself")
if bad:
    print("FAIL:", *bad, sep="\n  "); sys.exit(1)
print("PASS: no article links to itself")
PY
```

- [ ] **Step 7: Run verification and commit**

```bash
./verify.sh
git add work/
git commit -m "feat: add remaining five case study articles"
```

Expected: `VERIFY PASSED` — all internal links now resolve.

---

### Task 10: Dateline and the quantyx ticker

**Files:**
- Create: `assets/js/dateline.js`, `assets/js/ticker.js`
- Modify: `index.html`

**Interfaces:**
- Consumes: `#dateline` and `#ticker` from Task 3.
- Produces: nothing consumed downstream.

**Constraint:** the ticker's numbers come from the live quantyx README stats block. If the fetch fails, returns a non-200, or the stats block cannot be parsed, the ticker stays `hidden`. Never substitute a hardcoded or rounded value.

- [ ] **Step 1: Inspect the real README stats block before writing the parser**

```bash
curl -s https://raw.githubusercontent.com/yugvyas/quantyx/main/README.md | sed -n '1,80p'
```

Read the actual stats block and note its exact markers. **The regex in Step 3 is written against a `<!-- stats:start -->` / `<!-- stats:end -->` convention; if the real README differs, adjust the parser to match what is actually there.** Do not change the fallback behaviour.

- [ ] **Step 2: Write `assets/js/dateline.js`**

```js
document.addEventListener('DOMContentLoaded', () => {
  const el = document.getElementById('dateline');
  if (!el) return;
  el.textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
});
```

- [ ] **Step 3: Write `assets/js/ticker.js`**

```js
const README = 'https://raw.githubusercontent.com/yugvyas/quantyx/main/README.md';

async function renderTicker() {
  const el = document.getElementById('ticker');
  if (!el) return;
  try {
    const res = await fetch(README, { cache: 'no-store' });
    if (!res.ok) return;                      // leave hidden
    const text = await res.text();
    const block = text.match(/<!--\s*stats:start\s*-->([\s\S]*?)<!--\s*stats:end\s*-->/);
    if (!block) return;                       // leave hidden
    const boards = block[1].match(/(\d[\d,]*)\s*boards/i);
    const jobs   = block[1].match(/(\d[\d,]*)\s*(?:postings|jobs)/i);
    const parts = [];
    if (boards) parts.push(`${boards[1]} boards`);
    if (jobs)   parts.push(`${jobs[1]} postings`);
    if (!parts.length) return;                // leave hidden
    el.innerHTML =
      `<a href="https://yugvyas.github.io/quantyx">quantyx</a> ` +
      `<span class="up">${parts.join(' · ')} ↑</span>`;
    el.hidden = false;
  } catch (_) {
    /* offline or blocked — ticker stays hidden by design */
  }
}

document.addEventListener('DOMContentLoaded', renderTicker);
```

- [ ] **Step 4: Load both scripts before `</body>` in `index.html`**

```html
<script src="assets/js/dateline.js" defer></script>
<script src="assets/js/ticker.js" defer></script>
```

- [ ] **Step 5: Test the failure path first**

In DevTools → Network, block `raw.githubusercontent.com`, then reload.
Expected: the date renders; the ticker area is **empty**, with no layout shift, no error text, and no placeholder number. This is the behaviour the spec requires, so verify it before the success path.

- [ ] **Step 6: Test the success path**

Unblock and reload. Expected: real figures from the README appear. Cross-check them against the README by eye — if the rendered number is not identical to the source, the parser is wrong. Rounding is a failure, not a cosmetic issue.

- [ ] **Step 7: Run verification and commit**

```bash
./verify.sh
git add assets/js/dateline.js assets/js/ticker.js index.html
git commit -m "feat: add live dateline and quantyx stats ticker"
```

---

### Task 11: Responsive, accessibility, and pre-publish audit

**Files:**
- Modify: any file the audit flags
- Create: `assets/img/*` (real screenshots replacing placeholders)

**Interfaces:**
- Consumes: everything.

- [ ] **Step 1: Replace placeholder images**

Replace the 1×1 placeholders at `assets/img/quantyx-dashboard.png` and `assets/img/neurix-film.png` with real screenshots, and add lede images for the other articles. Export at 1200px wide or greater. If a real image is unavailable, remove the `<figure>` entirely rather than shipping a blank box — an empty image frame reads as broken, while no image reads as a text-led story.

- [ ] **Step 2: Check all three breakpoints in both themes**

```bash
python3 -m http.server 8080
```

Check 1440 / 1024 / 375px, in light and dark (DevTools → Rendering → Emulate `prefers-color-scheme`). Confirm: masthead never overflows; rail drops below the well at 1024; two-up and opinions collapse cleanly; no horizontal body scroll at any width.

- [ ] **Step 3: Validate the HTML**

```bash
npx --yes html-validate index.html work/*.html
```

Expected: zero errors. Fix any that appear.

- [ ] **Step 4: Run Lighthouse accessibility**

```bash
npx --yes lighthouse http://localhost:8080 --only-categories=accessibility --quiet --chrome-flags="--headless"
```

Expected: score ≥ 95. Common failures to fix: missing `lang`, low contrast on `--fg-meta` in dark mode, non-descriptive link text.

- [ ] **Step 5: Verify contrast on the meta grey in both themes**

`--fg-meta` is the riskiest token — `#666` on `#fff` is 5.7:1 (passes), `#9a9a9a` on `#121212` is 7.0:1 (passes). If Lighthouse disagrees for a specific element, darken or lighten that token rather than adjusting per-element.

- [ ] **Step 6: Confirm keyboard navigation**

Tab through the whole front page. Every link must show a visible focus ring, and tab order must follow reading order.

- [ ] **Step 7: Run the full verification harness**

```bash
./verify.sh
```

Expected: `VERIFY PASSED` — no forbidden URLs, no excluded content, masthead is an `h1`, all internal links resolve.

- [ ] **Step 8: Audit outbound links by hand**

```bash
grep -rhoE 'href="https?://[^"]+"' index.html work/*.html | sed -E 's/href="//; s/"//' | sort -u
```

Open each one. Confirm every URL resolves and that no Veridyx link exists.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "fix: responsive, accessibility, and pre-publish audit"
```

---

### Task 12: Deploy to GitHub Pages

**Files:**
- Create: `.nojekyll`, `resume.pdf`

**Interfaces:**
- Consumes: the audited site from Task 11.

- [ ] **Step 1: Add the résumé and disable Jekyll**

```bash
touch .nojekyll
```

Copy the résumé PDF to `resume.pdf` at the repository root. **The current version leads with "Full-Stack Software Developer," which contradicts the site's positioning — update it to lead with Data Scientist before publishing.** If an updated PDF is not ready, remove the Résumé button from the header rather than linking a contradictory document.

- [ ] **Step 2: Create the repository and push**

```bash
gh repo create yugvyas.github.io --public --source=. --remote=origin
git add .nojekyll resume.pdf
git commit -m "chore: add resume and disable Jekyll processing"
git push -u origin main
```

- [ ] **Step 3: Enable Pages**

```bash
gh api -X POST repos/yugvyas/yugvyas.github.io/pages -f source[branch]=main -f source[path]=/ || \
  echo "Enable Pages manually: Settings → Pages → Deploy from branch → main → /"
```

- [ ] **Step 4: Verify the deployed site**

Wait for the build, then open `https://yugvyas.github.io`. Confirm: Chomsky loads over HTTPS, the ticker fetches successfully, every article page resolves, and dark mode works.

- [ ] **Step 5: Final forbidden-URL check against the live site**

```bash
for p in "" work/quantyx work/withyou work/veridyx work/chaar-chithhi work/prismkey work/neurix; do
  curl -s "https://yugvyas.github.io/$p" | grep -i "<placeholder>" && echo "FAIL: $p" || true
done
echo "Live check complete"
```

Expected: no matches. A forbidden URL reaching production is the one failure this plan most exists to prevent.

---

## Self-Review

**Spec coverage:** §1 purpose → Tasks 4–7. §2 positioning and exclusions → Global Constraints, `verify.sh` guards (Task 1), Task 5 Step 3. §3 architecture and file tree → File Structure, Tasks 1–9. §4 element mapping → Task 3 (chrome), Task 10 (ticker, dateline). §5 content hierarchy → Tasks 4–7. §6 type system → Tasks 2–3. §7 layout → Tasks 4, 8, 11. §8 accessibility → Tasks 2, 3, 11. §9 verification → Task 1 harness, Task 11 audit. §10 open items → Task 11 Step 1 (images), Task 12 Step 1 (résumé), Task 9 (reading times deliberately omitted — see below).

**Known deviation from spec:** §4 lists "4 MIN READ / actual reading time" on story blocks. Reading times are **not** implemented, because they cannot be computed until the article prose exists, and a hand-guessed reading time is exactly the kind of fabricated number §6 forbids elsewhere. Byline slots carry technology stacks and status instead. Add reading times as a follow-up once the prose is final.

**Placeholder scan:** No TBDs. The 1×1 PNGs in Tasks 4 and 6 are deliberate, named as placeholders, and explicitly replaced in Task 11 Step 1. Task 9 specifies content by exact section and supplies verbatim pull quotes rather than saying "similar to Task 8" — the structural template is repeated by file copy, which is stated explicitly.

**Type consistency:** `.hed`, `.dek`, `.kicker`, `.byline`, `.links`, `.status` defined in Task 2 and 4, used consistently through Task 9. `.links`/`.status` are relocated from `front.css` to `main.css` in Task 8 Step 3 so article pages inherit them — flagged there because it modifies an earlier task's file. Nav ids `#work`, `#data`, `#product`, `#experiments`, `#about`, `#contact` are promised in Task 3 and created in Tasks 4 (`#work`, `#product`), 5 (`#data`), and 7 (`#experiments`, `#about`, `#contact`); Task 7 Step 4 asserts all six resolve.
