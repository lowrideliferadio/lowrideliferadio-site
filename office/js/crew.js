// The crew: procedural low-poly characters, poses, and a small FSM per person.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js?v=2';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

// ---------- who's who (original parody names; roles you will recognise) ----------
export const CREW = [
  { id: 'marty', name: 'Marty Scoville', role: 'Regional Manager', watch: 'boss', look: { skin: 0xf0c4a2, hair: 0x3a2a1e, hairStyle: 'side', shirt: 0xf4f4f0, tie: 0xa3162a, jacket: 0x1e2a44, pants: 0x1e2a44, shoes: 0x1a1410, h: 1.0, w: 1.02 }, walk: 1.25, desk: 'marty' },
  { id: 'dwayne', name: 'Dwayne Krupp', role: 'Asst. to the Regional Manager', watch: 'llr-stream', look: { skin: 0xf3cfb0, hair: 0x4a3420, hairStyle: 'bowl', shirt: 0xd9b443, short: true, tie: 0x5a3a1c, pants: 0x4a3f30, shoes: 0x2a1c12, glasses: true, h: 1.02, w: 1.0 }, walk: 1.55, desk: 'dwayne' },
  { id: 'jimmy', name: 'Jimmy Halbrook', role: 'Sales (prankster)', watch: 'pranks', look: { skin: 0xf1c8a8, hair: 0x5b3a22, hairStyle: 'messy', shirt: 0x9cc3e6, tie: 0x2c3550, pants: 0x3a3d45, shoes: 0x1c1c1c, h: 1.07, w: 0.98 }, walk: 1.2, desk: 'jimmy' },
  { id: 'paige', name: 'Paige Bentley', role: 'Receptionist', watch: 'front-desk', look: { skin: 0xf5d2b8, hair: 0xa4532c, hairStyle: 'long', shirt: 0xf1e6d6, cardigan: 0xd88aa5, pants: 0x6e6a7a, skirt: true, shoes: 0x5a2a2a, h: 0.95, w: 0.92 }, walk: 1.1, desk: 'paige', stand: [-9.7, -2.62], node: 'rec' },
  { id: 'agnes', name: 'Agnes Martell', role: 'Head of Accounting', watch: 'llr-stale', look: { skin: 0xf6d7c0, hair: 0xe2c77a, hairStyle: 'bun', shirt: 0xf3efe6, cardigan: 0xa7a0c4, pants: 0x55506a, skirt: true, shoes: 0x1c1c1c, h: 0.9, w: 0.88 }, walk: 1.3, desk: 'agnes', node: 'accA' },
  { id: 'omar', name: 'Omar Reyes', role: 'Accountant', watch: 'listeners', look: { skin: 0xc68e62, hair: 0x1c1410, hairStyle: 'short', shirt: 0xe9eef5, vest: 0x5b3f7a, pants: 0x2a2d35, shoes: 0x1a1410, mustache: true, h: 1.0, w: 0.98 }, walk: 1.2, desk: 'omar', node: 'accB' },
  { id: 'kurt', name: 'Kurt Mallory', role: 'Accountant (snack ops)', watch: 'snacks', look: { skin: 0xf0c6a6, hair: 0x6b5a48, hairStyle: 'receding', shirt: 0x7a2c32, sweater: true, pants: 0x3c3a36, shoes: 0x2a1c12, h: 1.0, w: 1.28 }, walk: 0.9, desk: 'kurt', node: 'accC' },
  { id: 'theo', name: 'Theo Flannery', role: 'Human Resources', watch: 'llr-repeats', look: { skin: 0xeec4a4, hair: 0x6b5340, hairStyle: 'receding', shirt: 0xd6dbe0, cardigan: 0x7c7f86, pants: 0x4d4a45, shoes: 0x2a1c12, beard: true, h: 1.0, w: 0.96 }, walk: 1.0, desk: 'theo', node: 'ann3' },
  { id: 'sheldon', name: 'Sheldon Hayes', role: 'Sales (crossword division)', watch: 'jlr-stream', look: { skin: 0x7a4e32, hair: 0x2a2a2a, hairStyle: 'bald', shirt: 0xc9d7c0, vest: 0x2f4f5f, tie: 0x6b2a3a, pants: 0x2b2e38, shoes: 0x1a1410, mustache: true, glasses: true, h: 1.0, w: 1.08 }, walk: 0.85, desk: 'sheldon', node: 'b3' },
  { id: 'phoebe', name: 'Phoebe Vance', role: 'Sales', watch: 'jlr-stale', look: { skin: 0xf5d6c2, hair: 0xc9b48a, hairStyle: 'curly', shirt: 0xf0eadc, cardigan: 0x6f9a6a, pants: 0x5a5a5a, skirt: true, shoes: 0x3a2a2a, glasses: true, h: 0.92, w: 1.05 }, walk: 0.95, desk: 'phoebe', node: 'f2' },
  { id: 'reed', name: 'Reed Bratley', role: 'Quality Assurance (allegedly)', watch: 'servers', look: { skin: 0xe8bfa0, hair: 0xe8e8e8, hairStyle: 'white', shirt: 0xdedad0, jacket: 0x6a2a2a, pants: 0x3a3330, shoes: 0x1a1410, h: 0.98, w: 0.95 }, walk: 1.0, desk: 'reed', node: 'f3' },
  { id: 'kayla', name: 'Kayla Kapoor', role: 'Customer Service', watch: 'vibes', look: { skin: 0xc99872, hair: 0x15100c, hairStyle: 'ponytail', shirt: 0xe85a9a, pants: 0x2a2a3a, skirt: true, shoes: 0xd04a8a, h: 0.93, w: 0.9 }, walk: 1.15, desk: 'kayla', node: 'ann1' },
  { id: 'ryder', name: 'Ryder Howell', role: 'The Temp', watch: 'icecast', look: { skin: 0xf1caa9, hair: 0x2a1c14, hairStyle: 'slick', shirt: 0xf6f6f6, jacket: 0x1d1f24, pants: 0x1d1f24, shoes: 0x111111, h: 1.03, w: 0.94 }, walk: 1.2, desk: 'ryder', node: 'ann2' },
  { id: 'randy', name: 'Randy Bernhardt', role: 'Sales (a cappella)', watch: 'songs', look: { skin: 0xf3cdb0, hair: 0x8a6a3a, hairStyle: 'side', shirt: 0xf2a49a, sweater: true, pants: 0xc9b98f, shoes: 0x6a3a1c, h: 1.0, w: 1.0 }, walk: 1.3, desk: 'randy', node: 'b2' },
  { id: 'dj', name: 'DJ Luna', role: 'On-air host (Lowride booth)', watch: 'booth', look: { skin: 0xb98563, hair: 0x1a120c, hairStyle: 'bucket', shirt: 0x1c1c22, jacket: 0x2b3f8a, pants: 0x22252c, shoes: 0xf2f2f2, headphones: true, h: 0.95, w: 0.92 }, walk: 1.1, desk: 'dj', node: 'booth_in' },
];
CREW.find(c => c.id === 'dwayne').node = 'f1';
CREW.find(c => c.id === 'jimmy').node = 'b1';
CREW.find(c => c.id === 'marty').stand = [12.3, -7.1]; CREW.find(c => c.id === 'marty').node = 'mgr2';

