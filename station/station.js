import * as THREE from 'three';
import { StudioAudio } from './audio.js?v=4';
import { buildWorld, ZONES, HOSTS, BOUNDS, PROXIMITY_POINTS } from './world.js?v=4';
import { MpcWorkstation } from './mpc-engine.js?v=4';

const canvas = document.getElementById('sceneCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();

scene.background = new THREE.Color(0xdca97a);
scene.fog = new THREE.FogExp2(0xd4a984, 0.0052);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 220);

const player = {
  pos: new THREE.Vector3(...ZONES.overview.pos),
  velY: 0,
  onGround: true,
  yaw: ZONES.overview.yaw,
  pitch: ZONES.overview.pitch,
  targetPos: null,
  camMode: 0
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
      timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit'
    });
    clockEl.textContent = 'South Side Austin · ' + t + ' CST';
  } catch {
    clockEl.textContent = 'South Side Austin';
  }
}
updateAustinClock();
setInterval(updateAustinClock, 15000);

// Audio & Live Radio Stream (synced to top HUD + Browser Modal Stream Strip!)
const radioBtn = document.getElementById('radioToggleBtn');
const radioIcon = document.getElementById('radioIcon');
const radioLabel = document.getElementById('radioLabel');
const npTrack = document.getElementById('npTrack');
const npArtist = document.getElementById('npArtist');

const modalStreamBtn = document.getElementById('modalStreamBtn');
const modalStreamIcon = document.getElementById('modalStreamIcon');
const modalStreamLabel = document.getElementById('modalStreamLabel');
const modalNpTrack = document.getElementById('modalNpTrack');
const modalNpArtist = document.getElementById('modalNpArtist');
const modalListeners = document.getElementById('modalListeners');
const modalVolSlider = document.getElementById('modalVolSlider');

const studioAudio = new StudioAudio(
  (np) => {
    const t = np.title || 'Lowride Life Radio';
    const a = np.artist || 'South Side Austin · 24/7';
    npTrack.textContent = t;
    npArtist.textContent = a;
    modalNpTrack.textContent = t;
    modalNpArtist.textContent = a;
    modalListeners.textContent = np.listeners != null ? np.listeners + ' LISTENING' : (np.show || 'ON AIR');
  },
  (playing, msg) => {
    for (const [btn, ic, lb] of [[radioBtn, radioIcon, radioLabel], [modalStreamBtn, modalStreamIcon, modalStreamLabel]]) {
      btn.classList.toggle('playing', playing);
      ic.innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
      lb.textContent = playing ? 'ON AIR' : 'LIVE';
    }
    if (msg) showToast(msg);
  }
);
radioBtn.addEventListener('click', () => studioAudio.toggleLive());
modalStreamBtn.addEventListener('click', () => studioAudio.toggleLive());
modalVolSlider.addEventListener('input', () => {
  studioAudio.audio.volume = Number(modalVolSlider.value) / 100;
});

// ==========================================================
// FULL FUNCTIONING AKAI MPC LIVE III / MPC ONE WORKSTATION UI
// ==========================================================
const mpcModal = document.getElementById('mpcModal');
const mpcUnit = document.getElementById('mpcUnit');
const mpcModelLabel = document.getElementById('mpcModelLabel');
const mpcGrid = document.getElementById('mpcGrid');
const mpcStepRow = document.getElementById('mpcStepRow');
const mpcScreenCanvas = document.getElementById('mpcScreenCanvas');
const mpcScreenCtx = mpcScreenCanvas.getContext('2d');

const KEY_MAP = ['Digit1','Digit2','Digit3','Digit4','KeyQ','KeyW','KeyE','KeyR','KeyA','KeyS','KeyD','KeyF','KeyZ','KeyX','KeyC','KeyV'];
const KEY_HINT = ['1','2','3','4','Q','W','E','R','A','S','D','F','Z','X','C','V'];
const REPEAT_RATES = [0, 4, 8, 16, 32];

let mpcPadEls = [];
let mpcStepEls = [];

const mpcEngine = new MpcWorkstation((hitPadIdx) => {
  if (typeof hitPadIdx === 'number' && mpcPadEls[hitPadIdx]) {
    mpcPadEls[hitPadIdx].classList.add('hit');
    setTimeout(() => mpcPadEls[hitPadIdx]?.classList.remove('hit'), 110);
  }
  renderMpcUI();
});

