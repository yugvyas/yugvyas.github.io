const README = 'https://raw.githubusercontent.com/yugvyas/quantyx/main/README.md';

// The quantyx README publishes a machine-readable stats block between
// <!-- STATS:START --> and <!-- STATS:END --> markers, opening with a bold
// summary line, e.g.:
//   **2,631** unique postings · **20,799** total observations · **21** days
//   of history · **674** companies · **4** sources
// We pull the figures from that line verbatim — no rounding, no rewriting.
async function renderTicker() {
  const el = document.getElementById('ticker');
  if (!el) return;
  try {
    const res = await fetch(README, { cache: 'no-store' });
    if (!res.ok) return;                      // leave hidden
    const text = await res.text();
    const block = text.match(/<!--\s*STATS:START\s*-->([\s\S]*?)<!--\s*STATS:END\s*-->/i);
    if (!block) return;                       // leave hidden

    const body = block[1];
    const statRe = /\*\*([\d,]+)\*\*\s+([^\n·]+?)(?=\s*(?:·|\n|$))/g;
    const parts = [];
    let m;
    while ((m = statRe.exec(body)) !== null) {
      parts.push(`${m[1]} ${m[2].trim()}`);
    }
    if (!parts.length) return;                // leave hidden

    const link = document.createElement('a');
    link.href = 'https://github.com/yugvyas/quantyx';
    link.textContent = 'quantyx';

    const stats = document.createElement('span');
    stats.className = 'up';
    stats.textContent = `${parts.join(' · ')} ↑`;

    el.textContent = '';
    el.append(link, ' ', stats);
    el.hidden = false;
  } catch (_) {
    /* offline or blocked — ticker stays hidden by design */
  }
}

document.addEventListener('DOMContentLoaded', renderTicker);
