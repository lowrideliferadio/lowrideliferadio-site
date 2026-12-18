// Lowride Life Radio · South Side Austin 3D Studio Engine
import * as THREE from 'three';
import { StudioAudio } from './audio.js';
import { buildStudioWorld, ROOM_PRESETS, BOUNDS } from './world.js';

const $ = id => document.getElementById(id);

// =========================================================================
// HOST DIALOGUE DATA (Women-only hosts: Mimi & Lola · South Side Austin)
// =========================================================================
const HOST_DIALOGUES = {
  mimi: {
    name: 'Mimi',
    avatar: 'M',
    role: 'British Host · Broadcast Booth (Left Mic)',
    greeting: 'Oi, welcome to Lowride Life Radio, South Side Austin! Pull up a chair — the studio monitors are hot and Lola and I are holding down the booth 24/7.',
    choices: [
      { label: 'What’s spinning tonight?', reply: 'Pure underground hip hop, chopped classics, and South Side Austin cruising anthems. Hit LIVE up top or tap the broadcast desk to hear it straight out of the booth.' },
      { label: 'Tell me about the ’64 in the garage', reply: 'That candy-apple burgundy ’64 in the garage bay? Proper South Side royalty. Go tap the hood or hit the Hydraulics button to watch her three-wheel!' },
      { label: 'Check out the Beat Lab?', reply: 'Head across the aisle to the Beat Lab — all 16 MPC pads are live, so you can bang out an 808 pattern right now while the turntables spin.' },
    ]
  },
  lola: {
    name: 'Lola',
    avatar: 'L',
    role: 'Co-Host · Broadcast Booth (Right Mic)',
    greeting: 'What’s good, South Side! You made it up to the second-floor loft. Grab a breakfast taco from the lounge bar and make yourself at home.',
    choices: [
      { label: 'How’s the South Side skyline?', reply: 'Best view in Austin right through those south windows. Tap Time & Lighting (T) to flip between Morning, Golden Hour, and Late Night Neon.' },
      { label: 'Any studio secrets?', reply: 'Try tapping the 16 MPC pads in the Beat Lab, bounce the studio basketball with B, or hit P for Photo Mode and snap a postcard from the loft.' },
      { label: 'Shout out the listeners!', reply: 'Big love to everybody cruising South Congress, Oltorf, and worldwide on lowrideliferadio.com — keep it low and slow!' },
    ]
  }
};

// =========================================================================
// RENDERER, SCENE, CAMERA
// =========================================================================
const canvas = $('sceneCanvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true, // Enables Photo Mode PNG capture reliably
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 80);

// Loading progress helper
const loaderFill = $('loaderFill');
const setLoad = pct => { if (loaderFill) loaderFill.style.width = pct + '%'; };

const world = buildStudioWorld(scene, setLoad);

// Subtle 3rd-person player marker (visible only in 3rd-person mode)
const playerAvatar = new THREE.Group();
const pBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.18, 0.22, 1.15, 14),
  new THREE.MeshStandardMaterial({ color: 0xe6b34a, roughness: 0.45, metalness: 0.3 })
);
pBody.position.y = 0.6;
const pHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.16, 14, 14),
  new THREE.MeshStandardMaterial({ color: 0x201c24, roughness: 0.35, metalness: 0.6 })
);
pHead.position.y = 1.38;
playerAvatar.add(pBody, pHead);
playerAvatar.visible = false;
scene.add(playerAvatar);

// =========================================================================
// AUDIO & LIVE RADIO
// =========================================================================
const npTrackEl = $('npTrack');
const npMetaEl = $('npMeta');
const radioBtn = $('radioToggleBtn');
const radioIcon = $('radioIcon');
const radioLabel = $('radioLabel');

let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

