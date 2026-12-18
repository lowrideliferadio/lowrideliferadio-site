import * as THREE from 'three';
import { StudioAudio } from './audio.js';
import { buildWorld, ZONES, HOSTS, BOUNDS } from './world.js';

const canvas = document.getElementById('sceneCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe8f5);
scene.fog = new THREE.FogExp2(0xe6dfd6, 0.008);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 110);

// Player / Camera State
const player = {
  pos: new THREE.Vector3(...ZONES.overview.pos),
  velY: 0,
  onGround: true,
  yaw: ZONES.overview.yaw,
  pitch: ZONES.overview.pitch,
  targetPos: null,
  camMode: 0 // 0 = 1P Walk, 1 = Wide Loft Overview
};

// Toast helper
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// Austin CST Clock
const clockEl = document.getElementById('austinClock');
function updateAustinClock() {
  try {
    const t = new Date().toLocaleTimeString('en-US', {
      timeZone: 'America/Chicago',
      hour: 'numeric',
      minute: '2-digit'
    });
    clockEl.textContent = 'South Side Austin · ' + t + ' CST';
  } catch {
    clockEl.textContent = 'South Side Austin';
  }
}
updateAustinClock();
setInterval(updateAustinClock, 15000);

// Audio & Live Radio Stream
const radioBtn = document.getElementById('radioToggleBtn');
const radioIcon = document.getElementById('radioIcon');
const radioLabel = document.getElementById('radioLabel');
const npTrack = document.getElementById('npTrack');
const npArtist = document.getElementById('npArtist');

const studioAudio = new StudioAudio(
  (np) => {
    npTrack.textContent = np.title || 'Lowride Life Radio';
    npArtist.textContent = np.artist || 'South Side Austin · 24/7';
  },
  (playing, msg) => {
    radioBtn.classList.toggle('playing', playing);
    radioIcon.innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
    radioLabel.textContent = playing ? 'ON AIR' : 'LIVE';
    if (msg) showToast(msg);
  }
);
radioBtn.addEventListener('click', () => studioAudio.toggleLive());

// Keyboard controls (Desktop WASD / Arrows / Space / Shortcuts)
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space' && player.onGround) {
    player.velY = 4.6;
    player.onGround = false;
  } else if (e.code === 'KeyM') {
    toggleModal('mapModal');
  } else if (e.code === 'KeyV') {
    cycleCamera();
  } else if (e.code === 'KeyP') {
    togglePhotoMode();
  } else if (e.code === 'KeyG') {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    else canvas.requestPointerLock?.();
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

document.addEventListener('pointerlockchange', () => {
  document.body.classList.toggle('pointer-lock', document.pointerLockElement === canvas);
});

// ==========================================================
// MOVABLE ON-SCREEN VIRTUAL THUMB JOYSTICK (Multi-touch + Mouse!)
// ==========================================================
const joyZone = document.getElementById('joyZone');
const joyStick = document.getElementById('joyStick');
const joy = { active: false, pointerId: null, x: 0, y: 0, maxR: 34 };

function updateJoyVisual() {
  joyStick.style.transform = 'translate3d(' + (joy.x * joy.maxR).toFixed(1) + 'px,' + (joy.y * joy.maxR).toFixed(1) + 'px,0)';
}

joyZone.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  joyZone.setPointerCapture(e.pointerId);
  joy.active = true;
  joy.pointerId = e.pointerId;
  joyZone.classList.add('active');
  handleJoyMove(e);
});

function handleJoyMove(e) {
  if (!joy.active || e.pointerId !== joy.pointerId) return;
  const rect = joyZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > joy.maxR) {
    dx = (dx / dist) * joy.maxR;
    dy = (dy / dist) * joy.maxR;
  }
  joy.x = dx / joy.maxR;
  joy.y = dy / joy.maxR;
  player.targetPos = null;
  updateJoyVisual();
}

function endJoy(e) {
  if (!joy.active || e.pointerId !== joy.pointerId) return;
  joy.active = false;
  joy.pointerId = null;
  joy.x = 0;
  joy.y = 0;
  joyZone.classList.remove('active');
  updateJoyVisual();
}

