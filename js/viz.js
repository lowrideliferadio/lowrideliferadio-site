/* Spectrum Analyzer visualizers for every car deck — ten patterns.
   Original five in the spirit of a mid-2000s colour-TFT head unit's "Spectrum Analyzer" screen:
   SPACE PRODUCER, TYPE-A, TYPE-B, TYPE-C (bar meters), TYPE-D.
   Five more patterns: CHROME SPECTRUM, DOLPHIN LCD, DUNGEON, 3D PIPES, CANDY BURST.
   Original code and art. No third-party trademarks. Pipe joints are always perfect circles. Real station logo only.
   Driven ONLY by the real, lightly smoothed AnalyserNode on the playing stream (st.vfreq / st.vwave from js/app.js):
   32 log bands with per-band auto-gain, fast attack / slower fall, hopping peak-holds, and a kick detector on the low end.
   No audio (stopped, muted, or an analyser that reads silence) = the picture freezes; there is no invented motion.
   Drawn in design pixels through the VFD engine, so it is sharp at any devicePixelRatio. */
(function () {
  const NAMES = ['SPACE PRODUCER', 'TYPE-A', 'TYPE-B', 'TYPE-C BAR METER', 'TYPE-D',
    'CHROME SPECTRUM', 'DOLPHIN LCD', 'DUNGEON', '3D PIPES', 'CANDY BURST'];
  const KEYS = ['SPACE', 'TYPE A', 'TYPE B', 'TYPE C', 'TYPE D', 'CHROME', 'DOLPHIN', 'DUNGEON', 'PIPES', 'CANDY'];
  const LB = '#7EC8E3', ICE = '#d8f4ff', MID = '#1f6fb5', VIO = '#9a8cff', TEAL = '#5fe0d0', WHITE = '#ffffff';
  const TAU = Math.PI * 2, NB = 32;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  /* ---------------- audio features ---------------- */
  const A = {t: 0, last: 0, ph: 0, real: false, frames: 0, beats: 0, lastBeat: -9, K: 0, low: 0, lowPrev: 0, fm: 0.02, fd: 0.02,
    energy: 0, bass: 0, rawMax: 0, raw: new Float32Array(NB), hi: new Float32Array(NB), lo: new Float32Array(NB).fill(1),
    D: new Float32Array(NB), P: new Float32Array(NB), PH: new Float32Array(NB), PV: new Float32Array(NB), edges: null, sr: 0, n: 0};
  function edges(sr, n) {   // FFT bin range for 32 log-spaced bands, 32 Hz .. 16 kHz
    const e = []; for (let i = 0; i <= NB; i++) e.push(Math.max(1, Math.min(n - 1, Math.round(32 * Math.pow(16000 / 32, i / NB) / (sr / 2) * n)))); return e;
  }
  function feat(st) {
    const now = performance.now() / 1000, dt = Math.min(0.1, A.last ? now - A.last : 0.033); A.last = now; A.t += dt;
    const f = st.vfreq, real = !!(st.real && f); A.real = real; A.rawMax = st.rawMax || 0;
    if (real) {
      if (A.sr !== st.sr || A.n !== f.length) { A.sr = st.sr || 44100; A.n = f.length; A.edges = edges(A.sr, A.n); }
      const E = A.edges; let low = 0, lc = 0; const lb0 = Math.round(40 / (A.sr / 2) * A.n), lb1 = Math.max(lb0 + 1, Math.round(120 / (A.sr / 2) * A.n));
      for (let k = lb0; k <= lb1; k++) { low += f[k]; lc++; } low = low / lc / 255;
      let e = 0;
      for (let i = 0; i < NB; i++) {
        let m = 0; for (let k = E[i]; k <= Math.max(E[i], E[i + 1] - 1); k++) if (f[k] > m) m = f[k];
        const v = m / 255; A.raw[i] = v;
        if (A.frames === 0) { A.lo[i] = v; A.hi[i] = v + 0.1; }
        A.hi[i] = Math.max(v, A.hi[i] - 0.22 * dt); A.lo[i] = Math.min(v, A.lo[i] + 0.10 * dt);   // per-band auto gain
        const n = 0.7 * clamp((v - A.lo[i]) / Math.max(0.16, A.hi[i] - A.lo[i])) + 0.3 * clamp((v - 0.25) / 0.65);
        A.D[i] = Math.max(n, A.D[i] - 2.0 * dt);                                   // fast attack, ~0.5 s fall
        if (A.D[i] >= A.P[i]) { A.P[i] = A.D[i]; A.PH[i] = 0.32; A.PV[i] = 0; }      // peak hold, then gravity
        else if ((A.PH[i] -= dt) < 0) { A.PV[i] += 3.2 * dt; A.P[i] = Math.max(A.D[i], A.P[i] - A.PV[i] * dt); }
        e += A.D[i];
      }
      A.energy = e / NB; A.bass = (A.D[0] + A.D[1] + A.D[2] + A.D[3] + A.D[4]) / 5;
      const flux = Math.max(0, low - A.lowPrev); A.lowPrev = low; A.low = low;   // kick onset on 40-120 Hz
      A.lowAvg = (A.lowAvg || low) + (low - (A.lowAvg || low)) * 0.05;
      if (flux > Math.max(0.018, A.fm + 1.5 * A.fd) && low > A.lowAvg && A.t - A.lastBeat > 0.2) { A.K = 1; A.beats++; A.lastBeat = A.t; A.ph += 0.35; }
      A.fm += (flux - A.fm) * 0.08; A.fd += (Math.abs(flux - A.fm) - A.fd) * 0.08;
      A.ph += dt * (0.25 + 2.4 * A.energy);
      A.frames++;
    }
    A.K *= Math.exp(-dt / 0.11);
    if (!real) A.K = 0;
    window.ETB_VIZ_STATS = {deck: st.deckId || '', mode: st.viz, name: NAMES[st.viz] || '', real, rawMax: A.rawMax, energy: +A.energy.toFixed(3),
      bass: +A.bass.toFixed(3), low: +A.low.toFixed(3), kick: +A.K.toFixed(2), beats: A.beats, frames: A.frames,
      bars: Array.from(A.D.slice(0, 16), v => +v.toFixed(2)), peaks: Array.from(A.P.slice(0, 16), v => +v.toFixed(2))};
    return dt;
  }
  const band = f => A.real ? A.D[Math.min(NB - 1, Math.max(0, Math.floor(f * NB)))] : 0;
  const peak = f => A.real ? A.P[Math.min(NB - 1, Math.max(0, Math.floor(f * NB)))] : 0;
  const mix = (c1, c2, f) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const a = p(c1), b = p(c2);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * clamp(f)).toString(16).padStart(2, '0')).join(''); };

  /* ---------------- shared pieces ---------------- */
  function wallpaper(x, W, H, k = 1) {   // blue light wallpaper with a group of lines sweeping across ("Effect")
    let g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#031024'); g.addColorStop(0.5, mix('#0a2c56', '#1c5f9a', A.K * 0.8)); g.addColorStop(1, '#031024');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const cx = ((A.ph * 80) % (W + 300)) - 150; g = x.createRadialGradient(cx, H * 0.5, 4, cx, H * 0.5, Math.max(W, H) * 0.4);
    g.addColorStop(0, `rgba(126,200,227,${0.18 + 0.4 * A.energy + 0.3 * A.K})`); g.addColorStop(1, 'rgba(126,200,227,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save(); x.globalAlpha = (0.15 + 0.5 * A.K) * k; x.strokeStyle = LB; x.lineWidth = 1.2;
    for (let i = 0; i < 10; i++) { const o = ((A.ph * 120 + i * W / 9) % (W + H)) - H; x.beginPath(); x.moveTo(o, H); x.lineTo(o + H * 0.7, 0); x.stroke(); }
    x.restore();
  }
  function orb(x, X, Y, r, col, a = 1) {
    if (r <= 0.5) return; const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(255,255,255,${clamp(a)})`); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = clamp(a); x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); x.globalAlpha = 1;
  }
  function meters(x, X0, X1, top, base, n, f0, f1, mirror, u) {   // segmented bars with hopping peak-holds
    const gap = 3 * u, bw = (X1 - X0 - gap * (n - 1)) / n, segs = Math.max(10, Math.round((base - top) / (7 * u))), sh = (base - top) / segs;
    for (let i = 0; i < n; i++) {
      const fi = f0 + (f1 - f0) * (i + 0.5) / n, lv = band(fi), pk = peak(fi), lit = Math.round(lv * segs), X = mirror ? X1 - (i + 1) * bw - i * gap : X0 + i * (bw + gap);
      for (let s = 0; s < segs; s++) { const on = s < lit; x.globalAlpha = on ? 1 : 0.08;
        x.fillStyle = s >= segs * 0.82 ? WHITE : (s >= segs * 0.6 ? ICE : (s >= segs * 0.22 ? LB : MID)); x.fillRect(X, base - (s + 1) * sh + 1, bw, sh - Math.max(1.2, sh * 0.22)); }
      if (A.real) { x.globalAlpha = 1; x.fillStyle = WHITE; x.fillRect(X, base - Math.max(1, Math.round(pk * segs)) * sh - 1.5 * u, bw, 2.2 * u); }
    }
    x.globalAlpha = 1;
  }

  /* 1. SPACE PRODUCER — black & white checker, blinking spheres of light (colour, size, movement follow the music) */
  function space(x, W, H, u) {
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    const hz = H * 0.42, cs = 18 * u, off = (A.ph * 18 * u) % (cs * 2), fl = 0.14 + 0.22 * A.K;
    for (let yy = 0; yy < hz; yy += cs) for (let xx = -cs * 2; xx < W + cs; xx += cs)
      if (((Math.round((xx + off) / cs) + Math.round(yy / cs)) & 1) === 0) { x.fillStyle = '#d9dde3'; x.globalAlpha = fl; x.fillRect(xx + (off % cs), yy, cs, cs); }
    for (let r = 0; r < 9; r++) { const ya = H - (H - hz) * (r / 9) ** 1.6, yb = H - (H - hz) * ((r + 1) / 9) ** 1.6;
      for (let c = -16; c < 16; c++) { if (((c + r + Math.floor(A.ph * 2)) & 1)) continue;
        const sx = (v, yv) => W / 2 + v * (W * 0.09) * ((yv - hz) / (H - hz) * 2.2 + 0.25);
        x.fillStyle = '#e8ecf2'; x.globalAlpha = (0.1 + 0.25 * ((ya - hz) / (H - hz))) * (1 + 1.2 * A.K);
        x.beginPath(); x.moveTo(sx(c, ya), ya); x.lineTo(sx(c + 1, ya), ya); x.lineTo(sx(c + 1, yb), yb); x.lineTo(sx(c, yb), yb); x.fill(); } }
    x.globalAlpha = 1;
    const cols = [LB, ICE, VIO, TEAL, '#9fd8ff', '#b9a8ff', LB, '#7ff0ff', ICE, VIO];
    for (let i = 0; i < 10; i++) {
      const f = (i + 0.5) / 10, lv = band(f * 0.8), a = A.ph * (0.4 + i * 0.08) + i * 1.7;
      const X = W / 2 + Math.cos(a) * W * (0.16 + 0.22 * ((i * 37) % 10) / 10), Y = H * 0.5 + Math.sin(a * 1.3) * H * 0.26 - lv * 22 * u;
      const r = (4 + 34 * lv * lv + 16 * A.K * (i < 4 ? 1 : 0.4)) * u;
      orb(x, X, Y, r, mix(cols[i], WHITE, lv * 0.7), 0.1 + lv * 1.2);
      x.globalAlpha = 0.3 * lv; x.fillStyle = cols[i]; x.beginPath(); x.ellipse(X, H - 8 * u, r * 0.9, 2.5 * u, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
    }
  }
  /* 2. TYPE-A — blue light pattern with a group of squares sweeping across */
  function typeA(x, W, H, u) {
    wallpaper(x, W, H, 1);
    const rows = Math.max(5, Math.round(H / (20 * u))), sz = (H * 0.78) / rows - 4 * u, gap = 4 * u, n = 16, gw = n * (sz + gap), gx = ((A.ph * 90 * u) % (W + gw)) - gw;
    const y0 = H * 0.92;
    for (let c = 0; c < n; c++) { const lv = band(c / n * 0.9), lit = Math.round(lv * rows);
      for (let r = 0; r < rows; r++) { const on = r < lit, X = Math.round(gx + c * (sz + gap)), Y = Math.round(y0 - (r + 1) * (sz + gap));
        x.globalAlpha = on ? 1 : 0.1; x.fillStyle = on ? (r === lit - 1 ? WHITE : (r > rows * 0.6 ? ICE : LB)) : LB; x.fillRect(X, Y, sz, sz);
        if (on) { x.globalAlpha = 0.6; x.strokeStyle = WHITE; x.lineWidth = 0.8; x.strokeRect(X + 0.5, Y + 0.5, sz - 1, sz - 1); } } }
    for (let i = 0; i < 24; i++) { const lv = band(i / 24), X = (gx - 40 - i * 26 * u + W * 3) % (W + 40) - 20, Y = H * 0.15 + ((i * 53) % 100) / 100 * H * 0.5;
      x.globalAlpha = 0.1 + 0.8 * lv; x.fillStyle = i % 3 ? LB : VIO; const s = (3 + 14 * lv + 6 * A.K) * u; x.fillRect(Math.round(X - s / 2), Math.round(Y - s / 2), s, s); }
    x.globalAlpha = 1;
  }
  /* 3. TYPE-B — geometric shapes hovering above a moving vortex grid */
  function typeB(x, W, H, u) {
    x.fillStyle = mix('#020a18', '#0b2a55', A.K * 0.7); x.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.64, rot = A.ph * 0.7, R = Math.max(W, H) * 0.75;
    x.save(); x.translate(cx, cy); x.scale(1, 0.42);
    for (let i = 0; i < 12; i++) { const f = ((i + (A.ph * 1.6) % 1) / 12), r = 6 * u + f * f * R * (1 + 0.12 * A.K);
      x.globalAlpha = 0.12 + 0.6 * f * (0.5 + A.bass); x.strokeStyle = i % 2 ? LB : MID; x.lineWidth = (1 + f * 1.6) * u;
      x.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU + rot * (1 - f) * 2, rr = r * (1 + 0.12 * band(k / 48) * f); k ? x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.stroke(); }
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU + rot; x.globalAlpha = 0.22 + 0.3 * A.K; x.strokeStyle = LB; x.lineWidth = 0.9 * u;
      x.beginPath(); x.moveTo(Math.cos(a + 1.2) * 8, Math.sin(a + 1.2) * 8); x.quadraticCurveTo(Math.cos(a + 0.5) * R * 0.4, Math.sin(a + 0.5) * R * 0.4, Math.cos(a) * R, Math.sin(a) * R); x.stroke(); }
    x.restore();
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, (50 + 90 * A.bass + 60 * A.K) * u); g.addColorStop(0, `rgba(216,244,255,${0.3 + 0.6 * A.K})`); g.addColorStop(1, 'rgba(126,200,227,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const shapes = [3, 4, 6, 4, 5], cols = [LB, ICE, VIO, TEAL, '#9fd8ff'];
    shapes.forEach((sides, i) => { const lv = band(0.03 + i * 0.16), X = W * (0.14 + i * 0.18), Y = H * 0.34 - 8 * u * Math.sin(A.ph * 1.5 + i) - lv * 18 * u - A.K * 6 * u,
      Rr = (6 + 26 * lv + 10 * A.K) * u, sp = A.ph * (0.9 + i * 0.25) * (i % 2 ? -1 : 1);
      x.globalAlpha = 0.25 * (0.3 + lv); x.fillStyle = cols[i]; x.beginPath(); x.ellipse(X, H * 0.88, Rr, Rr * 0.22, 0, 0, TAU); x.fill();
      x.save(); x.translate(X, Y); x.rotate(sp); x.scale(1, 0.75 + 0.25 * Math.cos(sp * 1.3));
      x.beginPath(); for (let k = 0; k <= sides; k++) { const a = k / sides * TAU - Math.PI / 2; k ? x.lineTo(Math.cos(a) * Rr, Math.sin(a) * Rr) : x.moveTo(Math.cos(a) * Rr, Math.sin(a) * Rr); }
      x.globalAlpha = 0.2 + 0.7 * lv; x.fillStyle = cols[i]; x.fill(); x.globalAlpha = 1; x.strokeStyle = mix(cols[i], WHITE, lv); x.lineWidth = 1.6 * u; x.stroke(); x.restore(); });
    x.globalAlpha = 1;
  }
  /* 4. TYPE-C — full-width bar meters: 32 bands, fast attack / slower fall, hopping peak-holds */
  function typeC(x, W, H, u) {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#020a18'); g.addColorStop(1, mix('#06203f', '#12467a', A.K)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalAlpha = 0.12; x.strokeStyle = LB; x.lineWidth = 0.6; for (let yy = 26 * u; yy < H; yy += 12 * u) { x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); } x.globalAlpha = 1;
    const L = 30 * u, Rr = W - 10 * u, top = 24 * u, base = H - 22 * u;
    meters(x, L, Rr, top, base, 32, 0, 1, false, u);
    x.globalAlpha = 0.25; x.fillStyle = LB; for (let i = 0; i < 32; i++) { const bw = (Rr - L) / 32; x.fillRect(L + i * bw, base + 3 * u, bw - 3 * u, Math.max(0, band((i + 0.5) / 32)) * 8 * u); }
    x.globalAlpha = 1; x.fillStyle = LB; x.fillRect(L, base + 1, Rr - L, 1);
    x.font = `700 ${9 * u}px Rajdhani, sans-serif`; x.textBaseline = 'middle'; x.fillStyle = ICE; x.globalAlpha = 0.7;
    x.textAlign = 'right'; ['0', '-10', '-20', '-30'].forEach((t, i) => x.fillText(t, L - 5 * u, top + i * (base - top) / 3));
    x.textAlign = 'center'; ['32', '125', '500', '2K', '8K', '16K'].forEach((t, i) => x.fillText(t, L + (Rr - L) * i / 5, H - 7 * u));
    x.textAlign = 'left'; x.globalAlpha = 1;
  }
  /* 5. TYPE-D — alternates two light patterns (every 4 kicks), spectrum left & right, live sound wave in the middle */
  function typeD(x, W, H, u, st) {
    if (Math.floor(A.beats / 4) % 2 === 0) wallpaper(x, W, H, 1.3);
    else { x.fillStyle = mix('#030b1c', '#0d2f5e', A.K * 0.7); x.fillRect(0, 0, W, H);
      for (let i = 0; i < 12; i++) { const r = ((i * W / 22 + A.ph * 60 * u) % (W * 0.55)); x.globalAlpha = 0.6 * (1 - r / (W * 0.55)) * (0.4 + A.energy + A.K); x.strokeStyle = i % 2 ? LB : VIO; x.lineWidth = 3 * u;
        x.beginPath(); x.arc(W / 2, H / 2, r, 0, TAU); x.stroke(); } x.globalAlpha = 1; }
    const sw = W * 0.24, top = 24 * u, base = H - 8 * u;
    meters(x, 10 * u, 10 * u + sw, top, base, 12, 0, 0.85, false, u);
    meters(x, W - 10 * u - sw, W - 10 * u, top, base, 12, 0, 0.85, true, u);
    const L = 20 * u + sw, Rr = W - 20 * u - sw, w = st.vwave, cy = (top + base) / 2;
    x.strokeStyle = LB; x.lineWidth = 2 * u; x.shadowColor = LB; x.shadowBlur = 6 * u; x.beginPath();
    for (let i = 0; i <= 200; i++) { const X = L + (Rr - L) * i / 200, v = A.real && w ? (w[Math.floor(i / 200 * (w.length - 1))] - 128) / 128 : 0, Y = cy - Math.max(-1, Math.min(1, v * 2.2)) * (base - top) * 0.48;
      i ? x.lineTo(X, Y) : x.moveTo(X, Y); }
    x.stroke(); x.shadowBlur = 0;
    x.globalAlpha = 0.3; x.strokeStyle = ICE; x.lineWidth = 0.8; x.beginPath(); x.moveTo(L, cy); x.lineTo(Rr, cy); x.stroke(); x.globalAlpha = 1;
  }


  /* shared state for the five lowrider patterns (allocated once) */
  const GOLD = '#ffd24a', MAG = '#ff3d8a', LIME = '#b8ff3a', ORNG = '#ff7a18', PINK = '#ff4ad2', CANDY = ['#ff2d6a', '#ff7a18', '#ffd24a', '#c44dff', '#3dffc0', '#ff4ad2', '#5ee0ff', '#ff9ad5'];
  let LOGO = 0;
  function logoImg() {
    if (LOGO === 0) { LOGO = new Image(); LOGO.decoding = 'async'; LOGO.src = 'assets/logo-256.webp'; }
    return (LOGO && LOGO.complete && LOGO.naturalWidth) ? LOGO : null;
  }
  const PART = Array.from({length: 110}, () => ({l: 0, x: 0, y: 0, vx: 0, vy: 0, r: 1, c: 0, a: 0}));
  function safeArea(W, H, u) {
    const top = 20 * u, bot = H >= 340 ? 248 : H - 5 * u;
    return {top, bot, mid: (top + bot) / 2, h: bot - top, left: 8 * u, right: W - 8 * u};
  }

  /* 6. CHROME SPECTRUM — polished chrome 3-D bars, candy under-glow, hopping peak caps */
  function chrome(x, W, H, u) {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#07060a'); g.addColorStop(0.55, mix('#1a0a16', '#2a1030', A.K * 0.8)); g.addColorStop(1, '#05040a');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const vg = x.createRadialGradient(W * 0.5, H * 0.2, 8, W * 0.5, H * 0.2, W * 0.55);
    vg.addColorStop(0, `rgba(255,210,74,${0.05 + 0.18 * A.K})`); vg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    const S = safeArea(W, H, u), n = 20, L = 14 * u, Rr = W - 14 * u, top = S.top + 8 * u, base = S.bot - 8 * u, gap = 3.2 * u, bw = (Rr - L - gap * (n - 1)) / n, depth = Math.max(3, Math.min(5 * u, (top - 17 * u) * 0.8));
    x.save(); x.beginPath(); x.rect(0, S.top, W, S.bot - S.top); x.clip();
    for (let i = 0; i < n; i++) {
      const fi = (i + 0.5) / n, lv = band(fi), pk = peak(fi), h = Math.max(2 * u, lv * (base - top)), X = L + i * (bw + gap), Y = base - h, col = CANDY[i % CANDY.length];
      x.globalAlpha = 0.18 + 0.55 * lv; x.fillStyle = col; x.fillRect(X - 1, base, bw + 2, Math.max(2 * u, (6 + 14 * lv + 10 * A.K) * u));
      x.globalAlpha = 1;
      x.fillStyle = '#1a1c22'; x.beginPath(); x.moveTo(X + bw, Y); x.lineTo(X + bw + depth, Y - depth); x.lineTo(X + bw + depth, base - depth); x.lineTo(X + bw, base); x.fill();
      const cg = x.createLinearGradient(X, Y, X + bw, base);
      cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.18, '#dfe6ef'); cg.addColorStop(0.42, mix('#9aa3b0', col, 0.25 + 0.4 * A.K)); cg.addColorStop(0.7, '#3a3f48'); cg.addColorStop(1, '#12141a');
      x.fillStyle = cg; x.fillRect(X, Y, bw, h);
      const hi = x.createLinearGradient(X, Y, X + bw * 0.45, Y);
      hi.addColorStop(0, 'rgba(255,255,255,0.85)'); hi.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = hi; x.fillRect(X, Y, bw * 0.38, Math.max(2, h));
      x.fillStyle = mix('#f4f7fb', col, 0.2); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + depth, Y - depth); x.lineTo(X + bw + depth, Y - depth); x.lineTo(X + bw, Y); x.fill();
      if (A.real) { const py = base - Math.max(2 * u, pk * (base - top)) - 3 * u; x.fillStyle = '#fff'; x.shadowColor = col; x.shadowBlur = 6 * u; x.fillRect(X, py, bw, 2.2 * u); x.shadowBlur = 0; }
    }
    x.globalAlpha = 0.35; x.fillStyle = '#c9d0da'; x.fillRect(L, base + 1, Rr - L, 1.2 * u); x.globalAlpha = 1;
    x.restore();
  }

  /* 7. DOLPHIN LCD — original late-90s head-unit OEL/LCD (no trademarks): pixel dolphin
     jumps the waves on the kick, segmented spectrum + L/R meters, 5×7 readouts, smoked glass. */
  const DOL = {art: null, jump: 0, x: 0.18, dir: 1, splash: 0};
  const PX = {
    A:['01110','10001','10001','11111','10001','10001','10001'], B:['11110','10001','10001','11110','10001','10001','11110'],
    C:['01110','10001','10000','10000','10000','10001','01110'], D:['11110','10001','10001','10001','10001','10001','11110'],
    E:['11111','10000','10000','11110','10000','10000','11111'], F:['11111','10000','10000','11110','10000','10000','10000'],
    G:['01110','10001','10000','10111','10001','10001','01111'], H:['10001','10001','10001','11111','10001','10001','10001'],
    I:['01110','00100','00100','00100','00100','00100','01110'], J:['00111','00010','00010','00010','00010','10010','01100'],
    K:['10001','10010','10100','11000','10100','10010','10001'], L:['10000','10000','10000','10000','10000','10000','11111'],
    M:['10001','11011','10101','10101','10001','10001','10001'], N:['10001','11001','10101','10011','10001','10001','10001'],
    O:['01110','10001','10001','10001','10001','10001','01110'], P:['11110','10001','10001','11110','10000','10000','10000'],
    R:['11110','10001','10001','11110','10100','10010','10001'], S:['01111','10000','10000','01110','00001','00001','11110'],
    T:['11111','00100','00100','00100','00100','00100','00100'], U:['10001','10001','10001','10001','10001','10001','01110'],
    V:['10001','10001','10001','10001','10001','01010','00100'], W:['10001','10001','10001','10101','10101','10101','01010'],
    Y:['10001','10001','01010','00100','00100','00100','00100'], Z:['11111','00001','00010','00100','01000','10000','11111'],
    '0':['01110','10001','10011','10101','11001','10001','01110'], '1':['00100','01100','00100','00100','00100','00100','01110'],
    '2':['01110','10001','00001','00010','00100','01000','11111'], '3':['01110','10001','00001','00110','00001','10001','01110'],
    '4':['00010','00110','01010','10010','11111','00010','00010'], '5':['11111','10000','11110','00001','00001','10001','01110'],
    '6':['01110','10000','11110','10001','10001','10001','01110'], '7':['11111','00001','00010','00100','01000','01000','01000'],
    '8':['01110','10001','10001','01110','10001','10001','01110'], '9':['01110','10001','10001','01111','00001','00001','01110'],
    ':':['00000','00100','00100','00000','00100','00100','00000'], '-':['00000','00000','00000','11111','00000','00000','00000'],
    '.':['00000','00000','00000','00000','00000','01100','01100'], ' ':['00000','00000','00000','00000','00000','00000','00000'],
    "'":['00100','00100','01000','00000','00000','00000','00000']
  };
  const CYN = '#7ef7ea', CYND = '#1aaea3', AMB = '#ffc35c';
  function ptext(x, str, X, Y, s, col) {
    x.fillStyle = col; let ox = X;
    for (const ch of str.toUpperCase()) {
      const g = PX[ch]; if (g) { for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r][c] === '1') x.fillRect(ox + c * s, Y + r * s, s, s); }
      ox += 6 * s;
    }
    return ox;
  }
  function bakeDolphin() {
    if (DOL.art) return DOL.art;
    const swim = [
      '................................',
      '..................xxxx..........',
      '................xxxxxxxx........',
      '...............xxxxxxxxxx.......',
      '..............xxxxxxeexxxx......',
      '.............xxxxxxxxxxxxxxxx...',
      '....xx......xxxxxxxxxxxxxxxxxx..',
      '..xxxx.....xxxxxxxxxxxxxxxxxxx..',
      'xxxx...xxxxxxxxxxxxxxxxxxxxx....',
      '.......xxxxxxxxxxxxxxxxxxx......',
      '........xxxxxxxxxxxxxxxx..xx....',
      '.........xxxxxxxxxxxxx...xxxx...',
      '..........xxxxxxxxxx......xxx...',
      '...........xxxxxxxx........xx...',
      '............xxxxx...............',
      '................................'
    ];
    const jump = [
      '................................',
      '..........xx...........xxxx.....',
      '........xxxx.........xxxxxx.....',
      '.......xxxxxx......xxxxxxxx.....',
      '......xxxxxxxx...xxxxxxxxxx.....',
      '.....xxxxxxeexxxxxxxxxxxxxxxx...',
      '....xxxxx..xxxxxxxxxxxxxxxxx....',
      '...xxxx.....xxxxxxxxxxxxxxx.....',
      '..xxx........xxxxxxxxxxxx.......',
      '.xx..........xxxxxxxxxx..xxx....',
      '..............xxxxxxxx....xxxx..',
      '...............xxxxxx......xxx..',
      '................xxxx........xx..',
      '.................xx.............',
      '................................',
      '................................'
    ];
    const sc = 5;
    const bake = rows => {
      const w = rows[0].length * sc, h = rows.length * sc, c = document.createElement('canvas');
      c.width = w + sc * 4; c.height = h + sc * 4; const z = c.getContext('2d');
      const plot = (col, blur) => {
        z.fillStyle = col; z.shadowColor = '#5ff0e0'; z.shadowBlur = blur;
        for (let r = 0; r < rows.length; r++) for (let colx = 0; colx < rows[r].length; colx++) {
          const ch = rows[r][colx]; if (ch === '.') continue;
          z.fillStyle = ch === 'e' ? '#071014' : col; z.fillRect(sc * 2 + colx * sc, sc * 2 + r * sc, sc, sc);
        }
        z.shadowBlur = 0;
      };
      plot('#2ec8bc', sc * 2.2); plot('#8ffaf0', 0);
      // eye glint
      z.fillStyle = '#c8fff8';
      for (let r = 0; r < rows.length; r++) for (let colx = 0; colx < rows[r].length; colx++)
        if (rows[r][colx] === 'e') z.fillRect(sc * 2 + colx * sc + sc * 0.55, sc * 2 + r * sc + sc * 0.2, sc * 0.35, sc * 0.35);
      const flip = document.createElement('canvas'); flip.width = c.width; flip.height = c.height;
      const fz = flip.getContext('2d'); fz.translate(c.width, 0); fz.scale(-1, 1); fz.drawImage(c, 0, 0);
      return {r: c, l: flip, w: c.width, h: c.height};
    };
    DOL.art = {swim: bake(swim), jump: bake(jump)};
    return DOL.art;
  }
  function dolphin(x, W, H, u, st, dt) {
    dt = dt > 0 ? dt : 0.033;
    const S = safeArea(W, H, u), art = bakeDolphin();
    const force = window.ETB_VIZ_FORCE_JUMP;
    // smoked LCD well
    const bg = x.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#031016'); bg.addColorStop(0.6, mix('#041820', '#0a3a38', A.K * 0.35)); bg.addColorStop(1, '#02080c');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const inset = 5 * u;
    const L = S.left + inset, R = S.right - inset, T = S.top + 2 * u, B = S.bot - inset;
    x.save();
    x.beginPath(); const rr = 5 * u;
    x.moveTo(L + rr, T); x.arcTo(R, T, R, B, rr); x.arcTo(R, B, L, B, rr); x.arcTo(L, B, L, T, rr); x.arcTo(L, T, R, T, rr); x.closePath(); x.clip();
    x.fillStyle = '#030b0f'; x.fillRect(L, T, R - L, B - T);
    const glow = x.createRadialGradient((L + R) / 2, (T + B) / 2, 8, (L + R) / 2, (T + B) / 2, Math.max(R - L, B - T) * 0.55);
    glow.addColorStop(0, `rgba(40,180,170,${0.07 + 0.16 * A.energy + 0.2 * A.K})`); glow.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = glow; x.fillRect(L, T, R - L, B - T);

    const short = (B - T) < 155;
    const sPix = Math.max(1, Math.min(2, u > 1.3 ? 2 : 1));
    const readY = T + 3 * u;
    const meterW = 8 * u, playL = L + meterW + 8 * u, playR = R - meterW - 8 * u;
    const t0 = playL;
    ptext(x, 'ET-TUNER', t0, readY, sPix, CYN);
    const tLive = t0 + 10 * 6 * sPix;
    ptext(x, st && st.live ? 'LIVE' : 'AUTO', tLive, readY, sPix, AMB);
    ptext(x, 'ST', tLive + 7 * 6 * sPix, readY, sPix, A.real ? CYN : CYND);
    if (!short) ptext(x, 'LOWRIDE LIFE', t0, readY + 9 * sPix, sPix, CYN);

    const gapY = Math.max(4, 4 * u);
    const specH = short ? Math.max(16 * u, Math.min(22 * u, S.h * 0.16)) : Math.max(28, Math.min(S.h * 0.18, 52));
    const specTop = B - gapY - specH, seaY = specTop - gapY;
    const playTop = readY + (short ? 10 : 18) * sPix, playH = seaY - playTop;

    // L/R segmented level meters
    const lvL = A.real ? Math.min(1, A.bass * 1.1 + A.K * 0.35) : 0, lvR = A.real ? Math.min(1, A.energy * 1.2 + band(0.7) * 0.5) : 0;
    const labH = 8 * sPix, meterTop = playTop + labH, segs = Math.max(8, Math.round(specH / (4 * u))), sh = (B - 10 * u - meterTop) / segs;
    const mtr = (X, lv) => {
      for (let i = 0; i < segs; i++) {
        const on = i / segs < lv, Y = B - 10 * u - (i + 1) * sh;
        x.fillStyle = on ? (i > segs * 0.75 ? AMB : CYN) : '#0a2224';
        x.globalAlpha = on ? 1 : 0.55; x.fillRect(X, Y + 1, meterW, sh - 2);
      }
      x.globalAlpha = 1;
    };
    mtr(L + 5 * u, lvL); mtr(R - 5 * u - meterW, lvR);
    ptext(x, 'L', L + 5 * u, playTop, sPix, CYN);
    ptext(x, 'R', R - 5 * u - meterW, playTop, sPix, CYN);
    // segmented spectrum along the bottom
    const nBar = 20, gap = 2 * u, bw = (playR - playL - gap * (nBar - 1)) / nBar, bSeg = Math.max(5, Math.round(specH / (3.4 * u))), bsh = specH / bSeg;
    for (let i = 0; i < nBar; i++) {
      const lv = band((i + 0.5) / nBar), pk = peak((i + 0.5) / nBar), lit = Math.round(lv * bSeg), X = playL + i * (bw + gap);
      for (let s = 0; s < bSeg; s++) {
        x.globalAlpha = s < lit ? 1 : 0.28; x.fillStyle = s >= bSeg * 0.78 ? AMB : (s >= bSeg * 0.5 ? '#b8fff6' : CYN);
        x.fillRect(X, specTop + specH - (s + 1) * bsh + 1, bw, bsh - 1.6);
      }
      if (A.real) { x.globalAlpha = 1; x.fillStyle = '#e8fffb'; x.fillRect(X, specTop + specH - Math.max(1, Math.round(pk * bSeg)) * bsh - 1, bw, 1.6 * u); }
    }
    x.globalAlpha = 1;

    // waves (pixel blocks) in the sea band
    const wCols = Math.max(24, Math.round((playR - playL) / (3 * sPix)));
    const cw = (playR - playL) / wCols, amp = Math.min(playH * 0.18, 14 * u) * (0.45 + 0.55 * (A.real ? A.bass : 0.2));
    const surf = px => {
      const t = A.t, f = (px - playL) / Math.max(1, playR - playL);
      return seaY - (Math.sin(f * 7 + t * 3.2) * amp + Math.sin(f * 13 + t * 5.1) * amp * 0.35 + A.K * 6 * u);
    };
    for (let i = 0; i < wCols; i++) {
      const X = playL + i * cw, y0 = surf(X + cw * 0.5), foam = y0 + 2 * u;
      x.fillStyle = '#0a3d3a'; x.globalAlpha = 0.85; x.fillRect(X, y0, cw + 0.5, seaY + 4 * u - y0);
      x.fillStyle = CYN; x.globalAlpha = 0.7 + 0.3 * A.K; x.fillRect(X, y0, cw + 0.5, Math.max(sPix, 2 * u));
      x.fillStyle = '#e8fffb'; x.globalAlpha = 0.35 + 0.4 * A.K; x.fillRect(X, y0 - sPix, cw * 0.6, sPix);
    }
    x.globalAlpha = 1;

    // dolphin swim / jump (timed to the kick)
    const speed = (0.12 + 0.38 * (A.real ? A.energy : 0.08)) * (DOL.dir);
    DOL.x += speed * dt;
    if (DOL.x > 0.92) { DOL.x = 0.92; DOL.dir = -1; }
    if (DOL.x < 0.08) { DOL.x = 0.08; DOL.dir = 1; }
    if (force) DOL.jump = 0.48;
    else {
      if (A.real && A.K > 0.55 && DOL.jump <= 0) DOL.jump = 0.001;
      if (DOL.jump > 0) { DOL.jump += dt / 0.62; if (DOL.jump >= 1) { DOL.jump = 0; DOL.splash = 1; } }
    }
    DOL.splash *= Math.exp(-dt / 0.18);
    const dx = playL + DOL.x * (playR - playL), surface = surf(dx);
    const fr = (DOL.jump > 0.12 && DOL.jump < 0.88) ? art.jump : art.swim;
    const spr = DOL.dir >= 0 ? fr.r : fr.l;
    const targetH = Math.min(playH * (short ? 0.42 : 0.62), short ? 40 * u : 72 * u), sc = targetH / fr.h, sprW = fr.w * sc, sprH = fr.h * sc;
    const hopMax = Math.max(4 * u, (seaY - 8 * u) - sprH * 0.82 - playTop);
    const hop = DOL.jump > 0 ? Math.sin(DOL.jump * Math.PI) * hopMax : 0;
    const dy = surface - hop - (DOL.jump > 0 ? 0 : 3 * u);
    let drawX = dx - sprW / 2, drawY = dy - sprH * 0.82;
    drawX = Math.max(playL, Math.min(playR - sprW, drawX));
    drawY = Math.max(playTop, Math.min(seaY - sprH * 0.25, drawY));
    x.drawImage(spr, drawX, drawY, sprW, sprH);

    // kick splash pixels
    if (DOL.splash > 0.05) {
      x.fillStyle = '#e8fffb'; x.globalAlpha = DOL.splash;
      for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.22, d = (10 + i * 2) * u * (1.2 - DOL.splash); x.fillRect(dx + Math.cos(a) * d - sPix, surface + Math.sin(a) * d * 0.4 - sPix, sPix * 2, sPix * 2); }
      x.globalAlpha = 1;
    }

    // unlit pixel grid (very faint, LCD texture)
    x.globalAlpha = 0.06; x.fillStyle = '#7ef7ea';
    for (let y = T; y < B; y += sPix * 2) x.fillRect(L, y, R - L, 0.6);
    x.globalAlpha = 1;

    // photoreal smoked glass: scanlines, specular streak, vignette, inner lip
    x.globalAlpha = 0.16; x.fillStyle = '#000'; for (let y = T; y < B; y += 2) x.fillRect(L, y, R - L, 1);
    const sp = x.createLinearGradient(L, T, R, B);
    sp.addColorStop(0, 'rgba(255,255,255,0)'); sp.addColorStop(0.32, 'rgba(190,230,245,0.05)');
    sp.addColorStop(0.38, 'rgba(255,255,255,0.22)'); sp.addColorStop(0.44, 'rgba(190,230,245,0.04)'); sp.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = 1; x.fillStyle = sp; x.fillRect(L, T, R - L, B - T);
    const vg = x.createRadialGradient((L + R) / 2, (T + B) / 2, (B - T) * 0.15, (L + R) / 2, (T + B) / 2, Math.max(R - L, B - T) * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.4)'); x.fillStyle = vg; x.fillRect(L, T, R - L, B - T);
    x.restore();
    // glass lip outside the clip
    x.strokeStyle = 'rgba(180,230,240,0.28)'; x.lineWidth = 1.4 * u;
    x.beginPath(); x.moveTo(L + rr, T); x.arcTo(R, T, R, B, rr); x.arcTo(R, B, L, B, rr); x.arcTo(L, B, L, T, rr); x.arcTo(L, T, R, T, rr); x.closePath(); x.stroke();
    x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 1; x.stroke();
  }


  /* 8. DUNGEON — original 8-bit side-scroller: skeleton warrior, parallax dungeon, beat-driven scroll */
  const DG = {art: null, x: 0, slash: 0};
  const DGP = {W:'#f2e6c4', w:'#c8b48c', d:'#7a6850', e:'#2a1c14', r:'#ff3a2a',
    P:'#8aadc8', p:'#4a6e90', q:'#1c3048', S:'#f4f7fb', s:'#9aa4b4', t:'#5a6470',
    h:'#8a5a28', g:'#d4a84a', c:'#8a2030', C:'#4a1018',
    B:'#3a3340', b:'#2a2430', m:'#1a161e', n:'#4a4250',
    F:'#2c241c', f:'#1c1610', o:'#ff9a2a', O:'#ff5a12', y:'#ffe08a', Y:'#fff6c8',
    k:'#3a2a22', K:'#241810', u:'#6a6058', U:'#8a8070'};
  function pxPlot(rows, pal, sc) {
    const h = rows.length, w = rows[0].length, c = document.createElement('canvas');
    c.width = w * sc; c.height = h * sc; const z = c.getContext('2d'); z.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) {
      const row = rows[y]; if (row.length !== w) continue;
      for (let x = 0; x < w; x++) { const ch = row[x]; if (ch === '.' || !pal[ch]) continue; z.fillStyle = pal[ch]; z.fillRect(x * sc, y * sc, sc, sc); }
    }
    return c;
  }
  function bakeDungeon() {
    if (DG.art) return DG.art;
    const sc = 4, pal = DGP;
    const walk = [
      [
        '......................',
        '........WWWWWW........',
        '.......WWWWWWWW.......',
        '.......WWeWWeWW.......',
        '.......WWrWWrWW.......',
        '.......WWWWWWWW.......',
        '........WWWWWW........',
        '.......WwWWWWw........',
        '..PP..WwWWWWWw........',
        '..PpP.W.WWWW.W.s......',
        '..P.q.WWWWWWWW.ss.....',
        '..P...W.WWWW.W.sS.....',
        '......W.WWWW.W..h.....',
        '......WW.CC.WW.g......',
        '......WW.c.cWW........',
        '.....WWw....wWW.......',
        '.....WW......WW.......',
        '....WW.w....w.W.......',
        '....W.w......WW.......',
        '....W........W........',
        '...WW........WW.......',
        '...dd........dd.......'
      ],
      [
        '......................',
        '........WWWWWW........',
        '.......WWWWWWWW.......',
        '.......WWeWWeWW.......',
        '.......WWrWWrWW.......',
        '.......WWWWWWWW.......',
        '........WWWWWW........',
        '.......WwWWWWw........',
        '..PP...wWWWWWw........',
        '..PpP.W.WWWW.Ws.......',
        '..P.q.WWWWWWWWss......',
        '..P...W.WWWW.W.S......',
        '......W.WWWW.W.h......',
        '......WW.CC.WWg.......',
        '......WW.c.cWW........',
        '.....WWW....WWW.......',
        '.....WW......WW.......',
        '.....W.w....w.W.......',
        '.....W......WW........',
        '.....W......W.........',
        '....WW......WW........',
        '....dd......dd........'
      ],
      [
        '......................',
        '........WWWWWW........',
        '.......WWWWWWWW.......',
        '.......WWeWWeWW.......',
        '.......WWrWWrWW.......',
        '.......WWWWWWWW.......',
        '........WWWWWW........',
        '.......WwWWWWw........',
        '..PP..WwWWWWWw........',
        '..PpP.W.WWWW.W.s......',
        '..P.q.WWWWWWWW.ss.....',
        '..P...W.WWWW.W.sS.....',
        '......W.WWWW.W..h.....',
        '......WW.CC.WW.g......',
        '......WW.c.cWW........',
        '.....WWw....wWW.......',
        '.....WW......WW.......',
        '....WW.w....w.WW......',
        '....WW.......w.W......',
        '....W.........W.......',
        '...WW.........WW......',
        '...dd.........dd......'
      ],
      [
        '......................',
        '........WWWWWW........',
        '.......WWWWWWWW.......',
        '.......WWeWWeWW.......',
        '.......WWrWWrWW.......',
        '.......WWWWWWWW.......',
        '........WWWWWW........',
        '.......WwWWWWw........',
        '..PP...wWWWWWw.s......',
        '..PpP.W.WWWW.Wss......',
        '..P.q.WWWWWWWW.S......',
        '..P...W.WWWW.W.h......',
        '......W.WWWW.Wg.......',
        '......WW.CC.WW........',
        '......WW.c.cWW........',
        '.....WWW....WWW.......',
        '.....WW......WW.......',
        '.....Ww......wW.......',
        '....WW........W.......',
        '....W.........W.......',
        '...WW........WW.......',
        '...dd........dd.......'
      ]
    ];
    const slash = [
      '......................',
      '........WWWWWW........',
      '.......WWWWWWWW.......',
      '.......WWeWWeWW.......',
      '.......WWrWWrWW.......',
      '.......WWWWWWWW.......',
      '........WWWWWW........',
      '.......WwWWWWw........',
      '..PP..WwWWWWWw........',
      '..PpP.W.WWWW.W........',
      '..P.q.WWWWWWWW........',
      '..P...W.WWWW.WhsssS...',
      '......W.WWWW.W..h.....',
      '......WW.CC.WW.g......',
      '......WW.c.cWW........',
      '.....WWw....wWW.......',
      '.....WW......WW.......',
      '....WWw......wW.......',
      '....WW........W.......',
      '....W.........WW......',
      '...WW.........dd......',
      '...dd.................'
    ];
    const brick = [
      'nnnnnnnnnnnnnnnn',
      'nBBBBBBBmBBBBBBn',
      'nBBBBBBBmBBBBBBn',
      'nBBBBBBBmBBBBBBn',
      'nBBBBBBBmBBBBBBn',
      'nBBBBBBBmBBBBBBn',
      'nmmmmmmmmmmmmmmn',
      'nBBBmBBBBBBBBmBn',
      'nBBBmBBBBBBBBmBn',
      'nBBBmBBBBBBBBmBn',
      'nBBBmBBBBBBBBmBn',
      'nBBBmBBBBBBBBmBn',
      'nmmmmmmmmmmmmmmn',
      'nBBBBBBBmBBBBBBn',
      'nBBBBBBBmBBBBBBn',
      'nnnnnnnnnnnnnnnn'
    ];
    const brick2 = [
      'nnnnnnnnnnnnnnnn',
      'nBBBmBBBBBBBBmBn',
      'nBBBmBBBBBBBBmBn',
      'nBBBmBBBBBBBBmBn',
      'nBBBmBBBBBBBBmBn',
      'nmmmmmmmmmmmmmmn',
      'nBBBBBBBmBBBBBBn',
      'nBBBBBBBmBBBBBBn',
      'nBBBBBBBmBBBBBBn',
      'nBBBBBBBmBBBBBBn',
      'nmmmmmmmmmmmmmmn',
      'nBBBmBBBBBBBBmBn',
      'nBBBmBBBBBBBBmBn',
      'nBBBmBBBBBBBBmBn',
      'nBBBmBBBBBBBBmBn',
      'nnnnnnnnnnnnnnnn'
    ];
    const floor = [
      'UUUUUUUUUUUUUUUU',
      'UkKKKKkKKKKkKKKU',
      'UKFFFFKFFFFKFFFU',
      'UKFffFKFffFKFfFU',
      'UKFFFFKFFFFKFFFU',
      'UkKKKKkKKKKkKKKU',
      'UKFFFFKFFFFKFFFU',
      'UKFffFKFffFKFfFU',
      'UKFFFFKFFFFKFFFU',
      'UkKKKKkKKKKkKKKU',
      'UKFFFFKFFFFKFFFU',
      'UKFffFKFffFKFfFU',
      'UKFFFFKFFFFKFFFU',
      'UkKKKKkKKKKkKKKU',
      'UKKKKKKKKKKKKKKU',
      'UUUUUUUUUUUUUUUU'
    ];
    const torchA = [
      '...Y....',
      '..YyY...',
      '..yOy...',
      '..oOo...',
      '..oOo...',
      '...O....',
      '...t....',
      '...t....',
      '..ttt...',
      '..tht...',
      '...t....',
      '..BBB...',
      '..BbB...',
      '..BBB...'
    ];
    const torchB = [
      '..y.Y...',
      '..YyO...',
      '.YyoO...',
      '..oOo...',
      '..OoO...',
      '...o....',
      '...t....',
      '...t....',
      '..ttt...',
      '..tht...',
      '...t....',
      '..BBB...',
      '..BbB...',
      '..BBB...'
    ];
    const door = [
      '...mmmmmmmmmmmm...',
      '..mBBBBBBBBBBBBm..',
      '.mBBBmmmmmmmmBBBm.',
      '.mBBm........mBBm.',
      '.mBBm.mmmmmm.mBBm.',
      '.mBBm.mFFFFFm.mBm.',
      '.mBBm.mFfffFm.mBm.',
      '.mBBm.mFfffFm.mBm.',
      '.mBBm.mFfffFm.mBm.',
      '.mBBm.mFfgfFm.mBm.',
      '.mBBm.mFfffFm.mBm.',
      '.mBBm.mFfffFm.mBm.',
      '.mBBm.mFfffFm.mBm.',
      '.mBBm.mFFFFFm.mBm.',
      '.mBBm........mBBm.',
      '.mBBm........mBBm.',
      '.mBBm........mBBm.',
      '.mBBm........mBBm.',
      '.mBBm........mBBm.',
      '.mBBm........mBBm.',
      '.mBBm........mBBm.',
      '.mBBm........mBBm.',
      '.mBBBmmmmmmmmBBBm.',
      '.mBBBBBBBBBBBBBBm.',
      '..mmmmmmmmmmmmmm..'
    ];
    const chain = [
      '..s...',
      '..s...',
      '.s.s..',
      '.s.s..',
      '..s...',
      '..s...',
      '.s.s..',
      '.s.s..',
      '..s...',
      '..s...',
      '.s.s..',
      '.s.s..',
      '..s...',
      '..s...',
      '.s.s..',
      '.t.t..',
      '..t...',
      '......'
    ];
    const pillar = [
      'nnnnnnnnnnnn',
      'nBBBBBBBBBBn',
      'nBwwwwwwwwBn',
      'nBBBBBBBBBBn',
      'nnnnnnnnnnnn',
      '..nBBBBBBn..',
      '..nBdBBBbn..',
      '..nBBBBBbn..',
      '..nBBBBBBn..',
      '..nBdBBBBn..',
      '..nBBBBBbn..',
      '..nBBBBBBn..',
      '..nBBBBBBn..',
      '..nBdBBBBn..',
      '..nBBBBBbn..',
      '..nBBBBBBn..',
      '..nBBBBBBn..',
      '..nBdBBBBn..',
      '..nBBBBBbn..',
      '..nBBBBBBn..',
      '..nBBBBBBn..',
      'nnnnnnnnnnnn',
      'nBBBBBBBBBBn',
      'nBBBBBBBBBBn',
      'nnnnnnnnnnnn'
    ];
    const frames = walk.map(r => pxPlot(r, pal, sc));
    frames.push(pxPlot(slash, pal, sc));
    // wall strip (repeating bricks)
    const tw = 16 * sc, tileN = 8;
    const wall = document.createElement('canvas'); wall.width = tw * tileN; wall.height = tw * 4;
    const wz = wall.getContext('2d'); wz.imageSmoothingEnabled = false;
    const b1 = pxPlot(brick, pal, sc), b2 = pxPlot(brick2, pal, sc);
    for (let row = 0; row < 4; row++) for (let i = 0; i < tileN; i++) wz.drawImage((row + i) % 2 ? b1 : b2, i * tw, row * tw);
    const fl = pxPlot(floor, pal, sc);
    const floorS = document.createElement('canvas'); floorS.width = tw * tileN; floorS.height = tw;
    const fz = floorS.getContext('2d'); fz.imageSmoothingEnabled = false;
    for (let i = 0; i < tileN; i++) fz.drawImage(fl, i * tw, 0);
    DG.art = {
      frames, wall, floor: floorS, tw,
      torch: [pxPlot(torchA, pal, sc), pxPlot(torchB, pal, sc)],
      door: pxPlot(door, pal, sc), chain: pxPlot(chain, pal, sc), pillar: pxPlot(pillar, pal, sc)
    };
    return DG.art;
  }
  function dungeon(x, W, H, u, st, dt) {
    dt = dt > 0 ? dt : 0.033;
    const S = safeArea(W, H, u), art = bakeDungeon();
    x.fillStyle = '#0a080c'; x.fillRect(0, 0, W, H);
    x.save();
    x.beginPath(); x.rect(S.left, S.top, S.right - S.left, S.bot - S.top); x.clip();
    x.imageSmoothingEnabled = false;
    const short = S.h < 155;
    const lavaH = Math.max(8, Math.round((short ? 0.10 : 0.12) * S.h));
    const floorY = S.bot - lavaH;
    const world = art.tw; // baked tile width in sprite pixels
    const viewH = floorY - S.top;
    // scale so ~3.2 brick rows fill the wall, character stays in frame
    const scale = Math.max(0.45, Math.min(viewH / (art.wall.height + art.floor.height * 0.2), short ? 0.85 : 1.15));
    const tw = world * scale;
    const speed = A.real ? (22 + 70 * A.energy + 90 * A.K) * (S.h / 150) : 0;
    DG.x += speed * dt;
    if (A.real && A.K > 0.55) DG.slash = 1;
    if (A.real) DG.slash *= Math.exp(-dt / 0.16); else DG.slash = 0;

    const blitTile = (img, wx, wy, sc) => {
      const dw = img.width * sc, dh = img.height * sc;
      x.drawImage(img, 0, 0, img.width, img.height, Math.round(wx), Math.round(wy), Math.round(dw), Math.round(dh));
    };
    // far wall (slow parallax)
    const far = DG.x * 0.28, mid = DG.x * 0.62, near = DG.x;
    const wallH = art.wall.height * scale, wallY = floorY - art.floor.height * scale - wallH;
    const startFar = S.left - (far % (art.wall.width * scale));
    for (let px = startFar; px < S.right + tw; px += art.wall.width * scale) blitTile(art.wall, px, wallY, scale);
    // dim the far wall
    x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(S.left, wallY, S.right - S.left, wallH);

    const flH = art.floor.height * scale;
    // mid props: doors, pillars, chains, torches — deterministic by tile index
    const tile = tw;
    const t0 = Math.floor((mid - (S.right - S.left)) / tile) - 1, t1 = Math.floor((mid + (S.right - S.left) * 2) / tile) + 2;
    const flick = A.real ? A.t * (7 + 10 * A.energy) + A.K * 9 : 0;
    for (let t = t0; t <= t1; t++) {
      const sx = S.left + t * tile - mid;
      if (t % 9 === 2) blitTile(art.pillar, sx + tile * 0.15, floorY - art.floor.height * scale - art.pillar.height * scale, scale);
      if (t % 13 === 5) blitTile(art.door, sx, floorY - art.floor.height * scale - art.door.height * scale, scale);
      const visTop = Math.max(S.top + 4 * u, wallY);
      if (t % 7 === 3) blitTile(art.chain, sx + tile * 0.4, visTop, scale);
      if (t % 5 === 1) {
        const fr = ((Math.floor(flick + t * 1.7) % 2) + 2) % 2;
        const torchH = art.torch[0].height * scale;
        const ty = Math.min(floorY - flH - torchH - 2 * scale, visTop + (t % 2 ? 0.12 : 0.28) * Math.max(8, floorY - flH - visTop - torchH));
        blitTile(art.torch[fr], sx + tile * 0.15, ty, scale);
        // torch glow
        const gx = sx + tile * 0.15 + art.torch[0].width * scale * 0.5, gy = ty + 4 * scale;
        const glow = x.createRadialGradient(gx, gy, 1, gx, gy, 22 * scale);
        const a = 0.18 + 0.22 * (A.real ? A.K : 0) + 0.08 * Math.abs(Math.sin(flick + t));
        glow.addColorStop(0, `rgba(255,180,60,${a})`); glow.addColorStop(1, 'rgba(255,80,0,0)');
        x.fillStyle = glow; x.beginPath(); x.arc(gx, gy, 22 * scale, 0, TAU); x.fill();
      }
    }

    // floor
    const startN = S.left - (near % (art.floor.width * scale));
    for (let px = startN; px < S.right + tw; px += art.floor.width * scale) blitTile(art.floor, px, floorY - flH, scale);

    // lava / spectrum grate under the floor, driven by st.vfreq bands
    const nBar = 20, bw = (S.right - S.left) / nBar;
    for (let i = 0; i < nBar; i++) {
      const lv = band((i + 0.5) / nBar), h = Math.max(2, lv * lavaH);
      x.fillStyle = lv > 0.72 ? '#ffe08a' : (lv > 0.4 ? '#ff6a18' : '#8a1808');
      x.globalAlpha = 0.35 + 0.65 * lv;
      const X = Math.round(S.left + i * bw);
      x.fillRect(X, floorY + lavaH - h, Math.ceil(bw) - 1, h);
      if (A.real && lv > 0.15) { x.fillStyle = '#fff3c0'; x.globalAlpha = 0.35 * lv; x.fillRect(X, floorY + lavaH - h, Math.ceil(bw) - 1, 2); }
    }
    x.globalAlpha = 1;

    // skeleton on a fixed screen X, walk cycle from distance + slash on the kick
    const step = Math.floor(DG.x / Math.max(4, tw * 0.28));
    const fi = DG.slash > 0.28 ? 4 : ((step % 4) + 4) % 4;
    const spr = art.frames[fi];
    const destH = Math.min(spr.height * scale, (floorY - flH) - (S.top + 4));
    const destW = spr.width * (destH / spr.height);
    const hx = S.left + (S.right - S.left) * 0.26;
    const hy = floorY - flH - destH + (fi % 2 === 1 && fi < 4 ? scale : 0);
    x.drawImage(spr, 0, 0, spr.width, spr.height, Math.round(hx), Math.round(hy), Math.round(destW), Math.round(destH));

    const sPix = Math.max(1, Math.min(2, u > 1.3 ? 2 : 1));
    if (typeof ptext === 'function') ptext(x, 'STAGE 01', S.left + 6 * u, S.top + 4 * u, sPix, '#e8d8a8');
    x.imageSmoothingEnabled = true;
    x.restore();
  }

  /* 9. 3D PIPES — glossy right-angle pipes with perfect-circle ball joints, growth pulsed to the beat */
  const PP = {key: '', pipes: [], occ: null, fade: 0, nseg: 0, nx: 0, ny: 0, nz: 0};
  const PCOLS = ['#e23b3b', '#3bc46a', '#3b7ae2', '#e2c03b', '#c43be2', '#3be2d2', '#e2783b', '#e8e8f0'];
  function shade(col, k) { return k >= 1 ? mix(col, '#ffffff', Math.min(0.85, (k - 1) * 0.9)) : mix(col, '#000000', Math.min(0.9, 1 - k)); }
  function pKey(x, y, z) { return (x | 0) + ',' + (y | 0) + ',' + (z | 0); }
  function pipesSpawn(nx, ny, nz) {
    const dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    for (let tries = 0; tries < 16; tries++) {
      const p = {x: (Math.random() * nx) | 0, y: (Math.random() * ny) | 0, z: (Math.random() * nz) | 0};
      const k = pKey(p.x, p.y, p.z); if (PP.occ.has(k)) continue;
      const d = dirs[(Math.random() * 6) | 0];
      PP.occ.add(k);
      PP.pipes.push({pts: [p], dir: d, prog: 0, col: PCOLS[(Math.random() * PCOLS.length) | 0], alive: true, ball: true});
      return true;
    }
    return false;
  }
  function pipesTurn(pipe, nx, ny, nz) {
    const h = pipe.pts[pipe.pts.length - 1], dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    const back = [-pipe.dir[0], -pipe.dir[1], -pipe.dir[2]];
    const opts = [];
    for (let i = 0; i < 6; i++) {
      const d = dirs[i]; if (d[0] === back[0] && d[1] === back[1] && d[2] === back[2]) continue;
      const nx_ = h.x + d[0], ny_ = h.y + d[1], nz_ = h.z + d[2];
      if (nx_ < 0 || ny_ < 0 || nz_ < 0 || nx_ >= nx || ny_ >= ny || nz_ >= nz) continue;
      if (PP.occ.has(pKey(nx_, ny_, nz_))) continue;
      opts.push(d);
    }
    if (!opts.length) { pipe.alive = false; return false; }
    const straight = opts.find(d => d[0] === pipe.dir[0] && d[1] === pipe.dir[1] && d[2] === pipe.dir[2]);
    // kick prefers a turn; otherwise usually keep going
    let pick;
    if (A.K > 0.55 && opts.length > 1) {
      const turns = opts.filter(d => !(d[0] === pipe.dir[0] && d[1] === pipe.dir[1] && d[2] === pipe.dir[2]));
      pick = (turns.length ? turns : opts)[(Math.random() * (turns.length || opts.length)) | 0];
    } else if (straight && Math.random() < 0.62) pick = straight;
    else pick = opts[(Math.random() * opts.length) | 0];
    pipe.dir = pick;
    return true;
  }
  function pipes(x, W, H, u, st, dt) {
    dt = dt > 0 ? dt : 0.033;
    const S = safeArea(W, H, u);
    x.fillStyle = '#000000'; x.fillRect(0, 0, W, H);
    x.save();
    x.beginPath(); x.rect(S.left, S.top, S.right - S.left, S.bot - S.top); x.clip();
    x.imageSmoothingEnabled = true;
    const pad = 10 * u, short = S.h < 155;
    const nx = short ? 8 : Math.max(8, Math.round((S.right - S.left) / 78));
    const ny = short ? 4 : Math.max(4, Math.round(S.h / 70));
    const nz = short ? 6 : 8;
    const key = W + 'x' + H + 'x' + nx + 'x' + ny + 'x' + nz;
    if (PP.key !== key) { PP.key = key; PP.occ = new Set(); PP.pipes = []; PP.nseg = 0; PP.fade = 0; pipesSpawn(nx, ny, nz); pipesSpawn(nx, ny, nz); }
    const cW = S.right - S.left - pad * 2, cH = S.h - pad * 2;
    const cell = Math.min(cW / ((nx - 1) + (nz - 1) * 0.45), cH / ((ny - 1) + (nz - 1) * 0.35));
    const r = cell * 0.22, br = r * 1.28;
    const ox = S.left + (S.right - S.left - ((nx - 1) + (nz - 1) * 0.45) * cell) / 2;
    const oy = S.top + pad + (nz - 1) * cell * 0.35;
    const proj = (ix, iy, iz) => ({x: ox + ix * cell + iz * cell * 0.45, y: oy + iy * cell - iz * cell * 0.35, z: iz * 100 + ix * 2 - iy});

    if (PP.fade > 0) {
      PP.fade -= dt / 0.45;
      if (PP.fade <= 0) { PP.occ = new Set(); PP.pipes = []; PP.nseg = 0; PP.fade = 0; pipesSpawn(nx, ny, nz); pipesSpawn(nx, ny, nz); }
    } else if (A.real) {
      const spd = (1.5 + 3.4 * A.energy + 5.0 * A.K);
      if (A.K > 0.65 && PP.pipes.length < 3) pipesSpawn(nx, ny, nz);
      for (let i = 0; i < PP.pipes.length; i++) {
        const p = PP.pipes[i]; if (!p.alive) continue;
        p.prog += spd * dt;
        while (p.prog >= 1 && p.alive) {
          p.prog -= 1;
          const h = p.pts[p.pts.length - 1];
          if (!pipesTurn(p, nx, ny, nz)) break;
          const nxt = {x: h.x + p.dir[0], y: h.y + p.dir[1], z: h.z + p.dir[2]};
          PP.occ.add(pKey(nxt.x, nxt.y, nxt.z));
          p.pts.push(nxt);
          p.ball = Math.random() < 0.38 || A.K > 0.5;
          PP.nseg++;
        }
      }
      if (PP.nseg > 70 || PP.pipes.every(p => !p.alive)) PP.fade = 1;
    }

    const prims = [];
    for (let i = 0; i < PP.pipes.length; i++) {
      const p = PP.pipes[i], pts = p.pts;
      for (let k = 0; k < pts.length; k++) {
        const a = pts[k], A2 = proj(a.x, a.y, a.z);
        const isHead = k === pts.length - 1;
        if (k > 0) {
          const b = pts[k - 1], B2 = proj(b.x, b.y, b.z);
          prims.push({t: 'c', ax: B2.x, ay: B2.y, bx: A2.x, by: A2.y, z: (A2.z + B2.z) / 2, col: p.col, r});
        }
        if (!isHead || p.prog <= 0 || !p.alive) {
          if (k === 0 || p.ball || k === pts.length - 1) prims.push({t: 's', x: A2.x, y: A2.y, z: A2.z + 0.5, col: p.col, r: k === 0 ? br : r * 1.08});
        }
        if (isHead && p.alive) {
          const nx_ = a.x + p.dir[0] * p.prog, ny_ = a.y + p.dir[1] * p.prog, nz_ = a.z + p.dir[2] * p.prog;
          const H2 = proj(nx_, ny_, nz_);
          prims.push({t: 'c', ax: A2.x, ay: A2.y, bx: H2.x, by: H2.y, z: (A2.z + H2.z) / 2, col: p.col, r});
          prims.push({t: 's', x: H2.x, y: H2.y, z: H2.z + 0.6, col: p.col, r: br});
        }
      }
    }
    prims.sort((a, b) => a.z - b.z);
    for (let i = 0; i < prims.length; i++) {
      const p = prims[i];
      if (p.t === 'c') {
        const dx = p.bx - p.ax, dy = p.by - p.ay, len = Math.hypot(dx, dy) || 1;
        const px = -dy / len * p.r, py = dx / len * p.r;
        const g = x.createLinearGradient(p.ax - px, p.ay - py, p.ax + px, p.ay + py);
        g.addColorStop(0, shade(p.col, 0.22)); g.addColorStop(0.18, shade(p.col, 1.25)); g.addColorStop(0.42, shade(p.col, 1.0));
        g.addColorStop(0.78, shade(p.col, 0.5)); g.addColorStop(1, shade(p.col, 0.15));
        x.fillStyle = g; x.beginPath();
        x.moveTo(p.ax + px, p.ay + py); x.lineTo(p.bx + px, p.by + py); x.lineTo(p.bx - px, p.by - py); x.lineTo(p.ax - px, p.ay - py); x.closePath(); x.fill();
      } else {
        const g = x.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.38, p.r * 0.06, p.x, p.y, p.r);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.14, shade(p.col, 1.3)); g.addColorStop(0.48, p.col);
        g.addColorStop(0.82, shade(p.col, 0.42)); g.addColorStop(1, shade(p.col, 0.16));
        x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill();
      }
    }
    if (PP.fade > 0) { x.fillStyle = `rgba(0,0,0,${1 - Math.max(0, PP.fade)})`; x.fillRect(S.left, S.top, S.right - S.left, S.bot - S.top); }
    x.restore();
  }

  /* 10. CANDY BURST — candy-paint flake explosion on the kick, metallic particles */
  function candy(x, W, H, u, st, dt) {
    const S = safeArea(W, H, u), ox = W / 2, oy = S.mid;
    const g = x.createRadialGradient(ox, oy, 4, ox, oy, Math.max(W, S.h) * 0.7);
    g.addColorStop(0, mix('#3a1028', MAG, A.K)); g.addColorStop(0.45, '#140814'); g.addColorStop(1, '#050308'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const spawn = (n, kick) => {
      for (let i = 0; i < n; i++) {
        const p = PART.find(q => q.l <= 0); if (!p) break;
        const a = Math.random() * TAU, sp = (kick ? 70 + Math.random() * 220 : 18 + Math.random() * 70) * u;
        p.l = 1; p.x = ox; p.y = oy; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - (kick ? 20 : 4) * u; p.r = (1.2 + Math.random() * (kick ? 4.2 : 2.2)) * u; p.c = (Math.random() * CANDY.length) | 0; p.a = Math.random() * TAU;
      }
    };
    if (A.real) { if (A.K > 0.45) spawn(24 + (A.K * 22) | 0, true); if (A.energy > 0.08 && (A.frames % 2 === 0)) spawn(4 + (A.energy * 6) | 0, false); }
    for (let i = 0; i < PART.length; i++) {
      const p = PART[i]; if (p.l <= 0) continue;
      p.vy += 70 * u * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.l -= dt / 1.4; p.a += dt * 4;
      if (p.l <= 0) continue;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.globalAlpha = Math.max(0, p.l); x.fillStyle = CANDY[p.c];
      x.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
      x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillRect(-p.r, -p.r * 0.45, p.r * 0.55, p.r * 0.35);
      x.restore();
    }
    x.globalAlpha = 1;
    const core = Math.min((24 + 55 * A.energy + 80 * A.K) * u, S.h * 0.48);
    const cg = x.createRadialGradient(ox, oy, 0, ox, oy, core);
    cg.addColorStop(0, `rgba(255,255,255,${0.25 + 0.55 * A.K})`); cg.addColorStop(0.35, `rgba(255,61,138,${0.35 + 0.5 * A.energy})`); cg.addColorStop(1, 'rgba(255,210,74,0)');
    x.fillStyle = cg; x.beginPath(); x.arc(ox, oy, core, 0, TAU); x.fill();
  }

  const PATS = [space, typeA, typeB, typeC, typeD, chrome, dolphin, dungeon, pipes, candy];

  const hhmm = () => new Date().toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'America/Chicago'}).replace(/\s?[AP]M/, '');
  function draw(v, st, W, H) {
    if (!v) return; ST = st; const dt = feat(st); const m = Math.max(0, Math.min(PATS.length - 1, st.viz | 0)), x = v.x, u = Math.max(0.8, Math.min(2.4, H / 166));
    v.begin('#000', 0.8); x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
    try { PATS[m](x, W, H, u, st, dt); } catch (e) { console.error(e); }
    const hh = 17 * u; x.globalAlpha = 0.55; x.fillStyle = '#000'; x.fillRect(0, 0, W, hh); x.globalAlpha = 1;
    v.label('SPECTRUM ANALYZER', 8 * u, hh / 2, 10 * u, ICE, 'left', 0.75); v.label(NAMES[m], 112 * u, hh / 2, 11 * u, LB, 'left', 1);
    const dx = W - 86 * u; for (let i = 0; i < PATS.length; i++) v.box(dx + (i % 5) * 10 * u, 3 * u + (i < 5 ? 0 : 6.5) * u, 7 * u, 4.5 * u, LB, i === m ? 1 : 0.28, i === m);
    v.label(hhmm(), W - 8 * u, hh / 2, 12 * u, ICE, 'right', 0.95);
    if (A.real && A.K > 0.5) v.box(W - 150 * u, 5 * u, 9 * u, 7 * u, WHITE, A.K, true);   // kick lamp
    if (!A.real) { const msg = !st.playing ? 'PRESS SOURCE TO TUNE IN' : st.muted ? 'MUTE' : (st.silentFor > 2 ? 'WAITING FOR SIGNAL' : 'TUNING…');
      x.globalAlpha = 0.6; x.fillStyle = '#000'; x.fillRect(W / 2 - 150 * u, H / 2 - 14 * u, 300 * u, 28 * u); v.label(msg, W / 2, H / 2, 15 * u, LB, 'center', 1); }
    x.restore(); v.end(0.35);
  }
  const AUTO = 3;   // no saved choice yet: TYPE-C bar meters come up by themselves while the stream plays
  const save = st => { st.vizAuto = false; try { localStorage.setItem('etb.viz', String(st.viz)); } catch (_) {} };
  function select(i, st) { st.viz = (st.viz === i) ? -1 : i; save(st); }
  function next(st) { st.viz = st.viz >= 9 ? -1 : st.viz + 1; save(st); }   // tap on the display glass (phones): normal → SPACE → A-D → CHROME → DOLPHIN → DUNGEON → PIPES → CANDY → normal
  function off(st) { st.viz = -1; save(st); }
  function auto(st) { if (st.vizAuto) st.viz = st.playing ? AUTO : -1; }
  function keys(root, st) {   // keep the lit key in sync with the active pattern (per mounted deck)
    const f = root && root.querySelector('.face'); if (!f || f._viz === st.viz) return; f._viz = st.viz;
    f.querySelectorAll('[data-act^="viz"]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.act.slice(3) - 1 === st.viz)));
  }
  let ST = null;
  function pick(i, st) { ST = st || ST; if (!ST) return; ST.vizAuto = false; ST.viz = (i < 0 || i > 9) ? -1 : (i | 0); save(ST); }
  window.ETB_VIZ = {NAMES, KEYS, draw, select, next, off, auto, keys, pick, init: st => { ST = st; let v = null; try { v = localStorage.getItem('etb.viz'); } catch (_) {}
    st.vizAuto = v === null; const s = +(v ?? -1); st.viz = s >= 0 && s < 10 ? s : -1; }};
})();
