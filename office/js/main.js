// Lowride Paper Co. — the intelligent office. Scene, camera, day/night, UI glue.
import * as THREE from 'three';
import { buildWorld } from './world.js?v=5';
import { Crew, CREW } from './crew.js?v=5';
import { Radio, STATIONS } from './radio.js?v=5';
import { JOKES, songComment, statusLine, ask } from './brain.js?v=5';
import { syncServer } from './server.js?v=5';
import { loadPeople, Person, BASES } from './people.js?v=5';
import { MartyVoice } from './voice.js?v=5';
import { BoothConsole } from './booth.js?v=5';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const isTouch = matchMedia('(pointer: coarse)').matches;
const isMobile = isTouch || /iPhone|iPad|Android/i.test(navigator.userAgent);

// ---------- renderer ----------
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 2 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.8, 110); // tighter near/far = better depth precision on phones (less z-fighting)

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xfff0dc, 0x6b5440, 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 2.2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 90; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun); scene.add(sun.target);
const ceilingLight = new THREE.DirectionalLight(0xffe7c8, 0.7); ceilingLight.position.set(0.5, 10, 1.5); scene.add(ceilingLight);

const world = buildWorld(scene, renderer.capabilities.getMaxAnisotropy(), isMobile);
// warm practical lights: pool table pendants + break room (no shadows, cheap)
for (const [x, y, z, i] of [[2.0, 1.9, 7.3, 9], [-11, 1.9, 6.2, 8]]) { const l = new THREE.PointLight(0xffb36b, i, 6.5, 1.6); l.position.set(x, y, z); scene.add(l); }
// rigged crew: load the compressed models first (about 3.5 MB, cached after the first visit)
let loaded = 0; const total = BASES.length + 1;
const lib = await loadPeople(BASES, () => { loaded++; const el = document.querySelector('#loading p'); if (el) el.textContent = 'Clocking in… ' + Math.round(loaded / total * 100) + '%'; });
const crew = new Crew(scene, world.seats, lib);
crew.list.forEach(p => p.atDesk = true);
// you, when you walk in
world.anim.fans.forEach(f => f.visible = false);
const avatar = new Person(lib, { base: 'casual', h: 1.0, col: { LightBrown: 0xe3b23c, LightBlue: 0x26334d, Red_Dark: 0xf2f2f2, White: 0xf2f2f2, Hair: 0x15100c, Skin: 0xc99872, Skin_Darker: 0xa8714c } });
avatar.outer.visible = false; scene.add(avatar.outer);
window.__office = { renderer, scene, camera, world, crew, avatar };