const studioAudio = new StudioAudio(
  (np) => {
    if (npTrackEl) npTrackEl.textContent = `${np.title} — ${np.artist}`;
    const lis = np.listeners != null ? ` · ${np.listeners} listening` : '';
    if (npMetaEl) npMetaEl.textContent = `${np.show || 'ON AIR'} · South Side Austin${lis}`;
  },
  (isPlaying, errMsg) => {
    radioBtn.classList.toggle('playing', isPlaying);
    radioIcon.innerHTML = isPlaying ? '&#10074;&#10074;' : '&#9654;';
    radioLabel.textContent = isPlaying ? 'ON AIR' : 'LIVE';
    if (errMsg) showToast(errMsg);
    else if (isPlaying) showToast('Live from South Side Austin — Lowride Life Radio');
  }
);

radioBtn.addEventListener('click', () => studioAudio.toggleLive());

// =========================================================================
// TIME-OF-DAY SYSTEM (Austin CST Auto / Morning / Golden Hour / Night)
// =========================================================================
const TIME_MODES = ['auto', 'morning', 'golden', 'night'];
const TIME_LABELS = { auto: 'Auto CST', morning: 'Morning', golden: 'Golden Hour', night: 'Late Night' };
let timeModeIdx = 0;

function getAustinHour() {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit', hour12: true
    }).formatToParts(new Date());
    const hr24 = Number(new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago', hour: 'numeric', hour12: false
    }).format(new Date()));
    const timeStr = parts.map(p => p.value).join('');
    $('austinClock').textContent = `South Side Austin · ${timeStr} CST`;
    return hr24;
  } catch (_) {
    return 17;
  }
}

function resolveLightingMood() {
  const mode = TIME_MODES[timeModeIdx];
  const hr = getAustinHour();
  const mood = mode === 'auto'
    ? (hr >= 6 && hr < 15 ? 'morning' : hr >= 15 && hr < 20 ? 'golden' : 'night')
    : mode;
  world.applyLightingMood(mood);
  $('timeBtnLabel').textContent = TIME_LABELS[mode];
  $('timeModeBadge').textContent = TIME_LABELS[mode];
}
resolveLightingMood();
setInterval(resolveLightingMood, 30000);

$('timeBtn').addEventListener('click', () => {
  timeModeIdx = (timeModeIdx + 1) % TIME_MODES.length;
  resolveLightingMood();
  showToast(`Lighting: ${TIME_LABELS[TIME_MODES[timeModeIdx]]}`);
});

// =========================================================================
// PLAYER, CAMERA MODES, SMOOTH GLIDE & CONTROLS
// =========================================================================
const CAM_MODES = ['walk', 'third', 'overview'];
const CAM_LABELS = { walk: '1st Person', third: '3rd Person', overview: 'Overview' };
let camModeIdx = 2; // Start in Loft Overview so the full loft shines immediately!

const player = {
  pos: new THREE.Vector3(0, 0, 2.8),
  velY: 0,
  yaw: 0,
  pitch: -0.06,
  walkTarget: null,
  grounded: true,
};

// Orbit state for Overview mode
const orbit = {
  pos: new THREE.Vector3(...ROOM_PRESETS.overview.pos),
  target: new THREE.Vector3(...ROOM_PRESETS.overview.target),
  yaw: 0.0,
  pitch: 0.22,
  dist: 9.8,
};

// Smooth glide animation state
const glide = {
  active: false,
  t: 0,
  dur: 0.75,
  fromPos: new THREE.Vector3(),
  toPos: new THREE.Vector3(),
  fromLook: new THREE.Vector3(),
  toLook: new THREE.Vector3(),
};

function updateCamUI() {
  const mode = CAM_MODES[camModeIdx];
  $('camModeLabel').textContent = CAM_LABELS[mode];
  playerAvatar.visible = mode === 'third';
}

function setCamMode(modeName) {
  const idx = CAM_MODES.indexOf(modeName);
  if (idx >= 0) camModeIdx = idx;
  updateCamUI();
}
updateCamUI();

