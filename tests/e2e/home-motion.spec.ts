import { test, expect, type Page } from '@playwright/test';

// Spec §10: the hero plays once per tab session; the band plays once when 45% visible.
// The server HTML always carries the final values; motion only hides and replays them.

const BEFORE = ['91%', '0.84', '2,158'];
const FINAL = ['76%', '0.77', '1,587'];
const FORMAT = [/^\d+%$/, /^\d\.\d\d$/, /^\d{1,3}(,\d{3})*$/];
const asNumber = (s: string) => Number(s.replace(/[%,]/g, ''));

declare global {
  interface Window {
    __motion: { attrSeen: boolean; frames: string[][] };
  }
}

/** Records whether data-motion was ever set, and every text each "after" value showed. */
async function recordMotion(page: Page) {
  await page.addInitScript(() => {
    const rec: Window['__motion'] = { attrSeen: false, frames: [[], [], []] };
    window.__motion = rec;
    const check = () => {
      if (document.documentElement?.dataset.motion === 'home') rec.attrSeen = true;
      document.querySelectorAll('.honest-table .new').forEach((n, i) => {
        const f = rec.frames[i];
        const t = n.textContent ?? '';
        if (t && f[f.length - 1] !== t) f.push(t);
      });
    };
    new MutationObserver(check).observe(document, {
      attributes: true,
      childList: true,
      subtree: true,
      characterData: true,
    });
  });
}

/** Running animations other than the always-on live dots and a client-router cross-fade. */
const runningMotion = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((a) => {
        const effect = a.effect as KeyframeEffect | null;
        if (effect?.pseudoElement?.startsWith('::view-transition')) return false;
        return a.playState === 'running' && !effect?.target?.closest('.dot');
      }).length,
  );

const nextFrames = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/** The page as it must look with no motion: final text, nothing hidden or undrawn. */
async function expectFinalNow(page: Page) {
  const state = await page.evaluate(() => {
    const opacity = (el: Element) => Number(getComputedStyle(el).opacity);
    const drawn = (el: Element | null) => (el ? getComputedStyle(el, '::after').transform : 'missing');
    return {
      motion: document.documentElement.getAttribute('data-motion'),
      motionBand: document.documentElement.getAttribute('data-motion-band'),
      news: [...document.querySelectorAll('.honest-table .new')].map((n) => n.textContent),
      risk: document.querySelector('.band .risk-value')?.textContent,
      hidden: [...document.querySelectorAll('[data-reveal]')].filter((el) => opacity(el) !== 1).length,
      transformed: [...document.querySelectorAll('.hero .word, .ba-arrow, .coda, .stamp, .evidence')].filter(
        (el) => getComputedStyle(el).transform !== 'none',
      ).length,
      underline: drawn(document.querySelector('[data-underline]')),
      strike: drawn(document.querySelector('.before-after .old')),
      mark: drawn(document.querySelector('.band mark')),
      fill: getComputedStyle(document.querySelector('.band .fill')!).transform,
      riskRaw: (document.querySelector('.band .fill') as HTMLElement).style.getPropertyValue('--risk'),
    };
  });
  expect(state.motion).toBeNull();
  expect(state.motionBand).toBeNull();
  expect(state.news).toEqual(FINAL);
  expect(state.risk).toBe('0.82');
  expect(state.hidden).toBe(0);
  expect(state.transformed).toBe(0);
  // Drawn lines at full length: scaleX(1) is the identity matrix (or no transform at all).
  for (const t of [state.underline, state.strike, state.mark]) {
    expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(t);
  }
  // The bar is drawn at the raw risk (0.818), shown rounded as 0.82.
  expect(state.riskRaw).toBe('0.818');
  expect(state.fill).toBe('matrix(0.818, 0, 0, 1, 0, 0)');
}

