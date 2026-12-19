// Home motion (spec §10), ported from docs/design-reference/motion-v1.html.
//
// The server HTML is the final page. The inline head script in Base.astro sets
// html[data-motion="home"] before first paint only when motion is allowed and the hero has
// not played in this tab; home-motion.css hides the start states under it. Here every
// element gets a WAAPI animation from its start state with fill: 'backwards' (it holds that
// state through its delay), then the attribute comes off. Finished animations drop away and
// the plain CSS, the final page, shows. No inline styles are left behind.
import { EASE_OUT, countDown, onceVisible, preset, restore } from './motion';
import { formatValue } from '../lib/claims/format';
import type { Format } from '../lib/claims/types';

const root = document.documentElement;
const HERO_FLAG = 'home-played';
const BAND_FLAG = 'band-played';

const played = (key: string): boolean => {
  try {
    return sessionStorage.getItem(key) !== null;
  } catch {
    return true;
  }
};
const markPlayed = (key: string): void => {
  try {
    sessionStorage.setItem(key, '1');
  } catch {
    // Storage blocked: the head script will not start motion again anyway.
  }
};

const OPACITY: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
const DRAW: Keyframe[] = [{ '--draw': 0 }, { '--draw': 1 }];
const from = (transform: string): Keyframe[] => [{ transform }, { transform: 'none' }];

/** One page visit's motion: everything it starts is stopped by aborting `signal`. */
function sequence(signal: AbortSignal) {
  const stoppers: { cancel(): void }[] = [];
  const timers: number[] = [];
  signal.addEventListener(
    'abort',
    () => {
      timers.forEach(clearTimeout);
      stoppers.forEach((s) => s.cancel());
    },
    { once: true },
  );

  return {
    play(el: Element | null, frames: Keyframe[], duration: number, delay: number, easing = EASE_OUT) {
      if (el) stoppers.push(el.animate(frames, { duration, delay, easing, fill: 'backwards' }));
    },
    /** Counts el (its data-count-* hooks) from its old value to its own text, starting at `delay`. */
    count(el: HTMLElement | null, delay: number, ms: number) {
      if (!el) return;
      const target = el.querySelector<HTMLElement>('.claim') ?? el;
      const { countFrom, countTo, countFormat } = el.dataset;
      const fmt = (n: number) => formatValue(n, countFormat as Format);
      const release = keepName(target);
      // Set the start value now, while the element is still hidden, so it never flashes its final text.
      preset(target, fmt(Number(countFrom)));
      stoppers.push({ cancel: () => (restore(target), release()) });
      // Due on the clock, not when the timer fires: a background tab runs timers late.
      const due = performance.now() + delay;
      timers.push(
        window.setTimeout(() => {
          const count = countDown(target, Number(countFrom), Number(countTo), ms, fmt, due);
          stoppers.push(count);
          void count.finished.then(release);
        }, delay),
      );
    },
  };
}

/**
 * While a number counts, screen readers get its final value, not "was 91%, now 87%".
 * A link (the claim's source) is named by aria-label; anything else is hidden and a
 * visually hidden copy of the final text stands in. Returns the undo.
 */
function keepName(el: HTMLElement): () => void {
  const text = el.textContent ?? '';
  if (el instanceof HTMLAnchorElement) {
    el.setAttribute('aria-label', text);
    return () => el.removeAttribute('aria-label');
  }
  const stand = Object.assign(document.createElement('span'), { className: 'visually-hidden', textContent: text });
  el.setAttribute('aria-hidden', 'true');
  el.after(stand);
  return () => {
    el.removeAttribute('aria-hidden');
    stand.remove();
  };
}

type Sequence = ReturnType<typeof sequence>;
const $ = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = document) => scope.querySelector<T>(sel);

/** §10 hero: words rise, "smaller" is underlined, each row strikes and counts down, coda last. */
function playHero(s: Sequence) {
  const words = document.querySelectorAll('.hero .word');
  words.forEach((w, i) => {
    s.play(w, OPACITY, 420, i * 45, 'ease');
    s.play(w, from('translateY(0.35em)'), 560, i * 45);
  });
  const settled = words.length * 45;
  s.play($('.hero [data-underline]'), DRAW, 520, settled + 260);

  const rowsAt = settled + 600;
  const pairs = document.querySelectorAll('.honest-table .before-after');
  pairs.forEach((pair, i) => {
    const strike = rowsAt + i * 260;
    const reveal = strike + 220;
    s.play($('.old', pair), DRAW, 380, strike);
    const arrow = $<SVGElement>('.ba-arrow', pair);
    s.play(arrow, OPACITY, 260, reveal, 'ease');
    s.play(arrow, from('translateX(-6px)'), 320, reveal);
    const value = $('.new', pair);
    s.play(value, OPACITY, 260, reveal, 'ease');
    s.count(value, reveal, 900);
  });

  const coda = $('.honest-table .coda');
  const codaAt = rowsAt + pairs.length * 260 + 900;
  s.play(coda, OPACITY, 500, codaAt, 'ease');
  s.play(coda, from('translateY(6px)'), 500, codaAt);
}

/** §10 band: underline the wrong figure, stamp it, show the evidence, fill the risk bar. */
function playBand(s: Sequence, card: Element) {
  s.play($('mark', card), DRAW, 420, 350);
  const stamp = $('.stamp', card);
  s.play(stamp, OPACITY, 220, 850, 'ease');
  s.play(stamp, from('scale(0.95)'), 320, 850);
  const evidence = $('.evidence', card);
  s.play(evidence, OPACITY, 300, 1050, 'ease');
  s.play(evidence, from('translateX(-6px)'), 380, 1050);
  const fill = $('.fill', card);
  if (fill) {
    const risk = fill.style.getPropertyValue('--risk');
    s.play(fill, [{ transform: 'scaleX(0)' }, { transform: `scaleX(${risk})` }], 600, 1250);
  }
  const value = $('.risk-value', card);
  s.play(value, OPACITY, 200, 1250, 'ease');
  s.count(value, 1250, 600);
}

let visit: AbortController | undefined;

function start() {
  if (root.dataset.motion !== 'home') return;
  // No WAAPI, or opened in a background tab (no one is watching): show the final page now.
  if (typeof root.animate !== 'function' || document.visibilityState === 'hidden') return stop();
  try {
    markPlayed(HERO_FLAG);
    visit = new AbortController();
    const s = sequence(visit.signal);
    playHero(s);

    const card = $('.band .claim-card');
    if (card && !played(BAND_FLAG)) {
      root.dataset.motionBand = ''; // keeps the card in its start state until it is seen
      onceVisible(
        card,
        0.45,
        () => {
          try {
            markPlayed(BAND_FLAG);
            playBand(s, card);
          } finally {
            delete root.dataset.motionBand; // whatever happened, the card is never left hidden
          }
        },
        visit.signal,
      );
    }
  } catch (e) {
    stop(); // a failure shows the final page rather than leaving anything hidden
    throw e;
  } finally {
    // The animations now hold every start state, so the CSS one can go in the same frame.
    delete root.dataset.motion;
  }
}

function stop() {
  visit?.abort();
  visit = undefined;
  delete root.dataset.motion;
  delete root.dataset.motionBand;
}

// Module scripts run once, after parsing. Motion only ever plays on a full load of "/";
// a client-router visit swaps in a page without data-motion, so it shows the final state.
document.addEventListener('astro:before-swap', stop);
start();