function buildMpcDom() {
  mpcGrid.innerHTML = '';
  mpcPadEls = [];
  const kit = mpcEngine.getKit();
  kit.forEach((spec, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mpc-pad';
    b.style.setProperty('--pad-col', spec.color);
    b.innerHTML = '<div class="mpc-pad-top"><span>PAD ' + (idx + 1) + '</span><span>' + KEY_HINT[idx] + '</span></div><div class="mpc-pad-name">' + spec.name + '</div>';
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const rect = b.getBoundingClientRect();
      const vel = Math.max(0.35, Math.min(1.0, 1.0 - (e.clientY - rect.top) / rect.height * 0.55));
      if (mpcEngine.noteRepeatRate) mpcEngine.startNoteRepeat(idx);
      else mpcEngine.triggerPad(idx, vel, false);
    });
    b.addEventListener('pointerup', () => mpcEngine.stopNoteRepeat());
    b.addEventListener('pointerleave', () => mpcEngine.stopNoteRepeat());
    mpcGrid.appendChild(b);
    mpcPadEls.push(b);
  });

  mpcStepRow.innerHTML = '';
  mpcStepEls = [];
  for (let s = 0; s < 16; s++) {
    const sb = document.createElement('button');
    sb.type = 'button';
    sb.className = 'step-btn' + (s % 4 === 0 ? ' beat' : '');
    sb.textContent = String(s + 1);
    sb.addEventListener('click', () => mpcEngine.toggleStep(mpcEngine.selectedPad, s));
    mpcStepRow.appendChild(sb);
    mpcStepEls.push(sb);
  }
}

function renderMpcScreen() {
  const ctx = mpcScreenCtx, w = mpcScreenCanvas.width, h = mpcScreenCanvas.height;
  ctx.fillStyle = '#0c1017';
  ctx.fillRect(0, 0, w, h);

  // Header bar
  ctx.fillStyle = '#181e29';
  ctx.fillRect(0, 0, w, 34);
  ctx.fillStyle = mpcEngine.recording ? '#dc2626' : '#c61c22';
  ctx.fillRect(8, 6, 118, 22);
  ctx.fillStyle = '#fff';
  ctx.font = '800 11px sans-serif';
  ctx.fillText(mpcEngine.model === 'one' ? 'MPC ONE · GRID' : 'MPC LIVE III', 16, 21);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 11px monospace';
  ctx.fillText(mpcEngine.bpm + ' BPM  |  SWING ' + mpcEngine.swing + '%  |  BANK ' + mpcEngine.bank + (mpcEngine.levels16 ? '  |  16 LVL' : ''), 138, 21);

  const kit = mpcEngine.getKit();
  const sel = kit[mpcEngine.selectedPad];
  ctx.fillStyle = '#f5b76b';
  ctx.font = '800 13px sans-serif';
  ctx.fillText('PAD ' + (mpcEngine.selectedPad + 1) + ': ' + sel.name.toUpperCase() + (mpcEngine.mutedPads.has(mpcEngine.selectedPad) ? ' [MUTED]' : ''), 12, 54);

  // Mini 8-row overview of active drum tracks + sweeping playhead
  const trackRows = [0, 1, 2, 3, 4, 5, 8, 9];
  const gx = 12, gy = 66, gw = w - 24, gh = 112;
  const cw = gw / 16, rh = gh / trackRows.length;
  trackRows.forEach((pIdx, r) => {
    for (let s = 0; s < 16; s++) {
      const on = mpcEngine.grid[pIdx][s];
      ctx.fillStyle = on ? kit[pIdx].color : (s % 4 === 0 ? '#1b2230' : '#131822');
      ctx.fillRect(gx + s * cw + 1, gy + r * rh + 1, cw - 2, rh - 2);
    }
  });
  if (mpcEngine.currentStep >= 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(gx + mpcEngine.currentStep * cw, gy, cw, gh);
  }

  // Bottom status bar
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 10px monospace';
  ctx.fillText('CUTOFF ' + Math.round(mpcEngine.cutoff) + 'Hz  ·  RES ' + mpcEngine.resonance.toFixed(1) + '  ·  PITCH ' + mpcEngine.pitchSemis + 'st  ·  GRIME ' + Math.round(mpcEngine.drive * 100) + '%', 12, 198);
}

