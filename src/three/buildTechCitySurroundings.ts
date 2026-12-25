import * as THREE from 'three';
import { CITY_PLOT_CONFIGS, CITY_PLOT_ORDER, type CityPlotKey } from '../data/economyV2';
import type { ExpansionState } from '../data/expansionPhases';

export interface TechCityRig {
  root: THREE.Group;
  plotHitBoxes: Record<CityPlotKey, THREE.Mesh>;
  syncState: (expansion: ExpansionState, activeDeliveriesCount: number, activeDroneDeliveriesCount: number) => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

function createRoadAsphaltTexture(maxAnisotropy: number, dashedHorizontal: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#181c24';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle asphalt grain
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Edge brass-tinted road shoulder lines
  ctx.fillStyle = 'rgba(214, 168, 90, 0.45)';
  if (dashedHorizontal) {
    ctx.fillRect(0, 14, 256, 4);
    ctx.fillRect(0, 238, 256, 4);
    // Center dashed line
    ctx.fillStyle = 'rgba(248, 250, 252, 0.58)';
    for (let x = 16; x < 256; x += 48) {
      ctx.fillRect(x, 125, 26, 6);
    }
  } else {
    ctx.fillRect(14, 0, 4, 256);
    ctx.fillRect(238, 0, 4, 256);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.58)';
    for (let y = 16; y < 256; y += 48) {
      ctx.fillRect(125, y, 6, 26);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createHelipadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, 256, 256);

  // Outer brass circle
  ctx.strokeStyle = '#D6A85A';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();

  // Inner emerald dashed ring
  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(128, 128, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp H mark
  ctx.fillStyle = '#FAF6EF';
  ctx.fillRect(86, 72, 20, 112);
  ctx.fillRect(150, 72, 20, 112);
  ctx.fillRect(86, 118, 84, 20);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

interface CompositeVehicleRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  beacon: THREE.Mesh;
  brakeMat: THREE.MeshStandardMaterial;
  halfLen: number;
}

function addAlloyWheelSet(
  group: THREE.Group,
  positions: Array<[number, number, number]>,
  radius: number,
  width: number
): THREE.Mesh[] {
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0d1015,
    roughness: 0.88,
    metalness: 0.14,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd6c3a3,
    roughness: 0.28,
    metalness: 0.85,
  });
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 14);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.025, 10);
  rimGeo.rotateZ(Math.PI / 2);

  const wheels: THREE.Mesh[] = [];
  for (const [wx, wy, wz] of positions) {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.position.set(wx, wy, wz);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.add(rim);
    group.add(tire);
    wheels.push(tire);
  }
  return wheels;
}

function buildCompositeElectricTruck(accentHex: number): CompositeVehicleRig {
  const group = new THREE.Group();

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.55,
    metalness: 0.48,
  });
  const cabMat = new THREE.MeshStandardMaterial({
    color: 0x222733,
    roughness: 0.28,
    metalness: 0.58,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0a1623,
    roughness: 0.1,
    metalness: 0.88,
  });
  const containerMat = new THREE.MeshStandardMaterial({
    color: 0xeae5db,
    roughness: 0.38,
    metalness: 0.22,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.4,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd6a85a,
    roughness: 0.28,
    metalness: 0.85,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfef08a,
    emissiveIntensity: 1.65,
    roughness: 0.18,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
    roughness: 0.22,
  });

  // Lower chassis frame + side skirts
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 2.75), chassisMat);
  chassis.position.set(0, 0.3, 0);
  group.add(chassis);

  // Aerodynamic front cab + sloped hood nose
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.88, 0.86), cabMat);
  cab.position.set(0, 0.8, 0.88);
  group.add(cab);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.46, 0.3), cabMat);
  nose.position.set(0, 0.58, 1.38);
  group.add(nose);

  // Roof aero spoiler fairing
  const fairing = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.22, 0.58), cabMat);
  fairing.position.set(0, 1.28, 0.72);
  fairing.rotation.x = 0.22;
  group.add(fairing);

  // Tinted panoramic windshield + side windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.38, 0.08), glassMat);
  windshield.position.set(0, 0.94, 1.32);
  windshield.rotation.x = -0.18;
  group.add(windshield);

  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.32, 0.54), glassMat);
  sideGlass.position.set(0, 0.95, 0.94);
  group.add(sideGlass);

  // Side mirrors
  for (const sx of [-0.66, 0.66]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.08), chassisMat);
    mirror.position.set(sx, 0.88, 1.22);
    group.add(mirror);
  }

  // Front LED headlights & brass grille strip
  const headlights = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.06), headlightMat);
  headlights.position.set(0, 0.54, 1.54);
  group.add(headlights);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.05), brassMat);
  grille.position.set(0, 0.42, 1.54);
  group.add(grille);

  // Cargo container box + top brass rails + side stripes
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.12, 1.72), containerMat);
  cargo.position.set(0, 0.98, -0.48);
  group.add(cargo);

  const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 1.66), brassMat);
  trimL.position.set(-0.62, 1.0, -0.48);
  group.add(trimL);
  const trimR = trimL.clone();
  trimR.position.x = 0.62;
  group.add(trimR);

  const accentStripeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.62), accentMat);
  accentStripeL.position.set(-0.62, 0.78, -0.48);
  group.add(accentStripeL);
  const accentStripeR = accentStripeL.clone();
  accentStripeR.position.x = 0.62;
  group.add(accentStripeR);

  // Rear red brake taillights
  const tailLights = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.06), brakeMat);
  tailLights.position.set(0, 0.48, -1.36);
  group.add(tailLights);

  // Roof status beacon
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.2), accentMat);
  beacon.position.set(0, 1.42, 0.85);
  group.add(beacon);

  const wheels = addAlloyWheelSet(
    group,
    [
      [-0.6, 0.25, 0.9],
      [0.6, 0.25, 0.9],
      [-0.6, 0.25, -0.82],
      [0.6, 0.25, -0.82],
    ],
    0.25,
    0.19
  );

  return { group, wheels, beacon, brakeMat, halfLen: 1.55 };
}

function buildCompositeElectricSedan(bodyHex: number, accentHex: number): CompositeVehicleRig {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyHex,
    roughness: 0.24,
    metalness: 0.62,
  });
  const lowerMat = new THREE.MeshStandardMaterial({
    color: 0x12151c,
    roughness: 0.55,
    metalness: 0.42,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0a1624,
    roughness: 0.08,
    metalness: 0.9,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd6a85a,
    roughness: 0.26,
    metalness: 0.86,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfef08a,
    emissiveIntensity: 1.7,
    roughness: 0.16,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xef4444,
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });

  // Lower rocker skirt
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.16, 2.3), lowerMat);
  skirt.position.set(0, 0.24, 0);
  group.add(skirt);

  // Main sculpted lower body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.36, 2.38), bodyMat);
  body.position.set(0, 0.48, 0);
  group.add(body);

  // Tapered panoramic glass greenhouse cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 1.18), glassMat);
  cabin.position.set(0, 0.8, -0.06);
  group.add(cabin);

  // Sleek painted roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.07, 0.92), bodyMat);
  roof.position.set(0, 0.98, -0.08);
  group.add(roof);

  // Brushed-brass beltline trim on sides
  const belt = new THREE.Mesh(new THREE.BoxGeometry(1.09, 0.04, 2.1), brassMat);
  belt.position.set(0, 0.63, 0);
  group.add(belt);

  // Full-width EV headlight bar & rear LED brake bar
  const headlights = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.05), headlightMat);
  headlights.position.set(0, 0.49, 1.2);
  group.add(headlights);

  const tailLights = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 0.05), brakeMat);
  tailLights.position.set(0, 0.52, -1.2);
  group.add(tailLights);

  // Subtle rear lip spoiler (doubles as beacon ref)
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.14), accentMat);
  beacon.position.set(0, 0.69, -1.12);
  group.add(beacon);

  const wheels = addAlloyWheelSet(
    group,
    [
      [-0.53, 0.21, 0.74],
      [0.53, 0.21, 0.74],
      [-0.53, 0.21, -0.74],
      [0.53, 0.21, -0.74],
    ],
    0.21,
    0.16
  );

  return { group, wheels, beacon, brakeMat, halfLen: 1.28 };
}

