import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Spec §6.2: navy body text, --ink-soft labels and any orange text must pass WCAG AA.
// Measured on the final page: reduced motion renders it at once (the home motion only
// fades elements in, so mid-animation opacities are transient; see home-motion.spec.ts).
test.use({ reducedMotion: 'reduce' });

for (const width of [360, 1440]) {
  test(`home has no colour-contrast violations at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();

    expect(results.violations.map((v) => v.nodes.map((n) => n.target))).toEqual([]);
    // Guard against a vacuous pass: axe must have actually measured the page's text,
    // including the soft-ink labels in the status strip and footer.
    const checked = results.passes.find((p) => p.id === 'color-contrast')?.nodes ?? [];
    expect(checked.length).toBeGreaterThan(5);
    const checkedHtml = checked.map((n) => n.html).join('\n');
    expect(checkedHtml).toContain('Open to Summer 2027 internships');
    expect(checkedHtml).toContain('Every number links to the file it comes from.');
    expect(results.incomplete.filter((r) => r.id === 'color-contrast')).toEqual([]);
  });
}
