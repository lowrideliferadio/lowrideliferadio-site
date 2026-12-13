// Procedural textures (canvas-generated, no external assets). All original.
import * as THREE from 'three';

const R = (() => { let s = 1337; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export const rand = R;

function cv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

function tex(c, { srgb = true, repeat = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

function speckle(g, w, h, n, colors, size = 1) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(R() * colors.length) | 0];
    g.fillRect(R() * w, R() * h, size, size);
  }
}

// height canvas -> tangent space normal map
function normalFromHeight(hc, strength = 2) {
  const w = hc.width, h = hc.height;
  const src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const [c, g] = cv(w, h); const out = g.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    out.data[i] = (-dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255;
    out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0); return tex(c, { srgb: false });
}

export function carpet(base = '#5d6a78', fleck = ['#4b5866', '#6c7988', '#55606d', '#7a8592']) {
  const S = 256; const [c, g] = cv(S); const [hc, hg] = cv(S);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  speckle(g, S, S, 9000, fleck, 1.4);
  // loop-pile rows
  g.globalAlpha = 0.08; g.fillStyle = '#000';
  for (let y = 0; y < S; y += 4) g.fillRect(0, y, S, 1);
  g.globalAlpha = 1;
  // tile seam + slight per-tile tone (4 tiles per texture)
  for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
    g.fillStyle = (tx + ty) % 2 ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.02)';
    g.fillRect(tx * 128, ty * 128, 128, 128);
  }
  g.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i <= 2; i++) { g.fillRect(i * 128 - 1, 0, 1, S); g.fillRect(0, i * 128 - 1, S, 1); }
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S); speckle(hg, S, S, 12000, ['#606060', '#a0a0a0', '#909090'], 1.5);
  hg.fillStyle = '#404040'; for (let i = 0; i <= 2; i++) { hg.fillRect(i * 128 - 1, 0, 2, S); hg.fillRect(0, i * 128 - 1, S, 2); }
  return { map: tex(c), normalMap: normalFromHeight(hc, 1.6) };
}

export function ceilingTile() {
  const S = 256; const [c, g] = cv(S);
  g.fillStyle = '#e9e6dc'; g.fillRect(0, 0, S, S);
  speckle(g, S, S, 5000, ['#d6d2c6', '#cfcabe', '#f3f1ea', '#bdb8aa'], 1.6);
  g.fillStyle = '#b9b7b0'; g.fillRect(0, 0, S, 5); g.fillRect(0, 0, 5, S);
  // water stain, because every office has one
  const rg = g.createRadialGradient(170, 90, 4, 170, 90, 40); rg.addColorStop(0, 'rgba(160,130,70,0.0)'); rg.addColorStop(0.8, 'rgba(160,130,70,0.18)'); rg.addColorStop(1, 'rgba(160,130,70,0)');
  g.fillStyle = rg; g.fillRect(120, 40, 100, 100);
  return { map: tex(c) };
}

export function wood(base = '#8a5a35', dark = '#5e3a20') {
  const W = 256, H = 256; const [c, g] = cv(W, H);
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    const y = R() * H; g.strokeStyle = R() > 0.5 ? dark : '#a06a42'; g.globalAlpha = 0.12 + R() * 0.2; g.lineWidth = 0.6 + R() * 1.8;
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 3 + (R() - 0.5) * 2); g.stroke();
  }
  g.globalAlpha = 1; return { map: tex(c) };
}

export function laminate(base = '#cfc6b4') {
  const S = 128; const [c, g] = cv(S); g.fillStyle = base; g.fillRect(0, 0, S, S);
  speckle(g, S, S, 2500, ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.08)'], 1); return { map: tex(c) };
}

export function wallPaint(base = '#d8d0bd') {
  const S = 256; const [c, g] = cv(S); g.fillStyle = base; g.fillRect(0, 0, S, S);
  speckle(g, S, S, 14000, ['rgba(0,0,0,0.035)', 'rgba(255,255,255,0.05)'], 2);
  return { map: tex(c) };
}

export function fabric(base = '#6f7d8c') {
  const S = 128; const [c, g] = cv(S); const [hc, hg] = cv(S);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) {
    const v = ((x + y) / 2) % 2 ? 0.06 : -0.06;
    g.fillStyle = v > 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'; g.fillRect(x, y, 2, 2);
    hg.fillStyle = v > 0 ? '#9a9a9a' : '#666'; hg.fillRect(x, y, 2, 2);
  }
  speckle(g, S, S, 1500, ['rgba(0,0,0,0.08)', 'rgba(255,255,255,0.06)'], 1);
  return { map: tex(c), normalMap: normalFromHeight(hc, 1.2) };
}