// ---------- camera rig: orbit + pinch + room snaps ----------
const ROOMS = {
  overview: { t: [0.5, 0, 0.6], r: 30, th: -0.32, ph: 0.82, label: 'Overview', portrait: { t: [0.3, 0, 0.3], r: 31, th: -1.32, ph: 0.72 } },
  bullpen: { t: [0.5, 0, -0.8], r: 11.5, th: -0.25, ph: 0.92, label: 'Bullpen' },
  booth: { t: [12.4, 0.9, 6.8], r: 7.4, th: -1.2, ph: 0.88, label: 'Radio Booth' },
  boss: { t: [10.6, 0.4, -6.2], r: 8.5, th: -0.62, ph: 0.92, label: "Boss's Office" },
  conference: { t: [-10.5, 0.3, -6.0], r: 9, th: 0.45, ph: 0.9, label: 'Conference' },
  kitchen: { t: [-11, 0.3, 6.0], r: 8.5, th: 0.55, ph: 0.92, label: 'Break Room' },
  annex: { t: [11, 0.3, 0.4], r: 8.5, th: -0.3, ph: 0.9, label: 'Annex' },
  accounting: { t: [-3.5, 0.3, 5.6], r: 7.5, th: 0.05, ph: 0.92, label: 'Accounting' },
  reception: { t: [-11, 0.3, -1.0], r: 8, th: 0.6, ph: 0.9, label: 'Reception' },
  lounge: { t: [3.8, 0.3, 6.6], r: 8, th: 0.15, ph: 0.92, label: 'Lounge' },
};
const cam = { t: new THREE.Vector3(), r: 30, th: -0.3, ph: 0.85 }; const goal = { t: new THREE.Vector3(), r: 30, th: -0.3, ph: 0.85 };
let snapping = 0, walkMode = false; const walk = { pos: new THREE.Vector3(0.5, 0, 3.4), yaw: Math.PI, pitch: -0.12, keys: {}, joy: { x: 0, y: 0 }, pov: 'third', face: Math.PI, moving: 0 };
function aspectFix(r) { const a = innerWidth / innerHeight; return a < 1 ? r * Math.min(1.6, 1 + (1 - a) * 0.9) : r; }
function snap(name, instant) {
  let R = ROOMS[name]; if (R.portrait && innerWidth < innerHeight) R = { ...R, ...R.portrait }; goal.t.set(...R.t); goal.r = aspectFix(R.r); goal.th = R.th; goal.ph = R.ph; snapping = 1.6; if (walkMode) setWalk(false);
  if (instant) { cam.t.copy(goal.t); cam.r = goal.r; cam.th = goal.th; cam.ph = goal.ph; }
  document.querySelectorAll('#rooms button').forEach(b => b.classList.toggle('on', b.dataset.room === name));
}
const ptrs = new Map(); let gesture = null;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), b: e.button, shift: e.shiftKey }); snapping = 0; if (ptrs.size === 2) gesture = null; });
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (walkMode) { walk.yaw -= dx * 0.005; walk.pitch = Math.max(-0.9, Math.min(0.7, walk.pitch - dy * 0.004)); return; }
  if (ptrs.size === 1) {
    if (p.b === 2 || p.shift) pan(dx, dy); else { goal.th -= dx * 0.0065; goal.ph = Math.max(0.28, Math.min(1.38, goal.ph - dy * 0.005)); }
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (gesture) { goal.r = Math.max(3.5, Math.min(48, goal.r * gesture.d / d)); pan((mx - gesture.mx), (my - gesture.my)); }
    gesture = { d, mx, my };
  }
});
const endPtr = (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId); if (ptrs.size < 2) gesture = null;
  if (ptrs.size === 0 && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 9 && performance.now() - p.t < 400) tap(e.clientX, e.clientY);
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); gesture = null; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); snapping = 0; goal.r = Math.max(3.5, Math.min(48, goal.r * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
function pan(dx, dy) {
  const k = cam.r * 0.0016; const fw = new THREE.Vector3(Math.sin(cam.th), 0, Math.cos(cam.th)), rt = new THREE.Vector3(Math.cos(cam.th), 0, -Math.sin(cam.th));
  goal.t.addScaledVector(rt, -dx * k).addScaledVector(fw, -dy * k); goal.t.x = Math.max(-16, Math.min(16, goal.t.x)); goal.t.z = Math.max(-11, Math.min(12, goal.t.z));
}
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || booth.isOpen) return; if (e.key.toLowerCase() === 'e' && nearBooth()) { booth.open(); return; } walk.keys[e.key.toLowerCase()] = true; if (e.key === 'Escape' && walkMode) setWalk(false); });
addEventListener('keyup', (e) => { walk.keys[e.key.toLowerCase()] = false; });
function setWalk(on) {
  if (walkMode === on) return;
  walkMode = on; document.body.classList.toggle('walking', on);
  document.querySelectorAll('#viewSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === (on ? 'walk' : 'overview')));
  if (on) { walk.pos.set(0.5, 0, 3.4); walk.yaw = Math.PI; walk.face = Math.PI; walk.pitch = -0.12; document.querySelectorAll('#rooms button').forEach(b => b.classList.remove('on')); }
  else { walk.joy.x = walk.joy.y = 0; snap('overview'); }
  world.ceiling.forEach(m => m.visible = on); world.anim.fans.forEach(f => f.visible = on);
  viewOffset();
}
function setPov(p) { walk.pov = p; $('#povBtn').textContent = p === 'third' ? '3rd person' : '1st person'; }
document.querySelectorAll('#viewSeg button').forEach(b => b.addEventListener('click', () => setWalk(b.dataset.v === 'walk')));
$('#povBtn').addEventListener('click', () => setPov(walk.pov === 'third' ? 'first' : 'third'));
// virtual joystick (touch): left thumb walks, drag anywhere else to look
{ const joy = $('#joy'), knob = joy.querySelector('i'); let id = null, cx = 0, cy = 0; const Rm = 46;
  const set = (x, y) => { let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy); if (d > Rm) { dx *= Rm / d; dy *= Rm / d; } knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; walk.joy.x = dx / Rm; walk.joy.y = dy / Rm; };
  joy.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; joy.setPointerCapture(id); const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; set(e.clientX, e.clientY); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e.clientX, e.clientY); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; walk.joy.x = walk.joy.y = 0; knob.style.transform = ''; };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end); }