$('camModeBtn').addEventListener('click', () => {
  camModeIdx = (camModeIdx + 1) % CAM_MODES.length;
  glide.active = false;
  updateCamUI();
  showToast(`Camera: ${CAM_LABELS[CAM_MODES[camModeIdx]]}`);
});

function jumpToRoom(roomKey) {
  const p = ROOM_PRESETS[roomKey];
  if (!p) return;
  document.querySelectorAll('.pill[data-scene]').forEach(b => b.classList.toggle('active', b.dataset.scene === roomKey));
  player.walkTarget = null;
  world.walkRing.visible = false;

  if (roomKey === 'overview') {
    setCamMode('overview');
    orbit.target.set(...p.target);
    orbit.yaw = 0.0;
    orbit.pitch = 0.22;
    orbit.dist = 9.8;
  } else {
    if (CAM_MODES[camModeIdx] === 'overview') setCamMode('walk');
    player.pos.set(p.walkPos[0], 0, p.walkPos[2]);
    player.yaw = p.walkYaw;
    player.pitch = -0.08;
  }

  glide.active = true;
  glide.t = 0;
  glide.fromPos.copy(camera.position);
  glide.toPos.set(...p.pos);
  const curDir = new THREE.Vector3();
  camera.getWorldDirection(curDir);
  glide.fromLook.copy(camera.position).add(curDir.multiplyScalar(5));
  glide.toLook.set(...p.target);
}

document.querySelectorAll('.pill[data-scene]').forEach(btn => {
  btn.addEventListener('click', () => jumpToRoom(btn.dataset.scene));
});

// =========================================================================
// KEYBOARD & POINTER / TOUCH INTERACTION
// =========================================================================
const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const k = e.key.toLowerCase();
  keys.add(k);

  if (k === 'v') $('camModeBtn').click();
  else if (k === 'f') toggleFloorPlan();
  else if (k === 't') $('timeBtn').click();
  else if (k === 'h') triggerLowriderHop();
  else if (k === 'b') triggerBallBounce();
  else if (k === 'p') togglePhotoMode();
  else if (k === 'r') { jumpToRoom('overview'); showToast('View reset to Loft Overview'); }
  else if (k === '?') $('helpModal').classList.toggle('hidden');
  else if (k === 'g') {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    else if (canvas.requestPointerLock) {
      if (CAM_MODES[camModeIdx] === 'overview') setCamMode('walk');
      canvas.requestPointerLock();
    }
  } else if (k === 'escape') {
    $('helpModal').classList.add('hidden');
    $('dialogueCard').classList.add('hidden');
    if (document.body.classList.contains('photo-mode')) togglePhotoMode();
  } else if (k === ' ' && player.grounded && CAM_MODES[camModeIdx] !== 'overview') {
    player.velY = 4.6;
    player.grounded = false;
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

document.addEventListener('pointerlockchange', () => {
  document.body.classList.toggle('pointer-locked', document.pointerLockElement === canvas);
});

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let dragState = { down: false, moved: false, sx: 0, sy: 0, lx: 0, ly: 0 };

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  dragState = { down: true, moved: false, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY };
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
});

canvas.addEventListener('pointermove', (e) => {
  if (document.pointerLockElement === canvas) {
    glide.active = false;
    player.yaw -= e.movementX * 0.0024;
    player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0022, -0.75, 0.7);
    return;
  }
  if (!dragState.down) return;
  const dx = e.clientX - dragState.lx;
  const dy = e.clientY - dragState.ly;
  if (Math.hypot(e.clientX - dragState.sx, e.clientY - dragState.sy) > 7) dragState.moved = true;
  dragState.lx = e.clientX;
  dragState.ly = e.clientY;
  glide.active = false;

  if (CAM_MODES[camModeIdx] === 'overview') {
    orbit.yaw -= dx * 0.0055;
    orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.0045, 0.12, 1.05);
  } else {
    player.yaw -= dx * 0.0048;
    player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0042, -0.72, 0.68);
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (!dragState.down) return;
  dragState.down = false;
  try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  if (!dragState.moved) handleSceneTap(e.clientX, e.clientY);
});

