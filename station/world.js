import * as THREE from 'three';
import { GLTFLoader } from '../office/vendor/GLTFLoader.js';
import { MeshoptDecoder } from '../office/vendor/meshopt_decoder.module.js';
import * as SkeletonUtils from '../office/vendor/SkeletonUtils.js';
import { DRACOLoader } from './vendor/DRACOLoader.js';
import { RGBELoader } from './vendor/RGBELoader.js';

export const BOUNDS = { minX: -12.1, maxX: 12.1, minZ: -8.1, maxZ: 8.1 };

export const ZONES = {
  overview: { label: 'Loft Overview',     pos: [-0.8, 1.72, 6.4],  yaw: 0.10,  pitch: -0.05 },
  booth:    { label: 'Broadcast Booth',   pos: [-8.8, 1.64, -3.15], yaw: 0.0,   pitch: -0.05 },
  island:   { label: 'Producer Island',   pos: [-1.6, 1.66, 3.05], yaw: 0.0,   pitch: -0.14 },
  beatlab:  { label: 'Beat Lab',          pos: [-8.75, 1.44, 3.88], yaw: 3.14,  pitch: -0.34 },
  lounge:   { label: 'Lounge & Taco Bar', pos: [-0.2, 1.68, -2.5], yaw: 0.0,   pitch: -0.05 },
  garage:   { label: 'Lowrider Garage',   pos: [4.3, 1.62, 2.7],   yaw: -1.04, pitch: -0.11 },
  window:   { label: 'Austin Street View', pos: [-11.5, 1.72, -1.0], yaw: 1.52,  pitch: -0.06 },
};

// Women-only hosts (Mimi = British woman host, Lola = Black woman co-host), South Side Austin only
export const HOSTS = {
  mimi: {
    name: 'Mimi',
    role: 'British Host · South Side Austin',
    avatar: 'M',
    accent: '#e2a856',
    pos: new THREE.Vector3(-9.55, 0, -5.75),
    dialogue: {
      start: {
        text: "Welcome to the sunlit South Side Austin loft! Golden hour is hitting the parquet just right today — want to hear what's spinning live or check out the studio?",
        replies: [
          { label: "What's playing live right now?", next: 'live' },
          { label: "Tell me about the '64 Impala.", next: 'impala' },
          { label: "Open Stream Control on the booth monitors", action: 'openStream' }
        ]
      },
      live: {
        text: "We're broadcasting 24/7 straight out of South Side Austin — dark, grimy hip hop, slow-riding classics, and late-night cuts. Tap LIVE up top or open Stream Control on any studio monitor.",
        replies: [
          { label: "Tune in to the live stream", action: 'tuneLive' },
          { label: "What else can I mess with in here?", next: 'tour' },
          { label: "Catch you on the air, Mimi", action: 'close' }
        ]
      },
      impala: {
        text: "That candy-blue '64 Impala parked in the Garage Bay is the pride of the loft. Walk over and tap it — Front Hop, 3-Wheel, Full Bounce, and Slam Low hydraulics are all wired up.",
        replies: [
          { label: "Take me to the Lowrider Bay", action: 'gotoGarage' },
          { label: "Check out the Beat Lab MPC", action: 'gotoBeatLab' },
          { label: "Back to the booth", next: 'start' }
        ]
      },
      tour: {
        text: "You've got the 16-pad MPC and dual turntables in the Beat Lab, real interactive browser screens on the Producer Island, breakfast tacos at the espresso bar, and the '64 in the bay.",
        replies: [
          { label: "Open the Studio Web Browser", action: 'openBrowser' },
          { label: "Jump to the Beat Lab", action: 'gotoBeatLab' },
          { label: "Got it, thanks Mimi!", action: 'close' }
        ]
      }
    }
  },
  lola: {
    name: 'Lola',
    role: 'Co-Host · South Side Austin',
    avatar: 'L',
    accent: '#e0607e',
    pos: new THREE.Vector3(-8.05, 0, -5.75),
    dialogue: {
      start: {
        text: "South Side Austin in the building! You're live inside Studio A with Mimi and me. Pull up a chair, cruise the loft, or hop on the studio monitors to control the stream.",
        replies: [
          { label: "How do the studio computers work?", next: 'computers' },
          { label: "Best view in the loft?", next: 'view' },
          { label: "Open Stream Control", action: 'openStream' }
        ]
      },
      computers: {
        text: "Every screen in the booth, the wall-mounted Station Activity dashboard, and the Producer Island laptops are live! Tap any screen to pull up Stream Control, Studio Decks, or browse the web right inside the loft.",
        replies: [
          { label: "Open Stream Control now", action: 'openStream' },
          { label: "Open the Studio Web Browser", action: 'openBrowser' },
          { label: "Nice — what about the Beat Lab?", next: 'beatlab' }
        ]
      },
      view: {
        text: "Walk right up to the tall West industrial windows — you can look straight out over South Side Austin's brick warehouses, live oaks, and the downtown skyline catching golden hour.",
        replies: [
          { label: "Show me the Austin street view", action: 'gotoWindow' },
          { label: "Let's check the '64 Impala", action: 'gotoGarage' },
          { label: "Appreciate it, Lola!", action: 'close' }
        ]
      },
      beatlab: {
        text: "Head over to the Beat Lab corner and tap the MPC — all 16 pads are loaded with 808 kicks, grimy snares, G-funk chords, and vinyl drops straight through the monitors.",
        replies: [
          { label: "Jump to the Beat Lab", action: 'gotoBeatLab' },
          { label: "Tune in to Lowride Life Radio", action: 'tuneLive' },
          { label: "See you on air, Lola", action: 'close' }
        ]
      }
    }
  }
};

export const PROXIMITY_POINTS = [
  { id: 'mimi',     label: 'Talk to Mimi',              key: 'E', pos: new THREE.Vector3(-9.55, 1.85, -5.65), radius: 4.5 },
  { id: 'lola',     label: 'Talk to Lola',              key: 'E', pos: new THREE.Vector3(-8.05, 1.85, -5.65), radius: 4.5 },
  { id: 'stream',   label: 'Open Stream Control',       key: 'E', pos: new THREE.Vector3(-5.55, 2.05, -5.45), radius: 5.2 },
  { id: 'browser',  label: 'Open Studio Browser',       key: 'E', pos: new THREE.Vector3(-1.60, 1.35, 0.90),  radius: 4.6 },
  { id: 'mpc_live3', label: 'Play MPC Live III', key: 'E', pos: new THREE.Vector3(-9.06, 1.35, 4.98), radius: 4.6 },
  { id: 'mpc_one', label: 'Open MPC One · Dungeon Sampler', key: 'E', pos: new THREE.Vector3(-8.50, 1.35, 4.98), radius: 4.6 },
  { id: 'lowrider', label: "Pop '64 Impala Hydraulics", key: 'E', pos: new THREE.Vector3(8.55, 1.45, 0.20),   radius: 5.8 },
];