if (isTouch) document.body.classList.add('touch');
function updateCamera(dt) {
  if (walkMode) {
    const K = walk.keys; let fw = -walk.joy.y + ((K.w || K.arrowup) ? 1 : 0) - ((K.s || K.arrowdown) ? 1 : 0), st = walk.joy.x + ((K.d || K.arrowright) ? 1 : 0) - ((K.a || K.arrowleft) ? 1 : 0);
    const mag = Math.min(1, Math.hypot(fw, st)); const run = K.shift || Math.hypot(walk.joy.x, walk.joy.y) > 0.92;
    const f = new THREE.Vector3(Math.sin(walk.yaw), 0, Math.cos(walk.yaw)), r = new THREE.Vector3(-Math.cos(walk.yaw), 0, Math.sin(walk.yaw));
    const mv = new THREE.Vector3().addScaledVector(f, fw).addScaledVector(r, st); if (mv.lengthSq() > 1) mv.normalize();
    walk.pos.addScaledVector(mv, (run ? 3.4 : 1.7) * dt);
    walk.pos.x = Math.max(-13.6, Math.min(13.6, walk.pos.x)); walk.pos.z = Math.max(-8.6, Math.min(8.6, walk.pos.z));
    walk.moving += ((mag > 0.08 ? 1 : 0) - walk.moving) * Math.min(1, dt * 8);
    if (mag > 0.08) { const want = Math.atan2(mv.x, mv.z); let d = want - walk.face; d = Math.atan2(Math.sin(d), Math.cos(d)); walk.face += d * Math.min(1, dt * 10); }
    const third = walk.pov === 'third'; avatar.outer.visible = third;
    avatar.outer.position.copy(walk.pos); avatar.outer.rotation.y = walk.face;
    avatar.play(mag > 0.08 ? (run ? 'Run' : 'Walk') : 'Idle', 0.2, mag > 0.08 ? (run ? 0.9 : 1.0) : 1); avatar.update(dt, {});
    if (camera.near !== 0.12) { camera.near = 0.12; camera.updateProjectionMatrix(); }
    const dir = new THREE.Vector3(Math.sin(walk.yaw) * Math.cos(walk.pitch), Math.sin(walk.pitch), Math.cos(walk.yaw) * Math.cos(walk.pitch));
    if (third) { const head = new THREE.Vector3(walk.pos.x, 1.45, walk.pos.z); camera.position.copy(head).addScaledVector(dir, -2.5); camera.position.y += 0.35; camera.position.y = Math.max(0.4, Math.min(2.6, camera.position.y)); camera.lookAt(head.addScaledVector(dir, 1.2)); }
    else { const eye = new THREE.Vector3(walk.pos.x, 1.62, walk.pos.z); camera.position.copy(eye); camera.lookAt(eye.add(dir)); }
    return;
  }
  if (camera.near !== 0.8) { camera.near = 0.8; camera.updateProjectionMatrix(); }
  const rate = snapping > 0 ? 4.2 : 14; const k = 1 - Math.exp(-dt * rate); snapping -= dt;
  cam.t.lerp(goal.t, k); cam.r += (goal.r - cam.r) * k; cam.ph += (goal.ph - cam.ph) * k;
  let dth = goal.th - cam.th; cam.th += dth * k;
  const s = Math.sin(cam.ph); camera.position.set(cam.t.x + cam.r * s * Math.sin(cam.th), cam.t.y + cam.r * Math.cos(cam.ph), cam.t.z + cam.r * s * Math.cos(cam.th)); camera.lookAt(cam.t);
}

// ---------- dollhouse cutaway ----------
function cutaway(all) {
  const cp = camera.position, tp = walkMode ? camera.position : cam.t;
  for (const w of world.walls) {
    let show = true;
    if (!all && !walkMode) {
      const cd = (w.axis === 'z' ? cp.z : cp.x) - w.c, td = (w.axis === 'z' ? tp.z : tp.x) - w.c;
      if (w.exterior) show = cd * w.inward > 0;
      else { const along = w.axis === 'z' ? tp.x : tp.z; show = !(Math.sign(cd) !== Math.sign(td) && along > w.lo - 5 && along < w.hi + 5); if (cam.r > 24) show = show && Math.sign(cd) === Math.sign(td); }
    }
    for (const m of w.meshes) m.visible = show; for (const m of w.decor) m.visible = show;
  }
  if (!all) for (const m of world.ceiling) m.visible = walkMode;
}

