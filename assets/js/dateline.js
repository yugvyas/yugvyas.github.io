document.addEventListener('DOMContentLoaded', () => {
  const el = document.getElementById('dateline');
  if (!el) return;
  el.textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
});