function renderMpcUI() {
  const kit = mpcEngine.getKit();
  mpcPadEls.forEach((el, i) => {
    el.style.setProperty('--pad-col', kit[i].color);
    el.querySelector('.mpc-pad-name').textContent = mpcEngine.levels16
      ? kit[mpcEngine.selectedPad].name + ' ' + (i - 7 >= 0 ? '+' : '') + (i - 7)
      : kit[i].name;
    el.classList.toggle('selected', i === mpcEngine.selectedPad);
    el.classList.toggle('muted', mpcEngine.mutedPads.has(i));
  });
  mpcStepEls.forEach((el, s) => {
    el.classList.toggle('on', mpcEngine.grid[mpcEngine.selectedPad][s]);
    el.classList.toggle('cur', s === mpcEngine.currentStep);
  });
  document.getElementById('mpcBankBtn').textContent = 'BANK ' + mpcEngine.bank;
  document.getElementById('mpcFullLvlBtn').classList.toggle('active', mpcEngine.fullLevel);
  document.getElementById('mpc16LvlBtn').classList.toggle('active', mpcEngine.levels16);
  document.getElementById('mpcRepeatBtn').textContent = mpcEngine.noteRepeatRate ? ('REPEAT 1/' + mpcEngine.noteRepeatRate) : 'REPEAT: OFF';
  document.getElementById('mpcRepeatBtn').classList.toggle('active', mpcEngine.noteRepeatRate > 0);
  document.getElementById('mpcMuteBtn').classList.toggle('active', mpcEngine.mutedPads.has(mpcEngine.selectedPad));
  document.getElementById('mpcPlayBtn').classList.toggle('active', mpcEngine.playing);
  document.getElementById('mpcRecBtn').classList.toggle('active', mpcEngine.recording);
  document.getElementById('mpcOverdubBtn').classList.toggle('active', mpcEngine.overdub);
  document.getElementById('mpcMetroBtn').classList.toggle('active', mpcEngine.metronome);

  document.getElementById('qBpm').value = mpcEngine.bpm;
  document.getElementById('qBpmVal').textContent = String(mpcEngine.bpm);
  document.getElementById('qSwing').value = mpcEngine.swing;
  document.getElementById('qSwingVal').textContent = mpcEngine.swing + '%';
  document.getElementById('qCutVal').textContent = mpcEngine.cutoff >= 1000 ? (mpcEngine.cutoff / 1000).toFixed(1) + 'k' : Math.round(mpcEngine.cutoff) + 'Hz';
  document.getElementById('qResVal').textContent = mpcEngine.resonance.toFixed(1);
  document.getElementById('qPitchVal').textContent = (mpcEngine.pitchSemis > 0 ? '+' : '') + mpcEngine.pitchSemis + 'st';
  document.getElementById('qDriveVal').textContent = Math.round(mpcEngine.drive * 100) + '%';
  renderMpcScreen();
}

function setMpcSkin(skin) {
  mpcEngine.model = skin;
  mpcUnit.classList.toggle('skin-live3', skin === 'live3');
  mpcUnit.classList.toggle('skin-one', skin === 'one');
  mpcModelLabel.textContent = skin === 'one' ? 'PROFESSIONAL · MPC ONE RETRO' : 'PROFESSIONAL · MPC LIVE III';
  document.querySelectorAll('.mpc-skin-btn').forEach(b => b.classList.toggle('active', b.dataset.skin === skin));
  renderMpcUI();
}

function openMpc(skin = 'live3') {
  closeAllPanels();
  setMpcSkin(skin);
  mpcModal.classList.remove('hidden');
}

buildMpcDom();
renderMpcUI();

document.querySelectorAll('.mpc-skin-btn').forEach(b => b.addEventListener('click', () => { if (b.dataset.skin === 'dungeon') openDungeonMpc(); else setMpcSkin(b.dataset.skin); }));
document.querySelectorAll('.mpc-preset-btn').forEach(b => b.addEventListener('click', () => {
  mpcEngine.loadPreset(b.dataset.preset);
  showToast('Loaded ' + b.textContent);
}));
document.getElementById('mpcBankBtn').addEventListener('click', () => { mpcEngine.bank = mpcEngine.bank === 'A' ? 'B' : 'A'; renderMpcUI(); });
document.getElementById('mpcFullLvlBtn').addEventListener('click', () => { mpcEngine.fullLevel = !mpcEngine.fullLevel; renderMpcUI(); });
document.getElementById('mpc16LvlBtn').addEventListener('click', () => { mpcEngine.levels16 = !mpcEngine.levels16; renderMpcUI(); });
document.getElementById('mpcRepeatBtn').addEventListener('click', () => {
  const idx = (REPEAT_RATES.indexOf(mpcEngine.noteRepeatRate) + 1) % REPEAT_RATES.length;
  mpcEngine.noteRepeatRate = REPEAT_RATES[idx];
  renderMpcUI();
});
document.getElementById('mpcMuteBtn').addEventListener('click', () => {
  if (mpcEngine.mutedPads.has(mpcEngine.selectedPad)) mpcEngine.mutedPads.delete(mpcEngine.selectedPad);
  else mpcEngine.mutedPads.add(mpcEngine.selectedPad);
  renderMpcUI();
});
document.getElementById('mpcUndoBtn').addEventListener('click', () => mpcEngine.undo());
document.getElementById('mpcPlayBtn').addEventListener('click', () => mpcEngine.playing ? mpcEngine.stopPlay() : mpcEngine.startPlay(false));
document.getElementById('mpcPlayStartBtn').addEventListener('click', () => { mpcEngine.stopPlay(); mpcEngine.startPlay(true); });
document.getElementById('mpcStopBtn').addEventListener('click', () => mpcEngine.stopPlay());
document.getElementById('mpcRecBtn').addEventListener('click', () => {
  mpcEngine.recording = !mpcEngine.recording;
  if (mpcEngine.recording && !mpcEngine.playing) mpcEngine.startPlay(true);
  renderMpcUI();
});
document.getElementById('mpcOverdubBtn').addEventListener('click', () => {
  mpcEngine.overdub = !mpcEngine.overdub;
  if (mpcEngine.overdub && !mpcEngine.playing) mpcEngine.startPlay(false);
  renderMpcUI();
});
document.getElementById('mpcTapBtn').addEventListener('click', () => mpcEngine.tapTempo());
document.getElementById('mpcMetroBtn').addEventListener('click', () => { mpcEngine.metronome = !mpcEngine.metronome; renderMpcUI(); });
document.getElementById('mpcEraseBtn').addEventListener('click', () => mpcEngine.eraseSelected(false));
document.getElementById('mpcClearBtn').addEventListener('click', () => mpcEngine.eraseSelected(true));
document.getElementById('mpcClose').addEventListener('click', () => { mpcModal.classList.add('hidden'); });