// ---------- walk graph ----------
const N = {
  ent: [-12.8, 0], rec: [-9.6, -1.0], cop: [-12.3, 1.6], w_f: [-6.3, 1.0], w_b: [-6.3, -2.85], brk_out: [-7.3, 4.1], brk_in: [-8.8, 4.1], kit: [-11, 4.4],
  conf_out: [-8.1, -2.4], conf_in: [-8.1, -3.7], conf: [-10.5, -4.1],
  f1: [-3, 1.0], f2: [0.5, 1.0], f3: [4, 1.0], f4: [6.3, 1.0], b1: [-3, -2.85], b2: [0.5, -2.85], b3: [4, -2.85], b4: [6.3, -2.85],
  back: [0.5, -4.3], mgr_out: [6.4, -3.9], mgr_in: [7.6, -3.9], mgr: [9.5, -4.6], mgr2: [12.3, -4.7],
  annex_e: [8.4, 1.0], ann1: [9.6, 0.9], ann2: [11.2, 0.9], ann3: [12.6, 0.9], booth_out: [9.8, 3.7], booth_in: [9.8, 5.4],
  accA: [-5.8, 4.5], accB: [-3.5, 4.5], accC: [-1.2, 4.5], front: [2.5, 4.4], lounge: [5.2, 6.4], stage: [0.5, 2.4],
};
const E = [['ent', 'rec'], ['ent', 'cop'], ['cop', 'w_f'], ['rec', 'conf_out'], ['rec', 'w_f'], ['w_f', 'brk_out'], ['brk_out', 'brk_in'], ['brk_in', 'kit'], ['conf_out', 'conf_in'], ['conf_in', 'conf'], ['conf_out', 'w_b'],
  ['w_f', 'w_b'], ['w_f', 'f1'], ['f1', 'f2'], ['f2', 'f3'], ['f3', 'f4'], ['w_b', 'b1'], ['b1', 'b2'], ['b2', 'b3'], ['b3', 'b4'], ['f4', 'b4'], ['b2', 'back'], ['b1', 'back'], ['b3', 'back'],
  ['b4', 'mgr_out'], ['mgr_out', 'mgr_in'], ['mgr_in', 'mgr'], ['mgr', 'mgr2'], ['f4', 'annex_e'], ['annex_e', 'ann1'], ['ann1', 'ann2'], ['ann2', 'ann3'], ['ann1', 'booth_out'], ['booth_out', 'booth_in'],
  ['brk_out', 'accA'], ['accA', 'accB'], ['accB', 'accC'], ['accC', 'front'], ['f1', 'accB'], ['f2', 'front'], ['f4', 'front'], ['front', 'lounge'], ['f2', 'stage'], ['stage', 'front']];
const ADJ = {}; for (const k in N) ADJ[k] = []; for (const [a, b] of E) { const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); ADJ[a].push([b, d]); ADJ[b].push([a, d]); }
function route(from, to) {
  if (from === to) return [from];
  const dist = { [from]: 0 }, prev = {}, open = new Set([from]);
  while (open.size) {
    let u = null; for (const n of open) if (u === null || dist[n] < dist[u]) u = n; open.delete(u);
    if (u === to) break;
    for (const [v, w] of ADJ[u]) { const nd = dist[u] + w; if (dist[v] === undefined || nd < dist[v]) { dist[v] = nd; prev[v] = u; open.add(v); } }
  }
  const p = [to]; while (p[0] !== from) { if (!prev[p[0]]) return [from, to]; p.unshift(prev[p[0]]); } return p;
}

