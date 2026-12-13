// The crew: rigged low-poly people (CC0, see CREDITS.md), a small FSM per person, and the walk graph.
import * as THREE from 'three';
import { Person, bucketHat, headphones, glasses, headset } from './people.js?v=4';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

// ---------- who's who (original names; roles you will recognise) ----------
// look: base model + per-slot colours (outfit, hair, skin) + props, so all 15 read differently
export const CREW = [
  { id: 'marty', name: 'Marty Scoville', role: 'Regional Manager', watch: 'boss', look: { base: 'bm', h: 1.0, col: { Suit: 0x1f2b46, White: 0xf4f4f0, Tie: 0xa3162a, Hair: 0x3a2a1e, Skin: 0xf0c4a2 } }, walk: 1.25, desk: 'marty' },
  { id: 'dwayne', name: 'Dwayne Krupp', role: 'Asst. to the Regional Manager', watch: 'llr-stream', look: { base: 'casual', h: 1.02, col: { LightBrown: 0xd9b443, LightBlue: 0x4a3f30, Red_Dark: 0x2a1c12, Hair: 0x4a3420, Skin: 0xf3cfb0 }, props: ['glasses'] }, walk: 1.55, desk: 'dwayne' },
  { id: 'jimmy', name: 'Jimmy Halbrook', role: 'Sales (prankster)', watch: 'pranks', look: { base: 'bm', h: 1.04, col: { Suit: 0x3a3d45, White: 0x9cc3e6, Tie: 0x2c3550, Hair: 0x5b3a22, Skin: 0xf1c8a8 } }, walk: 1.2, desk: 'jimmy' },
  { id: 'paige', name: 'Paige Bentley', role: 'Receptionist', watch: 'front-desk', look: { base: 'womanA', h: 0.97, col: { White: 0xd88aa5, Orange: 0x6e6a7a, Hair_Blond: 0xa4532c, Grey: 0x5a2a2a, Skin: 0xf5d2b8 } }, walk: 1.1, desk: 'paige', stand: [-9.7, -2.62], node: 'rec' },
  { id: 'agnes', name: 'Agnes Martell', role: 'Head of Accounting', watch: 'llr-stale', look: { base: 'womanB', h: 0.94, col: { LimeGreen: 0xa7a0c4, Red: 0xe2c77a, Brown: 0x2a2024, Skin: 0xf6d7c0 }, props: ['glasses'] }, walk: 1.3, desk: 'agnes', node: 'accA' },
  { id: 'omar', name: 'Omar Reyes', role: 'Accountant', watch: 'listeners', look: { base: 'casual', h: 1.0, col: { LightBrown: 0x5b3f7a, LightBlue: 0x2a2d35, Red_Dark: 0x1a1410, Hair: 0x1c1410, Skin: 0xc68e62, Skin_Darker: 0xa8714c } }, walk: 1.2, desk: 'omar', node: 'accB' },
  { id: 'kurt', name: 'Kurt Mallory', role: 'Accountant (snack ops)', watch: 'snacks', look: { base: 'hoodie', h: 1.0, w: 1.18, col: { Purple: 0x7a2c32, LightBlue: 0x3c3a36, Hair: 0x6b5a48, Skin: 0xf0c6a6 } }, walk: 0.9, desk: 'kurt', node: 'accC' },
  { id: 'theo', name: 'Theo Flannery', role: 'Human Resources', watch: 'llr-repeats', look: { base: 'casual', h: 1.0, col: { LightBrown: 0x7c7f86, LightBlue: 0x4d4a45, Red_Dark: 0x2a1c12, Hair: 0x6b5340, Skin: 0xeec4a4 } }, walk: 1.0, desk: 'theo', node: 'ann3' },
  { id: 'sheldon', name: 'Sheldon Hayes', role: 'Sales (crossword division)', watch: 'jlr-stream', look: { base: 'bm', h: 1.0, w: 1.06, col: { Suit: 0x2f4f5f, White: 0xc9d7c0, Tie: 0x6b2a3a, Hair: 0x2a2a2a, Skin: 0x7a4e32 }, props: ['glasses'] }, walk: 0.85, desk: 'sheldon', node: 'b3' },
  { id: 'phoebe', name: 'Phoebe Vance', role: 'Sales', watch: 'jlr-stale', look: { base: 'womanB', h: 0.95, col: { LimeGreen: 0x6f9a6a, Red: 0xc9b48a, Brown: 0x3a2a2a, Skin: 0xf5d6c2 }, props: ['glasses'] }, walk: 0.95, desk: 'phoebe', node: 'f2' },
  { id: 'reed', name: 'Reed Bratley', role: 'Quality Assurance (allegedly)', watch: 'servers', look: { base: 'punkA', h: 0.99, col: { Red: 0xdedede, Red_Dark: 0xbdbdbd, Black: 0x6a2a2a, White: 0xdedad0, LightBlue: 0x3a3330, Skin: 0xe8bfa0 } }, walk: 1.0, desk: 'reed', node: 'f3' },
  { id: 'kayla', name: 'Kayla Kapoor', role: 'Customer Service', watch: 'vibes', look: { base: 'punkB', h: 0.95, col: { Pink: 0x15100c, Black: 0x8a2a62, Skin: 0xc99872 }, props: ['headset'] }, walk: 1.15, desk: 'kayla', node: 'ann1' },
  { id: 'ryder', name: 'Ryder Howell', role: 'The Temp', watch: 'icecast', look: { base: 'bm', h: 1.03, w: 0.95, col: { Suit: 0x17181c, White: 0xf6f6f6, Tie: 0x17181c, Hair: 0x2a1c14, Skin: 0xf1caa9 } }, walk: 1.2, desk: 'ryder', node: 'ann2' },
  { id: 'randy', name: 'Randy Bernhardt', role: 'Sales (a cappella)', watch: 'songs', look: { base: 'hoodie', h: 1.0, col: { Purple: 0xf2a49a, LightBlue: 0xc9b98f, Hair: 0x8a6a3a, Skin: 0xf3cdb0, White: 0x6a3a1c } }, walk: 1.3, desk: 'randy', node: 'b2' },
  { id: 'dj', name: 'DJ Luna', role: 'On-air host (Lowride booth)', watch: 'booth', look: { base: 'womanA', h: 0.97, col: { White: 0x1c1c22, Orange: 0x22252c, Grey: 0xf2f2f2, Hair_Blond: 0x1a120c, Hair_Brown: 0x1a120c, Skin: 0xb98563 }, props: ['bucket', 'headphones'] }, walk: 1.1, desk: 'dj', node: 'booth_in' },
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
  accA: [-5.8, 4.5], accB: [-3.5, 4.5], accC: [-1.2, 4.5], front: [2.5, 4.4], lounge: [4.6, 6.5], stage: [0.5, 2.4],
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
  pool1: { p: [0.45, 7.3], ry: Math.PI / 2, node: 'front', pre: [0.45, 6.25], anim: 'cue', label: 'shooting pool' },
  pool2: { p: [3.6, 7.3], ry: -Math.PI / 2, node: 'lounge', pre: [3.6, 6.25], anim: 'cue', label: 'shooting pool' },
  foos1: { p: [5.6, 4.72], ry: 0, node: 'front', anim: 'foos', label: 'playing foosball' },
  foos2: { p: [5.6, 6.08], ry: Math.PI, node: 'lounge', anim: 'foos', label: 'playing foosball' },
  beanbag: { p: [7.0, 6.95], ry: -Math.PI / 2, node: 'lounge', sit: true, low: true, anim: 'phone', label: 'sunk in the bean bag' },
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

// ---------- props on bones ----------
function addProps(person, props) {
  for (const pr of props || []) {
    if (pr === 'bucket') person.attach('Head', bucketHat(), [0, 0.175, -0.012]);
    if (pr === 'headphones') person.attach('Head', headphones(), [0, 0.1, -0.005]);
    if (pr === 'headset') person.attach('Head', headset(), [0, 0.1, -0.005]);
    if (pr === 'glasses') person.attach('Head', glasses(), [0, 0.088, 0.105]);
  }
}
const ARMS = { type: 'type', phone: 'phone', cross: 'cross', mix: 'mix', mic: 'mic', drink: 'drink', eat: 'drink', copy: 'copy', wait: 'wait', chat: 'chat', pong: 'pong', cue: 'cue', foos: 'foos', relax: 'relax' };
const SPEECH = ['jazz', 'point', 'shrug', 'guns', 'hips'];

export class Crew {
  constructor(scene, seats, lib) {
    this.list = []; this.seats = seats; this.group = new THREE.Group(); scene.add(this.group);
    // blob shadows
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const rg = g.createRadialGradient(32, 32, 2, 32, 32, 30); rg.addColorStop(0, 'rgba(0,0,0,0.5)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    const sg = new THREE.PlaneGeometry(0.75, 0.75); sg.rotateX(-Math.PI / 2);
    this.blobs = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), CREW.length); this.blobs.renderOrder = 2; scene.add(this.blobs);
    for (const def of CREW) {
      const person = new Person(lib, def.look); const seat = seats[def.desk];
      const p = { def, person, root: person.outer, pos: new THREE.Vector3(seat.x, 0, seat.z), ry: seat.ry, state: 'sit', timer: rnd(4, 20), anim: 'type', phase: Math.random() * 10, path: null, spot: null, status: 'Working', alert: null, label: 'at their desk', gesture: null, gestureT: 0, lookCam: 0 };
      person.outer.position.copy(p.pos); person.outer.rotation.y = p.ry; this.group.add(person.outer);
      addProps(person, def.look.props);
      person.outer.traverse(o => { o.userData.crew = p; });
      this.list.push(p);
    }
    this.byId = Object.fromEntries(this.list.map(p => [p.def.id, p]));
  }
  seatOf(p) { return this.seats[p.def.desk]; }
  standPoint(p) { if (p.def.stand) return p.def.stand; const s = this.seatOf(p); return [s.x - Math.sin(s.ry) * 0.6, s.z - Math.cos(s.ry) * 0.6]; }
  deskNode(p) { if (p.def.node) return p.def.node; return nearestNode(...this.standPoint(p)); }
  goTo(p, dest, stay) {
    const fromNode = p.state === 'sit' && p.atDesk ? this.deskNode(p) : (p.spot ? p.spot.node : nearestNode(p.pos.x, p.pos.z));
    const pts = [];
    if (p.atDesk) pts.push(this.standPoint(p)); else if (p.spot && p.spot.sit) pts.push([p.pos.x - Math.sin(p.ry) * 0.5, p.pos.z - Math.cos(p.ry) * 0.5]);
    if (p.spot && p.spot.pre) pts.push(p.spot.pre);
    if (p.spot) { BUSY.delete(p.spot.key); }
    let toNode, final;
    if (dest === 'desk') { toNode = this.deskNode(p); const sp = this.standPoint(p); const s = this.seatOf(p); final = { p: [s.x, s.z], ry: s.ry, sit: true, desk: true, pre: sp }; }
    else { const sp = typeof dest === 'string' ? { ...SPOTS[dest], key: dest } : dest; toNode = sp.node; final = sp; if (sp.key) BUSY.add(sp.key); }
    for (const n of route(fromNode, toNode)) pts.push(N[n]);
    if (final.pre) pts.push(final.pre); else if (final.sit) pts.push([final.p[0] - Math.sin(final.ry) * 0.5, final.p[1] - Math.cos(final.ry) * 0.5]);
    pts.push(final.p);
    p.path = pts.map(([x, z]) => new THREE.Vector3(x, 0, z)); p.pathI = 0; p.final = final; p.state = 'walk'; p.atDesk = false; p.spot = null; p.stay = stay || rnd(10, 25);
    p.label = 'walking to ' + (final.desk ? 'their desk' : (final.label || 'somewhere'));
  }
  arrive(p) {
    const f = p.final; p.path = null; p.pos.set(f.p[0], 0, f.p[1]); p.ry = f.ry;
    if (f.desk) { p.state = 'sit'; p.atDesk = true; p.anim = 'type'; p.timer = rnd(25, 70) * (p.def.id === 'sheldon' ? 2 : 1); p.label = 'at their desk'; }
    else { p.state = f.sit ? 'sit' : 'stand'; p.spot = f; p.anim = f.anim || 'idle'; p.timer = p.stay; p.label = f.label || 'hanging around'; if (f.onArrive) f.onArrive(p); }
  }
  chooseNext(p) {
    if (!p.atDesk) return this.goTo(p, 'desk');
    if (p.def.id === 'dj') { p.timer = rnd(30, 60); p.anim = pick(['type', 'type', 'mix', 'mic']); if (Math.random() < 0.15) this.goTo(p, 'boothCouch', rnd(8, 15)); return; }
    if (p.alert && Math.random() < 0.8) { p.timer = rnd(10, 20); p.anim = 'phone'; return; }
    const prefs = {
      kurt: ['vending', 'fridge', 'microwave', 'table1', 'beanbag'], dwayne: ['files', 'copier', 'cooler', 'printer'], jimmy: ['cooler', 'pool1', 'foos1', 'couch1', 'printer'], randy: ['pool2', 'foos2', 'cooler', 'couch2'],
      kayla: ['couch2', 'beanbag', 'table3', 'cooler'], ryder: ['couch1', 'coffee', 'backcouch', 'beanbag'], paige: ['copier', 'coffee', 'table2'], theo: ['coffee', 'window', 'table2'], reed: ['window', 'files', 'vending', 'foos2'],
      agnes: ['files', 'coffee', 'printer'], omar: ['coffee', 'printer', 'table2', 'pool1'], phoebe: ['coffee', 'microwave', 'table3'], sheldon: ['coffee', 'vending'], marty: ['stage', 'cooler', 'coffee', 'pool2', 'foos1'],
    }[p.def.id] || ['coffee', 'cooler'];
    const breakChance = { sheldon: 0.15, agnes: 0.25, dwayne: 0.3, kurt: 0.55, kayla: 0.5, ryder: 0.5, marty: 0.6 }[p.def.id] ?? 0.35;
    if (Math.random() < breakChance) { const free = prefs.filter(s => !BUSY.has(s)); if (free.length) { this.goTo(p, pick(free)); return; } }
    if (Math.random() < 0.15) { const other = pick(this.list.filter(o => o !== p && o.atDesk && o.def.id !== 'dj')); const s = this.seatOf(other); const ry = s.ry; const sx = s.x + Math.cos(ry) * 0.75, sz = s.z - Math.sin(ry) * 0.75; this.goTo(p, { p: [sx, sz], ry: Math.atan2(s.x - sx, s.z - sz), node: this.deskNode(other), anim: 'chat', label: 'chatting with ' + other.def.name.split(' ')[0] }, rnd(8, 14)); return; }
    p.timer = rnd(20, 60); p.anim = pick(p.def.id === 'sheldon' ? ['cross', 'cross', 'idle'] : ['type', 'type', 'type', 'phone', 'idle', 'look']);
  }
  meeting() {
    const m = this.byId.marty; this.goTo(m, 'confHead', 30);
    const go = this.list.filter(p => !['marty', 'dj', 'paige'].includes(p.def.id) && p.state !== 'walk' && !p.alert).sort(() => Math.random() - 0.5).slice(0, 4);
    go.forEach((p, i) => this.goTo(p, 'conf' + (i + 1), 30));
    return go.map(p => p.def.name.split(' ')[0]);
  }
  gesture(p, g, dur = 2.4) { p.gesture = g; p.gestureT = dur; }
  update(dt, t, music, camPos, camFar) {
    const m4 = new THREE.Matrix4(); const now = performance.now();
    this.list.forEach((p, i) => {
      p.phase += dt;
      if (p.state === 'walk') {
        const tgt = p.path[p.pathI]; const dx = tgt.x - p.pos.x, dz = tgt.z - p.pos.z, d = Math.hypot(dx, dz); const sp = p.def.walk * 1.15;
        if (d < sp * dt + 0.02) { p.pos.copy(tgt); p.pathI++; if (p.pathI >= p.path.length) this.arrive(p); }
        else { p.pos.x += dx / d * sp * dt; p.pos.z += dz / d * sp * dt; const want = Math.atan2(dx, dz); let dr = want - p.ry; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); p.ry += dr * Math.min(1, dt * 10); }
      } else { p.timer -= dt; if (p.timer <= 0) this.chooseNext(p); }
      p.status = p.alert ? 'Alert' : (p.state === 'sit' && p.atDesk && ['type', 'phone', 'cross', 'mix', 'mic', 'look'].includes(p.anim)) ? 'Working' : 'Idle';
      if (p.gestureT > 0) p.gestureT -= dt; else p.gesture = null;
      if (p.lookCam > 0) p.lookCam -= dt;
      // animation: clip + procedural layer
      const P = this.pose(p, t, music, camPos, now);
      const per = p.person;
      if (p.state === 'walk') per.play(p.def.walk > 1.45 ? 'Run' : 'Walk', 0.25, p.def.walk > 1.45 ? 0.8 : p.def.walk * 0.95);
      else if (p.gesture === 'wave') per.play('Wave', 0.25);
      else if (p.anim === 'fridge' || (p.anim === 'copy' && Math.sin(p.phase * 0.6) > 0.5)) per.play('Interact', 0.3);
      else per.play(p.state === 'sit' ? 'Idle' : (p.def.id === 'dwayne' || p.def.id === 'marty' ? 'Idle_Neutral' : 'Idle'), 0.35);
      per.outer.position.copy(p.pos); per.outer.rotation.y = p.ry;
      // far away and not on screen-critical: update the mixer at half rate to save phones
      per.update(dt, P);
      m4.makeTranslation(p.pos.x, 0.012, p.pos.z); this.blobs.setMatrixAt(i, m4);
    });
    this.blobs.instanceMatrix.needsUpdate = true;
  }
  pose(p, t, music, camPos, now) {
    const a = p.anim, ph = p.phase, id = p.def.id;
    const P = { sit: p.state === 'sit', low: !!(p.spot && p.spot.low), t: ph, arms: null, look: 0, nod: 0, tilt: 0, lean: 0 };
    if (p.state === 'walk') { if (id === 'kurt') P.arms = null; return P; }
    P.arms = ARMS[a] || null;
    if (a === 'look') P.look = Math.sin(ph * 0.5) * 0.9;
    else if (a === 'idle') P.look = Math.sin(ph * 0.3) * 0.3;
    else if (a === 'type') P.nod = 0.12;
    else if (a === 'cross') P.nod = 0.35;
    else if (a === 'phone') { P.tilt = 0.15; P.look = Math.sin(ph * 0.7) * 0.3; }
    else if (a === 'chat') { P.tilt = Math.sin(ph * 1.3) * 0.1; P.nod = Math.sin(ph * 3) * 0.06; }
    else if (a === 'speech') P.arms = SPEECH[Math.floor(ph / 2.5) % 5];
    else if (a === 'cue') P.lean = 0.5;
    else if (a === 'foos') P.lean = 0.25;
    // talking while a speech bubble is up
    if (p.bubbleUntil > now && !P.arms && p.state !== 'walk') { P.arms = 'chat'; P.nod += Math.sin(ph * 5) * 0.05; }
    if (id === 'jimmy' && p.lookCam > 0 && camPos) { const dx = camPos.x - p.pos.x, dz = camPos.z - p.pos.z; let a2 = Math.atan2(dx, dz) - p.ry; a2 = Math.atan2(Math.sin(a2), Math.cos(a2)); P.look = Math.max(-1.1, Math.min(1.1, a2)); P.nod = -0.1; }
    if (id === 'theo' && Math.sin(ph * 0.4) > 0.95) P.nod = 0.4;
    if (id === 'reed' && p.state === 'stand') { P.look = 0.5; P.tilt = 0.2; }
    if (id === 'dwayne' && p.atDesk && Math.sin(ph * 0.21) > 0.985) P.arms = 'point';
    if (music) { const amt = { randy: 0.16, kayla: 0.12, dj: 0.18, jimmy: 0.07, dwayne: 0.03, agnes: 0.0, sheldon: 0.02, theo: 0.04, kurt: 0.1, marty: 0.14 }[id] ?? 0.07; P.nod += Math.sin(t * 2 * Math.PI * 1.55 + p.def.name.length) * amt; if (id === 'randy' || id === 'dj' || id === 'kayla') P.tilt += Math.sin(t * Math.PI * 1.55) * 0.08; }
    if (p.gesture && p.gesture !== 'wave') P.arms = p.gesture;
    return P;
  }
}
function nearestNode(x, z) { let b = null, bd = 1e9; for (const k in N) { const d = Math.hypot(N[k][0] - x, N[k][1] - z); if (d < bd) { bd = d; b = k; } } return b; }
export { N as NODES };