document.getElementById('qBpm').addEventListener('input', (e) => mpcEngine.setParam('bpm', Number(e.target.value)));
document.getElementById('qSwing').addEventListener('input', (e) => mpcEngine.setParam('swing', Number(e.target.value)));
document.getElementById('qCutoff').addEventListener('input', (e) => mpcEngine.setParam('cutoff', Number(e.target.value)));
document.getElementById('qRes').addEventListener('input', (e) => mpcEngine.setParam('resonance', Number(e.target.value)));
document.getElementById('qPitch').addEventListener('input', (e) => mpcEngine.setParam('pitch', Number(e.target.value)));
document.getElementById('qDrive').addEventListener('input', (e) => mpcEngine.setParam('drive', Number(e.target.value) / 100));


// ==========================================================
// v4: AKAI MPC ONE -> REAL DUNGEON SAMPLER MPC (dungeonsampler.com)
// ==========================================================
const dungeonModal = document.getElementById('dungeonModal');
const dungeonIframe = document.getElementById('dungeonIframe');
const DUNGEON_URL = 'https://dungeonsampler.com/';
function openDungeonMpc() {
  closeAllPanels();
  if (!dungeonIframe.src.startsWith(DUNGEON_URL)) dungeonIframe.src = DUNGEON_URL;
  dungeonModal.classList.remove('hidden');
}
function closeDungeonMpc() {
  dungeonModal.classList.add('hidden');
  dungeonIframe.src = 'about:blank'; // stop Dungeon Sampler audio when closed
}
document.getElementById('dungeonClose').addEventListener('click', closeDungeonMpc);
document.getElementById('dungeonReload').addEventListener('click', () => { dungeonIframe.src = DUNGEON_URL + '?r=' + Date.now(); });
document.getElementById('dungeonToLive3').addEventListener('click', () => openMpc('live3'));

// ==========================================================
// BREW-STYLE MACOS STUDIO WEB BROWSER + STREAM CONTROL MODAL
// ==========================================================
const browserModal = document.getElementById('browserModal');
const browserIframe = document.getElementById('browserIframe');
const browserUrlInput = document.getElementById('browserUrlInput');
const browserExtLink = document.getElementById('browserExtLink');

function navigateBrowser(rawUrl) {
  let u = (rawUrl || '').trim();
  if (!u) return;
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  browserUrlInput.value = u;
  browserExtLink.href = u;
  browserIframe.src = u;
  document.querySelectorAll('.btab').forEach(b => b.classList.toggle('active', b.dataset.url === u));
}

function openBrowser(url = 'https://stream.lowrideliferadio.com/') {
  closeAllPanels();
  browserModal.classList.remove('hidden');
  navigateBrowser(url);
}

document.getElementById('browserDockBtn').addEventListener('click', () => openBrowser('https://stream.lowrideliferadio.com/'));
document.getElementById('browserClose').addEventListener('click', () => { browserModal.classList.add('hidden'); });
document.getElementById('modalReloadStream').addEventListener('click', () => {
  studioAudio.pollNowPlaying();
  if (browserUrlInput.value) navigateBrowser(browserUrlInput.value);
});
document.querySelectorAll('.btab').forEach(b => b.addEventListener('click', () => navigateBrowser(b.dataset.url)));
document.getElementById('browserUrlForm').addEventListener('submit', (e) => {
  e.preventDefault();
  navigateBrowser(browserUrlInput.value);
});