function buildCompositeCityShuttle(accentHex: number): CompositeVehicleRig {
  const group = new THREE.Group();

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x26231f,
    roughness: 0.34,
    metalness: 0.45,
  });
  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xf1ece2,
    roughness: 0.35,
    metalness: 0.22,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x142636,
    emissive: 0x1e293b,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.8,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd6a85a,
    roughness: 0.26,
    metalness: 0.85,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfde68a,
    emissiveIntensity: 1.65,
    roughness: 0.18,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
    roughness: 0.22,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });

  // Lower dark bumper chassis
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.32, 2.52), shellMat);
  base.position.set(0, 0.36, 0);
  group.add(base);

  // Warm panoramic mid-window band
  const glassBand = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.48, 2.38), glassMat);
  glassBand.position.set(0, 0.76, 0);
  group.add(glassBand);

  // Warm ivory rounded roof canopy
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.2, 2.44), ivoryMat);
  roof.position.set(0, 1.08, 0);
  group.add(roof);

  // Brass side trim rails
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.06, 2.46), brassMat);
  rail.position.set(0, 0.52, 0);
  group.add(rail);

  // Autonomous LiDAR sensor puck on roof
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 12), accentMat);
  beacon.position.set(0, 1.24, 0.35);
  group.add(beacon);

  // Front headlights & rear brake taillights
  const headlights = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.1, 0.06), headlightMat);
  headlights.position.set(0, 0.42, 1.28);
  group.add(headlights);

  const tailLights = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.11, 0.06), brakeMat);
  tailLights.position.set(0, 0.42, -1.28);
  group.add(tailLights);

  const wheels = addAlloyWheelSet(
    group,
    [
      [-0.56, 0.22, 0.8],
      [0.56, 0.22, 0.8],
      [-0.56, 0.22, -0.8],
      [0.56, 0.22, -0.8],
    ],
    0.22,
    0.17
  );

  return { group, wheels, beacon, brakeMat, halfLen: 1.35 };
}

function buildCompositeCargoDrone(): {
  group: THREE.Group;
  rotors: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1c212b,
    roughness: 0.35,
    metalness: 0.68,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd6a85a,
    roughness: 0.24,
    metalness: 0.86,
  });
  const podMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.35,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.65,
    roughness: 0.2,
    metalness: 0.5,
  });

  // Central fuselage
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 0.9), bodyMat);
  body.position.y = 0.58;
  group.add(body);

  // Underslung cargo pod
  const pod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.62), podMat);
  pod.position.y = 0.26;
  group.add(pod);

  // Landing skids
  const skidGeo = new THREE.BoxGeometry(0.08, 0.06, 0.95);
  const skidL = new THREE.Mesh(skidGeo, brassMat);
  skidL.position.set(-0.42, 0.04, 0);
  group.add(skidL);
  const skidR = skidL.clone();
  skidR.position.x = 0.42;
  group.add(skidR);

  // 4 diagonal arms & spinning rotors
  const rotors: THREE.Mesh[] = [];
  const armOffsets: Array<[number, number]> = [
    [-0.78, -0.78],
    [0.78, -0.78],
    [-0.78, 0.78],
    [0.78, 0.78],
  ];
  const rotorGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.03, 14);
  const armGeo = new THREE.BoxGeometry(0.95, 0.07, 0.1);
  for (let i = 0; i < armOffsets.length; i++) {
    const [ax, az] = armOffsets[i];
    const arm = new THREE.Mesh(armGeo, brassMat);
    arm.position.set(ax * 0.5, 0.62, az * 0.5);
    arm.rotation.y = Math.atan2(ax, az);
    group.add(arm);

    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 10), bodyMat);
    motor.position.set(ax, 0.68, az);
    group.add(motor);

    const rotor = new THREE.Mesh(rotorGeo, rotorMat);
    rotor.position.set(ax, 0.78, az);
    group.add(rotor);
    rotors.push(rotor);
  }

  return { group, rotors };
}

function buildTowerCraneRig(): { group: THREE.Group; jibPivot: THREE.Group } {
  const group = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xe6b450,
    roughness: 0.42,
    metalness: 0.52,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x222630,
    roughness: 0.55,
    metalness: 0.6,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Base pad & scaffolding perimeter
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 6.8), darkSteel);
  base.position.y = 0.09;
  group.add(base);

  // Corner scaffolding poles
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8);
  const corners: Array<[number, number]> = [
    [-2.8, -2.8],
    [2.8, -2.8],
    [-2.8, 2.8],
    [2.8, 2.8],
  ];
  for (const [cx, cz] of corners) {
    const pole = new THREE.Mesh(poleGeo, yellowMat);
    pole.position.set(cx, 1.6, cz);
    group.add(pole);
  }

  // Crane mast
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.4, 0.55), yellowMat);
  mast.position.set(-2.1, 3.2, -2.1);
  group.add(mast);

  // Rotating jib assembly
  const jibPivot = new THREE.Group();
  jibPivot.position.set(-2.1, 6.3, -2.1);
  const jib = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.34, 0.38), yellowMat);
  jib.position.set(1.6, 0, 0);
  jibPivot.add(jib);

  const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.72), darkSteel);
  counterWeight.position.set(-1.3, 0.05, 0);
  jibPivot.add(counterWeight);

  const hookCable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), darkSteel);
  hookCable.position.set(3.4, -1.3, 0);
  jibPivot.add(hookCable);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), beaconMat);
  beacon.position.set(0, 0.45, 0);
  jibPivot.add(beacon);

  group.add(jibPivot);
  return { group, jibPivot };
}