canvas.addEventListener('wheel', (e) => {
  if (CAM_MODES[camModeIdx] === 'overview') {
    orbit.dist = THREE.MathUtils.clamp(orbit.dist + e.deltaY * 0.01, 4.5, 10.6);
  }
}, { passive: true });

function handleSceneTap(clientX, clientY) {
  pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);

  // 1. Check interactive objects/hosts first
  const hits = raycaster.intersectObjects(world.interactables, false);
  if (hits.length > 0) {
    const info = hits[0].object.userData.interact;
    if (info) {
      triggerInteraction(info);
      return;
    }
  }

  // 2. Otherwise tap-to-walk on the studio floor!
  const floorHits = raycaster.intersectObjects(world.floorMeshes, false);
  if (floorHits.length > 0) {
    const pt = floorHits[0].point;
    const tx = THREE.MathUtils.clamp(pt.x, BOUNDS.minX, BOUNDS.maxX);
    const tz = THREE.MathUtils.clamp(pt.z, BOUNDS.minZ, BOUNDS.maxZ);
    if (CAM_MODES[camModeIdx] === 'overview') setCamMode('walk');
    glide.active = false;
    player.walkTarget = new THREE.Vector3(tx, 0, tz);
    world.walkRing.position.set(tx, 0.045, tz);
    world.walkRing.visible = true;
  }
}

function triggerInteraction(info) {
  if (info.type === 'host') {
    openHostDialogue(info.id);
  } else if (info.type === 'mpc') {
    world.flashMpcPad(info.pad);
    const soundName = studioAudio.playMpcPad(info.pad);
    showToast(`MPC Pad ${info.pad + 1}: ${soundName}`);
  } else if (info.type === 'hydraulics') {
    triggerLowriderHop();
  } else if (info.type === 'ball') {
    triggerBallBounce();
  } else if (info.type === 'radio') {
    studioAudio.toggleLive();
  } else if (info.type === 'vinyl') {
    studioAudio.playMpcPad(11);
    showToast('Vinyl spinning in the Beat Lab!');
  } else if (info.type === 'coffee') {
    studioAudio.playStudioCue('mimi');
    showToast('Fresh South Side espresso poured ☕');
  } else if (info.type === 'taco') {
    studioAudio.playStudioCue('lola');
    showToast('South Side Austin breakfast tacos — warm off the grill 🌮');
  }
}

function triggerLowriderHop() {
  world.triggerHydraulics();
  studioAudio.playHydraulics();
  showToast("’64 Impala Hydraulics hitting three-wheel!");
}

function triggerBallBounce() {
  world.bounceBall(player.pos);
  studioAudio.playBounce(0.85);
}

$('hydroBtn').addEventListener('click', triggerLowriderHop);
$('ballBtn').addEventListener('click', triggerBallBounce);

// =========================================================================
// MEET THE HOSTS (MIMI & LOLA) DIALOGUE CARD + FLOATING 3D TAGS
// =========================================================================
let activeHostId = 'mimi';

function openHostDialogue(hostId) {
  const data = HOST_DIALOGUES[hostId];
  if (!data) return;
  activeHostId = hostId;
  $('dlgAvatar').textContent = data.avatar;
  $('dlgName').textContent = data.name;
  $('dlgRole').textContent = data.role;
  $('dlgText').textContent = data.greeting;

  const choicesEl = $('dlgChoices');
  choicesEl.innerHTML = '';
  data.choices.forEach(ch => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dlg-choice';
    b.textContent = ch.label;
    b.addEventListener('click', () => {
      $('dlgText').textContent = ch.reply;
      studioAudio.playStudioCue(hostId);
    });
    choicesEl.appendChild(b);
  });

  $('dialogueCard').classList.remove('hidden');
  studioAudio.playStudioCue(hostId);
  jumpToRoom('booth');
}

