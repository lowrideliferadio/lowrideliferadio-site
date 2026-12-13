// The office building and every prop, built procedurally and merged per material.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js?v=4';
import * as TX from './textures.js?v=4';

const rand = TX.rand;
export const H = 2.8;           // wall height
const T = 0.14;                 // wall thickness

// ---------- material registry ----------
const MAT = {};
function std(name, o) { const ts = o.ts; delete o.ts; const m = new THREE.MeshStandardMaterial(o); m.userData.ts = ts || 1; m.name = name; MAT[name] = m; return m; }
export function buildMaterials(maxAniso) {
  const a = (t) => { if (t) t.anisotropy = maxAniso; return t; };
  const cp = TX.carpet(); a(cp.map);
  std('carpet', { map: cp.map, normalMap: cp.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.95, ts: 2.4 });
  const cp2 = TX.carpet('#6b4f45', ['#5a4038', '#7a5c50', '#634840']); std('carpetMgr', { map: cp2.map, normalMap: cp2.normalMap, roughness: 0.95, ts: 2.4 });
  const cp3 = TX.carpet('#343842', ['#2a2d34', '#3c414b', '#454a55']); std('carpetBooth', { map: cp3.map, normalMap: cp3.normalMap, roughness: 1, ts: 2 });
  std('lino', { map: TX.linoleum().map, roughness: 0.55, ts: 1.6 });
  std('wall', { map: TX.wallPaint().map, roughness: 0.9, ts: 3 });
  std('wallAccent', { map: TX.wallPaint('#9fb3c4').map, roughness: 0.9, ts: 3 });
  std('wallBrk', { map: TX.wallPaint('#e4d6a8').map, roughness: 0.9, ts: 3 });
  std('wallExt', { map: TX.wallPaint('#b9a58a').map, roughness: 0.95, ts: 3 });
  std('trim', { color: 0x4a4038, roughness: 0.7 });
  std('ceiling', { map: TX.ceilingTile().map, roughness: 1, ts: 0.6, side: THREE.FrontSide });
  std('fluoro', { color: 0xffffff, emissive: 0xfff0d8, emissiveIntensity: 1.2, roughness: 0.4 });
  const wf = TX.woodFloor(); a(wf.map); std('woodFloor', { map: wf.map, normalMap: wf.normalMap, normalScale: new THREE.Vector2(0.8, 0.8), roughnessMap: wf.roughnessMap, roughness: 1, metalness: 0, ts: 1.7 });
  std('felt', { color: 0x1f6b4a, roughness: 1 });
  std('feltRed', { color: 0x7a1e26, roughness: 1 });
  std('brass', { color: 0xc89b4a, metalness: 0.9, roughness: 0.35 });
  std('warmLamp', { color: 0xfff2d6, emissive: 0xffc77a, emissiveIntensity: 2.2, roughness: 0.4 });
  std('lampShade', { color: 0x1d3b2c, metalness: 0.4, roughness: 0.45, side: THREE.DoubleSide });
  const fbr = TX.fabric('#b2483a'); std('fabricRed', { map: fbr.map, normalMap: fbr.normalMap, roughness: 1, ts: 0.5 });
  std('ivory', { color: 0xf3ead6, roughness: 0.3 });
  std('wood', { map: TX.wood().map, roughness: 0.6, ts: 1.4 });
  std('woodDark', { map: TX.wood('#5b3a24', '#3a2414').map, roughness: 0.55, ts: 1.4 });
  std('lam', { map: TX.laminate().map, roughness: 0.55, ts: 1 });
  std('lamGray', { map: TX.laminate('#9a9a94').map, roughness: 0.6, ts: 1 });
  const fb = TX.fabric(); std('fabric', { map: fb.map, normalMap: fb.normalMap, roughness: 1, ts: 0.6 });
  const fb2 = TX.fabric('#8a6f5c'); std('fabricBrown', { map: fb2.map, normalMap: fb2.normalMap, roughness: 1, ts: 0.6 });
  const fb3 = TX.fabric('#3d4a5c'); std('fabricNavy', { map: fb3.map, normalMap: fb3.normalMap, roughness: 1, ts: 0.6 });
  std('metal', { map: TX.brushed('#8d939a').map, metalness: 0.6, roughness: 0.45, ts: 0.8 });
  std('metalDark', { color: 0x3a3d42, metalness: 0.5, roughness: 0.5 });
  std('chrome', { color: 0xd8dde3, metalness: 1, roughness: 0.18 });
  std('black', { color: 0x1a1b1e, roughness: 0.6 });
  std('beige', { color: 0xd6ccb4, roughness: 0.55 });
  std('white', { color: 0xf2f0ea, roughness: 0.5 });
  std('paper', { color: 0xfbfaf5, roughness: 0.9 });
  std('cardboard', { color: 0xb08a5a, roughness: 0.95 });
  std('red', { color: 0xb3202a, roughness: 0.5 });
  std('yellow', { color: 0xf2d24b, roughness: 0.6 });
  std('blue', { color: 0x2a5db0, roughness: 0.5 });
  std('green', { color: 0x2f7d3a, roughness: 0.8 });
  std('leaf', { color: 0x3f8f3a, roughness: 0.8, flatShading: true });
  std('leafDark', { color: 0x2b6a2e, roughness: 0.8, flatShading: true });
  std('pot', { color: 0xa8582f, roughness: 0.85 });
  std('waterJug', { color: 0x7fb7e6, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.75 });
  std('glass', { color: 0xbfd8e6, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false });
  std('windowGlass', { color: 0x9cc6e8, emissive: 0x6ea0cc, emissiveIntensity: 0.35, roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false });
  std('blinds', { map: TX.blinds().map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, ts: 1 });
  const fm = TX.foam(); std('foam', { map: fm.map, normalMap: fm.normalMap, normalScale: new THREE.Vector2(1.5, 1.5), roughness: 1, ts: 0.6 });
  std('foamRed', { map: fm.map, normalMap: fm.normalMap, color: 0xff6a5a, roughness: 1, ts: 0.6 });
  std('rubber', { color: 0x222222, roughness: 0.9 });
  std('jello', { color: 0xf5c400, emissive: 0x6a4a00, emissiveIntensity: 0.3, roughness: 0.15, transparent: true, opacity: 0.62, depthWrite: false });
  std('beet', { color: 0x7a1233, roughness: 0.6, flatShading: true });
  std('pink', { color: 0xe86aa5, roughness: 0.5 });
  std('asphalt', { color: 0x2b2d31, roughness: 1 });
  std('grass', { color: 0x4d6b35, roughness: 1 });
  std('concrete', { color: 0x9a968d, roughness: 1 });
  std('slab', { color: 0x6e6a62, roughness: 1 });
  std('onair', { color: 0x330000, emissive: 0xff1a2a, emissiveIntensity: 0.15, roughness: 0.4 });
  std('ledGreen', { color: 0x002200, emissive: 0x33ff66, emissiveIntensity: 1.5 });
  std('alert', { color: 0xff2030, emissive: 0xff1020, emissiveIntensity: 1.2, transparent: true, opacity: 0.5, depthWrite: false });
  std('screenOff', { color: 0x0b0d12, roughness: 0.2, metalness: 0.3 });
  std('vending', { color: 0x23232a, roughness: 0.4 });
  std('skin1', { color: 0xf1c6a5 }); // unused placeholders for kit consistency
  return MAT;
}

// ---------- geometry kit (transform stack + per-material merge) ----------
function worldUV(g, sx, sy, sz, ts) {
  const uv = g.attributes.uv; const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / ts, uv.getY(i) * dims[f][1] / ts); }
}
export class Kit {
  constructor() { this.parts = new Map(); this.m = new THREE.Matrix4(); this.st = []; this.foot = []; }
  push(x = 0, y = 0, z = 0, ry = 0) { this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); return this; }
  pop() { this.m = this.st.pop(); return this; }
  add(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = null) {
    const l = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), s || new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(l); g.applyMatrix4(this.m);
    if (g.index) g = g.toNonIndexed();
    const m = typeof mat === 'string' ? MAT[mat] : mat;
    if (!this.parts.has(m)) this.parts.set(m, []); this.parts.get(m).push(g); return g;
  }
  // box with bottom at y
  box(mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d); const m = typeof mat === 'string' ? MAT[mat] : mat; worldUV(g, w, h, d, m.userData.ts || 1);
    return this.add(m, g, x, y + h / 2, z, rx, ry, rz);
  }
  cyl(mat, rt, rb, h, x, y, z, seg = 10, rx = 0, rz = 0) { return this.add(mat, new THREE.CylinderGeometry(rt, rb, h, seg), x, y + h / 2, z, rx, 0, rz); }
  sph(mat, r, x, y, z, ws = 8, hs = 6, sx = 1, sy = 1, sz = 1) { return this.add(mat, new THREE.SphereGeometry(r, ws, hs), x, y, z, 0, 0, 0, new THREE.Vector3(sx, sy, sz)); }
  plane(mat, w, h, x, y, z, rx = 0, ry = 0) { return this.add(mat, new THREE.PlaneGeometry(w, h), x, y, z, rx, ry, 0); }
  torus(mat, r, t, x, y, z, rx = 0, ry = 0, arc = Math.PI * 2) { return this.add(mat, new THREE.TorusGeometry(r, t, 5, 10, arc), x, y, z, rx, ry, 0); }
  // contact-shadow footprint (world space) for the AO decals
  // thin box lying on a surface: bottom sinks 4mm into the surface, top stays where it was
  flat(mat, w, h, d, x, y, z, ry = 0) { return this.box(mat, w, h + 0.004, d, x, y - 0.004, z, ry); }
  shadow(w, d, x, z, ry = 0, k = 1) { const p = new THREE.Vector3(x, 0, z).applyMatrix4(this.m); const e = new THREE.Euler().setFromRotationMatrix(this.m); this.foot.push([w, d, p.x, p.z, ry + e.y, k]); }
  build(parent, { cast = true, receive = true } = {}) {
    const meshes = [];
    for (const [m, gs] of this.parts) {
      const g = mergeGeometries(gs, false); gs.forEach(x => x.dispose());
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = cast && !m.transparent; mesh.receiveShadow = receive; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      parent.add(mesh); meshes.push(mesh);
    }
    this.parts.clear(); return meshes;
  }
}