joyZone.addEventListener('pointermove', handleJoyMove);
joyZone.addEventListener('pointerup', endJoy);
joyZone.addEventListener('pointercancel', endJoy);

document.getElementById('mobileJumpBtn').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  if (player.onGround) {
    player.velY = 4.6;
    player.onGround = false;
  }
});

// ==========================================================
// RIGHT-SIDE TOUCH-DRAG / MOUSE-DRAG TO LOOK + TAP INTERACT
// ==========================================================
const lookDrag = { active: false, pointerId: null, startX: 0, startY: 0, lastX: 0, lastY: 0, moved: 0 };
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let worldApi = null;

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerId === joy.pointerId) return;
  lookDrag.active = true;
  lookDrag.pointerId = e.pointerId;
  lookDrag.startX = lookDrag.lastX = e.clientX;
  lookDrag.startY = lookDrag.lastY = e.clientY;
  lookDrag.moved = 0;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (document.pointerLockElement === canvas) {
    player.yaw -= e.movementX * 0.0024;
    player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0022, -1.15, 1.15);
    return;
  }
  if (!lookDrag.active || e.pointerId !== lookDrag.pointerId) return;
  const dx = e.clientX - lookDrag.lastX;
  const dy = e.clientY - lookDrag.lastY;
  lookDrag.lastX = e.clientX;
  lookDrag.lastY = e.clientY;
  lookDrag.moved += Math.hypot(dx, dy);
  player.yaw -= dx * 0.0042;
  player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0036, -1.15, 1.15);
});

canvas.addEventListener('pointerup', (e) => {
  if (!lookDrag.active || e.pointerId !== lookDrag.pointerId) return;
  lookDrag.active = false;
  lookDrag.pointerId = null;
  if (lookDrag.moved < 10 && worldApi) {
    handleTap(e.clientX, e.clientY);
  }
});
canvas.addEventListener('pointercancel', (e) => {
  if (e.pointerId === lookDrag.pointerId) { lookDrag.active = false; lookDrag.pointerId = null; }
});

function handleTap(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(worldApi.interactables, false);
  if (hits.length > 0) {
    const tag = hits[0].object.userData.interact;
    if (tag === 'mimi' || tag === 'lola') { openHostCard(tag); return; }
    if (tag === 'mpc') { openPanel('mpcPanel'); return; }
    if (tag === 'lowrider') { openPanel('hydroPanel'); return; }
  }
  // Optional secondary tap-to-walk onto floor plane (y = 0)
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const pt = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(floorPlane, pt)) {
    if (pt.x > BOUNDS.minX && pt.x < BOUNDS.maxX && pt.z > BOUNDS.minZ && pt.z < BOUNDS.maxZ) {
      player.targetPos = new THREE.Vector3(pt.x, 1.68, pt.z);
    }
  }
}

// ==========================================================
// UI PANELS, ZONES, HOSTS, HYDRAULICS, MPC, FLOOR PLAN
// ==========================================================
function closeAllPanels() {
  for (const id of ['hostCard', 'hydroPanel', 'mpcPanel']) {
    document.getElementById(id).classList.add('hidden');
  }
}
function openPanel(id) {
  closeAllPanels();
  document.getElementById(id).classList.remove('hidden');
}
function toggleModal(id) {
  const el = document.getElementById(id);
  el.classList.toggle('hidden');
  if (id === 'mapModal' && !el.classList.contains('hidden')) drawFloorPlan();
}

function jumpToZone(key) {
  const z = ZONES[key];
  if (!z) return;
  player.camMode = 0;
  player.targetPos = null;
  player.pos.set(...z.pos);
  player.yaw = z.yaw;
  player.pitch = z.pitch;
  document.querySelectorAll('.chip[data-zone]').forEach(b => b.classList.toggle('active', b.dataset.zone === key));
  showToast(z.label);
}

document.querySelectorAll('.chip[data-zone]').forEach(btn => {
  btn.addEventListener('click', () => jumpToZone(btn.dataset.zone));
});