export function linoleum() {
  const S = 256; const [c, g] = cv(S);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = (x + y) % 2 ? '#d9d4c4' : '#a8a291'; g.fillRect(x * 64, y * 64, 64, 64);
  }
  speckle(g, S, S, 6000, ['rgba(0,0,0,0.06)', 'rgba(255,255,255,0.08)', 'rgba(90,80,60,0.08)'], 1.5);
  g.strokeStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i <= 4; i++) { g.strokeRect(i * 64, -1, 0.1, S + 2); g.strokeRect(-1, i * 64, S + 2, 0.1); }
  return { map: tex(c) };
}

export function foam() {
  const S = 128; const [c, g] = cv(S); const [hc, hg] = cv(S);
  const n = 4, cs = S / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    // pyramid wedge: height peaks at cell centre, alternate orientation
    for (let py = 0; py < cs; py++) for (let px = 0; px < cs; px++) {
      const ux = px / cs - 0.5, uy = py / cs - 0.5;
      const hgt = 1 - 2 * Math.max(Math.abs(ux), Math.abs(uy));
      const v = Math.floor(70 + hgt * 160);
      hg.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; hg.fillRect(x * cs + px, y * cs + py, 1, 1);
      const sh = Math.floor(18 + hgt * 30 + (ux > Math.abs(uy) ? 6 : 0));
      g.fillStyle = 'rgb(' + sh + ',' + (sh + 2) + ',' + (sh + 6) + ')'; g.fillRect(x * cs + px, y * cs + py, 1, 1);
    }
  }
  return { map: tex(c), normalMap: normalFromHeight(hc, 3) };
}

export function brushed(base = '#9aa0a6') {
  const S = 128; const [c, g] = cv(S); g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 400; i++) { g.fillStyle = R() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)'; g.fillRect(0, R() * S, S, 1); }
  return { map: tex(c) };
}

export function blinds() {
  // alpha-tested slats: casts striped sun shadows through the windows
  const [c, g] = cv(16, 64); g.clearRect(0, 0, 16, 64);
  for (let y = 0; y < 64; y += 8) { g.fillStyle = '#eeeae0'; g.fillRect(0, y, 16, 5); g.fillStyle = '#c9c4b8'; g.fillRect(0, y + 4, 16, 1); }
  const t = tex(c); t.magFilter = THREE.NearestFilter; return { map: t };
}