// ---------- prop library ----------
function plant(k, x, z, s = 1, tall = false) {
  k.cyl('pot', 0.2 * s, 0.15 * s, 0.32 * s, x, 0, z, 10); k.cyl('black', 0.19 * s, 0.19 * s, 0.02, x, 0.3 * s, z, 10);
  const n = tall ? 9 : 6;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28 + rand(), r = (0.08 + rand() * 0.12) * s, y = (0.45 + (tall ? i * 0.12 : rand() * 0.3)) * s;
    k.add(i % 2 ? 'leaf' : 'leafDark', new THREE.ConeGeometry(0.16 * s, 0.5 * s, 5), x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6);
  }
  k.shadow(0.5 * s, 0.5 * s, x, z);
}
function mug(k, x, y, z, mat = 'white') { k.cyl(mat, 0.04, 0.035, 0.1, x, y, z, 8); k.torus(mat, 0.03, 0.008, x + 0.045, y + 0.05, z, 0, 0); k.cyl('woodDark', 0.034, 0.034, 0.005, x, y + 0.09, z, 8); }
function paperStack(k, x, y, z, n = 3) { for (let i = 0; i < n; i++) k.box(i % 4 === 3 ? 'yellow' : 'paper', 0.22, 0.012, 0.3, x + (rand() - 0.5) * 0.03, y + 0.002 + i * 0.014, z + (rand() - 0.5) * 0.03, (rand() - 0.5) * 0.25); }
function stapler(k, x, y, z, r = 0) { k.box('red', 0.05, 0.03, 0.16, x, y, z, r); k.box('metalDark', 0.045, 0.012, 0.15, x, y + 0.03, z, r); }
function phone(k, x, y, z, r = 0) { k.push(x, y, z, r); k.box('black', 0.2, 0.05, 0.18, 0, 0, 0, 0, -0.15); k.box('black', 0.06, 0.04, 0.2, -0.06, 0.05, 0); k.box('lamGray', 0.09, 0.005, 0.07, 0.04, 0.055, 0.02); k.pop(); }
function frame(k, x, y, z, r = 0, mat = 'woodDark') { k.push(x, y, z, r); k.box(mat, 0.14, 0.11, 0.015, 0, 0, 0, 0, -0.25); k.box('blue', 0.11, 0.08, 0.005, 0, 0.015, 0.012, 0, -0.25); k.pop(); }
function crt(k, x, y, z, r, screenMat) {
  k.push(x, y, z, r);
  k.box('beige', 0.42, 0.36, 0.34, 0, 0.06, 0); k.box('beige', 0.3, 0.26, 0.12, 0, 0.1, -0.22); k.box('beige', 0.24, 0.05, 0.2, 0, 0, 0);
  k.plane(screenMat, 0.34, 0.27, 0, 0.245, 0.175); k.box('ledGreen', 0.012, 0.012, 0.01, 0.17, 0.08, 0.17);
  k.box('yellow', 0.05, 0.05, 0.004, 0.19, 0.33, 0.173); k.box('pink', 0.05, 0.05, 0.004, -0.18, 0.12, 0.173);
  k.pop();
}
function lcd(k, x, y, z, r, screenMat) { k.push(x, y, z, r); k.box('black', 0.5, 0.32, 0.03, 0, 0.12, 0); k.plane(screenMat, 0.46, 0.28, 0, 0.28, 0.019); k.box('black', 0.04, 0.12, 0.04, 0, 0, -0.03); k.box('black', 0.2, 0.012, 0.15, 0, 0, -0.03); k.pop(); }
function keyboard(k, x, y, z, r = 0) { k.push(x, y, z, r); k.box('beige', 0.42, 0.025, 0.15, 0, 0, 0, 0, 0.06); k.box('beige', 0.06, 0.02, 0.09, 0.3, 0, 0.02); k.pop(); }
export function officeChair(k, x, z, r = 0, mat = 'black') {
  k.push(x, 0, z, r);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; k.box('metalDark', 0.04, 0.03, 0.28, Math.sin(a) * 0.13, 0.04, Math.cos(a) * 0.13, a); k.cyl('rubber', 0.025, 0.025, 0.04, Math.sin(a) * 0.27, 0, Math.cos(a) * 0.27, 6); }
  k.cyl('chrome', 0.025, 0.025, 0.36, 0, 0.06, 0, 6); k.box(mat, 0.46, 0.08, 0.44, 0, 0.42, 0); k.box(mat, 0.44, 0.5, 0.07, 0, 0.55, -0.24, 0, -0.08); k.box('metalDark', 0.04, 0.2, 0.04, 0, 0.42, -0.23);
  k.box('black', 0.04, 0.03, 0.26, -0.24, 0.62, 0); k.box('black', 0.04, 0.03, 0.26, 0.24, 0.62, 0); k.box('metalDark', 0.025, 0.14, 0.025, -0.24, 0.48, -0.02); k.box('metalDark', 0.025, 0.14, 0.025, 0.24, 0.48, -0.02);
  k.shadow(0.6, 0.6, 0, 0, 0, 0.7); k.pop();
}
function sideChair(k, x, z, r = 0, mat = 'fabricNavy') { k.push(x, 0, z, r); for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) k.box('metalDark', 0.03, 0.45, 0.03, a, 0, b); k.box(mat, 0.46, 0.07, 0.46, 0, 0.45, 0); k.box(mat, 0.46, 0.42, 0.06, 0, 0.5, -0.22); k.shadow(0.55, 0.55, 0, 0); k.pop(); }
function fileCab(k, x, z, r = 0, n = 4, mat = 'metal') {
  k.push(x, 0, z, r); const h = n * 0.33; k.box(mat, 0.46, h, 0.62, 0, 0, 0);
  for (let i = 0; i < n; i++) { k.box('lamGray', 0.4, 0.28, 0.01, 0, 0.03 + i * 0.33, 0.31); k.box('chrome', 0.12, 0.02, 0.03, 0, 0.22 + i * 0.33, 0.32); k.box('paper', 0.06, 0.03, 0.005, 0, 0.27 + i * 0.33, 0.316); }
  k.shadow(0.6, 0.8, 0, 0); k.pop(); return h;
}
function bookshelf(k, x, z, r = 0, w = 0.9) {
  k.push(x, 0, z, r); k.box('woodDark', w, 1.9, 0.34, 0, 0, 0);
  const cols = ['red', 'blue', 'black', 'yellow', 'green', 'paper', 'beige'];
  for (let s = 0; s < 5; s++) { k.box('wood', w - 0.06, 0.02, 0.3, 0, 0.08 + s * 0.36, 0.03); let bx = -w / 2 + 0.06; while (bx < w / 2 - 0.1) { const bw = 0.04 + rand() * 0.05, bh = 0.2 + rand() * 0.1; if (rand() > 0.12) k.box(cols[(rand() * cols.length) | 0], bw, bh, 0.24, bx + bw / 2, 0.1 + s * 0.36, 0.04, 0, 0, rand() > 0.9 ? 0.3 : 0); bx += bw + 0.005; } }
  k.shadow(w + 0.1, 0.5, 0, 0); k.pop();
}
function paperBoxes(k, x, z, rows = 3, cols = 2) { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (j === rows - 1 && rand() > 0.6) continue; k.box('cardboard', 0.45, 0.28, 0.32, x + i * 0.47, j * 0.285, z, (rand() - 0.5) * 0.06); k.box('paper', 0.2, 0.08, 0.002, x + i * 0.47, j * 0.285 + 0.1, z + 0.161); } k.shadow(cols * 0.5, 0.45, x + (cols - 1) * 0.23, z); }
function trash(k, x, z) { k.cyl('metalDark', 0.13, 0.11, 0.32, x, 0, z, 8); k.sph('paper', 0.05, x + 0.02, 0.33, z, 5, 4); }

// Standard desk with clutter. opts: {screen, mon:'crt'|'lcd', w, mat, extras(k)}; returns world seat info
function desk(k, d) {
  const w = d.w || 1.4, dp = 0.76, top = 0.74;
  k.push(d.x, 0, d.z, d.ry || 0);
  const mat = d.mat || 'lam';
  k.box(mat, w, 0.04, dp, 0, top - 0.04, 0); k.box('metalDark', w - 0.02, 0.03, dp - 0.04, 0, top - 0.07, 0);
  k.box(mat, 0.04, top - 0.04, dp - 0.06, -w / 2 + 0.03, 0, 0); k.box('lamGray', 0.42, top - 0.1, dp - 0.08, w / 2 - 0.24, 0, 0.0);
  for (let i = 0; i < 3; i++) { k.box('lamGray', 0.4, 0.18, 0.01, w / 2 - 0.24, 0.05 + i * 0.2, -dp / 2 + 0.03); k.box('chrome', 0.1, 0.015, 0.02, w / 2 - 0.24, 0.17 + i * 0.2, -dp / 2 + 0.02); }
  k.box(mat, w - 0.5, 0.4, 0.02, -0.2, 0.25, dp / 2 - 0.03); // modesty panel
  // monitor + keyboard face the sitter (sitter at local -z, looking +z)
  if (d.mon === 'lcd') lcd(k, -0.1, top, 0.15, Math.PI, d.screen); else crt(k, -0.1, top, 0.12, Math.PI, d.screen);
  keyboard(k, -0.1, top, -0.18, Math.PI); k.box('black', 0.06, 0.02, 0.09, 0.22, top, -0.18); k.flat('fabricNavy', 0.22, 0.004, 0.18, 0.24, top, -0.18);
  if (rand() > 0.2) paperStack(k, -w / 2 + 0.2, top, 0.05, 2 + ((rand() * 5) | 0));
  if (rand() > 0.3) mug(k, 0.42, top, -0.05, rand() > 0.5 ? 'white' : 'blue');
  phone(k, w / 2 - 0.2, top, 0.18, Math.PI + 0.3);
  if (rand() > 0.4) frame(k, 0.25, top, 0.25, Math.PI - 0.4);
  if (rand() > 0.5) stapler(k, -0.45, top, -0.15, rand());
  k.cyl('black', 0.035, 0.03, 0.1, -w / 2 + 0.1, top, 0.28, 6); for (let i = 0; i < 3; i++) k.cyl(['blue', 'red', 'black'][i], 0.004, 0.004, 0.14, -w / 2 + 0.09 + i * 0.01, top + 0.02, 0.28, 4);
  k.box('lamGray', 0.3, 0.06, 0.24, w / 2 - 0.25, top, -0.05 + 0.1); paperStack(k, w / 2 - 0.25, top + 0.02, 0.05, 1);
  if (d.extras) d.extras(k, top, w);
  trash(k, w / 2 + 0.15, 0.2);
  k.shadow(w + 0.1, dp + 0.1, 0, 0);
  if (!d.noChair) officeChair(k, 0, -0.62, 0.05 * (rand() - 0.5), d.chair || 'black');
  k.pop();
  const s = new THREE.Vector3(0, 0, -0.62).applyAxisAngle(new THREE.Vector3(0, 1, 0), d.ry || 0).add(new THREE.Vector3(d.x, 0, d.z));
  return { x: s.x, z: s.z, ry: d.ry || 0, deskX: d.x, deskZ: d.z, top };
}