// ---------- day / night on real Austin time ----------
function austinHour() {
  if (params.has('hour')) return +params.get('hour');
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  return +p.find(x => x.type === 'hour').value + +p.find(x => x.type === 'minute').value / 60;
}
let needShadow = true, lastSunKey = '';
const C = (h) => new THREE.Color(h);
function updateSky() {
  const h = austinHour(); const d = new Date(); const doy = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5;
  const cs = Math.cos(2 * Math.PI * (doy + 10) / 365); const rise = 6.9 + 0.55 * cs, set = 19.0 - 1.4 * cs;
  const f = (h - rise) / (set - rise); const day = f > 0 && f < 1; const elev = day ? Math.sin(f * Math.PI) : 0; const dusk = day ? Math.max(0, 1 - elev * 3.5) : 0;
  const nightK = day ? 0 : Math.min(1, Math.min(Math.abs(h - set), Math.abs(h + 24 - set), Math.abs(rise - h)) / 0.8);
  if (day) {
    const az = (f - 0.5) * 2.2; const dir = new THREE.Vector3(Math.sin(az) * 0.9, 0.35 + elev * 1.2, -1).normalize();
    sun.position.copy(dir.multiplyScalar(45)); sun.color.copy(C(0xfff1dc).lerp(C(0xffa060), dusk)); sun.intensity = 1.6 + elev * 2.2;
    hemi.color.copy(C(0xe4ecff).lerp(C(0xffc9a0), dusk)); hemi.groundColor.set(0x7a6450); hemi.intensity = 0.85 + elev * 0.3;
    scene.background = C(0x9cc4e4).lerp(C(0xf0a070), dusk); ceilingLight.intensity = 0.5; world.shafts.visible = true; world.shaftMat.opacity = 0.1 + elev * 0.1;
    world.root.traverse(o => { if (o.material?.name === 'windowGlass') { o.material.emissive.set(0x9cc8ee).lerp(C(0xffb070), dusk); o.material.emissiveIntensity = 0.45; } });
  } else {
    sun.position.set(-12, 30, 18); sun.color.set(0x8fa8ff); sun.intensity = 0.35;
    hemi.color.set(0xfff4e0); hemi.groundColor.set(0x3a3550); hemi.intensity = 1.25; ceilingLight.intensity = 1.05; world.shafts.visible = false;
    scene.background = C(0x0b1220).lerp(C(0x2a2a48), 1 - nightK);
    world.root.traverse(o => { if (o.material?.name === 'windowGlass') { o.material.emissive.set(0x141e3c); o.material.emissiveIntensity = 0.6; } });
  }
  scene.fog = new THREE.Fog(scene.background, 55, 110);
  world.ceiling.forEach(m => { if (m.material.name === 'fluoro') m.material.emissiveIntensity = day ? 0.9 : 1.6; });
  const key = (day ? 'd' : 'n') + Math.round(f * 60); if (key !== lastSunKey) { lastSunKey = key; needShadow = true; }
  const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60); const ampm = hh >= 12 ? 'PM' : 'AM';
  $('#clock').textContent = 'South Austin · ' + ((hh % 12) || 12) + ':' + String(mm).padStart(2, '0') + ' ' + ampm + ' ' + (day ? '\u2600\uFE0E' : '\u263E');
}

// ---------- labels, bubbles ----------
const short = (p) => p.def.name.startsWith('DJ') ? p.def.name : p.def.name.split(' ')[0];
const labels = $('#labels'); const v3 = new THREE.Vector3();
crew.list.forEach(p => {
  const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = '<i></i><b>' + short(p) + '</b><span></span>'; labels.appendChild(el); p.tagEl = el;
  el.addEventListener('click', () => select(p, true));
});
let voice = null; // Marty's voice, created once the booth radio exists
function say(p, text, ms = 6500, kind = '') {
  if (!p.bubbleEl) { const b = document.createElement('div'); b.className = 'bubble'; labels.appendChild(b); p.bubbleEl = b; }
  p.bubbleEl.className = 'bubble show ' + kind; p.bubbleEl.innerHTML = '<b>' + short(p) + '</b>' + esc(text);
  let hold = Math.max(ms, 2500 + text.length * 55); p.voiceMs = 0;
  if (p.def.id === 'marty' && kind !== 'alert' && voice) { const clip = voice.speak(text); if (clip) { p.voiceMs = clip; hold = Math.max(hold, clip + 700); } } // keep the bubble up for the whole clip
  p.bubbleUntil = performance.now() + hold;
  // max three bubbles at once
  const on = crew.list.filter(o => o.bubbleUntil > performance.now()).sort((a, b) => a.bubbleUntil - b.bubbleUntil); while (on.length > 3) on.shift().bubbleUntil = 0;
}
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function updateLabels() {
  const W = innerWidth, Hh = innerHeight, now = performance.now(); const far = !walkMode && cam.r > 20;
  for (const p of crew.list) {
    v3.set(p.pos.x, (p.state === 'sit' ? 1.55 : 1.98) * (p.def.look.h || 1), p.pos.z); v3.project(camera);
    const vis = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1; const x = (v3.x * 0.5 + 0.5) * W, y = (-v3.y * 0.5 + 0.5) * Hh;
    const tag = p.tagEl; tag.style.display = vis ? '' : 'none';
    if (vis) { tag.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)'; tag.className = 'tag ' + p.status.toLowerCase() + (far ? ' far' : '') + (p === selected ? ' sel' : ''); tag.lastChild.textContent = p.status; }
    if (p.bubbleEl) { const on = p.bubbleUntil > now && vis; p.bubbleEl.classList.toggle('show', on); if (on) p.bubbleEl.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y - 22).toFixed(1) + 'px) translate(-50%,-100%)'; }
  }
  { v3.set(13.2, 1.6, 6.8); v3.project(camera); const vis = !booth.isOpen && v3.z < 1 && Math.abs(v3.x) < 2.2 && Math.abs(v3.y) < 2.2; boothTag.style.display = vis ? '' : 'none';
    if (vis) { const bw = boothTag.offsetWidth || 96, bx = Math.max(bw / 2 + 8, Math.min(W - bw / 2 - 8, (v3.x * 0.5 + 0.5) * W)), by = Math.max(150, Math.min(Hh - 150, (-v3.y * 0.5 + 0.5) * Hh)); boothTag.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px) translate(-50%,-100%)'; const near = nearBooth(); boothTag.className = 'tag booth' + (far ? ' far' : '') + (near ? ' near' : ''); const t = near && !isTouch ? 'OPEN DJ BOOTH \u00b7 E' : 'DJ BOOTH'; if (boothTag.lastChild.textContent !== t) boothTag.lastChild.textContent = t; } }
}

