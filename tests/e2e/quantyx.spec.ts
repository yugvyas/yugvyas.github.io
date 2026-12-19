import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Task 16: the quantyx write-up, its live strip and the skills chart (spec §7.4, §8, §10).

const PAGE = '/work/quantyx';
const SHA = /^https:\/\/github\.com\/yugvyas\/quantyx\/(blob|commit)\/[0-9a-f]{40}/;
const squash = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

test.describe('live strip', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows a run date, roles, companies and days, linked to a 40-hex commit', async ({ page }) => {
    await page.goto(PAGE);
    const strip = page.locator('[data-live-strip]');
    await expect(strip).toBeVisible();
    await expect(strip.locator('time')).toHaveText(/^\d{1,2} [A-Z][a-z]{2} \d{4}$/);
    await expect(strip.locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T/);
    await expect(strip).toContainText(/roles/);
    await expect(strip).toContainText(/companies/);
    await expect(strip).toContainText(/days/);
    const commit = strip.locator('a.commit');
    expect(await commit.getAttribute('href')).toMatch(/^https:\/\/github\.com\/yugvyas\/quantyx\/commit\/[0-9a-f]{40}$/);
    for (const a of await strip.locator('a.claim').all()) expect(await a.getAttribute('href')).toMatch(SHA);
  });

  test('says plainly when the numbers are not today’s', async ({ page }) => {
    await page.goto(PAGE);
    const strip = page.locator('[data-live-strip]');
    const stale = await strip.getAttribute('data-stale');
    if (stale === 'true') await expect(strip).toContainText(/Roles, companies and days are from .*; today’s numbers couldn’t be fetched/);
    else await expect(strip.locator('.stale-note')).toHaveCount(0);
  });
});

test.describe('skills chart', () => {
  test.use({ reducedMotion: 'reduce' });

  test('is an image with a summary, a caption and direct labels', async ({ page }) => {
    await page.goto(PAGE);
    const svg = page.locator('[data-skill-trend] [role="img"]');
    await expect(svg).toHaveCount(1);
    const name = await svg.getAttribute('aria-labelledby');
    expect(name).toBeTruthy();
    const summary = squash(await page.locator(`#${name!.split(' ').join(', #')}`).allTextContents().then((t) => t.join(' ')));
    expect(summary).toMatch(/Machine Learning/);
    await expect(page.locator('[data-skill-trend] figcaption')).toBeVisible();
    await expect(page.locator('[data-skill-trend] .series-label')).toHaveCount(5);
    await expect(page.locator('[data-skill-trend] .provenance a')).toHaveAttribute(
      'href',
      'https://github.com/yugvyas/quantyx/blob/f6ef8eea1910ad30a2ef819c31cedfc1056dd93a/site/stats.json',
    );
  });

  test('every line has at least 3:1 contrast against the paper', async ({ page }) => {
    await page.goto(PAGE);
    const ratios = await page.locator('[data-skill-trend] .series-line').evaluateAll((els) => {
      const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
      const lum = ([r, g, b]: number[]) => {
        const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const probe = document.createElement('div');
      probe.style.color = 'var(--paper)';
      document.body.append(probe);
      const paper = rgb(getComputedStyle(probe).color);
      probe.remove();
      return els.map((el) => {
        const cs = getComputedStyle(el);
        const [r, g, b, a = 1] = rgb(cs.stroke);
        let alpha = a * Number(cs.opacity) * Number(cs.strokeOpacity || 1);
        for (let p = el.parentElement; p; p = p.parentElement) alpha *= Number(getComputedStyle(p).opacity);
        const mix = [r, g, b].map((v, i) => v * alpha + paper[i] * (1 - alpha));
        const [hi, lo] = [lum(mix), lum(paper)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
      });
    });
    expect(ratios).toHaveLength(5);
    for (const r of ratios) expect(r).toBeGreaterThanOrEqual(3);
  });

  test('is fully drawn under reduced motion', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('[data-skill-trend]').scrollIntoViewIfNeeded();
    for (const line of await page.locator('[data-skill-trend] .series-line').all()) {
      expect(parseFloat(await line.evaluate((el) => getComputedStyle(el).strokeDashoffset || '0'))).toBe(0);
    }
  });

  test('draws once in view with motion, and ends fully drawn', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('[data-skill-trend]').scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.locator('[data-skill-trend] .series-line').evaluateAll((els) =>
          els.every((el) => parseFloat(getComputedStyle(el).strokeDashoffset || '0') === 0),
        ),
      )
      .toBe(true);
  });

  test('is fully drawn without JavaScript', async ({ browser }) => {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.goto(PAGE);
    for (const line of await page.locator('[data-skill-trend] .series-line').all()) {
      expect(parseFloat(await line.evaluate((el) => getComputedStyle(el).strokeDashoffset || '0'))).toBe(0);
    }
    await page.close();
  });
});

