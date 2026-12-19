import { readFileSync } from 'node:fs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { EASE_OUT, countDown, easeOutQuart, preset, restore } from '../../src/scripts/motion';
import { formatValue } from '../../src/lib/claims/format';

/**
 * A manual clock: `tick(ms)` moves performance.now() there and runs one frame at that
 * timestamp; `hide`/`show` change document.visibilityState and fire visibilitychange.
 */
function fakeFrames() {
  let queue: FrameRequestCallback[] = [];
  let clock = 0;
  const listeners = new Set<() => void>();
  const doc = {
    visibilityState: 'visible' as DocumentVisibilityState,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  };
  vi.stubGlobal('performance', { now: () => clock });
  vi.stubGlobal('document', doc);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    queue.push(cb);
    return queue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    queue = [];
  });
  return {
    tick(now: number) {
      clock = now;
      const run = queue;
      queue = [];
      run.forEach((cb) => cb(now));
    },
    at(now: number) {
      clock = now;
    },
    hide() {
      doc.visibilityState = 'hidden';
      listeners.forEach((fn) => fn());
    },
    show() {
      doc.visibilityState = 'visible';
      listeners.forEach((fn) => fn());
    },
    pending: () => queue.length,
    listening: () => listeners.size,
  };
}

const el = (text: string) => ({ textContent: text }) as unknown as HTMLElement;

describe('easeOutQuart', () => {
  it('is 1 - (1 - t)^4: starts at 0, ends at 1, fast then slow', () => {
    expect(easeOutQuart(0)).toBe(0);
    expect(easeOutQuart(1)).toBe(1);
    expect(easeOutQuart(0.5)).toBe(0.9375);
  });
});

describe('EASE_OUT', () => {
  it('mirrors the --ease-out token exactly', () => {
    const css = readFileSync('src/styles/tokens.css', 'utf8');
    expect(css).toContain(`--ease-out: ${EASE_OUT};`);
  });
});

describe('countDown', () => {
  let frames: ReturnType<typeof fakeFrames>;
  beforeEach(() => {
    frames = fakeFrames();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the start value at once, counts down with the claim format, and ends on the original text', async () => {
    const node = el('76%');
    const seen: string[] = [];
    frames.at(1000);
    const anim = countDown(node, 0.909, 39 / 51, 900, (n) => formatValue(n, 'pct0'));
    expect(node.textContent).toBe('91%');
    for (let t = 1000; t <= 1900; t += 50) {
      frames.tick(t);
      seen.push(node.textContent!);
    }
    await anim.finished;
    expect(node.textContent).toBe('76%');
    expect(frames.pending()).toBe(0);
    // Every frame is a formatted percentage, and the values only go down.
    const values = seen.map((s) => {
      expect(s).toMatch(/^\d+%$/);
      return parseInt(s, 10);
    });
    for (let i = 1; i < values.length; i++) expect(values[i]).toBeLessThanOrEqual(values[i - 1]);
    // Ease-out-quart: 200 ms in (frame 4) it shows 82%; a linear count would still show 88%.
    expect(values[4]).toBe(82);
  });

  it('restores the server-rendered string even when the last formatted frame would differ', async () => {
    const node = el('1,587');
    const anim = countDown(node, 2158, 1587.4, 100, (n) => formatValue(n, 'intComma'));
    frames.tick(0);
    frames.tick(50);
    expect(node.textContent).toMatch(/^1,\d{3}$/);
    frames.tick(100);
    await anim.finished;
    expect(node.textContent).toBe('1,587');
  });

  it('cancel() stops the frames, restores the original text and resolves finished', async () => {
    const node = el('0.77');
    const anim = countDown(node, 0.8445, 0.7727, 900, (n) => formatValue(n, 'dec2'));
    frames.tick(0);
    frames.tick(100);
    expect(node.textContent).not.toBe('0.77');
    anim.cancel();
    await anim.finished;
    expect(node.textContent).toBe('0.77');
    expect(frames.pending()).toBe(0);
  });

  it('keeps the original text when the element was preset before the count began', async () => {
    const node = el('76%');
    preset(node, '91%');
    expect(node.textContent).toBe('91%');
    const anim = countDown(node, 0.909, 39 / 51, 10, (n) => formatValue(n, 'pct0'));
    frames.tick(0);
    frames.tick(10);
    await anim.finished;
    expect(node.textContent).toBe('76%');
  });
});

describe('countDown in a background tab', () => {
  let frames: ReturnType<typeof fakeFrames>;
  beforeEach(() => {
    frames = fakeFrames();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('measures time, not frames: shown again after the count is over, it snaps to the final text', async () => {
    const node = el('76%');
    const anim = countDown(node, 0.909, 39 / 51, 900, (n) => formatValue(n, 'pct0'));
    frames.hide(); // no frames arrive while hidden
    frames.at(950);
    expect(node.textContent).toBe('91%');
    frames.show();
    await anim.finished;
    expect(node.textContent).toBe('76%');
    expect(frames.pending()).toBe(0);
    expect(frames.listening()).toBe(0);
  });

  it('shown again mid-count, it carries on from the elapsed time rather than restarting', () => {
    const node = el('76%');
    countDown(node, 0.909, 39 / 51, 900, (n) => formatValue(n, 'pct0'));
    frames.hide();
    frames.at(450);
    frames.show();
    expect(node.textContent).toBe('91%'); // not over yet: no snap
    frames.tick(450); // first frame after showing: half the time gone, ease-out-quart at 0.5
    expect(node.textContent).toBe(formatValue(0.909 + (39 / 51 - 0.909) * 0.9375, 'pct0'));
  });

  it('a count started late (a throttled timer) starts from when it was due', async () => {
    const node = el('0.82');
    frames.at(2000);
    const anim = countDown(node, 0, 0.818, 600, (n) => formatValue(n, 'dec2'), 1000);
    frames.tick(2000);
    await anim.finished;
    expect(node.textContent).toBe('0.82');
  });
});

describe('preset / restore', () => {
  it('restore() puts back the first original, however many presets came before', () => {
    const node = el('0.82');
    preset(node, '0.00');
    preset(node, '0.10');
    restore(node);
    expect(node.textContent).toBe('0.82');
    restore(node);
    expect(node.textContent).toBe('0.82');
  });
});