// ==========================================================
// KEYBOARD, JOYSTICK, MULTI-TOUCH LOOK & INTERACTION
// ==========================================================
const keys = {};
let activeProxId = null;

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (!mpcModal.classList.contains('hidden')) {
    const pIdx = KEY_MAP.indexOf(e.code);
    if (pIdx >= 0 && !e.repeat) { e.preventDefault(); mpcEngine.triggerPad(pIdx, 1.0, false); return; }
    if (e.code === 'Space') { e.preventDefault(); mpcEngine.playing ? mpcEngine.stopPlay() : mpcEngine.startPlay(false); return; }
    if (e.code === 'Escape') { mpcModal.classList.add('hidden'); return; }
    return;
  }
  keys[e.code] = true;
  if (e.code === 'Space' && player.onGround) {
    player.velY = 4.6;
    player.onGround = false;
  } else if (e.code === 'KeyE' && activeProxId) {
    triggerInteract(activeProxId);
  } else if (e.code === 'KeyM') {
    toggleModal('mapModal');
  } else if (e.code === 'KeyV') {
    cycleCamera();
  } else if (e.code === 'KeyP') {
    togglePhotoMode();
  } else if (e.code === 'KeyG') {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    else canvas.requestPointerLock?.();
  } else if (e.code === 'Escape') {
    closeAllPanels();
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

document.addEventListener('pointerlockchange', () => {
  document.body.classList.toggle('pointer-lock', document.pointerLockElement === canvas);
});

// Virtual Thumb Joystick
const joyZone = document.getElementById('joyZone');
const joyStick = document.getElementById('joyStick');
const joy = { active: false, pointerId: null, x: 0, y: 0, maxR: 34 };
function updateJoyVisual() {
  joyStick.style.transform = 'translate3d(' + (joy.x * joy.maxR).toFixed(1) + 'px,' + (joy.y * joy.maxR).toFixed(1) + 'px,0)';
}
joyZone.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  joyZone.setPointerCapture(e.pointerId);
  joy.active = true; joy.pointerId = e.pointerId;
  joyZone.classList.add('active');
  handleJoyMove(e);
});
function handleJoyMove(e) {
  if (!joy.active || e.pointerId !== joy.pointerId) return;
  const rect = joyZone.getBoundingClientRect();
  let dx = e.clientX - (rect.left + rect.width / 2);
  let dy = e.clientY - (rect.top + rect.height / 2);
  const dist = Math.hypot(dx, dy);
  if (dist > joy.maxR) { dx = (dx / dist) * joy.maxR; dy = (dy / dist) * joy.maxR; }
  joy.x = dx / joy.maxR;
  joy.y = dy / joy.maxR;
  player.targetPos = null;
  updateJoyVisual();
}
joyZone.addEventListener('pointermove', handleJoyMove);
function endJoy(e) {
  if (e.pointerId !== joy.pointerId) return;
  joy.active = false; joy.pointerId = null; joy.x = 0; joy.y = 0;
  joyZone.classList.remove('active');
  updateJoyVisual();
}
joyZone.addEventListener('pointerup', endJoy);
joyZone.addEventListener('pointercancel', endJoy);

document.getElementById('mobileJumpBtn').addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  if (player.onGround) { player.velY = 4.6; player.onGround = false; }
});

// Multi-touch Drag-to-Look + Raycast Tap
const lookDrag = { active: false, pointerId: null, lastX: 0, lastY: 0, moved: 0 };
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let worldApi = null;

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerId === joy.pointerId) return;
  lookDrag.active = true;
  lookDrag.pointerId = e.pointerId;
  lookDrag.lastX = e.clientX;
  lookDrag.lastY = e.clientY;
  lookDrag.moved = 0;
});
canvas.addEventListener('pointermove', (e) => {
  if (document.pointerLockElement === canvas) {
    player.yaw -= e.movementX * 0.0024;
    player.pitch = Math.max(-1.05, Math.min(1.05, player.pitch - e.movementY * 0.0024));
    return;
  }
  if (!lookDrag.active || e.pointerId !== lookDrag.pointerId) return;
  const dx = e.clientX - lookDrag.lastX;
  const dy = e.clientY - lookDrag.lastY;
  lookDrag.lastX = e.clientX;
  lookDrag.lastY = e.clientY;
  lookDrag.moved += Math.hypot(dx, dy);
  player.yaw -= dx * 0.0042;
  player.pitch = Math.max(-1.05, Math.min(1.05, player.pitch - dy * 0.0036));
});
canvas.addEventListener('pointerup', (e) => {
  if (e.pointerId !== lookDrag.pointerId) return;
  lookDrag.active = false;
  lookDrag.pointerId = null;
  if (lookDrag.moved < 10 && worldApi) handleTap(e.clientX, e.clientY);
});
canvas.addEventListener('pointercancel', (e) => {
  if (e.pointerId === lookDrag.pointerId) { lookDrag.active = false; lookDrag.pointerId = null; }
});

