// Draws the quantyx skills chart's lines in once, the first time it scrolls into view. The HTML
// is fully drawn; this only hides the lines when the chart starts below the fold and motion is
// allowed, so a reader never sees it blank.
import { onceVisible } from './motion';

let visit: AbortController | undefined;

function start() {
  visit?.abort();
  delete document.documentElement.dataset.trendArmed;
  const fig = document.querySelector<HTMLElement>('[data-skill-trend]');
  if (!fig || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (fig.getBoundingClientRect().top < innerHeight) return;
  visit = new AbortController();
  document.documentElement.dataset.trendArmed = '';
  onceVisible(fig, 0.4, () => requestAnimationFrame(() => fig.classList.add('drawn')), visit.signal);
}

document.addEventListener('astro:page-load', start);
