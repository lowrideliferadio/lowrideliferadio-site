
// Rigged low-poly people (Quaternius CC0 Ultimate Animated Character Pack, merged + recoloured per role).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js?v=3';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.module.js?v=3';
import * as SkeletonUtils from '../vendor/SkeletonUtils.js?v=3';

export const BASES = ['bm', 'casual', 'womanA', 'womanB', 'worker', 'hoodie', 'punkA', 'punkB'];
let libP = null;
export function loadPeople(bases = BASES, onEach) {
  if (libP) return libP;
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const one = (n) => L.loadAsync('models/' + n + '.glb?v=3').then(g => { onEach && onEach(n); return g; });
  libP = Promise.all([one('anims'), ...bases.map(one)]).then(([an, ...gs]) => {
    const clips = {}; for (const c of an.animations) clips[c.name] = c;
    const lib = { clips, bases: {} };
    gs.forEach((g, i) => lib.bases[bases[i]] = prep(g));
    return lib;
  });
  return libP;
}
function prep(g) {
  let sm = null; g.scene.traverse(o => { if (o.isSkinnedMesh) sm = o; });
  const ex = sm.userData || {};
  const slots = ex.slots || [], colors = (ex.colors || []).map(c => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace));
  return { scene: g.scene, geo: sm.geometry, slots, colors };
}

export const PEOPLE_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.0 });
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _pq = new THREE.Quaternion();

