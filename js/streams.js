/* Stream picker: HLS first on iPhone/iPad only when the playlist is really live, mobile-low on a real stall, else the main MP3.
   No audio is fetched here, only the small playlist and status files. Everything fails safe to today's MP3. */
(function () {
  const C = window.ETB_SITE || {}, S = C.streams || {};
  const ua = navigator.userAgent || '';
  const IOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const st = {ios: IOS, hls: false, low: false, forceLow: false, kind: 'mp3', probedAt: 0};
  const conn = navigator.connection || {};
  const slowNet = () => !!(conn.saveData || /^(slow-2g|2g)$/.test(conn.effectiveType || ''));
  function ft(url, ms) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms || 4000);
    return fetch(url, {cache: 'no-store', credentials: 'omit', mode: 'cors', signal: ctl.signal}).finally(() => clearTimeout(t));
  }
  const fresh = r => { const lm = Date.parse(r.headers.get('last-modified') || ''); return !lm || Date.now() - lm < 60000; };
  async function probeHls() {
    if (!IOS || !S.hls) return false;
    try {
      const r = await ft(S.hls); if (!r.ok) return false;
      const t = await r.text(); if (t.indexOf('#EXTM3U') < 0) return false;
      const v = t.split('\n').map(x => x.trim()).find(x => x && x[0] !== '#');
      if (!v) return false;
      const r2 = await ft(new URL(v, S.hls).href); if (!r2.ok || !fresh(r2)) return false;
      return (await r2.text()).indexOf('#EXTINF') >= 0;
    } catch (_) { return false; }
  }
  async function probeLow() {
    if (!S.low || !C.api) return false;
    try {
      const r = await ft(C.api + '/status-json.xsl'); if (!r.ok) return false;
      const d = (await r.json()).icestats || {}, src = [].concat(d.source || []);
      const path = new URL(S.low).pathname;
      return src.some(s => String(s.listenurl || '').endsWith(path));
    } catch (_) { return false; }
  }
  async function probe() {
    const [h, l] = await Promise.all([probeHls(), probeLow()]);
    st.hls = h; st.low = l; st.probedAt = Date.now();
    return st;
  }
  function pick() {                       // synchronous: called inside the Play tap
    let kind = 'mp3', url = S.mp3;
    if (st.forceLow && st.low) { kind = 'low'; url = S.low; }
    else if (st.hls && IOS && !st.noHls) { kind = 'hls'; url = S.hls; }
    else if (st.low && slowNet()) { kind = 'low'; url = S.low; }
    st.kind = kind;
    return {kind, url: kind === 'hls' ? url : url + (url.includes('?') ? '&' : '?') + 't=' + Date.now()};
  }
  function onError() { if (st.kind === 'hls') st.hls = false; else if (st.kind === 'low') st.low = false; }
  function onStall() {                    // real stall: hls -> low (or mp3), mp3 -> low. Returns true when it changed source
    if (st.kind === 'low') return false;
    if (st.low) { st.forceLow = true; return true; }
    if (st.kind === 'hls') { st.hls = false; return true; }
    return false;
  }
  window.ETB_STREAMS = {st, probe, pick, onError, onStall, get kind() { return st.kind; }};
  probe(); setInterval(() => { if (!document.hidden) probe(); }, 90000);
})();