function makeCanvasTex(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Soft radial/rounded dark contact shadow decal texture so every prop sits 100% grounded
function createContactShadowTexture() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.08, w / 2, h / 2, w * 0.49);
    g.addColorStop(0.0, 'rgba(10, 6, 4, 0.72)');
    g.addColorStop(0.48, 'rgba(12, 7, 4, 0.44)');
    g.addColorStop(0.78, 'rgba(14, 8, 5, 0.14)');
    g.addColorStop(1.0, 'rgba(14, 8, 5, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// ==========================================================
// 1. TRUE 3D SOUTH SIDE AUSTIN EXTERIOR STREET & CITYSCAPE
// ==========================================================
function createSouthAustinExterior(brickPBR, concretePBR, texLoader) {
  const loadExtTex = (path, rx = 1, ry = 1) => {
    const t = texLoader.load(path);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 4;
    return t;
  };
  const facadeWarehouseTex = loadExtTex('assets/textures/facade_brick_warehouse.webp', 1.4, 1.5);
  const facadeCongressTex  = loadExtTex('assets/textures/facade_south_congress.webp', 1.3, 1.2);
  const skylineSunsetTex   = loadExtTex('assets/textures/skyline_austin_sunset.webp', 2, 1);
  const group = new THREE.Group();

  // Warm Golden-Hour Sky Dome with layered soft volumetric-style clouds
  const skyTex = makeCanvasTex(2048, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.00, '#2a4d7c');
    g.addColorStop(0.24, '#5680b2');
    g.addColorStop(0.46, '#b5a8b8');
    g.addColorStop(0.60, '#f2b878');
    g.addColorStop(0.72, '#ffd69a');
    g.addColorStop(0.84, '#d99e6e');
    g.addColorStop(1.00, '#6a4c3b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Warm golden sun glow in the West-Northwest sky
    const sunG = ctx.createRadialGradient(w * 0.16, h * 0.56, 10, w * 0.16, h * 0.56, 360);
    sunG.addColorStop(0.0, 'rgba(255, 248, 224, 0.95)');
    sunG.addColorStop(0.25, 'rgba(255, 206, 134, 0.55)');
    sunG.addColorStop(0.65, 'rgba(248, 152, 82, 0.18)');
    sunG.addColorStop(1.0, 'rgba(248, 152, 82, 0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 0, w, h);

    // Soft backlit golden-hour clouds
    for (let i = 0; i < 34; i++) {
      const cx = (i * 193 + 80) % w;
      const cy = 220 + (i % 6) * 58;
      const rx = 95 + (i % 4) * 55;
      const ry = 18 + (i % 3) * 14;
      const cg = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
      cg.addColorStop(0, 'rgba(255, 242, 220, 0.52)');
      cg.addColorStop(0.6, 'rgba(245, 195, 148, 0.36)');
      cg.addColorStop(1, 'rgba(130, 105, 118, 0.18)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(165, 36, 24), skyMat);
  group.add(skyDome);

  // Photoreal Golden-Hour Austin Downtown Skyline Panoramic Horizon Backdrop
  const horizonMat = new THREE.MeshBasicMaterial({
    map: skylineSunsetTex, side: THREE.BackSide, transparent: true, opacity: 0.92, fog: false, depthWrite: false
  });
  const horizonCyl = new THREE.Mesh(new THREE.CylinderGeometry(126, 126, 38, 48, 1, true), horizonMat);
  horizonCyl.position.y = 9.5;
  group.add(horizonCyl);

  // Exterior Ground & Street Level (y = -3.8m -> we are on a 2nd-floor South Side Austin loft!)
  const streetY = -3.8;
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.94, metalness: 0.02 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = streetY - 0.05;
  ground.receiveShadow = true;
  group.add(ground);

  // Asphalt road texture with crisp lane markings
  const roadTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2c2b2e';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const v = 36 + (i % 18);
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 2) + ')';
      ctx.fillRect((i * 73) % w, (i * 139) % h, 3, 3);
    }
    // Double yellow center line
    ctx.fillStyle = '#dca232';
    ctx.fillRect(w * 0.48, 0, 8, h);
    ctx.fillRect(w * 0.51, 0, 8, h);
    // White edge lines
    ctx.fillStyle = 'rgba(240,238,232,0.75)';
    ctx.fillRect(28, 0, 7, h);
    ctx.fillRect(w - 35, 0, 7, h);
  });
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
  roadTex.repeat.set(1, 10);
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88, metalness: 0.04 });

  // West Street (South Congress style avenue running North-South outside West windows!)
  const westRoad = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 160), roadMat);
  westRoad.rotation.x = -Math.PI / 2;
  westRoad.position.set(-22.0, streetY, 0);
  westRoad.receiveShadow = true;
  group.add(westRoad);

  // North Cross Street (running East-West outside North windows!)
  const northRoad = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 160), roadMat);
  northRoad.rotation.x = -Math.PI / 2;
  northRoad.rotation.z = Math.PI / 2;
  northRoad.position.set(0, streetY + 0.01, -18.2);
  northRoad.receiveShadow = true;
  group.add(northRoad);

  // East Alley / Garage Apron Road (outside the Garage Bay glass doors!)
  const eastRoad = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 160), roadMat);
  eastRoad.rotation.x = -Math.PI / 2;
  eastRoad.position.set(22.0, streetY, 0);
  eastRoad.receiveShadow = true;
  group.add(eastRoad);

  // White crosswalk stripes at NW & NE intersections
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xeae6dc, roughness: 0.85 });
  for (let i = -3; i <= 3; i++) {
    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 3.2), stripeMat);
    s1.rotation.x = -Math.PI / 2;
    s1.position.set(-22.0 + i * 1.35, streetY + 0.025, -12.0);
    group.add(s1);
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.65), stripeMat);
    s2.rotation.x = -Math.PI / 2;
    s2.position.set(-15.5, streetY + 0.025, -18.2 + i * 1.35);
    group.add(s2);
  }

  // Concrete Sidewalks framing the streets
  const walkMat = new THREE.MeshStandardMaterial({
    map: concretePBR.map, roughness: 0.9, color: 0xcfc7bc
  });
  const sidewalks = [
    [-15.2, streetY + 0.08, 0, 2.8, 120],
    [-29.2, streetY + 0.08, 0, 3.2, 120],
    [0, streetY + 0.08, -11.4, 120, 2.8],
    [0, streetY + 0.08, -25.2, 120, 3.2],
    [15.2, streetY + 0.08, 0, 2.8, 120],
    [29.2, streetY + 0.08, 0, 3.2, 120],
  ];
  for (const [sx, sy, sz, sw, sd] of sidewalks) {
    const swMesh = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.16, sd), walkMat);
    swMesh.position.set(sx, sy, sz);
    swMesh.receiveShadow = true;
    group.add(swMesh);
  }

  // Shared Architectural Building Materials
  const extBrickRed = new THREE.MeshStandardMaterial({
    map: brickPBR.map, normalMap: brickPBR.normalMap, normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: brickPBR.roughnessMap, roughness: 0.86, color: 0xc87458
  });
  const extBrickWarm = new THREE.MeshStandardMaterial({
    map: brickPBR.map, normalMap: brickPBR.normalMap, normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: brickPBR.roughnessMap, roughness: 0.88, color: 0xa6614a
  });
  const extLimestone = new THREE.MeshStandardMaterial({ color: 0xd8cab3, roughness: 0.85 });
  const extSlate = new THREE.MeshStandardMaterial({ color: 0x5c6168, roughness: 0.82 });
  const extTerracotta = new THREE.MeshStandardMaterial({ color: 0x9c553e, roughness: 0.86 });
  const corniceMat = new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.65, metalness: 0.25 });
  const frameDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.45, metalness: 0.65 });
  const sillMat = new THREE.MeshStandardMaterial({ color: 0xc9bfb0, roughness: 0.78 });
  const extGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1b2b3a, roughness: 0.12, metalness: 0.82, envMapIntensity: 1.5
  });
  const extGlassWarmLit = new THREE.MeshStandardMaterial({
    color: 0x3a3228, emissive: new THREE.Color(0xffb464), emissiveIntensity: 0.35,
    roughness: 0.18, metalness: 0.55
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.42, metalness: 0.78 });
  const hvacMat = new THREE.MeshStandardMaterial({ color: 0x8e939a, roughness: 0.55, metalness: 0.45 });
  const woodTankMat = new THREE.MeshStandardMaterial({ color: 0x6b4d38, roughness: 0.82 });

  const facadeMatWarehouse = new THREE.MeshStandardMaterial({ map: facadeWarehouseTex, roughness: 0.84, metalness: 0.04, color: 0xf4dfd0 });
  const facadeMatCongress  = new THREE.MeshStandardMaterial({ map: facadeCongressTex,  roughness: 0.82, metalness: 0.04, color: 0xf7e6d6 });
  const awningDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e2c2a, roughness: 0.88 });
  const awningBurgMat = new THREE.MeshStandardMaterial({ color: 0x6e2420, roughness: 0.88 });

  // Helper: Build a detailed multi-story Austin loft/warehouse building with photoreal facades, recessed 3D windows, cornices, fire escapes, awnings & rooftop props
  function addAustinBuilding({ x, z, w, h, d, mat, faceDir, floors = 4, cols = 4, waterTower = false, muralText = null, facadeStyle = 'warehouse', awningText = null }) {
    const bGroup = new THREE.Group();
    const baseY = streetY;

    const fMat = facadeStyle === 'congress' ? facadeMatCongress : facadeMatWarehouse;
    const faceMats = [mat, mat, mat, mat, mat, mat];
    if (faceDir === '+X') faceMats[0] = fMat;
    else if (faceDir === '-X') faceMats[1] = fMat;
    else if (faceDir === '+Z') faceMats[4] = fMat;
    else if (faceDir === '-Z') faceMats[5] = fMat;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), faceMats);
    body.position.set(0, h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    bGroup.add(body);

    // Stepped roofline parapet + projecting limestone cornice
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.75, d + 0.16), mat);
    parapet.position.set(0, h + 0.35, 0);
    bGroup.add(parapet);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.72, 0.42, d + 0.72), sillMat);
    cornice.position.set(0, h + 0.04, 0);
    cornice.castShadow = true;
    bGroup.add(cornice);
    const capTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.42, 0.22, d + 0.42), corniceMat);
    capTrim.position.set(0, h + 0.78, 0);
    bGroup.add(capTrim);

    // Multi-level limestone stringcourse belts
    for (const by of [4.1, h * 0.64]) {
      if (by < h - 1.2) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.30, 0.24, d + 0.30), sillMat);
        belt.position.set(0, by, 0);
        bGroup.add(belt);
      }
    }

    // Ground-floor storefront awning + warm cafe/record-shop sign
    if (awningText) {
      const awGroup = new THREE.Group();
      const awW = Math.min(8.2, ((faceDir === '+Z' || faceDir === '-Z') ? w : d) * 0.66);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(awW, 0.12, 1.65), facadeStyle === 'congress' ? awningBurgMat : awningDarkMat);
      canopy.rotation.x = 0.32;
      canopy.position.set(0, 3.65, 0.75);
      canopy.castShadow = true;
      awGroup.add(canopy);
      const valance = new THREE.Mesh(new THREE.BoxGeometry(awW, 0.42, 0.06), facadeStyle === 'congress' ? awningBurgMat : awningDarkMat);
      valance.position.set(0, 3.22, 1.54);
      awGroup.add(valance);
      const shopTex = makeCanvasTex(512, 96, (ctx, cw, ch) => {
        ctx.fillStyle = '#181412';
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = '#f0b85c';
        ctx.lineWidth = 4;
        ctx.strokeRect(6, 6, cw - 12, ch - 12);
        ctx.fillStyle = '#fff1d6';
        ctx.font = '800 30px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(awningText, cw / 2, ch / 2 + 1);
      });
      const shopSign = new THREE.Mesh(
        new THREE.PlaneGeometry(awW * 0.72, 0.72),
        new THREE.MeshStandardMaterial({ map: shopTex, emissive: new THREE.Color(0xffbe68), emissiveMap: shopTex, emissiveIntensity: 0.42, roughness: 0.5 })
      );
      shopSign.position.set(0, 4.35, 0.12);
      awGroup.add(shopSign);
      const glowWin = new THREE.Mesh(new THREE.PlaneGeometry(awW * 0.88, 2.55), extGlassWarmLit);
      glowWin.position.set(0, 1.65, 0.08);
      awGroup.add(glowWin);
      if (faceDir === '+Z') awGroup.position.set(0, 0, d / 2 + 0.02);
      else if (faceDir === '+X') { awGroup.position.set(w / 2 + 0.02, 0, 0); awGroup.rotation.y = Math.PI / 2; }
      else if (faceDir === '-X') { awGroup.position.set(-w / 2 - 0.02, 0, 0); awGroup.rotation.y = -Math.PI / 2; }
      bGroup.add(awGroup);
    }

    // Modeled 3D Recessed Windows on the facade facing our loft!
    // faceDir: '+Z' (North building facing South), '+X' (West building facing East), '-X' (East building facing West)
    const span = (faceDir === '+Z' || faceDir === '-Z') ? w : d;
    const winW = Math.min(1.65, (span - 2.2) / cols - 0.65);
    const winH = 2.15;
    const floorH = (h - 2.2) / floors;

    for (let fl = 0; fl < floors; fl++) {
      const wy = 2.3 + fl * floorH + floorH * 0.45;
      if (wy + winH / 2 > h - 0.4) continue;
      for (let c = 0; c < cols; c++) {
        const offset = -span / 2 + (span / (cols + 0.6)) * (c + 0.8);
        const isWarm = ((fl * 7 + c * 3) % 5 === 0);
        const wUnit = new THREE.Group();

        // Dark recessed frame box
        const surround = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.18, winH + 0.18, 0.24), frameDarkMat);
        wUnit.add(surround);

        // Reflective glass recessed inside frame
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(winW - 0.04, winH - 0.04), isWarm ? extGlassWarmLit : extGlassMat);
        pane.position.z = 0.09;
        wUnit.add(pane);

        // Mullion crossbars
        const mH = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.06, 0.14), frameDarkMat);
        mH.position.z = 0.11;
        wUnit.add(mH);
        const mV = new THREE.Mesh(new THREE.BoxGeometry(0.06, winH, 0.14), frameDarkMat);
        mV.position.z = 0.11;
        wUnit.add(mV);

        // Projecting limestone sill
        const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.34, 0.14, 0.32), sillMat);
        sill.position.set(0, -winH / 2 - 0.09, 0.08);
        wUnit.add(sill);

        if (faceDir === '+Z') {
          wUnit.position.set(offset, wy, d / 2 + 0.02);
        } else if (faceDir === '+X') {
          wUnit.position.set(w / 2 + 0.02, wy, offset);
          wUnit.rotation.y = Math.PI / 2;
        } else if (faceDir === '-X') {
          wUnit.position.set(-w / 2 - 0.02, wy, offset);
          wUnit.rotation.y = -Math.PI / 2;
        }
        bGroup.add(wUnit);
      }

      // Industrial Fire Escape Balcony + Diagonal Iron Stair on 2nd & 3rd floor
      if (fl === 1 || fl === 2) {
        const balc = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.10, 1.05), steelMat);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.06), steelMat);
        rail.position.set(0, 0.86, 0.48);
        balc.add(rail);
        for (let bi = -5; bi <= 5; bi++) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 0.05), steelMat);
          post.position.set(bi * 0.32, 0.43, 0.48);
          balc.add(post);
        }
        if (fl === 1) {
          const stair = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.10, 0.48), steelMat);
          stair.rotation.z = 0.68;
          stair.position.set(0.35, 1.45, 0.12);
          balc.add(stair);
        }
        if (faceDir === '+Z') {
          balc.position.set(span * 0.15, wy - winH / 2 - 0.15, d / 2 + 0.48);
        } else if (faceDir === '+X') {
          balc.position.set(w / 2 + 0.48, wy - winH / 2 - 0.15, -span * 0.12);
          balc.rotation.y = Math.PI / 2;
        } else if (faceDir === '-X') {
          balc.position.set(-w / 2 - 0.48, wy - winH / 2 - 0.15, span * 0.12);
          balc.rotation.y = -Math.PI / 2;
        }
        bGroup.add(balc);
      }
    }

    // Rooftop HVAC units
    for (let u = 0; u < 2; u++) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 1.6), hvacMat);
      hvac.position.set((u - 0.5) * (w * 0.42), h + 0.9, (u === 0 ? -1 : 1) * d * 0.16);
      bGroup.add(hvac);
    }

    // Classic Wooden Rooftop Water Tower
    if (waterTower) {
      const wt = new THREE.Group();
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 2.7, 16), woodTankMat);
      tank.position.y = 3.2;
      wt.add(tank);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.05, 16), corniceMat);
      roof.position.y = 5.05;
      wt.add(roof);
      for (const [lx, lz] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 8), steelMat);
        leg.position.set(lx, 1.0, lz);
        wt.add(leg);
      }
      wt.position.set(-w * 0.22, h + 0.45, 0);
      bGroup.add(wt);
    }

    // Subtle Vintage South Side Austin Brick Signage / Mural
    if (muralText) {
      const mTex = makeCanvasTex(512, 128, (ctx, cw, ch) => {
        ctx.fillStyle = 'rgba(28, 22, 18, 0.82)';
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = '#e5a95c';
        ctx.lineWidth = 5;
        ctx.strokeRect(8, 8, cw - 16, ch - 16);
        ctx.fillStyle = '#f5e6cf';
        ctx.font = '900 44px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(muralText, cw / 2, ch / 2 + 2);
      });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.72 }));
      if (faceDir === '+Z') {
        sign.position.set(0, 5.2, d / 2 + 0.08);
      } else if (faceDir === '+X') {
        sign.position.set(w / 2 + 0.08, 5.2, 0);
        sign.rotation.y = Math.PI / 2;
      } else if (faceDir === '-X') {
        sign.position.set(-w / 2 - 0.08, 5.2, 0);
        sign.rotation.y = -Math.PI / 2;
      }
      bGroup.add(sign);
    }

    bGroup.position.set(x, baseY, z);
    group.add(bGroup);
  }

  // NORTH BLOCK (across North street, visible through tall North loft & booth windows!)
  addAustinBuilding({ x: -16.5, z: -32.0, w: 13.5, h: 16.5, d: 11.0, mat: extBrickRed,   faceDir: '+Z', floors: 4, cols: 4, waterTower: true, muralText: 'SOUTH CONGRESS · ATX', facadeStyle: 'warehouse', awningText: 'SOUTH CONGRESS RECORDS' });
  addAustinBuilding({ x: -1.5,  z: -33.0, w: 14.5, h: 19.5, d: 12.0, mat: extLimestone,  faceDir: '+Z', floors: 5, cols: 5, facadeStyle: 'congress', awningText: 'AUSTIN COFFEE CO.' });
  addAustinBuilding({ x: 14.0,  z: -31.5, w: 14.0, h: 15.0, d: 10.5, mat: extBrickWarm,  faceDir: '+Z', floors: 4, cols: 4, muralText: 'SO. AUSTIN LOFTS', facadeStyle: 'warehouse', awningText: 'CONGRESS AVE VINYL' });

  // WEST BLOCK (across West avenue, visible through tall West industrial windows!)
  addAustinBuilding({ x: -36.0, z: -13.5, w: 11.0, h: 16.0, d: 13.0, mat: extBrickWarm,  faceDir: '+X', floors: 4, cols: 4, facadeStyle: 'congress', awningText: 'AUSTIN COFFEE' });
  addAustinBuilding({ x: -35.5, z: 1.5,   w: 11.5, h: 18.5, d: 14.5, mat: extBrickRed,   faceDir: '+X', floors: 5, cols: 4, waterTower: true, muralText: 'SOUTH SIDE · EST. ATX', facadeStyle: 'warehouse', awningText: 'SOUTH CONGRESS RECORDS' });
  addAustinBuilding({ x: -36.5, z: 17.0,  w: 11.0, h: 14.0, d: 13.5, mat: extTerracotta, faceDir: '+X', floors: 3, cols: 4, facadeStyle: 'congress', awningText: 'SOUTH AUSTIN TAQUERIA' });

  // EAST BLOCK (across East garage avenue, visible through massive Garage Bay glass wall!)
  addAustinBuilding({ x: 36.0, z: -11.5,  w: 11.5, h: 14.5, d: 13.5, mat: extLimestone,  faceDir: '-X', floors: 4, cols: 4 });
  addAustinBuilding({ x: 35.5, z: 3.5,    w: 11.5, h: 17.0, d: 14.5, mat: extBrickRed,   faceDir: '-X', floors: 4, cols: 4, waterTower: true, muralText: 'LOWRIDE GARAGE ROW' });
  addAustinBuilding({ x: 36.5, z: 18.0,   w: 11.0, h: 13.5, d: 12.5, mat: extSlate,      faceDir: '-X', floors: 3, cols: 3 });

  // Realistic Multi-Branched Dark-Olive Texas Live-Oak Street Trees (zero cartoon green domes!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3d2e24, roughness: 0.94 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x2f4126, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x3a4d2c, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: 0x24331d, roughness: 0.90 }),
  ];
  function addStreetTree(tx, tz, scale = 1.0) {
    const t = new THREE.Group();
    const s = scale * 0.86;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.24 * s, 2.9 * s, 8), trunkMat);
    trunk.position.y = 1.45 * s;
    trunk.castShadow = true;
    t.add(trunk);
    const branches = [
      [-0.55, 2.75, 0.35, 0.45, 0.0, 0.55],
      [0.58, 2.85, -0.30, -0.35, 0.0, -0.52],
      [0.10, 2.95, 0.55, 0.52, 0.0, -0.15],
      [-0.25, 2.70, -0.52, -0.48, 0.0, 0.32],
    ];
    for (const [bx, by, bz, rx, ry, rz] of branches) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.10 * s, 1.45 * s, 6), trunkMat);
      br.position.set(bx * s, by * s, bz * s);
      br.rotation.set(rx, ry, rz);
      t.add(br);
    }
    const tufts = [
      [-1.05, 3.35, 0.55, 0.62], [-0.45, 3.85, 0.85, 0.58], [0.45, 3.95, 0.65, 0.60],
      [1.10, 3.45, -0.45, 0.64], [0.55, 3.70, -0.85, 0.56], [-0.65, 3.55, -0.80, 0.58],
      [0.05, 4.25, 0.05, 0.62], [-0.85, 3.65, -0.15, 0.52], [0.85, 3.80, 0.25, 0.54],
      [0.0, 3.40, 0.95, 0.50], [-0.25, 3.90, -0.45, 0.55], [0.35, 3.30, -0.25, 0.48]
    ];
    tufts.forEach(([cx, cy, cz, cr], idx) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(cr * s, 0), leafMats[idx % leafMats.length]);
      m.position.set(cx * s, cy * s, cz * s);
      m.rotation.set(idx * 0.7, idx * 1.1, idx * 0.4);
      m.scale.set(1.25, 0.68, 1.15);
      m.castShadow = true;
      t.add(m);
    });
    t.position.set(tx, streetY + 0.14, tz);
    group.add(t);
  }

  const treeSpots = [
    [-17.4, -9.2, 0.88], [-17.4, 4.8, 0.90],
    [-28.8, -6.0, 1.18], [-28.8, 4.5, 1.12],
    [-10.5, -13.8, 0.85], [3.5, -13.8, 0.88], [11.8, -13.8, 0.85],
    [-6.5, -24.8, 1.18], [7.8, -24.8, 1.15],
    [17.4, -7.2, 0.86], [17.4, 6.2, 0.88], [28.6, -2.5, 1.14], [28.6, 8.5, 1.10],
  ];
  for (const [tx, tz, ts] of treeSpots) addStreetTree(tx, tz, ts);

  // Vintage Street Lamps along West & North avenues
  const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.4, metalness: 0.78 });
  const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff0d4, emissive: new THREE.Color(0xffb860), emissiveIntensity: 1.4 });
  for (const [lx, lz] of [[-15.3, -5.2], [-15.3, 3.0], [-28.6, -0.5], [-4.0, -11.4], [8.0, -11.4], [15.3, 1.0]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 5.8, 8), lampPostMat);
    post.position.set(lx, streetY + 2.9, lz);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), lampBulbMat);
    globe.position.set(lx, streetY + 5.95, lz);
    group.add(post, globe);
  }

  // Midground & Background Downtown Austin Skyline Towers (48–110m out for rich parallax!)
  const towerGlassMat = new THREE.MeshStandardMaterial({ color: 0x4b5c6e, roughness: 0.25, metalness: 0.72 });
  const towerStoneMat = new THREE.MeshStandardMaterial({ color: 0x8b7e74, roughness: 0.75, metalness: 0.15 });
  const skyline = [
    [-48, -62, 14, 46, 14, true],  [-26, -72, 16, 62, 16, false], [-4, -68, 15, 76, 15, true],
    [22, -74, 18, 58, 16, false],  [48, -64, 15, 44, 15, true],
    [-72, -32, 16, 52, 16, false], [-74, -4, 18, 66, 16, true],   [-68, 28, 15, 42, 15, false],
    [70, -28, 16, 48, 16, true],   [74, 6, 18, 56, 16, false],    [68, 34, 14, 38, 14, true],
  ];
  for (const [bx, bz, bw, bh, bd, isGlass] of skyline) {
    const tMesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), isGlass ? towerGlassMat : towerStoneMat);
    tMesh.position.set(bx, streetY + bh / 2, bz);
    group.add(tMesh);
  }

  // Parked Classic Austin Cars / Lowriders along West & North curbs
  const carChromeMat = new THREE.MeshStandardMaterial({ color: 0xe4e8ee, roughness: 0.16, metalness: 0.94 });
  const carGlassMat  = new THREE.MeshStandardMaterial({ color: 0x16202a, roughness: 0.12, metalness: 0.78 });
  const carTireMat   = new THREE.MeshStandardMaterial({ color: 0x151517, roughness: 0.90 });
  const carTailMat   = new THREE.MeshStandardMaterial({ color: 0xcc2222, emissive: new THREE.Color(0xff2a1a), emissiveIntensity: 0.9 });
  function addParkedClassic(cx, cz, ry, paintHex) {
    const c = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: paintHex, roughness: 0.24, metalness: 0.62 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.56, 4.75), paint);
    body.position.y = 0.58;
    body.castShadow = true;
    c.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.52, 2.25), paint);
    cabin.position.set(0, 1.08, -0.15);
    c.add(cabin);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.40, 2.10), carGlassMat);
    glass.position.set(0, 1.08, -0.15);
    c.add(glass);
    for (const bz of [-2.40, 2.40]) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 0.14), carChromeMat);
      bumper.position.set(0, 0.40, bz);
      c.add(bumper);
    }
    for (const tx of [-0.68, 0.68]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.06), carTailMat);
      tl.position.set(tx, 0.62, -2.39);
      c.add(tl);
    }
    for (const [wx, wz] of [[-0.92, -1.45], [0.92, -1.45], [-0.92, 1.45], [0.92, 1.45]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14), carTireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.34, wz);
      c.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 12), carChromeMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.34, wz);
      c.add(hub);
    }
    c.position.set(cx, streetY + 0.01, cz);
    c.rotation.y = ry;
    group.add(c);
  }
  addParkedClassic(-17.8, -3.5, 0.02, 0x8b1e24);
  addParkedClassic(-17.8, 5.2, -0.01, 0x1d4a7a);
  addParkedClassic(-26.2, 1.8, Math.PI + 0.02, 0xc98a2c);
  addParkedClassic(-26.2, -9.8, Math.PI, 0x265c42);
  addParkedClassic(-8.5, -14.1, Math.PI / 2, 0x5c2b63);
  addParkedClassic(4.8, -14.1, -Math.PI / 2, 0xb84a2a);

  return { group, skyMat };
}