export function screen(kind, extra = {}) {
  const W = 256, H = 160; const [c, g] = cv(W, H);
  const bg = { sheet: '#f4f6f8', mail: '#eef2f7', code: '#141821', cross: '#f7f3e8', sol: '#0f6b35', chart: '#ffffff', pink: '#fde7f1', beet: '#f1f5ea', dash: '#0e1420', cat: '#fff7ee' }[kind] || '#202838';
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const bar = (col) => { g.fillStyle = col; g.fillRect(0, 0, W, 14); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(6, 4, 30, 6); };
  if (kind === 'sheet') {
    bar('#1f7244'); g.strokeStyle = '#c9d1d9'; g.lineWidth = 1;
    for (let y = 22; y < H; y += 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    for (let x = 20; x < W; x += 34) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x, H); g.stroke(); }
    g.fillStyle = '#334'; for (let y = 24; y < H; y += 10) for (let x = 24; x < W; x += 34) if (R() > 0.25) g.fillRect(x, y + 2, 8 + R() * 20, 4);
  } else if (kind === 'mail') {
    bar('#2f5fb3'); for (let y = 22; y < H; y += 14) { g.fillStyle = y < 50 ? '#2a3a55' : '#7c8798'; g.fillRect(8, y, 60, 5); g.fillRect(76, y, 120 + R() * 50, 5); }
  } else if (kind === 'code' || kind === 'dash') {
    const cols = ['#7ee787', '#79c0ff', '#ffa657', '#d2a8ff', '#8b949e'];
    for (let y = 8; y < H; y += 9) { let x = 8 + ((R() * 4) | 0) * 10; while (x < W - 30 && R() > 0.15) { g.fillStyle = cols[(R() * cols.length) | 0]; const w = 10 + R() * 40; g.fillRect(x, y, w, 4); x += w + 6; } }
    if (kind === 'dash') { g.fillStyle = '#ff4d6d'; g.fillRect(W - 70, 10, 60, 30); g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.fillText('LIVE', W - 56, 30); }
  } else if (kind === 'cross') {
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) { g.fillStyle = R() > 0.8 ? '#111' : '#fff'; g.fillRect(20 + x * 14, 10 + y * 14, 13, 13); }
    g.fillStyle = '#555'; for (let y = 14; y < 150; y += 9) g.fillRect(170, y, 60 + R() * 20, 3);
  } else if (kind === 'sol') {
    for (let i = 0; i < 7; i++) for (let j = 0; j <= i % 4; j++) { g.fillStyle = '#fff'; g.fillRect(10 + i * 34, 40 + j * 14, 26, 36); g.fillStyle = R() > 0.5 ? '#c22' : '#111'; g.fillRect(13 + i * 34, 43 + j * 14, 6, 6); }
  } else if (kind === 'chart') {
    bar('#444'); g.strokeStyle = '#2b7bd6'; g.lineWidth = 3; g.beginPath(); let y = 130; g.moveTo(10, y);
    for (let x = 10; x < W; x += 20) { y = Math.max(30, Math.min(150, y - 12 + R() * 16)); g.lineTo(x, y); } g.stroke();
    g.fillStyle = '#f2b134'; for (let x = 20; x < W; x += 30) { const h = 20 + R() * 60; g.fillRect(x, 150 - h, 14, h); }
  } else if (kind === 'beet') {
    bar('#6b2a45'); g.fillStyle = '#6b2a45'; g.font = 'bold 16px sans-serif'; g.fillText('BEET YIELD Q4', 12, 38);
    for (let i = 0; i < 6; i++) { const h = 20 + i * 15; g.fillStyle = '#8c1f45'; g.fillRect(16 + i * 38, 150 - h, 24, h); }
  } else if (kind === 'cat') {
    g.fillStyle = '#c9925a'; for (let i = 0; i < 6; i++) { const x = 30 + (i % 3) * 80, y = 45 + ((i / 3) | 0) * 70; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 20, y - 10); g.lineTo(x - 14, y - 32); g.lineTo(x - 4, y - 20); g.moveTo(x + 20, y - 10); g.lineTo(x + 14, y - 32); g.lineTo(x + 4, y - 20); g.fill(); }
  } else if (kind === 'pink') {
    bar('#e05297'); g.fillStyle = '#e05297'; g.font = 'bold 14px sans-serif'; g.fillText('celeb news!!!', 12, 40); for (let y = 52; y < H; y += 12) { g.fillStyle = '#c47'; g.fillRect(12, y, 150 + R() * 70, 5); }
  }
  // screen glare
  const lg = g.createLinearGradient(0, 0, W, H); lg.addColorStop(0, 'rgba(255,255,255,0.10)'); lg.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
  return tex(c, { repeat: false });
}

// Wrapped text helper for posters and boards
function wrap(g, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }
  if (line) g.fillText(line, x, y); return y + lh;
}

export function poster({ title, body = '', bg = '#1b2a44', fg = '#f4e9c9', accent = '#e3b23c', w = 256, h = 340, img = null, font = 'Georgia, serif' }) {
  const [c, g] = cv(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = accent; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
  const t = tex(c, { repeat: false });
  const draw = (im) => {
    if (im) { const s = Math.min((w - 40) / im.width, (h * 0.5) / im.height); g.drawImage(im, (w - im.width * s) / 2, 26, im.width * s, im.height * s); }
    g.fillStyle = accent; g.font = 'bold 26px ' + font; g.textAlign = 'center';
    let y = im ? h * 0.62 : 70; y = wrap(g, title, w / 2, y, w - 40, 30);
    g.fillStyle = fg; g.font = 'italic 16px ' + font; wrap(g, body, w / 2, y + 6, w - 44, 20);
    t.needsUpdate = true;
  };
  if (img) { const im = new Image(); im.onload = () => draw(im); im.onerror = () => draw(null); im.src = img; } else draw(null);
  return t;
}

export function whiteboard(lines) {
  const W = 512, H = 256; const [c, g] = cv(W, H); g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(120,130,150,0.08)'; for (let i = 0; i < 6; i++) g.fillRect(R() * W, R() * H, 90, 30); // ghosting from old markers
  let y = 34; g.textAlign = 'left';
  lines.forEach(([txt, col, size]) => { g.fillStyle = col || '#1d3f8f'; g.font = (size || 22) + 'px "Marker Felt","Comic Sans MS",cursive'; g.fillText(txt, 20, y); y += (size || 22) + 10; });
  return tex(c, { repeat: false });
}

export function label(text, { w = 256, h = 64, bg = '#ffffff', fg = '#111', font = 'bold 30px sans-serif' } = {}) {
  const [c, g] = cv(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 2); return tex(c, { repeat: false });
}

export function mugTex(text) {
  const [c, g] = cv(256, 96); g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, 256, 96);
  g.fillStyle = '#111'; g.font = 'bold 20px Georgia, serif'; g.textAlign = 'center'; g.fillText(text, 96, 44); g.font = 'bold 16px Georgia, serif'; g.fillText('\u2605 \u2605 \u2605', 96, 70);
  return tex(c, { repeat: false });
}

