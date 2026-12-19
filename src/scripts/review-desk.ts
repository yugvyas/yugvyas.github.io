// The Veridyx review desk (src/components/islands/ReviewDesk.astro).
//
// The server HTML has the no-JS table (.fallback: all seven stops) and the slider, hidden. Here
// the slider replaces the table. Moving it copies the chosen row's figures from the table into
// the readout, so both always show the same numbers.
//
// Motion (spec §10): numbers change at once, so the readout stays readable while dragging. The
// bar's segments move by transform (CSS, 200 ms, ease-out; none with reduced motion). The live
// region speaks only once the slider has rested for 300 ms.

const SETTLE_MS = 300;
const SEGMENTS = ['caught', 'missed', 'falseAlarms'] as const;

let visit: AbortController | undefined;

function bind(root: HTMLElement, signal: AbortSignal): void {
  if (root.dataset.bound) return;
  root.dataset.bound = '1';
  signal.addEventListener('abort', () => delete root.dataset.bound, { once: true });

  const live = root.querySelector<HTMLElement>('.live');
  const fallback = root.querySelector<HTMLElement>('.fallback');
  const input = root.querySelector<HTMLInputElement>('input[type="range"]');
  const name = root.querySelector<HTMLElement>('.stop-name');
  const note = root.querySelector<HTMLElement>('.deployed-note');
  const status = root.querySelector<HTMLElement>('[data-status]');
  if (!live || !fallback || !input || !name || !note || !status) return;

  const rows = [...fallback.querySelectorAll<HTMLTableRowElement>('tbody tr')];
  const ticks = [...root.querySelectorAll<HTMLElement>('.ticks li')];
  const fields = new Map(
    [...root.querySelectorAll<HTMLElement>('.readout [data-field]')].map((el) => [el.dataset.field!, el]),
  );
  const segs = new Map(
    [...root.querySelectorAll<HTMLElement>('.bar [data-seg]')].map((el) => [el.dataset.seg!, el]),
  );
  if (rows.length === 0 || rows.length !== Number(input.max) + 1) return;

  function show(i: number): void {
    const row = rows[i];
    if (!row) return;
    const d = row.dataset;
    input!.setAttribute('aria-valuetext', d.valuetext ?? '');
    name!.textContent = d.label ?? '';
    note!.hidden = d.deployed !== 'true';
    for (const cell of row.querySelectorAll<HTMLElement>('td[data-col]')) {
      const el = fields.get(cell.dataset.col!);
      if (el) el.textContent = cell.textContent;
    }
    const frac = { caught: Number(d.caught), missed: Number(d.missed), falseAlarms: Number(d.falseAlarms) };
    let at = 0;
    for (const key of SEGMENTS) {
      const seg = segs.get(key);
      seg?.style.setProperty('--start', String(at));
      seg?.style.setProperty('--frac', String(frac[key]));
      at += frac[key];
    }
    ticks.forEach((t, k) => t.classList.toggle('current', k === i));
  }

  // Speak once the slider rests. A live region only speaks when its text changes, so clear it
  // first: coming back to the same stop is announced again.
  let timer = 0;
  let frame = 0;
  const announce = (text: string): void => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    timer = window.setTimeout(() => {
      status!.textContent = '';
      frame = requestAnimationFrame(() => (status!.textContent = text));
    }, SETTLE_MS);
  };
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    },
    { once: true },
  );

  input.addEventListener(
    'input',
    () => {
      const i = Number(input.value);
      show(i);
      announce(rows[i]?.dataset.announce ?? '');
    },
    { signal },
  );

  // The browser may have restored an earlier position: show whatever the slider holds.
  show(Number(input.value));
  fallback.hidden = true;
  live.hidden = false;
}

function start(): void {
  visit ??= new AbortController();
  for (const root of document.querySelectorAll<HTMLElement>('[data-desk]')) bind(root, visit.signal);
}

function stop(): void {
  visit?.abort();
  visit = undefined;
}

// A module runs once per document: bind now, after every client-router visit, and let go before
// the page is swapped out.
document.addEventListener('astro:before-swap', stop);
document.addEventListener('astro:page-load', start);
start();
