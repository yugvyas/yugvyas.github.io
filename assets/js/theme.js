// The edition switch.
//
// A paper has a morning edition and an evening edition; this site has a light
// one and a dark one. The button always names the edition you would turn TO,
// never the one you are reading.
//
// Until the reader chooses, the operating system decides. Once they choose, the
// choice is recorded under 'edition' and outranks the system on every page.
// The no-flash counterpart to this file is the inline <script> in each <head>,
// which applies the stored choice before the first paint.

const KEY = 'edition';

const EDITION = {
  light: { label: 'Morning Edition', aria: 'Switch to the morning edition (light theme)' },
  dark:  { label: 'Evening Edition', aria: 'Switch to the evening edition (dark theme)' }
};

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function stored() {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch (_) {
    return null;                              // private mode or blocked storage
  }
}

function reading() {
  return stored() || (systemDark.matches ? 'dark' : 'light');
}

function render(btn) {
  const next = reading() === 'dark' ? 'light' : 'dark';
  const mark = document.createElement('span');
  mark.className = 'mark';
  mark.textContent = '›';
  btn.replaceChildren(document.createTextNode(EDITION[next].label + ' '), mark);
  btn.setAttribute('aria-label', EDITION[next].aria);
}

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('edition');
  if (!btn) return;

  render(btn);
  btn.hidden = false;                         // no JS, no dead control

  btn.addEventListener('click', () => {
    const next = reading() === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;

    root.classList.add('edition-turning');
    root.setAttribute('data-theme', next);
    try { localStorage.setItem(KEY, next); } catch (_) { /* choice lasts the visit */ }
    render(btn);
    window.setTimeout(() => root.classList.remove('edition-turning'), 260);
  });

  // Before any explicit choice, follow the system if it changes mid-visit.
  systemDark.addEventListener('change', () => { if (!stored()) render(btn); });
});
