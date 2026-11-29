/* In-page color options for the public player. Does not touch the audio graph. */
(() => {
  const KEY = 'etb.colors';
  const ONAIR = '#FFD400';
  const SWATCHES = [
    {name: 'Yellow', color: '#FFD400'},
    {name: 'Light blue', color: '#7EC8E3'},
    {name: 'ET Blue', color: '#2F8BFF'},
    {name: 'Cyan', color: '#53F0FF'},
    {name: 'Gold', color: '#D9B45A'},
    {name: 'Purple', color: '#B14DFF'}
  ];
  const BG_SWATCHES = [
    {name: 'Studio dark', color: '#0B1220'},
    {name: 'Site dark', color: '#07050B'},
    {name: 'Black', color: '#000000'}
  ];
  const ROWS = [
    {key: 'onair', label: 'ON AIR', swatches: SWATCHES, fallback: ONAIR},
    {key: 'accent', label: 'Accent', swatches: SWATCHES},
    {key: 'accent2', label: 'Accent 2', swatches: SWATCHES},
    {key: 'bg', label: 'Background', swatches: BG_SWATCHES}
  ];

  const $ = (s, el = document) => el.querySelector(s);
  const root = document.documentElement;
  const api = () => ((window.ETB_SITE || {}).api || '').replace(/\/$/, '');
  let saved = load();
  let station = {};
  let applying = false;

  function hex(v) {
    v = String(v || '').trim();
    if (/^#[0-9a-fA-F]{3}$/.test(v)) return ('#' + [...v.slice(1)].map(c => c + c).join('')).toUpperCase();
    if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toUpperCase();
    return '';
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function store() {
    try {
      if (Object.keys(saved).length) localStorage.setItem(KEY, JSON.stringify(saved));
      else localStorage.removeItem(KEY);
    } catch (_) {}
  }
  function current(key) {
    if (hex(saved[key])) return hex(saved[key]);
    if (key === 'onair') return hex(station.onair) || ONAIR;
    const map = {accent: '--blue', accent2: '--pink', bg: '--bg'};
    if (map[key]) {
      const v = hex(getComputedStyle(root).getPropertyValue(map[key]));
      if (v) return v;
    }
    return '';
  }
  function setVar(name, value) {
    if (root.style.getPropertyValue(name) === value) return;
    root.style.setProperty(name, value);
  }
  function apply() {
    if (applying) return;
    applying = true;
    setVar('--onair', current('onair'));
    if (hex(saved.accent)) {
      setVar('--blue', saved.accent);
      setVar('--accent', saved.accent);
    }
    if (hex(saved.accent2)) setVar('--pink', saved.accent2);
    if (hex(saved.bg)) setVar('--bg', saved.bg);
    queueMicrotask(() => { applying = false; paint(); });
  }
  function setColor(key, value) {
    const v = hex(value);
    if (!v) return;
    saved[key] = v;
    store();
    apply();
  }
  function reset() {
    saved = {};
    store();
    root.style.removeProperty('--onair');
    root.style.removeProperty('--blue');
    root.style.removeProperty('--accent');
    root.style.removeProperty('--pink');
    root.style.removeProperty('--bg');
    applying = true;
    root.style.setProperty('--onair', hex(station.onair) || ONAIR);
    applying = false;
    paint();
  }

  function swatchRow(row) {
    const cur = current(row.key);
    const dots = row.swatches.map(s => {
      const on = hex(s.color) === cur ? ' aria-current="true"' : '';
      return `<button type="button" class="swatch" data-k="${row.key}" data-c="${s.color}" style="--c:${s.color}" aria-label="${s.name}"${on}></button>`;
    }).join('');
    const pickerVal = cur || row.fallback || '#0B1220';
    return `<div class="color-row"><b>${row.label}</b><div class="swatches">${dots}<input type="color" data-k="${row.key}" value="${pickerVal}" aria-label="${row.label} custom color"></div></div>`;
  }
  function render() {
    const panel = $('#colorPanel');
    if (!panel) return;
    panel.innerHTML = `<div class="cp-head"><h2>COLORS</h2><button type="button" class="cp-close" id="colorClose">CLOSE</button></div>` +
      ROWS.map(swatchRow).join('') +
      `<button type="button" class="cp-reset" id="colorReset">Reset colors</button>`;
  }
  function paint() {
    const panel = $('#colorPanel');
    if (!panel || panel.hidden || !panel.children.length) return;
    render();
  }
  function place() {
    const top = ($('.top') || {getBoundingClientRect: () => ({bottom: 58})}).getBoundingClientRect().bottom;
    root.style.setProperty('--color-panel-top', Math.round(top) + 'px');
  }
  function open(on) {
    const panel = $('#colorPanel'), btn = $('#colorBtn');
    if (!panel || !btn) return;
    if (on) { render(); place(); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
    else { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  }

  function bind() {
    const btn = $('#colorBtn'), panel = $('#colorPanel');
    if (!btn || !panel) return;
    btn.addEventListener('click', () => open(panel.hidden));
    panel.addEventListener('click', e => {
      if (e.target.id === 'colorClose') open(false);
      if (e.target.id === 'colorReset') reset();
      const s = e.target.closest('.swatch');
      if (s) setColor(s.dataset.k, s.dataset.c);
    });
    panel.addEventListener('input', e => {
      if (e.target.type === 'color' && e.target.dataset.k) setColor(e.target.dataset.k, e.target.value);
    });
    addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
    addEventListener('resize', () => { if (!panel.hidden) place(); });
  }

  apply();
  bind();
  new MutationObserver(() => { if (!applying) apply(); }).observe(root, {attributes: true, attributeFilter: ['style']});
  const base = api();
  if (base) {
    fetch(base + '/api/public/site').then(r => r.ok ? r.json() : null).then(d => {
      station = (d && d.theme) || {};
      apply();
    }).catch(() => {});
  }
})();