// ---------- places people go ----------
export const SPOTS = {
  fridge: { p: [-12.95, 3.9], ry: -Math.PI / 2, node: 'kit', anim: 'fridge', label: 'raiding the fridge' },
  coffee: { p: [-12.9, 7.35], ry: -Math.PI / 2, node: 'kit', anim: 'drink', label: 'making coffee' },
  microwave: { p: [-12.9, 6.8], ry: -Math.PI / 2, node: 'kit', anim: 'wait', label: 'staring at the microwave' },
  vending: { p: [-9.4, 8.2], ry: Math.PI / 2, node: 'kit', anim: 'wait', label: 'negotiating with the vending machine' },
  table1: { p: [-11, 5.75], ry: 0, node: 'kit', sit: true, anim: 'eat', label: 'eating lunch' },
  table2: { p: [-11.85, 6.6], ry: Math.PI / 2, node: 'kit', sit: true, anim: 'eat', label: 'eating lunch' },
  table3: { p: [-10.15, 6.6], ry: -Math.PI / 2, node: 'kit', sit: true, anim: 'chat', label: 'gossiping at the lunch table' },
  cooler: { p: [-6.85, 2.3], ry: -Math.PI / 2, node: 'w_f', anim: 'drink', label: 'at the water cooler' },
  copier: { p: [-12.3, 1.85], ry: Math.PI, node: 'cop', anim: 'copy', label: 'fighting the copier' },
  printer: { p: [-1.2, -4.75], ry: Math.PI, node: 'back', anim: 'copy', label: 'waiting on the printer' },
  files: { p: [-5.0, -7.9], ry: Math.PI, node: 'back', anim: 'copy', label: 'digging through files' },
  pong1: { p: [0.4, 7.0], ry: Math.PI / 2, node: 'front', anim: 'pong', label: 'playing ping pong' },
  pong2: { p: [4.0, 7.0], ry: -Math.PI / 2, node: 'lounge', anim: 'pong', label: 'playing ping pong' },
  couch1: { p: [5.7, 8.2], ry: Math.PI, node: 'lounge', sit: true, anim: 'relax', label: 'on the lounge couch' },
  couch2: { p: [6.7, 8.2], ry: Math.PI, node: 'lounge', sit: true, anim: 'phone', label: 'on the lounge couch' },
  backcouch: { p: [2.1, -5.3], ry: 0, node: 'back', sit: true, anim: 'relax', label: 'taking a "meeting" on the back couch' },
  stage: { p: [0.5, 2.5], ry: 0, node: 'stage', anim: 'speech', label: 'giving a speech' },
  conf1: { p: [-11.7, -5.05], ry: Math.PI, node: 'conf', sit: true, anim: 'idle', label: 'in the conference room' },
  conf2: { p: [-10.9, -5.05], ry: Math.PI, node: 'conf', sit: true, anim: 'idle', label: 'in the conference room' },
  conf3: { p: [-10.1, -5.05], ry: Math.PI, node: 'conf', sit: true, anim: 'idle', label: 'in the conference room' },
  conf4: { p: [-9.3, -5.05], ry: Math.PI, node: 'conf', sit: true, anim: 'idle', label: 'in the conference room' },
  confHead: { p: [-12.4, -4.6], ry: Math.PI * 0.75, node: 'conf', anim: 'speech', label: 'running a meeting' },
  boothCouch: { p: [9.65, 7.6], ry: Math.PI / 2, node: 'booth_in', sit: true, anim: 'relax', label: 'hanging out in the booth' },
  window: { p: [-4.0, -8.3], ry: Math.PI, node: 'back', anim: 'idle', label: 'staring out the window' },
};
const BUSY = new Set();

// ---------- character mesh ----------
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, flatShading: true });
const tmpC = new THREE.Color();
function P() { const L = []; const f = (g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), s || new THREE.Vector3(1, 1, 1))); L.push([g, col]); }; f.L = L; return f; }
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const S = (r, ws = 8, hs = 6, ...a) => new THREE.SphereGeometry(r, ws, hs, ...a);
function mesh(f) {
  const gs = f.L.map(([g, c]) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); tmpC.set(c); for (let i = 0; i < n; i++) { a[i * 3] = tmpC.r; a[i * 3 + 1] = tmpC.g; a[i * 3 + 2] = tmpC.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; });
  const m = new THREE.Mesh(mergeGeometries(gs), MAT); m.castShadow = false; m.receiveShadow = true; return m;
}
const darker = (c, k = 0.75) => { const x = new THREE.Color(c); x.multiplyScalar(k); return x.getHex(); };

