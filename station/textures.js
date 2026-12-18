// Procedural PBR Canvas Textures for Lowride Life Radio · South Side Austin Loft
import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function asTexture(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// 1. Wide-plank warm oak studio flooring (albedo + roughness)
export function createOakFloorTextures() {
  const w = 512, h = 512;
  const col = makeCanvas(w, h), ctx = col.getContext('2d');
  const rgh = makeCanvas(w, h), rctx = rgh.getContext('2d');

  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#686868';
  rctx.fillRect(0, 0, w, h);

  const planks = 8, ph = h / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const tone = (p % 3 === 0 ? 10 : p % 2 === 0 ? -8 : 3);
    const r = Math.min(255, Math.max(0, 106 + tone));
    const g = Math.min(255, Math.max(0, 70 + Math.round(tone * 0.7)));
    const b = Math.min(255, Math.max(0, 42 + Math.round(tone * 0.4)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y + 1, w, ph - 2);

    const rv = 92 + (p % 3) * 14;
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(0, y + 1, w, ph - 2);

    // Wood grain streaks
    for (let i = 0; i < 24; i++) {
      const gy = y + 3 + (i / 24) * (ph - 6);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(42,24,12,0.22)' : 'rgba(164,116,74,0.16)';
      ctx.lineWidth = 1 + (i % 2);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(w * 0.33, gy + Math.sin(i + p) * 2.5, w * 0.66, gy - Math.cos(i + p) * 2.5, w, gy);
      ctx.stroke();
    }

    // Plank butt joint
    const jx = ((p * 173 + 90) % (w - 80)) + 40;
    ctx.fillStyle = 'rgba(22,12,6,0.75)';
    ctx.fillRect(jx, y, 2, ph);
    ctx.fillRect(0, y, w, 2);
    rctx.fillStyle = '#c8c8c8';
    rctx.fillRect(0, y, w, 2);
    rctx.fillRect(jx, y, 2, ph);
  }

  return {
    map: asTexture(col, 6, 4.5, true),
    roughnessMap: asTexture(rgh, 6, 4.5, false),
  };
}

// 2. Exposed Austin red/terracotta loft brick (albedo + bump)
export function createBrickTextures() {
  const w = 512, h = 512;
  const col = makeCanvas(w, h), ctx = col.getContext('2d');
  const bmp = makeCanvas(w, h), bctx = bmp.getContext('2d');

  // Mortar base
  ctx.fillStyle = '#3b332f';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, w, h);

  const rows = 12, cols = 6;
  const rh = h / rows, cw = w / cols;
  const palette = ['#7b3428', '#8d3f2f', '#6b2c22', '#954935', '#5e2820', '#833a2b'];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * cw + offset + 3;
      const by = r * rh + 3;
      const bw = cw - 6;
      const bh = rh - 6;
      const seed = (r * 31 + c * 17 + 100) % palette.length;
      ctx.fillStyle = palette[Math.abs(seed)];
      ctx.fillRect(bx, by, bw, bh);

      // Subtle brick mottling
      ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,215,175,0.08)' : 'rgba(20,8,5,0.14)';
      ctx.fillRect(bx + 3, by + 3, bw * 0.55, bh * 0.45);

      bctx.fillStyle = '#d4d4d4';
      bctx.fillRect(bx, by, bw, bh);
    }
  }

  return {
    map: asTexture(col, 4.5, 2.2, true),
    bumpMap: asTexture(bmp, 4.5, 2.2, false),
  };
}

// 3. Garage Bay Concrete Slab
export function createConcreteTextures() {
  const w = 512, h = 512;
  const col = makeCanvas(w, h), ctx = col.getContext('2d');
  const rgh = makeCanvas(w, h), rctx = rgh.getContext('2d');

  ctx.fillStyle = '#474a4f';
  ctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#999999';
  rctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 650; i++) {
    const x = (i * 97) % w, y = (i * 53) % h;
    const sz = 4 + (i % 18);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, sz, sz);
    rctx.fillStyle = i % 3 === 0 ? 'rgba(220,220,220,0.08)' : 'rgba(70,70,70,0.08)';
    rctx.fillRect(x, y, sz, sz);
  }
  // Expansion joint grid
  ctx.strokeStyle = 'rgba(20,22,26,0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);
  ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

  return {
    map: asTexture(col, 3, 2.5, true),
    roughnessMap: asTexture(rgh, 3, 2.5, false),
  };
}

// 4. Acoustic Studio Foam Bump Texture
export function createAcousticFoamTexture() {
  const w = 256, h = 256;
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = '#1d1d22';
  ctx.fillRect(0, 0, w, h);
  const step = 32;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const grad = ctx.createLinearGradient(x, y, x + step, y + step);
      grad.addColorStop(0, '#36363e');
      grad.addColorStop(0.5, '#19191e');
      grad.addColorStop(1, '#2b2b33');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
  return asTexture(c, 3, 2, true);
}

