// 3D World Builder: Lowride Life Radio · South Side Austin Industrial Loft
import * as THREE from 'three';
import { GLTFLoader } from '../office/vendor/GLTFLoader.js';
import { MeshoptDecoder } from '../office/vendor/meshopt_decoder.module.js';
import * as SkeletonUtils from '../office/vendor/SkeletonUtils.js';
import {
  createOakFloorTextures,
  createBrickTextures,
  createConcreteTextures,
  createAcousticFoamTexture,
  createWalnutTexture,
  createNeonSignTexture,
  createOnAirTexture,
  createMuralTexture,
  createVinylSleeveTexture,
  createStudioMonitorDisplay,
  createAustinSkylineBackdrop,
} from './textures.js';

export const BOUNDS = { minX: -11.6, maxX: 11.6, minZ: -7.8, maxZ: 7.6 };

export const ROOM_PRESETS = {
  overview: { label: 'Loft Overview', pos: [0.0, 3.65, 7.3], target: [0.0, 1.45, -2.6], walkPos: [0.0, 0, 3.4], walkYaw: 0 },
  booth:    { label: 'Broadcast Booth', pos: [-6.8, 1.85, -1.3], target: [-6.8, 1.35, -5.2], walkPos: [-6.8, 0, -1.9], walkYaw: 0 },
  beatlab:  { label: 'Beat Lab', pos: [6.8, 1.95, -2.0], target: [6.8, 1.15, -5.4], walkPos: [6.8, 0, -2.4], walkYaw: 0 },
  lounge:   { label: 'Lounge', pos: [-4.2, 1.85, 6.9], target: [-7.6, 1.0, 4.2], walkPos: [-4.8, 0, 5.8], walkYaw: 1.05 },
  garage:   { label: 'Garage Bay', pos: [3.2, 1.75, 6.8], target: [7.6, 0.95, 4.6], walkPos: [3.6, 0, 5.4], walkYaw: -1.35 },
};

function addShadow(obj, cast = true, receive = true) {
  obj.castShadow = cast;
  obj.receiveShadow = receive;
  return obj;
}

