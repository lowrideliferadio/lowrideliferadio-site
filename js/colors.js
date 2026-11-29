/* Apply studio theme.onair to the public ON AIR pill. No UI. Does not touch the audio graph. */
(() => {
  const FALLBACK = '#FFD400';
  const hex = v => {
    v = String(v || '').trim();
    if (/^#[0-9a-fA-F]{3}$/.test(v)) return '#' + [...v.slice(1)].map(c => c + c).join('');
    return /^#[0-9a-fA-F]{6}$/.test(v) ? v : '';
  };
  const apply = v => document.documentElement.style.setProperty('--onair', hex(v) || FALLBACK);
  apply(FALLBACK);
  const api = ((window.ETB_SITE || {}).api || '').replace(/\/$/, '');
  if (!api) return;
  fetch(api + '/api/public/site').then(r => r.ok ? r.json() : null).then(d => {
    apply(d && d.theme && d.theme.onair);
  }).catch(() => {});
})();
