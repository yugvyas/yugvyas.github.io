// PriceXplain's dimension string (src/components/islands/DimensionString.astro).
//
// The server HTML has the no-JS lists (.fallback: all eight chains) and the picker, hidden. Here
// the picker replaces the lists. Choosing a listing copies its chain from the lists into the live
// chain, so both always show the same prices.
//
// Motion (spec §10): numbers change at once. The bars move by transform (CSS, 200 ms, ease-out;
// none with reduced motion), once per change. The live region speaks only once the choice has
// rested for 300 ms.

// A module, not a global script: its names stay its own.
export {};

const SETTLE_MS = 300;

let visit: AbortController | undefined;

function bind(root: HTMLElement, signal: AbortSignal): void {
  if (root.dataset.bound) return;
  root.dataset.bound = '1';
  signal.addEventListener('abort', () => delete root.dataset.bound, { once: true });

  const live = root.querySelector<HTMLElement>('.live');
  const fallback = root.querySelector<HTMLElement>('.fallback');
  const chain = root.querySelector<HTMLOListElement>('[data-live-chain]');
  const name = root.querySelector<HTMLElement>('.listing-name');
  const summary = root.querySelector<HTMLElement>('[data-field="summary"]');
  const status = root.querySelector<HTMLElement>('[data-status]');
  if (!live || !fallback || !chain || !name || !summary || !status) return;

  const listings = [...fallback.querySelectorAll<HTMLElement>(':scope > li.listing')];
  const radios = [...root.querySelectorAll<HTMLInputElement>('.picker input[type="radio"]')];
  if (listings.length === 0 || listings.length !== radios.length) return;

  function show(i: number): void {
    const source = listings[i];
    if (!source) return;
    name!.textContent = source.dataset.name ?? '';
    summary!.textContent = source.dataset.summary ?? '';
    const from = [...source.querySelectorAll<HTMLElement>('.chain > li')];
    let to = [...chain!.children] as HTMLElement[];
    if (to.length !== from.length) {
      // A chain of another length: rebuild it (no movement this once).
      chain!.replaceChildren(...from.map((row) => row.cloneNode(true)));
      to = [...chain!.children] as HTMLElement[];
    }
    from.forEach((row, k) => {
      const target = to[k];
      target.className = row.className;
      target.dataset.dir = row.dataset.dir;
      for (const part of ['.label', '.effect', '.price']) {
        const a = row.querySelector(part);
        const b = target.querySelector(part);
        if (a && b) b.replaceChildren(...[...a.childNodes].map((n) => n.cloneNode(true)));
      }
      for (const piece of target.querySelectorAll<HTMLElement>('.ghost, .seg')) {
        piece.style.setProperty('--start', row.dataset.start ?? '0');
        piece.style.setProperty('--frac', row.dataset.frac ?? '0');
      }
    });
  }

  // Speak once the choice rests. A live region only speaks when its text changes, so clear it
  // first: coming back to the same listing is announced again.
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

  for (const radio of radios) {
    radio.addEventListener(
      'change',
      () => {
        if (!radio.checked) return;
        const i = Number(radio.value);
        show(i);
        announce(listings[i]?.dataset.announce ?? '');
      },
      { signal },
    );
  }

  // The browser may have restored an earlier choice: show whichever radio is checked.
  const checked = radios.findIndex((r) => r.checked);
  show(checked < 0 ? 0 : checked);
  fallback.hidden = true;
  live.hidden = false;
}

function start(): void {
  visit ??= new AbortController();
  for (const root of document.querySelectorAll<HTMLElement>('[data-dimension]')) bind(root, visit.signal);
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