export function buildTechCitySurroundings(maxAnisotropy: number): TechCityRig {
  const root = new THREE.Group();
  root.name = 'RAXDEV_TechCity_Surroundings';

  const disposableTextures: THREE.Texture[] = [];

  // 1. Extended Grounded Urban Terrain (eliminates floating void slab)
  const outerGroundMat = new THREE.MeshStandardMaterial({
    color: 0x0c1018,
    roughness: 0.92,
    metalness: 0.08,
  });
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.32;
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // Subtle architectural district plinth surrounding HQ + wings + plots
  const districtPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(92, 0.14, 72),
    new THREE.MeshStandardMaterial({
      color: 0x11151f,
      roughness: 0.86,
      metalness: 0.14,
    })
  );
  districtPlinth.position.set(0, -0.24, -1);
  districtPlinth.receiveShadow = true;
  root.add(districtPlinth);

  // 2. Multi-Lane Perimeter Road Loop & South Entry Boulevard (frames HQ + Wings + North Campus cleanly!)
  const roadTexH = createRoadAsphaltTexture(maxAnisotropy, true);
  roadTexH.repeat.set(14, 1);
  const roadTexV = createRoadAsphaltTexture(maxAnisotropy, false);
  roadTexV.repeat.set(1, 8);
  disposableTextures.push(roadTexH, roadTexV);

  const roadMatH = new THREE.MeshStandardMaterial({
    map: roadTexH,
    roughness: 0.85,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadMatV = new THREE.MeshStandardMaterial({
    map: roadTexV,
    roughness: 0.85,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadCornerMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    roughness: 0.86,
    metalness: 0.08,
  });

  // South Boulevard (z = 15.2, x = -36.5..+36.5)
  const roadSouth = new THREE.Mesh(new THREE.PlaneGeometry(73, 3.6), roadMatH);
  roadSouth.rotation.x = -Math.PI / 2;
  roadSouth.position.set(0, -0.14, 15.2);
  root.add(roadSouth); roadSouth.userData.staro = true;

  // North Perimeter Road (z = -27.0, x = -36.5..+36.5)
  const roadNorth = new THREE.Mesh(new THREE.PlaneGeometry(73, 3.6), roadMatH);
  roadNorth.rotation.x = -Math.PI / 2;
  roadNorth.position.set(0, -0.14, -27.0);
  root.add(roadNorth); roadNorth.userData.staro = true;

  // West & East Perimeter Avenues (x = ±36.5, z = -27.0..+15.2)
  const roadWest = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 42.2), roadMatV);
  roadWest.rotation.x = -Math.PI / 2;
  roadWest.position.set(-36.5, -0.14, -5.9);
  root.add(roadWest); roadWest.userData.staro = true;

  const roadEast = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 42.2), roadMatV);
  roadEast.rotation.x = -Math.PI / 2;
  roadEast.position.set(36.5, -0.14, -5.9);
  root.add(roadEast); roadEast.userData.staro = true;

  // South Highway Entry Spur (x = 0, z = +15.2..+41.5)
  const roadSpur = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 27.6), roadMatV);
  roadSpur.rotation.x = -Math.PI / 2;
  roadSpur.position.set(0, -0.14, 28.4);
  root.add(roadSpur); roadSpur.userData.staro = true;

  // 2B. Multi-Lane East-West Regional Highway (z = 41.5, x = -104..+104)
  const hwyTex = createRoadAsphaltTexture(maxAnisotropy, true);
  hwyTex.repeat.set(32, 1);
  disposableTextures.push(hwyTex);
  const hwyMat = new THREE.MeshStandardMaterial({
    map: hwyTex,
    roughness: 0.84,
    metalness: 0.09,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // North carriageway (Westbound 2 lanes: z = 38.2 & 40.0) & South carriageway (Eastbound 2 lanes: z = 43.0 & 44.8)
  const hwyNorthLane = new THREE.Mesh(new THREE.PlaneGeometry(212, 4.6), hwyMat);
  hwyNorthLane.rotation.x = -Math.PI / 2;
  hwyNorthLane.position.set(0, -0.145, 39.1);
  root.add(hwyNorthLane); hwyNorthLane.userData.staro = true;

  const hwySouthLane = new THREE.Mesh(new THREE.PlaneGeometry(212, 4.6), hwyMat);
  hwySouthLane.rotation.x = -Math.PI / 2;
  hwySouthLane.position.set(0, -0.145, 43.9);
  root.add(hwySouthLane); hwySouthLane.userData.staro = true;

  // Highway interchange apron & flared merge lanes at x = 0, z = 38.2..44.8
  const interchangePad = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 10.2), roadCornerMat);
  interchangePad.rotation.x = -Math.PI / 2;
  interchangePad.position.set(0, -0.138, 41.2);
  root.add(interchangePad); interchangePad.userData.staro = true;

  // Central Highway Brushed-Brass Median Divider (split cleanly around x = 0 interchange)
  const medianMat = new THREE.MeshStandardMaterial({
    color: 0x262b34,
    roughness: 0.55,
    metalness: 0.5,
  });
  const hwyBrassMat = new THREE.MeshStandardMaterial({
    color: 0xd6a85a,
    roughness: 0.28,
    metalness: 0.85,
  });
  const hwySignGlowMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.25,
    roughness: 0.25,
  });
  for (const side of [-1, 1]) {
    const segLen = 96;
    const cx = side * (6.2 + segLen / 2);
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.42, 0.52), medianMat);
    barrier.position.set(cx, 0.06, 41.5);
    root.add(barrier);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.1, 0.58), hwyBrassMat);
    rail.position.set(cx, 0.28, 41.5);
    root.add(rail);
  }

  // Two Overhead Highway Sign Gantries flanking the RXHQ Interchange (x = ±16)
  for (const gx of [-16, 16]) {
    const gantry = new THREE.Group();
    gantry.position.set(gx, -0.14, 41.5);
    const colGeo = new THREE.BoxGeometry(0.45, 4.6, 0.45);
    const colN = new THREE.Mesh(colGeo, medianMat);
    colN.position.set(0, 2.3, -4.6);
    const colS = new THREE.Mesh(colGeo, medianMat);
    colS.position.set(0, 2.3, 4.6);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 9.8), medianMat);
    beam.position.set(0, 4.45, 0);
    const brassStrip = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 9.4), hwyBrassMat);
    brassStrip.position.set(0, 4.7, 0);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 3.8), medianMat);
    signBoard.position.set(0, 4.35, 0);
    const signGlow = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 3.2), hwySignGlowMat);
    signGlow.position.set(0, 4.38, 0);
    gantry.add(colN, colS, beam, brassStrip, signBoard, signGlow);
    root.add(gantry);
  }

  // 2C. Logistics Cargo Loading Ramp & Drive-Through Turnout Bay (x = +10.5, z = 19.3..23.5)
  const dockApron = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 6.2), roadCornerMat);
  dockApron.rotation.x = -Math.PI / 2;
  dockApron.position.set(10.5, -0.136, 19.3);
  root.add(dockApron); dockApron.userData.staro = true;

  // Entry & Exit Turnout Lanes connecting South Boulevard (z=15.2) to Loading Bay (z=19.3)
  for (const tx of [5.5, 15.5]) {
    const connector = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 4.4), roadCornerMat);
    connector.rotation.x = -Math.PI / 2;
    connector.position.set(tx, -0.137, 17.3);
    root.add(connector); connector.userData.staro = true;
  }

  // Composite 3D Loading Ramp Platform, Canopy, Pallets & Dynamic Dock Indicator
  const loadingRampGroup = new THREE.Group();
  loadingRampGroup.position.set(10.5, -0.14, 22.3);
  const rampConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x222731,
    roughness: 0.78,
    metalness: 0.22,
  });
  const rampSteelMat = new THREE.MeshStandardMaterial({
    color: 0x333a48,
    roughness: 0.42,
    metalness: 0.68,
  });
  const dockStatusMat = new THREE.MeshStandardMaterial({
    color: 0xf5b951,
    emissive: 0xf5b951,
    emissiveIntensity: 0.8,
    roughness: 0.25,
  });

  // Main raised concrete deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.82, 3.4), rampConcreteMat);
  deck.position.set(0, 0.41, 0);
  loadingRampGroup.add(deck);

  // Brushed-brass front dock safety lip & rubber bumpers facing north (z = -1.72)
  const dockLip = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.14, 0.16), hwyBrassMat);
  dockLip.position.set(0, 0.82, -1.7);
  loadingRampGroup.add(dockLip);
  for (const bx of [-2.4, -0.8, 0.8, 2.4]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.22), medianMat);
    bumper.position.set(bx, 0.52, -1.78);
    loadingRampGroup.add(bumper);
  }

  // Inclined steel forklift loading ramp on East flank (descends smoothly to ground)
  const inclinedRamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 2.0), rampSteelMat);
  inclinedRamp.position.set(5.2, 0.36, 0.2);
  inclinedRamp.rotation.z = -0.255;
  loadingRampGroup.add(inclinedRamp);

  // Overhead Logistics Canopy with 4 steel pillars & brass fascia
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.24, 4.4), rampSteelMat);
  canopyRoof.position.set(0, 3.35, -0.45);
  loadingRampGroup.add(canopyRoof);
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(8.34, 0.14, 4.54), hwyBrassMat);
  canopyTrim.position.set(0, 3.5, -0.45);
  loadingRampGroup.add(canopyTrim);

  // Dynamic Dock Status Light Bar on front fascia (turns bright emerald during loading!)
  const dockStatusBar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 0.16), dockStatusMat);
  dockStatusBar.position.set(0, 3.22, -2.68);
  loadingRampGroup.add(dockStatusBar);

  for (const [px, pz] of [
    [-3.5, 1.3],
    [3.5, 1.3],
    [-3.5, -1.4],
    [3.5, -1.4],
  ]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.6, 0.24), rampSteelMat);
    pillar.position.set(px, 2.05, pz);
    loadingRampGroup.add(pillar);
  }

  // Stacked staged cargo crates on the loading platform
  const crateEmeraldMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.35,
  });
  const stagedCrates: Array<[number, number, number, number]> = [
    [-2.4, 1.12, 0.6, 0x34d399],
    [-1.4, 1.12, 0.7, 0xd6a85a],
    [-1.9, 1.72, 0.65, 0x38bdf8],
    [2.2, 1.12, 0.55, 0xd6a85a],
  ];
  for (const [cx, cy, cz, col] of stagedCrates) {
    const cm = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.58, 0.74),
      new THREE.MeshStandardMaterial({
        color: col,
        roughness: 0.42,
        metalness: 0.4,
      })
    );
    cm.position.set(cx, cy, cz);
    loadingRampGroup.add(cm);
  }

  // Animated Cargo Crate that slides out along the ramp toward a docked delivery van
  const animatedLoadingCrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.62, 0.76),
    crateEmeraldMat
  );
  animatedLoadingCrate.position.set(0, 1.14, 0.4);
  loadingRampGroup.add(animatedLoadingCrate);

  root.add(loadingRampGroup); loadingRampGroup.userData.staro = true;

  // 4 Intersection Pads + Realistic Crosswalks & Granite Curbs
  const cornerCoords: Array<[number, number]> = [
    [-36.5, 15.2],
    [36.5, 15.2],
    [-36.5, -27.0],
    [36.5, -27.0],
    [0, 15.2],
  ];
  for (const [cx, cz] of cornerCoords) {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), roadCornerMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(cx, -0.135, cz);
    root.add(pad); pad.userData.staro = true;
  }

  // Crisp Zebra Crosswalk Stripes at Main HQ Boulevard Intersection (0, 15.2)
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd3,
    roughness: 0.72,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const stripeGeoH = new THREE.PlaneGeometry(1.1, 0.28);
  const stripeGeoV = new THREE.PlaneGeometry(0.28, 1.1);
  for (let s = -2; s <= 2; s++) {
    // West & East crosswalks across South Blvd
    for (const wx of [-2.85, 2.85]) {
      const st = new THREE.Mesh(stripeGeoH, stripeMat);
      st.rotation.x = -Math.PI / 2;
      st.position.set(wx, -0.131, 15.2 + s * 0.56);
      root.add(st); st.userData.staro = true;
    }
    // South crosswalk across Highway Spur
    const stS = new THREE.Mesh(stripeGeoV, stripeMat);
    stS.rotation.x = -Math.PI / 2;
    stS.position.set(s * 0.62, -0.131, 17.85);
    root.add(stS); stS.userData.staro = true;
  }

  // Raised Granite Sidewalk Curbs along South Boulevard (warm architectural street edge)
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x26231e,
    roughness: 0.76,
    metalness: 0.18,
  });
  for (const [cx, len] of [
    [-19.5, 30.0],
    [19.5, 30.0],
  ]) {
    const curbN = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.45), curbMat);
    curbN.position.set(cx, -0.12, 13.2);
    root.add(curbN); curbN.userData.staro = true;
  }

  // 3. Pedestrian Emerald Plaza, Reflective Water Canal, Benches & Warm Bollards (Front Approach z = 11.2)
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0x1b1916,
    roughness: 0.7,
    metalness: 0.18,
  });
  const frontPlaza = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.14, 3.8), plazaMat);
  frontPlaza.position.set(0, -0.12, 11.2);
  root.add(frontPlaza); frontPlaza.userData.staro = true;

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0b3b49,
    emissive: 0x064e3b,
    emissiveIntensity: 0.28,
    roughness: 0.1,
    metalness: 0.84,
  });
  const waterCanal = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.06, 1.25), waterMat);
  waterCanal.position.set(0, -0.05, 11.2);
  root.add(waterCanal); waterCanal.userData.staro = true;

  const brassRimMat = new THREE.MeshStandardMaterial({
    color: 0xd6a85a,
    roughness: 0.28,
    metalness: 0.86,
  });
  const canalRimN = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.12, 0.14), brassRimMat);
  canalRimN.position.set(0, -0.02, 10.52);
  root.add(canalRimN); canalRimN.userData.staro = true;
  const canalRimS = canalRimN.clone();
  canalRimS.position.z = 11.88;
  root.add(canalRimS); canalRimS.userData.staro = true;

  // Warm Timber & Brass Architectural Plaza Benches flanking the reflective canal
  const woodBenchMat = new THREE.MeshStandardMaterial({
    color: 0x7c5433,
    roughness: 0.65,
    metalness: 0.1,
  });
  for (const bx of [-7.1, 7.1]) {
    const bench = new THREE.Group();
    bench.position.set(bx, -0.05, 11.2);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 1.75), woodBenchMat);
    seat.position.y = 0.34;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.12), brassRimMat);
    leg1.position.set(0, 0.16, -0.68);
    const leg2 = leg1.clone();
    leg2.position.z = 0.68;
    bench.add(seat, leg1, leg2);
    root.add(bench); bench.userData.staro = true;
  }

  // Warm Glowing Pathway Bollards lining the front plaza & boulevard approach
  const bollardBodyMat = new THREE.MeshStandardMaterial({
    color: 0x221f1a,
    roughness: 0.45,
    metalness: 0.7,
  });
  const bollardGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf5b951,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  for (const [px, pz] of [
    [-8.2, 12.6], [-4.2, 12.6], [4.2, 12.6], [8.2, 12.6],
    [-8.2, 9.8], [8.2, 9.8],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.62, 8), bollardBodyMat);
    post.position.set(px, 0.26, pz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 8), bollardGlowMat);
    cap.position.set(px, 0.56, pz);
    root.add(post, cap); post.userData.staro = cap.userData.staro = true;
  }

  // 4. Instanced 2-Tier Sculpted Pine/Cypress Tree Groves (richer multi-layered silhouettes)
  const treePositions: Array<[number, number]> = [
    [-16.5, 11.4], [-13.2, 11.8], [-19.5, 11.6], [-10.0, 11.6],
    [9.8, 11.4], [19.8, 11.5], [23.2, 11.4], [27.0, 11.6],
    [-31.5, 11.6], [-34.0, 21.5], [-33.0, 25.5], [-17.0, 22.8],
    [10.0, 29.2], [14.6, 29.6], [33.2, 22.0], [34.2, 25.2],
    [-28.5, -14.0], [-25.0, -18.5], [-29.0, -22.0], [-22.5, -22.5],
    [-14.0, -31.0], [-5.0, -31.5], [6.5, -31.2], [17.0, -31.0],
    [-41.2, -10.0], [-41.8, 4.0], [41.2, -10.0], [41.5, 4.5],
    [-24.0, 34.0], [-12.0, 34.2], [12.0, 34.0], [24.0, 34.2],
    [-41.5, 22.0], [41.5, 22.0],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.23, 1.3, 7);
  trunkGeo.translate(0, 0.65, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x422e20, roughness: 0.9, metalness: 0.05 });
  const lowerCanopyGeo = new THREE.ConeGeometry(1.12, 2.05, 8);
  lowerCanopyGeo.translate(0, 1.85, 0);
  const upperCanopyGeo = new THREE.ConeGeometry(0.76, 1.95, 8);
  upperCanopyGeo.translate(0, 3.05, 0);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x22684d, roughness: 0.76, metalness: 0.05 });

  const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const lowerCanopiesInst = new THREE.InstancedMesh(lowerCanopyGeo, canopyMat, treePositions.length);
  const upperCanopiesInst = new THREE.InstancedMesh(upperCanopyGeo, canopyMat, treePositions.length);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  for (let i = 0; i < treePositions.length; i++) {
    const [tx, tz] = treePositions[i];
    const s = 0.84 + ((i * 37) % 34) / 100;
    dummy.position.set(tx, -0.18, tz);
    dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0);
    dummy.scale.set(s, s * (0.92 + (i % 3) * 0.09), s);
    dummy.updateMatrix();
    trunksInst.setMatrixAt(i, dummy.matrix);
    lowerCanopiesInst.setMatrixAt(i, dummy.matrix);
    upperCanopiesInst.setMatrixAt(i, dummy.matrix);
    tmpColor.setHSL(0.41 + ((i % 5) - 2) * 0.016, 0.46, 0.22 + (i % 4) * 0.032);
    lowerCanopiesInst.setColorAt(i, tmpColor);
    tmpColor.offsetHSL(0.01, 0.04, 0.05);
    upperCanopiesInst.setColorAt(i, tmpColor);
  }
  trunksInst.computeBoundingSphere();
  lowerCanopiesInst.computeBoundingSphere();
  upperCanopiesInst.computeBoundingSphere();
  root.add(trunksInst, lowerCanopiesInst, upperCanopiesInst); trunksInst.userData.staro = lowerCanopiesInst.userData.staro = upperCanopiesInst.userData.staro = true;

  // 4B. Architectural Obsidian & Brushed-Brass Perimeter Tech-City Skyline Towers
  // Placed well outside the playable campus (|x| >= 49 or z <= -38 or z >= 54) for rich atmospheric depth!
  const skylineSpecs: Array<[number, number, number, number, number, number]> = [
    // [x, z, w, h, d, accentHex]
    [-54, -36, 9.5, 18, 9.0, 0xf5b951],
    [-36, -44, 11.0, 24, 9.5, 0x34d399],
    [-16, -46, 12.5, 29, 10.0, 0xf5b951],
    [8, -47, 10.5, 22, 9.5, 0x38bdf8],
    [28, -45, 11.5, 26, 9.5, 0xf5b951],
    [52, -37, 10.0, 20, 9.0, 0x34d399],
    [-56, -12, 9.5, 16, 11.0, 0x38bdf8],
    [-55, 12, 10.0, 21, 10.5, 0xf5b951],
    [-56, 30, 9.0, 15, 9.5, 0x34d399],
    [56, -10, 9.5, 19, 11.0, 0xf5b951],
    [55, 14, 10.5, 23, 10.0, 0x34d399],
    [56, 31, 9.0, 14, 9.5, 0x38bdf8],
    [-46, 56, 11.0, 16, 9.0, 0xf5b951],
    [-22, 58, 10.0, 13, 8.5, 0x34d399],
    [22, 58, 10.5, 15, 8.5, 0xf5b951],
    [48, 56, 11.5, 18, 9.0, 0x38bdf8],
  ];
  const towerBodyMat = new THREE.MeshStandardMaterial({
    color: 0x151821,
    roughness: 0.62,
    metalness: 0.42,
  });
  const towerWarmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf5b951,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const towerEmeraldWindowMat = new THREE.MeshStandardMaterial({
    color: 0xa7f3d0,
    emissive: 0x34d399,
    emissiveIntensity: 0.78,
    roughness: 0.25,
  });
  const towerCyanWindowMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.78,
    roughness: 0.25,
  });

  const skylineGroup = new THREE.Group();
  skylineGroup.name = 'TechCitySkyline';
  for (let i = 0; i < skylineSpecs.length; i++) {
    const [sx, sz, sw, sh, sd, accent] = skylineSpecs[i];
    const tower = new THREE.Group();
    tower.position.set(sx, -0.32, sz);

    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), towerBodyMat);
    baseMesh.position.y = sh / 2;
    tower.add(baseMesh);

    // Architectural stepped upper crown + brushed-brass cornice
    const crownH = sh * 0.22;
    const crownMesh = new THREE.Mesh(
      new THREE.BoxGeometry(sw * 0.72, crownH, sd * 0.72),
      towerBodyMat
    );
    crownMesh.position.y = sh + crownH / 2;
    tower.add(crownMesh);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.35, 0.28, sd + 0.35), brassRimMat);
    cornice.position.y = sh;
    tower.add(cornice);

    // 3 warm glowing horizontal architectural window ribbons
    const winMat =
      accent === 0x34d399
        ? towerEmeraldWindowMat
        : accent === 0x38bdf8
          ? towerCyanWindowMat
          : towerWarmWindowMat;
    for (let f = 1; f <= 3; f++) {
      const wy = sh * (0.24 * f + 0.08);
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.14, 0.32, sd + 0.14), winMat);
      ribbon.position.y = wy;
      tower.add(ribbon);
    }

    skylineGroup.add(tower);
  }
  root.add(skylineGroup);

  // 5. Instanced Warm Brass Streetlamps + Subtle Ground Glow Pools along the Perimeter Boulevard
  const lampPositions: Array<[number, number]> = [
    [-28, 13.0], [-18, 13.0], [-8, 13.0], [8, 13.0], [18, 13.0], [28, 13.0],
    [-34.2, 6], [-34.2, -6], [-34.2, -18],
    [34.2, 6], [34.2, -6], [34.2, -18],
    [-22, -24.6], [-8, -24.6], [8, -24.6], [22, -24.6],
    [-3.1, 21.5], [3.1, 21.5], [-3.1, 30.5], [3.1, 30.5],
    [-26, 35.8], [-10, 35.8], [10, 35.8], [26, 35.8],
  ];
  const lampPoleGeo = new THREE.CylinderGeometry(0.06, 0.09, 2.8, 8);
  lampPoleGeo.translate(0, 1.4, 0);
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x262420, roughness: 0.42, metalness: 0.74 });
  const lampBulbGeo = new THREE.SphereGeometry(0.18, 8, 8);
  lampBulbGeo.translate(0, 2.85, 0);
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf5b951,
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });
  const lampPoolGeo = new THREE.CircleGeometry(1.55, 14);
  lampPoolGeo.rotateX(-Math.PI / 2);
  lampPoolGeo.translate(0, 0.03, 0);
  const lampPoolMat = new THREE.MeshBasicMaterial({
    color: 0xf5b951,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
  });

  const lampPoles = new THREE.InstancedMesh(lampPoleGeo, lampPoleMat, lampPositions.length);
  const lampBulbs = new THREE.InstancedMesh(lampBulbGeo, lampBulbMat, lampPositions.length);
  const lampPools = new THREE.InstancedMesh(lampPoolGeo, lampPoolMat, lampPositions.length);
  for (let i = 0; i < lampPositions.length; i++) {
    dummy.position.set(lampPositions[i][0], -0.16, lampPositions[i][1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(i, dummy.matrix);
    lampBulbs.setMatrixAt(i, dummy.matrix);
    lampPools.setMatrixAt(i, dummy.matrix);
  }
  lampPoles.computeBoundingSphere();
  lampBulbs.computeBoundingSphere();
  lampPools.computeBoundingSphere();
  root.add(lampPoles, lampBulbs, lampPools); lampPoles.userData.staro = lampBulbs.userData.staro = lampPools.userData.staro = true;

  // 6. 3D Cargo Drone Helipad (East-South Plaza) + Animated Cargo Drone
  const helipadGroup = new THREE.Group();
  helipadGroup.position.set(14.5, -0.14, 11.2);
  const heliBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 3.05, 0.26, 8),
    new THREE.MeshStandardMaterial({ color: 0x1a1e28, roughness: 0.52, metalness: 0.45 })
  );
  heliBase.position.y = 0.13;
  helipadGroup.add(heliBase);

  const heliTex = createHelipadTexture(maxAnisotropy);
  disposableTextures.push(heliTex);
  const heliTop = new THREE.Mesh(
    new THREE.CircleGeometry(2.55, 24),
    new THREE.MeshStandardMaterial({
      map: heliTex,
      roughness: 0.45,
      metalness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  heliTop.rotation.x = -Math.PI / 2;
  heliTop.position.y = 0.27;
  helipadGroup.add(heliTop);

  // Corner helipad beacon lights
  const heliBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x4ade80,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 8), heliBeaconMat);
    b.position.set(Math.cos(ang) * 2.5, 0.34, Math.sin(ang) * 2.5);
    helipadGroup.add(b);
  }
  root.add(helipadGroup); helipadGroup.userData.staro = true;

  const cargoDrone = buildCompositeCargoDrone();
  cargoDrone.group.position.set(13.2, 0.16, 13.0);
  root.add(cargoDrone.group); cargoDrone.group.userData.staro = true;

  // 7A. Campus Perimeter Vehicles (Autonomous City Shuttle + Executive EV Sedan on opposite sides of loop)
  const perimeterRigs = [
    {
      ...buildCompositeCityShuttle(0x38bdf8),
      progress: 0.18,
      baseSpeed: 0.022,
      curSpeed: 0.022,
      laneOffset: 0.8,
      yaw: Math.PI / 2,
    },
    {
      ...buildCompositeElectricSedan(0xd6a85a, 0x34d399),
      progress: 0.68,
      baseSpeed: 0.024,
      curSpeed: 0.024,
      laneOffset: 0.8,
      yaw: -Math.PI / 2,
    },
  ];
  for (const pr of perimeterRigs) {
    root.add(pr.group);
  }

  // 7B. Arriving -> Loading Ramp -> Departing Delivery Fleet (3 staggered electric trucks, 1/3 cycle apart)
  const dockFleetRigs = [
    { ...buildCompositeElectricTruck(0x4ade80), cycleTime: 0.0, curSpeedMult: 1, yaw: -Math.PI / 2 },
    { ...buildCompositeElectricTruck(0xf5b951), cycleTime: 16.0, curSpeedMult: 1, yaw: -Math.PI / 2 },
    { ...buildCompositeElectricTruck(0x38bdf8), cycleTime: 32.0, curSpeedMult: 1, yaw: -Math.PI / 2 },
  ];
  for (const df of dockFleetRigs) {
    root.add(df.group); df.group.userData.staro = true;
  }

  // 7C. Regional 4-Lane Highway Through-Traffic (Distinct EV Sedans, Autonomous Shuttles & E-Trucks in separated lanes!)
  // Westbound: outer slow lane z = 38.2, inner fast lane z = 40.0
  // Eastbound: inner fast lane z = 43.0, outer slow lane z = 44.8
  const highwayTrafficRigs = [
    { ...buildCompositeElectricTruck(0xf5b951), x: -72, z: 44.8, dir: 1, maxSpeed: 10.6, curSpeed: 10.6 },
    { ...buildCompositeElectricSedan(0x2d3748, 0x38bdf8), x: -12, z: 43.0, dir: 1, maxSpeed: 14.4, curSpeed: 14.4 },
    { ...buildCompositeCityShuttle(0x4ade80), x: 38, z: 44.8, dir: 1, maxSpeed: 10.8, curSpeed: 10.8 },
    { ...buildCompositeElectricSedan(0x7c2d12, 0xf5b951), x: 64, z: 43.0, dir: 1, maxSpeed: 14.2, curSpeed: 14.2 },
    { ...buildCompositeElectricTruck(0x38bdf8), x: 70, z: 38.2, dir: -1, maxSpeed: 10.8, curSpeed: 10.8 },
    { ...buildCompositeElectricSedan(0x1e3a5f, 0xa78bfa), x: 14, z: 40.0, dir: -1, maxSpeed: 14.2, curSpeed: 14.2 },
    { ...buildCompositeCityShuttle(0xf5b951), x: -36, z: 38.2, dir: -1, maxSpeed: 10.5, curSpeed: 10.5 },
    { ...buildCompositeElectricSedan(0x1f2937, 0x34d399), x: -78, z: 40.0, dir: -1, maxSpeed: 14.0, curSpeed: 14.0 },
  ];
  for (const ht of highwayTrafficRigs) {
    ht.group.rotation.y = ht.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    ht.group.position.set(ht.x, -0.145, ht.z);
    root.add(ht.group);
  }

  // 8. 4 Clickable Exterior City Plots (Deed Beacon -> Crane Construction -> Levels 1-3)
  const plotHitBoxes = {} as Record<CityPlotKey, THREE.Mesh>;
  const plotVisuals: Record<
    CityPlotKey,
    {
      deedGroup: THREE.Group;
      craneRig: { group: THREE.Group; jibPivot: THREE.Group };
      levelGroups: THREE.Group[];
      megaSpireStages?: THREE.Group[];
      megaSkyBeam?: THREE.Mesh;
    }
  > = {} as never;

  const obsidianPadMat = new THREE.MeshStandardMaterial({
    color: 0x151922,
    roughness: 0.65,
    metalness: 0.3,
  });
  const solarGlassMat = new THREE.MeshStandardMaterial({
    color: 0x132c4c,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.25,
    roughness: 0.14,
    metalness: 0.82,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x2c3444,
    roughness: 0.4,
    metalness: 0.72,
  });
  const coolantGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const emeraldGlowMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 0.85,
    roughness: 0.22,
  });
  const purpleGlowMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  for (const key of CITY_PLOT_ORDER) {
    const cfg = CITY_PLOT_CONFIGS[key];
    const plotRoot = new THREE.Group();
    plotRoot.position.set(cfg.worldX, -0.16, cfg.worldZ);
    root.add(plotRoot); plotRoot.userData.staro = true;

    // Base concrete/obsidian pad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.22, 8.4), obsidianPadMat);
    pad.position.y = 0.11;
    plotRoot.add(pad);

    // Brass border frame around the parcel
    const accentColor = new THREE.Color(cfg.accent);
    const frameMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.7,
    });
    const borderN = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.08, 0.14), frameMat);
    borderN.position.set(0, 0.24, -4.2);
    const borderS = borderN.clone();
    borderS.position.z = 4.2;
    const borderW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 8.6), frameMat);
    borderW.position.set(-4.2, 0.24, 0);
    const borderE = borderW.clone();
    borderE.position.x = 4.2;
    plotRoot.add(borderN, borderS, borderW, borderE);

    // Level 0: Purchasable Land Deed Beacon
    const deedGroup = new THREE.Group();
    const deedPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.8, 8), steelMat);
    deedPost.position.y = 1.1;
    deedGroup.add(deedPost);
    const deedCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.5,
      })
    );
    deedCrystal.position.y = 2.45;
    deedGroup.add(deedCrystal);
    plotRoot.add(deedGroup);

    // Construction Crane Overlay (visible while plot is actively building)
    const craneRig = buildTowerCraneRig();
    craneRig.group.position.y = 0.22;
    craneRig.group.visible = false;
    plotRoot.add(craneRig.group);

    // Level 1..3 composite facility tiers
    const levelGroups: THREE.Group[] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
    let megaSpireStages: THREE.Group[] | undefined;
    let megaSkyBeam: THREE.Mesh | undefined;

    if (key === 'west_solar') {
      // Lvl 1: 2 tilted solar arrays + brass stanchions
      for (const sx of [-2.0, 2.0]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.3, 8), brassRimMat);
        post.position.set(sx, 0.85, -1.6);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 2.2), solarGlassMat);
        panel.position.set(sx, 1.55, -1.6);
        panel.rotation.x = 0.34;
        levelGroups[0].add(post, panel);
      }
      // Lvl 2: Front solar arrays + emerald battery bank
      for (const sx of [-2.0, 2.0]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.3, 8), brassRimMat);
        post.position.set(sx, 0.85, 1.8);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 2.2), solarGlassMat);
        panel.position.set(sx, 1.55, 1.8);
        panel.rotation.x = 0.34;
        levelGroups[1].add(post, panel);
      }
      const battery = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 1.1), steelMat);
      battery.position.set(0, 0.86, 0.1);
      const batteryGlow = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 1.14), emeraldGlowMat);
      batteryGlow.position.set(0, 1.15, 0.1);
      levelGroups[1].add(battery, batteryGlow);
      // Lvl 3: Central Solar Concentrator Tower
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 4.4, 10), steelMat);
      tower.position.set(0, 2.4, 0);
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.72, 14, 14),
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xf5b951,
          emissiveIntensity: 1.6,
          roughness: 0.15,
        })
      );
      orb.position.set(0, 4.9, 0);
      levelGroups[2].add(tower, orb);
    } else if (key === 'south_logistics') {
      // Lvl 1: Main Logistics Warehouse Hall + Loading Bay
      const hall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 3.4), steelMat);
      hall.position.set(-0.8, 1.32, 0.8);
      const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.18, 3.6), brassRimMat);
      roofTrim.position.set(-0.8, 2.48, 0.8);
      const bayLight = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 0.14), coolantGlowMat);
      bayLight.position.set(-0.8, 1.9, -0.92);
      levelGroups[0].add(hall, roofTrim, bayLight);
      // Lvl 2: Stacked Shipping Containers
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 2.8), emeraldGlowMat);
      c1.position.set(2.8, 0.72, 0.5);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 2.8), brassRimMat);
      c2.position.set(2.8, 1.75, 0.5);
      levelGroups[1].add(c1, c2);
      // Lvl 3: Dispatch Control Tower
      const dTower = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.1, 1.5), steelMat);
      dTower.position.set(-2.6, 2.25, -2.0);
      const dGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.85, 1.7), coolantGlowMat);
      dGlass.position.set(-2.6, 4.1, -2.0);
      levelGroups[2].add(dTower, dGlass);
    } else if (key === 'east_refinery') {
      // Lvl 1: Twin Silicon & Lithium Extractor Silos
      for (const sz of [-1.7, 1.7]) {
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 3.2, 12), steelMat);
        silo.position.set(-1.3, 1.8, sz);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.24, 12), brassRimMat);
        cap.position.set(-1.3, 3.45, sz);
        levelGroups[0].add(silo, cap);
      }
      // Lvl 2: Glowing Cryo Coolant Pipe Bridge + Refinery Hopper
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.2, 10), coolantGlowMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(1.2, 2.1, 0);
      const hopper = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 2.8), steelMat);
      hopper.position.set(1.8, 1.2, 0);
      levelGroups[1].add(pipe, hopper);
      // Lvl 3: Vertical Mineral Distillation Spire
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 5.2, 12), steelMat);
      chimney.position.set(1.8, 3.1, -1.6);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.12, 8, 20), emeraldGlowMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(1.8, 5.2, -1.6);
      levelGroups[2].add(chimney, ring);
    } else {
      // north_rd_spire: R&D Pavilion + 5-Stage Orbital Megaproject Spire
      const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 1.5, 12), steelMat);
      domeBase.position.set(0, 0.95, 0);
      const domeTop = new THREE.Mesh(new THREE.SphereGeometry(2.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), solarGlassMat);
      domeTop.position.set(0, 1.7, 0);
      levelGroups[0].add(domeBase, domeTop);

      // Lvl 2: Twin Brass Quantum Pylons
      for (const px of [-2.8, 2.8]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.6, 0.75), brassRimMat);
        pylon.position.set(px, 2.0, 0);
        const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), purpleGlowMat);
        top.position.set(px, 4.15, 0);
        levelGroups[1].add(pylon, top);
      }

      // Lvl 3: Orbital Launch Ring Base
      const launchRing = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.22, 10, 28), brassRimMat);
      launchRing.rotation.x = Math.PI / 2;
      launchRing.position.set(0, 3.5, 0);
      levelGroups[2].add(launchRing);

      // Megaproject 5 Stages (physically rises above the R&D Spire!)
      megaSpireStages = [];
      for (let st = 0; st < 5; st++) {
        const sg = new THREE.Group();
        const segH = 1.9;
        const yBase = 4.2 + st * segH;
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.9 - st * 0.12, 1.05 - st * 0.12, segH, 10),
          st % 2 === 0 ? steelMat : brassRimMat
        );
        seg.position.set(0, yBase + segH / 2, 0);
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(1.45 - st * 0.14, 0.09, 8, 24),
          st >= 3 ? emeraldGlowMat : purpleGlowMat
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.set(0, yBase + segH, 0);
        sg.add(seg, halo);
        sg.visible = false;
        plotRoot.add(sg);
        megaSpireStages.push(sg);
      }

      // Stage 5 Prestigious Orbital Sky-Beam
      megaSkyBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.55, 28, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x4ade80,
          transparent: true,
          opacity: 0.26,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      megaSkyBeam.position.set(0, 26, 0);
      megaSkyBeam.visible = false;
      plotRoot.add(megaSkyBeam);
    }

    for (const lg of levelGroups) {
      lg.visible = false;
      plotRoot.add(lg);
    }

    // Invisible Raycast Proxy Hitbox for crisp clicking
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 5.4, 8.8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(cfg.worldX, 2.5, cfg.worldZ);
    hitBox.userData = { cityPlotKey: key };
    root.add(hitBox); hitBox.userData.staro = true;
    plotHitBoxes[key] = hitBox;

    plotVisuals[key] = {
      deedGroup,
      craneRig,
      levelGroups,
      megaSpireStages,
      megaSkyBeam,
    };
  }

  // Dynamic state tracked for animation loop
  let activeDeliveries = 0;
  let activeDroneDeliveries = 0;
  const activeCraneKeys = new Set<CityPlotKey>();
  let droneFlightPhase = 0;

  // Perimeter road waypoint evaluator (clockwise rectangular loop x=±36.5, z=-27.0..+15.2)
  const sampleRoadLoop = (tNorm: number, laneOffset: number, outPos: THREE.Vector3): number => {
    const heading = sampleRoadRect(tNorm, laneOffset, outPos);
    // zaobljen ovinek: točka z vogala se preslika na lok
    const r = 3.3, hx = 36.5 + laneOffset - r, hz = 21.1 + laneOffset - r, cz = -5.9;
    const a = Math.abs(outPos.x) - hx, b = Math.abs(outPos.z - cz) - hz;
    if (a > 0 && b > 0) {
      const t = (b >= r - 1e-4 ? 0.5 * (a / r) : 1 - 0.5 * (b / r)) * (Math.PI / 2);
      outPos.x = Math.sign(outPos.x) * (hx + r * Math.sin(t));
      outPos.z = cz + Math.sign(outPos.z - cz) * (hz + r * Math.cos(t));
    }
    return heading;
  };
  const sampleRoadRect = (tNorm: number, laneOffset: number, outPos: THREE.Vector3): number => {
    const t = ((tNorm % 1) + 1) % 1;
    const minX = -36.5 - laneOffset;
    const maxX = 36.5 + laneOffset;
    const minZ = -27.0 - laneOffset;
    const maxZ = 15.2 + laneOffset;
    const w = maxX - minX;
    const h = maxZ - minZ;
    const perim = 2 * (w + h);
    let d = t * perim;

    if (d < w) {
      outPos.set(minX + d, -0.14, maxZ);
      return Math.PI / 2;
    }
    d -= w;
    if (d < h) {
      outPos.set(maxX, -0.14, maxZ - d);
      return Math.PI;
    }
    d -= h;
    if (d < w) {
      outPos.set(maxX - d, -0.14, minZ);
      return -Math.PI / 2;
    }
    d -= w;
    outPos.set(minX, -0.14, minZ + d);
    return 0;
  };

  const _truckPos = new THREE.Vector3();

  const syncState = (
    expansion: ExpansionState,
    deliveriesCount: number,
    droneDeliveriesCount: number
  ) => {
    activeDeliveries = deliveriesCount;
    activeDroneDeliveries = droneDeliveriesCount;
    activeCraneKeys.clear();

    const queue = expansion.constructionQueue ?? [];
    for (const job of queue) {
      if (job.targetType === 'plot') {
        activeCraneKeys.add(job.targetKey as CityPlotKey);
      } else if (job.targetType === 'megaproject') {
        activeCraneKeys.add('north_rd_spire');
      }
    }

    for (const key of CITY_PLOT_ORDER) {
      const lvl = expansion.cityPlots?.[key] ?? 0;
      const vis = plotVisuals[key];
      const isBuilding = activeCraneKeys.has(key);
      vis.deedGroup.visible = lvl === 0 && !isBuilding;
      vis.craneRig.group.visible = isBuilding;
      vis.levelGroups[0].visible = lvl >= 1;
      vis.levelGroups[1].visible = lvl >= 2;
      vis.levelGroups[2].visible = lvl >= 3;

      if (key === 'north_rd_spire' && vis.megaSpireStages) {
        const st = expansion.megaprojectStage ?? 0;
        for (let i = 0; i < vis.megaSpireStages.length; i++) {
          vis.megaSpireStages[i].visible = st > i;
        }
        if (vis.megaSkyBeam) {
          vis.megaSkyBeam.visible = st >= 5;
        }
      }
    }
  };

  // Piecewise Arrival -> Loading Ramp Pause -> Highway Departure Route Evaluator
  // Waypoints: Arrive Westbound on outer lane (z=38.2) -> North on South Spur -> Turn East into Loading Ramp -> Pause 4.2s -> Exit to Boulevard -> South on Spur -> Depart Eastbound on outer lane (z=44.8)
  const dockWaypoints: Array<{ x: number; z: number; pauseSec?: number }> = [
    { x: 92, z: 38.2 },
    { x: 1.05, z: 38.2 },
    { x: 1.05, z: 16.05 },
    { x: 5.5, z: 16.05 },
    { x: 5.5, z: 19.3 },
    { x: 10.5, z: 19.3, pauseSec: 4.2 },
    { x: 15.5, z: 19.3 },
    { x: 15.5, z: 14.35 },
    { x: -1.05, z: 14.35 },
    { x: -1.05, z: 44.8 },
    { x: 92, z: 44.8 },
  ];

  // Precompute segment timings (driving speed ~9.0 units/sec)
  const DOCK_DRIVE_SPEED = 9.0;
  interface RouteSeg {
    startT: number;
    endT: number;
    isPause: boolean;
    x0: number;
    z0: number;
    x1: number;
    z1: number;
    heading: number;
  }
  const dockRouteSegs: RouteSeg[] = [];
  let dockTotalCycleSec = 0;
  for (let i = 0; i < dockWaypoints.length - 1; i++) {
    const a = dockWaypoints[i];
    const b = dockWaypoints[i + 1];
    const dist = Math.hypot(b.x - a.x, b.z - a.z);
    const dur = dist / DOCK_DRIVE_SPEED;
    const heading = Math.atan2(b.x - a.x, b.z - a.z);
    dockRouteSegs.push({
      startT: dockTotalCycleSec,
      endT: dockTotalCycleSec + dur,
      isPause: false,
      x0: a.x,
      z0: a.z,
      x1: b.x,
      z1: b.z,
      heading,
    });
    dockTotalCycleSec += dur;
    if (b.pauseSec && b.pauseSec > 0) {
      dockRouteSegs.push({
        startT: dockTotalCycleSec,
        endT: dockTotalCycleSec + b.pauseSec,
        isPause: true,
        x0: b.x,
        z0: b.z,
        x1: b.x,
        z1: b.z,
        heading,
      });
      dockTotalCycleSec += b.pauseSec;
    }
  }

  // Evenly distribute the 3 dock fleet trucks across the full cycle so they never bunch up
  for (let i = 0; i < dockFleetRigs.length; i++) {
    dockFleetRigs[i].cycleTime = (i * dockTotalCycleSec) / dockFleetRigs.length;
  }

  const sampleDockRoute = (
    tSec: number,
    outPos: THREE.Vector3
  ): { heading: number; isDocked: boolean; dockProgress: number } => {
    const t = ((tSec % dockTotalCycleSec) + dockTotalCycleSec) % dockTotalCycleSec;
    for (let i = 0; i < dockRouteSegs.length; i++) {
      const seg = dockRouteSegs[i];
      if (t <= seg.endT || i === dockRouteSegs.length - 1) {
        const u = Math.max(0, Math.min(1, (t - seg.startT) / Math.max(0.001, seg.endT - seg.startT)));
        outPos.set(
          seg.x0 + (seg.x1 - seg.x0) * u,
          -0.14,
          seg.z0 + (seg.z1 - seg.z0) * u
        );
        return { heading: seg.heading, isDocked: seg.isPause, dockProgress: u };
      }
    }
    outPos.set(92, -0.14, 38.2);
    return { heading: -Math.PI / 2, isDocked: false, dockProgress: 0 };
  };

  // Pre-allocated collision-free spatial snapshot buffer (zero per-frame allocations)
  interface TrafficSnapshot {
    id: number;
    priority: number; // 3 = highway, 2 = dockFleet, 1 = perimeter
    x: number;
    z: number;
    heading: number;
    halfLen: number;
  }
  const totalTrafficCount = perimeterRigs.length + dockFleetRigs.length + highwayTrafficRigs.length;
  const trafficSnaps: TrafficSnapshot[] = Array.from({ length: totalTrafficCount }, (_, id) => ({
    id,
    priority: 1,
    x: 0,
    z: 0,
    heading: 0,
    halfLen: 1.4,
  }));

  const dampAngle = (current: number, target: number, factor: number): number => {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * Math.min(1, factor);
  };

  /**
   * Computes a safe speed multiplier [0..1] for a vehicle by checking:
   * 1) Any other vehicle in its forward corridor (prevents rear-ending or clipping),
   * 2) Perpendicular cross-traffic in the South Boulevard / Highway intersections (yields cleanly!).
   */
  const computeClearanceFactor = (
    selfId: number,
    selfPriority: number,
    x: number,
    z: number,
    heading: number,
    selfHalfLen: number
  ): number => {
    const fx = Math.sin(heading);
    const fz = Math.cos(heading);
    const rx = fz;
    const rz = -fx;

    let minFactor = 1.0;

    for (let j = 0; j < trafficSnaps.length; j++) {
      const other = trafficSnaps[j];
      if (other.id === selfId) continue;

      const dx = other.x - x;
      const dz = other.z - z;
      const distSq = dx * dx + dz * dz;
      if (distSq > 169) continue; // > 13m away, no conflict

      const fwd = dx * fx + dz * fz;
      const lat = Math.abs(dx * rx + dz * rz);

      // Ignore vehicles behind us
      if (fwd <= -0.3) continue;

      // Heading alignment: ~1 when same direction, ~0 when perpendicular cross-traffic
      const headingDot = fx * Math.sin(other.heading) + fz * Math.cos(other.heading);
      const isCrossTraffic = Math.abs(headingDot) < 0.45;

      const lateralThreshold = isCrossTraffic ? 2.85 : 1.55;
      if (lat < lateralThreshold) {
        // Yield rule for perpendicular cross-traffic: higher priority proceeds unless imminent collision
        if (isCrossTraffic && selfPriority > other.priority && fwd > selfHalfLen + other.halfLen + 1.4) {
          continue;
        }
        const stopDist = selfHalfLen + other.halfLen + (isCrossTraffic ? 2.4 : 1.9);
        const slowDist = stopDist + 5.8;
        if (fwd <= stopDist) {
          return 0;
        }
        if (fwd < slowDist) {
          const f = (fwd - stopDist) / (slowDist - stopDist);
          if (f < minFactor) minFactor = f;
        }
      }
    }

    return minFactor;
  };

  // Seed initial positions so first frame snapshots are valid
  for (let i = 0; i < perimeterRigs.length; i++) {
    const pr = perimeterRigs[i];
    pr.yaw = sampleRoadLoop(pr.progress, pr.laneOffset, _truckPos);
    pr.group.position.copy(_truckPos);
    pr.group.rotation.y = pr.yaw;
  }
  for (let i = 0; i < dockFleetRigs.length; i++) {
    const df = dockFleetRigs[i];
    const s = sampleDockRoute(df.cycleTime, _truckPos);
    df.yaw = s.heading;
    df.group.position.copy(_truckPos);
    df.group.rotation.y = df.yaw;
  }

  const update = (elapsed: number, dt: number) => {
    const safeDt = Math.min(dt, 0.05);
    const speedBoost = activeDeliveries > 0 ? 1.45 : 1.0;

    // 0. Capture unified spatial snapshot of ALL ground vehicles before advancing
    let snapIdx = 0;
    for (let i = 0; i < perimeterRigs.length; i++) {
      const pr = perimeterRigs[i];
      const snap = trafficSnaps[snapIdx++];
      snap.priority = 1;
      snap.x = pr.group.position.x;
      snap.z = pr.group.position.z;
      snap.heading = pr.yaw;
      snap.halfLen = pr.halfLen;
    }
    for (let i = 0; i < dockFleetRigs.length; i++) {
      const df = dockFleetRigs[i];
      const snap = trafficSnaps[snapIdx++];
      snap.priority = 2;
      snap.x = df.group.position.x;
      snap.z = df.group.position.z;
      snap.heading = df.yaw;
      snap.halfLen = df.halfLen;
    }
    for (let i = 0; i < highwayTrafficRigs.length; i++) {
      const ht = highwayTrafficRigs[i];
      const snap = trafficSnaps[snapIdx++];
      snap.priority = 3;
      snap.x = ht.x;
      snap.z = ht.z;
      snap.heading = ht.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      snap.halfLen = ht.halfLen;
    }

    // 1. Campus Perimeter Vehicles (collision-free + smooth corner turning + brake lights)
    for (let i = 0; i < perimeterRigs.length; i++) {
      const pr = perimeterRigs[i];
      const selfId = i;
      const targetHeading = sampleRoadLoop(pr.progress, pr.laneOffset, _truckPos);
      const clearance = computeClearanceFactor(
        selfId,
        1,
        pr.group.position.x,
        pr.group.position.z,
        targetHeading,
        pr.halfLen
      );
      const targetSpd = pr.baseSpeed * speedBoost * clearance;
      pr.curSpeed += (targetSpd - pr.curSpeed) * Math.min(1, safeDt * 6.5);
      pr.progress = (pr.progress + pr.curSpeed * safeDt) % 1;

      const nextHeading = sampleRoadLoop(pr.progress, pr.laneOffset, _truckPos);
      pr.group.position.copy(_truckPos);
      pr.yaw = dampAngle(pr.yaw, nextHeading, safeDt * 9.5);
      pr.group.rotation.y = pr.yaw;

      const wheelSpin = (pr.curSpeed / pr.baseSpeed) * 4.4 * safeDt;
      for (const w of pr.wheels) {
        w.rotation.x += wheelSpin;
      }
      const braking = clearance < 0.72;
      pr.brakeMat.emissiveIntensity = braking ? 3.2 : 0.55;
    }

    // 2. Arriving -> Loading Ramp -> Departing Delivery Fleet (collision-free + brake lights)
    let anyDocked = false;
    let activeDockProgress = 0;
    for (let i = 0; i < dockFleetRigs.length; i++) {
      const df = dockFleetRigs[i];
      const selfId = perimeterRigs.length + i;
      const curSample = sampleDockRoute(df.cycleTime, _truckPos);
      const clearance = curSample.isDocked
        ? 1.0
        : computeClearanceFactor(
            selfId,
            2,
            df.group.position.x,
            df.group.position.z,
            curSample.heading,
            df.halfLen
          );
      const targetMult = curSample.isDocked ? 1.0 : speedBoost * clearance;
      df.curSpeedMult += (targetMult - df.curSpeedMult) * Math.min(1, safeDt * 6.0);
      df.cycleTime = (df.cycleTime + safeDt * df.curSpeedMult) % dockTotalCycleSec;

      const sample = sampleDockRoute(df.cycleTime, _truckPos);
      df.group.position.copy(_truckPos);
      df.yaw = dampAngle(df.yaw, sample.heading, safeDt * 9.5);
      df.group.rotation.y = df.yaw;

      if (sample.isDocked) {
        anyDocked = true;
        activeDockProgress = sample.dockProgress;
        df.brakeMat.emissiveIntensity = 2.4;
      } else {
        const wheelSpin = safeDt * 5.0 * df.curSpeedMult;
        for (const w of df.wheels) {
          w.rotation.x += wheelSpin;
        }
        df.brakeMat.emissiveIntensity = clearance < 0.75 ? 3.2 : 0.55;
      }

      const bMat = df.beacon.material as THREE.MeshStandardMaterial;
      bMat.emissiveIntensity = sample.isDocked
        ? 1.9 + Math.sin(elapsed * 9) * 0.5
        : activeDeliveries > 0
          ? 1.3 + Math.sin(elapsed * 6 + i) * 0.4
          : 0.55;
    }

    // Animate Loading Ramp Status Bar & Sliding Cargo Crate when a delivery van is docked!
    if (anyDocked) {
      dockStatusMat.color.setHex(0x4ade80);
      dockStatusMat.emissive.setHex(0x22c55e);
      dockStatusMat.emissiveIntensity = 1.65 + Math.sin(elapsed * 8) * 0.35;
      const slideU = Math.sin(activeDockProgress * Math.PI);
      animatedLoadingCrate.position.set(0, 1.14, 0.5 - slideU * 2.05);
      animatedLoadingCrate.visible = true;
    } else {
      dockStatusMat.color.setHex(0xf5b951);
      dockStatusMat.emissive.setHex(0xd6a85a);
      dockStatusMat.emissiveIntensity = activeDeliveries > 0 ? 1.0 : 0.45;
      animatedLoadingCrate.position.set(0, 1.14, 0.5);
      animatedLoadingCrate.visible = true;
    }

    // 3. Regional 4-Lane Highway Through-Traffic (separated lanes + forward spacing + brake lights)
    for (let i = 0; i < highwayTrafficRigs.length; i++) {
      const ht = highwayTrafficRigs[i];
      const selfId = perimeterRigs.length + dockFleetRigs.length + i;
      const heading = ht.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      const clearance = computeClearanceFactor(selfId, 3, ht.x, ht.z, heading, ht.halfLen);
      const targetSpd = ht.maxSpeed * clearance;
      ht.curSpeed += (targetSpd - ht.curSpeed) * Math.min(1, safeDt * 5.5);
      ht.x += ht.dir * ht.curSpeed * safeDt;

      // Safe wrap-around: only wrap when destination spawn slot is clear
      if (ht.dir > 0 && ht.x > 100) {
        const spawnClear = computeClearanceFactor(selfId, 3, -100, ht.z, heading, ht.halfLen) > 0.6;
        if (spawnClear) ht.x = -100;
      } else if (ht.dir < 0 && ht.x < -100) {
        const spawnClear = computeClearanceFactor(selfId, 3, 100, ht.z, heading, ht.halfLen) > 0.6;
        if (spawnClear) ht.x = 100;
      }

      ht.group.position.set(ht.x, -0.145, ht.z);
      const wheelSpin = safeDt * ht.curSpeed * 0.55;
      for (const w of ht.wheels) {
        w.rotation.x += wheelSpin;
      }
      ht.brakeMat.emissiveIntensity = clearance < 0.78 ? 3.2 : 0.58;
    }

    // Animate Cargo Drone on Helipad (launches into flight loop when drone delivery is active!)
    const rotorSpin = activeDroneDeliveries > 0 ? 22 : 4;
    for (const r of cargoDrone.rotors) {
      r.rotation.y += dt * rotorSpin;
    }
    if (activeDroneDeliveries > 0) {
      droneFlightPhase = (droneFlightPhase + dt * 0.42) % (Math.PI * 2);
      const lift = 1.0 - Math.cos(droneFlightPhase);
      cargoDrone.group.position.set(
        14.5 + Math.sin(droneFlightPhase) * 11.5,
        0.35 + lift * 4.5,
        11.2 - Math.sin(droneFlightPhase * 0.5) * 12.0
      );
      cargoDrone.group.rotation.y = droneFlightPhase + Math.PI / 2;
      cargoDrone.group.rotation.z = Math.sin(droneFlightPhase) * 0.14;
    } else {
      // Gentle ready hover on Helipad
      cargoDrone.group.position.set(14.5, 0.18 + Math.sin(elapsed * 2.2) * 0.04, 11.2);
      cargoDrone.group.rotation.y = elapsed * 0.2;
      cargoDrone.group.rotation.z = 0;
    }

    // Animate Land Deed beacons & active Tower Cranes
    for (const key of CITY_PLOT_ORDER) {
      const vis = plotVisuals[key];
      if (vis.deedGroup.visible) {
        const crystal = vis.deedGroup.children[1];
        if (crystal) {
          crystal.rotation.y = elapsed * 1.1;
          crystal.position.y = 2.45 + Math.sin(elapsed * 2.2) * 0.18;
        }
      }
      if (vis.craneRig.group.visible) {
        vis.craneRig.jibPivot.rotation.y = Math.sin(elapsed * 0.55) * 1.15;
      }
    }
  };

  const dispose = () => {
    for (const tex of disposableTextures) {
      tex.dispose();
    }
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });
  };

  return {
    root,
    plotHitBoxes,
    syncState,
    update,
    dispose,
  };
}
