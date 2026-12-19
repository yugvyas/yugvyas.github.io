// The FinRAG-Guard claim inspector (src/components/islands/ClaimInspector.astro).
//
// The server HTML has the no-JS list (.fallback: every claim of both answers in <details>) and
// the live version, hidden. Here the live version replaces the list. Choosing a claim copies its
// detail from the list into the panel, so both always show the same verdict, risk and evidence.
//
// Motion (spec §10): the panel content rises in (opacity, at most 6px, 200 ms, ease-out) and the
// risk bar fills by scaleX through --risk. With reduced motion both are instant.
import { EASE_OUT } from './motion';

type Kind = 'offline' | 'injected';

let visit: AbortController | undefined;

const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

function bind(root: HTMLElement, signal: AbortSignal): void {
  if (root.dataset.bound) return;
  root.dataset.bound = '1';
  signal.addEventListener('abort', () => delete root.dataset.bound, { once: true });

  const live = root.querySelector<HTMLElement>('.live');
  const fallback = root.querySelector<HTMLElement>('.fallback');
  const panel = root.querySelector<HTMLElement>('.panel');
  const body = root.querySelector<HTMLElement>('.panel-body');
  const empty = root.querySelector<HTMLElement>('.panel-empty');
  const status = root.querySelector<HTMLElement>('[data-status]');
  if (!live || !fallback || !panel || !body || !empty || !status) return;

  const sets = [...root.querySelectorAll<HTMLElement>('[data-set]')];
  const toggles = [...root.querySelectorAll<HTMLButtonElement>('[data-show]')];
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-set] .chip')];

  let kind: Kind = 'offline';
  let selected: string | null = null;

  // A live region only speaks when its text changes, so clear it first: choosing the same claim
  // again is announced again.
  let pending = 0;
  const announce = (text: string): void => {
    status.textContent = '';
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => (status.textContent = text));
  };
  signal.addEventListener('abort', () => cancelAnimationFrame(pending), { once: true });

  const labelOf = (k: Kind) => toggles.find((t) => t.dataset.show === k)?.textContent?.trim() ?? k;

  function show(animate: boolean): void {
    for (const chip of chips) {
      const set = chip.closest<HTMLElement>('[data-set]')?.dataset.set;
      chip.setAttribute('aria-expanded', String(set === kind && chip.dataset.id === selected));
    }
    const source = selected && fallback!.querySelector(`[data-key="${kind}-${selected}"] [data-detail]`);
    if (!source) {
      body!.replaceChildren();
      empty!.hidden = false;
      return;
    }
    const detail = source.cloneNode(true) as HTMLElement;
    body!.replaceChildren(detail);
    empty!.hidden = true;

    const verdict = detail.querySelector('.verdict-tag')?.textContent?.trim() ?? '';
    const risk = detail.querySelector('.risk-value')?.textContent?.trim() ?? '';
    announce(`${labelOf(kind)}, claim ${selected}: ${verdict}, risk ${risk}.`);

    // On a phone the panel sits under the list: bring it up if it is wholly out of view.
    if (panel!.getBoundingClientRect().top > innerHeight) {
      panel!.scrollIntoView({ block: 'nearest', behavior: motionOK() ? 'smooth' : 'auto' });
    }

    if (!animate || !motionOK()) return;
    const fill = detail.querySelector<HTMLElement>('.fill');
    if (fill) {
      const to = fill.style.getPropertyValue('--risk');
      fill.style.setProperty('--risk', '0');
      void getComputedStyle(fill).transform; // commit the empty bar so the change transitions
      fill.style.setProperty('--risk', to);
    }
    body!.animate(
      [
        { opacity: 0, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 200, easing: EASE_OUT },
    );
  }

  root.addEventListener(
    'click',
    (e) => {
      const target = e.target as Element;
      const toggle = target.closest<HTMLButtonElement>('[data-show]');
      if (toggle) {
        const next = toggle.dataset.show as Kind;
        if (next === kind) return;
        kind = next;
        for (const t of toggles) t.setAttribute('aria-pressed', String(t === toggle));
        for (const s of sets) s.hidden = s.dataset.set !== kind;
        // Focus stays on the switch; the same claim, if one is open, now shows this answer's check.
        if (selected) show(true);
        else announce(`Showing ${labelOf(kind)}.`);
        return;
      }
      const chip = target.closest<HTMLButtonElement>('.chip');
      if (chip) {
        selected = chip.getAttribute('aria-expanded') === 'true' ? null : (chip.dataset.id ?? null);
        show(true);
        if (!selected) announce('Evidence closed.');
      }
    },
    { signal },
  );

  fallback.hidden = true;
  live.hidden = false;
}

function start(): void {
  visit ??= new AbortController();
  for (const root of document.querySelectorAll<HTMLElement>('[data-inspector]')) bind(root, visit.signal);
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