document.querySelectorAll('.pill-host').forEach(btn => {
  btn.addEventListener('click', () => openHostDialogue(btn.dataset.host));
});
$('closeDlgBtn').addEventListener('click', () => $('dialogueCard').classList.add('hidden'));
$('dlgPlayClipBtn').addEventListener('click', () => {
  studioAudio.playStudioCue(activeHostId);
  showToast(`${HOST_DIALOGUES[activeHostId].name}: “You’re locked in to Lowride Life Radio, South Side Austin!”`);
});
$('dlgTuneLiveBtn').addEventListener('click', () => {
  if (!studioAudio.playing) studioAudio.toggleLive();
  else showToast('Live stream is already playing on the studio monitors');
});

// Create floating 3D name tags for Mimi & Lola
const labelContainer = $('floatingLabels');
const hostTags = Object.values(world.hosts).map(h => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'tag-3d';
  el.innerHTML = `${h.name}<small>${h.role}</small>`;
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    openHostDialogue(h.id);
  });
  labelContainer.appendChild(el);
  return { host: h, el };
});

// =========================================================================
// INTERACTIVE 2D FLOOR PLAN MINI-MAP (Tap any room to teleport!)
// =========================================================================
const floorPanel = $('floorPlanPanel');
const floorCanvas = $('floorPlanCanvas');
const fctx = floorCanvas.getContext('2d');

function toggleFloorPlan() {
  floorPanel.classList.toggle('hidden');
  $('mapBtn').classList.toggle('active', !floorPanel.classList.contains('hidden'));
}
$('mapBtn').addEventListener('click', toggleFloorPlan);
$('closeMapBtn').addEventListener('click', toggleFloorPlan);

function worldToMap(x, z) {
  const mx = ((x - (-12.5)) / 25) * floorCanvas.width;
  const mz = ((z - (-8.5)) / 17) * floorCanvas.height;
  return [mx, mz];
}

function drawFloorPlan() {
  if (floorPanel.classList.contains('hidden')) return;
  const W = floorCanvas.width, H = floorCanvas.height;
  fctx.clearRect(0, 0, W, H);
  fctx.fillStyle = '#120e16';
  fctx.fillRect(0, 0, W, H);

  // Draw 4 studio zones
  const zones = [
    { x: -12.0, z: -8.2, w: 9.8, h: 7.2, color: 'rgba(224,49,67,0.22)', border: '#e03143', name: 'BROADCAST BOOTH' },
    { x: 1.8, z: -8.2, w: 10.2, h: 7.2, color: 'rgba(230,179,74,0.18)', border: '#e6b34a', name: 'BEAT LAB' },
    { x: -12.0, z: 1.2, w: 10.2, h: 6.8, color: 'rgba(138,85,54,0.25)', border: '#b0714a', name: 'LOUNGE & BAR' },
    { x: 1.8, z: 1.2, w: 10.2, h: 6.8, color: 'rgba(110,120,136,0.25)', border: '#8e99ad', name: 'GARAGE BAY' },
  ];
  zones.forEach(z => {
    const [x1, y1] = worldToMap(z.x, z.z);
    const [x2, y2] = worldToMap(z.x + z.w, z.z + z.h);
    fctx.fillStyle = z.color;
    fctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    fctx.strokeStyle = z.border;
    fctx.lineWidth = 1.2;
    fctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    fctx.fillStyle = '#f5efe6';
    fctx.font = 'bold 9px sans-serif';
    fctx.textAlign = 'center';
    fctx.fillText(z.name, (x1 + x2) / 2, (y1 + y2) / 2 + 3);
  });

  // Mimi & Lola dots
  Object.values(world.hosts).forEach(h => {
    const [hx, hy] = worldToMap(h.pos.x, h.pos.z);
    fctx.fillStyle = '#e03143';
    fctx.beginPath(); fctx.arc(hx, hy, 4, 0, Math.PI * 2); fctx.fill();
  });

  // Player dot + heading arrow
  const [px, py] = worldToMap(player.pos.x, player.pos.z);
  fctx.save();
  fctx.translate(px, py);
  fctx.rotate(-player.yaw);
  fctx.fillStyle = 'rgba(255,211,113,0.35)';
  fctx.beginPath(); fctx.moveTo(0, 0); fctx.lineTo(-7, -15); fctx.lineTo(7, -15); fctx.closePath(); fctx.fill();
  fctx.fillStyle = '#ffd371';
  fctx.beginPath(); fctx.arc(0, 0, 4.5, 0, Math.PI * 2); fctx.fill();
  fctx.restore();
}