function hair(f, s, c) {
  const cap = (th = 1.35, sx = 1, sy = 1, sz = 1, y = 0.15, z = 0) => f(S(0.138, 9, 6, 0, TAU, 0, th), c, 0, y, z, 0, 0, 0, new THREE.Vector3(sx, sy * 1.08, sz));
  switch (s) {
    case 'side': cap(1.3); f(B(0.2, 0.05, 0.08), c, 0.03, 0.24, 0.1, 0.3, 0, -0.15); f(B(0.25, 0.14, 0.06), c, 0, 0.13, -0.11); break;
    case 'short': cap(1.25); f(B(0.25, 0.12, 0.06), c, 0, 0.13, -0.11); break;
    case 'bowl': cap(1.65, 1.04, 1, 1.04); f(B(0.1, 0.06, 0.03), c, -0.055, 0.215, 0.125, 0, 0, 0.25); f(B(0.1, 0.06, 0.03), c, 0.055, 0.215, 0.125, 0, 0, -0.25); break;
    case 'messy': cap(1.35, 1.05, 1.05, 1.05); for (let i = 0; i < 7; i++) f(B(0.07, 0.06, 0.07), c, rnd(-0.08, 0.08), 0.27 + rnd(0, 0.03), rnd(-0.08, 0.1), rnd(-0.5, 0.5), rnd(0, 3), rnd(-0.5, 0.5)); f(B(0.26, 0.14, 0.06), c, 0, 0.13, -0.11); break;
    case 'bun': cap(1.45); f(S(0.065, 7, 5), c, 0, 0.27, -0.11); break;
    case 'long': cap(1.4, 1.06, 1, 1.06); f(B(0.28, 0.4, 0.08), c, 0, 0.02, -0.1); f(B(0.06, 0.32, 0.12), c, -0.13, 0.05, 0.0); f(B(0.06, 0.32, 0.12), c, 0.13, 0.05, 0.0); break;
    case 'ponytail': cap(1.4); f(new THREE.CylinderGeometry(0.035, 0.02, 0.32, 6), c, 0, 0.08, -0.17, 0.35); f(S(0.04, 6, 4), c, 0, 0.24, -0.15); break;
    case 'curly': for (let i = 0; i < 16; i++) { const a = rnd(0, TAU), e = rnd(0.1, 1.3); f(S(0.05, 6, 4), c, Math.sin(a) * Math.sin(e) * 0.13, 0.15 + Math.cos(e) * 0.14, Math.cos(a) * Math.sin(e) * 0.13 - 0.01); } break;
    case 'bald': f(B(0.05, 0.08, 0.14), c, -0.125, 0.12, -0.03); f(B(0.05, 0.08, 0.14), c, 0.125, 0.12, -0.03); f(B(0.22, 0.08, 0.05), c, 0, 0.1, -0.12); break;
    case 'receding': cap(1.0, 1, 1, 1, 0.15, -0.035); f(B(0.27, 0.12, 0.08), c, 0, 0.12, -0.1); break;
    case 'slick': cap(1.25, 1.02, 0.95, 1.06); f(B(0.18, 0.05, 0.1), c, 0, 0.27, 0.06, 0.4); break;
    case 'white': cap(1.0, 1.05, 1, 1.05, 0.15, -0.03); for (let i = 0; i < 6; i++) f(B(0.06, 0.05, 0.06), c, rnd(-0.13, 0.13), rnd(0.15, 0.24), rnd(-0.12, 0), rnd(0, 1), rnd(0, 3), rnd(0, 1)); break;
    case 'bucket': f(B(0.28, 0.32, 0.08), c, 0, 0.0, -0.1); f(new THREE.CylinderGeometry(0.13, 0.15, 0.13, 10), 0x2b5fd0, 0, 0.27, 0); f(new THREE.CylinderGeometry(0.24, 0.26, 0.025, 12), 0x24509f, 0, 0.21, 0.005); f(B(0.27, 0.02, 0.27), 0x24509f, 0, 0.33, 0); break;
  }
}