function createBacklitWallSign() {
  const group = new THREE.Group();
  const tex = makeCanvasTex(1024, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Pure Brew-style crisp white backlit lettering floating directly on the warm oak wood slats
    ctx.shadowColor = 'rgba(255, 228, 185, 0.95)';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 84px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('LOWRIDE LIFE', w / 2, h * 0.43);
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#f8e6cb';
    ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('SOUTH SIDE  ·  AUSTIN', w / 2, h * 0.76);
  });
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.15),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  group.add(plane);
  const glow = new THREE.PointLight(0xffb45c, 2.8, 7.5, 1.7);
  glow.position.set(0, 0, 0.55);
  group.add(glow);
  group.position.set(-0.2, 2.75, -8.38);
  return group;
}

function createOnAirSign() {
  const group = new THREE.Group();
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.34, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.35, metalness: 0.8 })
  );
  group.add(housing);
  const faceTex = makeCanvasTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff5f5';
    ctx.font = '900 84px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 16;
    ctx.fillText('ON AIR', w / 2, h / 2 + 4);
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    emissive: new THREE.Color(0xff2b2b),
    emissiveMap: faceTex,
    emissiveIntensity: 1.8,
    roughness: 0.25
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.26), faceMat);
  face.position.z = 0.074;
  group.add(face);
  group.position.set(-8.8, 3.82, -2.45);
  return { group, faceMat };
}

// Live updating Station Activity Dashboard & Booth Monitor Canvas
function createLiveDashboardTexture() {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 432;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  function draw(title, artist, vu = 0.38, listeners = null) {
    // Deep warm-obsidian Brew-style dashboard panel
    ctx.fillStyle = '#0c1016';
    ctx.fillRect(0, 0, 768, 432);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 768; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 432); ctx.stroke(); }
    for (let y = 0; y < 432; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(768, y); ctx.stroke(); }

    // Top bar
    ctx.fillStyle = '#151c26';
    ctx.fillRect(0, 0, 768, 64);
    ctx.fillStyle = '#e53935';
    ctx.beginPath(); ctx.roundRect(22, 16, 108, 32, 8); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 16px sans-serif';
    ctx.fillText('● ON AIR', 38, 38);

    ctx.fillStyle = '#c8d4e3';
    ctx.font = '700 16px sans-serif';
    ctx.fillText('STATION ACTIVITY  ·  SOUTH SIDE AUSTIN', 148, 38);

    let timeStr = 'CST';
    try {
      timeStr = new Date().toLocaleTimeString('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' }) + ' CST';
    } catch {}
    ctx.fillStyle = '#f5b76b';
    ctx.textAlign = 'right';
    ctx.font = '800 17px sans-serif';
    ctx.fillText(timeStr, 744, 38);
    ctx.textAlign = 'left';

    // Now Playing Card
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.beginPath(); ctx.roundRect(24, 84, 720, 128, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(245, 183, 107, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#9aa8b8';
    ctx.font = '700 14px sans-serif';
    ctx.fillText('NOW PLAYING  ·  STREAM.LOWRIDELIFERADIO.COM', 44, 114);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px sans-serif';
    ctx.fillText((title || 'Lowride Life Radio').slice(0, 34), 44, 158);

    ctx.fillStyle = '#f5b76b';
    ctx.font = '600 22px sans-serif';
    ctx.fillText((artist || 'South Side Austin · 24/7').slice(0, 42), 44, 194);

    // Metric pills row
    const metrics = [
      ['STUDIO', 'BOOTH A · LIVE'],
      ['STREAM', '320 KBPS · HLS/MP3'],
      ['LISTENERS', listeners != null ? String(listeners) + ' TUNED IN' : '24/7 WORLDWIDE'],
    ];
    metrics.forEach(([k, v], i) => {
      const mx = 24 + i * 246;
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.beginPath(); ctx.roundRect(mx, 228, 228, 56, 10); ctx.fill();
      ctx.fillStyle = '#8b99ab';
      ctx.font = '700 12px sans-serif';
      ctx.fillText(k, mx + 14, 249);
      ctx.fillStyle = '#eef4fb';
      ctx.font = '800 16px sans-serif';
      ctx.fillText(v, mx + 14, 273);
    });

    // Animated 32-band Spectrum Analyzer
    const bars = 32;
    const nowT = performance.now() * 0.0055;
    for (let i = 0; i < bars; i++) {
      const wave = 0.22 + Math.abs(Math.sin(i * 0.45 + nowT) * Math.cos(i * 0.19 - nowT * 0.7)) * Math.max(0.32, vu * 1.15);
      const bh = Math.max(10, Math.min(104, wave * 108));
      const bx = 26 + i * 22.4;
      const grad = ctx.createLinearGradient(0, 408 - bh, 0, 408);
      grad.addColorStop(0, '#f59e0b');
      grad.addColorStop(0.55, '#fbbf24');
      grad.addColorStop(1, '#22c55e');
      ctx.fillStyle = grad;
      ctx.fillRect(bx, 408 - bh, 15, bh);
    }

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '600 12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('TAP SCREEN TO OPEN STREAM CONTROL ↗', 744, 424);
    ctx.textAlign = 'left';

    tex.needsUpdate = true;
  }
  draw('Lowride Life Radio', 'South Side Austin · 24/7', 0.42, null);
  return { tex, draw };
}

// Crisp Studio Browser Screen texture for the Producer Island computers
function createBrowserScreenTexture(urlLabel, heading, accentHex) {
  return makeCanvasTex(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#11151d';
    ctx.fillRect(0, 0, w, h);
    // macOS window chrome
    ctx.fillStyle = '#1e2430';
    ctx.fillRect(0, 0, w, 34);
    ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(18 + i * 16, 17, 5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#10141c';
    ctx.beginPath(); ctx.roundRect(72, 7, 368, 20, 6); ctx.fill();
    ctx.fillStyle = '#a8b5c7';
    ctx.font = '600 11px sans-serif';
    ctx.fillText(urlLabel, 84, 21);

    // Content hero
    const g = ctx.createLinearGradient(0, 34, w, h);
    g.addColorStop(0, '#181310');
    g.addColorStop(1, '#101822');
    ctx.fillStyle = g;
    ctx.fillRect(0, 34, w, h - 34);

    ctx.fillStyle = accentHex;
    ctx.font = '900 22px sans-serif';
    ctx.fillText(heading, 28, 86);
    ctx.fillStyle = '#cfd8e3';
    ctx.font = '600 13px sans-serif';
    ctx.fillText('Live Stream Control · Studio Decks · Web Browser', 28, 114);

    // Interactive cards mock
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(28 + i * 156, 140, 142, 92, 10); ctx.fill();
      ctx.fillStyle = accentHex;
      ctx.fillRect(40 + i * 156, 156, 52, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(40 + i * 156, 176, 108, 8);
      ctx.fillRect(40 + i * 156, 194, 84, 8);
    }

    ctx.fillStyle = accentHex;
    ctx.beginPath(); ctx.roundRect(28, 254, 224, 38, 19); ctx.fill();
    ctx.fillStyle = '#120d08';
    ctx.font = '800 13px sans-serif';
    ctx.fillText('TAP TO OPEN BROWSER ↗', 48, 278);
  });
}

const CARPET_H = 0.014;

function createPlushCarpet(texLoader, texPath, x, z, rw, rd, trimHex = 0x261d18) {
  const group = new THREE.Group();
  const tex = texLoader.load(texPath);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(rw + 0.08, 0.010, rd + 0.08),
    new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.95, metalness: 0.0 })
  );
  trim.position.y = 0.005;
  trim.receiveShadow = true;
  group.add(trim);

  const pile = new THREE.Mesh(
    new THREE.BoxGeometry(rw, CARPET_H, rd),
    new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 0.009,
      roughness: 0.92,
      metalness: 0.0
    })
  );
  pile.position.y = CARPET_H / 2;
  pile.receiveShadow = true;
  group.add(pile);

  group.position.set(x, 0, z);
  return group;
}