floorCanvas.addEventListener('click', (e) => {
  const rect = floorCanvas.getBoundingClientRect();
  const u = (e.clientX - rect.left) / rect.width;
  const v = (e.clientY - rect.top) / rect.height;
  const wx = THREE.MathUtils.clamp(-12.5 + u * 25, BOUNDS.minX, BOUNDS.maxX);
  const wz = THREE.MathUtils.clamp(-8.5 + v * 17, BOUNDS.minZ, BOUNDS.maxZ);
  setCamMode('walk');
  glide.active = false;
  player.walkTarget = null;
  world.walkRing.visible = false;
  player.pos.set(wx, 0, wz);
  showToast('Teleported via Floor Plan');
});

// =========================================================================
// PHOTO MODE, HELP MODAL, MOBILE HUD COLLAPSE
// =========================================================================
function togglePhotoMode() {
  const on = !document.body.classList.contains('photo-mode');
  document.body.classList.toggle('photo-mode', on);
  $('photoBar').classList.toggle('hidden', !on);
  $('photoBtn').classList.toggle('active', on);
}
$('photoBtn').addEventListener('click', togglePhotoMode);
$('exitPhotoBtn').addEventListener('click', togglePhotoMode);
$('snapPhotoBtn').addEventListener('click', () => {
  renderer.render(scene, camera);
  const link = document.createElement('a');
  link.download = 'lowride-life-radio-studio.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('Studio photo saved!');
});

$('helpBtn').addEventListener('click', () => $('helpModal').classList.toggle('hidden'));
$('closeHelpBtn').addEventListener('click', () => $('helpModal').classList.add('hidden'));
$('helpModal').addEventListener('click', (e) => {
  if (e.target === $('helpModal')) $('helpModal').classList.add('hidden');
});

$('mobileHudToggle').addEventListener('click', () => {
  $('hudDock').classList.toggle('collapsed');
});

