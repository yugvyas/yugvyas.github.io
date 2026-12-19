// Case-study motion (spec §10): the result numbers count up once, the first time they are seen.
// Nothing else on the page moves.
//
// The server HTML holds the final values. The head script in Base.astro sets
// html[data-motion="case"] before the page is drawn (on a full load, and right after a
// client-router swap) only when motion is allowed and this case study has not played in this tab;
// case-motion.css hides the values under it. Here each value is swapped to 0 and the attribute
// comes off, so the reader sees 0, then the count, which ends on the server text.
import { countDown, keepName, onceVisible, preset, restore } from './motion';
import { formatValue } from '../lib/claims/format';
import type { Format } from '../lib/claims/types';

const root = document.documentElement;
const COUNT_MS = 900;
const STAGGER_MS = 120;

/** The slug of the case study at `path`, as the head script reads it. */
const caseSlug = (path: string) => path.match(/^\/work\/([a-z0-9-]+)\/?(?:index\.html)?$/)?.[1];

const markPlayed = (slug: string): void => {
  try {
    sessionStorage.setItem(`case-played:${slug}`, '1');
  } catch {
    // Storage blocked: the head script will not start motion again anyway.
  }
};

let visit: AbortController | undefined;

function start() {
  if (root.dataset.motion !== 'case') return;
  // Opened in a background tab (no one is watching): show the final values now.
  if (document.visibilityState === 'hidden') return stop();
  const slug = caseSlug(location.pathname);
  const results = document.querySelector('.results');
  try {
    if (!slug || !results) return;
    markPlayed(slug);
    visit = new AbortController();
    const signal = visit.signal;

    const values = [...results.querySelectorAll<HTMLElement>('[data-count-up]')].map((el) => {
      const target = el.querySelector<HTMLElement>('.claim') ?? el;
      const fmt = (n: number) => formatValue(n, el.dataset.countFormat as Format);
      const release = keepName(target);
      // Set while the value is still hidden, so it never flashes its final text.
      preset(target, fmt(0));
      return { target, fmt, to: Number(el.dataset.countTo), release };
    });

    const counts: { cancel(): void }[] = [];
    signal.addEventListener(
      'abort',
      () => {
        counts.forEach((c) => c.cancel());
        values.forEach((v) => (restore(v.target), v.release()));
      },
      { once: true },
    );

    onceVisible(
      results,
      0.5,
      () => {
        const now = performance.now();
        values.forEach((v, i) => {
          const count = countDown(v.target, 0, v.to, COUNT_MS, v.fmt, now + i * STAGGER_MS);
          counts.push(count);
          void count.finished.then(v.release);
        });
      },
      signal,
    );
  } catch (e) {
    stop(); // a failure shows the final values rather than leaving anything hidden
    throw e;
  } finally {
    delete root.dataset.motion;
  }
}

function stop() {
  visit?.abort();
  visit = undefined;
  if (root.dataset.motion === 'case') delete root.dataset.motion;
}

// A module script runs once per document. It starts on the page it first loads with, and on
// every later client-router visit to a case study.
document.addEventListener('astro:before-swap', stop);
document.addEventListener('astro:page-load', start);
start();
