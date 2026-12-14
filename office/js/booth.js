// DJ booth console: drives the live Lowride Life Radio studio from the office.
// Same studio API as https://stream.lowrideliferadio.com/studio/ . The studio login session (an HttpOnly cookie
// the API sets) is the only credential: nothing secret lives in this file, and signed-out visitors get 401s.
const CFG = window.OFFICE_CONFIG || {};
const API = (CFG.studioApi || 'https://stream.lowrideliferadio.com').replace(/\/$/, '');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const clock = (ts) => ts ? new Date(ts * 1000).toLocaleTimeString('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' }) : '';
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const TYPES = [['', 'All'], ['music', 'Music'], ['jingle', 'Jingles'], ['promo', 'Promos'], ['id', 'IDs'], ['mix', 'Mixes'], ['interview', 'Talk']];
const SRC = { manual: 'QUEUED', remote: 'REMOTE', request: 'REQUEST', owner: 'QUEUED' };

const HTML = '<div class="bth-dim" data-act="close"></div>'
  + '<section class="bth" role="dialog" aria-modal="true" aria-label="DJ booth console">'
  + '<i class="screw tl"></i><i class="screw tr"></i><i class="screw bl"></i><i class="screw br"></i>'
  + '<header class="bth-head"><div class="plate"><b>DJ BOOTH</b><span>LOWRIDE LIFE RADIO</span></div>'
  + '<div class="lamps"><em class="lamp" data-lamp="air">AIR</em><em class="lamp" data-lamp="live">LIVE</em></div>'
  + '<button class="hw sm" data-act="signout" hidden>SIGN OUT</button><button class="hw sm sq" data-act="close" aria-label="Close the booth">&#10005;</button></header>'
  + '<div class="vfd"><div class="vfd-top"><span id="vSrc">STANDBY</span><span id="vLis"></span></div>'
  + '<div class="vfd-title" id="vTitle"><span>LOWRIDE LIFE RADIO</span></div><div class="vfd-sub" id="vSub">Sign in to take the board</div>'
  + '<div class="vfd-bar"><i id="vBar"></i></div><div class="vfd-time" id="vTime"></div></div>'
  + '<nav class="bth-tabs" role="tablist">'
  + '<button class="hw btab on" data-tab="air" role="tab">ON AIR</button><button class="hw btab" data-tab="lib" role="tab">LIBRARY</button>'
  + '<button class="hw btab" data-tab="drops" role="tab">DROPS</button><button class="hw btab" data-tab="mix" role="tab">MIX</button></nav>'
  + '<div class="bth-body bay">'
  // sign in
  + '<section data-view="login" hidden><form id="bLogin" class="login" autocomplete="on"><h3>STUDIO SIGN IN</h3><p class="hint">Same login as the studio. Your session stays in this browser; nothing is saved in the page.</p>'
  + '<label>ACCOUNT<input id="bUser" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" value="owner"></label>'
  + '<label>PASSWORD<input id="bPass" name="password" type="password" autocomplete="current-password" required></label>'
  + '<button class="hw gold wide" type="submit">SIGN IN</button><p class="bmsg" id="bMsg" role="alert"></p></form>'
  + '<form id="bTotp" class="login" hidden autocomplete="off"><h3>2-STEP CODE</h3><p class="hint">Enter the 6-digit code from your authenticator.</p>'
  + '<label>CODE<input id="bCode" inputmode="numeric" autocomplete="one-time-code" maxlength="8" pattern="[0-9]*"></label>'
  + '<button class="hw gold wide" type="submit">VERIFY</button><p class="bmsg" id="bMsg2" role="alert"></p></form></section>'
  // on air
  + '<section data-view="air" hidden><div class="sec"><h4>LINED UP <small id="qInfo"></small></h4><ol class="list" id="bQueue"></ol></div>'
  + '<div class="sec"><h4>AUTO DJ AFTER THAT <small>forecast</small></h4><ol class="list dim" id="bUp"></ol></div></section>'
  // library
  + '<section data-view="lib" hidden><div class="sec"><input id="bQ" class="search" type="search" placeholder="Search the station library" autocomplete="off" enterkeyhint="search">'
  + '<div class="chips" id="bChips">' + TYPES.map((t, i) => '<button class="chip' + (i ? '' : ' on') + '" data-type="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>'
  + '<ol class="list" id="bLib"></ol><p class="hint" id="bLibInfo"></p></div></section>'
  // drops
  + '<section data-view="drops" hidden><div class="sec"><h4>DROPS <small>plays right after this track</small></h4>'
  + '<div class="pads"><button class="pad" data-drop="jingle"><i></i><b>JINGLE</b><span>random</span></button><button class="pad" data-drop="id"><i></i><b>STATION ID</b><span>random</span></button><button class="pad" data-drop="promo"><i></i><b>PROMO</b><span>random</span></button></div></div>'
  + '<div class="sec"><h4>PICK A JINGLE</h4><input id="bJq" class="search" type="search" placeholder="Search jingles" autocomplete="off"><ol class="list" id="bJing"></ol></div>'
  + '<div class="sec"><h4>AIR AFTER THIS TRACK <small>crew talk break</small></h4><textarea id="bTopic" class="search" rows="2" maxlength="240" placeholder="Anything: a roast, a fake ad, a hot take. Blank = surprise me."></textarea>'
  + '<button class="hw gold wide" id="bAirAfter">AIR AFTER THIS TRACK</button><p class="hint" id="bAirNote"></p></div></section>'
  // mix
  + '<section data-view="mix" hidden><div class="sec"><h4>AIR STATUS</h4><div class="stat" id="bStat"></div></div>'
  + '<div class="sec"><h4>LIVE BED LEVEL <small id="bBedVal"></small></h4><div class="fader"><input id="bBed" type="range" min="-60" max="0" step="1" value="-18" aria-label="Music bed level under a live set"></div>'
  + '<p class="hint">How loud the AutoDJ bed sits under a live set. It only changes the air while someone is live.</p></div>'
  + '<div class="sec" id="bMon"><h4>BOOTH SPEAKERS <small>this office only</small></h4><div class="monitor"><button class="hw" id="bMonBtn">&#9654; LISTEN</button><div class="fader" id="bVolBox"><input id="bVol" type="range" min="0" max="100" step="1" value="100" aria-label="Booth speaker volume"></div></div></div></section>'
  + '</div><div class="bth-toast" id="bToast" role="status"></div></section>';

export class BoothConsole {
  constructor({ radio, onLog, onOpen, onClose } = {}) {
    this.R = radio; this.onLog = onLog || (() => { }); this.onOpen = onOpen || (() => { }); this.onClose = onClose || (() => { });
    this.me = null; this.st = null; this.stAt = 0; this.tab = 'air'; this.type = ''; this.poll = 0; this.tick = 0; this.busy = false; this.sonia = 0;
    const w = document.createElement('div'); w.id = 'booth'; w.className = 'bth-wrap'; w.hidden = true; w.innerHTML = HTML; document.body.appendChild(w); this.el = w;
    this.bind();
  }
  get isOpen() { return !this.el.hidden; }
  async api(path, { method = 'GET', json } = {}) {
    const h = {}; if (method !== 'GET') h['X-ETB'] = '1'; if (json !== undefined) h['Content-Type'] = 'application/json';
    let r; try { r = await fetch(API + path, { method, headers: h, credentials: 'include', cache: 'no-store', body: json === undefined ? undefined : JSON.stringify(json) }); }
    catch (e) { throw new Error('Cannot reach the station right now.'); }
    const isJson = (r.headers.get('content-type') || '').includes('json'); const j = isJson ? await r.json().catch(() => null) : null;
    if (r.status === 401 && !path.startsWith('/api/auth/login') && !path.startsWith('/api/auth/totp')) { this.me = null; this.showLogin(); throw new Error('Signed out. Sign in again.'); }
    if (!r.ok) throw new Error((j && (typeof j.detail === 'string' ? j.detail : '')) || (r.status === 429 ? 'Too many tries. Wait a bit.' : 'Error ' + r.status));
    return j;
  }
  toast(t, bad) { const e = $('#bToast', this.el); e.textContent = t; e.className = 'bth-toast on' + (bad ? ' bad' : ''); clearTimeout(this._tt); this._tt = setTimeout(() => e.className = 'bth-toast', 3400); }
  open() {
    if (this.isOpen) return; this.el.hidden = false; document.body.classList.add('booth-open'); this.onOpen(); this.onLog('Booth console opened.');
    $('#bUser', this.el).value = localStorage.getItem('llr.booth.user') || 'owner';
    this.start(); this.tick = setInterval(() => this.vfd(), 250); this.poll = setInterval(() => { if (!document.hidden && this.me) this.refresh().catch(() => { }); }, 6000);
    this._vis = () => { if (!document.hidden && this.isOpen && this.me) this.refresh().catch(() => { }); }; document.addEventListener('visibilitychange', this._vis);
  }
  close() { if (!this.isOpen) return; this.el.hidden = true; document.body.classList.remove('booth-open'); clearInterval(this.tick); clearInterval(this.poll); clearTimeout(this.sonia); document.removeEventListener('visibilitychange', this._vis); this.onClose(); }
  async start() {
    try { this.me = await this.api('/api/auth/me'); } catch (e) { if (!this.me) return; }
    this.sub('signout').hidden = false; this.show(this.tab); this.refresh().catch(e => this.toast(e.message, true)); this.checkQuick();
  }
  sub(a) { return $('[data-act="' + a + '"]', this.el); }
  showLogin() {
    $$('[data-view]', this.el).forEach(s => s.hidden = s.dataset.view !== 'login'); this.sub('signout').hidden = true; $('#bLogin', this.el).hidden = false; $('#bTotp', this.el).hidden = true;
    $$('.btab', this.el).forEach(b => b.disabled = true); $('#vSrc', this.el).textContent = 'LOCKED'; $('#vSub', this.el).textContent = 'Sign in to take the board'; $('#vTime', this.el).textContent = ''; $('#vBar', this.el).style.width = '0'; this.st = null;
    this.lamp('air', false); this.lamp('live', false);
  }
  show(tab) {
    this.tab = tab; $$('.btab', this.el).forEach(b => { b.disabled = !this.me; b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-selected', b.dataset.tab === tab); });
    $$('[data-view]', this.el).forEach(s => s.hidden = s.dataset.view !== (this.me ? tab : 'login'));
    if (!this.me) return; if (tab === 'lib') this.loadLib(); if (tab === 'drops') this.loadJingles(); if (tab === 'mix') this.loadMix();
  }
  lamp(k, on, warn) { const l = $('[data-lamp="' + k + '"]', this.el); l.classList.toggle('on', !!on && !warn); l.classList.toggle('warn', !!on && !!warn); }
  async refresh() {
    if (this.busy) return; this.busy = true;
    try { const [st, up] = await Promise.all([this.api('/api/remote/state'), this.api('/api/air/upcoming').catch(() => null)]); this.st = st; this.up = up || this.up; this.stAt = Date.now() / 1000; this.render(); } finally { this.busy = false; }
  }
  soon() { clearTimeout(this._soon); this._soon = setTimeout(() => this.refresh().catch(() => { }), 350); }
  marquee(el, text) {
    if (el.dataset.t === text) return; el.dataset.t = text; el.classList.remove('scroll'); el.innerHTML = '<span></span>'; const s = el.firstChild; s.textContent = text;
    requestAnimationFrame(() => { if (s.scrollWidth > el.clientWidth + 2) { s.textContent = text + '      ' + text + '      '; s.style.animationDuration = Math.max(9, text.length * 0.34) + 's'; el.classList.add('scroll'); } });
  }
  vfd() {
    const st = this.st; if (!st) return; const n = (st.now && st.now.now) || {}; const air = st.air || {};
    const d = n.duration || 0, el = (n.elapsed || 0) + (Date.now() / 1000 - this.stAt); const left = Math.max(0, d - el);
    $('#vBar', this.el).style.width = d ? Math.min(100, el / d * 100) + '%' : '0'; $('#vTime', this.el).textContent = d ? mmss(Math.min(el, d)) + ' / ' + mmss(d) + '  -' + mmss(left) : (st.now && st.now.live ? 'LIVE' : '');
  }
  render() {
    const st = this.st, n = (st.now && st.now.now) || {}, air = st.air || {}; const live = !!(st.now && st.now.live);
    $('#vSrc', this.el).textContent = air.mode === 'off' ? 'OFF AIR' : live ? 'LIVE' : st.show ? 'SHOW \u00b7 ' + String(st.show.name || '').toUpperCase() : 'AUTO DJ' + (air.mode === 'safe' ? ' \u00b7 SAFE' : '');
    $('#vLis', this.el).textContent = (st.listeners ? st.listeners.current : 0) + ' LISTENING';
    this.marquee($('#vTitle', this.el), (n.title || 'LOWRIDE LIFE RADIO').toUpperCase()); $('#vSub', this.el).textContent = n.artist || (live ? 'Live on the board' : '');
    this.lamp('air', air.mode !== 'off' && air.liquidsoap && air.icecast, air.mode === 'safe'); this.lamp('live', air.live_connected); this.vfd();
    const U = this.up || { upcoming: [], forecast: [] }; const rows = U.upcoming || []; const nq = rows.length; $('#qInfo', this.el).textContent = nq ? nq + ' LINED UP' : 'EMPTY';
    const kind = (r) => r.type && r.type !== 'music' ? esc(String(r.type).toUpperCase()) + ' · ' : '';
    $('#bQueue', this.el).innerHTML = nq ? rows.map((r, i) => { const dbq = r.qid != null; const first = !(st.queue || []).length || (st.queue || [])[0].id === r.qid;
      return '<li' + (dbq ? ' data-qid="' + r.qid + '"' : ' class="locked"') + ' data-tid="' + r.track_id + '"><span class="idx">' + (i + 1) + '</span><div class="t"><b>' + esc(r.title) + '</b><span>' + esc(r.artist || '') + (r.artist ? ' · ' : '') + kind(r) + esc(r.source_label || '') + ' · ' + clock(r.eta) + '</span></div>'
        + (dbq ? '<button class="hw ic" data-q="up" aria-label="Move up"' + (first ? ' disabled' : '') + '>&#9650;</button><button class="hw ic" data-q="del" aria-label="Remove from queue">&#10005;</button>' : '<span class="lock" title="Already loaded in the air chain">LOADED</span>') + '</li>'; }).join('')
      : '<li class="empty">Nothing lined up. The AutoDJ picks what is next. Add songs from LIBRARY.</li>';
    $('#bUp', this.el).innerHTML = (U.forecast || []).slice(0, 8).map(r => '<li data-tid="' + r.track_id + '"><span class="idx">&middot;</span><div class="t"><b>' + esc(r.title) + '</b><span>' + esc(r.artist || '') + (r.artist ? ' · ' : '') + kind(r) + '~' + clock(r.eta) + '</span></div><button class="hw ic" data-u="' + r.track_id + '" aria-label="Lock into the queue">+</button></li>').join('');
    if (this.tab === 'mix') this.renderStat();
  }
  renderStat() {
    const st = this.st; if (!st) return; const a = st.air || {}; const L = st.listeners || {}; const cell = (k, v, on) => '<div class="cell"><i class="lamp' + (on === true ? ' on' : on === 'warn' ? ' warn' : '') + '"></i><span>' + k + '</span><b>' + esc(v) + '</b></div>';
    $('#bStat', this.el).innerHTML = cell('MODE', a.mode === 'normal' ? 'AutoDJ' : String(a.mode || '').toUpperCase(), a.mode === 'normal' ? true : 'warn') + cell('LIVE INPUT', a.live_connected ? 'Connected' : 'None', !!a.live_connected)
      + cell('AIR CHAIN', a.liquidsoap ? 'OK' : 'CHECK', !!a.liquidsoap) + cell('ICECAST', a.icecast ? 'OK' : 'CHECK', !!a.icecast)
      + cell('LISTENERS', (L.current ?? 0) + ' now \u00b7 ' + (L.peak_today ?? 0) + ' peak today', true) + cell('SCHEDULE', st.show ? st.show.name : 'Open rotation', true);
  }
  async loadMix() {
    this.renderStat(); const mon = $('#bMon', this.el); this.syncMon(); $('#bVolBox', this.el).hidden = isIOS;
    try { const b = await this.api('/api/dj/bed'); const bed = $('#bBed', this.el); const live = !!b.live_connected; bed.disabled = !live;
      if (typeof b.bed_db === 'number') bed.value = Math.round(b.bed_db); $('#bBedVal', this.el).textContent = live ? bed.value + ' dB' : 'no live set'; } catch (e) { if (this.me) this.toast(e.message, true); }
  }
  syncMon() { const R = this.R; if (!R) return; $('#bMonBtn', this.el).innerHTML = R.wantPlay ? '&#9632; MUTE BOOTH' : '&#9654; LISTEN'; $('#bVol', this.el).value = Math.round((R.audio.volume ?? 1) * 100); }
  async loadLib() {
    const q = $('#bQ', this.el).value.trim(); const seq = this._ls = (this._ls || 0) + 1;
    try { const rows = await this.api('/api/library?limit=30&q=' + encodeURIComponent(q) + (this.type ? '&type=' + this.type : '')); if (seq !== this._ls) return;
      const now = Date.now() / 1000;
      $('#bLib', this.el).innerHTML = rows.length ? rows.map(t => '<li data-tid="' + t.id + '"><div class="t"><b>' + esc(t.title) + (now - (t.added_at || 0) < 172800 ? ' <em class="new">NEW</em>' : '') + '</b><span>' + esc(t.artist || '') + ' \u00b7 ' + esc(String(t.type || '').toUpperCase()) + ' \u00b7 ' + mmss(t.duration) + '</span></div>'
        + '<button class="hw ic w" data-a="next">NEXT</button><button class="hw ic w" data-a="end">END</button></li>').join('') : '<li class="empty">Nothing found.</li>';
      $('#bLibInfo', this.el).textContent = q ? '' : 'Newest first. NEXT plays after this track. END goes to the back of the queue.'; } catch (e) { if (this.me) this.toast(e.message, true); }
  }
  async loadJingles() {
    const q = $('#bJq', this.el).value.trim(); const seq = this._js = (this._js || 0) + 1;
    try { const rows = await this.api('/api/library?limit=40&type=jingle&q=' + encodeURIComponent(q)); if (seq !== this._js) return;
      $('#bJing', this.el).innerHTML = rows.length ? rows.map(t => '<li data-tid="' + t.id + '"><div class="t"><b>' + esc(t.title) + '</b><span>' + esc(t.artist || t.category || 'Jingle') + ' \u00b7 ' + mmss(t.duration) + '</span></div><button class="hw ic w" data-j="next">NEXT</button></li>').join('') : '<li class="empty">No jingles found.</li>'; } catch (e) { if (this.me) this.toast(e.message, true); }
  }
  async checkQuick() { try { const s = await this.api('/api/sonia/quick-segment/status'); if (s && s.state === 'building') this.pollQuick(); } catch (e) { } }
  async pollQuick() {
    clearTimeout(this.sonia); const note = $('#bAirNote', this.el), btn = $('#bAirAfter', this.el); btn.disabled = true; let i = 0;
    const loop = async () => {
      if (!this.isOpen || !this.me) { btn.disabled = false; return; }
      try { const s = await this.api('/api/sonia/quick-segment/status'); const host = s.host || 'Mimi';
        if (s.state === 'building') { note.textContent = host + ' is on it: ' + (s.stage || 'working') + '… ' + Math.round(s.elapsed || 0) + 's' + (s.remaining != null ? ' \u00b7 on air in ' + mmss(s.remaining) : ''); }
        else if (s.state === 'done') { const r = s.result || {}; note.textContent = 'Queued "' + (r.title || 'the bit') + '". ' + (r.airs_in != null ? 'Airs in ' + mmss(r.airs_in) + '.' : 'Airs at the end of this track.'); btn.disabled = false; this.soon(); return; }
        else if (s.state === 'failed') { note.textContent = 'Could not build it: ' + ((s.result && s.result.why) || 'try again'); btn.disabled = false; return; }
        else { btn.disabled = false; return; }
      } catch (e) { note.textContent = e.message; btn.disabled = false; return; }
      if (++i < 200) this.sonia = setTimeout(loop, 1800); else btn.disabled = false;
    }; loop();
  }
  async act(fn, okMsg) { try { const r = await fn(); if (okMsg) this.toast(typeof okMsg === 'function' ? okMsg(r) : okMsg); this.soon(); return r; } catch (e) { this.toast(e.message, true); } }
  bind() {
    const el = this.el;
    el.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-act]'); if (a) { if (a.dataset.act === 'close') this.close(); else if (a.dataset.act === 'signout') { try { await this.api('/api/auth/logout', { method: 'POST', json: {} }); } catch (_) { } this.me = null; this.showLogin(); this.toast('Signed out.'); } return; }
      const tab = e.target.closest('[data-tab]'); if (tab && !tab.disabled) { this.show(tab.dataset.tab); return; }
      const qb = e.target.closest('[data-q]'); if (qb) { const li = qb.closest('li'), id = +li.dataset.qid; if (qb.dataset.q === 'del') { await this.act(() => this.api('/api/queue/' + id, { method: 'DELETE' }), 'Removed from the queue.'); }
        else { const ids = [...$$('#bQueue li[data-qid]', el)].map(x => +x.dataset.qid); const i = ids.indexOf(id); if (i > 0) { [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; await this.act(() => this.api('/api/queue/order', { method: 'PUT', json: { order: ids } }), 'Moved up.'); } } return; }
      const ub = e.target.closest('[data-u]'); if (ub) { await this.act(() => this.api('/api/queue', { method: 'POST', json: { track_id: +ub.dataset.u } }), 'Locked into the queue.'); return; }
      const lb = e.target.closest('[data-a]'); if (lb) { const li = lb.closest('li'), id = +li.dataset.tid, next = lb.dataset.a === 'next', title = li.querySelector('b').firstChild.textContent;
        lb.disabled = true; await this.act(() => this.api('/api/queue', { method: 'POST', json: { track_id: id, position: next ? 0 : null } }), (next ? 'Plays next: ' : 'Added to the end: ') + title); lb.disabled = false; this.onLog((next ? 'Queued next from the booth: ' : 'Queued at the end from the booth: ') + title); return; }
      const jb = e.target.closest('[data-j]'); if (jb) { const li = jb.closest('li'), id = +li.dataset.tid; await this.act(() => this.api('/api/remote/jingle', { method: 'POST', json: { type: 'jingle', track_id: id, now: false } }), r => 'Jingle plays next: ' + (r.track && r.track.title || '')); return; }
      const pad = e.target.closest('[data-drop]'); if (pad) { pad.classList.add('hit'); setTimeout(() => pad.classList.remove('hit'), 350); const type = pad.dataset.drop; await this.act(() => this.api('/api/remote/jingle', { method: 'POST', json: { type, now: false } }), r => (r.track && r.track.title || type) + ' plays next.'); return; }
      const ch = e.target.closest('[data-type]'); if (ch) { this.type = ch.dataset.type; $$('.chip', el).forEach(c => c.classList.toggle('on', c === ch)); this.loadLib(); return; }
      if (e.target.closest('#bAirAfter')) { const t = $('#bTopic', el).value.trim(); const n = $('#bAirNote', el); n.textContent = 'Starting…';
        try { await this.api('/api/sonia/quick-segment', { method: 'POST', json: { topic: t } }); $('#bTopic', el).value = ''; this.onLog('Booth asked the crew for a talk break after this track.'); this.pollQuick(); } catch (err) { n.textContent = err.message; } return; }
      if (e.target.closest('#bMonBtn') && this.R) { this.R.toggle(); setTimeout(() => this.syncMon(), 250); }
    });
    let lt = 0; $('#bQ', el).addEventListener('input', () => { clearTimeout(lt); lt = setTimeout(() => this.loadLib(), 280); });
    let jt = 0; $('#bJq', el).addEventListener('input', () => { clearTimeout(jt); jt = setTimeout(() => this.loadJingles(), 280); });
    $('#bBed', el).addEventListener('input', (e) => { $('#bBedVal', el).textContent = e.target.value + ' dB'; });
    $('#bBed', el).addEventListener('change', (e) => this.act(() => this.api('/api/dj/bed', { method: 'POST', json: { db: +e.target.value } }), 'Live bed set to ' + e.target.value + ' dB.'));
    $('#bVol', el).addEventListener('input', (e) => { if (this.R) this.R.audio.volume = +e.target.value / 100; });
    $('#bLogin', el).addEventListener('submit', async (e) => { e.preventDefault(); const msg = $('#bMsg', el); msg.textContent = '';
      try { const u = $('#bUser', el).value.trim(); const r = await this.api('/api/auth/login', { method: 'POST', json: { username: u, password: $('#bPass', el).value } }); $('#bPass', el).value = ''; localStorage.setItem('llr.booth.user', u);
        if (r.next === '2fa') { if ((r.methods || []).includes('totp')) { $('#bLogin', el).hidden = true; $('#bTotp', el).hidden = false; $('#bCode', el).focus(); } else msg.textContent = 'This account uses a passkey. Sign in once at the studio, then reopen the booth.'; }
        else { this.onLog('Signed in to the booth as ' + r.user + '.'); this.start(); } } catch (err) { msg.textContent = err.message === 'sign-in failed' ? 'Wrong account or password.' : err.message; } });
    $('#bTotp', el).addEventListener('submit', async (e) => { e.preventDefault(); const msg = $('#bMsg2', el); msg.textContent = '';
      try { await this.api('/api/auth/totp', { method: 'POST', json: { code: $('#bCode', el).value.trim() } }); $('#bCode', el).value = ''; this.start(); } catch (err) { msg.textContent = 'Code not accepted. Try the next one.'; $('#bCode', el).value = ''; } });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen) this.close(); });
  }
}