// Host Dialogue Cards (Mimi & Lola — Women-only hosts)
let activeHost = 'mimi';
const hostLineIdx = { mimi: 0, lola: 0 };
function openHostCard(key) {
  activeHost = key;
  const h = HOSTS[key];
  if (!h) return;
  document.getElementById('hostAvatar').textContent = h.avatar;
  document.getElementById('hostName').textContent = h.name;
  document.getElementById('hostRole').textContent = h.role;
  document.getElementById('hostLine').textContent = h.lines[hostLineIdx[key] % h.lines.length];
  openPanel('hostCard');
  jumpToZone('booth');
}
document.querySelectorAll('.chip-host').forEach(btn => {
  btn.addEventListener('click', () => openHostCard(btn.dataset.host));
});
document.getElementById('hostClose').addEventListener('click', closeAllPanels);
document.getElementById('hostNextLine').addEventListener('click', () => {
  hostLineIdx[activeHost] = (hostLineIdx[activeHost] + 1) % HOSTS[activeHost].lines.length;
  document.getElementById('hostLine').textContent = HOSTS[activeHost].lines[hostLineIdx[activeHost]];
});
document.getElementById('hostTuneBtn').addEventListener('click', () => {
  if (!studioAudio.playing) studioAudio.toggleLive();
});

// Hydraulics Drawer
document.getElementById('hydroBtn').addEventListener('click', () => {
  jumpToZone('garage');
  openPanel('hydroPanel');
});
document.getElementById('hydroClose').addEventListener('click', closeAllPanels);
document.querySelectorAll('.hydro-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.hydro;
    worldApi?.setHydraulics(mode);
    studioAudio.playHydraulics?.();
    document.querySelectorAll('.hydro-btn').forEach(b => b.classList.toggle('active', b === btn));
    showToast('Hydraulics: ' + btn.textContent);
  });
});

// Beat Lab 16-Pad MPC Drawer
const PAD_NAMES = [
  '808 Kick', 'Snare', 'Clap', 'CH Hat',
  'OH Hat', 'Rim', 'Low Tom', 'Cowbell',
  'Bass C', 'Bass Eb', 'Bass F', 'Bass G',
  'Chord 1', 'Chord 2', 'Scratch', 'Airhorn'
];
const mpcGrid = document.getElementById('mpcGrid');
PAD_NAMES.forEach((name, idx) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'mpc-pad';
  b.innerHTML = '<span>' + (idx + 1) + '</span><span>' + name + '</span>';
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    b.classList.add('hit');
    setTimeout(() => b.classList.remove('hit'), 140);
    studioAudio.triggerPad?.(idx);
  });
  mpcGrid.appendChild(b);
});
document.getElementById('mpcClose').addEventListener('click', closeAllPanels);

// Camera Switcher & Photo Mode & Lighting Switcher
function cycleCamera() {
  player.camMode = (player.camMode + 1) % 2;
  showToast(player.camMode === 0 ? 'Camera: First-Person Walk' : 'Camera: Wide Loft Overview');
}
function togglePhotoMode() {
  const on = document.body.classList.toggle('photo-mode');
  document.getElementById('photoExitBtn').classList.toggle('hidden', !on);
}
document.getElementById('camBtn').addEventListener('click', cycleCamera);
document.getElementById('photoBtn').addEventListener('click', togglePhotoMode);
document.getElementById('photoExitBtn').addEventListener('click', togglePhotoMode);
document.getElementById('timeBtn').addEventListener('click', () => {
  if (!worldApi) return;
  const name = worldApi.nextLighting();
  document.getElementById('timeLabel').textContent = name;
  showToast('Lighting: ' + name);
});
document.getElementById('mapBtn').addEventListener('click', () => toggleModal('mapModal'));
document.getElementById('mapClose').addEventListener('click', () => toggleModal('mapModal'));
document.getElementById('helpBtn').addEventListener('click', () => toggleModal('helpModal'));
document.getElementById('helpClose').addEventListener('click', () => toggleModal('helpModal'));

