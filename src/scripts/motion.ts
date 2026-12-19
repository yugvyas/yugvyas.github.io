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
 * Counts `el` from `from` to `to` over `ms` (ease-out-quart), each frame formatted by `fmt`.
 * Ends on the element's original text, never on a computed one.
 */
export function countDown(
  el: HTMLElement,
  from: number,
  to: number,
  ms: number,
  fmt: (n: number) => string,
): AnimationLike {
  preset(el, fmt(from));
  let raf = 0;
  let t0: number | undefined;
  let done!: () => void;
  const finished = new Promise<void>((r) => (done = r));
  const stop = () => {
    cancelAnimationFrame(raf);
    restore(el);
    done();
  };
  const frame = (now: number) => {
    t0 ??= now;
    const t = Math.min(1, (now - t0) / ms);
    if (t === 1) return stop();
    el.textContent = fmt(from + (to - from) * easeOutQuart(t));
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { finished, cancel: stop };
}

/** Calls `cb` once, the first time `threshold` of `el` is in view. Aborting `signal` stops watching. */
export function onceVisible(el: Element, threshold: number, cb: () => void, signal?: AbortSignal): void {
  const io = new IntersectionObserver(
    (entries) => {
      // A small allowance: the ratio reported at the crossing can round just under the threshold.
      if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= threshold - 0.01)) {
        io.disconnect();
        cb();
      }
    },
    { threshold },
  );
  io.observe(el);
  signal?.addEventListener('abort', () => io.disconnect(), { once: true });
}