function buildChar(def) {
  const L = def.look, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sleeve = L.cardigan || L.jacket || (L.sweater ? L.shirt : L.shirt);
  // torso
  const t = P();
  t(B(0.34, 0.18, 0.21), L.skirt ? L.pants : L.pants, 0, 0.04, 0);
  t(B(0.36, 0.42, 0.22), L.shirt, 0, 0.34, 0, 0, 0, 0);
  t(B(0.38, 0.04, 0.23), darker(L.pants, 0.6), 0, 0.13, 0);
  if (L.tie) { t(B(0.07, 0.3, 0.012), L.tie, 0, 0.39, 0.115); t(B(0.05, 0.04, 0.015), L.tie, 0, 0.53, 0.116); }
  if (L.jacket) { t(B(0.13, 0.43, 0.235), L.jacket, -0.12, 0.33, 0); t(B(0.13, 0.43, 0.235), L.jacket, 0.12, 0.33, 0); t(B(0.37, 0.43, 0.1), L.jacket, 0, 0.33, -0.07); t(B(0.04, 0.16, 0.02), darker(L.jacket, 0.8), -0.06, 0.48, 0.12, 0, 0, 0.3); t(B(0.04, 0.16, 0.02), darker(L.jacket, 0.8), 0.06, 0.48, 0.12, 0, 0, -0.3); }
  if (L.cardigan) { t(B(0.14, 0.42, 0.235), L.cardigan, -0.12, 0.33, 0); t(B(0.14, 0.42, 0.235), L.cardigan, 0.12, 0.33, 0); t(B(0.37, 0.42, 0.1), L.cardigan, 0, 0.33, -0.07); }
  if (L.vest) { t(B(0.37, 0.34, 0.232), L.vest, 0, 0.3, 0); if (L.tie) t(B(0.07, 0.12, 0.012), L.tie, 0, 0.5, 0.118); }
  if (L.sweater) { t(B(0.38, 0.4, 0.232), L.shirt, 0, 0.32, 0); t(B(0.2, 0.05, 0.235), 0xf4f4f0, 0, 0.53, 0.0); }
  if (L.skirt) t(new THREE.CylinderGeometry(0.17, 0.24, 0.32, 8), L.pants, 0, -0.12, 0);
  if (L.short) { /* short sleeves handled on arms */ }
  t(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 6), L.skin, 0, 0.6, 0);
  const torso = mesh(t); body.add(torso);
  // head
  const head = new THREE.Group(); head.position.y = 0.64; body.add(head);
  const h = P();
  h(S(0.125, 9, 7), L.skin, 0, 0.14, 0, 0, 0, 0, new THREE.Vector3(1, 1.12, 1.04));
  h(B(0.03, 0.035, 0.02), 0x15100c, -0.045, 0.155, 0.12); h(B(0.03, 0.035, 0.02), 0x15100c, 0.045, 0.155, 0.12);
  h(B(0.012, 0.012, 0.01), 0xffffff, -0.04, 0.163, 0.131); h(B(0.012, 0.012, 0.01), 0xffffff, 0.05, 0.163, 0.131);
  h(B(0.05, 0.012, 0.02), darker(L.hair === 0xe8e8e8 ? 0x999999 : L.hair, 0.9), -0.046, 0.192, 0.12, 0, 0, 0.08); h(B(0.05, 0.012, 0.02), darker(L.hair === 0xe8e8e8 ? 0x999999 : L.hair, 0.9), 0.046, 0.192, 0.12, 0, 0, -0.08);
  h(B(0.035, 0.05, 0.04), darker(L.skin, 0.9), 0, 0.12, 0.13);
  h(B(0.06, 0.012, 0.02), 0x7a3a34, 0, 0.075, 0.122);
  h(S(0.03, 6, 4), L.skin, -0.125, 0.14, 0); h(S(0.03, 6, 4), L.skin, 0.125, 0.14, 0);
  if (L.mustache) h(B(0.08, 0.02, 0.02), L.hair === 0x2a2a2a ? 0x2a2a2a : L.hair, 0, 0.093, 0.13);
  if (L.beard) { h(B(0.2, 0.08, 0.1), darker(L.hair, 0.95), 0, 0.055, 0.06); h(B(0.08, 0.03, 0.02), darker(L.hair, 0.95), 0, 0.093, 0.128); }
  if (L.glasses) { for (const s of [-1, 1]) { h(B(0.06, 0.008, 0.01), 0x111111, s * 0.046, 0.18, 0.135); h(B(0.06, 0.008, 0.01), 0x111111, s * 0.046, 0.13, 0.135); h(B(0.008, 0.05, 0.01), 0x111111, s * 0.076, 0.155, 0.135); h(B(0.008, 0.05, 0.01), 0x111111, s * 0.016, 0.155, 0.135); h(B(0.008, 0.008, 0.12), 0x111111, s * 0.125, 0.165, 0.075); } h(B(0.03, 0.008, 0.01), 0x111111, 0, 0.165, 0.135); }
  if (L.headphones) { h(new THREE.TorusGeometry(0.145, 0.014, 4, 12, Math.PI), 0x111111, 0, 0.16, 0); h(B(0.04, 0.08, 0.07), 0x111111, -0.14, 0.15, 0); h(B(0.04, 0.08, 0.07), 0x111111, 0.14, 0.15, 0); }
  hair(h, L.hairStyle, L.hair);
  head.add(mesh(h));
  // arms
  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.235, 0.53, 0); body.add(sh);
    const u = P(); u(B(0.11, 0.3, 0.12), sleeve, 0, -0.13, 0); if (L.short) u(B(0.09, 0.12, 0.1), L.skin, 0, -0.24, 0); sh.add(mesh(u));
    const el = new THREE.Group(); el.position.y = -0.28; sh.add(el);
    const fa = P(); fa(B(0.095, 0.24, 0.1), L.short ? L.skin : sleeve, 0, -0.11, 0); fa(B(0.08, 0.09, 0.09), L.skin, 0, -0.27, 0.005); fa(B(0.03, 0.05, 0.04), L.skin, side * -0.045, -0.25, 0.03); el.add(mesh(fa));
    return { sh, el };
  };
  const leg = (side) => {
    const hp = new THREE.Group(); hp.position.set(side * 0.095, 0, 0); body.add(hp);
    const th = P(); th(B(0.145, 0.43, 0.16), L.skirt ? L.skin : L.pants, 0, -0.2, 0); hp.add(mesh(th));
    const kn = new THREE.Group(); kn.position.y = -0.42; hp.add(kn);
    const sn = P(); sn(B(0.13, 0.38, 0.145), L.skirt ? L.skin : L.pants, 0, -0.19, 0); sn(B(0.14, 0.075, 0.25), L.shoes, 0, -0.42, 0.045); kn.add(mesh(sn));
    return { hp, kn };
  };
  const aL = arm(1), aR = arm(-1), lL = leg(1), lR = leg(-1);
  root.scale.setScalar(L.h); root.scale.x = root.scale.z = L.h * L.w;
  return { root, body, head, aL, aR, lL, lR };
}

// ---------- poses ----------
const POSE_KEYS = ['by', 'brx', 'hrx', 'hry', 'hrz', 'lsx', 'lsz', 'rsx', 'rsz', 'lex', 'rex', 'lhx', 'rhx', 'lkx', 'rkx'];
function basePose() { return { by: 0.9, brx: 0, hrx: 0, hry: 0, hrz: 0, lsx: 0, lsz: 0.06, rsx: 0, rsz: -0.06, lex: -0.15, rex: -0.15, lhx: 0, rhx: 0, lkx: 0, rkx: 0 }; }
function sitPose(p) { p.by = 0.5; p.lhx = p.rhx = -1.5; p.lkx = p.rkx = 1.45; p.lsx = p.rsx = -0.3; p.lex = p.rex = -0.7; return p; }