export function buildStudioWorld(scene, onProgress) {
  const interactables = [];
  const registerInteract = (obj, data) => {
    obj.userData.interact = data;
    interactables.push(obj);
    return obj;
  };

  onProgress?.(25);

  // Materials
  const oak = createOakFloorTextures();
  const brick = createBrickTextures();
  const concrete = createConcreteTextures();
  const foamTex = createAcousticFoamTexture();
  const walnutTex = createWalnutTexture();
  const neonTex = createNeonSignTexture();
  const onAirTex = createOnAirTexture();
  const muralTex = createMuralTexture();
  const monitorDisplay = createStudioMonitorDisplay();
  const skyline = createAustinSkylineBackdrop();

  const matOak = new THREE.MeshStandardMaterial({ map: oak.map, roughnessMap: oak.roughnessMap, roughness: 0.62, metalness: 0.05 });
  const matBrick = new THREE.MeshStandardMaterial({ map: brick.map, bumpMap: brick.bumpMap, bumpScale: 0.045, roughness: 0.88, metalness: 0.02 });
  const pillarBrickMap = brick.map.clone(); pillarBrickMap.needsUpdate = true; pillarBrickMap.repeat.set(0.45, 2.2);
  const matBrickPillar = new THREE.MeshStandardMaterial({ map: pillarBrickMap, roughness: 0.88, metalness: 0.02 });
  const matConcrete = new THREE.MeshStandardMaterial({ map: concrete.map, roughnessMap: concrete.roughnessMap, roughness: 0.82, metalness: 0.06 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x202229, roughness: 0.42, metalness: 0.82 });
  const matChrome = new THREE.MeshStandardMaterial({ color: 0xe6eaf0, roughness: 0.12, metalness: 0.96 });
  const matGold = new THREE.MeshStandardMaterial({ color: 0xe6b34a, roughness: 0.24, metalness: 0.88 });
  const matWalnut = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.45, metalness: 0.06 });
  const matGunmetal = new THREE.MeshStandardMaterial({ color: 0x24262e, roughness: 0.35, metalness: 0.72 });
  const matFoam = new THREE.MeshStandardMaterial({ map: foamTex, bumpMap: foamTex, bumpScale: 0.03, roughness: 0.95, metalness: 0.0 });
  const matLeather = new THREE.MeshStandardMaterial({ color: 0x7c4324, roughness: 0.52, metalness: 0.08 });
  const matDarkLeather = new THREE.MeshStandardMaterial({ color: 0x1d1a1f, roughness: 0.48, metalness: 0.1 });
  const matGlass = new THREE.MeshPhysicalMaterial({ color: 0xaad2e8, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.1, transmission: 0.4 });
  const matCeiling = new THREE.MeshStandardMaterial({ color: 0x1a171c, roughness: 0.92, metalness: 0.1 });
  const matYellowCone = new THREE.MeshStandardMaterial({ color: 0xf4c41c, roughness: 0.38, metalness: 0.15 });
  const matCandyPaint = new THREE.MeshPhysicalMaterial({
    color: 0x6b0b1c, metalness: 0.72, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.07
  });
  const matWhitewall = new THREE.MeshStandardMaterial({ color: 0xedeae2, roughness: 0.65 });
  const matTire = new THREE.MeshStandardMaterial({ color: 0x151518, roughness: 0.88 });

  // =========================================================================
  // 1. ARCHITECTURE: FLOORS, BRICK WALLS, STEEL BEAMS, SOUTH WINDOWS, SKYLINE
  // =========================================================================
  const floorGroup = new THREE.Group();
  scene.add(floorGroup);

  // Main oak loft floor (walkable raycast target)
  const mainFloor = addShadow(new THREE.Mesh(new THREE.PlaneGeometry(25.2, 17.2), matOak), false, true);
  mainFloor.rotation.x = -Math.PI / 2;
  mainFloor.userData.isFloor = true;
  floorGroup.add(mainFloor);

  // Garage bay concrete slab (Southeast)
  const garageSlab = addShadow(new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.03, 7.2), matConcrete), false, true);
  garageSlab.position.set(7.2, 0.015, 4.9);
  garageSlab.userData.isFloor = true;
  floorGroup.add(garageSlab);

  // Safety threshold strip between oak and concrete
  const stripMat = new THREE.MeshStandardMaterial({ color: 0xe6b34a, roughness: 0.5 });
  const strip1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.034, 7.2), stripMat);
  strip1.position.set(1.9, 0.017, 4.9);
  const strip2 = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.034, 0.14), stripMat);
  strip2.position.set(7.2, 0.017, 1.3);
  floorGroup.add(strip1, strip2);

  // Perimeter Walls (height 5.4m)
  const H = 5.4;
  // North wall
  const northWall = addShadow(new THREE.Mesh(new THREE.BoxGeometry(25.4, H, 0.35), matBrick), false, true);
  northWall.position.set(0, H / 2, -8.6);
  scene.add(northWall);

  // West wall
  const westWall = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.35, H, 17.4), matBrick), false, true);
  westWall.position.set(-12.6, H / 2, 0);
  scene.add(westWall);

  // East wall (with Garage Rollup Door visual)
  const eastWall = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.35, H, 17.4), matBrick), false, true);
  eastWall.position.set(12.6, H / 2, 0);
  scene.add(eastWall);

  // South wall with 4 huge industrial windows
  const southBase = addShadow(new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.85, 0.35), matBrick), false, true);
  southBase.position.set(0, 0.425, 8.6);
  scene.add(southBase);
  const southTop = addShadow(new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.9, 0.35), matBrick), false, true);
  southTop.position.set(0, H - 0.45, 8.6);
  scene.add(southTop);
  for (const px of [-12.2, -6.2, -0.2, 5.8, 12.2]) {
    const pillar = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.85, H, 0.42), matBrickPillar), true, true);
    pillar.position.set(px, H / 2, 8.6);
    scene.add(pillar);
  }
  // Steel window mullions along south wall
  for (let wx = -11.4; wx <= 11.4; wx += 1.5) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.7, 0.09), matSteel);
    mullion.position.set(wx, 2.7, 8.58);
    scene.add(mullion);
  }
  for (const wy of [2.1, 3.4]) {
    const transom = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.06, 0.09), matSteel);
    transom.position.set(0, wy, 8.58);
    scene.add(transom);
  }

  // South Side Austin Skyline Panorama outside the south windows
  const skylineMat = new THREE.MeshBasicMaterial({ map: skyline.texture });
  const skylinePlane = new THREE.Mesh(new THREE.PlaneGeometry(36, 11), skylineMat);
  skylinePlane.position.set(0, 3.4, 12.4);
  skylinePlane.rotation.y = Math.PI;
  scene.add(skylinePlane);

  // Ceiling & Exposed Steel Rafters + I-Beam Columns
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(25.6, 17.6), matCeiling);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  scene.add(ceiling);

  for (let rx = -10; rx <= 10; rx += 5) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 17.0), matSteel);
    rafter.position.set(rx, H - 0.18, 0);
    scene.add(rafter);
  }
  // Vertical I-Beam columns
  for (const [cx, cz] of [[-12.2, -1.0], [12.2, -1.0], [-12.2, 4.8], [12.2, 4.8]]) {
    const col = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, H, 0.28), matSteel), true, true);
    col.position.set(cx, H / 2, cz);
    scene.add(col);
  }

  // Glowing Neon Sign ("LOWRIDE LIFE RADIO · SOUTH SIDE AUSTIN") on North Wall
  const neonMat = new THREE.MeshBasicMaterial({ map: neonTex });
  const neonBoard = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.7), neonMat);
  neonBoard.position.set(0, 3.75, -8.38);
  scene.add(neonBoard);
  const neonLight = new THREE.PointLight(0xff3850, 2.8, 11, 1.5);
  neonLight.position.set(0, 3.7, -7.4);
  scene.add(neonLight);

  // South Side Austin Mural on West Wall
  const muralFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 2.5), matSteel);
  muralFrame.position.set(-12.38, 2.65, 4.3);
  scene.add(muralFrame);
  const muralMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 2.35), new THREE.MeshStandardMaterial({ map: muralTex, roughness: 0.55 }));
  muralMesh.position.set(-12.33, 2.65, 4.3);
  muralMesh.rotation.y = Math.PI / 2;
  scene.add(muralMesh);

  // Warm Edison Pendant Lamps hanging across the loft
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const pendantPositions = [
    [-6.8, -4.6], [6.8, -4.8], [-6.8, 4.2], [-10.0, 4.2], [7.2, 4.6]
  ];
  const pendantLights = [];
  pendantPositions.forEach(([px, pz], idx) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 6), matSteel);
    cord.position.set(px, H - 0.75, pz);
    scene.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 16, 1, true), matSteel);
    shade.position.set(px, H - 1.55, pz);
    scene.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), bulbMat);
    bulb.position.set(px, H - 1.63, pz);
    scene.add(bulb);
    if (idx < 4) {
      const pl = new THREE.PointLight(0xffb866, 2.6, 13, 1.4);
      pl.position.set(px, H - 1.8, pz);
      scene.add(pl);
      pendantLights.push(pl);
    }
  });

  onProgress?.(45);

  // =========================================================================
  // 2. ZONE 1: BROADCAST BOOTH (Northwest: X -11.5..-2.2, Z -8.2..-1.0)
  // =========================================================================
  const boothGroup = new THREE.Group();
  scene.add(boothGroup);

  // Glass partition walls with steel frame (open doorway at X -4.6..-3.0, Z -1.0)
  const boothFrontLeft = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 0.08), matGlass);
  boothFrontLeft.position.set(-8.6, 1.6, -1.0);
  boothGroup.add(boothFrontLeft);
  const boothFrontFrameL = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.1, 0.14), matSteel);
  boothFrontFrameL.position.set(-8.6, 3.2, -1.0);
  const boothFrontBaseL = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.75, 0.14), matSteel);
  boothFrontBaseL.position.set(-8.6, 0.375, -1.0);
  boothGroup.add(boothFrontFrameL, boothFrontBaseL);

  // Right side glass wall of booth (X = -2.2, Z = -8.4..-1.0)
  const boothSideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.2, 7.2), matGlass);
  boothSideGlass.position.set(-2.2, 1.6, -4.6);
  const boothSideTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 7.4), matSteel);
  boothSideTop.position.set(-2.2, 3.2, -4.6);
  boothGroup.add(boothSideGlass, boothSideTop);

  // Doorway header + Glowing "ON AIR" Sign Box
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.14, 0.16), matSteel);
  doorHeader.position.set(-3.7, 3.2, -1.0);
  boothGroup.add(doorHeader);
  const onAirBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 0.18), matSteel);
  onAirBox.position.set(-3.7, 3.5, -0.96);
  const onAirFace = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.3), new THREE.MeshBasicMaterial({ map: onAirTex }));
  onAirFace.position.set(-3.7, 3.5, -0.86);
  boothGroup.add(onAirBox, onAirFace);

  // Acoustic foam panels on booth north & west walls
  const foamBack = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.5, 0.08), matFoam);
  foamBack.position.set(-7.1, 2.1, -8.36);
  const foamSide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 6.2), matFoam);
  foamSide.position.set(-12.36, 2.1, -4.8);
  boothGroup.add(foamBack, foamSide);

  // Broadcast Console Desk (Walnut & Gunmetal)
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(-6.9, 0, -4.7);
  boothGroup.add(consoleGroup);

  const deskTop = addShadow(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.45), matWalnut), true, true);
  deskTop.position.set(0, 0.86, 0);
  consoleGroup.add(deskTop);
  registerInteract(deskTop, { type: 'radio', label: 'Broadcast Console (Toggle Live Radio)' });

  const deskBase = addShadow(new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.82, 1.15), matGunmetal), true, true);
  deskBase.position.set(0, 0.41, 0);
  consoleGroup.add(deskBase);

  // Angled Mixer Surface + Faders + Glowing Buttons
  const mixerDeck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.72), matGunmetal);
  mixerDeck.position.set(0, 0.96, 0.1);
  mixerDeck.rotation.x = 0.16;
  consoleGroup.add(mixerDeck);
  registerInteract(mixerDeck, { type: 'radio', label: 'Broadcast Mixer' });

  const ledColors = [0x38e54d, 0x38e54d, 0xffc300, 0xff384c];
  for (let i = 0; i < 10; i++) {
    const fx = -0.82 + i * 0.18;
    const fader = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.09), matChrome);
    fader.position.set(fx, 1.03, 0.18 - (i % 3) * 0.07);
    consoleGroup.add(fader);
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.015, 0.04),
      new THREE.MeshBasicMaterial({ color: ledColors[i % ledColors.length] })
    );
    led.position.set(fx, 1.03, -0.05);
    consoleGroup.add(led);
  }

  // Animated Dual Analog VU Meters on Console Bridge
  const vuNeedles = [];
  for (const vx of [-0.42, 0.42]) {
    const vuHousing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.14), matSteel);
    vuHousing.position.set(vx, 1.08, -0.26);
    consoleGroup.add(vuHousing);
    const vuFace = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), new THREE.MeshBasicMaterial({ color: 0xffe4a0 }));
    vuFace.position.set(vx, 1.08, -0.188);
    consoleGroup.add(vuFace);
    const needlePivot = new THREE.Group();
    needlePivot.position.set(vx, 1.0, -0.185);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.14, 0.008), new THREE.MeshBasicMaterial({ color: 0xd62839 }));
    needle.position.y = 0.07;
    needlePivot.add(needle);
    consoleGroup.add(needlePivot);
    vuNeedles.push(needlePivot);
  }

  // Dual Curved Studio Monitors showing Live Waveform & Now Playing
  const monMat = new THREE.MeshBasicMaterial({ map: monitorDisplay.texture });
  for (const [mx, rotY] of [[-1.35, 0.28], [1.35, -0.28]]) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.34, 8), matSteel);
    stand.position.set(mx, 1.06, -0.35);
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.58, 0.06), matSteel);
    bezel.position.set(mx, 1.38, -0.35);
    bezel.rotation.y = rotY;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.5), monMat);
    screen.position.set(0, 0, 0.032);
    bezel.add(screen);
    registerInteract(bezel, { type: 'radio', label: 'Studio Monitor (Toggle Live Radio)' });
    consoleGroup.add(stand, bezel);
  }

  // Twin Articulated Broadcast Boom Mics + Pop Filters
  for (const [bx, dir] of [[-1.05, 1], [1.05, -1]]) {
    const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), matSteel);
    arm1.position.set(bx, 1.18, -0.45);
    arm1.rotation.z = dir * -0.25;
    const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 8), matSteel);
    arm2.position.set(bx + dir * 0.14, 1.44, -0.28);
    arm2.rotation.x = 0.65;
    const micBody = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 12), matGunmetal);
    micBody.position.set(bx + dir * 0.16, 1.38, -0.06);
    micBody.rotation.x = Math.PI / 2;
    const popFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 16), matDarkLeather);
    popFilter.position.set(bx + dir * 0.16, 1.38, 0.08);
    popFilter.rotation.x = Math.PI / 2;
    consoleGroup.add(arm1, arm2, micBody, popFilter);
  }

  // Studio Chairs behind console for Mimi (left) & Lola (right)
  function makeStudioChair(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 12), matChrome);
    base.position.y = 0.06;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), matChrome);
    stem.position.y = 0.28;
    const seat = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.5), matDarkLeather), true, true);
    seat.position.y = 0.5;
    const back = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.1), matDarkLeather), true, true);
    back.position.set(0, 0.86, -0.22);
    g.add(base, stem, seat, back);
    return g;
  }
  boothGroup.add(makeStudioChair(-7.9, -5.7, 0.15));
  boothGroup.add(makeStudioChair(-5.9, -5.7, -0.15));

  // Host Anchors for Mimi (British host) & Lola (co-host)
  const hosts = {
    mimi: { id: 'mimi', name: 'Mimi', role: 'British Host', pos: new THREE.Vector3(-7.9, 0, -5.62), rotY: 0.15, group: new THREE.Group(), mixer: null, labelY: 1.85 },
    lola: { id: 'lola', name: 'Lola', role: 'Co-Host', pos: new THREE.Vector3(-5.9, 0, -5.62), rotY: -0.15, group: new THREE.Group(), mixer: null, labelY: 1.85 },
  };
  Object.values(hosts).forEach(h => {
    h.group.position.copy(h.pos);
    h.group.rotation.y = h.rotY;
    scene.add(h.group);
    // Invisible hit cylinder for effortless tap/click on mobile & desktop
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.8, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 0.95;
    registerInteract(hit, { type: 'host', id: h.id, label: `Talk to ${h.name}` });
    h.group.add(hit);
  });

  // Load rigged female GLB models from ../office/models/ (fallback to sculpted bust if needed)
  loadHostsGLB(hosts, matGold, matGunmetal);

  onProgress?.(62);

  // =========================================================================
  // 3. ZONE 2: BEAT LAB (Northeast: X 2.0..11.8, Z -8.2..-1.0)
  // =========================================================================
  const beatGroup = new THREE.Group();
  scene.add(beatGroup);

  const beatDesk = new THREE.Group();
  beatDesk.position.set(6.8, 0, -5.5);
  beatGroup.add(beatDesk);

  const bTop = addShadow(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 1.25), matWalnut), true, true);
  bTop.position.y = 0.84;
  beatDesk.add(bTop);
  for (const lx of [-1.9, 1.9]) {
    const leg = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.82, 1.1), matSteel), true, true);
    leg.position.set(lx, 0.41, 0);
    beatDesk.add(leg);
  }

  // Hardware MPC-Style Pad Sampler with 16 Individually Clickable Backlit Pads!
  const mpcGroup = new THREE.Group();
  mpcGroup.position.set(0, 0.94, 0.12);
  mpcGroup.rotation.x = 0.22;
  beatDesk.add(mpcGroup);

  const mpcBody = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.72), matGunmetal), true, true);
  mpcGroup.add(mpcBody);
  const mpcLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.14), new THREE.MeshBasicMaterial({ color: 0x3ec6ff }));
  mpcLcd.rotation.x = -Math.PI / 2;
  mpcLcd.position.set(0.22, 0.062, -0.18);
  mpcGroup.add(mpcLcd);

  const mpcPads = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      const baseColor = r === 0 ? 0xe03143 : r === 1 ? 0xf77f00 : 0xe6b34a;
      const pMat = new THREE.MeshStandardMaterial({
        color: baseColor, emissive: baseColor, emissiveIntensity: 0.25, roughness: 0.45
      });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.032, 0.105), pMat);
      pad.position.set(-0.37 + c * 0.13, 0.072, -0.19 + r * 0.13);
      registerInteract(pad, { type: 'mpc', pad: idx, label: `MPC Pad ${idx + 1}` });
      mpcGroup.add(pad);
      mpcPads.push({ mesh: pad, mat: pMat, flash: 0 });
    }
  }

  // Dual Vinyl Turntables with Spinning Platters
  const turntables = [];
  for (const tx of [-1.22, 1.22]) {
    const tt = new THREE.Group();
    tt.position.set(tx, 0.91, 0.08);
    const deck = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.62), matSteel), true, true);
    tt.add(deck);
    const platter = new THREE.Group();
    platter.position.set(-0.06, 0.048, 0);
    const vinyl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.014, 24), matTire);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.016, 16), matGold);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.017, 0.014), new THREE.MeshBasicMaterial({ color: 0xe03143 }));
    stripe.position.x = 0.14;
    platter.add(vinyl, label, stripe);
    registerInteract(vinyl, { type: 'vinyl', label: 'Spin Vinyl Turntable' });
    tt.add(platter);
    // Tonearm
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6), matChrome);
    arm.rotation.x = Math.PI / 2;
    arm.rotation.z = 0.3;
    arm.position.set(0.24, 0.07, -0.02);
    tt.add(arm);
    beatDesk.add(tt);
    turntables.push(platter);
  }

  // KRK-Style Yellow-Cone Studio Monitors on Isolation Stands
  for (const sx of [-1.85, 1.85]) {
    const spk = new THREE.Group();
    spk.position.set(sx, 1.18, -0.35);
    spk.rotation.y = sx < 0 ? 0.22 : -0.22;
    const cab = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.52, 0.32), matDarkLeather), true, true);
    const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.02, 18), matYellowCone);
    woofer.rotation.x = Math.PI / 2;
    woofer.position.set(0, -0.07, 0.16);
    const tweeter = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 14), matSteel);
    tweeter.rotation.x = Math.PI / 2;
    tweeter.position.set(0, 0.14, 0.16);
    spk.add(cab, woofer, tweeter);
    beatDesk.add(spk);
  }

  // Producer chair
  beatGroup.add(makeStudioChair(6.8, -4.3, Math.PI));

  // Wooden Vinyl Crate Rack packed with colorful album sleeves
  const crateGroup = new THREE.Group();
  crateGroup.position.set(10.8, 0, -5.2);
  crateGroup.rotation.y = -Math.PI / 2;
  beatGroup.add(crateGroup);
  const rackBase = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.55), matWalnut), true, true);
  rackBase.position.y = 0.36;
  crateGroup.add(rackBase);
  for (let i = 0; i < 12; i++) {
    const sleeveTex = createVinylSleeveTexture(i);
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.34, 0.025),
      new THREE.MeshStandardMaterial({ map: sleeveTex, roughness: 0.45 })
    );
    sleeve.position.set(-1.05 + i * 0.19, 0.88, (i % 2) * 0.04);
    sleeve.rotation.x = -0.18;
    sleeve.rotation.y = 0.25;
    crateGroup.add(sleeve);
  }

  // Gold & Platinum Record Wall behind Beat Lab Desk
  for (let i = 0; i < 5; i++) {
    const fx = 4.2 + i * 1.3;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.06), matSteel);
    frame.position.set(fx, 2.55, -8.38);
    const discMat = i % 2 === 0 ? matGold : matChrome;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 22), discMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(fx, 2.62, -8.33);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.02), matGold);
    plaque.position.set(fx, 2.22, -8.33);
    beatGroup.add(frame, disc, plaque);
  }

  onProgress?.(75);

  // =========================================================================
  // 4. ZONE 3: LOUNGE & COFFEE / AUSTIN TACO BAR (Southwest)
  // =========================================================================
  const loungeGroup = new THREE.Group();
  scene.add(loungeGroup);

  // Geometric Lounge Rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.02, 4.0),
    new THREE.MeshStandardMaterial({ color: 0x4b1822, roughness: 0.95 })
  );
  rug.position.set(-6.4, 0.01, 4.5);
  rug.receiveShadow = true;
  rug.userData.isFloor = true;
  loungeGroup.add(rug);
  const rugBorder = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.024, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x2a141c, roughness: 0.95 })
  );
  rugBorder.position.set(-6.4, 0.011, 4.5);
  rugBorder.userData.isFloor = true;
  loungeGroup.add(rugBorder);

  // Tufted Cognac-Leather Sofa
  const sofa = new THREE.Group();
  sofa.position.set(-6.2, 0, 2.6);
  loungeGroup.add(sofa);
  const sBase = addShadow(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.44, 1.05), matLeather), true, true);
  sBase.position.y = 0.24;
  const sBack = addShadow(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.62, 0.24), matLeather), true, true);
  sBack.position.set(0, 0.72, -0.4);
  const sArmL = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 1.05), matLeather), true, true);
  sArmL.position.set(-1.48, 0.56, 0);
  const sArmR = sArmL.clone(); sArmR.position.x = 1.48;
  sofa.add(sBase, sBack, sArmL, sArmR);
  // Throw pillows
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xc92335, roughness: 0.8 });
  for (const px of [-1.05, 1.05]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.16), pillowMat);
    pil.position.set(px, 0.64, -0.18);
    pil.rotation.z = px < 0 ? 0.18 : -0.18;
    sofa.add(pil);
  }

  // Low Walnut Coffee Table + Coffee Mugs + Vinyl
  const cTable = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.95), matWalnut), true, true);
  cTable.position.set(-6.2, 0.42, 4.35);
  loungeGroup.add(cTable);
  for (const [lx, lz] of [[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.35], [0.8, 0.35]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.4, 8), matSteel);
    leg.position.set(-6.2 + lx, 0.2, 4.35 + lz);
    loungeGroup.add(leg);
  }
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.11, 12), matGold);
  mug.position.set(-5.7, 0.51, 4.4);
  registerInteract(mug, { type: 'coffee', label: 'South Side Espresso' });
  loungeGroup.add(mug);

  // Espresso & Austin Taco Bar Counter along West Side
  const barCounter = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 4.2), matWalnut), true, true);
  barCounter.position.set(-10.4, 0.525, 4.4);
  loungeGroup.add(barCounter);
  const espresso = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.58), matChrome), true, true);
  espresso.position.set(-10.45, 1.27, 3.2);
  registerInteract(espresso, { type: 'coffee', label: 'Espresso Machine' });
  loungeGroup.add(espresso);
  // Austin Breakfast Taco Basket
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.32), new THREE.MeshStandardMaterial({ color: 0xc92335, roughness: 0.7 }));
  basket.position.set(-10.35, 1.09, 4.8);
  registerInteract(basket, { type: 'taco', label: 'South Side Taco Basket' });
  loungeGroup.add(basket);
  for (let t = 0; t < 3; t++) {
    const taco = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 10), matChrome);
    taco.rotation.z = Math.PI / 2;
    taco.position.set(-10.35, 1.15, 4.68 + t * 0.11);
    loungeGroup.add(taco);
  }
  // Bar stools
  for (const sz of [3.2, 4.4, 5.6]) {
    const st = new THREE.Group();
    st.position.set(-9.4, 0, sz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), matSteel);
    pole.position.y = 0.36;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16), matLeather);
    top.position.y = 0.74;
    st.add(pole, top);
    loungeGroup.add(st);
  }

  // Potted Studio Plants (Monstera / Live Palm style)
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x265c36, roughness: 0.6 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9c4c30, roughness: 0.8 });
  for (const [px, pz] of [[-11.2, 7.2], [-2.5, 7.2], [1.2, -7.4]]) {
    const pot = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.45, 12), potMat), true, true);
    pot.position.set(px, 0.225, pz);
    loungeGroup.add(pot);
    for (let l = 0; l < 7; l++) {
      const ang = (l / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), leafMat);
      leaf.scale.set(1.3, 0.25, 0.8);
      leaf.position.set(px + Math.cos(ang) * 0.25, 0.62 + (l % 3) * 0.16, pz + Math.sin(ang) * 0.25);
      leaf.rotation.y = -ang;
      leaf.rotation.z = 0.45;
      loungeGroup.add(leaf);
    }
  }

  // =========================================================================
  // 5. ZONE 4: LOWRIDER GARAGE BAY & '64 IMPALA LOWRIDER WITH HYDRAULICS
  // =========================================================================
  const garageGroup = new THREE.Group();
  scene.add(garageGroup);

  // Industrial Glass Rollup Garage Door on East Wall
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 5.4), matSteel);
  doorFrame.position.set(12.36, 1.8, 4.9);
  garageGroup.add(doorFrame);
  for (let gy = 0.7; gy <= 3.1; gy += 0.8) {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 4.9), matGlass);
    pane.position.set(12.35, gy, 4.9);
    garageGroup.add(pane);
  }

  // Red Mechanic Tool Chest
  const chest = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.05, 0.62), new THREE.MeshStandardMaterial({ color: 0xb81d2d, roughness: 0.35, metalness: 0.5 })), true, true);
  chest.position.set(11.4, 0.525, 1.9);
  garageGroup.add(chest);

  // Classic 1964 Impala-Style Lowrider (Candy-Apple Burgundy + Chrome + Wire Wheels + Hydraulics!)
  const lowrider = new THREE.Group();
  lowrider.position.set(7.3, 0, 4.9);
  lowrider.rotation.y = -0.32;
  garageGroup.add(lowrider);

  // 4 Gold & Chrome Wire-Spoke Wheels with Whitewalls (stay grounded while body hops!)
  const wheelCoords = [
    [-1.48, 0.34, 0.94], [1.48, 0.34, 0.94],
    [-1.48, 0.34, -0.94], [1.48, 0.34, -0.94],
  ];
  wheelCoords.forEach(([wx, wy, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const tire = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 24), matTire), true, true);
    tire.rotation.x = Math.PI / 2;
    const whitewall = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.248, 22), matWhitewall);
    whitewall.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.256, 20), matChrome);
    rim.rotation.x = Math.PI / 2;
    const goldKnockoff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.28, 12), matGold);
    goldKnockoff.rotation.x = Math.PI / 2;
    wg.add(tire, whitewall, rim, goldKnockoff);
    lowrider.add(wg);
  });

  // Hydraulic-actuated Body Group
  const carBody = new THREE.Group();
  carBody.position.y = 0.0;
  lowrider.add(carBody);

  // Main long lowrider lower body
  const chassis = addShadow(new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.62, 1.92), matCandyPaint), true, true);
  chassis.position.set(0, 0.66, 0);
  carBody.add(chassis);
  registerInteract(chassis, { type: 'hydraulics', label: "Hop '64 Lowrider Hydraulics" });

  // Sculpted Hood & Trunk deck
  const hood = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 1.84), matCandyPaint), true, true);
  hood.position.set(-1.62, 1.0, 0);
  const trunk = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 1.84), matCandyPaint), true, true);
  trunk.position.set(1.68, 0.99, 0);
  carBody.add(hood, trunk);

  // Cabin / Greenhouse + Tinted Windows
  const cabin = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.56, 1.64), matCandyPaint), true, true);
  cabin.position.set(0.08, 1.24, 0);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.44, 1.68), new THREE.MeshPhysicalMaterial({ color: 0x101822, roughness: 0.08, metalness: 0.65 }));
  windshield.position.set(0.08, 1.22, 0);
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.06, 1.68), matChrome);
  roofTrim.position.set(0.08, 1.52, 0);
  carBody.add(cabin, windshield, roofTrim);
  registerInteract(cabin, { type: 'hydraulics', label: "Hop '64 Lowrider Hydraulics" });

  // Chrome Front & Rear Bumpers + Side Trim Molding
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 2.02), matChrome);
  frontBumper.position.set(-2.6, 0.46, 0);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 2.02), matChrome);
  rearBumper.position.set(2.6, 0.46, 0);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 1.68), matChrome);
  grille.position.set(-2.54, 0.72, 0);
  for (const sz of [-0.97, 0.97]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.055, 0.03), matChrome);
    trim.position.set(0, 0.74, sz);
    carBody.add(trim);
  }
  carBody.add(frontBumper, rearBumper, grille);

  // Quad Glowing Headlights (front = -X)
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff2c6 });
  for (const hz of [-0.74, -0.52, 0.52, 0.74]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 12), headMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(-2.56, 0.74, hz);
    carBody.add(hl);
  }
  // 6 Classic Round Impala Tail Lights (rear = +X)
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e33 });
  for (const tz of [-0.76, -0.58, -0.4, 0.4, 0.58, 0.76]) {
    const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 12), tailMat);
    tl.rotation.z = Math.PI / 2;
    tl.position.set(2.56, 0.76, tz);
    carBody.add(tl);
  }

  // =========================================================================
  // 6. INTERACTIVE STUDIO BASKETBALL & TAP-TO-WALK RING
  // =========================================================================
  const ball = addShadow(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 18, 16),
      new THREE.MeshStandardMaterial({ color: 0xd95d22, roughness: 0.65 })
    ),
    true, true
  );
  ball.position.set(-0.5, 0.16, 2.2);
  registerInteract(ball, { type: 'ball', label: 'Bounce Studio Ball' });
  scene.add(ball);

  // Gold Tap-to-Walk Target Ring
  const walkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.34, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd371, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  walkRing.rotation.x = -Math.PI / 2;
  walkRing.position.set(0, 0.04, 0);
  walkRing.visible = false;
  scene.add(walkRing);

  // =========================================================================
  // 7. LIGHTING RIG (Driven by Time-of-Day System)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xffdcb0, 0x261d2b, 0.75);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffb56b, 2.4);
  sunLight.position.set(4, 9, 13);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 36;
  sunLight.shadow.camera.left = -15;
  sunLight.shadow.camera.right = 15;
  sunLight.shadow.camera.top = 12;
  sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Garage accent spotlight on the '64 Lowrider
  const carSpot = new THREE.SpotLight(0xffe0a8, 4.5, 14, Math.PI / 4, 0.5, 1.2);
  carSpot.position.set(6.5, 4.8, 5.2);
  carSpot.target = lowrider;
  scene.add(carSpot);

  onProgress?.(90);

  // Hydraulics animation state
  const hydro = { active: false, phase: 0, mode: 0, y: 0, pitch: 0, roll: 0 };
  function triggerHydraulics() {
    hydro.active = true;
    hydro.phase = 0;
    hydro.mode = (hydro.mode + 1) % 3; // 0: front hop, 1: three-wheel lean, 2: full bounce
  }

  // Ball physics state
  const ballPhys = { vx: 0, vy: 0, vz: 0, radius: 0.16 };
  function bounceBall(fromPos) {
    const dirX = fromPos ? (ball.position.x - fromPos.x) : (Math.random() - 0.5);
    const dirZ = fromPos ? (ball.position.z - fromPos.z) : (Math.random() - 0.5);
    const len = Math.hypot(dirX, dirZ) || 1;
    ballPhys.vx = (dirX / len) * 2.6 + (Math.random() - 0.5) * 0.8;
    ballPhys.vz = (dirZ / len) * 2.6 + (Math.random() - 0.5) * 0.8;
    ballPhys.vy = 4.8;
  }

  function flashMpcPad(idx) {
    const p = mpcPads[idx];
    if (p) p.flash = 1.0;
  }

  function applyLightingMood(mood) {
    skyline.renderMood(mood);
    if (mood === 'morning') {
      scene.background = new THREE.Color(0x283344);
      scene.fog = new THREE.FogExp2(0x283344, 0.012);
      hemiLight.color.setHex(0xfff0d8);
      hemiLight.groundColor.setHex(0x3a2e28);
      hemiLight.intensity = 1.05;
      sunLight.color.setHex(0xfff3d4);
      sunLight.intensity = 2.8;
      sunLight.position.set(-6, 11, 13);
      pendantLights.forEach(l => l.intensity = 1.6);
      neonLight.intensity = 1.8;
    } else if (mood === 'golden') {
      scene.background = new THREE.Color(0x1b121c);
      scene.fog = new THREE.FogExp2(0x1b121c, 0.014);
      hemiLight.color.setHex(0xffc88a);
      hemiLight.groundColor.setHex(0x2a1822);
      hemiLight.intensity = 0.82;
      sunLight.color.setHex(0xff9b4a);
      sunLight.intensity = 2.5;
      sunLight.position.set(7, 7.5, 13);
      pendantLights.forEach(l => l.intensity = 2.6);
      neonLight.intensity = 2.8;
    } else {
      // Late Night Neon
      scene.background = new THREE.Color(0x09080f);
      scene.fog = new THREE.FogExp2(0x09080f, 0.016);
      hemiLight.color.setHex(0x7c86c4);
      hemiLight.groundColor.setHex(0x1a0e16);
      hemiLight.intensity = 0.55;
      sunLight.color.setHex(0x6d7fd6);
      sunLight.intensity = 0.9;
      sunLight.position.set(0, 9, 13);
      pendantLights.forEach(l => l.intensity = 3.4);
      neonLight.intensity = 4.2;
    }
  }

  function update(dt, timeSec, vu, np, isPlaying, onBallBounce) {
    // Update live Broadcast Monitor canvas at ~12fps to keep GPU crisp
    if (Math.floor(timeSec * 12) !== Math.floor((timeSec - dt) * 12)) {
      monitorDisplay.update(timeSec, vu, np, isPlaying);
    }

    // VU meter needles
    const targetAng = -0.68 + vu * 1.35;
    vuNeedles.forEach((n, i) => {
      n.rotation.z += (targetAng + Math.sin(timeSec * 9 + i) * 0.08 - n.rotation.z) * Math.min(1, dt * 14);
    });

    // Spin turntables
    const spinSpeed = isPlaying ? 2.4 : 0.7;
    turntables.forEach(p => { p.rotation.y -= dt * spinSpeed; });

    // MPC pad flash decay
    for (const p of mpcPads) {
      if (p.flash > 0) {
        p.flash = Math.max(0, p.flash - dt * 3.8);
        p.mat.emissiveIntensity = 0.25 + p.flash * 2.2;
        p.mesh.position.y = 0.072 - p.flash * 0.012;
      }
    }

    // Host idle animation (subtle head-nod & breathing + GLB mixer)
    Object.values(hosts).forEach((h, idx) => {
      if (h.mixer) h.mixer.update(dt);
      h.group.position.y = Math.sin(timeSec * 2.4 + idx * 1.4) * 0.015;
    });

    // Lowrider Hydraulics physics
    if (hydro.active) {
      hydro.phase += dt * 4.2;
      const env = Math.exp(-hydro.phase * 0.38);
      if (hydro.mode === 0) {
        // Front hop
        const hop = Math.abs(Math.sin(hydro.phase * 1.8)) * 0.42 * env;
        carBody.position.y = hop * 0.55;
        carBody.rotation.z = -hop * 0.42; // lift front (-X)
        carBody.rotation.x = Math.sin(hydro.phase * 2.2) * 0.04 * env;
      } else if (hydro.mode === 1) {
        // Classic three-wheel lean
        const lean = Math.sin(Math.min(Math.PI, hydro.phase * 0.9)) * 0.36 * env;
        carBody.position.y = lean * 0.65;
        carBody.rotation.z = -lean * 0.42;
        carBody.rotation.x = lean * 0.38;
      } else {
        // Full rhythmic bounce
        const b = Math.abs(Math.sin(hydro.phase * 2.3)) * 0.36 * env;
        carBody.position.y = b;
        carBody.rotation.z = Math.sin(hydro.phase * 2.3) * 0.16 * env;
        carBody.rotation.x = Math.cos(hydro.phase * 1.7) * 0.1 * env;
      }
      if (env < 0.025) {
        hydro.active = false;
        carBody.position.y = 0;
        carBody.rotation.set(0, 0, 0);
      }
    }

    // Basketball physics
    if (Math.abs(ballPhys.vx) > 0.01 || Math.abs(ballPhys.vy) > 0.01 || Math.abs(ballPhys.vz) > 0.01 || ball.position.y > ballPhys.radius + 0.005) {
      ballPhys.vy -= 12.5 * dt;
      ball.position.x += ballPhys.vx * dt;
      ball.position.y += ballPhys.vy * dt;
      ball.position.z += ballPhys.vz * dt;
      ball.rotation.x += ballPhys.vz * dt * 3;
      ball.rotation.z -= ballPhys.vx * dt * 3;

      if (ball.position.y < ballPhys.radius) {
        ball.position.y = ballPhys.radius;
        if (Math.abs(ballPhys.vy) > 0.8) {
          onBallBounce?.(Math.min(1, Math.abs(ballPhys.vy) / 5));
          ballPhys.vy = -ballPhys.vy * 0.66;
        } else {
          ballPhys.vy = 0;
        }
        ballPhys.vx *= 0.88;
        ballPhys.vz *= 0.88;
      }
      // Keep inside loft bounds
      if (ball.position.x < BOUNDS.minX + 0.5 || ball.position.x > BOUNDS.maxX - 0.5) {
        ballPhys.vx = -ballPhys.vx * 0.7;
        ball.position.x = THREE.MathUtils.clamp(ball.position.x, BOUNDS.minX + 0.5, BOUNDS.maxX - 0.5);
      }
      if (ball.position.z < BOUNDS.minZ + 0.5 || ball.position.z > BOUNDS.maxZ - 0.5) {
        ballPhys.vz = -ballPhys.vz * 0.7;
        ball.position.z = THREE.MathUtils.clamp(ball.position.z, BOUNDS.minZ + 0.5, BOUNDS.maxZ - 0.5);
      }
    }

    // Pulse walk ring
    if (walkRing.visible) {
      const s = 1 + Math.sin(timeSec * 7) * 0.14;
      walkRing.scale.set(s, s, 1);
    }
  }

  return {
    interactables,
    floorMeshes: [mainFloor, garageSlab, rug, rugBorder],
    hosts,
    walkRing,
    triggerHydraulics,
    bounceBall,
    flashMpcPad,
    applyLightingMood,
    update,
  };
}

