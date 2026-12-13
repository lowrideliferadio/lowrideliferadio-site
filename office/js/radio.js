// Stations: live audio, public now-playing + Icecast polling, health checks, timeline.
export const STATIONS = {
  llr: { id: 'llr', name: 'Lowride Life Radio', short: 'Lowride Life', color: '#e3b23c', where: 'Austin South Side',
    stream: 'https://stream.lowrideliferadio.com/stream', np: 'https://stream.lowrideliferadio.com/api/nowplaying',
    history: 'https://stream.lowrideliferadio.com/api/history?limit=20', ice: 'https://stream.lowrideliferadio.com/status-json.xsl' },
  jlr: { id: 'jlr', name: 'Jet Life Radio', short: 'Jet Life', color: '#5ab0ff', where: 'jetliferadio.com',
    stream: 'https://stream.jetliferadio.com/stream', np: 'https://stream.jetliferadio.com/api/nowplaying',
    history: null, ice: 'https://stream.jetliferadio.com/status-json.xsl' },
};

const now = () => Date.now();
async function getJSON(url, ms = 9000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url + (url.includes('?') ? '&' : '?') + '_=' + Math.floor(now() / 5000), { signal: c.signal, cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}

export class Radio {
  constructor(hooks) {
    this.h = hooks; this.sel = 'llr'; this.playing = false; this.wantPlay = false;
    this.st = {}; for (const id in STATIONS) this.st[id] = { id, ok: null, fails: 0, lastOk: 0, lastTry: 0, onAir: false, title: '', artist: '', type: '', duration: 0, elapsed: 0, listeners: null, peak: null, show: '', source: '', trackSince: now(), stale: false, iceOk: null, mounts: 0, iceListeners: null, via: '', history: [], repeat: null, err: '' };
    this.audio = new Audio(); this.audio.preload = 'none'; this.audio.setAttribute('playsinline', '');
    this.audio.addEventListener('playing', () => { this.playing = true; this.retries = 0; this.h.onAudio?.('playing'); });
    this.audio.addEventListener('pause', () => { this.playing = false; this.h.onAudio?.('paused'); });
    this.audio.addEventListener('error', () => this.recover('error'));
    this.audio.addEventListener('stalled', () => this.recover('stalled'));
    this.retries = 0;
    // Coming back to the tab: start fresh at the live edge at normal speed (no catch-up speed-up)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && this.wantPlay) this.load(true); });
    if ('mediaSession' in navigator) { navigator.mediaSession.setActionHandler?.('play', () => this.play()); navigator.mediaSession.setActionHandler?.('pause', () => this.pause()); }
  }
  get station() { return STATIONS[this.sel]; }
  load(autoplay) {
    const s = this.station; this.audio.src = s.stream + '?t=' + now(); this.audio.playbackRate = 1;
    if (autoplay) this.audio.play().catch(() => { this.wantPlay = false; this.h.onAudio?.('blocked'); });
  }
  play() { this.wantPlay = true; this.load(true); this.meta(); }
  pause() { this.wantPlay = false; this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); this.playing = false; this.h.onAudio?.('paused'); }
  toggle() { this.wantPlay ? this.pause() : this.play(); }
  select(id) { if (id === this.sel) return; this.sel = id; this.h.onSelect?.(id); if (this.wantPlay) this.play(); }
  recover(why) {
    if (!this.wantPlay) return; this.retries++;
    this.h.onAudio?.('reconnecting', why);
    if (this.retries > 6) { this.wantPlay = false; this.h.onAudio?.('failed', why); return; }
    setTimeout(() => this.wantPlay && this.load(true), Math.min(15000, 1000 * 2 ** this.retries));
  }
  meta() {
    const st = this.st[this.sel]; if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: st.title || this.station.name, artist: st.artist || this.station.name, album: this.station.name + ' · Office' });
  }
  start() { this.pollAll(); setInterval(() => this.pollNP(), 15000); setInterval(() => this.pollSlow(), 60000); setInterval(() => this.checkStale(), 10000); }
  async pollAll() { await Promise.all([this.pollNP(), this.pollSlow()]); }
  async pollNP() { await Promise.all(Object.keys(STATIONS).map(id => this.np(id))); this.h.onUpdate?.(); }
  async pollSlow() { await Promise.all(Object.keys(STATIONS).map(id => this.ice(id)).concat([this.hist('llr')])); this.h.onUpdate?.(); }
  apply(id, d) {
    const st = this.st[id]; const prevTitle = st.title, prevArtist = st.artist;
    Object.assign(st, d); st.lastOk = now();
    if (st.ok === false) this.h.onEvent?.({ station: id, kind: 'recovered' });
    st.ok = true; st.fails = 0; st.err = '';
    if ((st.title !== prevTitle || st.artist !== prevArtist) && st.title) { st.trackSince = now() - (d.elapsed ? d.elapsed * 1000 : 0); if (prevTitle) this.h.onTrack?.(id, { title: st.title, artist: st.artist, type: st.type }); else this.h.onFirst?.(id); if (id === this.sel) this.meta(); }
  }
  async np(id) {
    const s = STATIONS[id]; const st = this.st[id]; st.lastTry = now();
    if (st.npBlockedUntil > now()) { if (await this.ice(id, true)) return; }
    try {
      const j = await getJSON(s.np);
      this.apply(id, { via: 'nowplaying', onAir: !!j.on_air, title: j.now?.title || '', artist: j.now?.artist || '', type: j.now?.type || '', duration: +j.now?.duration || 0, elapsed: +j.now?.elapsed || 0, listeners: j.listeners ?? null, peak: j.peak_today ?? null, show: j.show || '', source: j.source || '', mode: j.mode || '' });
    } catch (e) {
      // Fallback: the Icecast status page is public with open CORS
      try { const ok = await this.ice(id, true); if (ok) { st.npBlockedUntil = now() + 600000; return; } } catch (_) { }
      st.fails++; st.err = String(e.message || e);
      if (st.fails >= 2 && st.ok !== false) { st.ok = false; this.h.onEvent?.({ station: id, kind: 'down', err: st.err }); }
    }
  }
  async ice(id, asNP = false) {
    const s = STATIONS[id]; const st = this.st[id];
    try {
      const j = await getJSON(s.ice); let src = j.icestats?.source; if (!src) src = []; if (!Array.isArray(src)) src = [src];
      const main = src.find(x => /\/stream$/.test(x.listenurl || '')) || src[0];
      const wasIce = st.iceOk; st.iceOk = !!main; st.mounts = src.length; st.iceListeners = src.reduce((a, x) => a + (+x.listeners || 0), 0);
      if (wasIce === true && !st.iceOk) this.h.onEvent?.({ station: id, kind: 'mount-missing' });
      if (wasIce === false && st.iceOk) this.h.onEvent?.({ station: id, kind: 'mount-back' });
      if (asNP && main) {
        let t = main.title || ''; let artist = '', title = t; const i = t.indexOf(' - '); if (i > 0) { artist = t.slice(0, i); title = t.slice(i + 3); }
        this.apply(id, { via: 'icecast', onAir: true, title, artist, listeners: st.iceListeners, peak: main.listener_peak ?? st.peak, type: st.type || '', duration: 0, elapsed: 0 });
        return true;
      }
      return !!main;
    } catch (e) { if (st.iceOk !== false && st.iceOk !== null) this.h.onEvent?.({ station: id, kind: 'mount-missing' }); st.iceOk = false; return false; }
  }
  async hist(id) {
    const s = STATIONS[id]; if (!s.history) return; const st = this.st[id];
    try {
      const h = await getJSON(s.history); st.history = (Array.isArray(h) ? h : []).filter(x => x.kind === 'track');
      // repeat watch: same non-jingle item back to back, or the same ad twice in the last five plays
      const H = st.history.slice(0, 8); let rep = null;
      for (let i = 0; i + 1 < H.length && !rep; i++) if (H[i].title && H[i].title === H[i + 1].title && H[i].type !== 'jingle' && H[i].type !== 'mix') rep = H[i];
      const ads = H.slice(0, 5).filter(x => /\b(ad|ads|promo|spot|commercial|sponsor)\b/i.test(x.type || ''));
      for (let i = 0; i < ads.length && !rep; i++) for (let j = i + 1; j < ads.length; j++) if (ads[i].title === ads[j].title) { rep = ads[i]; break; }
      const was = st.repeat; st.repeat = rep ? rep.title : null;
      if (rep && was !== st.repeat) this.h.onEvent?.({ station: id, kind: 'repeat', title: rep.title });
      if (!rep && was) this.h.onEvent?.({ station: id, kind: 'repeat-clear' });
    } catch (e) { /* history is a nice-to-have */ }
  }
  checkStale() {
    for (const id in this.st) {
      const st = this.st[id]; if (!st.ok || !st.title) continue;
      const limit = Math.max(1500, (st.duration || 0) + 240) * 1000; const was = st.stale; st.stale = now() - st.trackSince > limit;
      if (st.stale && !was) this.h.onEvent?.({ station: id, kind: 'stale', mins: Math.round((now() - st.trackSince) / 60000) });
      if (!st.stale && was) this.h.onEvent?.({ station: id, kind: 'stale-clear' });
    }
  }
}