// 2D Floor Plan Canvas
const fpCanvas = document.getElementById('floorPlanCanvas');
const fpCtx = fpCanvas.getContext('2d');
function drawFloorPlan() {
  const w = fpCanvas.width, h = fpCanvas.height;
  fpCtx.fillStyle = '#1b1815';
  fpCtx.fillRect(0, 0, w, h);
  const toX = (x) => ((x + 13) / 26) * (w - 40) + 20;
  const toY = (z) => ((z + 9) / 18) * (h - 40) + 20;

  // Wood loft vs concrete garage
  fpCtx.fillStyle = '#5c412c';
  fpCtx.fillRect(toX(-13), toY(-9), toX(5) - toX(-13), toY(9) - toY(-9));
  fpCtx.fillStyle = '#4a4c50';
  fpCtx.fillRect(toX(5), toY(-9), toX(13) - toX(5), toY(9) - toY(-9));

  // Zones
  const boxes = [
    { x0: -11.8, z0: -8.4, x1: -5.8, z1: -2.5, label: 'BROADCAST BOOTH', col: 'rgba(232,68,68,0.28)' },
    { x0: -4.2, z0: -8.4, x1: 3.8, z1: -4.0, label: 'LOUNGE', col: 'rgba(240,138,56,0.25)' },
    { x0: -11.8, z0: 3.2, x1: -5.8, z1: 8.4, label: 'BEAT LAB', col: 'rgba(234,179,73,0.25)' },
    { x0: -1.5, z0: 4.5, x1: 2.8, z1: 8.2, label: 'TACO & ESPRESSO', col: 'rgba(130,190,140,0.24)' },
    { x0: 5.5, z0: -5.5, x1: 12.2, z1: 5.5, label: "'64 IMPALA BAY", col: 'rgba(90,165,240,0.26)' },
  ];
  for (const b of boxes) {
    fpCtx.fillStyle = b.col;
    fpCtx.fillRect(toX(b.x0), toY(b.z0), toX(b.x1) - toX(b.x0), toY(b.z1) - toY(b.z0));
    fpCtx.strokeStyle = 'rgba(255,255,255,0.28)';
    fpCtx.strokeRect(toX(b.x0), toY(b.z0), toX(b.x1) - toX(b.x0), toY(b.z1) - toY(b.z0));
    fpCtx.fillStyle = '#fff';
    fpCtx.font = '700 11px sans-serif';
    fpCtx.textAlign = 'center';
    fpCtx.fillText(b.label, (toX(b.x0) + toX(b.x1)) / 2, (toY(b.z0) + toY(b.z1)) / 2 + 4);
  }
  // Player marker
  fpCtx.fillStyle = '#f08a38';
  fpCtx.beginPath();
  fpCtx.arc(toX(player.pos.x), toY(player.pos.z), 7, 0, Math.PI * 2);
  fpCtx.fill();
  fpCtx.strokeStyle = '#fff';
  fpCtx.lineWidth = 2;
  fpCtx.stroke();
}

fpCanvas.addEventListener('click', (e) => {
  const r = fpCanvas.getBoundingClientRect();
  const px = ((e.clientX - r.left) / r.width) * fpCanvas.width;
  const py = ((e.clientY - r.top) / r.height) * fpCanvas.height;
  const wx = ((px - 20) / (fpCanvas.width - 40)) * 26 - 13;
  const wz = ((py - 20) / (fpCanvas.height - 40)) * 18 - 9;
  player.pos.x = THREE.MathUtils.clamp(wx, BOUNDS.minX, BOUNDS.maxX);
  player.pos.z = THREE.MathUtils.clamp(wz, BOUNDS.minZ, BOUNDS.maxZ);
  player.targetPos = null;
  toggleModal('mapModal');
  showToast('Teleported!');
});