function createFramedArtTex(texLoader, texPath, w, h, frameHex = 0x1a1512) {
  const group = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.055),
    new THREE.MeshStandardMaterial({ color: frameHex, roughness: 0.42, metalness: 0.18 })
  );
  frame.castShadow = true;
  group.add(frame);

  const matBoard = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.012),
    new THREE.MeshStandardMaterial({ color: 0xeee6d8, roughness: 0.88 })
  );
  matBoard.position.z = 0.025;
  group.add(matBoard);

  const artTex = texLoader.load(texPath);
  artTex.colorSpace = THREE.SRGBColorSpace;
  artTex.anisotropy = 8;
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.28, metalness: 0.04 })
  );
  art.position.z = 0.034;
  group.add(art);
  return group;
}

function createVinylCrate() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.78 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.38), wood);
  base.position.y = 0.015;
  g.add(base);
  for (const sx of [-0.195, 0.195]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.38), wood);
    side.position.set(sx, 0.18, 0);
    side.castShadow = true;
    g.add(side);
  }
  for (const sz of [-0.175, 0.175]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.28, 0.025), wood);
    slat.position.set(0, 0.16, sz);
    g.add(slat);
  }
  const sleeveColors = [0xb83828, 0xd8a03c, 0x264b74, 0x1e1e22, 0x7a2b3e, 0xd8cfc2, 0x3b6344, 0x8c4424];
  for (let i = 0; i < 14; i++) {
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.33, 0.014),
      new THREE.MeshStandardMaterial({ color: sleeveColors[i % sleeveColors.length], roughness: 0.55 })
    );
    sleeve.position.set(0, 0.20, -0.14 + i * 0.021);
    sleeve.rotation.x = (i % 3 - 1) * 0.03;
    g.add(sleeve);
  }
  return g;
}

function createFramedPoster(title, sub, palette, w = 1.1, h = 1.45) {
  const group = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.42, metalness: 0.2 })
  );
  frame.castShadow = true;
  group.add(frame);

  const artTex = makeCanvasTex(384, 512, (ctx, cw, ch) => {
    const g = ctx.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, palette[0]);
    g.addColorStop(0.6, palette[1]);
    g.addColorStop(1, palette[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);

    // Vintage graphic sun / vinyl circle
    ctx.fillStyle = palette[3];
    ctx.beginPath(); ctx.arc(cw / 2, ch * 0.42, 108, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette[0];
    for (let y = ch * 0.42; y < ch * 0.65; y += 16) {
      ctx.fillRect(cw * 0.15, y, cw * 0.7, 6);
    }
    ctx.fillStyle = '#fff5e4';
    ctx.textAlign = 'center';
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText(title, cw / 2, ch * 0.78);
    ctx.fillStyle = palette[3];
    ctx.font = '700 18px sans-serif';
    ctx.fillText(sub, cw / 2, ch * 0.87);
  });
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.24, metalness: 0.05 })
  );
  art.position.z = 0.026;
  group.add(art);
  return group;
}

function createGoldRecordWall() {
  const group = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.84, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.4, metalness: 0.3 })
    );
    frame.position.set(-10.8 + i * 1.05, 2.35, 8.78);
    const matBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(0.60, 0.76),
      new THREE.MeshStandardMaterial({ color: 0x222024, roughness: 0.85 })
    );
    matBoard.position.z = -0.025;
    matBoard.rotation.y = Math.PI;
    frame.add(matBoard);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.01, 32),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0xf2c94c : 0xe2e8f0,
        roughness: 0.18,
        metalness: 0.95
      })
    );
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 0.08, -0.032);
    frame.add(disc);

    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.09, 0.01),
      new THREE.MeshStandardMaterial({ color: 0xd4a644, roughness: 0.25, metalness: 0.9 })
    );
    plaque.position.set(0, -0.24, -0.03);
    frame.add(plaque);
    group.add(frame);
  }
  return group;
}

function createCeilingTrackLighting() {
  const group = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.34, metalness: 0.84 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: new THREE.Color(0xffc980), emissiveIntensity: 2.2 });

  function addTrack(x1, z1, x2, z2, y = 4.68, spotCount = 4, aimZ = 0) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const tGroup = new THREE.Group();
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, len), railMat);
    tGroup.add(rail);
    for (let i = 0; i < spotCount; i++) {
      const tz = -len / 2 + (len / (spotCount + 1)) * (i + 1);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), railMat);
      stem.position.set(0, -0.07, tz);
      tGroup.add(stem);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.16, 12), railMat);
      can.position.set(0, -0.16, tz);
      can.rotation.x = 0.48 + aimZ;
      tGroup.add(can);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.040, 12), lensMat);
      lens.position.set(0, -0.082, 0);
      lens.rotation.x = Math.PI / 2;
      can.add(lens);
    }
    tGroup.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    tGroup.rotation.y = angle;
    group.add(tGroup);
  }

  addTrack(-4.2, -7.2,  3.8, -7.2, 4.68, 5, -0.25);
  addTrack(-4.5, -2.5,  3.5, -2.5, 4.68, 4,  0.15);
  addTrack(-4.5,  1.2,  2.5,  1.2, 4.68, 4,  0.0);
  addTrack(-11.2, 4.8, -6.2,  4.8, 4.68, 4,  0.1);
  addTrack(-11.0, -5.0, -6.4, -5.0, 4.68, 3, -0.1);
  return group;
}

function fillShelfWithProps(x, z, ry, width = 1.0, levels = [0.42, 0.82, 1.22, 1.62]) {
  const g = new THREE.Group();
  const colors = [0x9e2b25, 0xd49a3a, 0x22466e, 0x1c1c20, 0x6e283b, 0xd8cfc2, 0x2f5438, 0x824020, 0x3b3530];
  let ci = 0;
  for (const ly of levels) {
    let cx = -width * 0.42;
    while (cx < width * 0.36) {
      const bw = 0.028 + ((ci % 3) * 0.014);
      const bh = 0.24 + ((ci % 4) * 0.032);
      const bd = 0.22 + ((ci % 2) * 0.04);
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        new THREE.MeshStandardMaterial({ color: colors[ci % colors.length], roughness: 0.58 })
      );
      m.position.set(cx + bw / 2, ly + bh / 2, 0);
      m.castShadow = true;
      g.add(m);
      cx += bw + 0.008;
      ci++;
      if (ci % 7 === 0) cx += 0.07;
    }
  }
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  return g;
}

function createBoothGlassPartitions() {
  const group = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef5ff,
    roughness: 0.06,
    metalness: 0.0,
    transparent: true,
    opacity: 0.17,
    reflectivity: 0.9,
    envMapIntensity: 1.4
  });
  const frontPane = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 3.48), glassMat);
  frontPane.position.set(-9.8, 1.80, -2.5);
  group.add(frontPane);
  const frontPaneBack = frontPane.clone();
  frontPaneBack.rotation.y = Math.PI;
  group.add(frontPaneBack);

  const rightPane = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 3.48), glassMat);
  rightPane.position.set(-5.8, 1.80, -5.45);
  rightPane.rotation.y = Math.PI / 2;
  group.add(rightPane);
  const rightPaneBack = rightPane.clone();
  rightPaneBack.rotation.y = -Math.PI / 2;
  group.add(rightPaneBack);
  return group;
}

// ==========================================================
// CENTRAL PRODUCER WORK ISLAND (Brew-style lived-in hub + Real Interactive Computer Screens!)
// ==========================================================
function createProducerIsland(interactables, addContactShadow) {
  const group = new THREE.Group();
  const ix = -1.6, iz = 0.9;
  group.position.set(ix, 0, iz);

  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x5c3a23, roughness: 0.42, metalness: 0.06 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.36, metalness: 0.82 });
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.26, metalness: 0.88 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x262220, roughness: 0.58, metalness: 0.05 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a64c, roughness: 0.28, metalness: 0.88 });

  // Solid walnut tabletop (3.4m x 1.38m)
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.065, 1.38), walnutMat);
  top.position.y = 0.75;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Industrial steel legs
  for (const [lx, lz] of [[-1.52, -0.56], [1.52, -0.56], [-1.52, 0.56], [1.52, 0.56]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), steelMat);
    leg.position.set(lx, 0.37, lz);
    leg.castShadow = true;
    group.add(leg);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.04, 0.04), steelMat);
  rail.position.set(0, 0.24, 0);
  group.add(rail);
  addContactShadow(ix, iz, 3.85, 1.85, 0.72);

  // 2 Interactive Widescreen Studio Monitors (facing South toward visitor + North toward Lounge)
  const scrTex1 = createBrowserScreenTexture('https://stream.lowrideliferadio.com/', 'STREAM CONTROL', '#f5a649');
  const scrTex2 = createBrowserScreenTexture('https://lowrideliferadio.com/', 'LOWRIDE LIFE RADIO', '#e85d75');

  const monitorConfigs = [
    { x: -0.78, z: -0.10, ry: 0.14,  tex: scrTex1, tag: 'stream' },
    { x:  0.76, z: -0.06, ry: -0.18, tex: scrTex2, tag: 'browser' },
  ];
  for (const mc of monitorConfigs) {
    const mGrp = new THREE.Group();
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.015, 0.16), alumMat);
    stand.position.y = 0.79;
    mGrp.add(stand);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.025), alumMat);
    neck.position.set(0, 0.90, -0.03);
    mGrp.add(neck);
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.028), steelMat);
    bezel.position.set(0, 1.08, 0);
    bezel.castShadow = true;
    bezel.userData.interact = mc.tag;
    interactables.push(bezel);
    mGrp.add(bezel);
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.71, 0.39), new THREE.MeshBasicMaterial({ map: mc.tex }));
    disp.position.set(0, 1.08, 0.016);
    disp.userData.interact = mc.tag;
    interactables.push(disp);
    mGrp.add(disp);

    // Mechanical keyboard + mouse in front of monitor
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.016, 0.13), alumMat);
    kb.position.set(0, 0.79, 0.26);
    mGrp.add(kb);
    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.018, 0.105), steelMat);
    mouse.position.set(0.26, 0.79, 0.26);
    mGrp.add(mouse);

    mGrp.position.set(mc.x, 0, mc.z);
    mGrp.rotation.y = mc.ry;
    group.add(mGrp);
  }

  // Open MacBook-style Studio Laptop in the center-left
  const laptop = new THREE.Group();
  const lBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.24), alumMat);
  lBase.position.y = 0.79;
  laptop.add(lBase);
  const lLid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.01), alumMat);
  lLid.position.set(0, 0.89, -0.115);
  lLid.rotation.x = -0.22;
  lLid.userData.interact = 'browser';
  interactables.push(lLid);
  laptop.add(lLid);
  const lScr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.195), new THREE.MeshBasicMaterial({ map: scrTex1 }));
  lScr.position.set(0, 0, 0.007);
  lScr.userData.interact = 'browser';
  interactables.push(lScr);
  lLid.add(lScr);
  laptop.position.set(-0.02, 0, 0.34);
  laptop.rotation.y = 0.22;
  group.add(laptop);

  // Lived-in Clutter: Coffee mugs, studio notebooks, vinyl sleeves, headphones on stand, warm brass desk lamp
  const mugColors = [0xe8dfd5, 0xc85d2e, 0x2c4257];
  [[-1.32, 0.25], [0.35, 0.38], [1.28, -0.28]].forEach(([mx, mz], i) => {
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.038, 0.095, 16),
      new THREE.MeshStandardMaterial({ color: mugColors[i], roughness: 0.35 })
    );
    mug.position.set(mx, 0.83, mz);
    mug.castShadow = true;
    group.add(mug);
  });

  // Stack of Vinyl Record Sleeves
  const sleeveColors = [0xb9382c, 0x264b6e, 0xd89d3a];
  sleeveColors.forEach((col, i) => {
    const sl = new THREE.Mesh(
      new THREE.BoxGeometry(0.31, 0.009, 0.31),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.62 })
    );
    sl.position.set(1.36, 0.788 + i * 0.01, 0.24);
    sl.rotation.y = 0.12 * (i - 1);
    group.add(sl);
  });

  // Studio Notebook
  const nb = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.018, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x2d241e, roughness: 0.75 })
  );
  nb.position.set(-1.25, 0.792, -0.24);
  nb.rotation.y = -0.24;
  group.add(nb);

  // Brass Architect Desk Lamp (warm pool over producer island!)
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.025, 16), brassMat);
  lampBase.position.set(1.42, 0.795, -0.44);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 10), brassMat);
  lampStem.position.set(1.42, 1.01, -0.44);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.14, 18), brassMat);
  lampShade.position.set(1.34, 1.22, -0.38);
  lampShade.rotation.z = 0.38;
  group.add(lampBase, lampStem, lampShade);

  // 3 Modern Studio Swivel Chairs around the Producer Island
  const chairSpots = [[-0.82, 0.88, Math.PI], [0.76, 0.90, Math.PI - 0.18], [-0.08, -0.92, 0.12]];
  for (const [cx, cz, cry] of chairSpots) {
    const ch = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.04, 10), steelMat);
    base.position.y = 0.05;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10), steelMat);
    pole.position.y = 0.26;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.46), leatherMat);
    seat.position.y = 0.48;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.07), leatherMat);
    back.position.set(0, 0.73, -0.21);
    back.rotation.x = -0.1;
    back.castShadow = true;
    ch.add(base, pole, seat, back);
    ch.position.set(cx, 0, cz);
    ch.rotation.y = cry;
    group.add(ch);
    addContactShadow(ix + cx, iz + cz, 0.78, 0.78, 0.58);
  }

  return group;
}