function divider(k, x, z, len, ry = 0, h = 1.15) { k.push(x, 0, z, ry); k.box('fabric', len, h, 0.06, 0, 0, 0); k.box('metalDark', len + 0.02, 0.03, 0.08, 0, h, 0); k.box('metalDark', 0.04, h, 0.08, -len / 2, 0, 0); k.box('metalDark', 0.04, h, 0.08, len / 2, 0, 0); k.pop(); }

// ---------- walls ----------
// Each wall: {axis:'x'|'z', c (constant coord), lo, hi, upper meshes, decor meshes}
function wallSegments(k, axis, c, lo, hi, y0, y1, mat, gaps = []) {
  let cur = lo; const pieces = [];
  for (const [a, b] of gaps.sort((p, q) => p[0] - q[0])) { if (a > cur) pieces.push([cur, a]); cur = b; }
  if (cur < hi) pieces.push([cur, hi]);
  for (const [a, b] of pieces) {
    const len = b - a, mid = (a + b) / 2;
    if (axis === 'z') k.box(mat, len, y1 - y0, T, mid, y0, c); else k.box(mat, T, y1 - y0, len, c, y0, mid);
  }
}

export function buildWorld(scene, maxAniso, isMobile) {
  buildMaterials(maxAniso);
  const root = new THREE.Group(); scene.add(root);
  const k = new Kit();
  const out = { walls: [], seats: {}, alerts: {}, screens: {}, anim: {}, ceiling: null };
  const scr = {}; for (const kind of ['sheet', 'mail', 'code', 'cross', 'sol', 'chart', 'beet', 'cat', 'pink', 'dash']) scr[kind] = new THREE.MeshBasicMaterial({ map: TX.screen(kind), toneMapped: false });
  out.screenMats = scr;

  // ground, slab, parking lot
  k.box('grass', 70, 0.02, 60, 0, -0.3, 0); k.box('asphalt', 46, 0.02, 9, 0, -0.27, 14.5); k.box('concrete', 34, 0.04, 2.2, 0, -0.27, 10.3);
  for (let i = -5; i <= 5; i++) k.box('white', 0.1, 0.005, 3.2, i * 3.2, -0.244, 15.2);
  k.box('slab', 28.6, 0.28, 18.6, 0, -0.3, 0); // top 20mm under the carpet top
  // floors
  k.box('carpet', 28, 0.02, 18, 0, -0.02, 0);
  k.box('woodFloor', 6, 0.02, 6, -11, -0.004, 6); // 16mm step above the carpet
  k.box('woodFloor', 8.55, 0.02, 4.1, 3.225, -0.004, 6.95); // lounge planks
  k.box('carpetMgr', 7, 0.02, 6, 10.5, -0.004, -6);
  k.box('carpetBooth', 5.5, 0.02, 4.5, 11.25, -0.004, 6.75);
  // baseboards everywhere along exterior
  for (const [ax, c, lo, hi] of [['z', -9 + T, -14, 14], ['z', 9 - T, -14, 14], ['x', -14 + T, -9, 9], ['x', 14 - T, -9, 9]]) {
    if (ax === 'z') k.box('trim', hi - lo, 0.1, 0.03, (lo + hi) / 2, 0, c); else k.box('trim', 0.03, 0.1, hi - lo, c, 0, (lo + hi) / 2);
  }

  // ---- exterior walls (upper parts hide when they block the view) ----
  const mkWall = (axis, c, lo, hi, opts = {}) => {
    const kb = k; // base strip goes into main kit
    wallSegments(kb, axis, c, lo, hi, 0, 0.45, opts.mat || 'wallExt', opts.doors || []);
    const ku = new Kit(); const kd = new Kit();
    const winGaps = (opts.windows || []).map(([m, w]) => [m - w / 2, m + w / 2]);
    // under-window strip, piers, header
    wallSegments(ku, axis, c, lo, hi, 0.45, 0.9, opts.mat || 'wallExt', opts.doors || []);
    wallSegments(ku, axis, c, lo, hi, 0.9, 2.3, opts.mat || 'wallExt', [...winGaps, ...(opts.doors || [])]);
    wallSegments(ku, axis, c, lo, hi, 2.3, H, opts.mat || 'wallExt', []);
    const inward = opts.inward; // +1/-1: direction toward interior along the normal axis
    for (const [m, w] of opts.windows || []) {
      const p = (along, y, n) => axis === 'z' ? [along, y, c + n * inward] : [c + n * inward, y, along];
      const ry = axis === 'z' ? 0 : Math.PI / 2;
      const [gx, gy, gz] = p(m, 1.6, 0); ku.plane('windowGlass', w, 1.4, gx, gy, gz, 0, ry);
      const [sx, sy, sz] = p(m, 0.9, 0.12); ku.box('white', axis === 'z' ? w + 0.1 : 0.2, 0.04, axis === 'z' ? 0.2 : w + 0.1, sx, sy, sz);
      const drop = 0.55 + rand() * 0.6; const [bx, by, bz] = p(m, 2.3 - drop / 2, 0.11); ku.plane('blinds', w - 0.04, drop, bx, by, bz, 0, ry);
      const [hx, hy, hz] = p(m, 2.3, 0.11); ku.box('white', axis === 'z' ? w : 0.05, 0.05, axis === 'z' ? 0.05 : w, hx, hy - 0.05, hz);
      for (const s of [-1, 1]) { const [mx, my, mz] = p(m + s * w / 2, 0.9, 0); ku.box('metalDark', axis === 'z' ? 0.05 : 0.18, 1.4, axis === 'z' ? 0.18 : 0.05, mx, my, mz); }
    }
    if (opts.decor) opts.decor(kd);
    const up = ku.build(root), dec = kd.build(root, { cast: false });
    out.walls.push({ axis, c, lo, hi, meshes: up, decor: dec, exterior: true, inward });
  };
  const winsX = []; for (let x = -12.5; x <= 12.5; x += 2.5) winsX.push([x, 1.5]);
  const winsZ = []; for (let z = -7.5; z <= 7.5; z += 2.5) winsZ.push([z, 1.5]);
  out.decorMats = {};
  mkWall('z', -9, -14.07, 14.07, { windows: winsX, inward: 1, decor: (kd) => {
    // conference room whiteboard + manager office diploma on the back wall
    kd.plane(new THREE.MeshStandardMaterial({ map: TX.whiteboard([['Q4 SYNERGY SUMMIT', '#c0262d', 28], ['1. Sell paper', '#1d3f8f'], ['2. Sell MORE paper', '#1d3f8f'], ['3. Laugh at boss jokes (mandatory)', '#1a7a3a'], ['Ideas: paperless paper??  NO.', '#333'], ['Pizza Friday = morale + 300%', '#c0262d']]), roughness: 0.3 }), 3.2, 1.3, -10.5, 1.55, -8.9);
    kd.box('metal', 3.3, 1.4, 0.03, -10.5, 0.9, -8.92); kd.box('metal', 3.2, 0.04, 0.12, -10.5, 0.88, -8.86);
  } });
  mkWall('z', 9, -14.07, 14.07, { windows: winsX.filter(w => Math.abs(w[0] + 11) > 1.5), inward: -1 });
  mkWall('x', -14, -9, 9, { windows: winsZ.filter(w => Math.abs(w[0]) > 1.6), doors: [[-0.9, 0.9]], inward: 1 });
  mkWall('x', 14, -9, 9, { windows: winsZ.filter(w => w[0] < 4), inward: -1, mat: 'wallExt', decor: (kd) => {
    // booth wall: acoustic foam, now-playing screen, Lowride poster + skull badge
    for (let z = 4.9; z < 8.8; z += 0.62) for (let y = 0.95; y < 2.6; y += 0.62) kd.box((Math.round(z * 10 + y * 10) % 3 === 0) ? 'foamRed' : 'foam', 0.07, 0.6, 0.6, 13.89, y, z);
    out.boothScreenTex = TX.boothScreen();
    kd.box('black', 0.06, 0.72, 1.24, 13.84, 1.55, 6.8); kd.plane(new THREE.MeshBasicMaterial({ map: out.boothScreenTex, toneMapped: false }), 1.18, 0.62, 13.8, 1.91, 6.8, 0, -Math.PI / 2);
    kd.plane(new THREE.MeshStandardMaterial({ map: TX.poster({ title: 'LOWRIDE LIFE RADIO', body: 'Austin South Side · 24/7 · low and slow', img: '../assets/brand/llr-full.webp', bg: '#0d1626', accent: '#e3b23c' }), roughness: 0.5 }), 0.75, 1.0, 13.83, 1.75, 5.05, 0, -Math.PI / 2);
    kd.plane(new THREE.MeshStandardMaterial({ map: TX.poster({ title: '', img: '../assets/now-logo-428.webp', bg: '#000', accent: '#e3b23c', h: 256 }), roughness: 0.5 }), 0.62, 0.62, 13.83, 1.75, 8.55, 0, -Math.PI / 2);
  } });

  // ---- interior opaque walls (break room) ----
  const mkInner = (axis, c, lo, hi, doors, mat, decor) => {
    const ku = new Kit(), kd = new Kit();
    wallSegments(ku, axis, c, lo, hi, 0, H, mat, doors);
    for (const [a, b] of doors) { const m = (a + b) / 2, w = b - a; if (axis === 'z') ku.box(mat, w, H - 2.1, T, m, 2.1, c); else ku.box(mat, T, H - 2.1, w, c, 2.1, m); }
    if (decor) decor(kd);
    out.walls.push({ axis, c, lo, hi, meshes: ku.build(root), decor: kd.build(root, { cast: false }), exterior: false });
  };
  const pm = (o) => new THREE.MeshStandardMaterial({ map: TX.poster(o), roughness: 0.55 });
  mkInner('z', 3, -14, -8, [], 'wallBrk', (kd) => {
    kd.plane(pm({ title: 'MICROWAVE RULES', body: 'No fish. No popcorn after 2pm. Cover your chili, Kurt. We know it was you. — Mgmt', bg: '#fff8e1', fg: '#3b2f1a', accent: '#c0262d', font: 'Arial, sans-serif' }), 0.6, 0.8, -12.4, 1.6, 3.08);
    kd.plane(pm({ title: 'PARTY PLANNING', body: 'Next meeting: whenever Agnes says. Theme: NOT luau again.', bg: '#ffe4ef', fg: '#5a1d3a', accent: '#e05297', font: 'Arial, sans-serif' }), 0.55, 0.72, -9.5, 1.6, 3.08);
    // copier side (bullpen side of the wall)
    // cork board full of notes on the bullpen side
    kd.box('woodDark', 1.3, 0.85, 0.03, -9.4, 1.15, 2.93); kd.box('cardboard', 1.22, 0.77, 0.02, -9.4, 1.19, 2.915);
    for (let i = 0; i < 9; i++) { kd.box(['paper', 'yellow', 'pink', 'paper', 'blue'][i % 5], 0.16 + rand() * 0.1, 0.18 + rand() * 0.08, 0.005, -9.9 + (i % 3) * 0.45 + rand() * 0.08, 1.25 + Math.floor(i / 3) * 0.22, 2.9, (rand() - 0.5) * 0.3); kd.sph('red', 0.012, -9.88 + (i % 3) * 0.45, 1.44 + Math.floor(i / 3) * 0.22, 2.895, 4, 3); }
    kd.plane(pm({ title: 'COPIER JAMMED?', body: 'Kick gently. Then call Reed. Do not call Reed.', bg: '#e7eef7', fg: '#1d2a3a', accent: '#2a5db0', font: 'Arial, sans-serif' }), 0.5, 0.66, -11.2, 1.7, 2.92, 0, Math.PI);
  });
  mkInner('x', -8, 3, 9, [[3.6, 4.6]], 'wallAccent', (kd) => {
    kd.plane(pm({ title: 'LOWRIDE LIFE', body: 'The official station of the South Austin branch. Keep it locked.', img: '../assets/now-logo-428.webp', bg: '#0b1220', accent: '#e3b23c' }), 0.9, 1.2, -7.92, 1.6, 6.0, 0, Math.PI / 2);
    kd.plane(pm({ title: 'SYNERGY', body: "It's like energy, but somebody added a Y and a meeting.", bg: '#1b2a44', accent: '#e3b23c' }), 0.6, 0.8, -7.92, 1.6, 7.9, 0, Math.PI / 2);
    kd.plane(pm({ title: 'PERSEVERANCE', body: 'The copier jams. You do not.', bg: '#2a1f3d', accent: '#d9a6ff' }), 0.6, 0.8, -8.08, 1.6, 6.0, 0, -Math.PI / 2);
  });
  // annex partition (half-height glass above 1.1m keeps the annex visible)
  wallSegments(k, 'x', 7.5, -3, 4.5, 0, 1.1, 'wallAccent', [[0.2, 2.0]]);
  wallSegments(k, 'x', 7.5, -3, 4.5, 1.1, 1.16, 'trim', [[0.2, 2.0]]);

  // ---- glass walls: conference, manager, booth ----
  const glassWall = (axis, c, lo, hi, doors, blinds = true) => {
    const kg = new Kit();
    const pieces = []; let cur = lo; for (const [a, b] of doors) { pieces.push([cur, a]); cur = b; } pieces.push([cur, hi]);
    for (const [a, b] of pieces) {
      const len = b - a, mid = (a + b) / 2;
      if (axis === 'z') { k.box('metalDark', len, 0.1, 0.08, mid, 0, c); k.box('metal', len, 0.04, 0.06, mid, H - 0.04, c); kg.plane('glass', len, H - 0.18, mid, H / 2, c); }
      else { k.box('metalDark', 0.08, 0.1, len, c, 0, mid); k.box('metal', 0.06, 0.04, len, c, H - 0.04, mid); kg.plane('glass', len, H - 0.18, c, H / 2, mid, 0, Math.PI / 2); }
      for (let s = a; s <= b + 0.001; s += Math.max(1.2, len / Math.ceil(len / 2.0))) { if (axis === 'z') k.box('metal', 0.035, H, 0.06, s, 0, c); else k.box('metal', 0.06, H, 0.035, c, 0, s); }
      if (blinds) { const bh = 0.5; if (axis === 'z') k.plane('blinds', len - 0.1, bh, mid, H - 0.1 - bh / 2, c + 0.06); else k.plane('blinds', len - 0.1, bh, c + 0.06, H - 0.1 - bh / 2, mid, 0, Math.PI / 2); }
    }
    for (const [a, b] of doors) { const m = (a + b) / 2; if (axis === 'z') { k.box('metalDark', b - a, 0.7, 0.1, m, 2.1, c); kg.plane('glass', b - a - 0.08, 2.0, m + 0.3, 1.05, c + 0.35, 0, 1.2); } else { k.box('metalDark', 0.1, 0.7, b - a, c, 2.1, m); kg.plane('glass', b - a - 0.08, 2.0, c - 0.35, 1.05, m - 0.3, 0, Math.PI / 2 + 1.2); } }
    kg.build(root, { cast: false, receive: false });
  };
  glassWall('z', -3, -14, -7, [[-8.6, -7.6]]);
  glassWall('x', -7, -9, -3, []);
  glassWall('z', -3, 7, 14, []);
  glassWall('x', 7, -9, -3, [[-4.4, -3.4]]);
  glassWall('z', 4.5, 8.5, 14, [[9.3, 10.3]], false);
  glassWall('x', 8.5, 4.5, 9, [], false);
  // glass on top of the annex partition
  { const kg = new Kit(); kg.plane('glass', 3.2, 1.6, 7.5, 1.95, -1.4, 0, Math.PI / 2); kg.plane('glass', 2.5, 1.6, 7.5, 1.95, 3.25, 0, Math.PI / 2); kg.build(root, { cast: false, receive: false }); }
  // ON AIR sign above the booth door (and the one on the desk)
  k.box('black', 0.62, 0.22, 0.08, 9.8, 2.42, 4.43);
  const onAirMat = MAT.onair; const onAirTex = TX.label('ON AIR', { w: 256, h: 96, bg: '#2a0004', fg: '#ff3b47', font: 'bold 56px sans-serif' });
  const onAirFace = new THREE.MeshStandardMaterial({ map: onAirTex, emissiveMap: onAirTex, emissive: 0xffffff, emissiveIntensity: 0.15, roughness: 0.4 });
  k.plane(onAirFace, 0.56, 0.18, 9.8, 2.53, 4.38, 0, Math.PI);
  k.plane(onAirFace, 0.56, 0.18, 9.8, 2.53, 4.48, 0, 0);
  out.onAir = onAirFace;

  // ---- reception ----
  k.push(-11, 0, -2.0, 0);
  k.box('woodDark', 2.2, 1.08, 0.12, 0, 0, 0.42); k.box('wood', 2.3, 0.05, 0.36, 0, 1.08, 0.42); k.box('woodDark', 0.12, 1.08, 0.9, -1.04, 0, 0);
  k.box('lam', 2.0, 0.04, 0.7, 0.05, 0.72, 0); k.shadow(2.5, 1.2, 0, 0);
  // candy jar, sign-in sheet, flowers, phone headset
  k.cyl('glass', 0.09, 0.08, 0.2, 0.6, 1.13, 0.42, 10); k.sph('red', 0.05, 0.6, 1.18, 0.42, 6, 5); k.sph('yellow', 0.04, 0.63, 1.2, 0.4, 6, 5); k.sph('blue', 0.04, 0.57, 1.2, 0.45, 6, 5);
  k.flat('paper', 0.22, 0.01, 0.3, -0.3, 1.13, 0.42, 0.1); k.cyl('blue', 0.003, 0.003, 0.14, -0.2, 1.14, 0.42, 4, 0, 1.4);
  k.cyl('glass', 0.05, 0.05, 0.18, -0.8, 1.13, 0.42, 8); for (let i = 0; i < 5; i++) k.sph(i % 2 ? 'pink' : 'yellow', 0.04, -0.8 + (rand() - 0.5) * 0.08, 1.36 + rand() * 0.05, 0.42 + (rand() - 0.5) * 0.08, 5, 4);
  k.pop();
  out.seats.paige = (() => { const k2 = k; crt(k2, -11.3, 0.72, -1.8, Math.PI, scr.mail); keyboard(k2, -11.3, 0.72, -2.15, Math.PI); phone(k2, -10.5, 0.72, -1.9, Math.PI); k2.flat('lamGray', 0.4, 0.01, 0.3, -10.6, 0.76, -2.2); return { x: -11.2, z: -2.62, ry: 0, deskX: -11.2, deskZ: -2.0, top: 0.74 }; })();
  officeChair(k, -11.2, -2.62, 0);
  // little watercolor easel behind reception
  k.push(-12.6, 0, -2.6, 0.6); k.box('wood', 0.03, 1.3, 0.03, -0.2, 0, 0, 0, 0.1); k.box('wood', 0.03, 1.3, 0.03, 0.2, 0, 0, 0, -0.1); k.box('paper', 0.5, 0.4, 0.02, 0, 0.75, 0.05, 0, -0.1); k.box('blue', 0.3, 0.12, 0.005, 0, 0.88, 0.065, 0, -0.1); k.pop();
  // lobby chairs + plant by the entrance, coat rack
  sideChair(k, -13.3, 2.0 - 0.3, Math.PI / 2, 'fabricBrown'); plant(k, -13.4, -2.4, 1.2, true);
  k.cyl('woodDark', 0.025, 0.025, 1.75, -13.5, 0, 1.0, 6); for (let i = 0; i < 4; i++) k.box('woodDark', 0.03, 0.03, 0.25, -13.5, 1.65, 1.0, i * 1.57, 0.5); k.cyl('woodDark', 0.22, 0.25, 0.04, -13.5, 0, 1.0, 8); k.box('fabricBrown', 0.3, 0.6, 0.12, -13.42, 1.0, 1.05);

  // copier against the break-room wall + supply shelf
  k.push(-12.3, 0, 2.55, Math.PI);
  k.box('white', 1.0, 0.9, 0.65, 0, 0, 0); k.box('lamGray', 1.0, 0.12, 0.65, 0, 0.9, 0); k.box('metalDark', 0.32, 0.03, 0.22, 0.25, 1.02, 0.18, 0, -0.3);
  k.box('lamGray', 0.9, 0.08, 0.02, 0, 0.2, 0.33); k.box('lamGray', 0.9, 0.08, 0.02, 0, 0.42, 0.33); k.box('paper', 0.3, 0.06, 0.25, -0.62, 0.7, 0); k.box('ledGreen', 0.03, 0.02, 0.01, 0.38, 1.06, 0.28);
  k.flat('beige', 0.25, 0.01, 0.35, 0, 1.03, 0, 0.3); k.shadow(1.2, 0.9, 0, 0); k.pop();
  paperBoxes(k, -13.6, 2.6, 2, 1);
  // water cooler by the break-room door
  k.box('white', 0.34, 0.95, 0.34, -7.45, 0, 2.3); k.cyl('waterJug', 0.15, 0.15, 0.42, -7.45, 0.97, 2.3, 10); k.box('blue', 0.05, 0.05, 0.03, -7.36, 0.7, 2.47); k.box('red', 0.05, 0.05, 0.03, -7.54, 0.7, 2.47); k.shadow(0.5, 0.5, -7.45, 2.3);
  k.cyl('white', 0.04, 0.03, 0.25, -7.2, 0.95, 2.4, 6);

  // ---- break room ----
  // counter + cabinets along the left wall
  k.push(-13.6, 0, 6.2, Math.PI / 2);
  k.box('wood', 3.2, 0.86, 0.6, 0, 0, 0); k.box('lamGray', 3.24, 0.04, 0.64, 0, 0.86, 0); for (let i = -1.2; i <= 1.2; i += 0.6) { k.box('woodDark', 0.55, 0.7, 0.01, i, 0.08, 0.305); k.box('chrome', 0.08, 0.015, 0.02, i, 0.68, 0.31); }
  k.box('chrome', 0.5, 0.02, 0.4, 0.6, 0.86, 0); k.cyl('chrome', 0.012, 0.012, 0.25, 0.6, 0.88, -0.2, 6); k.box('chrome', 0.02, 0.02, 0.15, 0.6, 1.12, -0.13);
  k.box('wood', 3.2, 0.7, 0.35, 0, 1.6, -0.12); for (let i = -1.2; i <= 1.2; i += 0.6) k.box('woodDark', 0.55, 0.62, 0.01, i, 1.64, 0.06);
  // microwave + coffee maker + toaster
  k.box('black', 0.5, 0.3, 0.38, -0.6, 0.9, -0.02); k.box('screenOff', 0.3, 0.2, 0.01, -0.66, 0.95, 0.17); k.box('ledGreen', 0.06, 0.02, 0.005, -0.42, 1.12, 0.175);
  k.box('black', 0.22, 0.36, 0.25, -1.2, 0.9, 0); k.cyl('glass', 0.07, 0.07, 0.14, -1.2, 0.92, 0.06, 8); k.cyl('woodDark', 0.065, 0.065, 0.07, -1.2, 0.92, 0.06, 8);
  mug(k, -1.45, 0.9, 0.12); mug(k, -0.95, 0.9, 0.15, 'red');
  k.box('chrome', 0.25, 0.18, 0.16, 1.2, 0.9, 0.05);
  k.pop(); k.shadow(0.7, 3.4, -13.6, 6.2);
  // fridge with magnets and a passive-aggressive note
  k.push(-13.55, 0, 3.75, Math.PI / 2);
  k.box('white', 0.78, 1.82, 0.72, 0, 0, 0); k.box('lamGray', 0.76, 0.01, 0.01, 0, 1.2, 0.365); k.box('chrome', 0.03, 0.4, 0.04, 0.32, 1.32, 0.38); k.box('chrome', 0.03, 0.5, 0.04, 0.32, 0.6, 0.38);
  k.box('paper', 0.18, 0.22, 0.005, -0.12, 1.45, 0.362); k.box('yellow', 0.1, 0.1, 0.005, 0.1, 1.6, 0.362); k.box('red', 0.04, 0.04, 0.01, -0.12, 1.56, 0.365); k.box('blue', 0.04, 0.04, 0.01, 0.0, 0.9, 0.365); k.box('pink', 0.12, 0.16, 0.005, -0.15, 0.85, 0.362);
  k.shadow(0.9, 0.9, 0, 0); k.pop();
  const noteMat = new THREE.MeshBasicMaterial({ map: TX.label('LABEL YOUR FOOD', { w: 256, h: 64, bg: '#fffef6', fg: '#c0262d', font: 'bold 26px sans-serif' }) });
  k.plane(noteMat, 0.36, 0.09, -13.17, 1.32, 3.86, 0, Math.PI / 2);
  // vending machine with a lit front
  const vt = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#10141c'; g.fillRect(0, 0, 128, 256); const cols = ['#e33', '#fc3', '#3a6', '#39f', '#f6c', '#f93']; for (let r = 0; r < 6; r++) for (let q = 0; q < 4; q++) { g.fillStyle = cols[(r + q * 2) % 6]; g.fillRect(8 + q * 22, 14 + r * 34, 16, 22); g.fillStyle = '#ccd'; g.fillRect(8 + q * 22, 38 + r * 34, 16, 2); } g.fillStyle = '#9ab'; g.fillRect(104, 20, 18, 60); g.fillStyle = '#000'; g.fillRect(8, 222, 90, 26); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  k.push(-8.55, 0, 8.2, -Math.PI / 2); k.box('vending', 0.95, 1.85, 0.8, 0, 0, 0); k.plane(new THREE.MeshStandardMaterial({ map: vt, emissiveMap: vt, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.2 }), 0.86, 1.7, 0, 0.98, 0.41); k.box('red', 0.95, 0.1, 0.81, 0, 1.75, 0); k.shadow(1.1, 1.0, 0, 0); k.pop();
  // round table + chairs + trash/recycling
  k.cyl('lam', 0.65, 0.65, 0.04, -11, 0.72, 6.6, 16); k.cyl('metalDark', 0.04, 0.04, 0.72, -11, 0, 6.6, 6); k.cyl('metalDark', 0.32, 0.32, 0.03, -11, 0, 6.6, 10); k.shadow(1.5, 1.5, -11, 6.6);
  const brkChairs = [[-11, 5.75, 0], [-11, 7.45, Math.PI], [-11.85, 6.6, Math.PI / 2], [-10.15, 6.6, -Math.PI / 2]]; for (const [x, z, r] of brkChairs) sideChair(k, x, z, r, 'red');
  k.flat('paper', 0.3, 0.005, 0.25, -11.1, 0.76, 6.5, 0.4); mug(k, -10.8, 0.76, 6.7, 'blue'); k.box('cardboard', 0.4, 0.06, 0.4, -11.2, 0.76, 6.8, 0.2); k.flat('yellow', 0.38, 0.005, 0.38, -11.2, 0.822, 6.8, 0.2);
  trash(k, -8.5, 5.0); k.box('blue', 0.35, 0.6, 0.3, -8.5, 0, 5.5); plant(k, -13.4, 8.4, 1.0);

  // ---- conference room ----
  k.push(-10.5, 0, -6.0, 0);
  k.box('woodDark', 3.6, 0.05, 1.3, 0, 0.72, 0); k.box('metalDark', 0.12, 0.72, 0.6, -1.2, 0, 0); k.box('metalDark', 0.12, 0.72, 0.6, 1.2, 0, 0); k.shadow(4, 1.7, 0, 0);
  for (let i = -1.2; i <= 1.21; i += 0.8) { officeChair(k, i, -0.95, 0); officeChair(k, i, 0.95, Math.PI); }
  officeChair(k, -2.2, 0, Math.PI / 2); k.box('black', 0.25, 0.1, 0.25, 0, 0.77, 0); k.box('metalDark', 0.08, 0.02, 0.08, 0, 0.87, 0);
  paperStack(k, -0.8, 0.77, 0.3, 2); paperStack(k, 0.6, 0.77, -0.3, 3); k.box('cardboard', 0.32, 0.05, 0.32, 1.4, 0.77, 0.1, 0.3);
  k.pop();
  k.box('black', 0.06, 0.72, 1.25, -13.88, 1.2, -6); k.plane(scr.chart, 1.15, 0.62, -13.84, 1.56, -6, 0, Math.PI / 2);
  plant(k, -13.4, -3.5, 1.1, true); k.box('wood', 1.2, 0.8, 0.45, -13.6, 0, -8.4, Math.PI / 2); mug(k, -13.6, 0.8, -8.2); k.box('chrome', 0.3, 0.3, 0.2, -13.6, 0.8, -8.7);

  // ---- manager's office ----
  out.seats.marty = desk(k, { x: 11, z: -6.4, ry: 0, w: 1.8, mat: 'woodDark', screen: scr.sol, mon: 'crt', chair: 'black', extras: (kk, top, w) => {
    kk.box('woodDark', 0.36, 0.08, 0.06, 0.3, top, 0.3); kk.cyl('yellow', 0.06, 0.08, 0.04, -0.62, top, 0.25, 8); kk.cyl('yellow', 0.015, 0.015, 0.16, -0.62, top + 0.04, 0.25, 6); kk.sph('yellow', 0.05, -0.62, top + 0.24, 0.25, 6, 5); // "improv" trophy
  } });
  const bossMug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.12, 14, 1, true), new THREE.MeshStandardMaterial({ map: TX.mugTex("WORLD'S BEST BOSS"), roughness: 0.35, side: THREE.DoubleSide }));
  bossMug.position.set(11.45, 0.8, -6.55); bossMug.rotation.y = -0.4; root.add(bossMug);
  { const kk = new Kit(); kk.torus('white', 0.035, 0.009, 11.45 - 0.05, 0.8, -6.55 + 0.02, 0, 0.4); kk.cyl('white', 0.045, 0.045, 0.005, 11.45, 0.741, -6.55, 12); kk.build(root); }
  for (const x of [10.4, 11.6]) sideChair(k, x, -5.3, Math.PI, 'fabricBrown');
  bookshelf(k, 13.75, -7.6, -Math.PI / 2, 1.1); fileCab(k, 13.65, -4.0, -Math.PI / 2, 4, 'woodDark'); plant(k, 13.4, -8.5, 1.2, true);
  // couch along the glass
  k.push(9.0, 0, -8.45, 0); k.box('fabricNavy', 2.0, 0.42, 0.8, 0, 0, 0); k.box('fabricNavy', 2.0, 0.5, 0.2, 0, 0.42, -0.3); k.box('fabricNavy', 0.2, 0.25, 0.8, -1.0, 0.42, 0); k.box('fabricNavy', 0.2, 0.25, 0.8, 1.0, 0.42, 0); k.box('red', 0.4, 0.3, 0.1, 0.6, 0.45, -0.15, 0.3); k.shadow(2.2, 1.0, 0, 0); k.pop();
  // framed things on the back wall inside the office
  const dipl = pm({ title: 'CERTIFICATE', body: 'Marty Scoville completed Improv Level 1 (attempt #4). "Yes, and... please stop."', bg: '#fbf6e6', fg: '#3b2f1a', accent: '#a07a2a' });
  k.box('woodDark', 0.62, 0.48, 0.03, 9.6, 1.3, -8.92); k.plane(dipl, 0.56, 0.42, 9.6, 1.54, -8.9);
  k.box('woodDark', 0.62, 0.8, 0.03, 12.2, 1.3, -8.92); k.plane(pm({ title: 'LEADERSHIP', body: 'Lead like nobody is watching. (They are. The blinds are open.)', bg: '#13233b', accent: '#e3b23c' }), 0.56, 0.74, 12.2, 1.7, -8.9);

  // ---- bullpen ----
  const S = {};
  S.jimmy = desk(k, { x: -3, z: -1.6, ry: 0, screen: scr.sheet, extras: (kk, top) => { kk.flat('paper', 0.12, 0.002, 0.05, 0.1, top + 0.01, 0.2, 0.7); kk.add('paper', new THREE.ConeGeometry(0.04, 0.16, 3), 0.45, top + 0.02, 0.15, Math.PI / 2, 0.6, 0); } });
  S.dwayne = desk(k, { x: -3, z: -0.4, ry: Math.PI, screen: scr.beet, extras: (kk, top) => {
    kk.sph('beet', 0.06, 0.45, top + 0.06, 0.1, 6, 5); kk.add('leaf', new THREE.ConeGeometry(0.03, 0.12, 4), 0.45, top + 0.16, 0.1);
    kk.box('metalDark', 0.08, 0.05, 0.08, -0.45, top, 0.2); // bobblehead base
  } });
  S.randy = desk(k, { x: 0.5, z: -1.6, ry: 0, screen: scr.mail, extras: (kk, top) => { kk.box('red', 0.08, 0.02, 0.5, 0.5, top, 0.15, 0.4); kk.cyl('woodDark', 0.09, 0.09, 0.05, 0.5, top + 0.02, 0.0, 8); } });
  S.phoebe = desk(k, { x: 0.5, z: -0.4, ry: Math.PI, screen: scr.mail, extras: (kk, top) => { kk.cyl('cardboard', 0.12, 0.1, 0.12, 0.45, top, 0.12, 8); kk.sph('pink', 0.05, 0.43, top + 0.13, 0.12, 6, 5); kk.sph('blue', 0.045, 0.49, top + 0.12, 0.1, 6, 5); } });
  S.sheldon = desk(k, { x: 4, z: -1.6, ry: 0, screen: scr.cross, extras: (kk, top) => { kk.box('paper', 0.36, 0.006, 0.26, -0.45, top + 0.06, -0.1, 0.2); kk.cyl('yellow', 0.005, 0.005, 0.15, -0.4, top + 0.07, -0.15, 4, 0, 1.5); } });
  S.reed = desk(k, { x: 4, z: -0.4, ry: Math.PI, screen: scr.sol, mon: 'crt', extras: (kk, top) => { kk.cyl('white', 0.1, 0.07, 0.06, 0.45, top, 0.1, 10); for (let i = 0; i < 8; i++) kk.sph('leaf', 0.015, 0.45 + (rand() - 0.5) * 0.1, top + 0.06, 0.1 + (rand() - 0.5) * 0.1, 4, 3); } });
  // dividers between facing desks, side walls of each pod
  for (const x of [-3, 0.5, 4]) { divider(k, x, -1.0, 1.5, 0, 1.0); divider(k, x - 0.78, -1.0, 2.0, Math.PI / 2, 1.0); }
  divider(k, 4.78, -1.0, 2.0, Math.PI / 2, 1.0);
  // Jell-O stapler on Dwayne's desk (stapler in the main kit, jelly as its own translucent mesh)
  const jx = -3 - 0.45 + 0.9, jz = -0.4 - 0.1; stapler(k, jx, 0.76, jz, 0.3);
  const jello = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.22), MAT.jello); jello.position.set(jx, 0.79, jz); jello.rotation.y = 0.3; root.add(jello);
  // bobblehead on Dwayne's desk (head bobs with the music)
  const bob = new THREE.Group(); bob.position.set(-3 + 0.45, 0.82, -0.4 - 0.2);
  const bobBody = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.07, 6), MAT.yellow); bobBody.position.y = 0.035; bob.add(bobBody);
  const bobHead = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf1c6a5 })); bobHead.position.y = 0.1; bob.add(bobHead);
  const bobHair = new THREE.Mesh(new THREE.SphereGeometry(0.037, 8, 4, 0, 6.3, 0, 1.3), MAT.black); bobHead.add(bobHair);
  root.add(bob); out.anim.bobHead = bobHead;
  // back area: filing cabinets, paper stock, lounge couch and plants
  for (let i = 0; i < 6; i++) fileCab(k, -6.2 + i * 0.5, -8.55, 0, 4);
  paperBoxes(k, -2.6, -8.6, 3, 3); paperBoxes(k, 1.4, -8.6, 2, 2);
  const brand = pm({ title: 'LOWRIDE PAPER CO.', body: 'South Austin Branch. We put the "pulp" in "pulp fiction." Legally distinct.', bg: '#0f2a3d', accent: '#e3b23c' });
  k.box('woodDark', 1.2, 0.85, 0.03, 4.4, 1.1, -8.92); k.plane(brand, 1.1, 0.78, 4.4, 1.52, -8.9);
  bookshelf(k, 6.2, -8.65, 0, 1.0); plant(k, -6.6, -3.6, 1.1, true); plant(k, 6.6, -3.6, 1.0);
  k.push(2.6, 0, -5.4, 0); k.box('fabricBrown', 1.8, 0.42, 0.8, 0, 0, 0); k.box('fabricBrown', 1.8, 0.45, 0.2, 0, 0.42, -0.3); k.box('fabricBrown', 0.2, 0.22, 0.8, -0.9, 0.42, 0); k.box('fabricBrown', 0.2, 0.22, 0.8, 0.9, 0.42, 0); k.shadow(2, 1, 0, 0); k.pop();
  k.box('wood', 0.9, 0.38, 0.5, 2.6, 0, -4.4); k.flat('paper', 0.25, 0.01, 0.3, 2.5, 0.38, -4.4, 0.5); k.shadow(1, 0.6, 2.6, -4.4);
  k.box('lamGray', 1.0, 0.75, 0.6, -1.2, 0, -5.3); k.box('white', 0.55, 0.32, 0.45, -1.2, 0.75, -5.3); k.box('paper', 0.3, 0.02, 0.2, -1.2, 1.07, -5.25); k.shadow(1.1, 0.8, -1.2, -5.3); // printer
  // wall clock + exit sign + fire extinguisher (on interior glass mullion zones)
  const clockMat = new THREE.MeshBasicMaterial({ map: TX.label('12', { w: 64, h: 64, bg: '#f8f8f2', fg: '#222', font: 'bold 18px sans-serif' }) });
  k.add(clockMat, new THREE.CircleGeometry(0.17, 16), -1, 2.3, -8.92); out.clock = { x: -1, y: 2.3, z: -8.9 };
  k.box('red', 0.12, 0.38, 0.12, -6.75, 0.2, -2.8); k.box('black', 0.05, 0.1, 0.05, -6.75, 0.58, -2.8);

  // ---- accounting ----
  S.agnes = desk(k, { x: -5.8, z: 6.0, ry: 0, screen: scr.cat, extras: (kk, top) => { for (let i = 0; i < 3; i++) { kk.box(['white', 'black', 'cardboard'][i], 0.05, 0.06, 0.09, 0.3 + i * 0.12, top, 0.25); kk.box(['white', 'black', 'cardboard'][i], 0.04, 0.04, 0.04, 0.3 + i * 0.12, top + 0.06, 0.29); } } });
  S.omar = desk(k, { x: -3.5, z: 6.0, ry: 0, screen: scr.sheet, mon: 'lcd' });
  S.kurt = desk(k, { x: -1.2, z: 6.0, ry: 0, screen: scr.chart, extras: (kk, top) => { kk.cyl('glass', 0.08, 0.08, 0.18, 0.45, top, 0.1, 10); for (let i = 0; i < 9; i++) kk.sph(['red', 'yellow', 'blue', 'green'][i % 4], 0.022, 0.45 + (rand() - 0.5) * 0.08, top + 0.03 + rand() * 0.1, 0.1 + (rand() - 0.5) * 0.08, 5, 4); } });
  for (const x of [-4.65, -2.35]) divider(k, x, 6.0, 1.3, Math.PI / 2, 1.1);
  divider(k, -3.5, 6.75, 6.6, 0, 1.1);
  for (let i = 0; i < 3; i++) fileCab(k, -7.3, 5.2 + i * 0.55, Math.PI / 2, 2);

  // ---- lounge: pool table, foosball, bean bag, couch (warm wood + glass) ----
  k.push(2.0, 0, 7.3, 0);
  k.box('woodDark', 2.5, 0.16, 1.45, 0, 0.64, 0); k.box('felt', 2.24, 0.02, 1.2, 0, 0.8, 0);
  for (const s of [-1, 1]) { k.box('woodDark', 2.5, 0.06, 0.12, 0, 0.8, s * 0.665); k.box('woodDark', 0.12, 0.06, 1.45, s * 1.19, 0.8, 0); k.box('felt', 2.1, 0.035, 0.03, 0, 0.82, s * 0.59); k.box('felt', 0.03, 0.035, 1.06, s * 1.105, 0.82, 0); }
  for (const [a, b] of [[-1.1, -0.55], [1.1, -0.55], [-1.1, 0.55], [1.1, 0.55]]) { k.box('woodDark', 0.16, 0.64, 0.16, a, 0, b); k.box('brass', 0.18, 0.04, 0.18, a, 0.0, b); }
  for (const [a, b] of [[-1.1, -0.57], [0, -0.6], [1.1, -0.57], [-1.1, 0.57], [0, 0.6], [1.1, 0.57]]) k.cyl('black', 0.05, 0.05, 0.03, a, 0.805, b, 10);
  { const cols = ['ivory', 'yellow', 'blue', 'red', 'pink', 'red', 'green', 'black', 'yellow', 'blue']; let n = 0; for (let r = 0; r < 4; r++) for (let j = 0; j <= r; j++) { if (n >= cols.length) break; k.sph(cols[n === 0 ? 1 : n], 0.028, 0.45 + r * 0.05, 0.838, (j - r / 2) * 0.058, 8, 6); n++; } k.sph('ivory', 0.028, -0.55, 0.838, 0.05, 8, 6); }
  k.box('woodDark', 1.45, 0.02, 0.025, -0.15, 0.85, 0.3, 0.12); // cue on the table
  k.shadow(2.8, 1.7, 0, 0); k.pop();
  // cue rack on the glass partition
  k.push(-0.9, 0, 7.6, Math.PI / 2); k.box('woodDark', 0.7, 0.08, 0.08, 0, 0.3, 0); k.box('woodDark', 0.7, 0.08, 0.1, 0, 1.45, 0); for (let i = 0; i < 4; i++) k.box(i % 2 ? 'woodDark' : 'wood', 0.025, 1.45, 0.025, -0.25 + i * 0.16, 0.3, 0.02); k.pop();
  // foosball
  k.push(5.6, 0, 5.4, 0);
  k.box('woodDark', 1.4, 0.26, 0.76, 0, 0.62, 0); k.box('felt', 1.3, 0.01, 0.66, 0, 0.7, 0); k.box('white', 0.01, 0.002, 0.66, 0, 0.711, 0);
  for (const s of [-1, 1]) { k.box('black', 0.06, 0.12, 0.24, s * 0.68, 0.7, 0); k.box('woodDark', 0.14, 0.62, 0.62, s * 0.6, 0, 0); }
  for (let i = 0; i < 8; i++) { const x = -0.56 + i * 0.16; k.add('chrome', new THREE.CylinderGeometry(0.008, 0.008, 1.05, 6), x, 0.8, 0, Math.PI / 2); k.add('black', new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), x, 0.8, i % 2 ? 0.58 : -0.58, Math.PI / 2); const n = [1, 2, 5, 3, 3, 5, 2, 1][i]; for (let j = 0; j < n; j++) { const z = (j - (n - 1) / 2) * (0.6 / Math.max(n, 2)); k.box(i < 4 === (i % 2 === 0) ? 'red' : 'blue', 0.03, 0.12, 0.05, x, 0.72, z); } }
  k.sph('white', 0.018, 0.1, 0.73, 0.08, 6, 5); k.shadow(1.6, 1.0, 0, 0); k.pop();
  // bean bag + side lamp
  k.sph('fabricRed', 0.5, 7.0, 0.27, 6.95, 12, 9, 1.05, 0.58, 1.0); k.sph('fabricRed', 0.3, 7.12, 0.55, 6.95, 10, 7, 0.9, 0.55, 1.1); k.shadow(1.0, 1.0, 7.0, 6.95);
  k.cyl('brass', 0.12, 0.14, 0.03, 7.25, 0, 8.4, 10); k.cyl('brass', 0.012, 0.012, 1.4, 7.25, 0.03, 8.4, 6); k.cyl('warmLamp', 0.16, 0.2, 0.26, 7.25, 1.38, 8.4, 12);
  // glass wall between accounting and the lounge
  glassWall('x', -1.05, 6.9, 9, [], false);
  k.push(6.2, 0, 8.35, Math.PI); k.box('fabricNavy', 2.0, 0.42, 0.8, 0, 0, 0); k.box('fabricNavy', 2.0, 0.5, 0.2, 0, 0.42, -0.3); k.box('fabricNavy', 0.2, 0.25, 0.8, -1, 0.42, 0); k.box('fabricNavy', 0.2, 0.25, 0.8, 1, 0.42, 0); k.box('yellow', 0.38, 0.3, 0.1, -0.6, 0.45, -0.15, -0.3); k.shadow(2.2, 1, 0, 0); k.pop();
  k.box('wood', 1.0, 0.38, 0.55, 6.2, 0, 7.35); k.shadow(1.1, 0.7, 6.2, 7.35); k.flat('paper', 0.25, 0.01, 0.3, 6.0, 0.38, 7.3, 0.3);
  plant(k, 7.2, 5.0, 1.2, true); plant(k, -6.8, 1.8, 0.9);
  // it's the holidays: a slightly sad office tree with lights, and garland on reception
  k.cyl('red', 0.25, 0.25, 0.25, -0.2, 0, 8.4, 8); for (let i = 0; i < 4; i++) k.add('leafDark', new THREE.ConeGeometry(0.62 - i * 0.13, 0.62, 8), -0.2, 0.5 + i * 0.36, 8.4);
  k.add('yellow', new THREE.OctahedronGeometry(0.08), -0.2, 1.95, 8.4); k.shadow(1.2, 1.2, -0.2, 8.4);
  { const lights = new THREE.Group(); const cols = [0xff3344, 0x33ff77, 0x3399ff, 0xffcc33]; const lm = cols.map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4 })); const lg = new THREE.SphereGeometry(0.035, 6, 4);
    for (let i = 0; i < 26; i++) { const y = 0.45 + rand() * 1.35, rr = (0.62 - (y - 0.4) * 0.36) * 0.95, a = rand() * 6.28; const m = new THREE.Mesh(lg, lm[i % 4]); m.position.set(-0.2 + Math.cos(a) * rr, y, 8.4 + Math.sin(a) * rr); lights.add(m); }
    for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(lg, lm[i % 4]); m.position.set(-12.1 + i * 0.125, 1.1 + Math.sin(i * 0.9) * 0.03, -1.56); lights.add(m); }
    root.add(lights); out.anim.lights = lm; }
  for (let i = 0; i < 3; i++) k.box(['red', 'blue', 'yellow'][i], 0.3, 0.22, 0.3, -0.75 + i * 0.35, 0, 8.0 + (i % 2) * 0.2, i * 0.4);

  // ---- annex ----
  S.kayla = desk(k, { x: 9.6, z: -1.6, ry: Math.PI, screen: scr.pink, mon: 'lcd', chair: 'red', extras: (kk, top) => { kk.flat('pink', 0.22, 0.01, 0.3, -0.45, top, 0.1, 0.4); kk.box('pink', 0.15, 0.2, 0.1, 0.45, top, 0.2); } });
  S.theo = desk(k, { x: 12.6, z: -1.6, ry: Math.PI, screen: scr.mail, extras: (kk, top) => { kk.box('cardboard', 0.25, 0.22, 0.2, 0.45, top, 0.15); kk.box('black', 0.1, 0.01, 0.02, 0.45, top + 0.22, 0.15); kk.box('white', 0.3, 0.08, 0.06, -0.3, top, 0.32); } });
  S.ryder = desk(k, { x: 11.2, z: 3.0, ry: 0, screen: scr.code, mon: 'lcd', extras: (kk, top) => { kk.flat('metal', 0.32, 0.015, 0.22, 0.4, top, -0.05); kk.box('metal', 0.32, 0.2, 0.01, 0.4, top + 0.01, 0.06, 0, -0.3); } });
  fileCab(k, 13.65, -2.5, -Math.PI / 2, 4); fileCab(k, 13.65, -1.9, -Math.PI / 2, 4); fileCab(k, 13.65, 0.3, -Math.PI / 2, 2); paperBoxes(k, 13.3, 1.4, 2, 1); plant(k, 8.0, -2.6, 0.9);
  const hrSign = new THREE.MeshBasicMaterial({ map: TX.label('HUMAN RESOURCES', { w: 256, h: 48, bg: '#1d2a3a', fg: '#e7eef7', font: 'bold 22px sans-serif' }) });
  k.plane(hrSign, 0.9, 0.17, 12.6, 1.35, -3.0 + 0.08);

  // ---- radio booth ----
  k.push(13.35, 0, 6.8, -Math.PI / 2);
  k.box('woodDark', 2.6, 0.05, 0.8, 0, 0.74, 0); k.box('black', 2.6, 0.7, 0.05, 0, 0.04, -0.36); k.box('black', 0.05, 0.74, 0.75, -1.28, 0, 0); k.box('black', 0.05, 0.74, 0.75, 1.28, 0, 0);
  // mixing desk with faders, knobs and meter strip
  k.box('metalDark', 0.9, 0.08, 0.5, 0, 0.79, 0.05, 0, 0.12);
  for (let i = 0; i < 8; i++) { k.box('black', 0.02, 0.006, 0.16, -0.36 + i * 0.1, 0.85, 0.13); k.box(i < 6 ? 'white' : 'red', 0.04, 0.02, 0.025, -0.36 + i * 0.1, 0.855, 0.1 + (i % 3) * 0.03); for (let j = 0; j < 3; j++) k.cyl(['red', 'yellow', 'blue'][j], 0.012, 0.012, 0.02, -0.36 + i * 0.1, 0.86 + j * 0.008, -0.05 - j * 0.06, 6); }
  // studio monitors on the desk ends
  for (const s of [-1, 1]) { k.box('black', 0.24, 0.36, 0.26, s * 0.95, 0.79, -0.15, -s * 0.25); k.cyl('metalDark', 0.07, 0.07, 0.02, s * 0.95 - s * 0.0, 0.9, -0.02, 10, Math.PI / 2); k.cyl('metalDark', 0.035, 0.035, 0.02, s * 0.95, 1.06, -0.02, 8, Math.PI / 2); }
  // computer screen + keyboard
  lcd(k, -0.55, 0.76, -0.25, 0, scr.dash); k.flat('black', 0.36, 0.02, 0.12, -0.55, 0.77, 0.25);
  // mic arm with pop filter
  k.cyl('metalDark', 0.04, 0.04, 0.06, 0.55, 0.77, -0.3, 8); k.box('metalDark', 0.025, 0.5, 0.025, 0.55, 0.82, -0.3, 0, 0.35); k.box('metalDark', 0.025, 0.45, 0.025, 0.55, 1.25, -0.2, 0, -1.0);
  k.cyl('black', 0.035, 0.035, 0.16, 0.55, 1.18, 0.12, 10, Math.PI / 2.4); k.cyl('chrome', 0.04, 0.04, 0.03, 0.55, 1.2, 0.18, 10, Math.PI / 2.4);
  k.torus('black', 0.065, 0.006, 0.55, 1.26, 0.27, 0, 0); k.add(new THREE.MeshStandardMaterial({ color: 0x111111, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), new THREE.CircleGeometry(0.062, 12), 0.55, 1.26, 0.27);
  // headphones hanging + records crate
  k.torus('black', 0.08, 0.012, 1.1, 1.0, 0.36, 0, 0, Math.PI); k.box('black', 0.04, 0.08, 0.06, 1.02, 0.92, 0.36); k.box('black', 0.04, 0.08, 0.06, 1.18, 0.92, 0.36);
  k.pop();
  k.push(12.6, 0, 8.6, 0); k.box('woodDark', 0.6, 0.35, 0.36, 0, 0, 0); for (let i = 0; i < 9; i++) k.box(['black', 'red', 'blue', 'yellow'][i % 4], 0.32, 0.32, 0.01, 0, 0.05, -0.15 + i * 0.035, 0, 0.05); k.pop();
  // floor speaker stands + bass traps + guest couch
  for (const z of [5.0, 8.6]) { k.cyl('metalDark', 0.02, 0.02, 1.0, 13.5, 0, z, 6); k.cyl('metalDark', 0.15, 0.18, 0.03, 13.5, 0, z, 8); k.box('black', 0.3, 0.45, 0.3, 13.5, 1.0, z); k.shadow(0.4, 0.4, 13.5, z); }
  k.box('foam', 0.5, 2.5, 0.5, 13.7, 0, 4.8); k.box('foam', 0.5, 2.5, 0.5, 13.7, 0, 8.75);
  k.push(9.6, 0, 7.6, Math.PI / 2); k.box('fabricBrown', 1.6, 0.42, 0.75, 0, 0, 0); k.box('fabricBrown', 1.6, 0.48, 0.18, 0, 0.42, -0.28); k.shadow(1.8, 1, 0, 0); k.pop();
  officeChair(k, 12.6, 6.8, Math.PI / 2, 'red');
  out.seats.dj = { x: 12.6, z: 6.8, ry: Math.PI / 2, deskX: 13.35, deskZ: 6.8, top: 0.74 };
  // desk ON AIR light
  const onAirLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), new THREE.MeshStandardMaterial({ map: onAirTex, emissiveMap: onAirTex, emissive: 0xffffff, emissiveIntensity: 0.15 }));
  onAirLamp.position.set(13.75, 1.05, 7.75); onAirLamp.rotation.y = -Math.PI / 2; root.add(onAirLamp); out.onAirLamp = onAirLamp;
  // mixer meters: two animated LED bars
  const meters = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.12, 0.02), MAT.ledGreen); m.geometry.translate(0, 0.06, 0); m.position.set(13.3 - 0.33, 0.9, 6.8 - 0.36 + i * 0.04); root.add(m); meters.push(m); } out.anim.meters = meters;

  Object.assign(out.seats, S);
  // alert pads: a red glow on each assigned desk top
  const alertGeo = new THREE.PlaneGeometry(1.0, 0.6); alertGeo.rotateX(-Math.PI / 2);
  for (const [id, s] of Object.entries(out.seats)) {
    const m = new THREE.Mesh(alertGeo, MAT.alert); m.position.set(s.deskX, (s.top || 0.74) + 0.012, s.deskZ); m.rotation.y = s.ry; m.visible = false; m.renderOrder = 3; root.add(m); out.alerts[id] = m;
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), MAT.alert); l.position.set(0, 0.06, 0.3); m.add(l);
  }

  // ---- drop ceiling (faces down: invisible from the dollhouse view, visible when walking) ----
  const kc = new Kit();
  kc.plane('ceiling', 28, 18, 0, H - 0.01, 0, Math.PI / 2);
  // warm wood ceiling baffles over the lounge and break room
  for (let x = -0.8; x < 7.4; x += 0.32) kc.box('wood', 0.07, 0.16, 3.9, x, H - 0.18, 6.95);
  for (let z = 3.2; z < 8.9; z += 0.32) kc.box('wood', 5.8, 0.16, 0.07, -11, H - 0.18, z);
  for (let x = -12; x <= 12; x += 2.4) for (let z = -7.2; z <= 7.2; z += 2.4) kc.plane('fluoro', 0.6, 1.2, x + 0.6, H - 0.02, z, Math.PI / 2);
  out.ceiling = kc.build(root, { cast: false, receive: false });
  out.anim.fans = [];
  const fanMat = MAT.woodDark, fanMetal = MAT.brass;
  for (const [fx, fz] of [[5.0, 8.1], [-11, 4.6], [-11, 7.8]]) {
    const kf = new Kit(); kf.cyl(fanMetal, 0.012, 0.012, 0.42, 0, H - 0.42, 0, 6); kf.cyl(fanMetal, 0.09, 0.07, 0.12, 0, H - 0.52, 0, 12); kf.cyl('warmLamp', 0.07, 0.05, 0.05, 0, H - 0.57, 0, 10);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; kf.add(fanMat, new THREE.BoxGeometry(0.6, 0.012, 0.13), Math.cos(a) * 0.38, H - 0.46, Math.sin(a) * 0.38, 0.12, -a, 0); }
    const g = new THREE.Group(); g.position.set(fx, 0, fz); kf.build(g, { cast: false, receive: false }); root.add(g); out.anim.fans.push(g);
  }
  // pendant lamps over the pool table + break tables, with warm light pools on the floor
  const kp = new Kit();
  for (const [px, pz] of [[1.35, 7.3], [2.65, 7.3], [-11, 6.2]]) { kp.cyl('black', 0.004, 0.004, 1.15, px, H - 1.15, pz, 4); kp.add('lampShade', new THREE.ConeGeometry(0.22, 0.2, 14, 1, true), px, H - 1.2, pz); kp.cyl('warmLamp', 0.06, 0.06, 0.05, px, H - 1.34, pz, 10); }
  kp.build(root, { cast: false, receive: false });
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(255,190,110,0.55)'); rg.addColorStop(0.5, 'rgba(255,170,90,0.18)'); rg.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    const pm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, toneMapped: false });
    const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
    const pools = [[2.0, 0.83, 7.3, 2.6, 1.6], [-11, 0.78, 6.2, 2.4, 2.4], [2.0, 0.03, 7.3, 4.2, 3.0], [7.25, 0.03, 8.3, 2.2, 2.2], [-11, 0.03, 6.2, 4.4, 4.4]];
    out.pools = pools.map(([x, y, z, sx, sz]) => { const m = new THREE.Mesh(pg, pm); m.position.set(x, y, z); m.scale.set(sx, 1, sz); m.renderOrder = 2; root.add(m); return m; });
    out.poolMat = pm; }

  // sun shafts through the back windows (shown in daytime)
  { const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d'); const lg = g.createLinearGradient(0, 0, 0, 128); lg.addColorStop(0, 'rgba(255,240,210,0.9)'); lg.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = lg; g.fillRect(0, 0, 32, 128);
    for (let y = 0; y < 128; y += 10) { g.clearRect(0, y + 7, 32, 3); }
    const sm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const shafts = new THREE.Group(); for (const [x] of winsX) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), sm); m.position.set(x, 1.05, -8.1); m.rotation.x = -0.75; shafts.add(m); } root.add(shafts); out.shafts = shafts; out.shaftMat = sm; }
  // building shell & trim, then AO decals
  out.static = k.build(root);
  out.foot = k.foot;
  buildAO(root, k.foot, out.walls);
  out.root = root;
  return out;
}

function softRectTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.shadowColor = 'rgba(0,0,0,1)'; g.shadowBlur = 22; g.shadowOffsetX = 1000;
  g.fillRect(28 - 1000, 28, 72, 72);
  const t = new THREE.CanvasTexture(c); return t;
}
function buildAO(root, foot, walls) {
  const tex = softRectTexture();
  const mat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: tex, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  // footprint decals + wall-base strips
  const strips = [];
  const add = (w, d, x, z, ry, k) => strips.push([w, d, x, z, ry, k]);
  foot.forEach(f => add(f[0] * 1.45, f[1] * 1.45, f[2], f[3], f[4], f[5]));
  for (const w of walls) { const len = w.hi - w.lo, mid = (w.lo + w.hi) / 2; if (w.axis === 'z') { add(len, 0.9, mid, w.c, 0, 0.6); } else add(0.9, len, w.c, mid, 0, 0.6); }
  const im = new THREE.InstancedMesh(geo, mat, strips.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  strips.forEach(([w, d, x, z, ry, k], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry); m4.compose(new THREE.Vector3(x, 0.026 + i * 0.00001, z), q, new THREE.Vector3(w, 1, d)); im.setMatrixAt(i, m4); });
  im.renderOrder = 1; root.add(im);
}
