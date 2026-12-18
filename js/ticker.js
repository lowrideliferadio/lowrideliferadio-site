/* Lowride Life Radio (ported from Jet Life Radio) — scrolling stock-ticker on the deck picture. */
(function () {
  const FONT_HREF = {
    VT323: 'https://fonts.googleapis.com/css2?family=VT323&display=swap',
    'Share Tech Mono': 'https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap',
    'Press Start 2P': 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap',
    Silkscreen: 'https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&display=swap',
    Orbitron: 'https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;800&display=swap',
    Rajdhani: 'https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;600;700&display=swap',
    Audiowide: 'https://fonts.googleapis.com/css2?family=Audiowide&display=swap',
    Michroma: 'https://fonts.googleapis.com/css2?family=Michroma&display=swap',
    'Bebas Neue': 'https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap',
    'Russo One': 'https://fonts.googleapis.com/css2?family=Russo+One&display=swap',
    Inter: 'https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap',
    Oswald: 'https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&display=swap',
    'Chakra Petch': 'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&display=swap'
  };
  const LED = 'LED Dot Matrix';
  const DEF = {
    enabled: true,
    items: ['LOWRIDE LIFE RADIO', '{nowplaying}'],
    speed: 64,
    direction: 'left',
    font: LED,
    weight: '700',
    color: '#f0c987',
    background: '#0a0a0a',
    bg_op: 88,
    height: 32,
    separator: '•',
    placement: 'top'
  };
  const SEPS = { '•': '•', '★': '★', '◆': '◆', '|': '|', '/': '/', '·': '·', '–': '–', '///': '///' };
  function deep(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(raw) {
    const d = Object.assign(deep(DEF), raw && typeof raw === 'object' ? raw : {});
    d.enabled = d.enabled !== false && d.enabled !== 'false' && d.enabled !== 0;
    d.items = Array.isArray(d.items) ? d.items.map(s => String(s == null ? '' : s)) : deep(DEF.items);
    const n = Array.isArray(d.items) ? d.items.map(s => s.trim()).filter(Boolean) : [];
    if (!n.length) d.items = deep(DEF.items);
    else d.items = n;
    d.speed = Math.max(12, Math.min(200, +d.speed || DEF.speed));
    d.direction = d.direction === 'right' ? 'right' : 'left';
    d.font = d.font || DEF.font;
    d.weight = String(d.weight || DEF.weight);
    d.color = d.color || DEF.color;
    d.background = d.background || DEF.background;
    d.bg_op = Math.max(0, Math.min(100, d.bg_op == null || d.bg_op === '' ? DEF.bg_op : +d.bg_op));
    d.height = Math.max(18, Math.min(72, +d.height || DEF.height));
    d.separator = d.separator == null || d.separator === '' ? DEF.separator : String(d.separator);
    d.placement = ({top:1, bottom:1, above:1, below:1}[d.placement] ? d.placement : 'top');
    return d;
  }
  function hexOp(hex, op) {
    const h = String(hex || '').replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return hex || '#000';
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + (Math.max(0, Math.min(100, +op || 0)) / 100).toFixed(3) + ')';
  }
  function loadFont(name) {
    if (!name || name === LED) { loadFont('VT323'); loadFont('Share Tech Mono'); return; }
    if (name === 'Rajdhani' || name === 'Orbitron') return; // already on the homepage
    const href = FONT_HREF[name]; if (!href) return;
    const id = 'jlr-tick-font-' + name.replace(/\s+/g, '-');
    if (document.getElementById(id)) return;
    const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l);
  }
  function fontStack(name) {
    if (name === LED) return '"VT323", "Share Tech Mono", "Courier New", monospace';
    return (/ /.test(name) ? "'" + name + "'" : name) + ', Rajdhani, system-ui, sans-serif';
  }
  function np() {
    const C = window.ETB_SITE || {};
    const st = arguments[0];
    const n = (st && st.np) || {};
    const title = n.title || '';
    const artist = n.artist || '';
    const show = (st && st.show) || '';
    const station = C.station || 'Lowride Life Radio';
    const playing = [artist, title].filter(Boolean).join(' — ') || (station + ' · LIVE 24/7');
    return { station, title: title || station, artist: artist || (C.tagline || ''), show, tagline: C.tagline || '', nowplaying: playing };
  }
  function expand(text, ctx) {
    return String(text || '').replace(/\{(nowplaying|station|title|artist|show|tagline)\}/gi, (_, k) => ctx[k.toLowerCase()] || '');
  }
  function line(cfg, ctx) {
    const sep = SEPS[cfg.separator] != null ? SEPS[cfg.separator] : cfg.separator;
    const parts = (cfg.items || []).map(t => expand(t, ctx).trim()).filter(Boolean);
    return parts.length ? parts : ['LOWRIDE LIFE RADIO'];
  }
  function paint(root, cfg, ctx) {
    const wrap = root.closest('.jlr-herowrap') || root.parentElement;
    cfg = merge(cfg);
    const view = root.querySelector('.jlr-ticker-view');
    const track = root.querySelector('.jlr-ticker-track');
    const sr = root.querySelector('.jlr-ticker-sr');
    if (!view || !track) return;
    if (!cfg.enabled) { root.hidden = true; if (wrap) wrap.dataset.place = ''; return; }
    root.hidden = false;
    root.dataset.place = cfg.placement;
    root.classList.toggle('is-led', cfg.font === LED);
    if (wrap) wrap.dataset.place = cfg.placement;
    loadFont(cfg.font);
    const parts = line(cfg, ctx);
    const sep = SEPS[cfg.separator] != null ? SEPS[cfg.separator] : cfg.separator;
    const unit = parts.map((t, i) => {
      const s = '<span class="jlr-ticker-item">' + esc(t) + '</span>';
      const d = '<span class="jlr-ticker-sep" aria-hidden="true">' + esc(sep) + '</span>';
      return s + d;
    }).join('');
    track.innerHTML = '<span class="jlr-ticker-copy">' + unit + '</span><span class="jlr-ticker-copy" aria-hidden="true">' + unit + '</span>';
    if (sr) sr.textContent = parts.join(' ' + sep + ' ');
    root.style.setProperty('--tick-color', cfg.color);
    root.style.setProperty('--tick-bg', hexOp(cfg.background, cfg.bg_op));
    root.style.setProperty('--tick-h', cfg.height + 'px');
    root.style.setProperty('--tick-font', fontStack(cfg.font));
    root.style.setProperty('--tick-weight', cfg.weight);
    root.style.setProperty('--tick-dir', cfg.direction === 'right' ? 'reverse' : 'normal');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.toggle('is-static', reduce);
    requestAnimationFrame(() => {
      const copy = track.querySelector('.jlr-ticker-copy');
      const w = copy ? copy.getBoundingClientRect().width : 0;
      const dur = Math.max(6, (w || 400) / cfg.speed);
      root.style.setProperty('--tick-dur', dur + 's');
    });
  }
  function esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

  let cfg = merge(null), root = null, ro = null;
  function ctxNow() {
    // Prefer the live player state when this is the homepage.
    try {
      const titleEl = document.getElementById('npTitle');
      const artistEl = document.getElementById('npArtist');
      const showEl = document.getElementById('npShow');
      const C = window.ETB_SITE || {};
      const title = (titleEl && titleEl.textContent || '').trim();
      const artist = (artistEl && artistEl.textContent || '').trim();
      const show = (showEl && showEl.textContent || '').trim();
      const station = C.station || 'Lowride Life Radio';
      const playing = [artist, title].filter(Boolean).join(' — ') || (station + ' · LIVE 24/7');
      return { station, title: title || station, artist: artist || (C.tagline || ''), show, tagline: C.tagline || '', nowplaying: playing };
    } catch (_) { return np(); }
  }
  function apply(next) {
    cfg = merge(next == null ? cfg : next);
    root = root || document.getElementById('jlrTicker');
    if (!root) return cfg;
    paint(root, cfg, ctxNow());
    if (!ro && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => paint(root, cfg, ctxNow()));
      const wrap = root.closest('.jlr-herowrap'); if (wrap) ro.observe(wrap);
    }
    return cfg;
  }
  function refresh() { if (root && !root.hidden) paint(root, cfg, ctxNow()); }
  function mount(el, next, sample) {
    if (!el) return;
    if (!el.querySelector('.jlr-ticker-track')) {
      el.classList.add('jlr-ticker');
      el.innerHTML = '<div class="jlr-ticker-sr" aria-live="polite"></div><div class="jlr-ticker-view" aria-hidden="true"><div class="jlr-ticker-track"></div></div>';
    }
    const c = merge(next);
    const ctx = sample || { station: 'Lowride Life Radio', title: 'Live 24/7', artist: 'Underground hip hop', show: 'AUTO DJ', tagline: 'live 24/7', nowplaying: 'Lowride Life Radio · Live 24/7' };
    paint(el, c, ctx);
    return c;
  }

  window.ETB_TICKER = { DEF, merge, apply, refresh, mount, expand, fonts: [LED].concat(Object.keys(FONT_HREF)) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => apply(cfg));
  else apply(cfg);
})();