// 5. Walnut Wood Grain (for Broadcast Console & Beat Lab Desk)
export function createWalnutTexture() {
  const w = 256, h = 256;
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = '#3f2617';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(18,9,4,0.35)' : 'rgba(116,74,44,0.22)';
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    const y = (i / 40) * h;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 5, 170, y - 5, 256, y);
    ctx.stroke();
  }
  return asTexture(c, 2, 1, true);
}

// 6. Neon Sign Texture ("LOWRIDE LIFE RADIO")
export function createNeonSignTexture() {
  const c = makeCanvas(1024, 256), ctx = c.getContext('2d');
  ctx.fillStyle = '#0d090c';
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle dark mounting board border
  ctx.strokeStyle = '#3a2229';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 1004, 236);

  // Crimson outer glow
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 84px "Arial Black", Impact, sans-serif';
  ctx.shadowColor = '#ff243d';
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#ff5268';
  ctx.fillText('LOWRIDE LIFE RADIO', 512, 104);
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffd9df';
  ctx.fillText('LOWRIDE LIFE RADIO', 512, 104);

  // Gold subtitle tube
  ctx.font = '800 38px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = '#ffae19';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffd670';
  ctx.fillText('SOUTH SIDE AUSTIN · LIVE 24/7', 512, 188);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 7. Illuminated "ON AIR" Box Texture
export function createOnAirTexture() {
  const c = makeCanvas(512, 160), ctx = c.getContext('2d');
  ctx.fillStyle = '#1b070a';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#ff384c';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 136);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 88px "Arial Black", sans-serif';
  ctx.shadowColor = '#ff1c33';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#ff4b5e';
  ctx.fillText('ON AIR', 256, 84);
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#ffe2e6';
  ctx.fillText('ON AIR', 256, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 8. South Side Austin Mural Badge Texture
export function createMuralTexture() {
  const c = makeCanvas(512, 512), ctx = c.getContext('2d');
  ctx.fillStyle = '#1a1116';
  ctx.fillRect(0, 0, 512, 512);
  // Gold sunburst circle
  const g = ctx.createRadialGradient(256, 230, 20, 256, 230, 195);
  g.addColorStop(0, '#f7c454');
  g.addColorStop(0.55, '#c94330');
  g.addColorStop(1, '#1a1116');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(256, 230, 195, 0, Math.PI * 2); ctx.fill();

  // Silhouette skyline stripes
  ctx.fillStyle = '#150d12';
  const towers = [[110,210,36,120],[156,165,44,165],[212,130,52,200],[274,175,40,155],[324,195,48,135]];
  towers.forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));

  ctx.strokeStyle = '#e6b34a';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 476, 476);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe194';
  ctx.font = '900 44px "Arial Black", sans-serif';
  ctx.fillText('SOUTH SIDE', 256, 392);
  ctx.fillStyle = '#ff5468';
  ctx.font = '800 36px "Segoe UI", sans-serif';
  ctx.fillText('AUSTIN · TEXAS', 256, 444);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 9. Vinyl Album Sleeve Textures (for Beat Lab Crates & Gold Record Wall)