// ---------- timeline + alerts ----------
const timeline = [];
function log(text, level = 'info', who = null) {
  const t = new Date(); timeline.unshift({ t, text, level, who }); if (timeline.length > 80) timeline.pop(); renderTimeline();
}
function setAlert(id, msg) {
  const p = crew.byId[id]; if (!p) return; const was = p.alert; p.alert = msg; world.alerts[p.def.desk].visible = !!msg;
  if (msg && !was) { log(p.def.name.split(' ')[0] + ': ' + msg, 'alert', id); say(p, msg, 8000, 'alert'); }
  if (!msg && was) { log(p.def.name.split(' ')[0] + ': all clear.', 'ok', id); }
  renderCrew();
}
const R = new Radio({
  onUpdate: () => { renderStations(); updateNP(); },
  onSelect: (id) => { updateNP(); renderStations(); log('Booth switched to ' + STATIONS[id].name + '.', 'info', 'dj'); say(crew.byId.dj, 'Switching the board over to ' + STATIONS[id].short + '!', 4000); },
  onFirst: (id) => { const s = R.st[id]; log(STATIONS[id].short + ' now playing: ' + (s.artist ? s.artist + ' — ' : '') + s.title, 'info'); },
  onTrack: (id, s) => {
    log(STATIONS[id].short + ' now playing: ' + (s.artist ? s.artist + ' — ' : '') + s.title, 'info');
    if (id === R.sel) {
      updateNP();
      if (Math.random() < 0.5) setTimeout(() => { const m = crew.byId.marty; say(m, songComment(s), 7000); crew.gesture(m, Math.random() < 0.5 ? 'jazz' : 'guns', 2.5); }, 3000 + Math.random() * 5000);
      else if (Math.random() < 0.5) setTimeout(() => say(crew.byId[Math.random() < 0.5 ? 'randy' : 'kayla'], statusLine(crew.byId[Math.random() < 0.5 ? 'randy' : 'kayla'], R), 6000), 4000);
    }
  },
  onEvent: (e) => {
    const n = STATIONS[e.station].short; const L = e.station === 'llr';
    if (e.kind === 'down') setAlert(L ? 'dwayne' : 'sheldon', n + ' now-playing is not answering (' + e.err + ').');
    if (e.kind === 'recovered') { setAlert(L ? 'dwayne' : 'sheldon', null); log(n + ' endpoint is answering again.', 'ok'); }
    if (e.kind === 'stale') setAlert(L ? 'agnes' : 'phoebe', 'Same ' + n + ' track for ' + e.mins + ' minutes. Is it stuck?');
    if (e.kind === 'stale-clear') setAlert(L ? 'agnes' : 'phoebe', null);
    if (e.kind === 'repeat') setAlert('theo', n + ' played "' + e.title + '" twice in a row.');
    if (e.kind === 'repeat-clear') setAlert('theo', null);
    if (e.kind === 'mount-missing') setAlert('ryder', n + ' Icecast mount is missing.');
    if (e.kind === 'mount-back') setAlert('ryder', null);
  },
  onAudio: (s) => {
    $('#play').classList.toggle('on', R.wantPlay); $('#play').innerHTML = R.wantPlay ? '&#10073;&#10073;' : '&#9654;';
    if (s === 'playing') { if (crew.byId.dj.alert) setAlert('dj', null); log('Booth is live on ' + R.station.short + '.', 'ok', 'dj'); }
    if (s === 'failed') setAlert('dj', 'The booth cannot reach the ' + R.station.short + ' stream.');
    if (s === 'blocked') log('Tap play to start the audio.', 'info');
    updateNP();
  },
});

// Marty's spoken jokes (pre-rendered clips served by office-ai). Gestures last as long as the clip.
voice = new MartyVoice({ base: (window.OFFICE_CONFIG || {}).voiceBase, radio: R });

// ---------- DJ booth console: drives the live station through the studio API (login required) ----------
const booth = new BoothConsole({ radio: R, onLog: (t) => log(t, 'info', 'dj'),
  onOpen: () => { for (const k in walk.keys) walk.keys[k] = false; walk.joy.x = walk.joy.y = 0; say(crew.byId.dj, "Board's all yours.", 3000); } });