// Floating 3D Labels
const labelsEl = document.getElementById('floatingLabels');
const TAGS = [
  { text: 'Mimi', sub: 'British Host', pos: new THREE.Vector3(-9.55, 2.05, -5.85) },
  { text: 'Lola', sub: 'Co-Host', pos: new THREE.Vector3(-8.05, 2.05, -5.85) },
  { text: 'Beat Lab MPC', sub: '16 Pads', pos: new THREE.Vector3(-8.8, 1.55, 5.2) },
  { text: "’64 Impala", sub: 'Hydraulics', pos: new THREE.Vector3(8.85, 1.85, 0.0) }
];
const tagEls = TAGS.map((t) => {
  const el = document.createElement('div');
  el.className = 'world-tag';
  el.innerHTML = t.text + '<span>' + t.sub + '</span>';
  labelsEl.appendChild(el);
  return el;
});
const _proj = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _toTag = new THREE.Vector3();
function updateLabels() {
  camera.getWorldDirection(_camDir);
  for (let i = 0; i < TAGS.length; i++) {
    _toTag.subVectors(TAGS[i].pos, camera.position);
    const dist = _toTag.length();
    const inFront = _toTag.dot(_camDir) > 0.35;
    _proj.copy(TAGS[i].pos).project(camera);
    const visible = inFront && _proj.z >= -1 && _proj.z <= 1 && dist < 10.5;
    tagEls[i].style.opacity = visible ? '1' : '0';
    if (visible) {
      const sx = (_proj.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-_proj.y * 0.5 + 0.5) * window.innerHeight;
      tagEls[i].style.left = sx + 'px';
      tagEls[i].style.top = sy + 'px';
    }
  }
}

// Resize Handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Boot World & Animation Loop
const loaderEl = document.getElementById('loader');
const loaderFill = document.getElementById('loaderFill');
const loaderSub = document.getElementById('loaderSub');

buildWorld(scene, renderer, (pct, label) => {
  loaderFill.style.width = Math.round(pct * 100) + '%';
  if (label) loaderSub.textContent = label;
}).then((api) => {
  worldApi = api;
  loaderFill.style.width = '100%';
  setTimeout(() => loaderEl.classList.add('done'), 260);
  setTimeout(() => loaderEl.remove(), 800);
}).catch((err) => {
  console.error('World build error:', err);
  loaderSub.textContent = 'Error loading studio: ' + err.message;
});

const clock = new THREE.Clock();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Compute movement input from Keyboard + Virtual Thumb Joystick!
  let moveZ = 0, moveX = 0;
  if (keys.KeyW || keys.ArrowUp) moveZ += 1;
  if (keys.KeyS || keys.ArrowDown) moveZ -= 1;
  if (keys.KeyA || keys.ArrowLeft) moveX -= 1;
  if (keys.KeyD || keys.ArrowRight) moveX += 1;

  if (joy.active) {
    moveX += joy.x;
    moveZ += -joy.y; // Pushing joystick up (negative screen Y) walks forward!
  }

  const speed = 4.6;
  if (Math.hypot(moveX, moveZ) > 0.05) {
    player.targetPos = null;
    const len = Math.max(1, Math.hypot(moveX, moveZ));
    moveX /= len;
    moveZ /= len;
    forward.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    right.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    player.pos.addScaledVector(forward, moveZ * speed * dt);
    player.pos.addScaledVector(right, moveX * speed * dt);
  } else if (player.targetPos) {
    const dx = player.targetPos.x - player.pos.x;
    const dz = player.targetPos.z - player.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.2) player.targetPos = null;
    else {
      player.pos.x += (dx / d) * Math.min(d, speed * dt);
      player.pos.z += (dz / d) * Math.min(d, speed * dt);
    }
  }

  // Gravity & Jump
  if (!player.onGround || player.pos.y > 1.68) {
    player.velY -= 12.5 * dt;
    player.pos.y += player.velY * dt;
    if (player.pos.y <= 1.68) {
      player.pos.y = 1.68;
      player.velY = 0;
      player.onGround = true;
    }
  }

  // Keep inside loft walls
  player.pos.x = THREE.MathUtils.clamp(player.pos.x, BOUNDS.minX, BOUNDS.maxX);
  player.pos.z = THREE.MathUtils.clamp(player.pos.z, BOUNDS.minZ, BOUNDS.maxZ);

  // Camera placement
  if (player.camMode === 0) {
    camera.position.copy(player.pos);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    camera.rotation.z = 0;
  } else {
    // Wide Brew-style architectural overview
    camera.position.set(-1.5, 4.1, 7.8);
    camera.lookAt(0.5, 1.3, -2.5);
  }

  if (worldApi) {
    worldApi.update(dt, elapsed, studioAudio.vuLevel || 0.25, studioAudio.np);
  }
  updateLabels();
  renderer.render(scene, camera);
}
animate();

// Expose clean debug hook for visual verification
window.__station = { jumpToZone, openHostCard, openPanel, player };