export function createVinylSleeveTexture(index) {
  const c = makeCanvas(128, 128), ctx = c.getContext('2d');
  const themes = [
    ['#8f1d2c', '#e6b34a', 'CANDY PAINT'],
    ['#1d3557', '#f4a261', 'SOUTH CONGRESS'],
    ['#2b1e36', '#e03143', 'MIDNIGHT HOP'],
    ['#1f4d3a', '#ffd166', 'LOW & SLOW'],
    ['#4a2016', '#f28482', 'CHOPPED SOUL'],
    ['#1b263b', '#72efdd', 'AUSTIN NIGHTS'],
  ];
  const [bg, acc, title] = themes[index % themes.length];
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = acc;
  ctx.beginPath(); ctx.arc(64, 56, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(64, 56, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 64, 112);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 10. Dynamic Broadcast Monitor Texture (real-time waveform + VU + Now Playing)
export function createStudioMonitorDisplay() {
  const c = makeCanvas(512, 256), ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  function update(timeSec, vu, np, isPlaying) {
    ctx.fillStyle = '#0c0b12';
    ctx.fillRect(0, 0, 512, 256);

    // Header strip
    ctx.fillStyle = isPlaying ? '#c92335' : '#2b2430';
    ctx.fillRect(0, 0, 512, 42);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(isPlaying ? '● ON AIR · LOWRIDE LIFE RADIO' : '○ STANDBY · LOWRIDE LIFE RADIO', 16, 27);

    // Track info
    ctx.fillStyle = '#ffd371';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText((np?.title || 'Lowride Life Radio').slice(0, 32), 16, 78);
    ctx.fillStyle = '#c4b8aa';
    ctx.font = '16px sans-serif';
    ctx.fillText((np?.artist || 'South Side Austin · Live 24/7').slice(0, 38), 16, 104);

    // Animated spectrum bars
    const bars = 24;
    for (let i = 0; i < bars; i++) {
      const wave = Math.abs(Math.sin(timeSec * (isPlaying ? 6.2 : 1.5) + i * 0.52));
      const h = Math.max(8, (wave * vu * 115));
      const x = 16 + i * 20;
      const y = 236 - h;
      const grad = ctx.createLinearGradient(x, 236, x, 120);
      grad.addColorStop(0, '#e6b34a');
      grad.addColorStop(0.65, '#f77f00');
      grad.addColorStop(1, '#e03143');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, 14, h);
    }

    tex.needsUpdate = true;
  }

  update(0, 0.2, null, false);
  return { texture: tex, update };
}

// 11. South Side Austin Skyline Window Backdrop (updates for Morning / Golden Hour / Night)
export function createAustinSkylineBackdrop() {
  const c = makeCanvas(1024, 512), ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  function renderMood(mood) {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    if (mood === 'morning') {
      sky.addColorStop(0, '#4f86c6');
      sky.addColorStop(0.55, '#a8cbe8');
      sky.addColorStop(0.82, '#f9d8a7');
      sky.addColorStop(1, '#3d332c');
    } else if (mood === 'golden') {
      sky.addColorStop(0, '#2a1d3d');
      sky.addColorStop(0.38, '#8a3448');
      sky.addColorStop(0.68, '#eb7b38');
      sky.addColorStop(0.86, '#ffd275');
      sky.addColorStop(1, '#26171a');
    } else {
      // Late Night Neon
      sky.addColorStop(0, '#060712');
      sky.addColorStop(0.55, '#13162b');
      sky.addColorStop(0.82, '#2c172b');
      sky.addColorStop(1, '#09070d');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 512);

    // Stars at night
    if (mood === 'night') {
      ctx.fillStyle = 'rgba(255,245,220,0.75)';
      for (let i = 0; i < 65; i++) {
        const sx = (i * 157 + 23) % 1024;
        const sy = (i * 71 + 11) % 210;
        ctx.fillRect(sx, sy, 2, 2);
      }
    } else {
      // Sun disc
      const sunX = mood === 'morning' ? 240 : 730;
      const sunY = mood === 'morning' ? 170 : 285;
      const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 110);
      sg.addColorStop(0, 'rgba(255,244,200,0.95)');
      sg.addColorStop(0.45, 'rgba(255,180,85,0.4)');
      sg.addColorStop(1, 'rgba(255,180,85,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sunX, sunY, 110, 0, Math.PI * 2); ctx.fill();
    }

    // Distant Austin hills & Congress Ave skyline silhouette (including Frost Bank Tower crown!)
    ctx.fillStyle = mood === 'morning' ? '#3d4c63' : mood === 'golden' ? '#241422' : '#0a0b15';
    const buildings = [
      [30, 310, 58, 202], [100, 275, 48, 237], [160, 325, 72, 187],
      [255, 240, 54, 272], [322, 285, 62, 227], [405, 195, 58, 317], // tall downtown tower
      [475, 250, 50, 262], [540, 215, 48, 297], // Frost Bank style tower
      [602, 290, 68, 222], [690, 255, 55, 257], [765, 315, 74, 197],
      [860, 280, 52, 232], [930, 320, 68, 192]
    ];
    buildings.forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));
    // Frost Bank crown triangle
    ctx.beginPath();
    ctx.moveTo(540, 215); ctx.lineTo(564, 175); ctx.lineTo(588, 215); ctx.closePath(); ctx.fill();

    // Lit skyscraper windows in golden/night
    if (mood !== 'morning') {
      ctx.fillStyle = mood === 'night' ? 'rgba(255,208,112,0.72)' : 'rgba(255,220,150,0.45)';
      buildings.forEach(([x, y, w, h], bi) => {
        for (let wy = y + 14; wy < 430; wy += 16) {
          for (let wx = x + 8; wx < x + w - 10; wx += 12) {
            if ((wx + wy + bi * 7) % 3 !== 0) ctx.fillRect(wx, wy, 5, 7);
          }
        }
      });
    }

    // South Side Austin Live Oak & Texas Palm silhouettes in foreground
    ctx.fillStyle = '#0d090e';
    ctx.fillRect(0, 425, 1024, 87);
    const palms = [95, 295, 740, 915];
    palms.forEach(px => {
      ctx.fillRect(px - 4, 340, 8, 95);
      for (let a = 0; a < 7; a++) {
        const ang = -Math.PI + (a / 6) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(px, 344);
        ctx.quadraticCurveTo(px + Math.cos(ang) * 28, 326, px + Math.cos(ang) * 52, 355 + Math.sin(ang) * 14);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#0d090e';
        ctx.stroke();
      }
    });

    tex.needsUpdate = true;
  }

  renderMood('golden');
  return { texture: tex, renderMood };
}