// =========================================================================
// MAIN ANIMATION LOOP
// =========================================================================
const clock = new THREE.Clock();
const tmpVec = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const mode = CAM_MODES[camModeIdx];

  // Movement (WASD / Arrow Keys / Tap-to-Walk)
  let moveF = 0, moveR = 0;
  if (keys.has('w') || keys.has('arrowup')) moveF += 1;
  if (keys.has('s') || keys.has('arrowdown')) moveF -= 1;
  if (keys.has('d') || keys.has('arrowright')) moveR += 1;
  if (keys.has('a') || keys.has('arrowleft')) moveR -= 1;

  if ((moveF !== 0 || moveR !== 0) && mode === 'overview') {
    setCamMode('walk');
    glide.active = false;
  }

  if (moveF !== 0 || moveR !== 0) {
    player.walkTarget = null;
    world.walkRing.visible = false;
    const speed = keys.has('shift') ? 6.4 : 4.2;
    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    const dx = (-sin * moveF + cos * moveR);
    const dz = (-cos * moveF - sin * moveR);
    const len = Math.hypot(dx, dz) || 1;
    player.pos.x = THREE.MathUtils.clamp(player.pos.x + (dx / len) * speed * dt, BOUNDS.minX, BOUNDS.maxX);
    player.pos.z = THREE.MathUtils.clamp(player.pos.z + (dz / len) * speed * dt, BOUNDS.minZ, BOUNDS.maxZ);
  } else if (player.walkTarget) {
    const dx = player.walkTarget.x - player.pos.x;
    const dz = player.walkTarget.z - player.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.2) {
      player.walkTarget = null;
      world.walkRing.visible = false;
    } else {
      const step = Math.min(dist, 4.4 * dt);
      player.pos.x += (dx / dist) * step;
      player.pos.z += (dz / dist) * step;
      const desiredYaw = Math.atan2(-dx, -dz);
      let diff = desiredYaw - player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.yaw += diff * Math.min(1, dt * 6);
    }
  }

  // Jump gravity
  if (!player.grounded || player.pos.y > 0) {
    player.velY -= 13.5 * dt;
    player.pos.y += player.velY * dt;
    if (player.pos.y <= 0) {
      player.pos.y = 0;
      player.velY = 0;
      player.grounded = true;
    }
  }

  playerAvatar.position.copy(player.pos);
  playerAvatar.rotation.y = player.yaw;

  // Camera placement
  if (glide.active) {
    glide.t += dt / glide.dur;
    const e = 1 - Math.pow(1 - Math.min(1, glide.t), 3);
    camera.position.lerpVectors(glide.fromPos, glide.toPos, e);
    tmpVec.lerpVectors(glide.fromLook, glide.toLook, e);
    camera.lookAt(tmpVec);
    if (glide.t >= 1) glide.active = false;
  } else if (mode === 'overview') {
    const cx = THREE.MathUtils.clamp(orbit.target.x + Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist, -11.6, 11.6);
    const cy = THREE.MathUtils.clamp(orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, 1.4, 4.9);
    const cz = THREE.MathUtils.clamp(orbit.target.z + Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist, -7.8, 7.6);
    camera.position.set(cx, cy, cz);
    camera.lookAt(orbit.target);
  } else if (mode === 'walk') {
    camera.position.set(player.pos.x, player.pos.y + 1.65, player.pos.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    camera.rotation.z = 0;
  } else {
    // 3rd person follow
    const back = 2.8;
    const cx = THREE.MathUtils.clamp(player.pos.x + Math.sin(player.yaw) * back, BOUNDS.minX - 0.5, BOUNDS.maxX + 0.5);
    const cz = THREE.MathUtils.clamp(player.pos.z + Math.cos(player.yaw) * back, BOUNDS.minZ - 0.5, BOUNDS.maxZ + 0.5);
    camera.position.set(cx, player.pos.y + 2.15, cz);
    camera.lookAt(player.pos.x, player.pos.y + 1.35, player.pos.z);
  }

  // Update world animations & audio VU
  const vu = studioAudio.getVuLevel(elapsed);
  world.update(dt, elapsed, vu, studioAudio.np, studioAudio.playing, (intensity) => studioAudio.playBounce(intensity));

  // Project 3D host name tags
  hostTags.forEach(({ host, el }) => {
    tmpVec.set(host.pos.x, host.labelY, host.pos.z).project(camera);
    if (tmpVec.z > 1 || tmpVec.z < -1) {
      el.style.display = 'none';
    } else {
      el.style.display = 'block';
      el.style.left = ((tmpVec.x * 0.5 + 0.5) * window.innerWidth) + 'px';
      el.style.top = ((-tmpVec.y * 0.5 + 0.5) * window.innerHeight) + 'px';
    }
  });

  drawFloorPlan();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Finish loading splash smoothly
setLoad(100);
setTimeout(() => {
  const ls = $('loadingScreen');
  if (ls) {
    ls.classList.add('fade-out');
    setTimeout(() => ls.remove(), 420);
  }
}, 250);

animate();