// Extra Garage Bay & Taco Bar Lived-In Props
function createGarageAndBarExtras(addContactShadow) {
  const group = new THREE.Group();
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdfe4ec, roughness: 0.12, metalness: 0.96 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdca438, roughness: 0.18, metalness: 0.94 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  const whitewallMat = new THREE.MeshStandardMaterial({ color: 0xedeae4, roughness: 0.7 });

  // Spare 13-inch Gold Wire Lowrider Wheel leaning against the Garage Bay concrete wall
  const spare = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 14, 28), tireMat);
  const ww = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.022, 10, 28), whitewallMat);
  ww.position.z = 0.075;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 24), chromeMat);
  rim.rotation.x = Math.PI / 2;
  const knockoff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.20, 12), goldMat);
  knockoff.rotation.x = Math.PI / 2;
  spare.add(tire, ww, rim, knockoff);
  spare.position.set(11.65, 0.36, -3.1);
  spare.rotation.y = -Math.PI / 2 + 0.12;
  spare.rotation.x = -0.18;
  spare.castShadow = true;
  group.add(spare);
  addContactShadow(11.65, -3.1, 0.7, 0.7, 0.55);

  // Vintage Motor Oil Cans next to the tool chest
  [0xb91c1c, 0xd97706, 0x1d4ed8].forEach((col, i) => {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.18, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.38, metalness: 0.55 })
    );
    can.position.set(11.35 + (i % 2) * 0.18, 0.09, -4.95 - i * 0.16);
    can.castShadow = true;
    group.add(can);
  });

  // South Side Austin Breakfast Taco Basket + Bean Jars on the Espresso Cart
  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.14, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0xb47b44, roughness: 0.85 })
  );
  basket.position.set(0.18, 0.94, 6.28);
  group.add(basket);
  for (let t = 0; t < 3; t++) {
    const foilTaco = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.036, 0.09, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xdadce0, roughness: 0.32, metalness: 0.82 })
    );
    foilTaco.position.set(0.13 + t * 0.05, 0.99, 6.26 + (t % 2) * 0.04);
    foilTaco.rotation.z = Math.PI / 2 - 0.18;
    group.add(foilTaco);
  }

  return group;
}

function loadPBRSet(texLoader, base, rx, ry) {
  const load = (suffix, isColor) => {
    const t = texLoader.load('assets/textures/' + base + '_' + suffix + '.webp');
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return {
    map: load('diff', true),
    normalMap: load('nor', false),
    roughnessMap: load('rough', false)
  };
}

// v4: programmatic grounding. Moves obj vertically so its world-space bounding box bottom sits exactly at targetY.
export function groundToY(obj, targetY = 0) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (!box.isEmpty()) {
    const parentScaleY = obj.parent ? obj.parent.getWorldScale(new THREE.Vector3()).y || 1 : 1;
    obj.position.y += (targetY - box.min.y) / parentScaleY;
    obj.updateMatrixWorld(true);
  }
  return box;
}