// Helper: load rigged Quaternius GLB women for Mimi & Lola with custom palettes + studio headphones
async function loadHostsGLB(hosts, matGold, matGunmetal) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const addHeadphones = (parent, y) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 18, Math.PI), matGold);
    band.position.set(0, y, 0);
    const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), matGunmetal);
    cupL.rotation.z = Math.PI / 2; cupL.position.set(-0.13, y - 0.02, 0);
    const cupR = cupL.clone(); cupR.position.x = 0.13;
    parent.add(band, cupL, cupR);
  };

  try {
    const [anims, gA, gB] = await Promise.all([
      loader.loadAsync('../office/models/anims.glb'),
      loader.loadAsync('../office/models/womanA.glb'),
      loader.loadAsync('../office/models/womanB.glb'),
    ]);
    const idleClip = anims.animations.find(a => /idle/i.test(a.name)) || anims.animations[0];

    const configs = [
      { host: hosts.mimi, glb: gA, palette: { Hair: 0x3b2316, Skin: 0xe8be9e, Shirt: 0xc92335, Pants: 0x1b1a22 } },
      { host: hosts.lola, glb: gB, palette: { Hair: 0x161114, Skin: 0x7a482b, Shirt: 0xe6b34a, Pants: 0x1b1a22 } },
    ];

    configs.forEach(({ host, glb, palette }) => {
      const root = SkeletonUtils.clone(glb.scene);
      let sm = null;
      root.traverse(o => { if (o.isSkinnedMesh) sm = o; });
      if (sm && sm.geometry.attributes._slot) {
        const ex = sm.userData || {};
        const slots = ex.slots || [];
        const baseColors = (ex.colors || []).map(c => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace));
        const slotAttr = sm.geometry.attributes._slot;
        const col = new Float32Array(slotAttr.count * 3);
        const pal = baseColors.map((c, i) => palette[slots[i]] !== undefined ? new THREE.Color(palette[slots[i]]) : c);
        for (let i = 0; i < slotAttr.count; i++) {
          const c = pal[slotAttr.getX(i)] || pal[0] || new THREE.Color(0xcccccc);
          col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        }
        const geo = sm.geometry.clone();
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        sm.geometry = geo;
        sm.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.02 });
        sm.frustumCulled = false;
      }

      // Normalize scale and seat neatly behind the broadcast console
      root.scale.setScalar(0.86);
      root.position.y = -0.18; // Seated height behind console
      host.group.add(root);
      addHeadphones(host.group, 1.44);

      if (idleClip) {
        host.mixer = new THREE.AnimationMixer(root);
        const act = host.mixer.clipAction(idleClip);
        act.timeScale = 0.85;
        act.play();
      }
    });
  } catch (_) {
    // Graceful procedural fallback if GLB fails to load
    [
      { host: hosts.mimi, skin: 0xe8be9e, outfit: 0xc92335, hair: 0x3b2316 },
      { host: hosts.lola, skin: 0x7a482b, outfit: 0xe6b34a, hair: 0x161114 },
    ].forEach(({ host, skin, outfit, hair }) => {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.62, 12), new THREE.MeshStandardMaterial({ color: outfit, roughness: 0.6 }));
      torso.position.y = 0.92;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.6 }));
      head.position.y = 1.38;
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: hair, roughness: 0.8 }));
      hairCap.position.y = 1.4;
      host.group.add(torso, head, hairCap);
      addHeadphones(host.group, 1.44);
    });
  }
}
