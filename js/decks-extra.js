/* Extra photoreal deck skins. Register with ETB_REGISTER_DECK so the lineup can grow
   without editing decks.js. Each skin keeps the same data-act hooks as the original four. */
(function () {
  const L = window.ETB_DECK_LIB; if (!L) return;
  const {btn, cv, brand, ICON, vizRow, vizOn, cyc, scroll, hhmm, resample, bootMask, volCol, volCap, volSeg, volDeck, volBoost, PRESETS, EQP} = L;

  const pioCol = st => (st.illum === 'blue' ? {ink: '#8fecff', hot: '#c4f3ff', dim: '#4fd2ff'} : {ink: '#ffc35a', hot: '#ffd27a', dim: '#ffb238'});

  /* ---------------------------------------------------------------- 5. PIONEER ET-C10PS — single DIN, blue/amber illumination */
  const pioneer = {
    id: 'pioneer', name: 'Pioneer', model: 'ET-C10PS', w: 1000, h: 300, cls: 'skin-pio',
    html() {
      return `<div class="plate pio">
        <i class="lip top"></i>
        <div class="pio-mark" style="left:22px;top:14px"><img src="assets/logo-96.webp" alt="" width="22" height="22"><b>LOWRIDE LIFE</b></div>
        ${btn('preset1', 24, 66, 62, 40, 'pio-k pill', '<em>DAB</em>', 'Preset 1: LIVE')}
        ${btn('preset6', 96, 66, 40, 40, 'pio-k rnd', '<em>TEL</em>', 'Preset 6: Socials')}
        <div class="pio-split" style="left:152px;top:16px;width:78px;height:92px">
          ${btn('mode', 0, 0, 78, 44, 'pio-k', '<em>BAND</em>', 'Next deck')}
          ${btn('illum', 0, 48, 78, 44, 'pio-k', '<em>DIM</em>', 'Blue / amber illumination')}
        </div>
        <div class="pio-split" style="left:238px;top:16px;width:78px;height:92px">
          ${btn('play', 0, 0, 78, 44, 'pio-k', `<span class="ico">${ICON.play}${ICON.pause}</span><em>SRC</em>`, 'Play / pause')}
          ${btn('mute', 0, 48, 78, 44, 'pio-k', '<em>OFF</em>', 'Mute')}
        </div>
        <div class="pio-slot" style="left:328px;top:18px;width:400px;height:90px">
          <div class="silk tiny" style="position:static;opacity:.8">ET-C10PS · MEDIA · USB / AUX</div>
          <i class="usb" aria-hidden="true"></i><i class="jack" aria-hidden="true"></i>
        </div>
        ${btn('dispprev', 740, 18, 110, 90, 'pio-k', '<em>◀◀</em>', 'Previous display mode')}
        ${btn('disp', 856, 18, 110, 90, 'pio-k', '<em>▶▶</em>', 'Display mode')}
        <div class="pio-knob" style="left:20px;top:128px;width:118px;height:118px">
          <i class="ring"></i><i class="cap"></i>
          ${btn('volup', 20, 6, 78, 52, 'pio-hit', '', 'Volume up')}
          ${btn('voldn', 20, 60, 78, 52, 'pio-hit', '', 'Volume down')}
        </div>
        <div class="silk" style="left:54px;top:250px;color:var(--pio)">VOL</div>
        ${[['1','preset1','LIVE','▲'],['2','preset2','SCHED','▼'],['3','preset3','VIDEO','S.R'],
           ['4','preset4','RECENT','▶'],['5','preset5','MAP','×'],['6','preset6','SOCIAL','♡']].map((p,i) => {
             const col = i % 3, row = Math.floor(i / 3);
             return btn(p[1], 154 + col * 78, 136 + row * 58, 70, 50, 'pio-pre', `<em>${p[0]}</em><small>${p[3]} ${p[2]}</small>`, 'Preset ' + p[0] + ': ' + p[2]);
           }).join('')}
        <i class="pio-rule" style="left:154px;top:252px;width:226px"></i>
        <div class="silk" style="left:188px;top:258px;color:var(--pio);letter-spacing:.2em">PRESET STATION</div>
        ${cv('main', 400, 130, 430, 112)}
        ${btn('disp', 844, 130, 122, 44, 'pio-k', '<em>DISP</em>', 'Display mode')}
        ${btn('preset4', 844, 180, 122, 44, 'pio-k', '<em>▲ LIST</em>', 'Recently played')}
        ${btn('mode', 844, 230, 122, 28, 'pio-k', '<em>EJECT</em>', 'Next deck')}
        ${vizRow(20, 272, 70, 20, 3, 'compact')}${vizRow(400, 272, 70, 20, 3, 'compact', 1)}
      </div>`;
    },
    draw(V, st, root) {
      if (vizOn(V, 'main', st, root, 430, 112)) return;
      const c = pioCol(st), v = V.main, W = 430, H = 112, t = st.t; v.begin(st.illum === 'blue' ? '#02080c' : '#0a0602');
      const ink = c.ink;
      v.seg(hhmm().replace(' ', ''), 10, 10, 28, ink, {lw: 2.0, ghost: 0.07});
      const sp = resample(st.spec, 16); v.bars(sp, resample(st.peaks, 16), 200, 10, 150, 28, {segs: 8, gap: 3, color: f => f > 0.75 ? '#ff5a3a' : ink});
      v.label('APP', 360, 12, 10, ink, 'left', st.playing ? 1 : 0.2);
      v.label('BASS', 392, 12, 10, ink, 'left', st.loud ? 1 : 0.2);
      v.label(st.live ? 'LIVE' : 'ST', 10, 50, 11, ink, 'left', 1);
      const mode = st.mode % 3;
      if (mode === 1) v.seg(hhmm(), 40, 54, 36, ink, {lw: 2.1});
      else if (mode === 2) v.seg(volDeck(st).replace('VOL ', 'VOL'), 40, 54, 32, volCol(ink, st), {lw: 2.0});
      else v.seg(scroll((cyc(st) || 'LOWRIDE LIFE RADIO'), 14, t), 28, 52, 34, ink, {lw: 2.05, ghost: 0.07});
      v.label(st.muted ? 'MUTE' : 'USB', 360, 96, 11, ink, 'left', st.muted ? 1 : 0.35);
      bootMask(v, st, W * v.s, H * v.s); v.end(0.95);
    }
  };

  /* ---------------------------------------------------------------- 6. CARROZZERIA DEH-990 + EQ-990 — green VFD over rainbow graphic EQ */
  const EQF = ['63', '160', '400', '1K', '2.5K', '6.3K', '16K'];
  const deh990 = {
    id: 'deh990', name: 'DEH-990', model: 'ET-990 / ET-990EQ', w: 1000, h: 592, cls: 'skin-deh', EQP,
    html() {
      const eqKeys = Object.keys(EQP);
      return `<div class="plate deh" style="height:286px">
          <i class="lip top"></i>
          <i class="deh-cas" style="left:20px;top:14px;width:220px"></i>
          <i class="deh-cas" style="left:700px;top:14px;width:270px"></i>
          ${brand(420, 8, 'ET-990', 'sm')}
          <div class="silk tiny" style="left:22px;top:42px">VOLUME</div>
          ${btn('voldn', 20, 52, 50, 32, 'gkey gvol', '<em>−</em>', 'Volume down')}
          ${btn('volup', 74, 52, 50, 32, 'gkey gvol', '<em>+</em>', 'Volume up')}
          ${btn('play', 20, 92, 104, 28, 'gkey lit', '<em>SOURCE</em>', 'Play / pause')}
          ${btn('mute', 20, 124, 50, 24, 'gkey', '<em>BAND</em>', 'Mute')}
          ${btn('disp', 74, 124, 50, 24, 'gkey', '<em>LOUD</em>', 'Display mode')}
          ${PRESETS.map((p, i) => btn('preset' + (i + 1), 20 + (i % 6) * 36, 156, 32, 28, 'gkey num', `<em>${i + 1}</em>`, 'Preset ' + (i + 1) + ': ' + p[0])).join('')}
          ${btn('dispprev', 140, 92, 70, 28, 'gkey', '<em>SEEK ◀</em>', 'Previous display mode')}
          ${btn('disp', 214, 92, 70, 28, 'gkey', '<em>TRACK ▶</em>', 'Display mode')}
          ${btn('mode', 140, 124, 144, 24, 'gkey', '<em>DECK / FUNC</em>', 'Next deck')}
          ${cv('main', 368, 48, 596, 150)}
          <div class="silk tiny" style="left:368px;top:202px;width:420px">MULTI-CD CONTROL · SUPER TUNER · GREEN VFD</div>
          ${btn('mode', 800, 218, 80, 32, 'gkey', '<em>OPEN</em>', 'Next deck')}
          ${btn('play', 888, 218, 80, 32, 'gkey lit', `<span class="ico">${ICON.play}${ICON.pause}</span>`, 'Play / pause')}
          ${(() => { const n = 5, bw = 74, bh = 22, gap = 10, areaL = 368, areaR = 792, rowW = n * bw + (n - 1) * gap, x0 = areaL + Math.round((areaR - areaL - rowW) / 2); return vizRow(x0, 218, bw, bh, gap, 'compact') + vizRow(x0, 250, bw, bh, gap, 'compact', 1); })()}
        </div>
        <div class="plate deheq" style="top:308px;height:284px">
          <i class="lip top"></i>
          <div class="silk tiny" style="left:150px;top:8px">LOWRIDE LIFE  ·  EXTRA CAR COMPONENT  ·  ET-990EQ</div>
          ${btn('eq:FLAT', 16, 28, 52, 28, 'gkey', '<em>EQ</em>', 'EQ FLAT')}
          ${btn('mute', 16, 62, 52, 28, 'gkey', '<em>FA</em>', 'Mute')}
          ${btn('eq:LOWRIDE', 16, 96, 52, 28, 'gkey', '<em>LOW</em>', 'EQ Lowride')}
          ${btn('illum', 16, 130, 52, 28, 'gkey', '<em>IL</em>', 'Illumination')}
          ${btn('play', 16, 168, 52, 36, 'gkey lit', '<em>PWR</em>', 'Play / pause')}
          ${cv('eq', 140, 28, 700, 200)}
          ${btn('disp', 854, 28, 124, 28, 'gkey', '<em>P.SCAN</em>', 'Display mode')}
          ${btn('preset5', 854, 64, 124, 28, 'gkey', '<em>SURROUND</em>', 'Listener map')}
          ${btn('volup', 854, 100, 124, 36, 'gkey gvol', '<em>LEVEL +</em>', 'Volume up')}
          ${btn('voldn', 854, 144, 124, 36, 'gkey gvol', '<em>LEVEL −</em>', 'Volume down')}
          <div class="silk tiny" style="left:140px;top:232px;width:700px">COMPUTER CONTROL GRAPHIC EQUALIZER</div>
          ${(() => { const n = eqKeys.length, bw = 88, bh = 24, gap = 14, areaL = 140, areaW = 700, rowW = n * bw + (n - 1) * gap, x0 = areaL + Math.round((areaW - rowW) / 2); return eqKeys.map((k, i) => btn('eq:' + k, x0 + i * (bw + gap), 252, bw, bh, 'gkey', `<em>${k === 'HIP HOP' ? 'HIPHOP' : k}</em>`, 'EQ ' + k)).join(''); })()}
          ${brand(854, 252, 'ET-990EQ', 'sm')}
        </div>`;
    },
    draw(V, st, root) {
      const green = '#5dff7a', amber = '#ffb84a';
      if (!vizOn(V, 'main', st, root, 596, 150) && V.main) {
        const v = V.main, t = st.t; v.begin('#001406');
        v.label('MANU', 12, 16, 11, green, 'left', st.live ? 0.2 : 1);
        v.label(st.live ? 'LIVE' : 'FM', 60, 16, 11, green);
        v.label(st.muted ? 'MUTE' : 'ST', 100, 16, 11, green, 'left', st.muted ? 1 : (st.playing ? 1 : 0.2));
        const mode = st.mode % 3;
        if (mode === 1) v.seg(hhmm(), 40, 40, 52, green, {lw: 2.4, ghost: 0.07});
        else if (mode === 2) v.seg(volSeg(st).padStart(4, ' '), 80, 40, 48, volCol(green, st), {lw: 2.3});
        else v.seg(scroll(cyc(st), 10, t), 16, 40, 44, green, {lw: 2.25, ghost: 0.07});
        // Live analyser spectrum on the main VFD (same st.spec as the other decks).
        const sp = resample(st.spec, 18), pk = resample(st.peaks, 18);
        v.bars(sp, pk, 16, 92, 564, 28, {segs: 8, gap: 3, color: f => f > 0.8 ? '#ff4a3a' : (f > 0.55 ? amber : green)});
        v.label(volDeck(st), 16, 136, 12, volCol(amber, st), 'left', 0.9);
        v.label(`${st.listeners} LISTENING`, 580, 136, 12, green, 'right', 0.85);
        bootMask(v, st, 596 * v.s, 150 * v.s); v.end(0.95);
      }
      // EQ window always shows the live graphic analyzer (never swapped for a pattern).
      if (V.eq) {
        if (window.ETB_VIZ) ETB_VIZ.keys(root, st);
        const e = V.eq; e.begin('#030406');
        const rain = f => f > 0.86 ? '#ff2a2a' : f > 0.7 ? '#ff8a14' : f > 0.52 ? '#ffe14a' : f > 0.32 ? '#5dff5a' : '#3ad0ff';
        const sp = resample(st.spec, 24), pk = resample(st.peaks, 24);
        e.bars(sp, pk, 16, 16, 668, 150, {segs: 18, gap: 5, color: rain});
        e.label('L', 16, 180, 11, '#5dff7a'); e.label('R', 40, 180, 11, '#5dff7a');
        e.label((st.eqPreset || 'FLAT') + '  EQ', 80, 180, 12, amber);
        e.label(st.real ? 'LIVE SPECTRUM' : 'SPECTRUM', 320, 180, 12, '#3ad0ff', 'left', 0.85);
        e.label(volCap(st) + ' ' + (st.muted ? 'MU' : volSeg(st)), 640, 180, 12, volCol('#5dff7a', st), 'right');
        bootMask(e, st, 700 * e.s, 200 * e.s); e.end(0.9);
      }
    }
  };

  /* ---------------------------------------------------------------- 7. ALPINE TDA-7570R — multicolour VFD cassette receiver */
  const alpine = {
    id: 'alpine', name: 'Alpine', model: 'ET-7570R', w: 1000, h: 280, cls: 'skin-alp',
    html() {
      return `<div class="plate alp">
        <i class="lip top"></i><i class="alp-end l"></i><i class="alp-end r"></i>
        <div class="alp-sub" style="left:36px;top:8px">ALL-MODE T4 AMPLIFIER  ·  MAX TUNE PRO</div>
        <div class="alp-gold" style="right:36px;top:6px">LOWRIDE LIFE</div>
        <div class="alp-sub" style="left:420px;top:8px">CASSETTE RECEIVER  ·  ET-7570R</div>
        ${btn('play', 28, 28, 86, 86, 'alp-src', `<span class="ico">${ICON.play}${ICON.pause}</span><em>SRC</em>`, 'Play / pause')}
        ${btn('disp', 122, 28, 70, 52, 'alp-grn', '<em>AF</em>', 'Display mode')}
        ${btn('mode', 28, 122, 86, 28, 'alp-mink', '<em>MODE</em>', 'Next deck')}
        ${btn('mute', 122, 86, 70, 28, 'alp-mink', '<em>LOUD</em>', 'Mute')}
        ${btn('preset1', 122, 122, 70, 28, 'alp-mink', '<em>T.INFO</em>', 'Preset 1: LIVE')}
        ${cv('main', 204, 28, 632, 168)}
        ${btn('volup', 848, 28, 58, 70, 'alp-grn', '<em>▲</em>', 'Volume up')}
        ${btn('voldn', 848, 104, 58, 70, 'alp-grn', '<em>▼</em>', 'Volume down')}
        <div class="silk tiny" style="left:848px;top:178px;width:58px">TUNE</div>
        ${btn('volup', 914, 28, 54, 70, 'alp-mink', '<em>UP</em>', 'Volume up')}
        ${btn('voldn', 914, 104, 54, 70, 'alp-mink', '<em>DN</em>', 'Volume down')}
        ${btn('mute', 204, 204, 70, 32, 'alp-mink', '<em>MUTE</em>', 'Mute')}
        ${btn('disp', 278, 204, 70, 32, 'alp-mink', '<em>DISP</em>', 'Display mode')}
        ${PRESETS.map((p, i) => btn('preset' + (i + 1), 360 + i * 80, 202, 74, 36, 'alp-fk', `<em>F${i + 1}</em><small>${p[0]}</small>`, 'Preset ' + (i + 1) + ': ' + p[0])).join('')}
        ${vizRow(204, 244, 74, 22, 3, 'compact')}${vizRow(598, 244, 74, 22, 3, 'compact', 1)}
      </div>`;
    },
    draw(V, st, root) {
      if (vizOn(V, 'main', st, root, 632, 168)) return;
      const v = V.main, W = 632, H = 168, t = st.t; v.begin('#02040c');
      const blue = '#3aa0ff', cyan = '#6ef0ff', green = '#6dff8a', amber = '#ffb84a', pink = '#ff4fa0', ice = '#e8f4ff';
      v.label('ST', 8, 16, 13, green, 'left', st.playing ? 1 : 0.15);
      v.arc(st.levelL, 86, 130, 58, 78, Math.PI * 1.05, Math.PI * 1.78, {n: 20, color: f => f > 0.82 ? pink : (f > 0.55 ? cyan : blue)});
      v.arc(st.levelR, 86, 130, 40, 54, Math.PI * 1.05, Math.PI * 1.78, {n: 16, color: f => f > 0.82 ? pink : (f > 0.55 ? cyan : blue)});
      v.label('T.INFO', 8, 148, 10, cyan, 'left', 0.7);
      v.label(st.live ? 'LIVE' : 'AUTO', 70, 16, 12, st.live ? pink : amber);
      const mode = st.mode % 3;
      if (mode === 0) v.seg(scroll(cyc(st), 10, t), 150, 36, 58, ice, {lw: 2.15, ghost: 0.07});
      else if (mode === 1) { v.seg(hhmm(), 170, 36, 64, ice, {lw: 2.2}); v.label('CLK', 430, 70, 14, amber); }
      else v.seg(scroll(volDeck(st) + '  ' + cyc(st), 10, t), 150, 36, 54, volCol(ice, st), {lw: 2.1});
      v.label('BBE', 150, 118, 11, cyan, 'left', st.loud ? 1 : 0.15);
      v.label('LOUD', 196, 118, 11, green, 'left', st.loud ? 1 : 0.15);
      v.label('AF', 250, 118, 11, green, 'left', 0.5);
      v.label(st.muted ? 'MUTE' : 'EON', 290, 118, 11, amber, 'left', st.muted ? 1 : 0.35);
      PRESETS.forEach((p, i) => v.label(`F${i + 1}`, 150 + i * 48, 148, 12, green, 'left', i === st.section ? 1 : 0.3));
      v.label(`${st.listeners} LISTENING`, 620, 16, 11, amber, 'right', 0.85);
      bootMask(v, st, W * v.s, H * v.s); v.end(0.95);
    }
  };

  /* ---------------------------------------------------------------- 8. CARROZZERIA FX-M88 — blue LCD multi-CD / DSP */
  const fxm88 = {
    id: 'fxm88', name: 'FX-M88', model: 'ET-M88', w: 1000, h: 540, cls: 'skin-fxm',
    html() {
      const left = [
        ['play', 'SOURCE', 0, 0, 84, 28],
        ['volup', '+', 0, 36, 40, 32],
        ['voldn', '−', 44, 36, 40, 32],
        ['disp', 'FUNC', 0, 76, 84, 24],
        ['mute', 'MUTE', 0, 106, 84, 24],
        ['dispprev', 'AUDIO', 0, 136, 84, 24],
        ['mode', 'DECK', 0, 166, 84, 24]
      ];
      return `<div class="plate fxm">
        <i class="lip top"></i>
        <div class="fx-mark" style="left:20px;top:14px"><img src="assets/logo-96.webp" alt="" width="22" height="22"><span><b>LOWRIDE LIFE</b><small>MULTI-CD  ·  ET-M88</small></span></div>
        <i class="fx-led" style="left:188px;top:22px"></i>
        ${left.map(b => btn(b[0], 20 + b[2], 56 + b[3], b[4], b[5], 'fxk' + (b[1] === '+' || b[1] === '−' ? ' plus' : ''), `<em>${b[1]}</em>`, b[1])).join('')}
        ${['SPACE','TYPE A','TYPE B','TYPE C','TYPE D'].map((t,i) => btn('viz'+(i+1), 20, 286+i*26, 84, 22, 'fxk compact vizk', `<em>${t}</em><i class="lamp"></i>`, 'Spectrum analyzer: '+t)).join('')}
        ${['CHROME','DOLPHIN','DUNGEON','PIPES','CANDY'].map((t,i) => btn('viz'+(i+6), 108, 286+i*26, 80, 22, 'fxk compact vizk', `<em>${t}</em><i class="lamp"></i>`, 'Spectrum analyzer: '+t)).join('')}
        <i class="fx-slot" style="left:210px;top:16px;width:560px"></i>
        ${cv('main', 210, 48, 560, 360)}
        ${btn('play', 210, 424, 100, 32, 'fx-soft', `<span class="ico">${ICON.play}${ICON.pause}</span><em>SRC</em>`, 'Play / pause')}
        ${btn('disp', 318, 424, 100, 32, 'fx-soft', '<em>AUDIO</em>', 'Display mode')}
        ${btn('dispprev', 426, 424, 100, 32, 'fx-soft', '<em>FUNC</em>', 'Previous display mode')}
        ${PRESETS.slice(0,4).map((p,i) => btn('preset'+(i+1), 534+i*60, 424, 54, 32, 'fx-soft', `<em>F${i+1}</em>`, 'Preset '+(i+1)+': '+p[0])).join('')}
        ${btn('preset5', 820, 56, 150, 36, 'fxk', '<em>COMPACT DISC</em>', 'Preset 5: Map')}
        ${btn('preset6', 820, 100, 150, 36, 'fxk', '<em>CHANGE DISC</em>', 'Preset 6: Socials')}
        ${btn('volup', 820, 148, 72, 44, 'fxk plus', '<em>+</em>', 'Volume up')}
        ${btn('voldn', 898, 148, 72, 44, 'fxk plus', '<em>−</em>', 'Volume down')}
        ${btn('disp', 820, 204, 150, 36, 'fxk', '<em>TRACK / DISP</em>', 'Display mode')}
        ${btn('mode', 820, 252, 150, 44, 'fxk', '<em>DECK SELECT</em>', 'Next deck')}
        ${btn('mute', 820, 308, 150, 36, 'fxk', '<em>TRAFFIC</em>', 'Mute')}
        ${brand(780, 480, 'ET-M88')}
        ${btn('preset3', 210, 468, 160, 28, 'fxk', '<em>VIDEO</em>', 'Videos')}
        ${btn('preset2', 380, 468, 160, 28, 'fxk', '<em>SCHEDULE</em>', 'Schedule')}
        ${btn('reconnect', 550, 468, 160, 28, 'fxk', '<em>RECONNECT</em>', 'Reconnect the stream')}
      </div>`;
    },
    draw(V, st, root) {
      if (vizOn(V, 'main', st, root, 560, 360)) return;
      const v = V.main, W = 560, H = 360, t = st.t; v.begin('#02101c', 0.55);
      const blue = '#4ec8ff', ice = '#9fe6ff', pale = '#d4f3ff';
      v.label(hhmm().trim(), 16, 22, 18, ice, 'left', 0.95);
      v.label(st.live ? 'LIVE' : 'CD  1', 110, 22, 14, pale, 'left', 0.85);
      v.seg(scroll(cyc(st), 16, t), 16, 44, 28, blue, {lw: 1.9, ghost: 0.06});
      // 3D sound-field oval, as on the FX-M88 LCD
      const x = v.x; x.save(); x.strokeStyle = blue; x.globalAlpha = 0.9; x.lineWidth = 1.6;
      const cx = 280, cy = 170;
      for (let r = 0; r < 5; r++) {
        x.beginPath(); x.ellipse(cx, cy, 210 - r * 28, 80 - r * 10, 0, 0, Math.PI * 2); x.stroke();
      }
      const lv = 0.35 + 0.55 * Math.max(st.levelL, st.levelR);
      x.fillStyle = ice; x.globalAlpha = 0.35 + 0.4 * lv;
      x.beginPath(); x.ellipse(cx, cy, 70 + lv * 80, 28 + lv * 30, 0, 0, Math.PI * 2); x.fill();
      x.restore();
      const sp = resample(st.spec, 20); v.bars(sp, resample(st.peaks, 20), 40, 250, 480, 70, {segs: 12, gap: 5, color: f => f > 0.75 ? '#ff7a3a' : blue});
      v.label('FUNC', 40, 340, 12, ice, 'left', 0.7);
      v.label('AUDIO', 120, 340, 12, ice, 'left', 0.7);
      v.label(st.eqPreset || 'FLAT', 220, 340, 12, pale);
      v.label(volDeck(st), 400, 340, 12, volCol(ice, st), 'right', 0.9);
      v.label(st.muted ? 'MUTE' : (st.playing ? 'PLAY' : 'STOP'), 16, 90, 12, st.muted ? '#ff8a3a' : ice, 'left', 1);
      bootMask(v, st, W * v.s, H * v.s); v.end(0.88);
    }
  };

  [pioneer, deh990, alpine, fxm88].forEach(d => window.ETB_REGISTER_DECK(d));
  // Homepage order: DEH-990 first (1/8, default for new visitors), then the rest in their existing order.
  const HOME_ORDER = ['deh990', 'touch', 'nightrider', 'multicd', 'stack', 'pioneer', 'alpine', 'fxm88'];
  window.ETB_DECKS.sort((a, b) => {
    const ia = HOME_ORDER.indexOf(a.id), ib = HOME_ORDER.indexOf(b.id);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
})();