export class Person {
  constructor(lib, look) {
    const B = lib.bases[look.base];
    this.outer = new THREE.Group();       // positioned/rotated by the FSM
    this.root = SkeletonUtils.clone(B.scene); this.outer.add(this.root);
    let sm = null; this.root.traverse(o => { if (o.isSkinnedMesh) sm = o; });
    const geo = new THREE.BufferGeometry();
    for (const k in B.geo.attributes) if (k !== 'color') geo.setAttribute(k, B.geo.attributes[k]);
    geo.setIndex(B.geo.index);
    const slot = B.geo.attributes._slot, n = slot.count, col = new Float32Array(n * 3);
    const pal = B.colors.map((c, i) => { const o = look.col && look.col[B.slots[i]]; return o !== undefined ? new THREE.Color(o) : c.clone(); });
    for (let i = 0; i < n; i++) { const c = pal[slot.getX(i)] || pal[0]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    sm.geometry = geo; sm.material = PEOPLE_MAT; sm.frustumCulled = false; sm.castShadow = false; sm.receiveShadow = false;
    this.mesh = sm;
    this.bones = {}; this.root.traverse(o => { if (o.isBone) this.bones[o.name] = o; });
    this.mixer = new THREE.AnimationMixer(this.root);
    this.actions = {}; for (const k in lib.clips) this.actions[k] = this.mixer.clipAction(lib.clips[k]);
    this.cur = null; this.play('Idle', 0);
    this.mixer.update(0.01);
    // normalise height
    this.outer.updateMatrixWorld(true);
    const head = this.bones.Head; head.getWorldPosition(_v);
    
    this.scale = (1.5 * (look.h || 1)) / Math.max(0.01, _v.y);
    this.root.scale.multiplyScalar(this.scale); if (look.w) { this.root.scale.x *= look.w; this.root.scale.z *= look.w; }
    this.outer.updateMatrixWorld(true);
    this.bones.Hips.getWorldPosition(_v); this.hipY = _v.y;
    this.bones.LowerLegL.getWorldPosition(_v); this.bones.FootL.getWorldPosition(_v2); this.shinL = _v.distanceTo(_v2);
    this.sitW = 0; this.armW = 0; this.armMode = null; this.gest = null;
  }
  play(name, fade = 0.3, ts = 1) {
    const a = this.actions[name]; if (!a) return; a.timeScale = ts;
    if (this.cur === a) return;
    a.reset().setEffectiveWeight(1).play(); if (this.cur && fade > 0) this.cur.crossFadeTo(a, fade, false); else if (this.cur) this.cur.stop();
    this.cur = a; this.curName = name;
  }
  // rotate a bone so the direction bone->child points along dir (character space), blended by w
  aim(bone, child, dir, w) {
    if (!bone || w <= 0.001) return;
    bone.getWorldQuaternion(_q2); _v2.set(0, 1, 0).applyQuaternion(_q2);
    _v.copy(dir).normalize().applyQuaternion(this._oq);
    _q.setFromUnitVectors(_v2, _v);
    _q3.copy(_q).multiply(_q2);
    bone.parent.getWorldQuaternion(_pq); _pq.invert().multiply(_q3);
    bone.quaternion.slerp(_pq, w); bone.updateMatrixWorld(true);
  }
  turn(bone, axis, ang) { // world-space rotation about a character-space axis
    if (!bone || Math.abs(ang) < 1e-4) return;
    _v.copy(axis).applyQuaternion(this._oq); _q.setFromAxisAngle(_v, ang);
    bone.getWorldQuaternion(_q2); _q3.copy(_q).multiply(_q2);
    bone.parent.getWorldQuaternion(_pq); _pq.invert().multiply(_q3); bone.quaternion.copy(_pq); bone.updateMatrixWorld(true);
  }
  side(b) { b.getWorldPosition(_v); this.outer.worldToLocal(_v); return Math.sign(_v.x) || 1; }
  attach(boneName, obj, off) { // attach a prop in character space at the current pose
    const b = this.bones[boneName]; this.outer.updateMatrixWorld(true);
    b.updateMatrixWorld(true); const ws = new THREE.Vector3(); b.getWorldScale(ws);
    const bq = new THREE.Quaternion(); b.getWorldQuaternion(bq); const oq = new THREE.Quaternion(); this.outer.getWorldQuaternion(oq);
    obj.quaternion.copy(bq.invert().multiply(oq)); obj.scale.setScalar(1 / ws.x);
    const hp = b.getWorldPosition(new THREE.Vector3()); this.outer.worldToLocal(hp); const wp = this.outer.localToWorld(hp.add(new THREE.Vector3(...off))); b.worldToLocal(wp); obj.position.copy(wp); b.add(obj);
  }
  // pose: {sit, arms:'type'|'phone'|..., look:yaw, nod, gesture}
  update(dt, P) {
    this.mixer.update(dt);
    this.outer.updateMatrixWorld(true);
    this._oq = this.outer.getWorldQuaternion(this._oq || new THREE.Quaternion());
    const k = 1 - Math.exp(-dt * 8);
    this.sitW += ((P.sit ? 1 : 0) - this.sitW) * k;
    const B = this.bones, s = this.sitW;
    this.root.position.y = -(this.hipY - (P.low ? 0.34 : 0.5)) * s;
    if (s > 0.01) {
      for (const sd of ['L', 'R']) {
        const ul = B['UpperLeg' + sd], ll = B['LowerLeg' + sd], ft = B['Foot' + sd]; const x = this.side(ul) * 0.12;
        this.aim(ul, ll, new THREE.Vector3(x, -0.08, 1), s);
        this.aim(ll, ft, new THREE.Vector3(x * 0.3, -1, 0.12), s);
        ll.getWorldPosition(_v); ll.getWorldQuaternion(_q2); _v2.set(0, 1, 0).applyQuaternion(_q2).multiplyScalar(this.shinL).add(_v);
        ft.parent.worldToLocal(_v2); ft.position.lerp(_v2, s); ft.updateMatrixWorld(true);
      }
      if (P.lean) this.turn(B.Abdomen, new THREE.Vector3(1, 0, 0), P.lean * s);
    }
    const am = P.arms; const want = am ? 1 : 0;
    if (am) this.armMode = am; this.armW += (want - this.armW) * k;
    if (this.armW > 0.01 && this.armMode) this.arms(this.armMode, this.armW, P.t || 0);
    if (P.look || P.nod || P.tilt) { const h = B.Head; this.turn(h, new THREE.Vector3(0, 1, 0), P.look || 0); this.turn(h, new THREE.Vector3(1, 0, 0), P.nod || 0); this.turn(h, new THREE.Vector3(0, 0, 1), P.tilt || 0); }
  }
  arms(m, w, t) {
    const B = this.bones; const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const arm = (sd, up, lo) => { const ua = B['UpperArm' + sd], la = B['LowerArm' + sd], wr = B['Wrist' + sd]; const sg = this.side(ua); if (up) this.aim(ua, la, V(up[0] * sg, up[1], up[2]), w); if (lo) this.aim(la, wr, V(lo[0] * sg, lo[1], lo[2]), w); };
    const j = (a) => Math.sin(t * a);
    switch (m) {
      case 'type': arm('L', [0.25, -1, 0.55], [-0.35, -0.1 + j(17) * 0.08, 1]); arm('R', [0.25, -1, 0.55], [-0.35, -0.1 + j(19) * 0.08, 1]); break;
      case 'phone': arm('R', [0.35, -0.6, 0.35], [-0.3, 1, 0.15]); arm('L', [0.2, -1, 0.4], [-0.4, -0.1, 1]); break;
      case 'mix': arm('L', [0.3, -1, 0.6], [-0.2 + j(3) * 0.2, -0.2, 1]); arm('R', [0.3, -1, 0.6], [-0.2 + j(2.3) * 0.2, -0.2, 1]); break;
      case 'mic': arm('L', [0.3, -0.7, 0.5], [-0.5, 0.8, 0.3]); arm('R', [0.3, -0.6 + j(2) * 0.3, 0.6], [0, 0, 1]); break;
      case 'cross': arm('L', [0.2, -1, 0.5], [-0.6, 0.1, 0.8]); arm('R', [0.2, -1, 0.5], [-0.6, 0.15, 0.8]); break;
      case 'drink': { const sip = j(0.9) > 0.6; arm('R', [0.3, -1, 0.35], sip ? [-0.4, 1, 0.3] : [-0.2, 0.2, 1]); break; }
      case 'wait': arm('L', [0.6, -1, -0.1], [-0.7, 0.6, 0.6]); arm('R', [0.6, -1, -0.1], [-0.7, 0.6, 0.6]); break;
      case 'relax': arm('L', [0.7, -1, 0], [0.2, -0.3, 1]); arm('R', [0.7, -1, 0], [0.2, -0.3, 1]); break;
      case 'chat': arm('R', [0.3, -1, 0.4 + j(2.2) * 0.3], [0.1, 0.1 + j(2.7) * 0.3, 1]); arm('L', [0.25, -1, 0.3], [0, -0.2 + j(1.7) * 0.2, 1]); break;
      case 'pong': arm('R', [0.6, -0.6, 0.5 + j(4.5) * 0.5], [0.3, 0, 1]); break;
      case 'cue': arm('R', [0.2, -0.5, -0.6], [0, 0, 1 + j(2) * 0.3]); arm('L', [0, -0.4, 1], [0, -0.1, 1]); break;
      case 'foos': arm('L', [0.3, -1, 0.7], [0, -0.3, 1 + j(9) * 0.3]); arm('R', [0.3, -1, 0.7], [0, -0.3, 1 - j(8) * 0.3]); break;
      case 'point': arm('R', [0, 0.1, 1], [0, 0.1, 1]); break;
      case 'shrug': arm('L', [1, -0.8, 0.2], [0.2, 0.6, 1]); arm('R', [1, -0.8, 0.2], [0.2, 0.6, 1]); break;
      case 'jazz': arm('L', [1, 0.9, 0.3], [0.4 + j(18) * 0.3, 1, 0.4]); arm('R', [1, 0.9, 0.3], [0.4 - j(18) * 0.3, 1, 0.4]); break;
      case 'guns': arm('L', [0.1, -0.1 + Math.max(0, j(9)) * 0.4, 1], [0, 0, 1]); arm('R', [0.1, -0.1 + Math.max(0, j(9)) * 0.4, 1], [0, 0, 1]); break;
      case 'hips': arm('L', [1, -1, -0.1], [-0.8, -0.3, 0.3]); arm('R', [1, -1, -0.1], [-0.8, -0.3, 0.3]); break;
      case 'facepalm': arm('R', [0.2, -0.3, 1], [-0.4, 1, 0.1]); break;
      case 'laugh': arm('L', [0.4, -1, 0.4], [-0.6, 0, 0.6]); arm('R', [0.4, -1, 0.4], [-0.6, 0, 0.6]); break;
      case 'copy': arm('R', [0.3, -0.8, 0.8], [0, -0.5, 1]); arm('L', [0.6, -1, 0], [-0.8, -0.3, 0.3]); break;
      case 'fridge': arm('R', [0.3, -0.2, 1], [0, 0, 1]); break;
    }
  }
}

// ---------- props built in code and attached to bones ----------
export function bucketHat(color = 0x2b5fd0) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.1, 16), m); crown.position.y = 0.05;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.105, 0.012, 16), m); top.position.y = 0.1;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.175, 0.03, 18, 1, true), m); brim.position.y = -0.005; brim.material.side = THREE.DoubleSide;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.121, 0.121, 0.022, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x173a8a, roughness: 0.8 })); band.position.y = 0.012;
  g.add(crown, top, brim, band); return g;
}
export function headphones() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.5, metalness: 0.3 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 16, Math.PI), m); g.add(band);
  for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 12), m); cup.rotation.z = Math.PI / 2; cup.position.set(s * 0.105, -0.01, 0); g.add(cup); }
  return g;
}
export function glasses(color = 0x111111) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.4 });
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 4, 12), m); r.position.set(s * 0.034, 0, 0); g.add(r); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.1), m); arm.position.set(s * 0.06, 0, -0.05); g.add(arm); }
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.004), m); g.add(br); return g;
}
export function headset() {
  const g = headphones(); const m = new THREE.MeshStandardMaterial({ color: 0x222226 });
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.11, 6), m); boom.rotation.x = Math.PI / 2.4; boom.position.set(-0.1, -0.06, 0.05); g.add(boom); g.scale.setScalar(0.92); return g;
}
