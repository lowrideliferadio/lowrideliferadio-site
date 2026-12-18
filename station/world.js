import * as THREE from 'three';
import { GLTFLoader } from '../office/vendor/GLTFLoader.js';
import { MeshoptDecoder } from '../office/vendor/meshopt_decoder.module.js';
import * as SkeletonUtils from '../office/vendor/SkeletonUtils.js';
import { DRACOLoader } from './vendor/DRACOLoader.js';
import { RGBELoader } from './vendor/RGBELoader.js';

export const BOUNDS = { minX: -12.1, maxX: 12.1, minZ: -8.1, maxZ: 8.1 };

export const ZONES = {
  overview: { label: 'Loft Overview', pos: [-0.8, 1.72, 6.2], yaw: 0.08, pitch: -0.05 },
  booth:    { label: 'Broadcast Booth', pos: [-8.8, 1.65, -2.95], yaw: 0.0, pitch: -0.06 },
  beatlab:  { label: 'Beat Lab', pos: [-6.2, 1.68, 3.0], yaw: 2.35, pitch: -0.14 },
  lounge:   { label: 'Lounge & Taco Bar', pos: [-0.2, 1.68, -2.5], yaw: 0.0, pitch: -0.05 },
  garage:   { label: 'Lowrider Garage', pos: [4.4, 1.62, 2.6], yaw: -1.05, pitch: -0.12 },
};

export const HOSTS = {
  mimi: {
    name: 'Mimi',
    role: 'British Host · South Side Austin',
    avatar: 'M',
    pos: new THREE.Vector3(-9.55, 0, -5.85),
    lines: [
      "Welcome to the sunlit South Side Austin loft! Tap LIVE up top to hear what's spinning right now.",
      "Have you seen the '64 Impala parked over in the Garage Bay? Hit Hydraulics and watch those 13-inch wires bounce.",
      "Walk over to the Beat Lab and tap the MPC — all 16 pads are wired straight to the studio monitors.",
      "South Side Austin, 24/7 — grab a breakfast taco at the espresso bar and make yourself at home."
    ]
  },
  lola: {
    name: 'Lola',
    role: 'Co-Host · South Side Austin',
    avatar: 'L',
    pos: new THREE.Vector3(-8.05, 0, -5.85),
    lines: [
      "South Side Austin in the building! You're live inside the Lowride Life Radio broadcast booth.",
      "Use the thumb joystick on your phone or WASD on desktop to cruise around the whole loft.",
      "Check out the walnut slat lounge behind us — best daylight in South Austin.",
      "Tap the Floor Plan button anytime if you want to jump straight to the Lowrider Bay or Beat Lab."
    ]
  }
};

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

function createAustinSkyBackdrop() {
  const group = new THREE.Group();
  const tex = makeCanvasTex(2048, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5a9be6');
    g.addColorStop(0.45, '#9ecaf7');
    g.addColorStop(0.72, '#f8e6cb');
    g.addColorStop(1.0, '#d8c2a6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255, 252, 246, 0.55)';
    for (let i = 0; i < 18; i++) {
      const cx = (i * 137) % w;
      const cy = 90 + (i % 4) * 38;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90 + (i % 3) * 45, 22 + (i % 2) * 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#8b99ab';
    for (let x = 0; x < w; x += 28) {
      const bh = 28 + Math.abs(Math.sin(x * 0.017) * 58) + (x % 140 < 40 ? 45 : 0);
      ctx.fillRect(x, h * 0.76 - bh, 24, bh + 120);
    }
    ctx.fillStyle = '#6c7a8c';
    for (let x = 12; x < w; x += 42) {
      const bh = 18 + Math.abs(Math.cos(x * 0.023) * 36);
      ctx.fillRect(x, h * 0.78 - bh, 32, bh + 120);
    }
    ctx.fillStyle = '#5c7257';
    for (let x = 0; x < w; x += 22) {
      ctx.beginPath();
      ctx.arc(x, h * 0.80, 18 + (x % 11), 0, Math.PI * 2);
      ctx.fill();
    }
  });
  tex.wrapS = THREE.RepeatWrapping;

  const cyl = new THREE.Mesh(
    new THREE.CylinderGeometry(42, 42, 24, 48, 1, true),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
  cyl.position.y = 6.5;
  group.add(cyl);
  return { group, skyMat: cyl.material };
}

function createBacklitWallSign() {
  const group = new THREE.Group();
  const tex = makeCanvasTex(1024, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(24, 16, 11, 0.52)';
    ctx.beginPath(); ctx.roundRect(64, 34, w - 128, h - 68, 28); ctx.fill();
    ctx.shadowColor = 'rgba(255, 196, 112, 0.95)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 74px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('LOWRIDE LIFE RADIO', w / 2, h * 0.44);
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffd599';
    ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('SOUTH SIDE AUSTIN  ·  LIVE 24/7', w / 2, h * 0.78);
  });
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.15),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  group.add(plane);
  const glow = new THREE.PointLight(0xffb86c, 2.2, 7.5, 1.8);
  glow.position.set(0, 0, 0.45);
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
    emissiveIntensity: 1.6,
    roughness: 0.25
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.26), faceMat);
  face.position.z = 0.074;
  group.add(face);
  group.position.set(-8.8, 3.82, -2.45);
  return { group, faceMat };
}

function createLiveMonitorTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  function draw(title, artist, vu = 0.35) {
    ctx.fillStyle = '#0f1318';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#e84444';
    ctx.fillRect(20, 20, 88, 28);
    ctx.fillStyle = '#fff';
    ctx.font = '800 15px sans-serif';
    ctx.fillText('● ON AIR', 30, 39);
    ctx.fillStyle = '#9aa8b8';
    ctx.font = '600 14px sans-serif';
    ctx.fillText('SOUTH SIDE AUSTIN · STUDIO A', 124, 39);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px sans-serif';
    ctx.fillText((title || 'Lowride Life Radio').slice(0, 30), 20, 96);
    ctx.fillStyle = '#f0a657';
    ctx.font = '600 19px sans-serif';
    ctx.fillText((artist || 'South Side Austin · 24/7').slice(0, 36), 20, 128);

    const bars = 24;
    for (let i = 0; i < bars; i++) {
      const h = Math.max(8, (0.2 + Math.abs(Math.sin(i * 0.7 + performance.now() * 0.006)) * vu) * 84);
      ctx.fillStyle = i > 18 ? '#ef4444' : i > 13 ? '#f59e0b' : '#22c55e';
      ctx.fillRect(20 + i * 19.5, 234 - h, 14, h);
    }
    tex.needsUpdate = true;
  }
  draw('Lowride Life Radio', 'South Side Austin · 24/7', 0.35);
  return { tex, draw };
}

function createWovenRug() {
  const tex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#6f655c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(255,248,238,0.12)' : 'rgba(30,24,20,0.14)';
      ctx.fillRect(0, y, w, 3);
    }
    for (let x = 0; x < w; x += 10) {
      ctx.fillStyle = 'rgba(220,195,165,0.08)';
      ctx.fillRect(x, 0, 2, h);
    }
    ctx.strokeStyle = 'rgba(240, 224, 200, 0.28)';
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, w - 40, h - 40);
  });
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.014, 3.4),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0.0 })
  );
  rug.position.set(-0.2, 0.007, -6.2);
  rug.receiveShadow = true;
  return rug;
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

