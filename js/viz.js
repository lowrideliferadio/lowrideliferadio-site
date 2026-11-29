/* Spectrum Analyzer visualizers for every car deck — five patterns in the spirit of a mid-2000s colour-TFT head unit's
   "Spectrum Analyzer" screen: SPACE PRODUCER, TYPE-A, TYPE-B, TYPE-C (bar meters), TYPE-D. Original code and art.
   Driven ONLY by the real, lightly smoothed AnalyserNode on the playing stream (st.vfreq / st.vwave from js/app.js):
   32 log bands with per-band auto-gain, fast attack / slower fall, hopping peak-holds, and a kick detector on the low end.
   No audio (stopped, muted, or an analyser that reads silence) = the picture freezes; there is no invented motion.
   Drawn in design pixels through the VFD engine, so it is sharp at any devicePixelRatio. Light blue #7EC8E3; no red. */
(function () {
  const NAMES = ['SPACE PRODUCER', 'TYPE-A', 'TYPE-B', 'TYPE-C BAR METER', 'TYPE-D'];
  const KEYS = ['SPACE', 'TYPE A', 'TYPE B', 'TYPE C', 'TYPE D'];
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

  const PATS = [space, typeA, typeB, typeC, typeD];
  const hhmm = () => new Date().toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'America/Chicago'}).replace(/\s?[AP]M/, '');
  function draw(v, st, W, H) {
    if (!v) return; feat(st); const m = Math.max(0, Math.min(4, st.viz | 0)), x = v.x, u = Math.max(0.8, Math.min(2.4, H / 166));
    v.begin('#000', 0.8); x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
    try { PATS[m](x, W, H, u, st); } catch (e) { console.error(e); }
    const hh = 17 * u; x.globalAlpha = 0.55; x.fillStyle = '#000'; x.fillRect(0, 0, W, hh); x.globalAlpha = 1;
    v.label('SPECTRUM ANALYZER', 8 * u, hh / 2, 10 * u, ICE, 'left', 0.75); v.label(NAMES[m], 112 * u, hh / 2, 12 * u, LB, 'left', 1);
    for (let i = 0; i < 5; i++) v.box(W - 132 * u + i * 13 * u, 5 * u, 9 * u, 7 * u, LB, i === m ? 1 : 0.3, i === m);
    v.label(hhmm(), W - 8 * u, hh / 2, 12 * u, ICE, 'right', 0.95);
    if (A.real && A.K > 0.5) v.box(W - 150 * u, 5 * u, 9 * u, 7 * u, WHITE, A.K, true);   // kick lamp
    if (!A.real) { const msg = !st.playing ? 'PRESS SOURCE TO TUNE IN' : st.muted ? 'MUTE' : (st.silentFor > 2 ? 'WAITING FOR SIGNAL' : 'TUNING…');
      x.globalAlpha = 0.6; x.fillStyle = '#000'; x.fillRect(W / 2 - 150 * u, H / 2 - 14 * u, 300 * u, 28 * u); v.label(msg, W / 2, H / 2, 15 * u, LB, 'center', 1); }
    x.restore(); v.end(0.35);
  }
  const AUTO = 3;   // no saved choice yet: TYPE-C bar meters come up by themselves while the stream plays
  const save = st => { st.vizAuto = false; try { localStorage.setItem('etb.viz', String(st.viz)); } catch (_) {} };
  function select(i, st) { st.viz = (st.viz === i) ? -1 : i; save(st); }
  function next(st) { st.viz = st.viz >= 4 ? -1 : st.viz + 1; save(st); }   // tap on the display glass (phones): normal → SPACE → A → B → C → D → normal
  function off(st) { st.viz = -1; save(st); }
  function auto(st) { if (st.vizAuto) st.viz = st.playing ? AUTO : -1; }
  function keys(root, st) {   // keep the lit key in sync with the active pattern (per mounted deck)
    const f = root && root.querySelector('.face'); if (!f || f._viz === st.viz) return; f._viz = st.viz;
    f.querySelectorAll('[data-act^="viz"]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.act.slice(3) - 1 === st.viz)));
  }
  window.ETB_VIZ = {NAMES, KEYS, draw, select, next, off, auto, keys, init: st => { let v = null; try { v = localStorage.getItem('etb.viz'); } catch (_) {}
    st.vizAuto = v === null; const s = +(v ?? -1); st.viz = s >= 0 && s < 5 ? s : -1; }};
})();