function triggerInteract(tag) {
  if (tag === 'mimi' || tag === 'lola') { openHostCard(tag); return; }
  if (tag === 'stream') { openBrowser('https://stream.lowrideliferadio.com/'); return; }
  if (tag === 'browser') { openBrowser('https://lowrideliferadio.com/'); return; }
  if (tag === 'mpc_live3' || tag === 'mpc') { openMpc('live3'); return; }
  if (tag === 'mpc_one') { openDungeonMpc(); return; }
  if (tag === 'lowrider') { openPanel('hydroPanel'); return; }
}

function handleTap(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(worldApi.interactables, false);
  if (hits.length > 0) {
    const tag = hits[0].object.userData.interact;
    if (tag) { triggerInteract(tag); return; }
  }
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const pt = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(floorPlane, pt)) {
    if (pt.x > BOUNDS.minX && pt.x < BOUNDS.maxX && pt.z > BOUNDS.minZ && pt.z < BOUNDS.maxZ) {
      player.targetPos = new THREE.Vector3(pt.x, 1.68, pt.z);
    }
  }
}

// ==========================================================
// PANELS, ZONES, BRANCHING HOST DIALOGUE & FLOOR PLAN
// ==========================================================
function closeAllPanels() {
  for (const id of ['hostBackdrop', 'hydroPanel', 'browserModal', 'mpcModal', 'mapModal', 'helpModal']) {
    document.getElementById(id).classList.add('hidden');
  }
  if (typeof closeDungeonMpc === 'function' && !dungeonModal.classList.contains('hidden')) closeDungeonMpc();
}
function openPanel(id) {
  closeAllPanels();
  document.getElementById(id).classList.remove('hidden');
}
function toggleModal(id) {
  const el = document.getElementById(id);
  const willOpen = el.classList.contains('hidden');
  closeAllPanels();
  if (willOpen) {
    el.classList.remove('hidden');
    if (id === 'mapModal') drawFloorPlan();
  }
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

// Brew-Style Branching Host Dialogue (Mimi & Lola)
let activeHost = 'mimi';
function renderHostNode(key, nodeId) {
  const h = HOSTS[key];
  const node = h?.dialogue?.[nodeId] || h?.dialogue?.start;
  if (!node) return;
  document.getElementById('hostAvatar').textContent = h.avatar;
  document.getElementById('hostAvatar').style.background = h.accent;
  document.getElementById('hostName').textContent = h.name;
  document.getElementById('hostRole').textContent = h.role;
  document.getElementById('hostLine').textContent = node.text;
  const box = document.getElementById('hostReplies');
  box.innerHTML = '';
  for (const rep of node.replies) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'reply-btn';
    b.textContent = '→  ' + rep.label;
    b.addEventListener('click', () => {
      if (rep.next) { renderHostNode(key, rep.next); return; }
      if (rep.action === 'openStream') { openBrowser('https://stream.lowrideliferadio.com/'); return; }
      if (rep.action === 'openBrowser') { openBrowser('https://lowrideliferadio.com/'); return; }
      if (rep.action === 'tuneLive') { if (!studioAudio.playing) studioAudio.toggleLive(); closeAllPanels(); return; }
      if (rep.action === 'gotoGarage') { closeAllPanels(); jumpToZone('garage'); openPanel('hydroPanel'); return; }
      if (rep.action === 'gotoBeatLab') { closeAllPanels(); jumpToZone('beatlab'); return; }
      if (rep.action === 'gotoWindow') { closeAllPanels(); jumpToZone('window'); return; }
      closeAllPanels();
    });
    box.appendChild(b);
  }
}

function openHostCard(key) {
  activeHost = key;
  closeAllPanels();
  jumpToZone('booth');
  renderHostNode(key, 'start');
  document.getElementById('hostBackdrop').classList.remove('hidden');
}

document.querySelectorAll('.chip-host').forEach(btn => btn.addEventListener('click', () => openHostCard(btn.dataset.host)));
document.getElementById('hostClose').addEventListener('click', closeAllPanels);
document.getElementById('hostBackdrop').addEventListener('click', (e) => {
  if (e.target.id === 'hostBackdrop') closeAllPanels();
});

// Hydraulics Drawer
document.getElementById('hydroBtn').addEventListener('click', () => { jumpToZone('garage'); openPanel('hydroPanel'); });
document.getElementById('hydroClose').addEventListener('click', closeAllPanels);
document.querySelectorAll('.hydro-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    worldApi?.setHydraulics(btn.dataset.hydro);
    studioAudio.playHydraulics?.();
    document.querySelectorAll('.hydro-btn').forEach(b => b.classList.toggle('active', b === btn));
    showToast('Hydraulics: ' + btn.textContent);
  });
});