function createBoothGlassPartitions() {
  const group = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf4ff,
    roughness: 0.06,
    metalness: 0.0,
    transparent: true,
    opacity: 0.19,
    reflectivity: 0.9,
    envMapIntensity: 1.5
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

export async function buildWorld(scene, renderer, onProgress) {
  const texLoader = new THREE.TextureLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('./vendor/draco/');
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  let loadedCount = 0;
  const totalSteps = 18;
  const bump = (label) => {
    loadedCount++;
    onProgress?.(Math.min(1, loadedCount / totalSteps), label);
  };

  // 1. Load HDRI Environment Map
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  try {
    const hdr = await new RGBELoader().loadAsync('assets/hdri/brown_photostudio_02.hdr');
    const envRT = pmrem.fromEquirectangular(hdr);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.78;
    hdr.dispose();
  } catch (e) {
    console.warn('HDRI load fallback:', e);
  }
  pmrem.dispose();
  bump('Loaded studio HDRI lighting…');

  // 2. Bright Sunlit Architectural Lighting Rig
  const hemi = new THREE.HemisphereLight(0xeef6ff, 0xc9a984, 0.95);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4e0, 2.85);
  sun.position.set(-18, 14, -12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 52;
  sun.shadow.camera.left = -17;
  sun.shadow.camera.right = 17;
  sun.shadow.camera.top = 15;
  sun.shadow.camera.bottom = -15;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);

  const fillLight = new THREE.DirectionalLight(0xd9e8ff, 0.72);
  fillLight.position.set(14, 9, 10);
  scene.add(fillLight);

  const garageSpot = new THREE.SpotLight(0xfff5e6, 18, 18, Math.PI * 0.36, 0.65, 1.5);
  garageSpot.position.set(8.6, 4.6, 0.8);
  garageSpot.target.position.set(8.8, 0.5, 0.0);
  scene.add(garageSpot, garageSpot.target);

  const boothLight = new THREE.PointLight(0xfff0d8, 8, 12, 1.6);
  boothLight.position.set(-8.8, 3.4, -5.2);
  scene.add(boothLight);

  const loungeLight = new THREE.PointLight(0xffe6c4, 9, 13, 1.6);
  loungeLight.position.set(-0.2, 3.6, -5.6);
  scene.add(loungeLight);

  const beatLight = new THREE.PointLight(0xffe8cc, 8, 12, 1.6);
  beatLight.position.set(-8.8, 3.5, 5.0);
  scene.add(beatLight);

  // 3. Sky Backdrop & Architectural Details
  const sky = createAustinSkyBackdrop();
  scene.add(sky.group);
  scene.add(createBacklitWallSign());
  const onAir = createOnAirSign();
  scene.add(onAir.group);
  scene.add(createWovenRug());
  scene.add(createGoldRecordWall());
  scene.add(createBoothGlassPartitions());

  // 4. Cycles-baked Lightmap + 2K PBR Texture Sets
  const lightMap = texLoader.load('assets/textures/loft_lightmap.webp');
  lightMap.flipY = false;
  lightMap.colorSpace = THREE.SRGBColorSpace;
  lightMap.channel = 1;

  const pbrWood = loadPBRSet(texLoader, 'herringbone_parquet', 6, 6);
  const pbrBrick = loadPBRSet(texLoader, 'painted_brick', 2, 2);
  const pbrConcrete = loadPBRSet(texLoader, 'concrete_floor_worn_02', 3, 6);

  // Crisp dedicated PBR Herringbone Oak Floor & Garage Concrete Slab overlays
  const woodFloorOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(18.0, 18.0),
    new THREE.MeshStandardMaterial({
      map: pbrWood.map, normalMap: pbrWood.normalMap, normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: pbrWood.roughnessMap, roughness: 0.65, metalness: 0.04
    })
  );
  woodFloorOverlay.rotation.x = -Math.PI / 2;
  woodFloorOverlay.position.set(-4.0, 0.004, 0.0);
  woodFloorOverlay.receiveShadow = true;
  scene.add(woodFloorOverlay);

  const garageFloorOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(8.0, 18.0),
    new THREE.MeshStandardMaterial({
      map: pbrConcrete.map, normalMap: pbrConcrete.normalMap, normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: pbrConcrete.roughnessMap, roughness: 0.82, metalness: 0.05
    })
  );
  garageFloorOverlay.rotation.x = -Math.PI / 2;
  garageFloorOverlay.position.set(9.0, 0.004, 0.0);
  garageFloorOverlay.receiveShadow = true;
  scene.add(garageFloorOverlay);

  // 5. Load Blender Architectural Loft Shell (loft_shell.glb) & apply PBR + Cycles UV2 Lightmap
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
        m.lightMapIntensity = 0.85;
      }
      if (m.name === 'LoftWoodFloor') {
        m.map = pbrWood.map;
        m.normalMap = pbrWood.normalMap;
        m.normalScale = new THREE.Vector2(0.55, 0.55);
        m.roughnessMap = pbrWood.roughnessMap;
        m.color.setHex(0xffffff);
        m.roughness = 0.62;
      } else if (m.name === 'GarageConcrete') {
        m.map = pbrConcrete.map;
        m.normalMap = pbrConcrete.normalMap;
        m.normalScale = new THREE.Vector2(0.6, 0.6);
        m.roughnessMap = pbrConcrete.roughnessMap;
        m.color.setHex(0xf2f0ec);
        m.roughness = 0.80;
      } else if (m.name === 'LoftBrickWall') {
        m.map = pbrBrick.map;
        m.normalMap = pbrBrick.normalMap;
        m.normalScale = new THREE.Vector2(0.75, 0.75);
        m.roughnessMap = pbrBrick.roughnessMap;
        m.color.setHex(0xf5efe6);
        m.roughness = 0.88;
      } else if (m.name === 'CeilingTimberDeck') {
        m.color.setHex(0xc89a6e);
      } else if (m.name === 'CeilingJoistWhite' || m.name === 'LoftColumnWhite') {
        m.color.setHex(0xf3f0ea);
      }
      m.needsUpdate = true;
    }
  });
  scene.add(shellGltf.scene);
  bump('Built sunlit Blender loft architecture…');

  // 6. Load Blender Custom Hero Studio Props (studio_props.glb)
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
  }
  if (beatLabObj) {
    beatLabObj.position.set(-8.8, 0.76, 5.2);
    beatLabObj.rotation.y = Math.PI;
    scene.add(beatLabObj);
    beatLabObj.traverse((c) => {
      if (c.isMesh) { c.userData.interact = 'mpc'; interactables.push(c); }
    });
  }
  const liveScreen = createLiveMonitorTexture();
  for (const mx of [-10.1, -7.5]) {
    const mon = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.40, 0.035),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.7 })
    );
    mon.position.set(mx, 1.18, -4.85);
    mon.rotation.y = mx < -8.8 ? 0.25 : -0.25;
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.34),
      new THREE.MeshBasicMaterial({ map: liveScreen.tex })
    );
    scr.position.z = 0.02;
    mon.add(scr);
    scene.add(mon);
  }
  bump('Wired Broadcast Console & Beat Lab MPC…');

  // 7. Load & Place 14 Real CC0 Poly Haven 3D Models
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

  function place(obj, x, y, z, ry = 0, s = 1) {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    if (Array.isArray(s)) obj.scale.set(s[0], s[1], s[2]);
    else obj.scale.setScalar(s);
    scene.add(obj);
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
      o.material.color.lerp(new THREE.Color(0xc85d2e), 0.55);
    }
  });
  place(sofa, -0.2, 0, -7.35, 0, 1.48);
  place(coffeeTable, -0.2, 0, -5.85, 0.4, 1.05);
  place(chair1, -2.55, 0, -6.1, 0.72, 0.92);
  place(chair1.clone(true), 2.15, 0, -6.1, -0.78, 0.92);
  place(plant1, -3.45, 0, -7.75, 0.3, 1.38);
  place(plant1.clone(true), 3.05, 0, -7.75, -0.8, 1.32);
  place(plant2, -11.6, 0, 0.8, 0.5, 1.35);
  place(plant2.clone(true), 4.2, 0, -7.6, 1.1, 1.25);
  place(calathea, -11.4, 0, -1.6, 0.2, 0.55);

  // South Side Taco & Espresso Bar
  place(coffeeCart, 0.6, 0, 6.45, Math.PI, 1.05);
  place(barStool, -0.2, 0, 4.95, 0, 1.0);
  place(barStool.clone(true), 0.6, 0, 4.95, 0.5, 1.0);
  place(barStool.clone(true), 1.4, 0, 4.95, -0.4, 1.0);

  // Beat Lab
  place(woodTable, -8.8, 0, 5.2, 0, [1.45, 1.38, 1.38]);
  place(boombox, -6.7, 0.76, 5.25, -0.35, 0.78);
  place(shelf, -11.2, 0, 8.45, Math.PI, 1.05);
  place(shelf.clone(true), -6.5, 0, 8.45, Math.PI, 1.05);

  // Lowrider Garage Bay Props
  place(toolChest, 11.4, 0, -6.0, -Math.PI / 2, 1.35);
  place(toolChest.clone(true), 11.4, 0, 5.9, -Math.PI / 2, 1.35);
  place(jerrycan, 11.3, 0, -4.6, 0.4, 1.15);
  place(jerrycan.clone(true), 11.5, 0, -4.2, -0.5, 1.15);
  place(shelf.clone(true), 8.5, 0, 8.45, Math.PI, 1.05);

  // Hanging Industrial Pendant Lamps
  const lampCoords = [
    [-9.5, 4.25, -4.95], [-8.1, 4.25, -4.95],
    [-1.4, 4.25, -5.85], [1.0, 4.25, -5.85],
    [-8.8, 4.25, 5.2], [0.6, 4.25, 6.1],
    [8.8, 4.25, -1.6], [8.8, 4.25, 1.6]
  ];
  for (const [lx, ly, lz] of lampCoords) {
    place(pendant.clone(true), lx, ly, lz, 0, 1.0);
  }

  // 8. LOAD DIZZY'S REAL CHEVY IMPALA LOWRIDER (lowrider.glb) WITH LIVE HYDRAULICS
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
        m.roughness = Math.min(m.roughness ?? 0.3, 0.18);
        m.metalness = Math.max(m.metalness ?? 0.3, 0.45);
        m.envMapIntensity = 1.45;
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
  // Now position the assembled Impala heroically inside the Lowrider Garage Bay!
  lowriderRoot.position.set(8.85, 0, 0.2);
  lowriderRoot.rotation.y = Math.PI * 0.64;
  bump('Parked Dizzy’s ’64 Chevy Impala…');

  // 9. LOAD MIMI & LOLA (Women-Only Rigged Hosts)
  const mixers = [];
  const hostGroups = {};
  try {
    const [animsGltf, womanA, womanB] = await Promise.all([
      gltfLoader.loadAsync('../office/models/anims.glb'),
      gltfLoader.loadAsync('../office/models/womanA.glb'),
      gltfLoader.loadAsync('../office/models/womanB.glb')
    ]);
    const idleClip = animsGltf.animations.find(a => /idle/i.test(a.name)) || animsGltf.animations[0];

    function spawnHost(key, gltf, pos, palette) {
      const outer = new THREE.Group();
      const clone = SkeletonUtils.clone(gltf.scene);
      outer.add(clone);
      let sm = null;
      clone.traverse((o) => { if (o.isSkinnedMesh) sm = o; });
      if (sm) {
        const ex = sm.userData || {};
        const slots = ex.slots || [];
        const colors = (ex.colors || []).map(c => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace));
        const srcGeo = sm.geometry;
        if (srcGeo.attributes._slot && colors.length) {
          const geo = new THREE.BufferGeometry();
          for (const k in srcGeo.attributes) if (k !== 'color') geo.setAttribute(k, srcGeo.attributes[k]);
          geo.setIndex(srcGeo.index);
          const slot = srcGeo.attributes._slot;
          const col = new Float32Array(slot.count * 3);
          const pal = colors.map((c, i) => palette[slots[i]] !== undefined ? new THREE.Color(palette[slots[i]]) : c.clone());
          for (let i = 0; i < slot.count; i++) {
            const c = pal[slot.getX(i)] || pal[0];
            col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
          }
          geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
          sm.geometry = geo;
          sm.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.0 });
        }
        sm.frustumCulled = false;
        sm.castShadow = true;
        sm.userData.interact = key;
        interactables.push(sm);
      }

      // Normalize height using Head bone after first pose update (proven office/js/people.js method)
      const mixer = new THREE.AnimationMixer(clone);
      if (idleClip) {
        const act = mixer.clipAction(idleClip);
        act.time = key === 'mimi' ? 0.0 : 1.4;
        act.play();
        mixer.update(0.02);
        mixers.push(mixer);
      }
      outer.updateMatrixWorld(true);
      let headBone = null;
      clone.traverse((o) => { if (o.isBone && /head/i.test(o.name)) headBone = o; });
      if (headBone) {
        const hv = new THREE.Vector3();
        headBone.getWorldPosition(hv);
        const rawH = Math.max(0.4, hv.y);
        clone.scale.setScalar(1.48 / rawH);
      } else {
        clone.scale.setScalar(0.95);
      }

      const hp = new THREE.Group();
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.014, 10, 20, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.7 })
      );
      band.position.y = 1.56;
      hp.add(band);
      for (const sx of [-0.11, 0.11]) {
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.044, 0.044, 0.032, 16),
          new THREE.MeshStandardMaterial({ color: key === 'mimi' ? 0xd4a246 : 0xc0394d, roughness: 0.3, metalness: 0.75 })
        );
        cup.rotation.z = Math.PI / 2;
        cup.position.set(sx, 1.53, 0);
        hp.add(cup);
      }
      outer.add(hp);

      outer.position.copy(pos);
      outer.rotation.y = 0;
      scene.add(outer);


      hostGroups[key] = outer;
    }

    spawnHost('mimi', womanA, HOSTS.mimi.pos, { Shirt: 0xe6b85c, Pants: 0x1f242c });
    spawnHost('lola', womanB, HOSTS.lola.pos, { Shirt: 0xb8334a, Pants: 0x1c191c });
  } catch (e) {
    console.warn('Hosts load warning:', e);
  }
  bump('Mimi & Lola live in the Booth!');

  // Lighting Mode Switcher (Daylight / Golden Hour / Late Night)
  const LIGHTING_MODES = [
    {
      name: 'Daylight',
      sunColor: 0xfff5e4, sunIntensity: 2.85, sunPos: [-18, 14, -12],
      hemiSky: 0xeef6ff, hemiGround: 0xc9a984, hemiIntensity: 0.95,
      envIntensity: 0.78, exposure: 1.15, skyTint: 0xffffff, interiorBoost: 1.0
    },
    {
      name: 'Golden Hour',
      sunColor: 0xffb268, sunIntensity: 3.1, sunPos: [-22, 6.5, -8],
      hemiSky: 0xffd5b0, hemiGround: 0x9c7250, hemiIntensity: 0.85,
      envIntensity: 0.68, exposure: 1.10, skyTint: 0xffc896, interiorBoost: 1.45
    },
    {
      name: 'Late Night',
      sunColor: 0x7ea2e0, sunIntensity: 0.75, sunPos: [-16, 12, -10],
      hemiSky: 0x4b5c82, hemiGround: 0x3b312a, hemiIntensity: 0.65,
      envIntensity: 0.45, exposure: 1.08, skyTint: 0x2b3654, interiorBoost: 2.4
    }
  ];
  let modeIdx = 0;

  function applyLighting(idx) {
    modeIdx = idx % LIGHTING_MODES.length;
    const m = LIGHTING_MODES[modeIdx];
    sun.color.setHex(m.sunColor);
    sun.intensity = m.sunIntensity;
    sun.position.set(...m.sunPos);
    hemi.color.setHex(m.hemiSky);
    hemi.groundColor.setHex(m.hemiGround);
    hemi.intensity = m.hemiIntensity;
    scene.environmentIntensity = m.envIntensity;
    renderer.toneMappingExposure = m.exposure;
    sky.skyMat.color.setHex(m.skyTint);
    garageSpot.intensity = 18 * m.interiorBoost;
    boothLight.intensity = 8 * m.interiorBoost;
    loungeLight.intensity = 9 * m.interiorBoost;
    beatLight.intensity = 8 * m.interiorBoost;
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
    for (const mx of mixers) mx.update(dt);
    for (const tt of turntables) tt.rotation.y += dt * 1.9;
    onAir.faceMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 2.6) * 0.28 + vuLevel * 0.5;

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
      liveScreen.draw(nowPlaying?.title, nowPlaying?.artist, vuLevel);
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