const boothTag = document.createElement('button'); boothTag.type = 'button'; boothTag.className = 'tag booth'; boothTag.setAttribute('aria-label', 'Open the DJ booth console');
boothTag.innerHTML = '<i></i><b>DJ BOOTH</b>'; labels.appendChild(boothTag); boothTag.addEventListener('click', () => booth.open());
const nearBooth = () => walkMode && Math.hypot(walk.pos.x - 12.7, walk.pos.z - 6.8) < 2.6;
window.__office.voice = voice;
{ const g0 = crew.gesture.bind(crew); crew.gesture = (p, g, dur = 2.4) => g0(p, g, p.def.id === 'marty' && p.voiceMs ? Math.max(dur, p.voiceMs / 1000) : dur); }
const martyBtn = document.createElement('button'); martyBtn.id = 'martyVoice'; martyBtn.type = 'button';
const paintMarty = () => { martyBtn.textContent = voice.muted ? 'Marty: muted' : 'Marty: voice'; martyBtn.classList.toggle('off', voice.muted); martyBtn.setAttribute('aria-pressed', String(!voice.muted)); };
martyBtn.addEventListener('click', () => { voice.setMuted(!voice.muted); paintMarty(); }); paintMarty(); $('#viewbar').appendChild(martyBtn);

// ---------- UI ----------
let selected = null;
const chats = {};
function select(p, open) {
  selected = p; $('#chatWho').innerHTML = '<i class="dot ' + p.status.toLowerCase() + '"></i><div><b>' + esc(p.def.name) + '</b><span>' + esc(p.def.role) + '</span></div>';
  if (p.def.id === 'marty') { const [j, g] = JOKES[(Math.random() * JOKES.length) | 0]; say(p, j, 8000); crew.gesture(p, g, 3); pushChat(p, 'them', j); }
  else { const line = statusLine(p, R); say(p, line, 7000); pushChat(p, 'them', line); }
  if (p.def.id === 'jimmy') p.lookCam = 3;
  if (open) setTab('chat');
  renderChat(); renderCrew();
}
function pushChat(p, who, text, ai) { (chats[p.def.id] ||= []).push({ who, text, ai }); if (chats[p.def.id].length > 40) chats[p.def.id].shift(); }
function renderChat() {
  const box = $('#chatLog'); if (!selected) { box.innerHTML = '<p class="hint">Tap anybody in the office to talk to them.</p>'; return; }
  box.innerHTML = (chats[selected.def.id] || []).map(m => '<div class="msg ' + m.who + '">' + esc(m.text) + (m.ai ? '<em>AI</em>' : '') + '</div>').join(''); box.scrollTop = box.scrollHeight;
}
$('#chatForm').addEventListener('submit', async (e) => {
  e.preventDefault(); const inp = $('#chatInput'); const text = inp.value.trim(); if (!text || !selected) return; inp.value = ''; const p = selected;
  pushChat(p, 'me', text); renderChat(); const r = await ask(p, text, R, timeline); pushChat(p, 'them', r.text, r.ai); say(p, r.text, 7000); if (p === selected) renderChat();
});
function setTab(t) { document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); document.querySelectorAll('.tab').forEach(s => s.classList.toggle('on', s.id === 'tab-' + t)); $('#panel').classList.add('open'); }
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { if ($('#panel').classList.contains('open') && b.classList.contains('on')) $('#panel').classList.remove('open'); else setTab(b.dataset.tab); }));
$('#grab').addEventListener('click', () => $('#panel').classList.toggle('open'));
function renderCrew() {
  const W = crew.list.filter(p => p.status === 'Working').length, A = crew.list.filter(p => p.alert).length;
  $('#stWorking').textContent = W + '/' + crew.list.length; $('#stAlerts').textContent = A; $('#stAlerts').parentElement.classList.toggle('hot', A > 0);
  const L = R.st.llr, J = R.st.jlr; $('#stListen').textContent = ((L.listeners || 0) + (J.listeners || 0)) || '–';
  $('#crewList').innerHTML = crew.list.map(p => '<button class="row' + (p === selected ? ' sel' : '') + '" data-id="' + p.def.id + '"><i class="dot ' + p.status.toLowerCase() + '"></i><div><b>' + esc(p.def.name) + '</b><span>' + esc(p.alert || (p.def.role + ' · ' + p.label)) + '</span></div><em>' + p.status + '</em></button>').join('');
}
$('#crewList').addEventListener('click', (e) => { const b = e.target.closest('.row'); if (!b) return; const p = crew.byId[b.dataset.id]; flyTo(p); select(p, false); });
function flyTo(p) { goal.t.set(p.pos.x, 0.8, p.pos.z); goal.r = aspectFix(6.5); goal.ph = 0.95; snapping = 1.5; }
function renderTimeline() {
  const el = $('#tlList'); if (!el) return;
  el.innerHTML = timeline.slice(0, 50).map(e => '<li class="' + e.level + '"><time>' + e.t.toLocaleTimeString('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit', second: '2-digit' }) + '</time><span>' + esc(e.text) + '</span></li>').join('');
}
function renderStations() {
  $('#stationCards').innerHTML = Object.values(STATIONS).map(S => {
    const s = R.st[S.id]; const state = s.ok === false ? 'down' : (s.stale || s.repeat || s.iceOk === false) ? 'warn' : s.ok ? 'up' : 'wait';
    const word = { down: 'DOWN', warn: 'CHECK', up: s.onAir ? 'ON AIR' : 'UP', wait: '…' }[state];
    const mins = s.title ? Math.round((Date.now() - s.trackSince) / 60000) : 0;
    return '<div class="card ' + state + '" style="--c:' + S.color + '"><header><b>' + S.name + '</b><em>' + word + '</em></header>'
      + '<p class="now">' + esc(s.title || '—') + '<span>' + esc(s.artist || '') + '</span></p>'
      + '<dl><div><dt>Listeners</dt><dd>' + (s.listeners ?? '–') + '</dd></div><div><dt>Peak today</dt><dd>' + (s.peak ?? '–') + '</dd></div><div><dt>On this track</dt><dd>' + mins + 'm</dd></div><div><dt>Icecast</dt><dd>' + (s.iceOk == null ? '…' : s.iceOk ? s.mounts + ' mount' + (s.mounts === 1 ? '' : 's') : 'missing') + '</dd></div></dl>'
      + '<footer>' + (s.lastOk ? 'Checked ' + Math.round((Date.now() - s.lastOk) / 1000) + 's ago via ' + s.via : (s.err ? 'Error: ' + esc(s.err) : 'Checking…')) + (s.repeat ? ' · repeat: ' + esc(s.repeat) : '') + (s.show ? ' · ' + esc(s.show) : '') + '</footer></div>';
  }).join('');
}
function updateNP() {
  const S = R.station, s = R.st[R.sel];
  $('#npText').textContent = s.title ? (s.artist ? s.artist + ' — ' : '') + s.title : 'Tuning in…';
  document.querySelectorAll('#radio .seg button').forEach(b => b.classList.toggle('on', b.dataset.st === R.sel));
  $('#radio').style.setProperty('--c', S.color); $('#onair').classList.toggle('live', R.playing);
  world.boothScreenTex.draw({ name: S.name, color: S.color, title: s.title, artist: s.artist, listeners: s.listeners, onAir: R.playing || s.onAir });
}
document.querySelectorAll('#radio .seg button').forEach(b => b.addEventListener('click', () => R.select(b.dataset.st)));
$('#play').addEventListener('click', () => R.toggle());
const nav = $('#rooms'); for (const [k, r] of Object.entries(ROOMS)) { const b = document.createElement('button'); b.textContent = r.label; b.dataset.room = k; b.addEventListener('click', () => snap(k)); nav.appendChild(b); }


