/* Spectrum Analyzer visualizers for the car-deck display — five patterns in the spirit of a mid-2000s colour-TFT
   head unit's "Spectrum Analyzer" screen: SPACE PRODUCER, TYPE-A, TYPE-B, TYPE-C (bar meters), TYPE-D (original code/art).
   Everything is driven by the real AnalyserNode on the playing stream (st.spec = 64 log bands, st.wave = time
   domain). With no audio the picture freezes — there is no fake/idle motion. Drawn in design pixels through the
   VFD engine, so it renders at full devicePixelRatio. Main colour light blue #7EC8E3; no red anywhere. */
(function () {
  const NAMES = ['SPACE PRODUCER', 'TYPE-A', 'TYPE-B', 'TYPE-C BAR METER', 'TYPE-D'];
  const KEYS = ['SPACE', 'TYPE A', 'TYPE B', 'TYPE C', 'TYPE D'];
  const LB = '#7EC8E3', ICE = '#d8f4ff', DEEP = '#0b2f5c', MID = '#1f6fb5', VIO = '#9a8cff', TEAL = '#5fe0d0', WHITE = '#ffffff';
  const TAU = Math.PI * 2;
  // audio features (computed once per frame from the analyser data)
  const A = {t: 0, ph: 0, last: 0, bass: 0, mid: 0, high: 0, energy: 0, bassAvg: 0.2, beat: 0, beats: 0, lastBeat: 0, real: false, frames: 0,
    min: 1, max: 0};
  const avg = (s, a, b) => { let m = 0; for (let i = a; i < b; i++) m += s[i] || 0; return m / (b - a); };
  function feat(st) {
    const now = performance.now() / 1000, dt = Math.min(0.1, A.last ? now - A.last : 0.033); A.last = now; A.t += dt;
    const s = st.spec, real = !!st.real; A.real = real;
    if (real) {
      A.bass = avg(s, 0, 7); A.mid = avg(s, 8, 32); A.high = avg(s, 32, 64); A.energy = avg(s, 0, 64);
      const flux = A.bass - (A.prevBass || 0); A.prevBass = A.bass; A.bassAvg += (A.bass - A.bassAvg) * 0.06;
      if ((flux > 0.06 || A.bass > A.bassAvg * 1.18 + 0.03) && A.bass > 0.18 && A.t - A.lastBeat > 0.25) { A.beat = 1; A.beats++; A.lastBeat = A.t; }   // kick onset
      A.ph += dt * (0.15 + 2.6 * A.energy + 1.2 * A.beat);   // motion speed follows the music; silence = still
      A.frames++; A.min = Math.min(A.min, A.energy); A.max = Math.max(A.max, A.energy);
    } else { A.bass = A.mid = A.high = A.energy = 0; }
    A.beat *= Math.pow(0.02, dt);   // ~0.25 s decay
    window.ETB_VIZ_STATS = {mode: st.viz, name: NAMES[st.viz] || '', real, energy: +A.energy.toFixed(4), bass: +A.bass.toFixed(4),
      beats: A.beats, frames: A.frames, min: +A.min.toFixed(4), max: +A.max.toFixed(4)};
    return dt;
  }
  const band = (st, f) => (st.real ? st.spec[Math.min(63, Math.max(0, Math.floor(f * 64)))] : 0) || 0;
  const mix = (c1, c2, f) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const a = p(c1), b = p(c2);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, f))).toString(16).padStart(2, '0')).join(''); };

  // shared "Effect" wallpaper: blue light field with a group of lines sweeping across
  function wallpaper(x, W, H, k = 1) {
    let g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#031024'); g.addColorStop(0.5, '#0a2c56'); g.addColorStop(1, '#031024');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const cx = ((A.ph * 60) % (W + 300)) - 150; g = x.createRadialGradient(cx, H * 0.5, 4, cx, H * 0.5, 220);
    g.addColorStop(0, `rgba(126,200,227,${0.22 + 0.3 * A.energy})`); g.addColorStop(1, 'rgba(126,200,227,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save(); x.globalAlpha = 0.18 * k + 0.35 * A.beat * k; x.strokeStyle = LB; x.lineWidth = 1.1;
    for (let i = 0; i < 9; i++) { const o = ((A.ph * 90 + i * 34) % (W + H)) - H; x.beginPath(); x.moveTo(o, H); x.lineTo(o + H * 0.7, 0); x.stroke(); }
    x.restore();
  }
  function orb(x, X, Y, r, col, a = 1) {
    const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = Math.min(1, a); x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); x.globalAlpha = 1;
  }

  /* 1. SPACE PRODUCER — black & white checker, blinking spheres of light whose colour, size and movement follow the music */
  function space(x, st, W, H) {
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    const hz = H * 0.42;   // checker wall (top) + checker floor in perspective (bottom)
    const cs = 18, off = (A.ph * 14) % (cs * 2);
    for (let yy = 0; yy < hz; yy += cs) for (let xx = -cs * 2; xx < W + cs; xx += cs) {
      if (((Math.floor((xx + off) / cs) + yy / cs) & 1) === 0) { x.fillStyle = '#d9dde3'; x.globalAlpha = 0.16; x.fillRect(xx + (off % cs), yy, cs, cs); } }
    x.globalAlpha = 1;
    for (let r = 0; r < 9; r++) {
      const ya = H - (H - hz) * (r / 9) ** 1.6, yb = H - (H - hz) * ((r + 1) / 9) ** 1.6;
      for (let c = -14; c < 14; c++) { if (((c + r + Math.floor(A.ph * 2)) & 1)) continue;
        const sx = (v, yv) => W / 2 + (v) * (W * 0.09) * ((yv - hz) / (H - hz) * 2.2 + 0.25);
        x.fillStyle = '#e8ecf2'; x.globalAlpha = 0.10 + 0.22 * ((ya - hz) / (H - hz));
        x.beginPath(); x.moveTo(sx(c, ya), ya); x.lineTo(sx(c + 1, ya), ya); x.lineTo(sx(c + 1, yb), yb); x.lineTo(sx(c, yb), yb); x.fill(); } }
    x.globalAlpha = 1;
    const cols = [LB, ICE, VIO, TEAL, '#9fd8ff', '#b9a8ff', LB, '#7ff0ff'];
    for (let i = 0; i < 8; i++) {
      const f = (i + 0.5) / 8, lv = band(st, f * 0.85), a = A.ph * (0.35 + i * 0.07) + i * 1.7;
      const X = W / 2 + Math.cos(a) * W * (0.18 + 0.2 * ((i * 37) % 10) / 10), Y = H * 0.48 + Math.sin(a * 1.3) * H * 0.28 - lv * 18;
      const r = 7 + 36 * lv + 10 * A.beat * (i % 2), blink = Math.min(1, 0.25 + lv * 1.5);
      orb(x, X, Y, r, mix(cols[i], WHITE, lv * 0.6), blink);
      x.globalAlpha = 0.25 * blink; x.fillStyle = cols[i]; x.beginPath(); x.ellipse(X, H - 10, r * 0.9, 2.5, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
    }
  }

  /* 2. TYPE-A — blue light-pattern background with a group of squares sweeping across the display */
  function typeA(x, st, W, H) {
    wallpaper(x, W, H, 1);
    const n = 14, rows = 5, sz = 13, gap = 4, gw = n * (sz + gap), gx = ((A.ph * 70) % (W + gw)) - gw;
    for (let c = 0; c < n; c++) { const lv = band(st, c / n * 0.9), lit = Math.round(lv * rows * 1.15 + A.beat * 0.6);
      for (let r = 0; r < rows; r++) { const on = r < lit, X = gx + c * (sz + gap), Y = H * 0.5 + (rows / 2 - r - 1) * (sz + gap) + 8;
        x.globalAlpha = on ? 0.95 : 0.14; x.fillStyle = on ? (r === lit - 1 ? ICE : LB) : LB; x.fillRect(Math.round(X), Math.round(Y), sz, sz);
        if (on) { x.globalAlpha = 0.5; x.strokeStyle = WHITE; x.lineWidth = 0.8; x.strokeRect(Math.round(X) + 0.5, Math.round(Y) + 0.5, sz - 1, sz - 1); } } }
    // trailing echo squares
    for (let i = 0; i < 18; i++) { const lv = band(st, i / 18), X = (gx - 40 - i * 22 + W * 2) % (W + 40) - 20, Y = 30 + ((i * 53) % 100);
      x.globalAlpha = 0.12 + 0.5 * lv; x.fillStyle = i % 3 ? LB : VIO; const s = 4 + 10 * lv; x.fillRect(Math.round(X - s / 2), Math.round(Y - s / 2), s, s); }
    x.globalAlpha = 1;
  }

  /* 3. TYPE-B — geometric shapes hovering above a moving vortex grid */
  function typeB(x, st, W, H) {
    x.fillStyle = '#020a18'; x.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.62, rot = A.ph * 0.6;
    x.save(); x.translate(cx, cy); x.scale(1, 0.42);
    for (let i = 0; i < 12; i++) { const f = ((i + (A.ph * 1.4) % 1) / 12), r = 8 + f * f * 420;
      x.globalAlpha = 0.15 + 0.55 * f * (0.6 + A.bass); x.strokeStyle = i % 2 ? LB : MID; x.lineWidth = 1 + f * 1.4;
      x.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU + rot * (1 - f) * 2, rr = r * (1 + 0.06 * band(st, k / 48) * f); k ? x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.stroke(); }
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU + rot; x.globalAlpha = 0.28; x.strokeStyle = LB; x.lineWidth = 0.9;
      x.beginPath(); x.moveTo(Math.cos(a + 1.2) * 8, Math.sin(a + 1.2) * 8); x.quadraticCurveTo(Math.cos(a + 0.5) * 160, Math.sin(a + 0.5) * 160, Math.cos(a) * 430, Math.sin(a) * 430); x.stroke(); }
    x.restore();
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, 60 + 60 * A.bass); g.addColorStop(0, `rgba(216,244,255,${0.35 + 0.5 * A.beat})`); g.addColorStop(1, 'rgba(126,200,227,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const shapes = [3, 4, 6, 4, 5], cols = [LB, ICE, VIO, TEAL, '#9fd8ff'];
    shapes.forEach((sides, i) => { const lv = band(st, 0.04 + i * 0.17), X = W * (0.14 + i * 0.18), Y = H * 0.36 - 8 * Math.sin(A.ph * 1.5 + i) - lv * 14,
      R = 9 + 22 * lv + 6 * A.beat, sp = A.ph * (0.8 + i * 0.25) * (i % 2 ? -1 : 1);
      x.globalAlpha = 0.25; x.fillStyle = cols[i]; x.beginPath(); x.ellipse(X, H * 0.86, R, R * 0.22, 0, 0, TAU); x.fill();   // shadow on the grid
      x.save(); x.translate(X, Y); x.rotate(sp); x.scale(1, 0.75 + 0.25 * Math.cos(sp * 1.3));
      x.beginPath(); for (let k = 0; k <= sides; k++) { const a = k / sides * TAU - Math.PI / 2; k ? x.lineTo(Math.cos(a) * R, Math.sin(a) * R) : x.moveTo(Math.cos(a) * R, Math.sin(a) * R); }
      x.globalAlpha = 0.22 + 0.5 * lv; x.fillStyle = cols[i]; x.fill(); x.globalAlpha = 1; x.strokeStyle = mix(cols[i], WHITE, lv); x.lineWidth = 1.6; x.stroke(); x.restore(); });
    x.globalAlpha = 1;
  }

  /* 4. TYPE-C — full-width HD bar meters: 32 segmented bands with peak-hold dots and a mirrored floor reflection */
  const PK = new Float32Array(32), PKV = new Float32Array(32);
  function typeC(x, st, W, H, dt) {
    let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#020a18'); g.addColorStop(1, '#06203f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalAlpha = 0.12; x.strokeStyle = LB; x.lineWidth = 0.6;   // faint TFT grid
    for (let yy = 30; yy < H; yy += 12) { x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); } x.globalAlpha = 1;
    const n = 32, L = 34, Rr = W - 12, gap = 4, bw = (Rr - L - gap * (n - 1)) / n, top = 26, base = H - 30, segs = 16, sh = (base - top) / segs;
    ['0', '-10', '-20', '-30'].forEach((t, i) => v_label(x, t, 28, top + i * (base - top) / 3, ICE));
    for (let i = 0; i < n; i++) {
      const f = Math.pow(i / n, 1.08) * 0.92, lv = band(st, f), lit = Math.round(lv * segs), X = L + i * (bw + gap);
      for (let sgi = 0; sgi < segs; sgi++) { const Y = base - (sgi + 1) * sh, on = sgi < lit;
        x.globalAlpha = on ? 1 : 0.09; x.fillStyle = sgi >= segs - 3 ? WHITE : (sgi >= segs - 7 ? ICE : (sgi >= 4 ? LB : MID)); x.fillRect(X, Y + 1, bw, sh - 2.2);
        if (on) { x.globalAlpha = 0.18; x.fillRect(X, base + 4 + (sgi) * 1.6, bw, 1.2); } }   // reflection
      if (st.real) { if (lv >= PK[i]) { PK[i] = lv; PKV[i] = 0; } else { PKV[i] += dt * 1.6; PK[i] = Math.max(0, PK[i] - PKV[i] * dt); } }
      const py = base - Math.max(1, Math.round(PK[i] * segs)) * sh; x.globalAlpha = st.real ? 1 : 0.15; x.fillStyle = WHITE;
      x.beginPath(); x.arc(X + bw / 2, py - 1, Math.min(2.6, bw / 3), 0, TAU); x.fill();   // peak-hold dot
    }
    x.globalAlpha = 1; x.fillStyle = LB; x.fillRect(L, base + 1, Rr - L, 1);
    ['60', '250', '1K', '4K', '16K'].forEach((t, i) => v_label(x, t, L + (Rr - L) * (i / 4) * 0.97 + 6, H - 6, ICE));
  }
  function v_label(x, t, X, Y, col) { x.globalAlpha = 0.7; x.fillStyle = col; x.font = '700 9px Rajdhani, sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(t, X, Y); x.textAlign = 'left'; x.globalAlpha = 1; }

  /* 5. TYPE-D — alternates between two light-pattern images, with spectrum bars left & right and a live sound wave */
  function typeD(x, st, W, H) {
    const alt = Math.floor(A.beats / 8) % 2;   // swaps picture every 8 beats
    if (alt === 0) { wallpaper(x, W, H, 1.2); }
    else { x.fillStyle = '#030b1c'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 10; i++) { const r = ((i * 26 + A.ph * 40) % 260); x.globalAlpha = 0.5 * (1 - r / 260) * (0.5 + A.energy); x.strokeStyle = i % 2 ? LB : VIO; x.lineWidth = 3;
        x.beginPath(); x.arc(W / 2, H / 2, r, 0, TAU); x.stroke(); } x.globalAlpha = 1; }
    // left + right spectrum (mirrored, segmented, falling peaks)
    const n = 12, bw = 9, gap = 3, segs = 14, sh = (H - 30) / segs;
    for (const side of [0, 1]) for (let i = 0; i < n; i++) {
      const f = i / n, lv = band(st, f * 0.9), pk = st.real ? (st.peaks[Math.floor(f * 0.9 * 64)] || 0) : 0, lit = Math.round(lv * segs);
      const X = side ? W - 14 - (i + 1) * (bw + gap) + gap : 14 + i * (bw + gap);
      for (let s = 0; s < segs; s++) { const Y = H - 10 - (s + 1) * sh; x.globalAlpha = s < lit ? 0.95 : 0.1; x.fillStyle = s >= segs - 3 ? ICE : (s >= segs - 7 ? '#a8e4f5' : LB); x.fillRect(X, Y + 1, bw, sh - 2); }
      const py = H - 10 - Math.max(1, Math.round(pk * segs)) * sh; x.globalAlpha = st.real ? 1 : 0.1; x.fillStyle = WHITE; x.fillRect(X, py + 1, bw, 2);
    }
    x.globalAlpha = 1;
    // centre oscilloscope from the analyser's time-domain data
    const L = 14 + n * (bw + gap) + 10, Rr = W - L, w = st.wave, cy = H / 2 + 6;
    x.strokeStyle = LB; x.lineWidth = 2; x.shadowColor = LB; x.shadowBlur = 6; x.beginPath();
    for (let i = 0; i <= 160; i++) { const X = L + (Rr - L) * i / 160, v = st.real && w ? (w[Math.floor(i / 160 * (w.length - 1))] - 128) / 128 : 0, Y = cy - Math.max(-1, Math.min(1, v * 1.8)) * (H * 0.4);
      i ? x.lineTo(X, Y) : x.moveTo(X, Y); }
    x.stroke(); x.shadowBlur = 0;
    x.globalAlpha = 0.3; x.strokeStyle = ICE; x.lineWidth = 0.8; x.beginPath(); x.moveTo(L, cy); x.lineTo(Rr, cy); x.stroke(); x.globalAlpha = 1;
  }

  const PATS = [space, typeA, typeB, typeC, typeD];
  const hhmm = () => new Date().toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'America/Chicago'}).replace(/\s?[AP]M/, '');
  function draw(v, st, W, H) {
    const dt = feat(st); const m = Math.max(0, Math.min(4, st.viz | 0)), x = v.x;
    v.begin('#000', 0.75); x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
    try { PATS[m](x, st, W, H, dt); } catch (e) { console.error(e); }
    // on-screen labels, head-unit style
    x.globalAlpha = 0.55; x.fillStyle = '#000'; x.fillRect(0, 0, W, 17); x.globalAlpha = 1;
    v.label('SPECTRUM ANALYZER', 8, 9, 10, ICE, 'left', 0.75); v.label(NAMES[m], 112, 9, 12, LB, 'left', 1);
    for (let i = 0; i < 5; i++) v.box(W - 132 + i * 13, 5, 9, 7, LB, i === m ? 1 : 0.3, i === m);
    v.label(hhmm(), W - 8, 9, 12, ICE, 'right', 0.95);
    if (!st.real) { x.globalAlpha = 0.6; x.fillStyle = '#000'; x.fillRect(W / 2 - 120, H / 2 - 14, 240, 28); v.label('PRESS SOURCE TO TUNE IN', W / 2, H / 2, 15, LB, 'center', 1); }
    x.restore(); v.end(0.35);
  }
  function select(i, st) {
    st.viz = (st.viz === i) ? -1 : i; try { localStorage.setItem('etb.viz', String(st.viz)); } catch (_) {}
  }
  function keys(root, st) {   // keep the lit key in sync with the active pattern
    const f = root && root.querySelector('.face'); if (!f || f._viz === st.viz) return; f._viz = st.viz;
    f.querySelectorAll('[data-act^="viz"]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.act.slice(3) - 1 === st.viz)));
  }
  window.ETB_VIZ = {NAMES, KEYS, draw, select, keys, init: st => { const s = +(localStorage.getItem('etb.viz') ?? -1); st.viz = s >= 0 && s < 5 ? s : -1; }};
})();
