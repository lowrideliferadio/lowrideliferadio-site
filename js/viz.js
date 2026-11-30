/* Spectrum Analyzer visualizers for every car deck — ten patterns.
   Original five in the spirit of a mid-2000s colour-TFT head unit's "Spectrum Analyzer" screen:
   SPACE PRODUCER, TYPE-A, TYPE-B, TYPE-C (bar meters), TYPE-D.
   Five more lowrider-culture patterns: CHROME SPECTRUM, HYDRAULIC BOUNCE, NEON DASH VU, VINYL GROOVE, CANDY BURST.
   Original code and art. No third-party trademarks. Vinyl is always a perfect circle. Real station logo only.
   Driven ONLY by the real, lightly smoothed AnalyserNode on the playing stream (st.vfreq / st.vwave from js/app.js):
   32 log bands with per-band auto-gain, fast attack / slower fall, hopping peak-holds, and a kick detector on the low end.
   No audio (stopped, muted, or an analyser that reads silence) = the picture freezes; there is no invented motion.
   Drawn in design pixels through the VFD engine, so it is sharp at any devicePixelRatio. */
(function () {
  const NAMES = ['SPACE PRODUCER', 'TYPE-A', 'TYPE-B', 'TYPE-C BAR METER', 'TYPE-D',
    'CHROME SPECTRUM', 'HYDRAULIC BOUNCE', 'NEON DASH VU', 'VINYL GROOVE', 'CANDY BURST'];
  const KEYS = ['SPACE', 'TYPE A', 'TYPE B', 'TYPE C', 'TYPE D', 'CHROME', 'HYDRO', 'NEEDLE', 'VINYL', 'CANDY'];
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
  const HY = {y: 0, v: 0, lean: 0};
  const VU = {l: 0, r: 0};

  /* 6. CHROME SPECTRUM — polished chrome 3-D bars, candy under-glow, hopping peak caps */
  function chrome(x, W, H, u) {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#07060a'); g.addColorStop(0.55, mix('#1a0a16', '#2a1030', A.K * 0.8)); g.addColorStop(1, '#05040a');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const vg = x.createRadialGradient(W * 0.5, H * 0.2, 8, W * 0.5, H * 0.2, W * 0.55);
    vg.addColorStop(0, `rgba(255,210,74,${0.05 + 0.18 * A.K})`); vg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    const n = 20, L = 14 * u, Rr = W - 14 * u, top = 26 * u, base = H - 16 * u, gap = 3.2 * u, bw = (Rr - L - gap * (n - 1)) / n, depth = Math.max(3, 5 * u);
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
  }

  /* 7. HYDRAULIC BOUNCE — generic custom coupe hops on the kick; rams follow the EQ */
  function hydro(x, W, H, u, st, dt) {
    dt = dt > 0 ? dt : 0.033;
    const floor = H > 300 ? H * 0.52 : H * 0.80, target = -(A.K * 36 + A.bass * 16) * u;
    HY.v += (target - HY.y) * 18 * dt; HY.v *= Math.exp(-dt / 0.09); HY.y += HY.v * dt * 60; HY.y *= 0.90;
    HY.lean += (A.D[2] - A.D[4] - HY.lean) * Math.min(1, 8 * dt);
    const hop = HY.y, lean = HY.lean * 6 * u;
    const bg = x.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0a0610'); bg.addColorStop(0.6, mix('#1a0c18', '#3a1028', A.K * 0.6)); bg.addColorStop(1, '#050308');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = '#120810'; x.fillRect(0, floor, W, H - floor);
    x.strokeStyle = `rgba(255,210,74,${0.2 + 0.5 * A.K})`; x.lineWidth = 1.2 * u; x.beginPath(); x.moveTo(8 * u, floor); x.lineTo(W - 8 * u, floor); x.stroke();
    for (let i = 0; i < 14; i++) { const lv = band(i / 14), X = 14 * u + i * ((W - 28 * u) / 14); x.globalAlpha = 0.14 + 0.6 * lv; x.fillStyle = CANDY[i % CANDY.length];
      x.fillRect(X, floor - 3 * u - lv * 28 * u - A.K * 8 * u, 7 * u, lv * 28 * u + 3 * u); }
    x.globalAlpha = 1;
    const cx = W * 0.5 + lean, cy = floor + hop, sc = Math.min(W / 1100, Math.max(0.55, (floor - 26 * u) / 170));
    x.globalAlpha = 0.5; x.fillStyle = '#000'; x.beginPath(); x.ellipse(cx, floor + 5 * u, 200 * sc, 7 * u, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
    x.save(); x.translate(cx, cy); x.scale(sc, sc);
    const wheel = (wx) => {
      x.save(); x.translate(wx, 18);
      x.beginPath(); x.arc(0, 0, 38, 0, TAU); x.fillStyle = '#0a0a0c'; x.fill();
      x.beginPath(); x.arc(0, 0, 38, 0, TAU); x.arc(0, 0, 29, 0, TAU, true); x.fillStyle = '#e8e2d4'; x.fill();
      x.beginPath(); x.arc(0, 0, 27, 0, TAU); x.fillStyle = '#1a1c20'; x.fill();
      x.strokeStyle = '#d0d6de'; x.lineWidth = 2; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + A.ph * 0.45; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 25, Math.sin(a) * 25); x.stroke(); }
      x.beginPath(); x.arc(0, 0, 8, 0, TAU); x.fillStyle = '#c5ccd6'; x.fill(); x.strokeStyle = GOLD; x.lineWidth = 1.6; x.stroke();
      x.restore();
    };
    const ram = (rx, t) => {
      const ext = 22 + t * 52 - hop * 0.4;
      x.fillStyle = '#6a7078'; x.fillRect(rx - 6, -6, 12, ext + 6);
      const rg = x.createLinearGradient(rx - 4, 0, rx + 4, 0); rg.addColorStop(0, '#f4f7fb'); rg.addColorStop(0.4, '#b8c0ca'); rg.addColorStop(1, '#4a5058');
      x.fillStyle = rg; x.fillRect(rx - 3.5, -6, 7, ext);
      x.fillStyle = mix(MAG, GOLD, t); x.fillRect(rx - 8, -14, 16, 10); x.strokeStyle = '#f2f4f8'; x.lineWidth = 1.2; x.strokeRect(rx - 8, -14, 16, 10);
    };
    ram(-86, band(0.08)); ram(78, band(0.22));
    wheel(-98); wheel(90);
    x.save(); x.translate(0, hop * 0.12); x.rotate(lean / 420);
    x.fillStyle = mix('#2a0a18', MAG, 0.2 + 0.55 * A.K);
    x.beginPath();
    x.moveTo(-230, -6); x.lineTo(-214, -28); x.lineTo(-150, -36); x.quadraticCurveTo(-90, -108, -10, -112);
    x.quadraticCurveTo(40, -114, 70, -78); x.quadraticCurveTo(150, -62, 200, -36); x.lineTo(228, -22); x.lineTo(236, -4);
    x.lineTo(220, 10); x.lineTo(-216, 10); x.closePath(); x.fill();
    const gloss = x.createLinearGradient(-220, -120, 220, 12); gloss.addColorStop(0, 'rgba(255,255,255,0.35)'); gloss.addColorStop(0.28, `rgba(255,61,138,${0.18 + 0.4 * A.energy})`); gloss.addColorStop(1, 'rgba(0,0,0,0.28)');
    x.fillStyle = gloss; x.fill();
    x.strokeStyle = mix('#f2f4f8', GOLD, 0.45); x.lineWidth = 2.4; x.stroke();
    x.fillStyle = '#0b0c10'; x.beginPath(); x.moveTo(-78, -100); x.lineTo(-6, -104); x.lineTo(8, -40); x.lineTo(-88, -36); x.closePath(); x.fill();
    x.strokeStyle = '#dfe6ef'; x.lineWidth = 1.6; x.stroke();
    x.fillStyle = GOLD; x.fillRect(-228, -8, 18, 10); x.fillRect(214, -10, 20, 10);
    x.restore(); x.restore();
  }

  /* 8. NEON DASH VU — dual chrome-bezel gauges, neon needles slam with L/R energy */
  function needles(x, W, H, u, st, dt) {
    dt = dt > 0 ? dt : 0.033;
    const leftT = A.real ? Math.min(1, A.bass * 1.15 + A.K * 0.35) : 0;
    const rightT = A.real ? Math.min(1, (A.energy * 1.4 + band(0.75) * 0.8) / 1.6 + A.K * 0.2) : 0;
    VU.l += (leftT - VU.l) * Math.min(1, (leftT > VU.l ? 14 : 5) * dt);
    VU.r += (rightT - VU.r) * Math.min(1, (rightT > VU.r ? 14 : 5) * dt);
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#06040a'); bg.addColorStop(1, '#120818'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.strokeStyle = `rgba(62,255,192,${0.15 + 0.4 * A.K})`; x.lineWidth = 1; for (let y = 28 * u; y < H; y += 14 * u) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    const gauge = (cx, cy, R, val, label, col) => {
      x.save(); x.translate(cx, cy);
      for (let i = 4; i >= 0; i--) { x.beginPath(); x.arc(0, 0, R + i * 1.3 * u, 0, TAU); x.strokeStyle = i % 2 ? '#f2f5f8' : '#8a929c'; x.lineWidth = (i === 0 ? 3.2 : 1.4) * u; x.stroke(); }
      x.beginPath(); x.arc(0, 0, R - 3 * u, 0, TAU); const face = x.createRadialGradient(-R * 0.3, -R * 0.3, 4, 0, 0, R);
      face.addColorStop(0, '#1c2230'); face.addColorStop(1, '#07080c'); x.fillStyle = face; x.fill();
      const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
      for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10, tick = i % 5 === 0; x.strokeStyle = tick ? col : '#8a929c'; x.lineWidth = (tick ? 2.2 : 1.1) * u;
        x.beginPath(); x.moveTo(Math.cos(a) * (R - 7 * u), Math.sin(a) * (R - 7 * u)); x.lineTo(Math.cos(a) * (R - (tick ? 16 : 11) * u), Math.sin(a) * (R - (tick ? 16 : 11) * u)); x.stroke(); }
      x.fillStyle = col; x.font = `700 ${10 * u}px Rajdhani,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalAlpha = 0.9; x.fillText(label, 0, R * 0.38); x.globalAlpha = 1;
      const ang = a0 + (a1 - a0) * clamp(val);
      x.save(); x.rotate(ang); x.shadowColor = col; x.shadowBlur = 10 * u; x.fillStyle = col; x.beginPath(); x.moveTo(-3 * u, 0); x.lineTo(0, -2.2 * u); x.lineTo(R - 14 * u, 0); x.lineTo(0, 2.2 * u); x.closePath(); x.fill(); x.shadowBlur = 0; x.restore();
      x.beginPath(); x.arc(0, 0, 6 * u, 0, TAU); x.fillStyle = '#e8edf4'; x.fill(); x.strokeStyle = col; x.lineWidth = 1.6 * u; x.stroke();
      x.restore();
    };
    const R = Math.min(W * 0.22, (H - 36 * u) * (H > 300 ? 0.40 : 0.48)), cy = H > 300 ? H * 0.46 : H * 0.56, gap = W * 0.28;
    gauge(W * 0.5 - gap, cy, R, VU.l, 'BASS', LIME);
    gauge(W * 0.5 + gap, cy, R, VU.r, 'TREBLE', MAG);
    x.fillStyle = GOLD; x.font = `800 ${11 * u}px Orbitron,sans-serif`; x.textAlign = 'center'; x.globalAlpha = 0.85 + 0.15 * A.K; x.fillText('LOWRIDE  LIFE', W / 2, 28 * u); x.globalAlpha = 1;
  }

  /* 9. VINYL GROOVE — perfect-circle record, groove rings pulse, logo label, kick ripples */
  const RIP = [];
  function vinyl(x, W, H, u) {
    x.fillStyle = '#050308'; x.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.56, R = Math.min(W, H) * 0.42;
    if (A.real && A.K > 0.7 && (RIP.length === 0 || RIP[RIP.length - 1].r > 8 * u)) RIP.push({r: 4 * u, a: 1});
    x.beginPath(); x.arc(cx, cy, R + 6 * u, 0, TAU); x.fillStyle = '#2a2d33'; x.fill();
    x.beginPath(); x.arc(cx, cy, R + 3 * u, 0, TAU); const rim = x.createLinearGradient(cx - R, cy, cx + R, cy);
    rim.addColorStop(0, '#8a909a'); rim.addColorStop(0.35, '#f2f4f8'); rim.addColorStop(0.55, '#4a4e56'); rim.addColorStop(1, '#d5dae2'); x.fillStyle = rim; x.fill();
    x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fillStyle = '#0b0b0d'; x.fill();
    x.save(); x.beginPath(); x.arc(cx, cy, R - 1, 0, TAU); x.clip();
    x.translate(cx, cy); x.rotate(A.ph * 0.35);
    const grooves = 22;
    for (let i = 1; i <= grooves; i++) {
      const f = i / grooves, rr = (0.28 + 0.70 * f) * R, lv = band(f * 0.9);
      x.globalAlpha = 0.18 + 0.7 * lv; x.strokeStyle = mix('#3a3a40', GOLD, lv * 0.6 + A.K * 0.2); x.lineWidth = (0.8 + 2.4 * lv) * u;
      x.beginPath(); x.arc(0, 0, rr, 0, TAU); x.stroke();
    }
    x.globalAlpha = 1; const labR = R * 0.26;
    x.beginPath(); x.arc(0, 0, labR, 0, TAU); x.fillStyle = mix('#2a0818', MAG, 0.3 + 0.4 * A.K); x.fill();
    x.strokeStyle = GOLD; x.lineWidth = 2 * u; x.stroke();
    const img = logoImg();
    if (img) { x.save(); x.beginPath(); x.arc(0, 0, labR - 3 * u, 0, TAU); x.clip(); const s = (labR - 3 * u) * 2; x.drawImage(img, -s / 2, -s / 2, s, s); x.restore(); }
    else { x.fillStyle = GOLD; x.font = `800 ${9 * u}px Orbitron,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LLR', 0, 0); }
    x.beginPath(); x.arc(0, 0, 3.2 * u, 0, TAU); x.fillStyle = '#0a0a0c'; x.fill();
    x.restore();
    for (let i = RIP.length - 1; i >= 0; i--) {
      const p = RIP[i]; p.r += 90 * u * (1 / 30); p.a -= 0.018;
      if (p.a <= 0 || p.r > R + 20 * u) { RIP.splice(i, 1); continue; }
      x.globalAlpha = p.a; x.strokeStyle = mix(GOLD, MAG, 0.4); x.lineWidth = 2.2 * u; x.beginPath(); x.arc(cx, cy, p.r, 0, TAU); x.stroke();
    }
    x.globalAlpha = 1;
  }

  /* 10. CANDY BURST — candy-paint flake explosion on the kick, metallic particles */
  function candy(x, W, H, u, st, dt) {
    const g = x.createRadialGradient(W / 2, H * 0.55, 4, W / 2, H * 0.55, Math.max(W, H) * 0.7);
    g.addColorStop(0, mix('#3a1028', MAG, A.K)); g.addColorStop(0.45, '#140814'); g.addColorStop(1, '#050308'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const spawn = (n, kick) => {
      for (let i = 0; i < n; i++) {
        const p = PART.find(q => q.l <= 0); if (!p) break;
        const a = Math.random() * TAU, sp = (kick ? 70 + Math.random() * 220 : 18 + Math.random() * 70) * u;
        p.l = 1; p.x = W / 2; p.y = H * 0.55; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - (kick ? 20 : 4) * u; p.r = (1.2 + Math.random() * (kick ? 4.2 : 2.2)) * u; p.c = (Math.random() * CANDY.length) | 0; p.a = Math.random() * TAU;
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
    const core = (24 + 55 * A.energy + 80 * A.K) * u;
    const cg = x.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, core);
    cg.addColorStop(0, `rgba(255,255,255,${0.25 + 0.55 * A.K})`); cg.addColorStop(0.35, `rgba(255,61,138,${0.35 + 0.5 * A.energy})`); cg.addColorStop(1, 'rgba(255,210,74,0)');
    x.fillStyle = cg; x.beginPath(); x.arc(W / 2, H * 0.55, core, 0, TAU); x.fill();
  }

  const PATS = [space, typeA, typeB, typeC, typeD, chrome, hydro, needles, vinyl, candy];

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
  function next(st) { st.viz = st.viz >= 9 ? -1 : st.viz + 1; save(st); }   // tap on the display glass (phones): normal → SPACE → A-D → CHROME → HYDRO → NEEDLE → VINYL → CANDY → normal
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