// ---------- tap to pick ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function tap(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(crew.group.children, true)[0];
  let p = hit?.object.userData.crew;
  if (!p) { // forgiving touch: nearest head on screen within 40px
    let best = 40; for (const q of crew.list) { v3.set(q.pos.x, 1.3, q.pos.z).project(camera); const d = Math.hypot((v3.x * 0.5 + 0.5) * innerWidth - x, (-v3.y * 0.5 + 0.5) * innerHeight - y); if (d < best && v3.z < 1) { best = d; p = q; } }
  }
  if (p) select(p, false);
  else { const pt = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.8), pt) && pt.x > 12.6 && pt.x < 14.1 && pt.z > 5.4 && pt.z < 8.2) booth.open(); }
}

// ---------- ambient life ----------
let nextJoke = 25, nextMeeting = 240 + Math.random() * 200, nextJimmy = 30, nextChatter = 18;
const CHATTER = { kurt: ['Is anybody going to finish this chili? Asking for me.', 'The vending machine owes me 75 cents. I will wait.'], dwayne: ['Perimeter check complete. Jimmy, why is my stapler wet?', 'Beets are up four percent. Not that anyone asked.'], jimmy: ['...', 'So Dwayne just alphabetized the alphabet.'], agnes: ['Somebody used my mug. I will find out who.', 'Kurt, that is a business expense? A churro?'], kayla: ['Okay but who is DJ Luna dating?', 'This song is SO my vibe right now.'], reed: ['I have been here for years. Nobody knows what I do. Including me.', 'Do not eat the beans on my desk. They are not beans.'], theo: ['Please remember to fill out the form about the forms.', '*sigh*'], randy: ['I could totally harmonize with this.', 'Anybody want to start an office a cappella group? No? Cool cool.'], ryder: ['I am basically running this place from my laptop.', 'Pivoting to radio. It is the future.'], phoebe: ['Who wants a muffin? I made extra.'], omar: ['Kurt, that is not how decimals work.'], paige: ['Lowride Paper, this is Paige. ...They hung up again.'], sheldon: ['Do not talk to me. Crossword.'], dj: ['Keep it locked, South Side!', 'Lowride Life, low and slow, all day.'] };
function ambient(dt) {
  nextJoke -= dt; nextMeeting -= dt; nextJimmy -= dt; nextChatter -= dt;
  if (nextJoke <= 0) { nextJoke = 40 + Math.random() * 40; const m = crew.byId.marty; const [j, g] = JOKES[(Math.random() * JOKES.length) | 0]; say(m, j, 8500); crew.gesture(m, g, 3); if (Math.random() < 0.4) setTimeout(() => { const o = crew.byId[Math.random() < 0.5 ? 'jimmy' : 'theo']; if (o.def.id === 'jimmy') o.lookCam = 3; else crew.gesture(o, 'facepalm', 2); }, 1500); }
  if (nextMeeting <= 0) { nextMeeting = 360 + Math.random() * 240; const who = crew.meeting(); say(crew.byId.marty, 'Conference room, everybody! Five minutes! Bring your enthusiasm! And snacks.', 6000); log('Marty called a meeting in the conference room (' + who.join(', ') + ').', 'info', 'marty'); }
  if (nextJimmy <= 0) { nextJimmy = 35 + Math.random() * 30; crew.byId.jimmy.lookCam = 2.5; }
  if (nextChatter <= 0) { nextChatter = 14 + Math.random() * 16; const p = crew.list[(Math.random() * crew.list.length) | 0]; if (p.def.id !== 'marty' && !p.alert && !(p.bubbleUntil > performance.now())) { const lines = CHATTER[p.def.id]; if (lines) say(p, lines[(Math.random() * lines.length) | 0], 5000); } }
}