export async function buildWorld(scene, renderer, onProgress) {
  const auditProps = [];
  const audit = (name, obj, kind, support = null) => { auditProps.push({ name, obj, kind, support }); return obj; };
  const texLoader = new THREE.TextureLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('./vendor/draco/');
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  let loadedCount = 0;
  const totalSteps = 19;
  const bump = (label) => {
    loadedCount++;
    onProgress?.(Math.min(1, loadedCount / totalSteps), label);
  };

  // Contact shadow helper
  const shadowTex = createContactShadowTexture();
  function addContactShadow(x, z, w, d, opacity = 0.62, ry = 0) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ry;
    m.position.set(x, 0.008, z);
    scene.add(m);
    return m;
  }

  // 1. Load HDRI Environment Map
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  try {
    const hdr = await new RGBELoader().loadAsync('assets/hdri/studio_env.hdr');
    const envRT = pmrem.fromEquirectangular(hdr);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.56;
    hdr.dispose();
  } catch (e) {
    try {
      const hdr2 = await new RGBELoader().loadAsync('assets/hdri/brown_photostudio_02.hdr');
      const envRT = pmrem.fromEquirectangular(hdr2);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.48;
      hdr2.dispose();
    } catch (e2) { console.warn('HDRI load fallback:', e2); }
  }
  pmrem.dispose();
  bump('Loaded studio HDRI lighting…');

  // 2. High-Contrast Cinematic Golden-Hour Architectural Lighting Rig
  const hemi = new THREE.HemisphereLight(0xffdfba, 0x3b281c, 0.44);
  scene.add(hemi);

  // Strong Golden-Hour Sun angled low through the West & North tall industrial windows!
  const sun = new THREE.DirectionalLight(0xffb566, 4.6);
  sun.position.set(-24, 10.2, -13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 64;
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.022;
  scene.add(sun);

  // Subtle cool sky fill on the shadow side for rich warm/cool cinematic contrast
  const fillLight = new THREE.DirectionalLight(0x8fb8eb, 0.24);
  fillLight.position.set(16, 9, 12);
  scene.add(fillLight);

  // Warm hanging pendant pools across the loft
  const garageSpot = new THREE.SpotLight(0xffe0b2, 24, 20, Math.PI * 0.38, 0.6, 1.45);
  garageSpot.position.set(8.6, 4.6, 0.8);
  garageSpot.target.position.set(8.8, 0.4, 0.2);
  scene.add(garageSpot, garageSpot.target);

  const boothLight = new THREE.PointLight(0xffcf94, 10, 11, 1.65);
  boothLight.position.set(-8.8, 3.25, -5.0);
  scene.add(boothLight);

  const islandLight = new THREE.PointLight(0xffc682, 11, 11, 1.65);
  islandLight.position.set(-1.6, 3.25, 0.9);
  scene.add(islandLight);

  const loungeLight = new THREE.PointLight(0xffc88a, 10, 12, 1.65);
  loungeLight.position.set(-0.2, 3.4, -5.8);
  scene.add(loungeLight);

  const beatLight = new THREE.PointLight(0xffcb8e, 9, 11, 1.65);
  beatLight.position.set(-8.8, 3.3, 5.1);
  scene.add(beatLight);

  // 3. Cycles-baked Golden-Hour GI Lightmap + Strong Corner AO + 2K PBR Texture Sets
  const lightMap = texLoader.load('assets/textures/loft_lightmap.webp');
  lightMap.flipY = false;
  lightMap.colorSpace = THREE.SRGBColorSpace;
  lightMap.channel = 1;

  const aoMap = texLoader.load('assets/textures/loft_ao.webp');
  aoMap.flipY = false;
  aoMap.channel = 1;

  const pbrWood = loadPBRSet(texLoader, 'herringbone_parquet', 0.55, 0.55);
  const pbrRedBrick = loadPBRSet(texLoader, 'red_brick_03', 0.55, 0.55);
  const pbrConcrete = loadPBRSet(texLoader, 'concrete_floor_worn_02', 0.48, 0.48);

  // Crisp dedicated PBR Herringbone Oak Floor & Garage Concrete Slab overlays (y=0.003, below contact shadows at y=0.008!)
  const pbrWoodFloor = loadPBRSet(texLoader, 'herringbone_parquet', 6, 6);
  const pbrConcFloor = loadPBRSet(texLoader, 'concrete_floor_worn_02', 3, 6);
  const woodFloorOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(18.0, 18.0),
    new THREE.MeshStandardMaterial({
      map: pbrWoodFloor.map, normalMap: pbrWoodFloor.normalMap, normalScale: new THREE.Vector2(0.68, 0.68),
      roughness: 0.44, metalness: 0.04, color: 0x7c5d44, envMapIntensity: 0.72
    })
  );
  woodFloorOverlay.rotation.x = -Math.PI / 2;
  woodFloorOverlay.position.set(-4.0, 0.0, 0.0);
  woodFloorOverlay.receiveShadow = true;
  scene.add(woodFloorOverlay);

  const garageFloorOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(8.0, 18.0),
    new THREE.MeshStandardMaterial({
      map: pbrConcFloor.map, normalMap: pbrConcFloor.normalMap, normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.86, metalness: 0.0, color: 0xe0dad0, envMapIntensity: 0.4
    })
  );
  garageFloorOverlay.rotation.x = -Math.PI / 2;
  garageFloorOverlay.position.set(9.0, 0.0, 0.0);
  garageFloorOverlay.receiveShadow = true;
  scene.add(garageFloorOverlay);

  // 4. True 3D South Side Austin Exterior Street, Trees, Brick Buildings & Skyline!
  const exterior = createSouthAustinExterior(pbrRedBrick, pbrConcrete, texLoader);
  scene.add(exterior.group);
  bump('Built 3D South Side Austin exterior street & skyline…');

  // Architectural details + 3D Beveled Plush Zone Carpets (y = 0 .. 0.014, zero z-fighting!)
  scene.add(createBacklitWallSign());
  const onAir = createOnAirSign();
  scene.add(onAir.group);
  scene.add(createPlushCarpet(texLoader, 'assets/textures/carpet_lounge.webp',  -0.2, -6.0,  6.4, 4.2, 0x3b1f18));
  scene.add(createPlushCarpet(texLoader, 'assets/textures/carpet_beatlab.webp', -8.8,  5.4,  5.4, 3.8, 0x24201e));
  scene.add(createPlushCarpet(texLoader, 'assets/textures/carpet_booth.webp',   -8.8, -5.45, 5.4, 4.8, 0x1c1c20));
  scene.add(createPlushCarpet(texLoader, 'assets/textures/carpet_booth.webp',   -1.6,  0.9,  5.4, 3.6, 0x221f1d));
  scene.add(createGoldRecordWall());
  scene.add(createBoothGlassPartitions());
  scene.add(createCeilingTrackLighting());
  scene.add(fillShelfWithProps(-11.2, 8.45, Math.PI, 0.92, [0.36, 0.76, 1.16, 1.56]));
  scene.add(fillShelfWithProps(-6.5,  8.45, Math.PI, 0.92, [0.36, 0.76, 1.16, 1.56]));
  scene.add(fillShelfWithProps(-4.35, 8.35, Math.PI, 0.95, [0.34, 0.72, 1.12, 1.48]));
  scene.add(fillShelfWithProps(-11.35, -5.55, Math.PI / 2, 0.92, [0.34, 0.72, 1.12, 1.48]));
  scene.add(fillShelfWithProps(-11.75, 5.15, Math.PI / 2, 0.95, [0.42, 0.92, 1.42]));

  // Custom South Side Austin Lowrider Sunset Mural (4.2m x 2.1m on South Brick Wall)
  const austinMural = createFramedArtTex(texLoader, 'assets/textures/mural_austin.webp', 4.2, 2.1, 0x1c1410);
  austinMural.position.set(-0.6, 2.55, 8.76);
  austinMural.rotation.y = Math.PI;
  scene.add(austinMural);

  // Framed Photoreal Vinyl Album Sleeve Plaques across Studio Walls
  const vinylArt1 = createFramedArtTex(texLoader, 'assets/textures/art_vinyl_1.webp', 0.92, 0.92);
  vinylArt1.position.set(-5.74, 2.35, -6.8);
  vinylArt1.rotation.y = -Math.PI / 2;
  scene.add(vinylArt1);

  const vinylArt2 = createFramedArtTex(texLoader, 'assets/textures/art_vinyl_2.webp', 0.92, 0.92);
  vinylArt2.position.set(-5.74, 2.35, -4.4);
  vinylArt2.rotation.y = -Math.PI / 2;
  scene.add(vinylArt2);

  const vinylArt3 = createFramedArtTex(texLoader, 'assets/textures/art_vinyl_3.webp', 1.05, 1.05);
  vinylArt3.position.set(-4.35, 2.45, 8.76);
  vinylArt3.rotation.y = Math.PI;
  scene.add(vinylArt3);

  // Framed South Side Austin & Vintage Lowrider Posters on Brick & Garage Walls
  const p1 = createFramedPoster('SOUTH SIDE', 'AUSTIN · 24/7', ['#24130c', '#8c3b1b', '#1c120d', '#f5b85b'], 1.05, 1.42);
  p1.position.set(12.78, 2.35, -4.8);
  p1.rotation.y = -Math.PI / 2;
  scene.add(p1);

  const p2 = createFramedPoster("'64 IMPALA", 'LOWRIDE LIFE', ['#0c1c2e', '#1e4b7a', '#0c131d', '#f0b849'], 1.05, 1.42);
  p2.position.set(12.78, 2.35, 4.9);
  p2.rotation.y = -Math.PI / 2;
  scene.add(p2);

  const p3 = createFramedPoster('ATX LOFT', 'STUDIO A · LIVE', ['#2b141a', '#7c2838', '#170d10', '#f5c77e'], 1.15, 1.48);
  p3.position.set(3.8, 2.35, 8.76);
  p3.rotation.y = Math.PI;
  scene.add(p3);

  // 5. Load Blender Architectural Loft Shell (loft_shell.glb) with Exposed Austin Brick, Satin Parquet & Cycles GI+AO!
  const shellGltf = await gltfLoader.loadAsync('assets/models/loft_shell.glb');
  shellGltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    o.castShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      if (o.geometry.attributes.uv1) {
        m.lightMap = lightMap;
        m.lightMapIntensity = 0.78;
        m.aoMap = aoMap;
        m.aoMapIntensity = 0.52;
      }
      if (m.name === 'LoftWoodFloor' || m.name === 'GarageConcrete') {
        o.geometry = o.geometry.clone();
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setY(i, -0.15);
        pos.needsUpdate = true;
        o.geometry.computeBoundingBox();
        o.geometry.computeBoundingSphere();
      }
      if (m.name === 'LoftWoodFloor') {
        m.map = pbrWood.map;
        m.normalMap = pbrWood.normalMap;
        m.normalScale = new THREE.Vector2(1.05, 1.05);
        m.roughnessMap = pbrWood.roughnessMap;
        m.color.setHex(0xe8d5be);
        m.roughness = 0.48;
        m.metalness = 0.05;
        m.envMapIntensity = 0.85;
      } else if (m.name === 'GarageConcrete') {
        m.map = pbrConcrete.map;
        m.normalMap = pbrConcrete.normalMap;
        m.normalScale = new THREE.Vector2(0.85, 0.85);
        m.roughnessMap = pbrConcrete.roughnessMap;
        m.color.setHex(0xdcd6ce);
        m.roughness = 0.80;
      } else if (m.name === 'LoftBrickWall') {
        // Warm weathered exposed Austin brick!
        m.map = pbrRedBrick.map;
        m.normalMap = pbrRedBrick.normalMap;
        m.normalScale = new THREE.Vector2(1.1, 1.1);
        m.roughnessMap = pbrRedBrick.roughnessMap;
        m.color.setHex(0xf2c4aa);
        m.roughness = 0.86;
      } else if (m.name === 'LoftPlasterWhite') {
        m.color.setHex(0xebe3d5);
        m.roughness = 0.82;
      } else if (m.name === 'CeilingTimberDeck') {
        m.color.setHex(0x634b36);
        m.roughness = 0.72;
      } else if (m.name === 'GalvanizedDuct') {
        m.color.setHex(0x90969e);
        m.metalness = 0.78;
        m.roughness = 0.34;
        m.envMapIntensity = 1.25;
      } else if (m.name === 'LoftColumnWhite') {
        o.visible = false;
      } else if (m.name === 'CeilingJoistWhite') {
        m.color.setHex(0xe4ddd2);
        m.roughness = 0.58;
      }
      m.needsUpdate = true;
    }
  });
  scene.add(shellGltf.scene);
  bump('Applied exposed Austin brick & Cycles GI + corner AO…');

  // 6. Load Blender Custom Hero Studio Props (studio_props.glb) + Interactive Live Dashboard & Booth Monitors!
  const interactables = [];
  const propsGltf = await gltfLoader.loadAsync('assets/models/studio_props.glb');
  let consoleObj = null;
  let beatLabObj = null;
  const turntables = [];
  propsGltf.scene.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    if (o.name === 'Hero_BroadcastConsole') consoleObj = o;
    if (o.name === 'Hero_BeatLabRig') beatLabObj = o;
    if (o.name && (o.name.startsWith('TT_Vinyl_') || o.name.startsWith('TT_Label_'))) {
      turntables.push(o);
    }
  });
  if (consoleObj) {
    consoleObj.position.set(-8.8, 0, -4.95);
    consoleObj.rotation.y = Math.PI;
    scene.add(consoleObj);
    addContactShadow(-8.8, -4.95, 3.2, 1.45, 0.70);
  }
  if (beatLabObj) {
    beatLabObj.position.set(-8.8, 0.76, 5.44);
    beatLabObj.rotation.y = Math.PI;
    beatLabObj.scale.set(1.22, 1.0, 1.0);
    scene.add(beatLabObj);
    beatLabObj.traverse((c) => {
      if (/^(MPC_|Mon_)/i.test(c.name || '')) { c.visible = false; return; }
      if (c.isMesh) { c.userData.interact = 'mpc_live3'; interactables.push(c); }
    });
  }

  // Load Authentic Blender Akai MPC Live III, Akai MPC One & Pair of KRK Classic 5 Studio Monitors in Beat Lab!
  const krkWoofers = [];
  const beatLabTabletop = [];
  try {
    const [mpcLive3Gltf, mpcOneGltf, krkGltf] = await Promise.all([
      gltfLoader.loadAsync('assets/models/mpc_live3.glb'),
      gltfLoader.loadAsync('assets/models/mpc_one.glb'),
      gltfLoader.loadAsync('assets/models/krk_classic5.glb')
    ]);
    // Akai MPC Live III (Center-left hero in front on Beat Lab walnut desk!)
    const mpcLive3 = mpcLive3Gltf.scene;
    mpcLive3.position.set(-9.06, 0.76, 4.98);
    mpcLive3.rotation.y = Math.PI + 0.04;
    mpcLive3.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.interact = 'mpc_live3'; interactables.push(o); }
    });
    scene.add(mpcLive3);
    beatLabTabletop.push(['MPC Live III', mpcLive3]);

    // Akai MPC One Retro (Right beside MPC Live III, zero overlap with turntables!)
    const mpcOne = mpcOneGltf.scene;
    mpcOne.position.set(-8.50, 0.76, 4.98);
    mpcOne.rotation.y = Math.PI - 0.08;
    mpcOne.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.interact = 'mpc_one'; interactables.push(o); }
    });
    scene.add(mpcOne);
    beatLabTabletop.push(['MPC One Retro', mpcOne]);

    // Pair of KRK Classic 5 Studio Monitors (L + R, flanking outer desk edges!)
    const krkSpots = [
      { x: -10.02, z: 5.32, ry: Math.PI + 0.30 },
      { x: -7.58,  z: 5.32, ry: Math.PI - 0.30 },
    ];
    for (const ks of krkSpots) {
      const spk = krkGltf.scene.clone(true);
      spk.position.set(ks.x, 0.76, ks.z);
      spk.rotation.y = ks.ry;
      spk.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (/KRK_Woofer/i.test(o.name || '')) krkWoofers.push(o);
        }
      });
      scene.add(spk);
      beatLabTabletop.push(['KRK Classic 5 ' + (ks.x < -9 ? 'L' : 'R'), spk]);
    }
  } catch (e) {
    console.warn('Beat Lab hardware load error:', e);
  }

  // Live updating Station Activity Dashboard texture (shared by big Wall Screen & Booth Monitors!)
  const liveScreen = createLiveDashboardTexture();

  // Broadcast Booth Studio Monitors (clickable -> Open Stream Control!)
  const boothMonitors = [];
  for (const mx of [-10.1, -7.5]) {
    const mon = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.42, 0.036),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.7 })
    );
    mon.position.set(mx, 1.18, -4.85);
    mon.rotation.y = mx < -8.8 ? 0.25 : -0.25;
    mon.userData.interact = 'stream';
    interactables.push(mon);
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 0.36),
      new THREE.MeshBasicMaterial({ map: liveScreen.tex })
    );
    scr.position.z = 0.02;
    scr.userData.interact = 'stream';
    interactables.push(scr);
    mon.add(scr);
    scene.add(mon);
    boothMonitors.push(mon);
  }

  // Big Brew-Style Wall-Mounted "STATION ACTIVITY / NOW PLAYING" Digital Dashboard Screen on the Broadcast Booth Glass Wall!
  const wallDashGroup = new THREE.Group();
  const dashBezel = new THREE.Mesh(
    new THREE.BoxGeometry(2.38, 1.36, 0.065),
    new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.32, metalness: 0.78 })
  );
  dashBezel.castShadow = true;
  dashBezel.userData.interact = 'stream';
  interactables.push(dashBezel);
  wallDashGroup.add(dashBezel);
  const dashFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 1.24),
    new THREE.MeshBasicMaterial({ map: liveScreen.tex })
  );
  dashFace.position.z = 0.036;
  dashFace.userData.interact = 'stream';
  interactables.push(dashFace);
  wallDashGroup.add(dashFace);
  wallDashGroup.position.set(-5.70, 2.22, -5.45);
  wallDashGroup.rotation.y = Math.PI / 2;
  scene.add(wallDashGroup);

  // Add Central Producer Work Island (bridges the open floor + hosts interactive browser computers!)
  scene.add(createProducerIsland(interactables, addContactShadow));
  scene.add(createGarageAndBarExtras(addContactShadow));
  bump('Wired Broadcast Console, Wall Dashboard & Producer Island…');

  // 7. Load & Place 14 Real CC0 Poly Haven 3D Models + Grounded Contact Shadows under EVERY item!
  const modelCache = {};
  async function loadPH(name) {
    if (!modelCache[name]) {
      const g = await gltfLoader.loadAsync('assets/models/' + name + '.glb');
      g.scene.traverse((o) => {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      });
      modelCache[name] = g.scene;
      bump('Placed ' + name.replace(/_/g, ' ') + '…');
    }
    return modelCache[name].clone(true);
  }

  function place(obj, x, y, z, ry = 0, s = 1, shadowSize = null) {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    if (Array.isArray(s)) obj.scale.set(s[0], s[1], s[2]);
    else obj.scale.setScalar(s);
    scene.add(obj);
    if (shadowSize) addContactShadow(x, z, shadowSize[0], shadowSize[1], shadowSize[2] ?? 0.62, ry);
    return obj;
  }

  const [
    sofa, chair1, coffeeTable, plant1, plant2, calathea,
    pendant, coffeeCart, barStool, boombox, toolChest, jerrycan, shelf, woodTable
  ] = await Promise.all([
    loadPH('Sofa_01'),
    loadPH('mid_century_lounge_chair'),
    loadPH('coffee_table_round_01'),
    loadPH('potted_plant_01'),
    loadPH('potted_plant_02'),
    loadPH('calathea_orbifolia_01'),
    loadPH('modern_ceiling_lamp_01'),
    loadPH('CoffeeCart_01'),
    loadPH('bar_chair_round_01'),
    loadPH('boombox'),
    loadPH('metal_tool_chest'),
    loadPH('metal_jerrycan'),
    loadPH('Shelf_01'),
    loadPH('WoodenTable_01')
  ]);

  // Lounge (Center-North)
  sofa.traverse((o) => {
    if (o.isMesh && o.material && o.material.color) {
      o.material = o.material.clone();
      o.material.color.lerp(new THREE.Color(0xc4582a), 0.62);
    }
  });
  place(sofa, -0.2, 0, -7.35, 0, 1.48, [3.1, 1.4, 0.72]);
  place(coffeeTable, -0.2, 0, -5.85, 0.4, 1.05, [1.45, 1.45, 0.62]);
  const chair2 = chair1.clone(true);
  place(chair1, -1.85, CARPET_H, -4.35, 2.55, 0.92, [1.2, 1.2, 0.65]);
  place(chair2, 1.55, CARPET_H, -4.35, -2.55, 0.92, [1.2, 1.2, 0.65]);

  // Layered Greenery throughout the loft
  place(plant1, -3.45, 0, -7.75, 0.3, 1.45, [0.95, 0.95, 0.62]);
  place(plant1.clone(true), 3.05, 0, -7.75, -0.8, 1.38, [0.95, 0.95, 0.62]);
  place(plant1.clone(true), -5.0, 0, -2.2, 1.4, 1.30, [0.90, 0.90, 0.60]);
  place(plant2, -11.6, 0, 0.8, 0.5, 1.38, [0.85, 0.85, 0.60]);
  place(plant2.clone(true), 4.2, 0, -7.6, 1.1, 1.28, [0.85, 0.85, 0.60]);
  place(plant2.clone(true), 3.5, 0, 3.6, -0.4, 1.32, [0.85, 0.85, 0.60]);
  place(calathea, -11.4, 0, -1.6, 0.2, 0.58, [0.65, 0.65, 0.55]);
  place(calathea.clone(true), -4.1, 0, 1.2, 1.8, 0.55, [0.65, 0.65, 0.55]);

  // South Side Taco & Espresso Bar
  place(coffeeCart, 0.6, 0, 6.45, Math.PI, 1.05, [2.1, 1.2, 0.68]);
  place(barStool, -0.2, 0, 4.95, 0, 1.0, [0.65, 0.65, 0.55]);
  place(barStool.clone(true), 0.6, 0, 4.95, 0.5, 1.0, [0.65, 0.65, 0.55]);
  place(barStool.clone(true), 1.4, 0, 4.95, -0.4, 1.0, [0.65, 0.65, 0.55]);

  // Beat Lab
  place(woodTable, -8.8, 0, 5.2, 0, [1.45, 1.38, 1.38], [2.6, 1.3, 0.68]);
  place(boombox, -6.7, 0.76, 5.25, -0.35, 0.78);
  place(shelf, -11.2, 0, 8.45, Math.PI, 1.05, [1.4, 0.7, 0.62]);
  { const c = shelf.clone(true); c.rotation.set(0, Math.PI, 0); place(c, -6.5, 0, 8.45, Math.PI, 1.05, [1.4, 0.7, 0.62]); c.rotation.set(0, Math.PI, 0); }

  // Lowrider Garage Bay Props
  place(toolChest, 11.4, 0, -6.0, -Math.PI / 2, 1.35, [1.4, 0.9, 0.68]);
  place(toolChest.clone(true), 11.4, 0, 5.9, -Math.PI / 2, 1.35, [1.4, 0.9, 0.68]);
  place(jerrycan, 11.3, 0, -4.6, 0.4, 1.15, [0.55, 0.55, 0.55]);
  place(jerrycan.clone(true), 11.5, 0, -4.2, -0.5, 1.15, [0.55, 0.55, 0.55]);
  { const c = shelf.clone(true); c.rotation.set(0, Math.PI, 0); place(c, 8.5, 0, 8.45, Math.PI, 1.05, [1.4, 0.7, 0.62]); c.rotation.set(0, Math.PI, 0); }

  // 7b. v5 BREW-LEVEL FURNITURE & STUDIO DENSITY (13 NEW CC0 Poly Haven GLBs + Vinyl Crates!)
  const [
    sofa2, execChair, loungeArm, ottoman, credenza, displayShelf,
    steelShelf, deskLamp, pipeLamp, smallPlant, anthurium, sideTable, cassetteDeck, ornateColModel
  ] = await Promise.all([
    loadPH('sofa_03'),
    loadPH('modern_arm_chair_01'),
    loadPH('ArmChair_01'),
    loadPH('Ottoman_01'),
    loadPH('modern_wooden_cabinet'),
    loadPH('wooden_display_shelves_01'),
    loadPH('steel_frame_shelves_01'),
    loadPH('desk_lamp_arm_01'),
    loadPH('industrial_pipe_lamp'),
    loadPH('potted_plant_04'),
    loadPH('anthurium_botany_01'),
    loadPH('side_table_01'),
    loadPH('cassette_player'),
    loadPH('column_ornate')
  ]);

  // 6 Smooth-Shaded 24-Flute SoHo Cast-Iron Columns (matching Brew Office!)
  const ornateColCoords = [[-6.0, 3.0], [-6.0, -3.0], [1.0, 3.0], [1.0, -3.0], [5.0, 3.5], [5.0, -3.5]];
  const ornateCols = [];
  for (const [cx, cz] of ornateColCoords) {
    const col = ornateColModel.clone(true);
    place(col, cx, 0, cz, 0, 1.0, [0.95, 0.95, 0.78]);
    ornateCols.push(col);
  }

  {
    const sb = new THREE.Box3().setFromObject(steelShelf);
    const sh = sb.max.y - sb.min.y;
    if (sh > 0.01) steelShelf.scale.setScalar(2.05 / sh);
  }

  // Lounge Conversation Pit Expansion (on carpet_lounge, y = CARPET_H)
  place(sofa2, -2.95, CARPET_H, -5.75, Math.PI / 2, 0.92, [1.2, 2.5, 0.65]);
  place(loungeArm, 2.45, CARPET_H, -5.65, -Math.PI * 0.65, 1.02, [1.0, 1.0, 0.62]);
  place(ottoman, 1.15, CARPET_H, -5.05, 0.35, 0.92, [0.85, 0.85, 0.55]);
  place(sideTable, 1.65, CARPET_H, -7.35, 0, 1.05, [0.65, 0.65, 0.52]);

  // Broadcast Booth Executive Studio Chairs (behind Mimi & Lola on carpet_booth) + Bookcase
  const boothChairMimi = execChair.clone(true);
  const boothChairLola = execChair.clone(true);
  place(boothChairMimi, -9.55, CARPET_H, -6.38, 0, 0.95, [0.85, 0.85, 0.58]);
  place(boothChairLola, -8.05, CARPET_H, -6.38, 0, 0.95, [0.85, 0.85, 0.58]);
  const boothShelf = displayShelf.clone(true);
  place(boothShelf, -11.35, CARPET_H, -5.55, Math.PI / 2, 1.05, [0.6, 1.2, 0.58]);

  // Beat Lab Producer Chair, Industrial Steel Rack, Wooden Record Shelf & Vinyl Crates
  const beatChair = execChair.clone(true);
  place(beatChair, -8.8, CARPET_H, 3.85, Math.PI, 0.96, [0.85, 0.85, 0.58]);
  place(steelShelf, -11.75, 0, 5.15, Math.PI / 2, steelShelf.scale.x, [0.7, 1.2, 0.60]);
  place(displayShelf, -4.35, 0, 8.35, Math.PI, 1.12, [1.2, 0.55, 0.58]);
  const crate1 = createVinylCrate();
  place(crate1, -6.25, CARPET_H, 5.15, 0.18, 1.0, [0.5, 0.5, 0.45]);
  const crate2 = createVinylCrate();
  place(crate2, -11.15, CARPET_H, 6.25, -0.25, 1.0, [0.5, 0.5, 0.45]);

  // South-East Credenza / Sideboard + Retro Cassette Deck + Pipe Lamp + Plants
  place(credenza, 3.15, 0, 8.20, Math.PI, 1.05, [2.5, 0.8, 0.65]);
  const anthurium1 = anthurium;
  const anthurium2 = anthurium.clone(true);
  place(anthurium1, 3.85, 0, -5.25, 0.4, 1.05, [0.95, 0.95, 0.55]);
  place(anthurium2, -11.65, 0, 2.35, -0.6, 1.0, [0.95, 0.95, 0.55]);

  // Tabletop Props (grounded to exact parent surface top in Section 9b!)
  const credenzaLamp = pipeLamp.clone(true);
  const sideTableLamp = pipeLamp.clone(true);
  const boothDeskLamp = deskLamp.clone(true);
  const beatDeskLamp = deskLamp.clone(true);
  const plantLoungeTable = smallPlant.clone(true);
  const plantCredenza = smallPlant.clone(true);
  const plantIsland = smallPlant.clone(true);
  place(credenzaLamp, 2.35, 0.72, 8.15, 0.4, 1.05);
  place(sideTableLamp, 1.65, 0.50, -7.35, -0.5, 1.05);
  place(cassetteDeck, 3.25, 0.72, 8.18, Math.PI + 0.08, 1.25);
  place(plantCredenza, 3.95, 0.72, 8.18, 0.2, 1.25);
  place(plantLoungeTable, -0.20, 0.48, -5.85, 0.6, 1.35);
  place(plantIsland, -2.55, 0.78, 0.92, -0.3, 1.15);
  place(boothDeskLamp, -10.0, 0.80, -5.05, 0.65, 0.85);
  place(beatDeskLamp, -7.65, 0.80, 5.15, -2.4, 0.85);

  const credLampGlow = new THREE.PointLight(0xffbc70, 3.5, 4.5, 1.8);
  credLampGlow.position.set(2.35, 1.25, 8.0);
  scene.add(credLampGlow);
  const sideLampGlow = new THREE.PointLight(0xffbc70, 3.2, 4.2, 1.8);
  sideLampGlow.position.set(1.65, 1.05, -7.25);
  scene.add(sideLampGlow);

  // Hanging Industrial Pendant Lamps (including over the new Producer Island!)
  const lampCoords = [
    [-9.5, 4.25, -4.95], [-8.1, 4.25, -4.95],
    [-2.5, 4.18, 0.9],   [-0.7, 4.18, 0.9],
    [-1.4, 4.25, -5.85], [1.0, 4.25, -5.85],
    [-8.8, 4.25, 5.2],   [0.6, 4.25, 6.1],
    [8.8, 4.25, -1.6],   [8.8, 4.25, 1.6]
  ];
  for (const [lx, ly, lz] of lampCoords) {
    place(pendant.clone(true), lx, ly, lz, 0, 1.0);
  }

  // 8. LOAD DIZZY'S REAL CHEVY IMPALA LOWRIDER (lowrider.glb) WITH LIVE HYDRAULICS & GROUNDED CONTACT SHADOW!
  const lowriderRoot = new THREE.Group();
  scene.add(lowriderRoot);

  const lowriderBodyGroup = new THREE.Group();
  const lowriderWheelGroup = new THREE.Group();
  lowriderRoot.add(lowriderWheelGroup);
  lowriderRoot.add(lowriderBodyGroup);

  const carGltf = await gltfLoader.loadAsync('assets/models/lowrider.glb');
  const carScene = carGltf.scene;
  carScene.updateMatrixWorld(true);

  const wheelRegex = /rim|tier|wheel|whitewall/i;
  const wheelMeshes = [];
  const bodyMeshes = [];

  carScene.traverse((o) => {
    if (/plant_pot/i.test(o.name || '')) { o.visible = false; return; }
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.userData.interact = 'lowrider';
    interactables.push(o);

    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      const mn = (m.name || '').toLowerCase();
      if (mn.includes('chrome') || mn.includes('gold')) {
        m.metalness = 0.96;
        m.roughness = 0.10;
        m.envMapIntensity = 1.65;
      } else if (mn.includes('glass')) {
        m.roughness = 0.08;
        m.envMapIntensity = 1.4;
      } else if (mn.includes('aventador') || mn.includes('pintura') || mn.includes('f blue') || mn.includes('mat.1')) {
        m.roughness = Math.min(m.roughness ?? 0.25, 0.16);
        m.metalness = Math.max(m.metalness ?? 0.35, 0.48);
        m.envMapIntensity = 1.55;
      }
      m.needsUpdate = true;
    }

    let isWheel = false;
    let cur = o;
    while (cur) {
      if (wheelRegex.test(cur.name || '')) { isWheel = true; break; }
      cur = cur.parent;
    }
    if (isWheel) wheelMeshes.push(o);
    else bodyMeshes.push(o);
  });

  for (const m of wheelMeshes) lowriderWheelGroup.attach(m);
  for (const m of bodyMeshes) lowriderBodyGroup.attach(m);
  lowriderRoot.position.set(8.85, 0, 0.2);
  lowriderRoot.rotation.y = Math.PI * 0.64;

  // Tailored dark contact shadow decal right underneath Dizzy's '64 Impala so it sits 100% planted on the concrete!
  addContactShadow(8.85, 0.2, 5.8, 2.55, 0.94, Math.PI * 0.64);
  bump('Parked Dizzy’s ’64 Chevy Impala…');

  // 9. LOAD REAL AMBER HIGH-POLY HOSTS: MIMI (British host) & LOLA (Black co-host)
  const hostGroups = {};
  const animatedHosts = [];
  try {
    const [mimiGltf, lolaGltf] = await Promise.all([
      gltfLoader.loadAsync('assets/models/mimi.glb'),
      gltfLoader.loadAsync('assets/models/lola.glb')
    ]);

    // v4: real Amber (CC4 high-poly) hosts, statically posed in a relaxed standing broadcast pose.
    function spawnRealisticHost(key, pos, isMimi) {
      const outer = new THREE.Group();
      const model = (isMimi ? mimiGltf : lolaGltf).scene;
      outer.add(model);
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.frustumCulled = false;
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.interact = key;
        interactables.push(o);
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m) continue;
          m.metalness = 0.0;
          if (/skin/i.test(m.name)) m.roughness = 0.62;
          if (/hair|brow|scalp/i.test(m.name)) { m.roughness = 0.55; m.alphaTest = 0.35; m.transparent = false; m.depthWrite = true; m.side = THREE.DoubleSide; }
          else if (m.transparent && /eyelash/i.test(m.name)) { m.alphaTest = 0.3; m.transparent = false; }
          else if (/cornea|tearline|occlusion/i.test(m.name)) { m.visible = !/occlusion|tearline/i.test(m.name); }
          if (/leather/i.test(m.name)) { m.roughness = 0.42; }
          // drop unused vertex colors that can tint CC exports
          if (o.geometry.attributes.color) o.geometry.deleteAttribute('color');
          m.vertexColors = false;
          m.needsUpdate = true;
        }
      });
      model.traverse(o => { if (o.isMesh && /EyeOcclusion|TearLine/i.test(o.name)) o.visible = false; });

      outer.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const rawH = Math.max(0.5, box.max.y - box.min.y);
      const sc = 1.68 / rawH;
      model.scale.setScalar(sc);
      outer.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(model);
      const c = box2.getCenter(new THREE.Vector3());
      model.position.x -= c.x; model.position.z -= c.z; model.position.y -= box2.min.y;

      outer.position.copy(pos);
      outer.rotation.y = isMimi ? 0.14 : -0.14;
      scene.add(outer);
      addContactShadow(pos.x, pos.z, 0.72, 0.72, 0.60);
      hostGroups[key] = outer;
    }

    spawnRealisticHost('mimi', HOSTS.mimi.pos, true);
    spawnRealisticHost('lola', HOSTS.lola.pos, false);
  } catch (e) {
    console.warn('Host load error:', e);
  }
  bump('Mimi & Lola live in the Broadcast Booth…');

  // ==========================================================
  // 9b. v4 GROUNDING PASS — zero floaters, verified via window.__stationAuditProps
  // ==========================================================
  scene.updateMatrixWorld(true);
  const topOf = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).max.y; };
  const bottomOf = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).min.y; };

  // Floor-standing furniture & props
  const floorItems = [
    ['Broadcast Booth desk', consoleObj],
    ['Lounge sofa', sofa], ['Lounge coffee table', coffeeTable],
    ['Espresso cart', coffeeCart], ['Bar stool 1', barStool],
    ['Beat Lab walnut desk', woodTable],
    ['Shelf Beat Lab left', shelf],
    ['Tool chest 1', toolChest], ['Jerrycan 1', jerrycan],
    ['Producer Island', scene.children.find(c => c.isGroup && Math.abs(c.position.x + 1.6) < 1e-3 && Math.abs(c.position.z - 0.9) < 1e-3 && c.children.length > 10)],
    ["'64 Impala", lowriderRoot],
    ['Mimi', hostGroups.mimi], ['Lola', hostGroups.lola],
  ];
  // Every Poly Haven placement that stands on the floor (skip hanging pendants & the boombox handled below)
  for (const c of scene.children) {
    if (floorItems.some(([, o]) => o === c)) continue;
    if (!c.name && c.type !== 'Group' && c.type !== 'Scene') continue;
  }
  const named = new Map();
  const tagByPos = [
    ['Lounge armchair L', -1.85, -4.35], ['Lounge armchair R', 1.55, -4.35],
    ['Plant lounge L', -3.45, -7.75], ['Plant lounge R', 3.05, -7.75], ['Plant mid', -5.0, -2.2],
    ['Plant west window', -11.6, 0.8], ['Plant garage back', 4.2, -7.6], ['Plant garage front', 3.5, 3.6],
    ['Calathea west', -11.4, -1.6], ['Calathea island', -4.1, 1.2],
    ['Bar stool 2', 0.6, 4.95], ['Bar stool 3', 1.4, 4.95],
    ['Shelf Beat Lab right', -6.5, 8.45], ['Shelf garage', 8.5, 8.45],
    ['Tool chest 2', 11.4, 5.9], ['Jerrycan 2', 11.5, -4.2],
  ];
  for (const [nm, x, z] of tagByPos) {
    const c = scene.children.find(o => (o.type === 'Group') && Math.abs(o.position.x - x) < 1e-3 && Math.abs(o.position.z - z) < 1e-3 && o.position.y < 3);
    if (c) floorItems.push([nm, c]);
  }
  for (const [nm, o] of floorItems) {
    if (!o) continue;
    groundToY(o, 0);
    audit(nm, o, 'floor');
  }

  // Garage extras: spare wheel + oil cans (children of one group)
  const extras = scene.children.find(c => c.isGroup && c.children.some(ch => ch.isGroup && Math.abs(ch.position.x - 11.65) < 1e-3));
  if (extras) {
    for (const ch of extras.children) {
      if (bottomOf(ch) > 0.5) continue; // espresso-cart top items (basket, tacos) are not floor props
      groundToY(ch, 0);
      audit(ch.isGroup ? 'Garage spare wheel' : 'Garage oil can', ch, 'floor');
    }
  }

  // Beat Lab boombox was floating beside the desk at desk height -> stand it on the floor next to the desk
  groundToY(boombox, 0);
  audit('Beat Lab boombox', boombox, 'floor');

  // Booth monitors were hovering above the console -> sit them on the console desktop with a short stand foot
  if (consoleObj) {
    const consoleTop = topOf(consoleObj);
    // console desktop surface is the Desk_Top (0.79 local); use the desk top rather than mic tops
    let deskTopY = consoleTop;
    consoleObj.traverse(o => { if (o.name === 'Desk_Top') deskTopY = topOf(o); });
    for (const mon of boothMonitors) {
      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.02, 20),
        new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.36, metalness: 0.82 })
      );
      const neck = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 1, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.36, metalness: 0.82 })
      );
      foot.position.set(mon.position.x, deskTopY + 0.01, mon.position.z - 0.03);
      scene.add(foot);
      mon.userData.standFoot = foot;
      mon.userData.standNeck = neck;
      mon.userData.deskTopY = deskTopY;
      scene.add(neck);
      // drop monitor so it rests on a short neck above the foot
      const mb = new THREE.Box3().setFromObject(mon);
      const monBottom = mb.min.y;
      const desiredBottom = deskTopY + 0.12;
      mon.position.y += desiredBottom - monBottom;
      mon.updateMatrixWorld(true);
      const nb = desiredBottom - (deskTopY + 0.02);
      neck.scale.y = Math.max(0.01, nb);
      neck.position.set(mon.position.x, deskTopY + 0.02 + nb / 2, mon.position.z - 0.03);
      audit('Booth monitor stand', foot, 'tabletop', { top: deskTopY });
    }
  }

  // Tabletop items on the Beat Lab walnut desk
  const beatTop = topOf(woodTable);
  if (beatLabObj) {
    beatLabObj.traverse((c) => { if (/^(MPC_|Mon_)/i.test(c.name || '')) c.visible = false; });
    // ground only the visible turntables: compute box from visible meshes
    const visBox = () => {
      const b = new THREE.Box3();
      beatLabObj.updateMatrixWorld(true);
      beatLabObj.traverse(c => { if (c.isMesh && c.visible && !/^MPC_|^Mon_/i.test(c.name || '')) b.expandByObject(c); });
      return b;
    };
    let vb = visBox();
    if (!vb.isEmpty()) { beatLabObj.position.y += beatTop - vb.min.y; beatLabObj.updateMatrixWorld(true); }
    audit('Beat Lab turntables', beatLabObj, 'tabletop', { top: beatTop, visibleOnly: true });
  }
  for (const [nm, o] of beatLabTabletop) {
    groundToY(o, beatTop);
    audit(nm, o, 'tabletop', { top: beatTop });
  }

  // Producer Island tabletop items + espresso cart top items
  const island = floorItems.find(([nm]) => nm === 'Producer Island')?.[1];
  if (island) {
    let islandTop = topOf(island);
    island.traverse(o => { if (o.isMesh && o.geometry?.type === 'BoxGeometry' && Math.abs(o.position.y - 0.75) < 1e-3) islandTop = topOf(o); });
    island.children.forEach((ch, i) => {
      if (ch.isGroup && ch.children.some(c => c.geometry?.type === 'CylinderGeometry' && Math.abs(c.position.y - 0.05) < 1e-3)) {
        groundToY(ch, 0); audit('Producer swivel chair ' + i, ch, 'floor'); return;
      }
      if (ch.isMesh && Math.abs(ch.position.y - 0.75) < 1e-3 && ch.geometry?.type === 'BoxGeometry') return; // tabletop slab
      if (ch.isMesh && ch.position.y < 0.72) return; // legs / rail
      if (ch.isMesh && ch.position.y > 0.9) return; // lamp stem / shade sit on the lamp base
      audit('Producer Island item ' + i, ch, 'tabletop', { top: islandTop, stacked: true });
    });
  }
  const cartTop = topOf(coffeeCart);
  const extras2 = extras;
  if (extras2) {
    extras2.children.forEach((ch) => {
      if (ch.position.y > 0.5) {
        // items on the cart's lower shelf rest on that shelf (~0.9), not the counter top
        const b = bottomOf(ch);
        if (b < cartTop - 0.3) audit('Espresso cart lower-shelf item', ch, 'tabletop', { top: b });
        else audit('Espresso cart top item', ch, 'tabletop', { top: cartTop, stacked: true });
      }
    });
  }

  // v5 Grounding: items resting on plush carpets (y = CARPET_H = 0.014) & bare floor (y = 0)
  const carpetFloorItems = [
    ['Broadcast Booth desk', consoleObj],
    ['Mimi', hostGroups.mimi], ['Lola', hostGroups.lola],
    ['Booth chair Mimi', boothChairMimi], ['Booth chair Lola', boothChairLola],
    ['Booth display shelf', boothShelf],
    ['Lounge sofa', sofa], ['Lounge sofa 2', sofa2], ['Lounge coffee table', coffeeTable],
    ['Lounge armchair L', chair1], ['Lounge armchair R', chair2],
    ['Lounge armchair new', loungeArm], ['Lounge ottoman', ottoman], ['Lounge side table', sideTable],
    ['Beat Lab walnut desk', woodTable], ['Beat Lab producer chair', beatChair],
    ['Beat Lab boombox', boombox], ['Vinyl crate 1', crate1], ['Vinyl crate 2', crate2],
  ];
  for (const [nm, o] of carpetFloorItems) {
    if (!o) continue;
    groundToY(o, CARPET_H);
    const existing = auditProps.find(a => a.obj === o);
    if (existing) { existing.top = CARPET_H; existing.kind = 'carpet'; }
    else audit(nm, o, 'carpet', { top: CARPET_H });
  }
  const v5BareFloorItems = [
    ['South credenza', credenza],
    ['Beat Lab steel rack', steelShelf],
    ['South vinyl display shelf', displayShelf],
    ['Anthurium lounge', anthurium1],
    ['Anthurium west', anthurium2],
    ...ornateCols.map((c, i) => ['Ornate column ' + (i + 1), c]),
  ];
  for (const [nm, o] of v5BareFloorItems) {
    if (!o) continue;
    groundToY(o, 0);
    audit(nm, o, 'floor');
  }

  const beatTopV5 = topOf(woodTable);
  if (beatLabObj) {
    const vb = new THREE.Box3();
    beatLabObj.updateMatrixWorld(true);
    beatLabObj.traverse(c => { if (c.isMesh && c.visible && !/^MPC_|^Mon_/i.test(c.name || '')) vb.expandByObject(c); });
    if (!vb.isEmpty()) { beatLabObj.position.y += beatTopV5 - vb.min.y; beatLabObj.updateMatrixWorld(true); }
    const ex = auditProps.find(a => a.obj === beatLabObj);
    if (ex) ex.top = beatTopV5;
  }
  for (const [, o] of beatLabTabletop) {
    groundToY(o, beatTopV5);
    const ex = auditProps.find(a => a.obj === o);
    if (ex) ex.top = beatTopV5;
  }
  groundToY(beatDeskLamp, beatTopV5);
  audit('Beat Lab desk lamp', beatDeskLamp, 'tabletop', { top: beatTopV5 });

  if (consoleObj) {
    let deskTopV5 = topOf(consoleObj);
    consoleObj.traverse(o => { if (o.name === 'Desk_Top') deskTopV5 = topOf(o); });
    for (const mon of boothMonitors) {
      if (mon.userData.standFoot) {
        const delta = deskTopV5 - (mon.userData.deskTopY ?? deskTopV5);
        mon.position.y += delta;
        mon.userData.standFoot.position.y += delta;
        mon.userData.standNeck.position.y += delta;
        mon.userData.deskTopY = deskTopV5;
        const ex = auditProps.find(a => a.obj === mon.userData.standFoot);
        if (ex) ex.top = deskTopV5;
      }
    }
    groundToY(boothDeskLamp, deskTopV5);
    audit('Booth desk lamp', boothDeskLamp, 'tabletop', { top: deskTopV5 });
  }

  const credTop = topOf(credenza);
  groundToY(credenzaLamp, credTop); audit('Credenza pipe lamp', credenzaLamp, 'tabletop', { top: credTop });
  groundToY(cassetteDeck, credTop); audit('Credenza cassette deck', cassetteDeck, 'tabletop', { top: credTop });
  groundToY(plantCredenza, credTop); audit('Credenza potted plant', plantCredenza, 'tabletop', { top: credTop });

  const sideTop = topOf(sideTable);
  groundToY(sideTableLamp, sideTop); audit('Lounge side table lamp', sideTableLamp, 'tabletop', { top: sideTop });

  const coffeeTop = topOf(coffeeTable);
  groundToY(plantLoungeTable, coffeeTop); audit('Lounge coffee table plant', plantLoungeTable, 'tabletop', { top: coffeeTop });

  if (island) {
    let islandTopV5 = topOf(island);
    island.traverse(o => { if (o.isMesh && o.geometry?.type === 'BoxGeometry' && Math.abs(o.position.y - 0.75) < 1e-3) islandTopV5 = topOf(o); });
    groundToY(plantIsland, islandTopV5); audit('Producer Island plant', plantIsland, 'tabletop', { top: islandTopV5 });
  }

  window.__stationAuditProps = auditProps;
  window.__stationGroundToY = groundToY;

  // 10. Cinematic Lighting Modes (Default = Golden Hour!)
  const LIGHTING_MODES = [
    {
      name: 'Golden Hour',
      bg: 0xdca97a, fog: 0xd4a984, fogDensity: 0.0052, exposure: 1.06, envInt: 0.48,
      sunColor: 0xffb260, sunInt: 4.7, sunPos: [-24, 10.2, -13],
      hemiSky: 0xffdfba, hemiGnd: 0x3b281c, hemiInt: 0.44,
      fillColor: 0x8fb8eb, fillInt: 0.24,
      interiorBoost: 1.15, skyTint: 0xfff2e0
    },
    {
      name: 'Daylight',
      bg: 0xcfe2f5, fog: 0xdad6ce, fogDensity: 0.0045, exposure: 1.12, envInt: 0.62,
      sunColor: 0xfff0d4, sunInt: 4.1, sunPos: [-20, 15.5, -14],
      hemiSky: 0xe6f2ff, hemiGnd: 0x6a5540, hemiInt: 0.58,
      fillColor: 0xc2daf8, fillInt: 0.34,
      interiorBoost: 0.85, skyTint: 0xffffff
    },
    {
      name: 'Late Night',
      bg: 0x0b101b, fog: 0x0d121d, fogDensity: 0.011, exposure: 0.96, envInt: 0.26,
      sunColor: 0x5c82c4, sunInt: 1.15, sunPos: [-16, 13, -12],
      hemiSky: 0x243454, hemiGnd: 0x1a120d, hemiInt: 0.30,
      fillColor: 0x3a4e7a, fillInt: 0.18,
      interiorBoost: 2.15, skyTint: 0x2a354e
    }
  ];

  let modeIdx = 0;
  function applyLighting(idx) {
    modeIdx = ((idx % LIGHTING_MODES.length) + LIGHTING_MODES.length) % LIGHTING_MODES.length;
    const m = LIGHTING_MODES[modeIdx];
    scene.background = new THREE.Color(m.bg);
    scene.fog = new THREE.FogExp2(m.fog, m.fogDensity);
    renderer.toneMappingExposure = m.exposure;
    scene.environmentIntensity = m.envInt;
    sun.color.setHex(m.sunColor);
    sun.intensity = m.sunInt;
    sun.position.set(...m.sunPos);
    hemi.color.setHex(m.hemiSky);
    hemi.groundColor.setHex(m.hemiGnd);
    hemi.intensity = m.hemiInt;
    fillLight.color.setHex(m.fillColor);
    fillLight.intensity = m.fillInt;
    exterior.skyMat.color.setHex(m.skyTint);
    garageSpot.intensity = 24 * m.interiorBoost;
    boothLight.intensity = 10 * m.interiorBoost;
    islandLight.intensity = 11 * m.interiorBoost;
    loungeLight.intensity = 10 * m.interiorBoost;
    beatLight.intensity = 9 * m.interiorBoost;
    return m.name;
  }
  applyLighting(0);

  let hydroMode = 'idle';
  let hydroTimer = 0;
  function setHydraulics(mode) {
    hydroMode = mode;
    hydroTimer = 0;
  }

  let screenTimer = 0;
  function update(dt, elapsed, vuLevel, nowPlaying) {
    // Natural radio-host breathing, head turns & subtle hand gestures on Mixamo bones
    for (const h of animatedHosts) {
      const t = elapsed + h.phase;
      const spine = h.bones._spine;
      const head = h.bones._head;
      const rFore = h.bones._rFore;
      const lFore = h.bones._lFore;
      if (spine) spine.rotation.x = Math.sin(t * 1.45) * 0.025;
      if (head) {
        head.rotation.y = Math.sin(t * 0.65) * 0.16;
        head.rotation.x = Math.sin(t * 0.95) * 0.05;
      }
      if (rFore) rFore.rotation.x = 0.32 + Math.sin(t * 1.8) * 0.08 * (0.5 + vuLevel);
      if (lFore) lFore.rotation.x = 0.28 + Math.cos(t * 1.5) * 0.06;
    }

    for (const tt of turntables) tt.rotation.y += dt * 1.9;
    const wPulse = 1 + Math.min(0.14, vuLevel * 0.16);
    for (const wf of krkWoofers) wf.scale.set(1, 1, wPulse);
    onAir.faceMat.emissiveIntensity = 1.65 + Math.sin(elapsed * 2.6) * 0.28 + vuLevel * 0.55;

    hydroTimer += dt;
    let targetY = 0, targetPitch = 0, targetRoll = 0;
    if (hydroMode === 'front') {
      const hop = Math.max(0, Math.sin(hydroTimer * 7.5)) * 0.34;
      targetY = hop * 0.55;
      targetPitch = -hop * 0.22;
      if (hydroTimer > 5.0) hydroMode = 'idle';
    } else if (hydroMode === 'three') {
      targetY = 0.14 + Math.sin(hydroTimer * 3.0) * 0.03;
      targetPitch = -0.075;
      targetRoll = 0.095;
    } else if (hydroMode === 'bounce') {
      const b = Math.abs(Math.sin(hydroTimer * 6.5));
      targetY = b * 0.32;
      targetPitch = Math.sin(hydroTimer * 6.5) * 0.08;
      targetRoll = Math.cos(hydroTimer * 3.25) * 0.05;
    } else if (hydroMode === 'slam') {
      targetY = -0.075;
      targetPitch = 0.0;
      targetRoll = 0.0;
    }
    const k = Math.min(1, dt * 11);
    lowriderBodyGroup.position.y += (targetY - lowriderBodyGroup.position.y) * k;
    lowriderBodyGroup.rotation.z += (targetPitch - lowriderBodyGroup.rotation.z) * k;
    lowriderBodyGroup.rotation.x += (targetRoll - lowriderBodyGroup.rotation.x) * k;

    screenTimer += dt;
    if (screenTimer > 0.08) {
      screenTimer = 0;
      liveScreen.draw(nowPlaying?.title, nowPlaying?.artist, vuLevel, nowPlaying?.listeners);
    }
  }

  return {
    interactables,
    applyLighting,
    nextLighting: () => applyLighting(modeIdx + 1),
    setHydraulics,
    update,
    hostGroups
  };
}