// Top HUD buttons
document.getElementById('timeBtn').addEventListener('click', () => {
  if (!worldApi) return;
  const name = worldApi.nextLighting();
  document.getElementById('timeLabel').textContent = name;
  showToast('Lighting: ' + name);
});
document.getElementById('mapBtn').addEventListener('click', () => toggleModal('mapModal'));
document.getElementById('mapClose').addEventListener('click', () => document.getElementById('mapModal').classList.add('hidden'));
document.getElementById('helpBtn').addEventListener('click', () => toggleModal('helpModal'));
document.getElementById('helpClose').addEventListener('click', () => document.getElementById('helpModal').classList.add('hidden'));
function cycleCamera() {
  player.camMode = (player.camMode + 1) % 2;
  showToast(player.camMode === 0 ? 'First-Person Walk' : 'Wide Loft Overview');
}
document.getElementById('camBtn').addEventListener('click', cycleCamera);
function togglePhotoMode() {
  const on = document.body.classList.toggle('photo-mode');
  document.getElementById('photoExitBtn').classList.toggle('hidden', !on);
}
document.getElementById('photoBtn').addEventListener('click', togglePhotoMode);
document.getElementById('photoExitBtn').addEventListener('click', togglePhotoMode);

// Proximity Prompt click handler
const proxEl = document.getElementById('proximityPrompt');
const proxKeyEl = document.getElementById('proxKey');
const proxTextEl = document.getElementById('proxText');
proxEl.addEventListener('click', () => { if (activeProxId) triggerInteract(activeProxId); });

// 2D Floor Plan
const fpCanvas = document.getElementById('floorPlanCanvas');
const fpCtx = fpCanvas.getContext('2d');
function drawFloorPlan() {
  const w = fpCanvas.width, h = fpCanvas.height;
  fpCtx.fillStyle = '#181410';
  fpCtx.fillRect(0, 0, w, h);
  const toX = x => ((x + 13) / 26) * (w - 40) + 20;
  const toY = z => ((z + 9) / 18) * (h - 40) + 20;
  fpCtx.fillStyle = '#3b2e22';
  fpCtx.fillRect(toX(-13), toY(-9), toX(5) - toX(-13), toY(9) - toY(-9));
  fpCtx.fillStyle = '#2f3134';
  fpCtx.fillRect(toX(5), toY(-9), toX(13) - toX(5), toY(9) - toY(-9));
  fpCtx.strokeStyle = 'rgba(255,240,220,0.28)';
  fpCtx.lineWidth = 2;
  fpCtx.strokeRect(toX(-13), toY(-9), toX(13) - toX(-13), toY(9) - toY(-9));
  fpCtx.strokeStyle = '#60a5fa';
  fpCtx.strokeRect(toX(-12), toY(-8.5), toX(-5.8) - toX(-12), toY(-2.5) - toY(-8.5));
  fpCtx.fillStyle = '#f5e6d3';
  fpCtx.font = '700 11px sans-serif';
  fpCtx.textAlign = 'center';
  fpCtx.fillText('BROADCAST BOOTH', toX(-8.9), toY(-5.4));
  fpCtx.fillText('LOUNGE', toX(-0.2), toY(-6.0));
  fpCtx.fillText('PRODUCER ISLAND', toX(-1.6), toY(0.9));
  fpCtx.fillText('BEAT LAB (MPC)', toX(-8.8), toY(5.2));
  fpCtx.fillText('TACO & ESPRESSO', toX(0.6), toY(6.2));
  fpCtx.fillText('’64 IMPALA BAY', toX(8.8), toY(0.2));
  fpCtx.fillStyle = '#f59e0b';
  fpCtx.beginPath();
  fpCtx.arc(toX(player.pos.x), toY(player.pos.z), 7, 0, Math.PI * 2);
  fpCtx.fill();
}
fpCanvas.addEventListener('click', (e) => {
  const rect = fpCanvas.getBoundingClientRect();
  const x = (((e.clientX - rect.left) / rect.width * fpCanvas.width - 20) / (fpCanvas.width - 40)) * 26 - 13;
  const z = (((e.clientY - rect.top) / rect.height * fpCanvas.height - 20) / (fpCanvas.height - 40)) * 18 - 9;
  player.pos.set(Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, x)), 1.68, Math.max(BOUNDS.minZ, Math.min(BOUNDS.maxZ, z)));
  player.targetPos = null;
  document.getElementById('mapModal').classList.add('hidden');
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ==========================================================
// BOOT 3D LOFT + ANIMATION LOOP + PROXIMITY PROMPT PROJECTION
// ==========================================================
const loaderEl = document.getElementById('loader');
const loaderFill = document.getElementById('loaderFill');
const loaderSub = document.getElementById('loaderSub');