export class Crew {
  constructor(scene, seats, opts) {
    this.list = []; this.seats = seats; this.opts = opts; this.group = new THREE.Group(); scene.add(this.group);
    // blob shadows
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const rg = g.createRadialGradient(32, 32, 2, 32, 32, 30); rg.addColorStop(0, 'rgba(0,0,0,0.55)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    const sg = new THREE.PlaneGeometry(0.8, 0.8); sg.rotateX(-Math.PI / 2);
    this.blobs = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), CREW.length); this.blobs.renderOrder = 2; scene.add(this.blobs);
    for (const def of CREW) {
      const parts = buildChar(def); const seat = seats[def.desk];
      const p = { def, ...parts, pose: basePose(), target: basePose(), pos: new THREE.Vector3(seat.x, 0, seat.z), ry: seat.ry, state: 'sit', timer: rnd(4, 20), anim: 'type', phase: Math.random() * 10, path: null, spot: null, status: 'Working', alert: null, label: 'at their desk', bubble: null, gesture: null, gestureT: 0, lookCam: 0 };
      p.root.userData.crew = p; p.root.traverse(o => { o.userData.crew = p; });
      this.group.add(p.root); this.list.push(p);
    }
    this.byId = Object.fromEntries(this.list.map(p => [p.def.id, p]));
    this.camPos = new THREE.Vector3();
  }
  seatOf(p) { return this.seats[p.def.desk]; }
  standPoint(p) { if (p.def.stand) return p.def.stand; const s = this.seatOf(p); return [s.x - Math.sin(s.ry) * 0.6, s.z - Math.cos(s.ry) * 0.6]; }
  deskNode(p) { if (p.def.node) return p.def.node; return nearestNode(...this.standPoint(p)); }
  // go somewhere: 'desk' or a spot key, or {p,ry,node,anim,label}
  goTo(p, dest, stay) {
    const fromNode = p.state === 'sit' && p.atDesk ? this.deskNode(p) : (p.spot ? p.spot.node : nearestNode(p.pos.x, p.pos.z));
    const pts = [];
    if (p.atDesk) pts.push(this.standPoint(p)); else if (p.spot && p.spot.sit) pts.push([p.pos.x - Math.sin(p.ry) * 0.5, p.pos.z - Math.cos(p.ry) * 0.5]);
    if (p.spot) { BUSY.delete(p.spot.key); }
    let toNode, final;
    if (dest === 'desk') { toNode = this.deskNode(p); const sp = this.standPoint(p); const s = this.seatOf(p); final = { p: [s.x, s.z], ry: s.ry, sit: true, desk: true, pre: sp }; }
    else { const sp = typeof dest === 'string' ? { ...SPOTS[dest], key: dest } : dest; toNode = sp.node; final = sp; if (sp.key) BUSY.add(sp.key); }
    for (const n of route(fromNode, toNode)) pts.push(N[n]);
    if (final.pre) pts.push(final.pre); else if (final.sit) pts.push([final.p[0] - Math.sin(final.ry) * 0.5, final.p[1] - Math.cos(final.ry) * 0.5]);
    pts.push(final.p);
    p.path = pts.map(([x, z]) => new THREE.Vector3(x, 0, z)); p.pathI = 0; p.final = final; p.state = 'walk'; p.atDesk = false; p.spot = null; p.stay = stay || rnd(10, 25);
    p.label = 'walking to ' + (final.desk ? 'their desk' : (final.label || 'somewhere')).replace(/^(raiding|making|staring|negotiating|eating|gossiping|fighting|waiting|digging|playing|taking|giving|running|hanging)/, m => m);
  }
  arrive(p) {
    const f = p.final; p.path = null; p.pos.set(f.p[0], 0, f.p[1]); p.ry = f.ry;
    if (f.desk) { p.state = 'sit'; p.atDesk = true; p.anim = 'type'; p.timer = rnd(25, 70) * (p.def.id === 'sheldon' ? 2 : 1); p.label = 'at their desk'; }
    else { p.state = f.sit ? 'sit' : 'stand'; p.spot = f; p.anim = f.anim || 'idle'; p.timer = p.stay; p.label = f.label || 'hanging around'; if (f.onArrive) f.onArrive(p); }
  }
  chooseNext(p) {
    // back to the desk most of the time; personality-flavoured breaks otherwise
    if (!p.atDesk) return this.goTo(p, 'desk');
    if (p.def.id === 'dj') { p.timer = rnd(30, 60); p.anim = pick(['type', 'type', 'mix', 'mic']); if (Math.random() < 0.15) this.goTo(p, 'boothCouch', rnd(8, 15)); return; }
    if (p.alert && Math.random() < 0.8) { p.timer = rnd(10, 20); p.anim = 'phone'; return; }
    const prefs = {
      kurt: ['vending', 'fridge', 'microwave', 'table1', 'vending'], dwayne: ['files', 'copier', 'cooler', 'printer'], jimmy: ['cooler', 'pong1', 'couch1', 'printer'], randy: ['pong2', 'cooler', 'couch2'],
      kayla: ['couch2', 'table3', 'cooler'], ryder: ['couch1', 'coffee', 'backcouch'], paige: ['copier', 'coffee', 'table2'], theo: ['coffee', 'window', 'table2'], reed: ['window', 'files', 'vending'],
      agnes: ['files', 'coffee', 'printer'], omar: ['coffee', 'printer', 'table2'], phoebe: ['coffee', 'microwave', 'table3'], sheldon: ['coffee', 'vending'], marty: ['stage', 'cooler', 'coffee', 'backcouch'],
    }[p.def.id] || ['coffee', 'cooler'];
    const breakChance = { sheldon: 0.15, agnes: 0.25, dwayne: 0.3, kurt: 0.55, kayla: 0.5, ryder: 0.5, marty: 0.6 }[p.def.id] ?? 0.35;
    if (Math.random() < breakChance) {
      const free = prefs.filter(s => !BUSY.has(s)); if (free.length) { this.goTo(p, pick(free)); return; }
    }
    // visit a coworker's desk now and then
    if (Math.random() < 0.15) { const other = pick(this.list.filter(o => o !== p && o.atDesk && o.def.id !== 'dj')); const s = this.seatOf(other); const ry = s.ry; const sx = s.x + Math.cos(ry) * 0.75, sz = s.z - Math.sin(ry) * 0.75; this.goTo(p, { p: [sx, sz], ry: Math.atan2(s.x - sx, s.z - sz), node: this.deskNode(other), anim: 'chat', label: 'chatting with ' + other.def.name.split(' ')[0] }, rnd(8, 14)); return; }
    p.timer = rnd(20, 60); p.anim = pick(p.def.id === 'sheldon' ? ['cross', 'cross', 'idle'] : ['type', 'type', 'type', 'phone', 'idle', 'look']);
  }
  meeting() { // the boss calls a meeting: up to 5 people head to the conference room
    const m = this.byId.marty; this.goTo(m, 'confHead', 30);
    const go = this.list.filter(p => !['marty', 'dj', 'paige'].includes(p.def.id) && p.state !== 'walk' && !p.alert).sort(() => Math.random() - 0.5).slice(0, 4);
    go.forEach((p, i) => this.goTo(p, 'conf' + (i + 1), 30));
    return go.map(p => p.def.name.split(' ')[0]);
  }
  gesture(p, g, dur = 2.4) { p.gesture = g; p.gestureT = dur; }
  update(dt, t, music, camPos) {
    const m4 = new THREE.Matrix4();
    this.list.forEach((p, i) => {
      p.phase += dt;
      if (p.state === 'walk') {
        const tgt = p.path[p.pathI]; const dx = tgt.x - p.pos.x, dz = tgt.z - p.pos.z, d = Math.hypot(dx, dz); const sp = p.def.walk * 1.15;
        if (d < sp * dt + 0.02) { p.pos.copy(tgt); p.pathI++; if (p.pathI >= p.path.length) this.arrive(p); }
        else { p.pos.x += dx / d * sp * dt; p.pos.z += dz / d * sp * dt; const want = Math.atan2(dx, dz); let dr = want - p.ry; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); p.ry += dr * Math.min(1, dt * 10); }
      } else { p.timer -= dt; if (p.timer <= 0) this.chooseNext(p); }
      p.status = p.alert ? 'Alert' : (p.state === 'sit' && p.atDesk && ['type', 'phone', 'cross', 'mix', 'mic', 'look'].includes(p.anim)) ? 'Working' : 'Idle';
      // pose target
      const T = this.target(p, t, music, camPos);
      const k = 1 - Math.exp(-dt * 12);
      for (const key of POSE_KEYS) p.pose[key] += (T[key] - p.pose[key]) * k;
      const P = p.pose;
      p.root.position.copy(p.pos); p.root.rotation.y = p.ry;
      p.body.position.y = P.by; p.body.rotation.x = P.brx; p.head.rotation.set(P.hrx, P.hry, P.hrz);
      p.aL.sh.rotation.set(P.lsx, 0, P.lsz); p.aR.sh.rotation.set(P.rsx, 0, P.rsz); p.aL.el.rotation.x = P.lex; p.aR.el.rotation.x = P.rex;
      p.lL.hp.rotation.x = P.lhx; p.lR.hp.rotation.x = P.rhx; p.lL.kn.rotation.x = P.lkx; p.lR.kn.rotation.x = P.rkx;
      m4.makeTranslation(p.pos.x, 0.012, p.pos.z); this.blobs.setMatrixAt(i, m4);
      if (p.gestureT > 0) p.gestureT -= dt; else p.gesture = null;
      if (p.lookCam > 0) p.lookCam -= dt;
    });
    this.blobs.instanceMatrix.needsUpdate = true;
  }
  target(p, t, music, camPos) {
    const T = basePose(); const ph = p.phase; const id = p.def.id;
    if (p.state === 'walk') {
      const w = ph * p.def.walk * 6.2; const s = Math.sin(w);
      T.lhx = s * 0.55; T.rhx = -s * 0.55; T.lkx = Math.max(0, -Math.cos(w)) * 0.9; T.rkx = Math.max(0, Math.cos(w)) * 0.9;
      T.lsx = -s * 0.45; T.rsx = s * 0.45; T.lex = T.rex = -0.35; T.by = 0.9 + Math.abs(Math.cos(w)) * 0.03; T.brx = 0.04;
      if (id === 'dwayne') { T.brx = 0.12; T.lsx *= 1.5; T.rsx *= 1.5; } // power walk
      if (id === 'kurt') { T.by -= 0.02; T.lsz = 0.25; T.rsz = -0.25; }
      if (id === 'marty' && music) { T.hrz = Math.sin(ph * 6) * 0.08; }
      return T;
    }
    if (p.state === 'sit') sitPose(T);
    const a = p.anim;
    const bob = music ? Math.sin(t * 2 * Math.PI * 1.55 + p.def.name.length) : 0; const bobAmt = { randy: 0.16, kayla: 0.12, dj: 0.18, jimmy: 0.07, dwayne: 0.03, agnes: 0.0, sheldon: 0.02, theo: 0.04, kurt: 0.1, marty: 0.14 }[id] ?? 0.07;
    if (a === 'type') { T.lsx = T.rsx = -0.42; T.lex = -1.15 + Math.sin(ph * 17) * 0.06; T.rex = -1.15 + Math.sin(ph * 19 + 1) * 0.06; T.lsz = 0.12; T.rsz = -0.12; T.hrx = 0.12; T.brx = 0.06; }
    else if (a === 'phone') { T.rsx = -0.5; T.rsz = -0.35; T.rex = -2.45; T.lsx = -0.3; T.lex = -0.9; T.hrz = 0.18; T.hry = Math.sin(ph * 0.7) * 0.3; }
    else if (a === 'cross') { T.lsx = T.rsx = -0.6; T.lex = T.rex = -1.0; T.hrx = 0.35; T.rex += Math.sin(ph * 0.8) > 0.9 ? -0.3 : 0; }
    else if (a === 'look') { T.hry = Math.sin(ph * 0.5) * 0.9; T.lsx = T.rsx = -0.3; }
    else if (a === 'mix') { T.lsx = T.rsx = -0.6; T.lex = -1.0 + Math.sin(ph * 3) * 0.15; T.rex = -1.0 + Math.cos(ph * 2.3) * 0.15; T.hrx = 0.25; }
    else if (a === 'mic') { T.brx = 0.12; T.lsx = -0.2; T.lex = -1.9; T.lsz = 0.3; T.rsx = -0.9 + Math.sin(ph * 2) * 0.3; T.rex = -0.6; T.hrx = -0.05; }
    else if (a === 'drink' || a === 'eat') { const sip = (Math.sin(ph * 0.9) > 0.6); T.rsx = sip ? -0.6 : -0.3; T.rex = sip ? -2.3 : -1.2; T.hrx = sip ? -0.2 : 0.05; }
    else if (a === 'fridge') { T.brx = 0.25; T.rsx = -1.1; T.rex = -0.3; T.hrx = 0.3; }
    else if (a === 'copy') { T.rsx = -0.7; T.rex = -0.9 + (Math.sin(ph * 4) > 0.7 ? -0.3 : 0); T.hrx = 0.35; T.lsz = 0.5; T.lex = -1.6; }
    else if (a === 'wait') { T.lsz = 0.55; T.rsz = -0.55; T.lex = T.rex = -1.7; T.hrx = Math.sin(ph * 0.3) * 0.1; }
    else if (a === 'chat') { T.rsx = -0.4 + Math.sin(ph * 2.2) * 0.25; T.rex = -1.1; T.lsx = -0.2 + Math.cos(ph * 1.7) * 0.15; T.lex = -0.8; T.hrz = Math.sin(ph * 1.3) * 0.1; }
    else if (a === 'pong') { const sw = Math.sin(ph * 4.5); T.rsx = -0.6 + sw * 0.6; T.rsz = -0.4; T.rex = -1.2; T.by = 0.85; T.lhx = T.rhx = -0.3; T.lkx = T.rkx = 0.5; T.brx = 0.2; }
    else if (a === 'relax') { T.lsz = 0.5; T.rsz = -0.5; T.lex = T.rex = -0.6; T.brx = -0.2; T.hrx = -0.1; }
    else if (a === 'speech') { this.gestureFallback(p, T, ph); }
    else { T.hry = Math.sin(ph * 0.3) * 0.25; }
    // personality ticks
    if (id === 'jimmy' && p.lookCam > 0 && camPos) { const dx = camPos.x - p.pos.x, dz = camPos.z - p.pos.z; let a2 = Math.atan2(dx, dz) - p.ry; a2 = Math.atan2(Math.sin(a2), Math.cos(a2)); T.hry = Math.max(-1.2, Math.min(1.2, a2)); T.hrx = -0.1; }
    if (id === 'theo' && Math.sin(ph * 0.4) > 0.95) { T.brx = 0.2; T.hrx = 0.4; } // the sigh
    if (id === 'reed' && p.state === 'stand') { T.hry = 0.6; T.hrz = 0.25; }
    if (id === 'dwayne' && p.atDesk && Math.sin(ph * 0.21) > 0.985) { T.rsx = -1.4; T.rex = 0; T.rsz = -0.3; } // karate chop
    if (music && bobAmt) { T.hrx += bob * bobAmt; if (id === 'randy' || id === 'dj' || id === 'kayla') { T.hrz += Math.sin(t * Math.PI * 1.55) * 0.06; if (p.state === 'sit' && a !== 'type') { T.lsx -= 0.2; T.lex += bob * 0.25 - 0.4; } } }
    if (p.gesture) this.applyGesture(p, T, ph);
    return T;
  }
  gestureFallback(p, T, ph) { const g = ['jazz', 'point', 'shrug', 'guns', 'hips'][Math.floor(ph / 2.5) % 5]; p.gesture = p.gesture || null; this.applyGesture({ ...p, gesture: g }, T, ph); }
  applyGesture(p, T, ph) {
    switch (p.gesture) {
      case 'jazz': T.lsx = T.rsx = -0.4; T.lsz = 2.3; T.rsz = -2.3; T.lex = T.rex = -0.6 + Math.sin(ph * 18) * 0.2; T.hrx = -0.15; break;
      case 'point': T.rsx = -1.55; T.rsz = -0.1; T.rex = -0.05; T.hry = -0.15; T.lsz = 0.5; T.lex = -1.6; break;
      case 'shrug': T.lsz = 0.45; T.rsz = -0.45; T.lex = T.rex = -1.6; T.lsx = T.rsx = -0.2; T.hrz = 0.2; T.by += 0.02; break;
      case 'guns': T.lsx = T.rsx = -1.45 + Math.max(0, Math.sin(ph * 9)) * 0.25; T.lex = T.rex = -0.1; T.lsz = 0.15; T.rsz = -0.15; T.hrz = -0.12; break;
      case 'hips': T.lsz = 0.7; T.rsz = -0.7; T.lex = T.rex = -1.9; T.lsx = T.rsx = 0.2; T.brx = -0.08; T.hrx = -0.1; break;
      case 'facepalm': T.rsx = -1.3; T.rex = -2.1; T.hrx = 0.35; break;
      case 'laugh': T.brx = -0.15 + Math.sin(ph * 14) * 0.05; T.hrx = -0.3; T.lsz = 0.3; T.rsz = -0.3; T.lex = T.rex = -1.2; break;
    }
  }
}
function nearestNode(x, z) { let b = null, bd = 1e9; for (const k in N) { const d = Math.hypot(N[k][0] - x, N[k][1] - z); if (d < bd) { bd = d; b = k; } } return b; }
export { N as NODES };
