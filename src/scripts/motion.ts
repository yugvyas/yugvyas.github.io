// Shared motion helpers (spec §10). No library: WAAPI for transform/opacity, rAF for counts.

/** Mirrors --ease-out in tokens.css (a unit test keeps the two equal). */
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

export const easeOutQuart = (t: number): number => 1 - (1 - t) ** 4;

/** The part of the Animation interface the sequencer needs. */
export interface AnimationLike {
  /** Resolves when the count ends, whether it ran out or was cancelled. */
  readonly finished: Promise<void>;
  cancel(): void;
}

// The text each element had before motion replaced it: the server-rendered final value.
const finals = new WeakMap<Node, string | null>();

/** Shows `text` in place of the element's own text until `restore` (or a count ends). */
export function preset(el: Node, text: string): void {
  if (!finals.has(el)) finals.set(el, el.textContent);
  el.textContent = text;
}

/** Puts back the element's original text, if motion replaced it. */
export function restore(el: Node): void {
  if (finals.has(el)) {
    el.textContent = finals.get(el)!;
    finals.delete(el);
  }
}

/**
 * While a number counts, screen readers get its final value, not "was 91%, now 87%".
 * A link (the claim's source) is named by aria-label; anything else is hidden and a
 * visually hidden copy of the final text stands in. Returns the undo.
 */
export function keepName(el: HTMLElement): () => void {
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

/**
 * Counts `el` from `from` to `to` over `ms` (ease-out-quart), each frame formatted by `fmt`.
 * Ends on the element's original text, never on a computed one. Progress is measured in time
 * from `startedAt` (performance.now() clock), not in frames: a background tab gets no frames,
 * so when the page is shown again a count that is already over snaps to its final text.
 */
export function countDown(
  el: HTMLElement,
  from: number,
  to: number,
  ms: number,
  fmt: (n: number) => string,
  startedAt = performance.now(),
): AnimationLike {
  preset(el, fmt(from));
  let raf = 0;
  let done!: () => void;
  const finished = new Promise<void>((r) => (done = r));
  const over = () => performance.now() - startedAt >= ms;
  const onShow = () => {
    if (document.visibilityState === 'visible' && over()) stop();
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onShow);
    restore(el);
    done();
  };
  const frame = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - startedAt) / ms));
    if (t === 1) return stop();
    el.textContent = fmt(from + (to - from) * easeOutQuart(t));
    raf = requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', onShow);
  raf = requestAnimationFrame(frame);
  return { finished, cancel: stop };
}

/**
 * Calls `cb` once, the first time `threshold` of `el` is in view. The threshold is capped so
 * it can be reached even when `el` is taller than the viewport allows (a short window, a phone
 * on its side, a zoomed page); and `cb` also runs once any part of `el` has been in view for
 * `dwellMs`, or once `el` has been scrolled past. So whatever `cb` reveals is always shown.
 * Aborting `signal` stops watching.
 */
export function onceVisible(
  el: Element,
  threshold: number,
  cb: () => void,
  signal?: AbortSignal,
  dwellMs = 1500,
): void {
  const height = el.getBoundingClientRect().height;
  const target = Math.min(threshold, height > 0 ? (0.9 * innerHeight) / height : threshold);
  let dwell = 0;
  const end = () => {
    clearTimeout(dwell);
    io.disconnect();
    past.disconnect();
  };
  const fire = () => {
    end();
    cb();
  };
  const io = new IntersectionObserver(
    ([e]) => {
      // A small allowance: the ratio reported at the crossing can round just under the threshold.
      if (e.isIntersecting && e.intersectionRatio >= target - 0.01) return fire();
      if (e.isIntersecting) {
        dwell ||= window.setTimeout(fire, dwellMs);
      } else {
        clearTimeout(dwell);
        dwell = 0;
      }
    },
    { threshold: [0, target] },
  );
  // A root stretched far upwards: el "intersects" it once it is in view or anywhere above, so
  // this also sees a jump straight past it (a #work link, a restored scroll position).
  const past = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting && e.boundingClientRect.bottom <= 0) fire();
    },
    { rootMargin: '100000px 0px 0px 0px' },
  );
  io.observe(el);
  past.observe(el);
  signal?.addEventListener('abort', end, { once: true });
}
