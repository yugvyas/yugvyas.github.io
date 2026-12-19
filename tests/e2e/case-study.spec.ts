import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Spec §7.3 (template), §10 (result numbers count once; the project name morphs from the work
// list into the case-study title; reduced motion makes view transitions instant).

const PAGES = [
  { slug: 'finrag-guard', title: 'FinRAG-Guard', code: 'https://github.com/yugvyas/FinRAG-Guard' },
  { slug: 'veridyx', title: 'Veridyx', code: 'https://github.com/yugvyas/veridyx' },
  { slug: 'pricexplain', title: 'PriceXplain', code: 'https://github.com/yugvyas/priceXplain' },
  { slug: 'quantyx', title: 'quantyx', code: 'https://github.com/yugvyas/quantyx' },
  { slug: 'withyou', title: 'WithYou', code: undefined },
];

const SECTIONS = [
  'Question',
  'Data',
  'Method',
  'Results',
  'What I checked',
  'Limitations',
  'What I’d do next', // MDX sets the apostrophe as a typographic one
  'How I built it',
];

const FINRAG_RESULTS = ['91%', '76%'];
// The leakage pair, then the deployed model: caught, false alarms, precision.
const VERIDYX_RESULTS = ['0.84', '0.77', '33', '0', '100%'];
const PINNED_BLOB = /^https:\/\/github\.com\/yugvyas\/[^/]+\/blob\/[0-9a-f]{40}\//;
const squash = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

const resultTexts = (page: Page) => page.locator('.results [data-count-up] .claim').allTextContents();

declare global {
  interface Window {
    __case: { motions: string[]; frames: string[][]; vt: string[]; atSwap: { text: string; opacity: string }[] };
  }
}

/**
 * Records every data-motion value the page ever had, every text each result value showed,
 * and the names of view-transition pseudo-elements that animated. It survives client-router
 * visits, which keep the document.
 */
async function record(page: Page) {
  await page.addInitScript(() => {
    const rec: Window['__case'] = { motions: [], frames: [], vt: [], atSwap: [] };
    window.__case = rec;
    const check = () => {
      const m = document.documentElement?.dataset.motion;
      if (m && rec.motions.at(-1) !== m) rec.motions.push(m);
      document.querySelectorAll('.results [data-count-up] .claim').forEach((n, i) => {
        const f = (rec.frames[i] ??= []);
        const t = n.textContent ?? '';
        if (t && f.at(-1) !== t) f.push(t);
      });
    };
    new MutationObserver(check).observe(document, {
      attributes: true,
      childList: true,
      subtree: true,
      characterData: true,
    });
    // View-transition animations exist only for a few frames: sample them on every frame.
    const sample = () => {
      for (const a of document.getAnimations()) {
        const pseudo = (a.effect as KeyframeEffect | null)?.pseudoElement;
        if (pseudo?.startsWith('::view-transition') && !rec.vt.includes(pseudo)) rec.vt.push(pseudo);
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    // What the first frame after a client-router swap draws for each result value.
    document.addEventListener('astro:after-swap', () =>
      requestAnimationFrame(() => {
        rec.atSwap = [...document.querySelectorAll('.results [data-count-up]')].map((el) => ({
          text: el.querySelector('.claim')?.textContent ?? '',
          opacity: getComputedStyle(el).opacity,
        }));
      }),
    );
  });
}

test.describe('case-study pages', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const p of PAGES) {
    test(`/work/${p.slug} returns 200, has one h1 named for the project, and its own title`, async ({ page }) => {
      const response = await page.goto(`/work/${p.slug}`);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText(p.title);
      await expect(page).toHaveTitle(new RegExp(`^${p.title} · Yug Vyas`));
      expect(await page.locator('meta[name="description"]').getAttribute('content')).toBeTruthy();
      // The shared element: the h1 carries the same view-transition name as the work-list row.
      expect(await page.locator('h1').evaluate((el) => getComputedStyle(el).viewTransitionName)).toBe(
        `title-${p.slug}`,
      );
    });
  }

  test('links: Code, no Demo yet, then Write-up jumping to the write-up', async ({ page }) => {
    await page.goto('/work/finrag-guard');
    const links = page.locator('.case-links a');
    expect((await links.allTextContents()).map(squash)).toEqual(['Code', 'Write-up']);
    await expect(links.nth(0)).toHaveAttribute('href', 'https://github.com/yugvyas/FinRAG-Guard');
    await expect(links.nth(1)).toHaveAttribute('href', '#write-up');
    await expect(page.locator('#write-up')).toHaveCount(1);
    for (const svg of await links.locator('svg').all()) await expect(svg).toHaveAttribute('aria-hidden', 'true');
    const text = await page.evaluate(() => document.body.innerText);
    expect(text).not.toMatch(/[→↓↗←↑]/);
  });

  test('the recruiter screen: one line, problem, what I built, honest result, stack, dates and role', async ({
    page,
  }) => {
    await page.goto('/work/finrag-guard');
    const screen = page.locator('.recruiter');
    await expect(screen.locator('.one-line')).toContainText('SEC 10-K filings');
    for (const heading of ['Problem', 'What I built', 'Honest result']) {
      await expect(screen.getByRole('heading', { level: 2, name: heading })).toHaveCount(1);
    }
    expect(await resultTexts(page)).toEqual(FINRAG_RESULTS);
    for (const link of await page.locator('.results [data-count-up] a').all()) {
      expect(await link.getAttribute('href')).toMatch(PINNED_BLOB);
    }
    // Each number carries a short label.
    for (const label of await page.locator('.results .result-label').allTextContents()) {
      expect(squash(label).length).toBeGreaterThan(5);
    }
    expect(await screen.locator('.stack li').count()).toBeGreaterThan(1);
    await expect(screen.locator('.meta')).toContainText('Dec 2026');
    await expect(screen.locator('.meta')).toContainText('Solo project');
    // FinRAG-Guard has its claim inspector; a project without an interactive gets no empty box.
    await expect(page.locator('.interactive')).toHaveCount(1);
    await page.goto('/work/withyou');
    await expect(page.locator('.interactive')).toHaveCount(0);
  });

  test('quantyx shows its live numbers as results', async ({ page }) => {
    await page.goto('/work/quantyx');
    const values = await resultTexts(page);
    expect(values).toHaveLength(3);
    for (const v of values) expect(v).toMatch(/^\d{1,3}(,\d{3})*$/);
  });

  test('at 1440x900 the results are above the fold', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/work/finrag-guard');
    await page.evaluate(() => document.fonts.ready);
    const box = (await page.locator('.results').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(900);
  });

  test('the write-up sections come in order, as h2s', async ({ page }) => {
    for (const { slug } of PAGES) {
      await page.goto(`/work/${slug}`);
      const h2s = (await page.locator('#write-up h2').allTextContents()).map(squash);
      expect(h2s, slug).toEqual(SECTIONS);
    }
  });

  test('FinRAG-Guard says plainly that it was built with an AI coding assistant', async ({ page }) => {
    await page.goto('/work/finrag-guard');
    const section = page.locator('#write-up');
    await expect(section).toContainText('AI coding assistant');
  });

  test('the write-up has a readable measure', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/work/finrag-guard');
    const p = page.locator('#write-up p').first();
    const { size, width, ch } = await p.evaluate((el) => {
      const probe = document.createElement('span');
      probe.textContent = '0';
      el.append(probe);
      const ch = probe.getBoundingClientRect().width;
      probe.remove();
      return { size: parseFloat(getComputedStyle(el).fontSize), width: el.getBoundingClientRect().width, ch };
    });
    expect(size).toBeGreaterThanOrEqual(17);
    expect(size).toBeLessThanOrEqual(18);
    expect(width / ch).toBeLessThanOrEqual(70);
  });

  test('withyou: no Code link and nothing points at the private repo', async ({ page }) => {
    await page.goto('/work/withyou');
    await expect(page.locator('.case-links a')).toHaveText(['Write-up']);
    const hrefs = await page.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    expect(hrefs.filter((h) => /yugvyas\/raksha/i.test(h))).toEqual([]);
  });

  for (const width of [360, 1440]) {
    test(`no colour-contrast violations on /work/finrag-guard at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/work/finrag-guard');
      await page.evaluate(() => document.fonts.ready);
      const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(results.violations.map((v) => v.nodes.map((n) => n.target))).toEqual([]);
      expect(results.incomplete.filter((r) => r.id === 'color-contrast')).toEqual([]);
      const checked = (results.passes.find((p) => p.id === 'color-contrast')?.nodes ?? []).length;
      expect(checked).toBeGreaterThan(10);
    });
  }

  test('no horizontal scroll at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const { slug } of PAGES) {
      await page.goto(`/work/${slug}`);
      await page.evaluate(() => document.fonts.ready);
      const { scroll, inner } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        inner: window.innerWidth,
      }));
      expect(scroll, slug).toBeLessThanOrEqual(inner);
    }
  });
});

test.describe('result numbers', () => {
  test('with reduced motion they are final at load and nothing animates', async ({ browser }) => {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await record(page);
    await page.goto('/work/finrag-guard');
    expect(await resultTexts(page)).toEqual(FINRAG_RESULTS);
    const rec = await page.evaluate(() => window.__case);
    expect(rec.motions).toEqual([]);
    expect(rec.frames).toEqual(FINRAG_RESULTS.map((v) => [v]));
    await page.close();
  });

  test('without JavaScript they are final at load', async ({ browser }) => {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.goto('/work/finrag-guard');
    expect(await resultTexts(page)).toEqual(FINRAG_RESULTS);
    for (const el of await page.locator('.results [data-count-up]').all()) {
      expect(await el.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
    }
    await page.close();
  });

  test('on a first visit they count up from 0 once, ending on the server text, with a stable name', async ({
    page,
  }) => {
    await record(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/work/finrag-guard');
    // While counting, screen readers get the final value.
    const claims = page.locator('.results [data-count-up] .claim');
    await expect.poll(() => claims.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))).toEqual(
      FINRAG_RESULTS,
    );
    for (const [i, v] of FINRAG_RESULTS.entries()) await expect(claims.nth(i)).toHaveText(v, { timeout: 3000 });
    await expect.poll(() => claims.evaluateAll((els) => els.filter((e) => e.hasAttribute('aria-label')).length)).toBe(0);

    const rec = await page.evaluate(() => window.__case);
    // The case gate held the values before first paint; the home gate never fired here.
    expect(rec.motions).toEqual(['case']);
    for (const [i, frames] of rec.frames.entries()) {
      const from = frames.indexOf('0%');
      expect(from, frames.join(' ')).toBeGreaterThan(-1);
      const counted = frames.slice(from);
      expect(counted.at(-1)).toBe(FINRAG_RESULTS[i]);
      expect(counted.length).toBeGreaterThan(2);
      for (let k = 1; k < counted.length; k++) {
        expect(parseFloat(counted[k])).toBeGreaterThanOrEqual(parseFloat(counted[k - 1]));
      }
    }
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', /.*/);

    // Once per page per session: a reload shows the final values at once.
    await page.reload();
    expect(await resultTexts(page)).toEqual(FINRAG_RESULTS);
    expect(await page.evaluate(() => window.__case.motions)).toEqual([]);
  });

  test('if the motion script never runs, the values show within 3 s', async ({ page }) => {
    let blocked = false;
    await page.route('**/_astro/CaseStudy.astro_*.js', (route) => ((blocked = true), route.abort()));
    await page.goto('/work/finrag-guard');
    expect(blocked).toBe(true);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'case');
    expect(await page.locator('.results [data-count-up]').first().evaluate((e) => getComputedStyle(e).opacity)).toBe('0');
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', /.*/, { timeout: 3500 });
    expect(await resultTexts(page)).toEqual(FINRAG_RESULTS);
    for (const el of await page.locator('.results [data-count-up]').all()) {
      expect(await el.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
    }
  });
});

test.describe('page transitions', () => {
  test('clicking a work-list row morphs its name into the case-study title', async ({ page }) => {
    await record(page);
    await page.goto('/');
    const name = page.locator('#work .work-row').nth(1).locator('.name-text');
    expect(await name.evaluate((el) => getComputedStyle(el).viewTransitionName)).toBe('title-veridyx');
    await page.evaluate(() => {
      (window as unknown as { __same: boolean }).__same = true;
      window.__case.motions = []; // the home gate rightly fired on "/"; watch only the visit
    });
    await page.locator('#work').getByRole('link', { name: 'Veridyx', exact: true }).click();
    await expect(page).toHaveURL(/\/work\/veridyx$/);
    await expect(page.locator('h1')).toHaveText('Veridyx');
    // A client-router visit: the same document.
    expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same)).toBe(true);
    await expect.poll(() => page.evaluate(() => window.__case.vt)).toContain('::view-transition-group(title-veridyx)');
    // The count plays on a client-router visit too, and lands on the final text.
    await expect(page.locator('.results [data-count-up] .claim')).toHaveText(VERIDYX_RESULTS, { timeout: 3000 });
    const rec = await page.evaluate(() => window.__case);
    expect(rec.motions).toEqual(['case']);
    // No flash of the final values before the count: hidden, or already showing the start value.
    expect(rec.atSwap).toHaveLength(VERIDYX_RESULTS.length);
    for (const v of rec.atSwap) {
      expect(v.opacity === '0' || ['0.00', '0', '0%'].includes(v.text), JSON.stringify(v)).toBe(true);
    }
  });

  test('with reduced motion the navigation completes with no view-transition animation', async ({ browser }) => {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await record(page);
    await page.goto('/');
    await page.locator('#work').getByRole('link', { name: 'Veridyx', exact: true }).click();
    await expect(page).toHaveURL(/\/work\/veridyx$/);
    await expect(page.locator('h1')).toHaveText('Veridyx');
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const rec = await page.evaluate(() => window.__case);
    expect(rec.vt).toEqual([]);
    expect(rec.motions).toEqual([]);
    expect(await resultTexts(page)).toEqual(VERIDYX_RESULTS);
    await page.close();
  });
});