worldApi = await buildWorld(scene, renderer, (pct, label) => {
  loaderFill.style.width = Math.round(pct * 100) + '%';
  if (label) loaderSub.textContent = label;
});
loaderEl.classList.add('done');
setTimeout(() => loaderEl.remove(), 550);

// Expose clean hooks for testing / QA
window.__station = {
  jumpToZone,
  openHostCard,
  openBrowser,
  openMpc,
  closeAllPanels,
  setHydraulics: (m) => worldApi.setHydraulics(m),
  setLighting: (i) => { const n = worldApi.applyLighting(i); document.getElementById('timeLabel').textContent = n; return n; },
  setCam: (x, y, z, yaw, pitch) => { player.camMode = 0; player.targetPos = null; player.pos.set(x, y, z); player.yaw = yaw; player.pitch = pitch; },
};

const clock = new THREE.Clock();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const projVec = new THREE.Vector3();

function updateProximityPrompt() {
  const anyOpen = !document.getElementById('hostBackdrop').classList.contains('hidden')
    || !browserModal.classList.contains('hidden')
    || !mpcModal.classList.contains('hidden')
    || !dungeonModal.classList.contains('hidden')
    || !document.getElementById('mapModal').classList.contains('hidden');
  if (anyOpen || player.camMode === 1) {
    proxEl.classList.add('hidden');
    activeProxId = null;
    return;
  }

  let best = null;
  let bestDist = Infinity;
  for (const pt of PROXIMITY_POINTS) {
    const d = Math.hypot(player.pos.x - pt.pos.x, player.pos.z - pt.pos.z);
    if (d <= pt.radius && d < bestDist) {
      projVec.copy(pt.pos).project(camera);
      if (projVec.z < 1.0 && Math.abs(projVec.x) < 0.92 && Math.abs(projVec.y) < 0.88) {
        best = pt;
        bestDist = d;
      }
    }
  }
  if (!best) {
    proxEl.classList.add('hidden');
    activeProxId = null;
    return;
  }
  activeProxId = best.id;
  proxKeyEl.textContent = best.key;
  proxTextEl.textContent = best.label;
  projVec.copy(best.pos).project(camera);
  const sx = (projVec.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-projVec.y * 0.5 + 0.5) * window.innerHeight;
  proxEl.style.left = Math.max(90, Math.min(window.innerWidth - 90, sx)) + 'px';
  proxEl.style.top = Math.max(82, Math.min(window.innerHeight - 110, sy)) + 'px';
  proxEl.classList.remove('hidden');
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  let moveF = 0, moveR = 0;
  if (keys.KeyW || keys.ArrowUp) moveF += 1;
  if (keys.KeyS || keys.ArrowDown) moveF -= 1;
  if (keys.KeyD || keys.ArrowRight) moveR += 1;
  if (keys.KeyA || keys.ArrowLeft) moveR -= 1;
  if (joy.active) { moveF -= joy.y; moveR += joy.x; }

  const speed = 4.6;
  if (Math.abs(moveF) > 0.04 || Math.abs(moveR) > 0.04) {
    player.targetPos = null;
    forward.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    right.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    player.pos.addScaledVector(forward, moveF * speed * dt);
    player.pos.addScaledVector(right, moveR * speed * dt);
  } else if (player.targetPos) {
    const dx = player.targetPos.x - player.pos.x;
    const dz = player.targetPos.z - player.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.18) player.targetPos = null;
    else {
      const step = Math.min(dist, speed * dt);
      player.pos.x += (dx / dist) * step;
      player.pos.z += (dz / dist) * step;
    }
  }

  if (!player.onGround || player.pos.y > 1.68) {
    player.velY -= 13.5 * dt;
    player.pos.y += player.velY * dt;
    if (player.pos.y <= 1.68) { player.pos.y = 1.68; player.velY = 0; player.onGround = true; }
  }

  player.pos.x = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, player.pos.x));
  player.pos.z = Math.max(BOUNDS.minZ, Math.min(BOUNDS.maxZ, player.pos.z));

  if (player.camMode === 1) {
    camera.position.set(0.2, 4.35, 8.2);
    camera.lookAt(0.0, 1.35, -3.5);
  } else {
    camera.position.copy(player.pos);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
  }

  const mpcVu = mpcEngine.decayVu(dt);
  const vu = Math.max(studioAudio.getVuLevel(elapsed), mpcVu);
  worldApi.update(dt, elapsed, vu, studioAudio.np);
  updateProximityPrompt();
  renderer.render(scene, camera);
}
animate();
window.__scene = scene; window.__THREE = THREE; window.__dbg = { scene, camera, renderer, player };