// ---------- loop ----------
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 46 : 38; viewOffset(); }
// keep the 3D focus in the part of the screen the panels don't cover
function viewOffset() {
  const w = innerWidth, h = innerHeight; let ox = 0, oy = 0;
  if (!walkMode) {
    if (w >= h) { const pw = $('#panel').offsetWidth || 0; ox = (pw + 8) / 2; oy = -10; }
    else { const top = $('#top').getBoundingClientRect().bottom; const bottom = 140 + 44; oy = (bottom - top) / 2; }
  }
  camera.setViewOffset(w, h, ox, oy, w, h); camera.updateProjectionMatrix();
}
addEventListener('resize', () => { resize(); }); resize();
snap(params.get('room') && ROOMS[params.get('room')] ? params.get('room') : 'overview', true);
if (params.get('view') === 'walk') { setWalk(true); if (params.get('pov') === 'first') setPov('first'); if (params.has('wx')) { walk.pos.set(+params.get('wx'), 0, +params.get('wz')); walk.yaw = walk.face = +(params.get('wy') || Math.PI); } }
updateSky(); setInterval(updateSky, 30000); renderCrew(); renderChat(); renderStations(); updateNP();
log('Office opened. The crew is clocked in.', 'ok'); R.start();
if (params.get('booth') || location.hash === '#booth') setTimeout(() => booth.open(), 700);
// 24/7 helper: show what happened while the page was closed, and keep its alerts on the desks
const pageT0 = Date.now(), srvSeen = new Set(), srvAlerts = {};
syncServer((s) => {
  let add = false;
  for (const e of (s.timeline || [])) { const k = e.ts + e.text; if (srvSeen.has(k)) continue; srvSeen.add(k); if (e.ts * 1000 < pageT0) { timeline.push({ t: new Date(e.ts * 1000), text: e.text, level: e.level, who: null }); add = true; } }
  if (add) { timeline.sort((a, b) => b.t - a.t); timeline.length = Math.min(timeline.length, 80); renderTimeline(); }
  const now = {};
  for (const a of (s.alerts || [])) { if (!crew.byId[a.crew]) continue; now[a.crew] = 1; if (!crew.byId[a.crew].alert) { setAlert(a.crew, a.text); srvAlerts[a.crew] = 1; } }
  for (const id in srvAlerts) if (!now[id]) { delete srvAlerts[id]; if (crew.byId[id].alert) setAlert(id, null); }
});

setInterval(() => { renderCrew(); renderStations(); }, 2000);
let last = performance.now(), fpsN = 0, fpsT = 0; window.__fps = 0;
renderer.setAnimationLoop(() => {
  const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
  fpsN++; fpsT += dt; if (fpsT > 1) { window.__fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  const music = R.playing;
  crew.update(dt, t, music, camera.position); ambient(dt); updateCamera(dt);
  for (const f of world.anim.fans) f.rotation.y += dt * 2.4;
  // booth toys
  const live = R.playing; const oa = live ? 1.6 + Math.sin(t * 3) * 0.25 : 0.12; world.onAir.emissiveIntensity = oa; world.onAirLamp.material.emissiveIntensity = oa;
  world.anim.meters.forEach((m, i) => { m.scale.y = live ? 0.35 + Math.abs(Math.sin(t * (7 + i * 1.7)) * Math.sin(t * 2.3 + i)) * 0.65 : 0.05; });
  world.anim.lights.forEach((l, i) => l.emissiveIntensity = 0.6 + (Math.sin(t * 1.3 + i * 1.7) > 0 ? 1.2 : 0));
  world.anim.bobHead.rotation.x = live ? Math.sin(t * Math.PI * 3.1) * 0.35 : Math.sin(t * 2) * 0.05;
  if (needShadow) { cutaway(true); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); needShadow = false; }
  cutaway(false);
  renderer.render(scene, camera); updateLabels();
});
setTimeout(() => $('#loading').classList.add('gone'), 300);
