/* Lowride Life Radio — car-deck player, deck switcher, now playing, sections. No framework. */
(function () {
  const C = window.ETB_SITE, DECKS = window.ETB_DECKS, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const Q = new URLSearchParams(location.search), DEMO = Q.has('demo');
  // PRE-LAUNCH: the site can go live before the stream server exists (config.js prelaunch:true or no api).
  // No fake numbers: the player says the stream is launching soon and nothing tries to connect.
  const PRE = !DEMO && (!!window.ETB_SITE.prelaunch || !window.ETB_SITE.api);
  if (PRE) document.documentElement.classList.add('prelaunch');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const st = {np: {}, npAt: 0, show: '', vfd: null, t: 0, spec: new Float32Array(64), peaks: new Float32Array(64), levelL: 0, levelR: 0, playing: false, live: false, loud: false,
    title: 'LOWRIDE LIFE RADIO · LIVE 24/7', listeners: 0, mode: 0, vol: 1, muted: false, section: 0, boot: 1, eqPreset: localStorage.getItem('etb.eq') || 'FLAT'};
  /* Volume: 0–1 is 0–100% and is LINEAR (the old vol² curve made the default 0.8 play at
     gain 0.64, ~4 dB down, so the meter looked louder than it was). 100% = gain 1.0. Past 1.0
     is extra makeup gain up to 5× for quiet phone speakers, with a limiter + soft-clip after
     the GainNode. New visitors start at 100% (not in the boost range). Remembered as etb.vol. */
  const VOL = {
    STEP: 0.05, UNITY: 1, MAX: 1.5, BOOST: 5, ACCENT: '#7EC8E3',
    gain(v) { v = +v; if (!(v > 0)) return 0; if (v <= this.UNITY) return v; return 1 + (v - this.UNITY) / (this.MAX - this.UNITY) * (this.BOOST - 1); },
    volForGain(g) { g = +g; if (!(g > 0)) return 0; if (g <= 1) return g; return this.UNITY + (g - 1) / (this.BOOST - 1) * (this.MAX - this.UNITY); },
    boosting(s) { return !s.muted && s.vol > this.UNITY + 1e-9; },
    caption(s) { return this.boosting(s) ? 'BST' : 'VOL'; },
    seg(s) { if (s.muted) return 'MU'; return this.boosting(s) ? this.gain(s.vol).toFixed(1) : String(Math.round(s.vol * 40)).padStart(2, '0'); },
    line(s) { if (s.muted) return 'MUTE'; return this.boosting(s) ? 'BOOST ' + this.gain(s.vol).toFixed(1) + '\u00d7' : 'VOL ' + Math.round(s.vol * 100) + '%'; },
    deckLine(s) { if (s.muted) return 'VOL --'; return this.boosting(s) ? 'BOOST ' + this.gain(s.vol).toFixed(1) + 'X' : 'VOL ' + Math.round(s.vol * 40); }
  };
  window.ETB_VOL = VOL;
  try { const saved = parseFloat(localStorage.getItem('etb.vol')); if (Number.isFinite(saved)) st.vol = Math.max(0, Math.min(VOL.MAX, saved)); } catch (_) {}
  if (DEMO) document.documentElement.classList.add('demo');
  st.viz = -1; if (window.ETB_VIZ) ETB_VIZ.init(st);   // Spectrum Analyzer pattern (-1 = normal display)

  /* ---------------- audio: <audio> → 7-band EQ → makeup gain → (limiter only if boost) → analysers ---------------- */
  const au = new Audio(); au.crossOrigin = 'anonymous'; au.preload = 'none'; window.ETB_AUDIO = au;   // the one persistent element (exposed for tests / debugging)
  let ac = null, mediaSrc = null, an = null, anv = null, gain = null, lim = null, clip = null, meter = null, eq = [], freq = null, wave = null, vfreq = null, vwave = null;
  let wired = {eq: null, lim: null};
  function softClipCurve(n) {   // linear until 0.97; only then a gentle ceiling. The old 0.85 tanh colored the music at boost.
    const c = new Float32Array(n), start = 0.97, ceil = 0.995;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1, ax = Math.abs(x);
      const y = ax <= start ? ax : start + (ceil - start) * Math.tanh((ax - start) / Math.max(1e-6, 1 - start));
      c[i] = (x < 0 ? -1 : 1) * y;
    }
    return c;
  }
  function makeAC() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    try { return new Ctx({latencyHint: 'playback', sampleRate: 44100}); } catch (_) {}
    try { return new Ctx({latencyHint: 'playback'}); } catch (_) { return new Ctx(); }
  }
  function cut(node) { if (node) try { node.disconnect(); } catch (_) {} }
  function limWanted() { return !st.muted && VOL.gain(st.vol) > 1 + 1e-9; }
  function applyEQGains() { const g = DECKS[2].EQP[st.eqPreset] || DECKS[2].EQP.FLAT; eq.forEach((b, i) => { if (b) b.gain.value = g[i] || 0; }); }
  function wireGraph() {
    if (!ac || !mediaSrc || !gain) return;
    const useLim = limWanted();
    if (wired.eq === true && wired.lim === useLim) { applyEQGains(); return; }
    cut(mediaSrc); eq.forEach(cut); cut(gain); cut(lim); cut(clip); cut(anv); cut(an); cut(meter);
    // Same audible path as before today's volume PRs, at 100% and below: src → 7-band EQ → gain → analysers.
    // Compressor + near-1.0 clip are inserted only when makeup gain is above unity.
    mediaSrc.connect(eq[0]); for (let i = 0; i < 6; i++) eq[i].connect(eq[i + 1]); applyEQGains();
    eq[6].connect(gain);
    if (useLim) { gain.connect(lim); lim.connect(clip); clip.connect(anv); } else gain.connect(anv);
    anv.connect(an); an.connect(meter); meter.connect(ac.destination);
    wired = {eq: true, lim: useLim};
  }
  function graph() {
    if (ac) return; ac = makeAC();
    mediaSrc = ac.createMediaElementSource(au);
    eq = [63, 160, 400, 1000, 2500, 6300, 16000].map(f => { const b = ac.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = 1.1; b.gain.value = 0; return b; });
    gain = ac.createGain();
    lim = ac.createDynamicsCompressor();
    lim.threshold.value = -1.0; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.16;
    clip = ac.createWaveShaper(); clip.curve = softClipCurve(4096); clip.oversample = '2x';
    an = ac.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0.72;
    // second, fast analyser for the Spectrum Analyzer visualizers (js/viz.js): light smoothing so kicks punch through
    anv = ac.createAnalyser(); anv.fftSize = 4096; anv.smoothingTimeConstant = 0.25; anv.minDecibels = -85; anv.maxDecibels = -18;
    meter = ac.createAnalyser(); meter.fftSize = 2048; meter.smoothingTimeConstant = 0;   // unsmoothed tap for peak/RMS (tests + debug)
    freq = new Uint8Array(an.frequencyBinCount); wave = new Uint8Array(an.fftSize); vfreq = new Uint8Array(anv.frequencyBinCount); vwave = new Uint8Array(anv.fftSize);
    wired = {eq: null, lim: null}; st.sr = ac.sampleRate; applyEQ(); applyVol();
  }
  function applyEQ() { wireGraph(); applyEQGains(); }
  function paintVol() {
    const r = document.getElementById('volReadout');
    if (r) { r.textContent = VOL.line(st); r.classList.toggle('boost', VOL.boosting(st)); r.classList.toggle('muted', !!st.muted); }
  }
  function applyVol() {
    const g = st.muted ? 0 : VOL.gain(st.vol);
    if (gain) { au.volume = 1; gain.gain.value = g; wireGraph(); }   // element stays at unity once the graph owns level
    else au.volume = Math.min(1, g);                                 // no boost until play() builds the graph (needs a gesture)
    paintVol();
  }
  VOL.set = function (v, mute) {
    if (v != null && Number.isFinite(+v)) st.vol = Math.max(0, Math.min(VOL.MAX, +(+v).toFixed(2)));
    if (mute != null) st.muted = !!mute;
    applyVol();
    try { localStorage.setItem('etb.vol', String(st.vol)); } catch (_) {}
    return {vol: st.vol, muted: st.muted, gain: st.muted ? 0 : VOL.gain(st.vol), boost: VOL.boosting(st)};
  };
  window.ETB_METER = {
    snapshot() {
      const out = {vol: st.vol, muted: !!st.muted, gain: st.muted ? 0 : VOL.gain(st.vol), boost: VOL.boosting(st), peak: 0, rms: 0, reduction: (lim && ac && wired.lim) ? lim.reduction : 0, hasGraph: !!ac, sampleRate: ac ? ac.sampleRate : 0, eqPreset: st.eqPreset || 'FLAT', eqInPath: !!(wired && wired.eq), limInPath: !!(wired && wired.lim)};
      const node = meter || an; if (!node) return out;
      let buf;
      if (node.getFloatTimeDomainData) { buf = new Float32Array(node.fftSize); node.getFloatTimeDomainData(buf); }
      else { const u = new Uint8Array(node.fftSize); node.getByteTimeDomainData(u); buf = Float32Array.from(u, x => (x - 128) / 128); }
      let p = 0, s = 0; for (let i = 0; i < buf.length; i++) { const a = Math.abs(buf[i]); if (a > p) p = a; s += buf[i] * buf[i]; }
      out.peak = p; out.rms = Math.sqrt(s / buf.length); return out;
    },
    bands() {
      if (!an || !ac || !an.getFloatFrequencyData) return null;
      const data = new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(data);   // dB
      const hz = ac.sampleRate / (2 * data.length);
      const band = (lo, hi) => { let s = 0, c = 0; for (let i = 0; i < data.length; i++) { const f = i * hz; if (f >= lo && f < hi && isFinite(data[i])) { s += Math.pow(10, data[i] / 10); c++; } } return c ? s / c : 0; };
      return {sr: ac.sampleRate, bass: band(60, 200), mid: band(500, 2000), high: band(8000, 16000), air: band(12000, 18000)};
    }
  };
  /* Robust live player: ONE persistent <audio> element (deck skins are visual only).
     Reconnect only on a real error, ended, or a true stall (no data and no audio for a long time).
     iOS live Icecast often does not advance currentTime (especially with MediaElementSource), so a
     currentTime-only watchdog was aborting a healthy stream every ~3–4 s and flipping MP3/AAC. */
  const SOURCES = [(C.streams || {}).mp3, (C.streams || {}).aac].concat(au.canPlayType('application/vnd.apple.mpegurl') && C.streams && C.streams.hls ? [C.streams.hls] : []).filter(Boolean);
  const STALL_MS = 12000;   // true stall only; longer than 3 s so a frozen currentTime is not a reconnect
  const P = {want: false, src: 0, tries: 0, lastT: 0, lastProg: 0, lastBuf: 0, timer: 0, reconnects: 0, starting: false, inflight: null};
  au.preload = 'none';
  function resumeAC() { if (ac && P.want && ac.state !== 'running') ac.resume().catch(() => {}); }
  function bufEnd() { try { const n = au.buffered.length; return n ? au.buffered.end(n - 1) : 0; } catch (_) { return 0; } }
  function markProgress() { P.lastProg = performance.now(); const b = bufEnd(); if (b >= P.lastBuf) P.lastBuf = b; }
  function audioFlowing() {
    const node = meter || an; if (!node || !node.getFloatTimeDomainData) return false;
    try {
      const buf = new Float32Array(node.fftSize); node.getFloatTimeDomainData(buf);
      let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
      return Math.sqrt(s / buf.length) > 1e-5;
    } catch (_) { return false; }
  }
  function isHolding() {
    if (!P.want || au.error) return false;
    if (P.starting) return true;
    if (audioFlowing()) return true;
    if (st.playing && !au.paused && au.readyState >= 2) return true;          // HAVE_CURRENT_DATA+ and actually playing
    if (!au.paused && au.readyState >= 3) return true;                         // HAVE_FUTURE_DATA or better
    if (bufEnd() > P.lastBuf + 0.05) return true;                               // buffer still growing
    if (au.currentTime > 0 && au.currentTime !== P.lastT && !au.paused) return true;
    return false;
  }
  function srcUrl(i) { const u = SOURCES[i]; return u + (u.includes('?') ? '&' : '?') + 't=' + Date.now(); }
  function startSrc() {
    if (!P.want) return Promise.resolve();
    if (P.starting && P.inflight) return P.inflight;                            // do not replace src while play() is in flight
    P.starting = true; markProgress();
    au.src = srcUrl(P.src);
    const done = () => { P.starting = false; P.inflight = null; };
    P.inflight = Promise.resolve(au.play()).then(r => { markProgress(); done(); return r; }, e => { done(); throw e; });
    return P.inflight;
  }
  async function play() {
    if (PRE) { toast('The 24/7 stream launches soon — check back!'); setStatus('Stream launching soon'); return; }
    P.want = true; graph(); resumeAC();                                         // iOS: resume inside the same tap as play()
    if (P.starting) { sync(); return; }                                         // play() already in flight
    if (isHolding()) { sync(); return; }                                        // already holding the live stream — do not set a new ?t=
    try { await startSrc(); } catch (e) { if (e && e.name === 'AbortError') return; scheduleReconnect('start failed'); }
    sync();
  }
  function stop() { P.want = false; P.starting = false; P.inflight = null; clearTimeout(P.timer); au.pause(); au.removeAttribute('src'); au.load(); st.playing = false; setStatus(''); sync(); }
  function scheduleReconnect(why) {
    if (!P.want) return;
    if (P.starting) return;
    if (why !== 'error' && why !== 'ended' && isHolding()) return;              // stream is fine; do not show a reconnect loop
    clearTimeout(P.timer); P.tries++; P.reconnects++;
    const code = au.error && au.error.code;
    if (code === 3 || code === 4 || ((why === 'error' || why === 'ended' || code === 2) && P.tries >= 2))
      P.src = (P.src + 1) % Math.max(1, SOURCES.length);                        // flip MP3/AAC only on a real media error (or two dead connections)
    const wait = Math.min(8000, 1000 * Math.pow(2, Math.min(3, P.tries - 1))) * (0.8 + Math.random() * 0.4);
    setStatus(`Reconnecting… (${why})`);
    P.timer = setTimeout(() => {
      if (!P.want) return;
      if (isHolding()) { setStatus(''); return; }
      startSrc().catch(e => { if (!(e && e.name === 'AbortError')) scheduleReconnect('retry failed'); });
    }, wait);
  }
  function reconnectNow() {
    if (P.starting) return;
    P.tries = 0; P.src = 0; P.want = true; clearTimeout(P.timer); graph(); resumeAC();
    setStatus('Reconnecting…'); startSrc().catch(e => { if (!(e && e.name === 'AbortError')) scheduleReconnect('retry failed'); }); sync();
  }
  au.addEventListener('playing', () => { st.playing = true; P.tries = 0; markProgress(); setStatus(''); sync(); });
  au.addEventListener('timeupdate', () => { if (au.currentTime !== P.lastT) { P.lastT = au.currentTime; markProgress(); } });
  au.addEventListener('progress', () => { if (bufEnd() > P.lastBuf + 0.01 || au.readyState >= 2) markProgress(); });
  au.addEventListener('loadeddata', markProgress);
  au.addEventListener('canplay', markProgress);
  au.addEventListener('error', () => { if (P.want && !P.starting) scheduleReconnect('error'); });
  au.addEventListener('ended', () => { if (P.want && !P.starting) scheduleReconnect('ended'); });
  au.addEventListener('pause', () => { if (P.want && !au.ended && document.visibilityState === 'visible' && au.error) scheduleReconnect('paused'); });
  setInterval(() => {   // stall watchdog: only a true stall (no buffer growth, no audio, not playing with data)
    if (!P.want || P.starting || document.visibilityState !== 'visible') return;
    if (isHolding() || audioFlowing()) { markProgress(); return; }
    if (performance.now() - P.lastProg > STALL_MS) scheduleReconnect('stalled');
  }, 1000);
  addEventListener('online', () => { if (P.want && (au.error || (!isHolding() && performance.now() - P.lastProg > STALL_MS))) reconnectNow(); });
  window.ETB_PLAYER = { get src() { return au.currentSrc || au.src || ''; }, get reconnects() { return P.reconnects; }, get tries() { return P.tries; }, get index() { return P.src; }, get starting() { return !!P.starting; } };
  function setStatus(t) { const e = $('#npStatus'); if (e) { e.textContent = t; e.hidden = !t; } }
  if ('mediaSession' in navigator) {   // lock screen / car head unit / headset buttons
    navigator.mediaSession.setActionHandler('play', () => play());
    navigator.mediaSession.setActionHandler('pause', () => stop());
    navigator.mediaSession.setActionHandler('stop', () => stop());
  }
  ['touchend', 'click'].forEach(ev => document.addEventListener(ev, () => { resumeAC(); }, {passive: true}));   // iOS can suspend/interrupt the context
  function sync() { document.documentElement.classList.toggle('playing', st.playing); $$('[data-act=play]').forEach(b => b.setAttribute('aria-pressed', st.playing)); }

  // log-spaced 64-band spectrum from the analyser (or the deck's own DEMO pattern when idle, like a real head unit)
  const bins = Array.from({length: 65}, (_, i) => Math.round(2 * Math.pow(900 / 2, i / 64)));
  function analyse(dt) {
    const s = st.spec;
    // visualizers (js/viz.js) only move on real analyser data: st.real needs non-zero bins in the last 0.6 s, not just "playing"
    st.vfreq = vfreq; st.vwave = vwave; st.rawMax = 0;
    if (st.playing && anv) { anv.getByteFrequencyData(vfreq); anv.getByteTimeDomainData(vwave); let mx = 0; for (let i = 0; i < vfreq.length; i++) if (vfreq[i] > mx) mx = vfreq[i]; st.rawMax = mx;
      const now = performance.now(); if (mx > 0) { st.sigAt = now; st.silentFor = 0; } else st.silentFor = (st.silentFor || 0) + dt;
      if (ac && ac.state !== 'running' && !st._resumeTry) { st._resumeTry = 1; ac.resume().catch(() => {}).finally(() => { st._resumeTry = 0; }); } }
    st.real = !!(st.playing && anv && st.sigAt && performance.now() - st.sigAt < 600);
    if (st.playing && an) {
      an.getByteFrequencyData(freq); an.getByteTimeDomainData(wave);
      for (let i = 0; i < 64; i++) { let m = 0; for (let k = bins[i]; k <= Math.max(bins[i], bins[i + 1] - 1); k++) m = Math.max(m, freq[k]); s[i] = Math.pow(m / 255, 1.35); }
      let l = 0; for (let i = 0; i < wave.length; i++) { const v = (wave[i] - 128) / 128; l += v * v; } l = Math.sqrt(l / wave.length) * 3.2;
      st.levelL += (Math.min(1, l) - st.levelL) * 0.35; st.levelR += (Math.min(1, l * (0.92 + 0.08 * Math.sin(st.t * 5))) - st.levelR) * 0.35;
    } else {
      const t = st.t; for (let i = 0; i < 64; i++) { const f = i / 64;
        s[i] = Math.max(0, 0.55 * Math.exp(-f * 1.6) * (0.6 + 0.4 * Math.sin(t * 7.1 + i * 0.5)) + 0.22 * Math.abs(Math.sin(t * 3.3 + f * 11)) * (1 - f * 0.6) - 0.05); }
      const b = 0.45 + 0.35 * Math.abs(Math.sin(t * 2.2)); st.levelL += (b - st.levelL) * 0.2; st.levelR += (b * 0.9 - st.levelR) * 0.2;
    }
    for (let i = 0; i < 64; i++) st.peaks[i] = Math.max(s[i], st.peaks[i] - dt * 0.55);   // peak hold + fall
    st.loud = st.eqPreset !== 'FLAT';
  }

  /* ---------------- decks: mount, switch (arrows, dots, swipe, keyboard), remember ---------------- */
  let cur = Math.max(0, DECKS.findIndex(d => d.id === (Q.get('deck') || localStorage.getItem('etb.deck'))));
  const stage = $('#deck'), V = {};
  function mount(i, animate = true) {
    cur = (i + DECKS.length) % DECKS.length; const d = DECKS[cur]; localStorage.setItem('etb.deck', d.id);
    stage.className = 'deck ' + d.cls; stage.style.setProperty('--dw', d.w); stage.style.setProperty('--dh', d.h);
    stage.innerHTML = `<div class="face" style="width:${d.w}px;height:${d.h}px">${d.html()}</div>`;
    stage.querySelectorAll('.plate').forEach(pl => { const h = pl.offsetHeight || d.h;   // seams + corner screws on every faceplate
      pl.insertAdjacentHTML('afterbegin', '<i class="seam"></i>'); [[14, 14], [974, 14], [14, h - 26], [974, h - 26]].forEach(([x, y]) => pl.insertAdjacentHTML('beforeend', `<i class="screw" style="left:${x}px;top:${y}px"></i>`)); });
    if (window.ETB_tex) ETB_tex(stage, d.id);
    for (const k in V) delete V[k];
    const layer = document.createElement('div'); layer.className = 'vfd-layer'; stage.querySelector('.face').after(layer);
    stage.querySelectorAll('.win').forEach(win => {   // design rect = win position + its plate offset
      const pl = win.closest('.plate'), r = {x: win.offsetLeft + pl.offsetLeft, y: win.offsetTop + pl.offsetTop, w: win.offsetWidth, h: win.offsetHeight};
      const hold = document.createElement('div'); hold.className = 'vwin'; hold._r = r; const c = win.querySelector('canvas');
      hold.append(c, win.querySelector('.glass')); layer.appendChild(hold); V[c.dataset.vfd] = new VFD(c, +c.dataset.w, +c.dataset.h); });
    stage.querySelectorAll('canvas[data-vfd]').forEach(c => { if (!V[c.dataset.vfd]) V[c.dataset.vfd] = new VFD(c, +c.dataset.w, +c.dataset.h); });
    if (window.ETB_VIDEO) ETB_VIDEO.mount($('#vdeck'), d.id);
    fit(); sync();
    $('#deckName').textContent = `${d.name} · ${d.model}`;
    $$('.dots button').forEach((b, k) => b.setAttribute('aria-current', k === cur));
    st.boot = animate && !RM ? 0 : 1; st.mode = 0; st.deckId = d.id;
    document.documentElement.style.setProperty('--deck-ar', d.w / d.h);
  }
  function fit() {
    const d = DECKS[cur], w = Math.floor(stage.clientWidth), k = w / d.w; if (window.ETB_VIDEO) ETB_VIDEO.fit(); stage.style.height = (d.h * k) + 'px';
    stage.querySelector('.face').style.transform = `scale(${k})`;
    stage.querySelectorAll('.vwin').forEach(h => { const r = h._r, x = Math.round(r.x * k), y = Math.round(r.y * k);
      Object.assign(h.style, {left: x + 'px', top: y + 'px', width: Math.round((r.x + r.w) * k) - x + 'px', height: Math.round((r.y + r.h) * k) - y + 'px', borderRadius: Math.max(3, 8 * k) + 'px'}); });
    Object.values(V).forEach(v => v.resize());
  }
  addEventListener('resize', fit);
  $('.dots').innerHTML = DECKS.map((d, i) => `<button aria-label="${d.name} deck"></button>`).join('');
  $$('.dots button').forEach((b, i) => b.onclick = () => mount(i));
  let ENABLED = DECKS.map(d => d.id);
  function nextEnabled(dir) { for (let k = 1; k <= DECKS.length; k++) { const j = (cur + dir * k + DECKS.length * 4) % DECKS.length; if (ENABLED.includes(DECKS[j].id)) return j; } return cur; }
  $('#prevDeck').onclick = () => mount(nextEnabled(-1)); $('#nextDeck').onclick = () => mount(nextEnabled(1));
  let sx = null, sy = null;   // swipe to switch decks (mobile)
  stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive: true});
  stage.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) mount(nextEnabled(dx < 0 ? 1 : -1)); sx = null; }, {passive: true});

  /* ---------------- buttons ---------------- */
  const SECTIONS = { get length() { return 6; } };
  function act(a) {
    if (a === 'play') return st.playing ? stop() : play();
    if (a === 'volup' || a === 'voldn') {
      resumeAC();
      const next = Math.round((st.vol + (a === 'volup' ? VOL.STEP : -VOL.STEP)) / VOL.STEP) * VOL.STEP;
      st.vol = Math.max(0, Math.min(VOL.MAX, +next.toFixed(2))); st.muted = false; applyVol();
      try { localStorage.setItem('etb.vol', String(st.vol)); } catch (_) {}
      return;
    }
    if (a === 'mute') { resumeAC(); st.muted = !st.muted; applyVol(); return; }
    if (a.startsWith('viz') && window.ETB_VIZ) { ETB_VIZ.select(+a.slice(3) - 1, st); return; }
    if (a === 'disp') { if (st.viz >= 0) { st.viz = -1; try { localStorage.setItem('etb.viz', '-1'); } catch (_) {} return; } st.mode++; return; } if (a === 'dispprev') { st.mode += 2; return; }
    if (a === 'mode') return mount(nextEnabled(1));
    if (a === 'reconnect') return reconnectNow();
    if (a.startsWith('eq:')) { st.eqPreset = a.slice(3); localStorage.setItem('etb.eq', st.eqPreset); applyEQ(); return; }
    if (a.startsWith('preset')) { const i = +a.slice(6) - 1; st.section = i;
      if (window.ETB_PRESETS[i][1] === 'live') { if (!st.playing) play(); scrollTo({top: 0, behavior: RM ? 'auto' : 'smooth'}); }
      else document.getElementById(window.ETB_PRESETS[i][1])?.scrollIntoView({behavior: RM ? 'auto' : 'smooth'}); }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); act(b.dataset.act); });
  addEventListener('keydown', e => { if (e.target.matches('input,textarea,select')) return;
    const m = {' ': 'play', ArrowUp: 'volup', ArrowDown: 'voldn', m: 'mute', d: 'disp', ArrowRight: 'mode'}[e.key];
    if (m) { e.preventDefault(); act(m); } else if (/^[1-6]$/.test(e.key)) act('preset' + e.key); });

  /* ---------------- render loop (30 fps; pauses when the tab is hidden) ---------------- */
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop); const dt = (now - last) / 1000; if (dt < 1 / 31) return; last = now; st.t += Math.min(dt, 0.1);
    if (st.boot < 1) st.boot = Math.min(1, st.boot + dt / 1.6);
    analyse(Math.min(dt, 0.1)); const d = DECKS[cur]; try { d.draw(V, st, stage); } catch (e) { console.error(e); }
  }
  requestAnimationFrame(loop);

  /* ---------------- data: now playing, listeners, schedule, history, map ---------------- */
  const PRE_DATA = p => p.startsWith('/api/nowplaying') ? {on_air: false, live: false, listeners: 0, show: '', now: {title: 'Stream launching soon', artist: C.station}}
    : p.startsWith('/api/schedule') ? {shows: [], current: null} : p.startsWith('/api/history') ? [] : p.startsWith('/api/public/map') ? {points: [], listeners: 0, countries: 0, regions: []}
    : p.startsWith('/api/public/videos') ? [] : null;
  const get = p => PRE ? (PRE_DATA(p) ? Promise.resolve(PRE_DATA(p)) : Promise.reject('prelaunch')) : DEMO ? Promise.resolve(window.ETB_DEMO(p)) : fetch(C.api + p).then(r => r.ok ? r.json() : Promise.reject(r.status));
  const PLAYER_DEF_512 = 'assets/icon-512.png?v=20261129', PLAYER_DEF_192 = 'assets/icon-192.png?v=20261129';
  const MINI_DEF_WEBP = 'assets/mini-logo.webp?v=20261128b', MINI_DEF_PNG = 'assets/mini-logo.png?v=20261128b';
  let PLAYER_ART = '';   // studio Player Logo (_player); empty = today's skull on lock screen + #mini
  function artBust(u) { if (!u) return u; if (/[?&]v=/.test(u)) return u; return u + (u.includes('?') ? '&' : '?') + 'v=' + encodeURIComponent((u.split('/').pop() || 'art').split('?')[0]); }
  function artType(u) { return /\.png(\?|$)/i.test(u) ? 'image/png' : /\.webp(\?|$)/i.test(u) ? 'image/webp' : 'image/jpeg'; }
  function playerArtwork() {
    const u = PLAYER_ART ? artBust(PLAYER_ART) : '';
    return u
      ? [{src: u, sizes: '512x512', type: artType(u)}, {src: u, sizes: '192x192', type: artType(u)}]
      : [{src: PLAYER_DEF_512, sizes: '512x512', type: 'image/png'}, {src: PLAYER_DEF_192, sizes: '192x192', type: 'image/png'}];
  }
  function applyMediaArt() {
    if (!('mediaSession' in navigator && window.MediaMetadata)) return;
    const n = st.np || {};
    navigator.mediaSession.metadata = new MediaMetadata({title: n.title || C.station, artist: n.artist || C.tagline, album: C.station, artwork: playerArtwork()});
  }
  function applyMiniArt() {
    const img = document.querySelector('#mini .mini-art img'), source = document.querySelector('#mini .mini-art source');
    if (!img) return;
    if (PLAYER_ART) {
      const u = artBust(PLAYER_ART);
      if (source) { if (/\.webp(\?|$)/i.test(PLAYER_ART)) source.type = 'image/webp'; else source.removeAttribute('type'); source.srcset = u; }
      img.onerror = () => { img.onerror = null; PLAYER_ART = ''; applyMiniArt(); applyMediaArt(); };
      if (img.getAttribute('src') !== u) img.src = u;
    } else {
      if (source) { source.type = 'image/webp'; source.srcset = MINI_DEF_WEBP; }
      if (img.getAttribute('src') !== MINI_DEF_PNG) img.src = MINI_DEF_PNG;
    }
  }
  function setNP(d) {
    st.live = !!d.live; st.listeners = d.listeners || 0;
    const n = d.now || {}; st.title = [n.artist, n.title].filter(Boolean).join(' - ') || C.station; st.np = n; st.npAt = Date.now() / 1000; st.show = d.show || '';
    applyMediaArt();
    $('#npTitle').textContent = n.title || C.station; $('#npArtist').textContent = n.artist || C.tagline;
    $('#miniTitle').textContent = n.title || C.station; $('#miniArtist').textContent = n.artist || C.tagline;
    $('#npShow').textContent = d.live ? 'LIVE ON AIR' : (d.show ? 'NOW · ' + d.show : 'AUTO DJ'); $('#npLis').textContent = (d.listeners || 0).toLocaleString('en-US');
    document.documentElement.classList.toggle('onair', d.on_air !== false);
    if (PRE) { $('#npShow').textContent = 'COMING SOON'; $('#npLis').textContent = '—'; const pl = $('.onair-pill>span'); if (pl) pl.textContent = 'SOON'; }
  }
  const refreshNP = () => get('/api/nowplaying').then(setNP).catch(() => {});
  refreshNP(); setInterval(refreshNP, 15000);
  if (!DEMO && !PRE && 'WebSocket' in window) { try { const ws = new WebSocket(C.api.replace(/^http/, 'ws') + '/ws');
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'nowplaying') refreshNP(); if (m.type === 'site') applySite(m.data); if (m.type === 'videos') loadVideos(); if (m.type === 'listeners') { st.listeners = m.data.current; $('#npLis').textContent = m.data.current.toLocaleString('en-US'); } }; } catch (_) {} }

  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); ({schedule: loadSchedule, recent: loadRecent, map: () => { loadMap(); setInterval(() => { if (!document.hidden) loadMap(); }, 60000); }}[e.target.id] || (() => {}))(); }), {rootMargin: '300px'});
  $$('main section[id]').forEach(s => io.observe(s));
  const songTime = ts => new Date(ts * 1000).toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago'});
  function isSong(r) {
    const typ = String(r.type || '').toLowerCase();
    const kind = String(r.kind || '').toLowerCase();
    const title = String(r.title || '');
    const artist = String(r.artist || '');
    const tl = title.toLowerCase();
    const al = artist.toLowerCase();
    if (typ === 'interview' || typ === 'promo' || typ === 'bumper' || typ === 'skit') return false;
    const music = typ === 'music' || typ === 'track' || kind === 'track' || typ === '';
    if (!music) return false;
    if (tl.includes('lrl bumper') || /\bbumper\b/.test(tl)) return false;
    if (tl.includes('on the mic') || al.includes('on the mic')) return false;
    if (/24\s*\/\s*7/.test(title)) return false;
    if (/^lowride\s*life\s*mix\b/.test(tl)) return false;
    return true;
  }
  function lastSongs(h, n) { return (h || []).filter(isSong).slice(0, n); }
  function renderSongs(el, h) {
    const songs = lastSongs(h, 5);
    el.innerHTML = songs.map(r => `<li><time>${songTime(r.ts)}</time><b>${esc(r.title)}</b><span>${esc(r.artist || '')}</span></li>`).join('');
  }
  function loadSchedule() { get('/api/history?limit=40').then(h => renderSongs($('#shows'), h)).catch(() => $('#shows').innerHTML = '<li>Recently played coming soon.</li>'); }
  function loadRecent() { get('/api/history?limit=40').then(h => renderSongs($('#recentList'), h)).catch(() => {}); }
  /* Listener atlas: Winkel Tripel main map + Lambert azimuthal polar insets. Constants match tools/render_world_atlas.py output. */
  const WT_P1 = Math.acos(2 / Math.PI), WT_SX = 18.67126, WT_SY = 29.8025, POLE = {r: 2 * Math.sin(20 * Math.PI / 180), rx: 7.25, ry: 11.57, cy: 13.487};
  function wintri(lon, lat) { const l = lon * Math.PI / 180, p = lat * Math.PI / 180, a = Math.acos(Math.cos(p) * Math.cos(l / 2)), s = a ? Math.sin(a) / a : 1;
    return [50 + .5 * (l * Math.cos(WT_P1) + 2 * Math.cos(p) * Math.sin(l / 2) / s) * WT_SX, 50 - .5 * (p + Math.sin(p) / s) * WT_SY]; }
  function polar(lon, lat) { const n = lat >= 50, sth = lat <= -50; if (!n && !sth) return null;
    const r = 2 * Math.sin((90 - Math.abs(lat)) * Math.PI / 360) / POLE.r, t = (lon - (n ? -100 : 0)) * Math.PI / 180;
    return [(n ? 8.45 : 91.55) + r * Math.sin(t) * POLE.rx, POLE.cy + (n ? 1 : -1) * r * Math.cos(t) * POLE.ry]; }
  function loadMap() { get('/api/public/map').then(m => { const box = $('#mapDots'), pts = (m.points || []).filter(p => isFinite(p.lat) && isFinite(p.lon));
    const dot = (xy, p, cls) => { const n = p.listeners || 0, px = Math.min(30, Math.round(7 + Math.sqrt(n) * 1.9));
      return `<i class="${cls}" style="left:${xy[0].toFixed(2)}%;top:${xy[1].toFixed(2)}%;--s:${px}px;--sc:${(px / 10.5).toFixed(2)}cqw" title="${p.label ? esc(p.label) + ' · ' : ''}${n} listening">${n >= 25 ? `<b>${n}</b>` : ''}</i>`; };
    window.ETB_GLOBE?.setPoints(pts);
    box.innerHTML = pts.map(p => dot(wintri(p.lon, p.lat), p, 'd')).join('') + pts.map(p => { const xy = polar(p.lon, p.lat); return xy ? dot(xy, p, 'd pd') : ''; }).join('');
    const n = m.listeners || 0, c = m.countries || 0, nf = n.toLocaleString('en-US');
    if ($('#mapNow')) $('#mapNow').textContent = nf;
    if ($('#mapCountries')) $('#mapCountries').textContent = c ? `${c} ${c === 1 ? 'country' : 'countries'}` : '';
    $('#mapInfo').textContent = pts.length ? `${nf} listening in ${c} ${c === 1 ? 'country' : 'countries'}`
      : n ? `${nf} listening right now · no city-level locations to plot yet` : 'Nobody plotted yet. Tune in and put your city on the map.'; }).catch(() => {}); }
  function renderSocials(list) { $('#socialLinks').innerHTML = list.filter(s => !String(s.label || '').startsWith('_')).map(s => s.url ? `<a href="${esc(s.url)}" rel="noopener">${esc(s.label)}</a>` : `<span class="soon">${esc(s.label)}</span>`).join(''); }
  renderSocials(C.socials);

  /* ---------------- owner settings (colours, text, decks, presets …) applied live ---------------- */
  const HERO_DEF = 'assets/brand/llr-full.webp';
  let SITE = null, VCFG = {loop: true, shuffle: false, enabled: true};
  function applySite(c) {
    if (!c) return; SITE = c; const r = document.documentElement.style, t = c.theme || {};
    if (t.accent) { r.setProperty('--blue', t.accent); r.setProperty('--accent', t.accent); }
    if (t.accent2) r.setProperty('--pink', t.accent2); if (t.bg) r.setProperty('--bg', t.bg);
    st.vfd = t.vfd || null;
    if (c.seo) { document.title = c.seo.title; document.querySelector('meta[name=description]')?.setAttribute('content', c.seo.description); }
    $$('.llr-word, .llr-hero img').forEach(i => i.alt = c.station || C.station); C.station = c.station || C.station; C.tagline = c.tagline || C.tagline;
    if (c.logo) $$('.logo img, .foot img').forEach(i => i.src = c.logo);
    { const hi = $('.llr-hero img'), hu = ((c.socials || []).find(s => s && s.label === '_hero' && s.url) || {}).url || HERO_DEF;   // owner's deck picture (studio → Deck Pic), default logo + car
      if (hi && hi.getAttribute('src') !== hu) { hi.onerror = () => { hi.onerror = null; hi.src = HERO_DEF; }; hi.src = hu; } }
    { const pu = ((c.socials || []).find(s => s && s.label === '_player' && s.url) || {}).url || '';   // studio → Player Logo: lock-screen MediaSession + sticky #mini
      if (pu !== PLAYER_ART) { PLAYER_ART = pu; applyMiniArt(); applyMediaArt(); } }
    const ban = $('#banner'); ban.hidden = !(c.banner && c.banner.enabled && c.banner.text);
    if (!ban.hidden) ban.innerHTML = c.banner.link ? `<a href="${esc(c.banner.link)}">${esc(c.banner.text)}</a>` : esc(c.banner.text);
    const ht = $('#heroText'); ht.textContent = c.hero_text || ''; ht.hidden = !c.hero_text;
    LASTBG = c.background; ETB_BG.apply($('#bgl'), c.background, PV_DEVICE);
    if (c.presets) { const next = c.presets.filter(p => p && p.target !== 'requests' && p.target !== 'djs').map(p => [p.label, p.target === 'live' ? 'live' : p.target]); window.ETB_PRESETS.splice(0, window.ETB_PRESETS.length, ...next); }
    if (c.socials) renderSocials(c.socials); renderPgrid();
    ENABLED = (c.decks && c.decks.enabled) || ENABLED;
    $$('.dots button').forEach((b, k) => b.hidden = !ENABLED.includes(DECKS[k].id));
    VCFG = c.video || VCFG; $('.vdin').hidden = VCFG.enabled === false;
    const want = Q.get('deck') || localStorage.getItem('etb.deck'); const def = DECKS.findIndex(d => d.id === (c.decks && c.decks.default));
    if (!ENABLED.includes(DECKS[cur].id) || (!want && def >= 0)) mount(def >= 0 ? def : nextEnabled(1), false); else mount(cur, false);
    loadVideos();
  }
  function loadVideos() {
    if (!window.ETB_VIDEO) return;
    get('/api/public/videos').then(l => ETB_VIDEO.setList(l.map(v => ({...v, src: v.src, poster: v.poster})), VCFG)).catch(() => ETB_VIDEO.setList([], VCFG));
  }
  var LASTBG = null, PV_DEVICE = null; ETB_BG.apply($('#bgl'), null);   // background: re-pick when the page crosses the phone/desktop breakpoint
  addEventListener('resize', () => { clearTimeout(window._bgT); window._bgT = setTimeout(() => ETB_BG.apply($('#bgl'), LASTBG, PV_DEVICE), 200); });
  if (Q.has('preview')) {   // owner studio live preview (draft settings via postMessage from the studio origin only)
    const ok = [C.studioOrigin, 'https://stream.lowrideliferadio.com'].concat(/^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? ['http://127.0.0.1:8080', 'http://localhost:8080'] : []);
    addEventListener('message', e => { if (ok.includes(e.origin) && e.data && e.data.type === 'etb-preview') { PV_DEVICE = e.data.device || null; applySite(e.data.site); } });
  }
  get('/api/public/site').then(applySite).catch(() => loadVideos());
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3200); }

  function renderPgrid() { $('.pgrid').innerHTML = window.ETB_PRESETS.map((p, i) => `<button data-act="preset${i + 1}"><b>${i + 1}</b>${esc(p[0])}</button>`).join(''); }
  renderPgrid();
  // sticky mini-player once the deck scrolls away (phones)
  if (matchMedia('(pointer:coarse)').matches) $('#mini').hidden = false;   // phones: one compact sticky mini-player, always there
  else new IntersectionObserver(([e]) => { $('#mini').hidden = e.isIntersecting; }, {threshold: 0}).observe($('.np'));
  mount(cur, true);
  paintVol();
  // pre-render the logo into a dot grid for the dot-matrix window
  const li = new Image(); li.src = 'assets/logo-96.webp'; li.onload = () => { st.logoGrid = VFD.imageGrid(li, 48, 26); };
  if (document.fonts) document.fonts.ready.then(fit);
})();