test.describe('home motion, first visit', () => {
  test('the hero hides before first paint, counts each "after" value down from the old one, and settles by 3.5 s', async ({
    page,
  }) => {
    await recordMotion(page);
    await page.goto('/');
    const t0 = Date.now();
    const left = () => Math.max(1, 3500 - (Date.now() - t0));

    // Right after load the sequence is under way: every "after" value is hidden or not yet final.
    const early = await page
      .locator('.honest-table .new')
      .evaluateAll(
        (els, finals) =>
          els.map((el, i) => el.textContent !== finals[i] || Number(getComputedStyle(el).opacity) < 1),
        FINAL,
      );
    expect(early).toEqual([true, true, true]);
    expect(await runningMotion(page)).toBeGreaterThan(0);

    const news = page.locator('.honest-table .new');
    for (const [i, text] of FINAL.entries()) {
      await expect(news.nth(i)).toHaveText(text, { timeout: left() });
    }
    await page.waitForTimeout(left());
    expect(await runningMotion(page)).toBe(0);

    const rec = await page.evaluate(() => window.__motion);
    // The head script set data-motion before the page was drawn.
    expect(rec.attrSeen).toBe(true);
    for (const [i, frames] of rec.frames.entries()) {
      // Server text, then the old value, then a count down that ends on the server text.
      const from = frames.indexOf(BEFORE[i]);
      expect(from, `row ${i} frames: ${frames.join(' ')}`).toBeGreaterThan(-1);
      const counted = frames.slice(from);
      expect(counted.at(-1)).toBe(FINAL[i]);
      expect(counted.length, `row ${i} shows values between old and new`).toBeGreaterThan(2);
      for (const f of counted) expect(f).toMatch(FORMAT[i]);
      for (let k = 1; k < counted.length; k++) {
        expect(asNumber(counted[k])).toBeLessThanOrEqual(asNumber(counted[k - 1]));
      }
    }

    // Once settled the hero is exactly the static page (the band still waits to be seen).
    const hero = await page.evaluate(() => ({
      words: [...document.querySelectorAll('.hero .word')].every(
        (w) => getComputedStyle(w).opacity === '1' && getComputedStyle(w).transform === 'none',
      ),
      coda: getComputedStyle(document.querySelector('.honest-table .coda')!).opacity,
      motion: document.documentElement.getAttribute('data-motion'),
    }));
    expect(hero).toEqual({ words: true, coda: '1', motion: null });
  });

  test('the band waits until it is 45% visible, then stamps and counts the risk within 2 s', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    const stamp = page.locator('.band .stamp');
    const risk = page.locator('.band .risk-value');
    // Out of view, the card is held in its start state.
    await expect(page.locator('html')).toHaveAttribute('data-motion-band', '');
    expect(await stamp.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');

    await page.locator('.band .claim-card').scrollIntoViewIfNeeded();
    const t0 = Date.now();
    await expect(stamp).toHaveCSS('opacity', '1', { timeout: 2000 });
    await expect(risk).toHaveText('0.82', { timeout: Math.max(1, 2000 - (Date.now() - t0)) });
    await expect(page.locator('.band .fill')).toHaveCSS('transform', 'matrix(0.818, 0, 0, 1, 0, 0)');
    await expect(page.locator('html')).not.toHaveAttribute('data-motion-band');
  });

  test('on a screen tall enough to show the band at load, it plays after the hero has started', async ({ page }) => {
    await recordMotion(page);
    await page.setViewportSize({ width: 1280, height: 2600 });
    await page.goto('/');
    expect(await page.evaluate(() => window.__motion.attrSeen)).toBe(true);
    const stamp = page.locator('.band .stamp');
    await expect(stamp).toHaveCSS('opacity', '1', { timeout: 3000 });
    await expect(page.locator('.band .risk-value')).toHaveText('0.82');
    await expect.poll(() => runningMotion(page), { timeout: 3500 }).toBe(0);
    await expectFinalNow(page);
  });

  test('if the motion script never runs, the page still shows everything within 3 s', async ({ page }) => {
    await recordMotion(page);
    // Serve the home page without its motion module (it is inlined, so cut it out of the HTML).
    await page.route('/', async (route) => {
      const response = await route.fetch();
      let html = await response.text();
      const open = '<script type="module">';
      for (let at = html.indexOf(open); at !== -1; at = html.indexOf(open, at + 1)) {
        const end = html.indexOf('</script>', at) + '</script>'.length;
        if (html.slice(at, end).includes('home-played')) {
          html = html.slice(0, at) + html.slice(end);
          break;
        }
      }
      expect(html.match(/home-played/g)).toHaveLength(1); // only the head gate is left
      await route.fulfill({ response, body: html });
    });
    await page.goto('/');
    expect(await page.evaluate(() => window.__motion.attrSeen)).toBe(true);
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', /.*/, { timeout: 3500 });
    await expectFinalNow(page);
  });
});

test.describe('home motion, later visits in the same tab', () => {
  test('a reload shows the final page at once, with no data-motion and no animation', async ({ page }) => {
    await page.goto('/');
    await page.locator('.band .claim-card').scrollIntoViewIfNeeded();
    await recordMotion(page);
    await page.reload();
    expect(await page.evaluate(() => window.__motion.attrSeen)).toBe(false);
    await expectFinalNow(page);
    expect(await runningMotion(page)).toBe(0);
  });

  test('a client-router visit mid-sequence cancels it and lands on the final page', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto('/');
    await page.waitForTimeout(1500); // the rows are counting
    expect(await runningMotion(page)).toBeGreaterThan(0);

    await page.evaluate(() => ((window as unknown as { __sameDocument: boolean }).__sameDocument = true));
    const swapped = page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          document.addEventListener('astro:after-swap', () => resolve(), { once: true }),
        ),
    );
    await page.getByRole('banner').getByRole('link', { name: 'Yug Vyas' }).click();
    await swapped;
    await page.waitForLoadState();
    expect(await page.evaluate(() => (window as unknown as { __sameDocument?: boolean }).__sameDocument)).toBe(true);
    await nextFrames(page);
    await expectFinalNow(page);
    expect(await runningMotion(page)).toBe(0);
    // Nothing left over from the cancelled sequence touches the new page.
    await page.waitForTimeout(2500);
    await expectFinalNow(page);
    expect(errors).toEqual([]);
  });
});

test.describe('home motion with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('everything is final at load: no data-motion and no animations', async ({ page }) => {
    await recordMotion(page);
    await page.goto('/');
    expect(await page.evaluate(() => window.__motion.attrSeen)).toBe(false);
    await expectFinalNow(page);
    // Let the live dots' near-zero-length animations end (base.css), then nothing may run.
    await nextFrames(page);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
});

test.describe('home motion without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('everything is final at load', async ({ page }) => {
    await page.goto('/');
    await expectFinalNow(page);
  });
});