export function boothScreen() {
  const W = 512, H = 256; const [c, g] = cv(W, H); const t = tex(c, { repeat: false });
  t.draw = (st) => {
    g.fillStyle = '#05070c'; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, st.color + '55'); gr.addColorStop(1, '#05070c'); g.fillStyle = gr; g.fillRect(0, 0, W, 54);
    g.fillStyle = st.color; g.font = 'bold 30px sans-serif'; g.fillText(st.name.toUpperCase(), 18, 38);
    g.fillStyle = st.onAir ? '#ff3344' : '#555'; g.beginPath(); g.arc(W - 30, 28, 11, 0, 7); g.fill();
    g.fillStyle = '#9fb0c8'; g.font = '20px sans-serif'; g.fillText('NOW PLAYING', 18, 92);
    g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; wrap(g, st.title || '—', 18, 134, W - 36, 38);
    g.fillStyle = '#e3b23c'; g.font = '26px sans-serif'; g.fillText(st.artist || '', 18, 220);
    g.fillStyle = '#7d8aa0'; g.font = '18px sans-serif'; g.fillText((st.listeners ?? '?') + ' listening', W - 150, 244);
    t.needsUpdate = true;
  };
  return t;
}

// warm oak plank floor: colour + normal (seams, grain) + roughness, all generated
export function woodFloor(base = [150, 104, 64]) {
  const S = 512, [c, g] = cv(S), [hc, hg] = cv(S), [rc, rg] = cv(S);
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S); rg.fillStyle = '#7a7a7a'; rg.fillRect(0, 0, S, S);
  const rows = 8, rh = S / rows;
  for (let r = 0; r < rows; r++) {
    let x = -R() * S * 0.5;
    while (x < S) {
      const len = S * (0.45 + R() * 0.5); const k = 0.78 + R() * 0.36;
      const col = 'rgb(' + (base[0] * k | 0) + ',' + (base[1] * k | 0) + ',' + (base[2] * k | 0) + ')';
      for (const ox of [0, -S, S]) {
        g.fillStyle = col; g.fillRect(x + ox, r * rh, len, rh);
        // grain
        for (let i = 0; i < 26; i++) { const y = r * rh + R() * rh, a = 0.05 + R() * 0.12; g.strokeStyle = R() < 0.5 ? 'rgba(60,30,10,' + a + ')' : 'rgba(255,220,170,' + a * 0.6 + ')'; g.lineWidth = 0.6 + R() * 1.4; g.beginPath(); g.moveTo(x + ox, y); for (let s = 0; s <= 8; s++) g.lineTo(x + ox + len * s / 8, y + Math.sin(s * 1.3 + i) * (1 + R() * 2)); g.stroke(); }
        if (R() < 0.35) { const kx = x + ox + R() * len, ky = r * rh + rh * (0.25 + R() * 0.5); const rgk = g.createRadialGradient(kx, ky, 0, kx, ky, 6 + R() * 6); rgk.addColorStop(0, 'rgba(50,25,8,0.55)'); rgk.addColorStop(1, 'rgba(50,25,8,0)'); g.fillStyle = rgk; g.fillRect(kx - 14, ky - 14, 28, 28); }
        // seams in height + roughness
        hg.fillStyle = '#202020'; hg.fillRect(x + ox, r * rh, 2, rh); rg.fillStyle = '#c8c8c8'; rg.fillRect(x + ox, r * rh, 2, rh);
        rg.fillStyle = 'rgba(' + (90 + R() * 40 | 0) + ',' + (90 + R() * 40 | 0) + ',' + (90 + R() * 40 | 0) + ',0.5)'; rg.fillRect(x + ox + 2, r * rh + 2, len - 2, rh - 2);
      }
      x += len;
    }
    hg.fillStyle = '#202020'; hg.fillRect(0, r * rh, S, 2); rg.fillStyle = '#c8c8c8'; rg.fillRect(0, r * rh, S, 2);
    g.fillStyle = 'rgba(30,15,5,0.55)'; g.fillRect(0, r * rh, S, 1.5);
  }
  speckle(g, S, S, 2500, ['rgba(40,20,8,0.25)', 'rgba(255,230,190,0.12)'], 1);
  const map = tex(c); const rough = tex(rc, { srgb: false });
  return { map, normalMap: normalFromHeight(hc, 3), roughnessMap: rough };
}
