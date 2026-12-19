import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PINNED_BLOB = /^https:\/\/github\.com\/yugvyas\/[^/]+\/blob\/[0-9a-f]{40}\//;

const ROWS = [
  { project: 'FinRAG-Guard', before: '91%', after: '76%' },
  { project: 'Veridyx', before: '0.84', after: '0.77' },
  { project: 'PriceXplain', before: '2,158', after: '1,587' },
];

const WORK = [
  { name: 'FinRAG-Guard', slug: 'finrag-guard' },
  { name: 'Veridyx', slug: 'veridyx' },
  { name: 'PriceXplain', slug: 'pricexplain' },
  { name: 'quantyx', slug: 'quantyx' },
];

const squash = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

test.describe('home page', () => {
  // These check the page's content and its final look. The load motion (home-motion.spec.ts)
  // replays the numbers and holds the band until seen; reduced motion shows the final page at once.
  test.use({ reducedMotion: 'reduce' });

  test('has exactly one h1, the headline, with "smaller" underlined by a drawn line', async ({ page }) => {
    await page.goto('/');
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
    expect(squash(await h1.textContent())).toBe('Every number on this site got smaller when I checked it.');

    const word = h1.locator('[data-underline]');
    await expect(word).toHaveText('smaller');
    const style = await word.evaluate((el) => ({
      decoration: getComputedStyle(el).textDecorationLine,
      after: getComputedStyle(el, '::after').content,
      afterBg: getComputedStyle(el, '::after').backgroundColor,
    }));
    // Not text-decoration: Task 11 draws the line in with a transform.
    expect(style.decoration).toBe('none');
    expect(style.after).not.toBe('none');
    expect(style.afterBg).toBe('rgb(235, 103, 14)');
  });

  test('name line and lede follow the approved copy', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('.hero');
    await expect(hero).toContainText('Yug Vyas');
    await expect(hero).toContainText('Data science & ML student · IIT Jodhpur (online) + ITM Baroda · 2028');
    await expect(hero).toContainText(
      "I build machine-learning systems, then try to break their results: leakage, duplicate data, drift, benchmarks that flatter. What's left is what I publish.",
    );
  });

  test('buttons: primary opens the FinRAG-Guard case study, secondary jumps to the work list; both 44px tall', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    const primary = page.getByRole('link', { name: 'Read the FinRAG-Guard case study' });
    const secondary = page.getByRole('link', { name: 'See all work' });
    await expect(primary).toHaveAttribute('href', '/work/finrag-guard');
    await expect(secondary).toHaveAttribute('href', '#work');
    await expect(page.locator('#work')).toHaveCount(1);
    for (const button of [primary, secondary]) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await expect(button.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    }
  });

  test('the before/after table shows each row, and every value links to its file at a pinned commit', async ({
    page,
  }) => {
    await page.goto('/');
    const rows = page.locator('.honest-table tbody tr');
    await expect(rows).toHaveCount(3);
    for (const [i, row] of ROWS.entries()) {
      const tr = rows.nth(i);
      await expect(tr).toContainText(row.project);
      await expect(tr.locator('.old')).toHaveText(row.before);
      await expect(tr.locator('.new')).toHaveText(row.after);
      const links = tr.locator('.before-after a');
      await expect(links).toHaveCount(2);
      for (const link of await links.all()) {
        expect(await link.getAttribute('href')).toMatch(PINNED_BLOB);
      }
    }
    await expect(page.locator('.honest-table')).toContainText(
      'Smaller, but true. These are the numbers I stand behind.',
    );
  });

  test('screen readers hear "was … now …" for each row, without changing the visual', async ({ page }) => {
    await page.goto('/');
    const pairs = page.locator('.honest-table .before-after');
    await expect(pairs).toHaveCount(3);
    for (const [i, row] of ROWS.entries()) {
      const pair = pairs.nth(i);
      expect(squash(await pair.textContent())).toBe(`was ${row.before}, now ${row.after}`);
      // Drawn, the pair is just the two numbers.
      const drawn = await pair.evaluate((el) => {
        const copy = el.cloneNode(true) as HTMLElement;
        copy.querySelectorAll('.visually-hidden').forEach((h) => h.remove());
        return copy.textContent;
      });
      expect(squash(drawn)).toBe(`${row.before}${row.after}`);
      for (const hidden of await pair.locator('.visually-hidden').all()) {
        const box = await hidden.boundingBox();
        expect(box === null || (box.width <= 1 && box.height <= 1)).toBe(true);
      }
    }
  });

  test('after values carry count-from/count-to hooks for Task 11', async ({ page }) => {
    await page.goto('/');
    const news = page.locator('.honest-table .new');
    await expect(news).toHaveCount(3);
    const hooks = await news.evaluateAll((els) =>
      els.map((el) => ({
        from: Number((el as HTMLElement).dataset.countFrom),
        to: Number((el as HTMLElement).dataset.countTo),
        format: (el as HTMLElement).dataset.countFormat,
      })),
    );
    expect(hooks[0]).toEqual({ from: 0.909, to: 39 / 51, format: 'pct0' });
    expect(hooks[1].format).toBe('dec2');
    expect(hooks[1].from).toBeCloseTo(0.8445, 4);
    expect(hooks[1].to).toBeCloseTo(0.7727, 4);
    expect(hooks[2]).toEqual({ from: 2158, to: 1587, format: 'intComma' });
    expect(await page.locator('[data-reveal]').count()).toBeGreaterThan(10);
  });

  test('the navy band shows the injected FinRAG-Guard example from the data file', async ({ page }) => {
    await page.goto('/');
    const band = page.locator('.band');
    await expect(band.getByRole('heading', { level: 2 })).toHaveText(
      'It reads AI answers like an analyst with the filing open.',
    );
    await expect(band).toContainText('Contradicted');
    // The honest label sits in the card's caption and uses the word "injected".
    expect(squash(await band.locator('figcaption').textContent())).toMatch(
      /^Injected test: I changed one figure in a real 10-K sentence\. The checker caught it\./,
    );
    await expect(band).toContainText('Walmart Inc.');
    await expect(band).toContainText('FY2025 10-K');
    await expect(band).toContainText('Item 1, Business');
    await expect(band.locator('mark')).toHaveText('$74.1 billion');
    await expect(band.locator('.evidence strong')).toHaveText('$90.2 billion');
    await expect(band.locator('.risk')).toContainText('Risk');
    await expect(band.locator('.risk')).toContainText('0.82');

    const source = band.locator('a[href*="band_example.json"]');
    await expect(source).toHaveCount(1);
    expect(await source.getAttribute('href')).toBe(
      'https://github.com/yugvyas/FinRAG-Guard/blob/2b0f2ac03c7fe6d70a790b76a6c9dad3ffa657d7/docs/portfolio/band_example.json',
    );
    expect(await source.getAttribute('href')).toMatch(PINNED_BLOB);

    await expect(band.getByRole('link', { name: 'Case study' })).toHaveAttribute('href', '/work/finrag-guard');
    await expect(band.getByRole('link', { name: 'Code' })).toHaveAttribute(
      'href',
      'https://github.com/yugvyas/FinRAG-Guard',
    );
  });

  test('focus on the navy band is visible (orange ring)', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('.band').getByRole('link', { name: 'Code' });
    await link.focus();
    const ring = await link.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), color: s.outlineColor };
    });
    expect(ring.style).toBe('solid');
    expect(ring.width).toBeGreaterThanOrEqual(2);
    expect(ring.color).toBe('rgb(235, 103, 14)');
  });

  test('the work list has four rows, each linking to its case study with tags and an honest result', async ({
    page,
  }) => {
    await page.goto('/');
    const list = page.locator('#work');
    await expect(list.getByRole('heading', { level: 2 })).toHaveCount(1);
    const rows = list.locator('.work-row');
    await expect(rows).toHaveCount(4);
    for (const [i, { name, slug }] of WORK.entries()) {
      const row = rows.nth(i);
      await expect(row.getByRole('link', { name, exact: true })).toHaveAttribute('href', `/work/${slug}`);
      const tags = await row.locator('.tags li').count();
      expect(tags).toBeGreaterThanOrEqual(2);
      expect(tags).toBeLessThanOrEqual(4);
      await expect(row.locator('.desc')).not.toBeEmpty();
      expect(await row.locator('.result a').getAttribute('href')).toMatch(PINNED_BLOB);
    }
    await expect(rows.nth(0).locator('.result')).toContainText('76%');
    await expect(rows.nth(1).locator('.result')).toContainText('0.77');
    await expect(rows.nth(2).locator('.result')).toContainText('1,587');
  });

  test('work descriptions carry no numbers (a form name like "10-K" is not a number)', async ({ page }) => {
    await page.goto('/');
    for (const desc of await page.locator('#work .desc').allTextContents()) {
      expect(desc.replaceAll('10-K', '')).not.toMatch(/\d/);
    }
  });

  test('also built: WithYou, linking to its short page', async ({ page }) => {
    await page.goto('/');
    const also = page.locator('.also-built');
    await expect(also).toContainText('Also built');
    await expect(also.getByRole('link', { name: 'WithYou' })).toHaveAttribute('href', '/work/withyou');
    expect(await also.textContent()).not.toMatch(/\d/);
  });

  test('no link points at the private WithYou repo', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    expect(hrefs.filter((h) => h.includes('yugvyas/raksha'))).toEqual([]);
  });

  test('no arrow glyphs in visible text; arrows are hidden SVGs', async ({ page }) => {
    await page.goto('/');
    const text = await page.evaluate(() => document.body.innerText);
    expect(text).not.toMatch(/[→↓↗←↑]/);
    for (const svg of await page.locator('main svg').all()) {
      await expect(svg).toHaveAttribute('aria-hidden', 'true');
    }
  });

  test('every link has an accessible name', async ({ page }) => {
    await page.goto('/');
    const results = await new AxeBuilder({ page }).withRules(['link-name']).analyze();
    expect(results.violations).toEqual([]);
    const checked = results.passes.find((p) => p.id === 'link-name')?.nodes.length ?? 0;
    expect(checked).toBe(await page.locator('a[href]').count());
  });

  for (const width of [360, 768, 1440]) {
    test(`no horizontal scroll at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const { scroll, inner } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        inner: window.innerWidth,
      }));
      expect(scroll).toBeLessThanOrEqual(inner);
    });
  }

  for (const width of [360, 1440]) {
    test(`no colour-contrast violations at ${width}px, band included`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(results.violations.map((v) => v.nodes.map((n) => n.target))).toEqual([]);
      expect(results.incomplete.filter((r) => r.id === 'color-contrast')).toEqual([]);
      // Guard against a vacuous pass: the band, the faded "before" values and the work list were measured.
      const checked = (results.passes.find((p) => p.id === 'color-contrast')?.nodes ?? [])
        .map((n) => `${n.target.join(' ')} ${n.html}`)
        .join('\n');
      for (const text of ['It reads AI answers', 'Contradicted', 'figcaption', '$74.1 billion', '> s > .claim', 'Smaller, but true', 'Selected work', '.live-badge']) {
        expect(checked).toContain(text);
      }
    });
  }
});

test.describe('home page, live badge', () => {
  // Motion allowed: a fresh run's dot must really pulse.
  test('quantyx shows when it last ran; a stale run says "Last run" and its dot stays still', async ({ page }) => {
    await page.goto('/');
    const badge = page.locator('#work .live-badge');
    await expect(badge).toHaveCount(1);
    const stale = (await badge.getAttribute('data-stale')) === 'true';
    const text = squash(await badge.innerText());
    const animating = await badge
      .locator('.dot')
      .evaluate((el) => el.getAnimations({ subtree: true }).some((a) => a.playState === 'running'));
    if (stale) {
      expect(text).toMatch(/^Last run \d{1,2} [A-Z][a-z]{2} \d{4} · [\d,]+ roles$/i);
      expect(animating).toBe(false);
    } else {
      expect(text).toMatch(/^Live · ran \d{2}:\d{2} IST · [\d,]+ roles$/i);
      expect(animating).toBe(true);
    }
    expect(await badge.locator('a').getAttribute('href')).toMatch(PINNED_BLOB);
  });
});

test.describe('home page without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  const isShown = (page: Page, selector: string) =>
    page.locator(selector).first().evaluate((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility === 'visible' && Number(s.opacity) === 1;
    });

  test('headline, table and band render in their final state', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.honest-table tbody tr')).toHaveCount(3);
    for (const selector of ['h1', '.honest-table', '.band .claim-card', '.band mark', '.band .stamp', '#work']) {
      expect(await isShown(page, selector), selector).toBe(true);
    }
    for (const el of await page.locator('[data-reveal]').all()) {
      expect(await el.evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(1);
    }
    await expect(page.locator('.honest-table .new').first()).toHaveText('76%');
  });
});