test.describe('the write-up', () => {
  test.use({ reducedMotion: 'reduce' });

  test('never says PSI, KS or statistical drift, nor claims ML extraction or cross-source dedup', async ({ page }) => {
    await page.goto(PAGE);
    const text = squash(await page.locator('body').textContent());
    expect(text).not.toMatch(/\bPSI\b/);
    expect(text).not.toMatch(/\bKS\b/);
    expect(text.toLowerCase()).not.toContain('statistical drift');
    expect(text).not.toMatch(/\bproduction\b/i);
    expect(text).not.toMatch(/deduplicat\w* across sources|cross-source dedup/i);
    expect(text).toContain('data-quality / drift tripwires');
    await expect(page.locator('#write-up')).not.toContainText('Write-up coming soon');
  });

  test('sources the 109 skills as a claim and calls the regex dictionary a choice', async ({ page }) => {
    await page.goto(PAGE);
    const w = page.locator('#write-up');
    const a = w.locator('a.claim', { hasText: /^109$/ }).first();
    await expect(a).toBeVisible();
    expect(await a.getAttribute('href')).toMatch(SHA);
    await expect(w).toContainText(/regex dictionary/);
    await expect(w).toContainText(/deliberate/);
  });

  test('links Veridyx, admits the AI assistant, and pins every claim', async ({ page }) => {
    await page.goto(PAGE);
    const w = page.locator('#write-up');
    await expect(w.locator('a[href="/work/veridyx"]')).toHaveCount(1);
    await expect(w).toContainText('AI coding assistant');
    const claims = await w.locator('a.claim').all();
    expect(claims.length).toBeGreaterThanOrEqual(5);
    for (const c of claims) expect(await c.getAttribute('href')).toMatch(SHA);
  });

  test('has all eight sections', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('#write-up h2')).toHaveText([
      'Question',
      'Data',
      'Method',
      'Results',
      'What I checked',
      'Limitations',
      'What I’d do next',
      'How I built it',
    ]);
  });
});

for (const width of [360, 1440]) {
  test(`no colour-contrast violations at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(PAGE);
    await page.evaluate(() => document.fonts.ready);
    const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(results.violations.map((v) => v.nodes.map((n) => n.target))).toEqual([]);
    expect(results.incomplete.filter((r) => r.id === 'color-contrast')).toEqual([]);
  });
}

test('no horizontal scroll at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(PAGE);
  await page.evaluate(() => document.fonts.ready);
  const { scroll, inner } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(scroll).toBeLessThanOrEqual(inner);
});

test('recruiter facts fit in 900px at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(PAGE);
  const bottom = await page.locator('.recruiter .meta-row').evaluate((el) => el.getBoundingClientRect().bottom);
  expect(bottom).toBeLessThanOrEqual(900);
});

test('survives a client-router round trip', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => ((window as unknown as { __same: boolean }).__same = true));
  for (let visit = 0; visit < 2; visit++) {
    await page.locator('#work').getByRole('link', { name: 'quantyx', exact: true }).click();
    await expect(page).toHaveURL(/\/work\/quantyx$/);
    expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same)).toBe(true);
    await page.locator('[data-skill-trend]').scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.locator('[data-skill-trend] .series-line').evaluateAll((els) =>
          els.length === 5 && els.every((el) => parseFloat(getComputedStyle(el).strokeDashoffset || '0') === 0),
        ),
      )
      .toBe(true);
    await page.locator('header').getByRole('link', { name: /Yug Vyas/ }).first().click();
    await expect(page).toHaveURL(/\/$/);
  }
});
