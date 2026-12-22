import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { ExpansionState, SpatialWingKey } from '../data/expansionPhases';
import type { ExpansionDeckMaterials } from './hqExpansionDeck';
import {
  createRxVoxelRobot,
  disposeRxRobot,
  getSavedRobotAppearance,
  setRobotInnerCoreColor,
  setRobotStudioAppearance,
  updateRxRobot,
  type InnerCoreColorMode,
  type RxVoxelRobotRig,
  type VoxelGeometryCache,
} from './rxVoxelRobot';

export interface SpatialWingsHandle {
  group: THREE.Group;
  wingHitBoxes: Record<SpatialWingKey, THREE.Mesh>;
  wingFocusTargets: Record<SpatialWingKey, THREE.Vector3>;
  wingAnchors: Record<SpatialWingKey, THREE.Vector3>;
  triggerShuttleLaunch: () => void;
  setInnerCoreMode: (mode: InnerCoreColorMode) => void;
  refreshAppearances: () => void;
  dispose: () => void;
  update: (
    expansion: ExpansionState,
    elapsed: number,
    dt: number,
    warehouseFillRatio?: number
  ) => void;
}

/**
 * Korak 8C — 3D Spatial Expansions:
 *  - Left Wing  (x = -27.2, z = 0): West Energy & R&D Complex (3 tiers, connected via Boardroom West Bridge)
 *  - Right Wing (x = +27.2, z = 0): East Logistics & Sales Terminal + Live Departing Cargo Shuttle (3 tiers)
 *  - Vertical   (x =   0.0, z = -8.1, y = 3.95 / 6.95 / 9.95): Cantilevered Glass & Brass Sky-Deck Floors
 *    with twin animated glass elevator towers — 100% unobstructed view into the 6 offices below!
 *
 * Performance: ZERO extra shadow lights, shared geometries/materials, zero per-frame allocations.
 */
export function buildHqSpatialWings(
  hqWidth: number,
  hqDepth: number,
  mats: ExpansionDeckMaterials,
  trackG: <T extends THREE.BufferGeometry>(g: T) => T,
  trackM: <T extends THREE.Material>(m: T) => T,
  geomCache: VoxelGeometryCache,
  innerCoreMode: InnerCoreColorMode = 'ivory'
): SpatialWingsHandle {
  const group = new THREE.Group();

  const WEST_X = -27.2;
  const WEST_W = 9.8;
  const EAST_X = 27.2;
  const EAST_W = 10.4;
  const WING_D = hqDepth; // 15.8m aligned cleanly with HQ, Boardroom & Studio
  const SKY_Z = -(hqDepth / 2 + 0.18); // -8.08m along rear crown so ground offices stay 100% open

  // Shared materials (varied roughness & metalness for architectural PBR realism)
  const wingDeckMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x151b26,
      roughness: 0.6,
      metalness: 0.16,
    })
  );
  const apronMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x1d2534,
      roughness: 0.54,
      metalness: 0.18,
    })
  );
  const oakSkyMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x6f5137,
      roughness: 0.62,
      metalness: 0.08,
    })
  );
  const steelMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x38455a,
      roughness: 0.42,
      metalness: 0.58,
    })
  );
  const shuttleHullMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0xe8e2d6,
      roughness: 0.28,
      metalness: 0.35,
    })
  );
  const shuttleDarkMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x1b2331,
      roughness: 0.36,
      metalness: 0.62,
    })
  );
  const shuttleCanopyMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.85,
    })
  );
  const solarCellMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x153a6d,
      roughness: 0.18,
      metalness: 0.68,
    })
  );
  const cyanGlowMat = trackM(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false })
  );
  const amberGlowMat = trackM(
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, toneMapped: false })
  );
  const emeraldGlowMat = trackM(
    new THREE.MeshBasicMaterial({ color: 0x22c55e, toneMapped: false })
  );
  const violetGlowMat = trackM(
    new THREE.MeshBasicMaterial({ color: 0xc084fc, toneMapped: false })
  );
  const warmSkyLedMat = trackM(
    new THREE.MeshBasicMaterial({ color: 0xfde68a, toneMapped: false })
  );
  const blueprintFrameMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      toneMapped: false,
    })
  );
  const blueprintAmberMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.58,
      toneMapped: false,
    })
  );
  const thrusterFlameMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      toneMapped: false,
      depthWrite: false,
    })
  );
  const thrusterCoreMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.0,
      toneMapped: false,
      depthWrite: false,
    })
  );
  const padBeaconMat = trackM(
    new THREE.MeshBasicMaterial({ color: 0x22c55e, toneMapped: false })
  );
  const padBeaconIdleColor = new THREE.Color(0x22c55e);
  const padBeaconLaunchColor = new THREE.Color(0xf59e0b);

  const plasmaCoreMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.85,
      roughness: 0.16,
      metalness: 0.35,
    })
  );
  const holoMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      wireframe: true,
      toneMapped: false,
    })
  );
  const foliageMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x2a7a52,
      roughness: 0.68,
      metalness: 0.04,
    })
  );

  // Reusable small geometries
  const bollardGeom = trackG(new THREE.CylinderGeometry(0.08, 0.1, 0.42, 8));
  const bollardCapGeom = trackG(new THREE.CylinderGeometry(0.088, 0.088, 0.06, 8));

  // Helper to build a clean clickable blueprint plot for locked side wings
  const buildBlueprintPlot = (
    cx: number,
    w: number,
    d: number,
    lineMat: THREE.Material
  ): THREE.Group => {
    const bp = new THREE.Group();
    bp.position.set(cx, 0.04, 0);

    const baseSlab = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(w, 0.36, d, 2, 0.06)),
      mats.plinthMat
    );
    baseSlab.position.y = -0.22;
    baseSlab.receiveShadow = true;
    bp.add(baseSlab);

    const padSurface = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(w - 0.35, 0.04, d - 0.35)),
      wingDeckMat
    );
    padSurface.position.y = -0.02;
    padSurface.receiveShadow = true;
    bp.add(padSurface);

    const edgeW = w - 1.3;
    const edgeD = d - 1.3;
    const bxGeom = trackG(new THREE.BoxGeometry(edgeW, 0.024, 0.08));
    const bzGeom = trackG(new THREE.BoxGeometry(0.08, 0.024, edgeD));
    for (const zSign of [-1, 1]) {
      const m = new THREE.Mesh(bxGeom, lineMat);
      m.position.set(0, 0.02, zSign * (edgeD / 2));
      bp.add(m);
    }
    for (const xSign of [-1, 1]) {
      const m = new THREE.Mesh(bzGeom, lineMat);
      m.position.set(xSign * (edgeW / 2), 0.02, 0);
      bp.add(m);
    }

    // Center blueprint crosshair + foundation ring
    const ring = new THREE.Mesh(
      trackG(new THREE.RingGeometry(1.75, 1.92, 24)),
      lineMat
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    bp.add(ring);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const b = new THREE.Mesh(bollardGeom, mats.darkMetalMat);
        b.position.set(sx * (w / 2 - 0.45), 0.21, sz * (d / 2 - 0.45));
        bp.add(b);
        const cap = new THREE.Mesh(bollardCapGeom, mats.brassMat);
        cap.position.set(sx * (w / 2 - 0.45), 0.44, sz * (d / 2 - 0.45));
        bp.add(cap);
      }
    }

    return bp;
  };

  // ===========================================================================
  // 1. LEFT WING — WEST ENERGY & R&D COMPLEX (x = -27.2, z = 0)
  // ===========================================================================
  const westBlueprint = buildBlueprintPlot(WEST_X, WEST_W, WING_D, blueprintFrameMat);
  group.add(westBlueprint);

  const westBuiltGroup = new THREE.Group();
  westBuiltGroup.position.set(WEST_X, 0, 0);
  westBuiltGroup.visible = false;
  westBuiltGroup.scale.set(1, 0.05, 1);
  group.add(westBuiltGroup);

  // Heavy architectural plinth + surface
  const westPlinth = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(WEST_W + 0.4, 0.62, WING_D + 0.7, 2, 0.08)),
    mats.plinthMat
  );
  westPlinth.position.set(0, -0.34, 0);
  westPlinth.receiveShadow = true;
  westBuiltGroup.add(westPlinth);

  const westDeck = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(WEST_W, 0.06, WING_D)),
    wingDeckMat
  );
  westDeck.position.set(0, -0.02, 0);
  westDeck.receiveShadow = true;
  westBuiltGroup.add(westDeck);

  // Front LED trim strip
  const westFrontLed = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(WEST_W + 0.2, 0.045, 0.06)),
    emeraldGlowMat
  );
  westFrontLed.position.set(0, -0.04, WING_D / 2 + 0.33);
  westBuiltGroup.add(westFrontLed);

  // Illuminated Glass Connector Bridge -> Boardroom West Walkway (x = +4.9 .. +6.3 in local space)
  const westBridgeGroup = new THREE.Group();
  westBridgeGroup.position.set(WEST_W / 2 + 0.68, 0, 0.2);
  westBuiltGroup.add(westBridgeGroup);
  const westBridgeSlab = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(1.65, 0.16, 2.5, 2, 0.03)),
    apronMat
  );
  westBridgeSlab.position.y = -0.02;
  westBridgeGroup.add(westBridgeSlab);
  for (const rz of [-1.15, 1.15]) {
    const rail = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(1.6, 0.64, 0.06)),
      mats.glassMat
    );
    rail.position.set(0, 0.36, rz);
    westBridgeGroup.add(rail);
    const bar = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(1.64, 0.06, 0.09)),
      mats.brassMat
    );
    bar.position.set(0, 0.7, rz);
    westBridgeGroup.add(bar);
    const led = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(1.6, 0.025, 0.05)),
      emeraldGlowMat
    );
    led.position.set(0, 0.07, rz * 0.84);
    westBridgeGroup.add(led);
  }

  // Architectural North Glass & Charcoal Backdrop Wall (keeps South open for camera!)
  const westNorthWall = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(WEST_W + 0.2, 2.85, 0.22)),
    mats.wallMat
  );
  westNorthWall.position.set(0, 1.425, -WING_D / 2);
  westBuiltGroup.add(westNorthWall);
  const westNorthCap = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(WEST_W + 0.28, 0.09, 0.3)),
    mats.brassMat
  );
  westNorthCap.position.set(0, 2.88, -WING_D / 2);
  westBuiltGroup.add(westNorthCap);

  // TIER 1: Plasma Fusion Energy Core (South Bay, z = +2.8)
  const fusionGroup = new THREE.Group();
  fusionGroup.position.set(0.35, 0.02, 2.85);
  westBuiltGroup.add(fusionGroup);

  const fusionBase = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(2.15, 2.55, 0.42, 8)),
    steelMat
  );
  fusionBase.position.y = 0.21;
  fusionGroup.add(fusionBase);

  const fusionRingBase = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(2.05, 0.06, 10, 32)),
    emeraldGlowMat
  );
  fusionRingBase.rotation.x = Math.PI / 2;
  fusionRingBase.position.y = 0.44;
  fusionGroup.add(fusionRingBase);

  // 4 containment pylons around the Plasma Core
  const pylonGeom = trackG(new RoundedBoxGeometry(0.28, 2.4, 0.28, 2, 0.04));
  for (let pi = 0; pi < 4; pi++) {
    const ang = (pi * Math.PI) / 2 + Math.PI / 4;
    const pylon = new THREE.Mesh(pylonGeom, mats.wallTrimMat);
    pylon.position.set(Math.cos(ang) * 1.75, 1.4, Math.sin(ang) * 1.75);
    fusionGroup.add(pylon);
    const tip = new THREE.Mesh(
      trackG(new THREE.SphereGeometry(0.11, 10, 8)),
      emeraldGlowMat
    );
    tip.position.set(Math.cos(ang) * 1.75, 2.66, Math.sin(ang) * 1.75);
    fusionGroup.add(tip);
  }

  const plasmaCrystal = new THREE.Mesh(
    trackG(new THREE.OctahedronGeometry(0.76, 0)),
    plasmaCoreMat
  );
  plasmaCrystal.position.y = 1.72;
  fusionGroup.add(plasmaCrystal);

  const fusionGyroA = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(1.22, 0.055, 10, 32)),
    mats.brassMat
  );
  fusionGyroA.position.y = 1.72;
  fusionGroup.add(fusionGyroA);

  const fusionGyroB = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(0.98, 0.042, 10, 28)),
    cyanGlowMat
  );
  fusionGyroB.position.y = 1.72;
  fusionGroup.add(fusionGyroB);

  // Power conduit beam carrying energy pulses toward HQ
  const conduitPipe = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.085, 0.085, 4.9, 10)),
    mats.brassMat
  );
  conduitPipe.rotation.z = Math.PI / 2;
  conduitPipe.position.set(2.45, 0.36, 0);
  fusionGroup.add(conduitPipe);
  const conduitPulseOrb = new THREE.Mesh(
    trackG(new THREE.SphereGeometry(0.15, 10, 8)),
    emeraldGlowMat
  );
  conduitPulseOrb.position.set(0.6, 0.36, 0);
  fusionGroup.add(conduitPulseOrb);

  // TIER 1: R&D Prototype Lab Pavilion (North Bay, z = -3.4)
  const rndLabGroup = new THREE.Group();
  rndLabGroup.position.set(0.25, 0.02, -3.5);
  westBuiltGroup.add(rndLabGroup);

  const rndStage = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(1.75, 1.98, 0.28, 20)),
    apronMat
  );
  rndStage.position.y = 0.14;
  rndLabGroup.add(rndStage);

  const rndStageRing = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(1.65, 0.045, 8, 28)),
    cyanGlowMat
  );
  rndStageRing.rotation.x = Math.PI / 2;
  rndStageRing.position.y = 0.3;
  rndLabGroup.add(rndStageRing);

  const rndHoloGroup = new THREE.Group();
  rndHoloGroup.position.set(0, 1.48, 0);
  rndLabGroup.add(rndHoloGroup);

  const rndHoloCore = new THREE.Mesh(
    trackG(new THREE.IcosahedronGeometry(0.62, 1)),
    holoMat
  );
  rndHoloGroup.add(rndHoloCore);

  const rndHoloRing = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(0.95, 0.03, 8, 28)),
    amberGlowMat
  );
  rndHoloRing.rotation.x = Math.PI / 2.4;
  rndHoloGroup.add(rndHoloRing);

  // Twin R&D Server Monoliths flanking the Lab
  const monolithGeom = trackG(new RoundedBoxGeometry(0.85, 2.3, 0.95, 2, 0.04));
  const monolithStripGeom = trackG(new THREE.BoxGeometry(0.62, 0.06, 0.05));
  for (const mx of [-2.85, 2.85]) {
    const mon = new THREE.Mesh(monolithGeom, steelMat);
    mon.position.set(mx, 1.15, -1.65);
    rndLabGroup.add(mon);
    for (let si = 0; si < 4; si++) {
      const strip = new THREE.Mesh(
        monolithStripGeom,
        si % 2 === 0 ? cyanGlowMat : emeraldGlowMat
      );
      strip.position.set(mx, 0.55 + si * 0.45, -1.16);
      rndLabGroup.add(strip);
    }
  }

  // TIER 2 (westWingLevel >= 2): Twin Fusion Wind/Energy Turbines + South Solar Banks
  const westTier2Group = new THREE.Group();
  westTier2Group.visible = false;
  westTier2Group.scale.set(1, 0.05, 1);
  westBuiltGroup.add(westTier2Group);

  const turbineRotors: THREE.Group[] = [];
  const mastGeom = trackG(new THREE.CylinderGeometry(0.14, 0.24, 4.6, 12));
  const nacelleGeom = trackG(new RoundedBoxGeometry(0.48, 0.44, 0.95, 2, 0.06));
  const bladeGeom = trackG(new THREE.BoxGeometry(0.16, 1.75, 0.05));
  for (const tz of [-4.6, 4.4]) {
    const turb = new THREE.Group();
    turb.position.set(-3.45, 0.02, tz);
    const base = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.65, 0.8, 0.34, 12)),
      steelMat
    );
    base.position.y = 0.17;
    turb.add(base);
    const mast = new THREE.Mesh(mastGeom, shuttleHullMat);
    mast.position.y = 2.45;
    turb.add(mast);
    const nacelle = new THREE.Mesh(nacelleGeom, steelMat);
    nacelle.position.set(0, 4.82, 0.15);
    turb.add(nacelle);
    const rotorHub = new THREE.Group();
    rotorHub.position.set(0, 4.82, 0.68);
    const hubCap = new THREE.Mesh(
      trackG(new THREE.ConeGeometry(0.18, 0.35, 10)),
      mats.brassMat
    );
    hubCap.rotation.x = Math.PI / 2;
    rotorHub.add(hubCap);
    for (let bi = 0; bi < 3; bi++) {
      const bPivot = new THREE.Group();
      bPivot.rotation.z = (bi * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(bladeGeom, shuttleHullMat);
      blade.position.y = 0.88;
      bPivot.add(blade);
      const bladeTip = new THREE.Mesh(
        trackG(new THREE.BoxGeometry(0.16, 0.25, 0.055)),
        emeraldGlowMat
      );
      bladeTip.position.y = 1.65;
      bPivot.add(bladeTip);
      rotorHub.add(bPivot);
    }
    turb.add(rotorHub);
    turbineRotors.push(rotorHub);
    westTier2Group.add(turb);
  }

  // 4 tilted photovoltaic energy panels along the South-West edge
  const panelFrameGeom = trackG(new THREE.BoxGeometry(1.55, 0.05, 1.05));
  const panelCellGeom = trackG(new THREE.BoxGeometry(1.42, 0.058, 0.92));
  const panelStandGeom = trackG(new THREE.CylinderGeometry(0.05, 0.06, 0.45, 8));
  for (let si = 0; si < 4; si++) {
    const sg = new THREE.Group();
    sg.position.set(-2.55 + si * 1.9, 0.42, 6.45);
    const leg = new THREE.Mesh(panelStandGeom, steelMat);
    leg.position.y = -0.2;
    sg.add(leg);
    const tilt = new THREE.Group();
    tilt.rotation.x = 0.42;
    tilt.add(
      new THREE.Mesh(panelFrameGeom, mats.brassMat),
      new THREE.Mesh(panelCellGeom, solarCellMat)
    );
    sg.add(tilt);
    westTier2Group.add(sg);
  }

  // TIER 3 (westWingLevel >= 3): Harmonic Energy Super-Cluster Crown
  const westTier3Group = new THREE.Group();
  westTier3Group.visible = false;
  westTier3Group.scale.set(1, 0.05, 1);
  westBuiltGroup.add(westTier3Group);

  const westCrownRing = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(2.35, 0.08, 10, 40)),
    amberGlowMat
  );
  westCrownRing.rotation.x = Math.PI / 2;
  westCrownRing.position.set(0.35, 3.65, 2.85);
  westTier3Group.add(westCrownRing);

  const westSpire = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.05, 0.14, 3.4, 10)),
    mats.brassMat
  );
  westSpire.position.set(0.25, 4.2, -3.5);
  westTier3Group.add(westSpire);
  const westSpireOrb = new THREE.Mesh(
    trackG(new THREE.SphereGeometry(0.24, 12, 10)),
    cyanGlowMat
  );
  westSpireOrb.position.set(0.25, 5.95, -3.5);
  westTier3Group.add(westSpireOrb);

  // ===========================================================================
  // 2. RIGHT WING — EAST LOGISTICS & SALES TERMINAL + ANIMATED CARGO SHUTTLE
  // ===========================================================================
  const eastBlueprint = buildBlueprintPlot(EAST_X, EAST_W, WING_D, blueprintAmberMat);
  group.add(eastBlueprint);

  const eastBuiltGroup = new THREE.Group();
  eastBuiltGroup.position.set(EAST_X, 0, 0);
  eastBuiltGroup.visible = false;
  eastBuiltGroup.scale.set(1, 0.05, 1);
  group.add(eastBuiltGroup);

  const eastPlinth = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(EAST_W + 0.4, 0.62, WING_D + 0.7, 2, 0.08)),
    mats.plinthMat
  );
  eastPlinth.position.set(0, -0.34, 0);
  eastPlinth.receiveShadow = true;
  eastBuiltGroup.add(eastPlinth);

  const eastDeck = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(EAST_W, 0.06, WING_D)),
    wingDeckMat
  );
  eastDeck.position.set(0, -0.02, 0);
  eastDeck.receiveShadow = true;
  eastBuiltGroup.add(eastDeck);

  const eastFrontLed = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(EAST_W + 0.2, 0.045, 0.06)),
    amberGlowMat
  );
  eastFrontLed.position.set(0, -0.04, WING_D / 2 + 0.33);
  eastBuiltGroup.add(eastFrontLed);

  // Illuminated East Logistics Bridge -> Studio East Walkway
  const eastBridgeGroup = new THREE.Group();
  eastBridgeGroup.position.set(-(EAST_W / 2 + 0.68), 0, 0.2);
  eastBuiltGroup.add(eastBridgeGroup);
  const eastBridgeSlab = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(1.65, 0.16, 2.5, 2, 0.03)),
    apronMat
  );
  eastBridgeSlab.position.y = -0.02;
  eastBridgeGroup.add(eastBridgeSlab);
  for (const rz of [-1.15, 1.15]) {
    const rail = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(1.6, 0.64, 0.06)),
      mats.glassMat
    );
    rail.position.set(0, 0.36, rz);
    eastBridgeGroup.add(rail);
    const bar = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(1.64, 0.06, 0.09)),
      mats.brassMat
    );
    bar.position.set(0, 0.7, rz);
    eastBridgeGroup.add(bar);
    const led = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(1.6, 0.025, 0.05)),
      amberGlowMat
    );
    led.position.set(0, 0.07, rz * 0.84);
    eastBridgeGroup.add(led);
  }

  // North Terminal Wall
  const eastNorthWall = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(EAST_W + 0.2, 2.85, 0.22)),
    mats.wallMat
  );
  eastNorthWall.position.set(0, 1.425, -WING_D / 2);
  eastBuiltGroup.add(eastNorthWall);
  const eastNorthCap = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(EAST_W + 0.28, 0.09, 0.3)),
    mats.brassMat
  );
  eastNorthCap.position.set(0, 2.88, -WING_D / 2);
  eastBuiltGroup.add(eastNorthCap);

  // TIER 1: Automated Warehouse Storage Racks (North Half, z = -4.5)
  const warehouseRacksGroup = new THREE.Group();
  warehouseRacksGroup.position.set(0.2, 0.02, -4.45);
  eastBuiltGroup.add(warehouseRacksGroup);

  const rackPostGeom = trackG(new THREE.BoxGeometry(0.1, 2.35, 0.1));
  const rackShelfGeom = trackG(new THREE.BoxGeometry(2.35, 0.07, 1.12));
  const crateGeom = trackG(new RoundedBoxGeometry(0.56, 0.44, 0.56, 2, 0.04));
  const crateTagGeom = trackG(new THREE.BoxGeometry(0.32, 0.1, 0.04));
  const crateTagMats = [emeraldGlowMat, amberGlowMat, cyanGlowMat, violetGlowMat];
  const dynamicWarehouseCrates: THREE.Group[] = [];

  for (let ri = 0; ri < 3; ri++) {
    const rx = (ri - 1) * 2.85;
    const rack = new THREE.Group();
    rack.position.set(rx, 0, 0);
    for (const px of [-1.12, 1.12]) {
      for (const pz of [-0.5, 0.5]) {
        const post = new THREE.Mesh(rackPostGeom, steelMat);
        post.position.set(px, 1.18, pz);
        rack.add(post);
      }
    }
    for (let si = 0; si < 3; si++) {
      const sy = 0.34 + si * 0.85;
      const shelf = new THREE.Mesh(rackShelfGeom, mats.wallTrimMat);
      shelf.position.y = sy;
      rack.add(shelf);
      // 2 product crates per shelf (18 crates total scaling live with warehouse fill!)
      for (let ci = 0; ci < 2; ci++) {
        const cg = new THREE.Group();
        cg.position.set(ci === 0 ? -0.52 : 0.52, sy + 0.25, 0);
        const box = new THREE.Mesh(crateGeom, shuttleHullMat);
        const tag = new THREE.Mesh(
          crateTagGeom,
          crateTagMats[(ri + si + ci) % crateTagMats.length]
        );
        tag.position.set(0, 0.04, 0.285);
        cg.add(box, tag);
        rack.add(cg);
        dynamicWarehouseCrates.push(cg);
      }
    }
    warehouseRacksGroup.add(rack);
  }

  // TIER 1: Hexagonal Cargo Shuttle Launch Pad (South Half, z = +2.65)
  const launchPadCenter = new THREE.Vector3(0.3, 0.02, 2.65);
  const padGroup = new THREE.Group();
  padGroup.position.copy(launchPadCenter);
  eastBuiltGroup.add(padGroup);

  const padPlatform = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(3.35, 3.65, 0.28, 8)),
    apronMat
  );
  padPlatform.position.y = 0.14;
  padPlatform.receiveShadow = true;
  padGroup.add(padPlatform);

  const padInnerRing = new THREE.Mesh(
    trackG(new THREE.RingGeometry(2.15, 2.36, 32)),
    padBeaconMat
  );
  padInnerRing.rotation.x = -Math.PI / 2;
  padInnerRing.position.y = 0.295;
  padGroup.add(padInnerRing);

  const padOuterRing = new THREE.Mesh(
    trackG(new THREE.RingGeometry(2.95, 3.08, 8)),
    mats.brassMat
  );
  padOuterRing.rotation.x = -Math.PI / 2;
  padOuterRing.position.y = 0.292;
  padGroup.add(padOuterRing);

  // 4 Pad Approach Beacons & Blast Deflectors
  for (let bi = 0; bi < 4; bi++) {
    const ang = (bi * Math.PI) / 2 + Math.PI / 4;
    const beaconPost = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.11, 0.15, 0.45, 8)),
      steelMat
    );
    beaconPost.position.set(Math.cos(ang) * 3.15, 0.42, Math.sin(ang) * 3.15);
    padGroup.add(beaconPost);
    const dome = new THREE.Mesh(
      trackG(new THREE.SphereGeometry(0.13, 10, 8)),
      padBeaconMat
    );
    dome.position.set(Math.cos(ang) * 3.15, 0.68, Math.sin(ang) * 3.15);
    padGroup.add(dome);
  }

  // COMPOSITE 12-PART RX CARGO SHUTTLE (grounded bottom-center pivot at y = 0.28 on pad)
  const shuttleGroup = new THREE.Group();
  shuttleGroup.position.set(launchPadCenter.x, 0.28, launchPadCenter.z);
  eastBuiltGroup.add(shuttleGroup);

  // 1. Primary sculpted fuselage
  const fuselage = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(1.85, 1.02, 3.25, 3, 0.18)),
    shuttleHullMat
  );
  fuselage.position.set(0, 0.88, 0);
  shuttleGroup.add(fuselage);

  // 2. Forward aerodynamic nose cone
  const nose = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(1.38, 0.72, 1.15, 3, 0.22)),
    shuttleHullMat
  );
  nose.position.set(0, 0.78, -1.85);
  shuttleGroup.add(nose);

  // 3. Tinted panoramic cockpit canopy
  const canopy = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(1.18, 0.48, 1.05, 2, 0.12)),
    shuttleCanopyMat
  );
  canopy.position.set(0, 1.12, -1.45);
  canopy.rotation.x = 0.18;
  shuttleGroup.add(canopy);

  // 4. Dorsal Cargo Module Container with glowing emerald status band
  const cargoPod = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(1.42, 0.52, 1.95, 2, 0.08)),
    shuttleDarkMat
  );
  cargoPod.position.set(0, 1.54, 0.35);
  shuttleGroup.add(cargoPod);
  const cargoBand = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(1.48, 0.09, 1.55)),
    emeraldGlowMat
  );
  cargoBand.position.set(0, 1.54, 0.35);
  shuttleGroup.add(cargoBand);

  // 5-6. Twin swept cargo wings + brass leading edge trim
  const wingGeom = trackG(new RoundedBoxGeometry(1.32, 0.14, 1.65, 2, 0.04));
  const nacelleGeomS = trackG(new THREE.CylinderGeometry(0.34, 0.4, 1.75, 14));
  const nozzleGeom = trackG(new THREE.CylinderGeometry(0.24, 0.34, 0.28, 14));
  const flameOuterGeom = trackG(new THREE.ConeGeometry(0.32, 1.85, 12));
  const flameInnerGeom = trackG(new THREE.ConeGeometry(0.16, 1.15, 10));
  const shuttleFlames: THREE.Mesh[] = [];

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(wingGeom, shuttleDarkMat);
    wing.position.set(side * 1.45, 0.78, 0.35);
    wing.rotation.z = side * -0.09;
    shuttleGroup.add(wing);

    const wingTip = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.14, 0.12, 1.25)),
      side < 0 ? amberGlowMat : emeraldGlowMat
    );
    wingTip.position.set(side * 2.1, 0.74, 0.35);
    shuttleGroup.add(wingTip);

    // 7-8. Heavy side VTOL thruster nacelles
    const nacelle = new THREE.Mesh(nacelleGeomS, steelMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(side * 1.55, 0.85, 0.55);
    shuttleGroup.add(nacelle);

    const nozzle = new THREE.Mesh(nozzleGeom, mats.brassMat);
    nozzle.position.set(side * 1.55, 0.44, 0.55);
    shuttleGroup.add(nozzle);

    // Animated thruster plumes pointing downward/aft
    const flameOuter = new THREE.Mesh(flameOuterGeom, thrusterFlameMat);
    flameOuter.rotation.x = Math.PI;
    flameOuter.position.set(side * 1.55, -0.52, 0.55);
    shuttleGroup.add(flameOuter);
    shuttleFlames.push(flameOuter);

    const flameInner = new THREE.Mesh(flameInnerGeom, thrusterCoreMat);
    flameInner.rotation.x = Math.PI;
    flameInner.position.set(side * 1.55, -0.22, 0.55);
    shuttleGroup.add(flameInner);
    shuttleFlames.push(flameInner);

    // 9-10. Twin vertical tail fins
    const fin = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(0.12, 0.85, 0.92, 2, 0.03)),
      mats.brassMat
    );
    fin.position.set(side * 0.86, 1.45, 1.38);
    fin.rotation.z = side * -0.18;
    shuttleGroup.add(fin);
  }

  // 11-12. Retractable landing skids (grounded cleanly at y = 0)
  const landingSkids = new THREE.Group();
  shuttleGroup.add(landingSkids);
  for (const sx of [-0.72, 0.72]) {
    const skid = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(0.16, 0.1, 2.35, 2, 0.03)),
      steelMat
    );
    skid.position.set(sx, 0.06, 0.05);
    landingSkids.add(skid);
    for (const sz of [-0.72, 0.78]) {
      const strut = new THREE.Mesh(
        trackG(new THREE.CylinderGeometry(0.045, 0.055, 0.46, 8)),
        mats.brassMat
      );
      strut.position.set(sx, 0.28, sz);
      landingSkids.add(strut);
    }
  }

  // TIER 2 (eastWingLevel >= 2): Overhead Warehouse Cargo Gantry Crane
  const eastTier2Group = new THREE.Group();
  eastTier2Group.visible = false;
  eastTier2Group.scale.set(1, 0.05, 1);
  eastBuiltGroup.add(eastTier2Group);

  const gantryColGeom = trackG(new THREE.BoxGeometry(0.24, 3.6, 0.24));
  for (const gx of [-4.15, 4.35]) {
    for (const gz of [-6.0, -2.9]) {
      const col = new THREE.Mesh(gantryColGeom, steelMat);
      col.position.set(gx, 1.82, gz);
      eastTier2Group.add(col);
    }
  }
  const gantryBridge = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(8.9, 0.34, 0.52, 2, 0.04)),
    mats.brassMat
  );
  gantryBridge.position.set(0.1, 3.55, -4.45);
  eastTier2Group.add(gantryBridge);
  const gantryTrolley = new THREE.Group();
  gantryTrolley.position.set(0, 3.25, -4.45);
  eastTier2Group.add(gantryTrolley);
  gantryTrolley.add(
    new THREE.Mesh(trackG(new RoundedBoxGeometry(0.76, 0.34, 0.66, 2, 0.04)), shuttleDarkMat)
  );
  const gantryHookCrate = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.56, 0.44, 0.56, 2, 0.04)),
    amberGlowMat
  );
  gantryHookCrate.position.y = -0.82;
  gantryTrolley.add(gantryHookCrate);

  // TIER 3 (eastWingLevel >= 3): Orbital Control Beacon Tower & Rotating Cargo Radar
  const eastTier3Group = new THREE.Group();
  eastTier3Group.visible = false;
  eastTier3Group.scale.set(1, 0.05, 1);
  eastBuiltGroup.add(eastTier3Group);

  const ctrlTower = new THREE.Group();
  ctrlTower.position.set(3.85, 0.02, 6.05);
  eastTier3Group.add(ctrlTower);
  const towerShaft = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(1.15, 3.8, 1.15, 2, 0.06)),
    steelMat
  );
  towerShaft.position.y = 1.9;
  ctrlTower.add(towerShaft);
  const towerDeck = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(1.65, 0.72, 1.65, 2, 0.08)),
    shuttleCanopyMat
  );
  towerDeck.position.y = 4.05;
  ctrlTower.add(towerDeck);
  const towerRoof = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(1.85, 0.16, 1.85, 2, 0.04)),
    mats.brassMat
  );
  towerRoof.position.y = 4.48;
  ctrlTower.add(towerRoof);
  const radarPivot = new THREE.Group();
  radarPivot.position.y = 4.95;
  ctrlTower.add(radarPivot);
  const radarBar = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(1.45, 0.14, 0.12)),
    amberGlowMat
  );
  radarPivot.add(radarBar);

  // ===========================================================================
  // 3. VERTICAL EXPANSION — HQ SKY-DECK UPPER FLOORS (y = 3.95 / 6.95 / 9.95)
  // Positioned cleanly along the rear North Crown (z = -8.08) so all 6 offices below remain 100% open!
  // ===========================================================================
  const skyDeckRoot = new THREE.Group();
  skyDeckRoot.position.set(0, 0, SKY_Z);
  group.add(skyDeckRoot);

  // Subtle corner elevator foundation pads visible even at level 0
  const elevPadGeom = trackG(new RoundedBoxGeometry(1.6, 0.24, 1.6, 2, 0.04));
  for (const ex of [-(hqWidth / 2 + 0.15), hqWidth / 2 + 0.15]) {
    const ep = new THREE.Mesh(elevPadGeom, steelMat);
    ep.position.set(ex, 0.12, 0);
    skyDeckRoot.add(ep);
  }

  // Twin Panoramic Glass Elevator Towers (grow smoothly in height with skyDeckLevel!)
  const elevTowerLeft = new THREE.Group();
  elevTowerLeft.position.set(-(hqWidth / 2 + 0.15), 0.2, 0);
  const elevTowerRight = new THREE.Group();
  elevTowerRight.position.set(hqWidth / 2 + 0.15, 0.2, 0);
  const elevTowerGroup = new THREE.Group();
  elevTowerGroup.visible = false;
  elevTowerGroup.add(elevTowerLeft, elevTowerRight);
  skyDeckRoot.add(elevTowerGroup);

  const elevCabins: THREE.Group[] = [];
  const shaftFrameGeom = trackG(new THREE.BoxGeometry(0.11, 1, 0.11));
  const shaftGlassGeom = trackG(new THREE.BoxGeometry(1.22, 1, 1.22));
  const elevScalableShafts: THREE.Group[] = [];

  for (const tower of [elevTowerLeft, elevTowerRight]) {
    const shaft = new THREE.Group();
    const glassBox = new THREE.Mesh(shaftGlassGeom, mats.glassMat);
    glassBox.position.y = 0.5;
    shaft.add(glassBox);
    for (const cx of [-0.62, 0.62]) {
      for (const cz of [-0.62, 0.62]) {
        const col = new THREE.Mesh(shaftFrameGeom, mats.brassMat);
        col.position.set(cx, 0.5, cz);
        shaft.add(col);
      }
    }
    tower.add(shaft);
    elevScalableShafts.push(shaft);

    // Animated Illuminated Glass Elevator Cabin
    const cabin = new THREE.Group();
    cabin.position.y = 1.2;
    const cabBody = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(0.95, 1.15, 0.95, 2, 0.06)),
      shuttleDarkMat
    );
    const cabLight = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.99, 0.45, 0.99)),
      warmSkyLedMat
    );
    cabin.add(cabBody, cabLight);
    tower.add(cabin);
    elevCabins.push(cabin);
  }

  // Helper for Sky-Deck cantilevered floor deck
  const buildSkyDeckTier = (
    yPos: number,
    width: number,
    depth: number,
    accentMat: THREE.Material
  ): THREE.Group => {
    const tier = new THREE.Group();
    tier.position.set(0, yPos, 0);
    tier.visible = false;
    tier.scale.set(1, 0.05, 1);

    const baseBeam = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(width, 0.28, depth, 2, 0.05)),
      steelMat
    );
    tier.add(baseBeam);

    const floorTop = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(width - 0.3, 0.06, depth - 0.3)),
      oakSkyMat
    );
    floorTop.position.y = 0.16;
    tier.add(floorTop);

    // Front & back glowing architectural crown strips
    const ledGeom = trackG(new THREE.BoxGeometry(width - 0.2, 0.065, 0.08));
    for (const lz of [-depth / 2, depth / 2]) {
      const strip = new THREE.Mesh(ledGeom, accentMat);
      strip.position.set(0, 0.02, lz);
      tier.add(strip);
    }

    // Front & back panoramic glass railings with brass handrails
    const railGlassGeom = trackG(new THREE.BoxGeometry(width - 0.4, 0.72, 0.06));
    const railBrassGeom = trackG(new THREE.BoxGeometry(width - 0.35, 0.06, 0.1));
    for (const rz of [-depth / 2 + 0.08, depth / 2 - 0.08]) {
      const glass = new THREE.Mesh(railGlassGeom, mats.glassMat);
      glass.position.set(0, 0.54, rz);
      tier.add(glass);
      const brass = new THREE.Mesh(railBrassGeom, mats.brassMat);
      brass.position.set(0, 0.92, rz);
      tier.add(brass);
    }

    // Warm greenery planters along the deck
    const planterG = trackG(new RoundedBoxGeometry(1.15, 0.32, 0.56, 2, 0.04));
    const bushG = trackG(new RoundedBoxGeometry(0.42, 0.38, 0.42, 2, 0.08));
    for (const px of [-width * 0.35, width * 0.35]) {
      const p = new THREE.Mesh(planterG, mats.wallTrimMat);
      p.position.set(px, 0.34, -depth * 0.22);
      tier.add(p);
      const b = new THREE.Mesh(bushG, foliageMat);
      b.position.set(px, 0.64, -depth * 0.22);
      tier.add(b);
    }

    skyDeckRoot.add(tier);
    return tier;
  };

  // Sky-Deck Tier 1 (y = 3.95): Executive Sky-Bridge & Mezzanine Lounge
  const skyTier1 = buildSkyDeckTier(3.95, hqWidth + 0.6, 2.75, emeraldGlowMat);
  // Subtle executive lounge pods on Tier 1
  for (const lx of [-4.6, 4.6]) {
    const table = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.55, 0.35, 0.52, 12)),
      mats.brassMat
    );
    table.position.set(lx, 0.44, 0);
    skyTier1.add(table);
    const lamp = new THREE.Mesh(
      trackG(new THREE.SphereGeometry(0.16, 10, 8)),
      warmSkyLedMat
    );
    lamp.position.set(lx, 0.84, 0);
    skyTier1.add(lamp);
  }

  // Sky-Deck Tier 2 (y = 6.95): Orbital Command Deck & Holographic RX Globe
  const skyTier2 = buildSkyDeckTier(6.95, hqWidth - 2.6, 2.85, cyanGlowMat);
  const skyHoloGroup = new THREE.Group();
  skyHoloGroup.position.set(0, 1.48, 0);
  skyTier2.add(skyHoloGroup);
  const skyHoloSphere = new THREE.Mesh(
    trackG(new THREE.IcosahedronGeometry(0.86, 1)),
    holoMat
  );
  skyHoloGroup.add(skyHoloSphere);
  const skyHoloRing = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(1.26, 0.045, 10, 36)),
    amberGlowMat
  );
  skyHoloRing.rotation.x = Math.PI / 2.6;
  skyHoloGroup.add(skyHoloRing);

  // Sculpted brass columns linking Tier 1 -> Tier 2 -> Tier 3
  const skyPillarGeom = trackG(new THREE.CylinderGeometry(0.14, 0.16, 2.95, 10));
  for (const sx of [-7.8, 7.8]) {
    const col = new THREE.Mesh(skyPillarGeom, mats.brassMat);
    col.position.set(sx, -1.5, 0);
    skyTier2.add(col);
  }

  // Sky-Deck Tier 3 (y = 9.95): Apex Penthouse Crown & Sky Beacon
  const skyTier3 = buildSkyDeckTier(9.95, hqWidth - 7.4, 2.95, amberGlowMat);
  for (const sx of [-5.5, 5.5]) {
    const col = new THREE.Mesh(skyPillarGeom, mats.brassMat);
    col.position.set(sx, -1.5, 0);
    skyTier3.add(col);
  }
  // Golden Sculpted Wing Crown Canopy on Apex Penthouse
  const crownCanopy = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(10.8, 0.24, 3.2, 2, 0.06)),
    mats.brassMat
  );
  crownCanopy.position.set(0, 2.25, 0);
  skyTier3.add(crownCanopy);
  for (const cx of [-4.6, 4.6]) {
    const pillar = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.1, 0.12, 2.1, 8)),
      steelMat
    );
    pillar.position.set(cx, 1.18, 0);
    skyTier3.add(pillar);
    const beacon = new THREE.Mesh(
      trackG(new THREE.SphereGeometry(0.2, 10, 8)),
      amberGlowMat
    );
    beacon.position.set(cx, 2.58, 0);
    skyTier3.add(beacon);
  }
  const apexCrownHalo = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(1.75, 0.07, 10, 36)),
    emeraldGlowMat
  );
  apexCrownHalo.rotation.x = Math.PI / 2;
  apexCrownHalo.position.set(0, 2.75, 0);
  skyTier3.add(apexCrownHalo);

  // ===========================================================================
  // 4. DEDICATED BABY VOXEL ROBOTS FOR THE 3 NEW EXPANSION WINGS
  // ===========================================================================
  interface BabyWingBot {
    holder: THREE.Group;
    rig: RxVoxelRobotRig;
  }
  const createWingBot = (
    roleId: 'oracle' | 'closer' | 'scout',
    phaseOffset: number
  ): BabyWingBot => {
    const holder = new THREE.Group();
    holder.scale.setScalar(0.45);
    const rig = createRxVoxelRobot(roleId, geomCache, phaseOffset, {
      disableBuiltInDesk: true,
      innerCoreMode,
    });
    holder.add(rig.root);
    holder.visible = false;
    group.add(holder);
    return { holder, rig };
  };

  const westRndBot = createWingBot('oracle', 0.8);
  const eastLogisticsBot = createWingBot('closer', 2.4);
  const skyExecutiveBot = createWingBot('scout', 4.1);
  const allWingBots = [westRndBot, eastLogisticsBot, skyExecutiveBot];

  // ===========================================================================
  // 5. CLICKABLE RAYCAST HITBOXES & FOCUS TARGETS FOR ALL 3 SPATIAL WINGS
  // ===========================================================================
  const hitMat = trackM(new THREE.MeshBasicMaterial({ visible: false }));
  const westHitBox = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(WEST_W, 4.4, WING_D)),
    hitMat
  );
  westHitBox.position.set(WEST_X, 2.2, 0);
  westHitBox.userData.spatialWing = 'westWing' as SpatialWingKey;
  group.add(westHitBox);

  const eastHitBox = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(EAST_W, 4.4, WING_D)),
    hitMat
  );
  eastHitBox.position.set(EAST_X, 2.2, 0);
  eastHitBox.userData.spatialWing = 'eastWing' as SpatialWingKey;
  group.add(eastHitBox);

  const skyHitBox = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(hqWidth, 8.8, 3.2)),
    hitMat
  );
  skyHitBox.position.set(0, 7.6, SKY_Z);
  skyHitBox.userData.spatialWing = 'skyDeck' as SpatialWingKey;
  group.add(skyHitBox);

  const wingHitBoxes: Record<SpatialWingKey, THREE.Mesh> = {
    westWing: westHitBox,
    eastWing: eastHitBox,
    skyDeck: skyHitBox,
  };

  const wingFocusTargets: Record<SpatialWingKey, THREE.Vector3> = {
    westWing: new THREE.Vector3(WEST_X, 1.8, 0.2),
    eastWing: new THREE.Vector3(EAST_X, 1.8, 0.4),
    skyDeck: new THREE.Vector3(0, 6.4, SKY_Z),
  };

  const wingAnchors: Record<SpatialWingKey, THREE.Vector3> = {
    westWing: new THREE.Vector3(WEST_X, 4.4, 0),
    eastWing: new THREE.Vector3(EAST_X, 4.4, 0),
    skyDeck: new THREE.Vector3(0, 12.6, SKY_Z),
  };

  // ===========================================================================
  // 6. CARGO SHUTTLE FLIGHT STATE MACHINE
  // ===========================================================================
  let shuttleFlightActive = false;
  let shuttleFlightTime = 0;
  let autoLaunchCooldown = 14; // First scenic takeoff ~14s after unlocking East Wing!
  const SHUTTLE_TOTAL_DURATION = 14.5;

  const triggerShuttleLaunch = (): void => {
    if (!shuttleFlightActive) {
      shuttleFlightActive = true;
      shuttleFlightTime = 0;
      autoLaunchCooldown = 34;
    }
  };

  // ===========================================================================
  // 7. PER-FRAME UPDATE LOOP (ZERO ALLOCATIONS)
  // ===========================================================================
  const update = (
    expansion: ExpansionState,
    elapsed: number,
    dt: number,
    warehouseFillRatio = 0.45
  ): void => {
    const westLvl = Math.max(0, Math.min(3, expansion.westWingLevel ?? 0));
    const eastLvl = Math.max(0, Math.min(3, expansion.eastWingLevel ?? 0));
    const skyLvl = Math.max(0, Math.min(3, expansion.skyDeckLevel ?? 0));

    // --- LEFT WING (Energy & R&D Complex) ---
    westBlueprint.visible = westLvl === 0;
    westBuiltGroup.visible = westLvl >= 1;
    if (westLvl >= 1) {
      westBuiltGroup.scale.y = THREE.MathUtils.damp(westBuiltGroup.scale.y, 1, 6, dt);
      plasmaCrystal.rotation.y = elapsed * 1.15;
      plasmaCrystal.position.y = 1.72 + Math.sin(elapsed * 2.4) * 0.14;
      fusionGyroA.rotation.x = elapsed * 0.9;
      fusionGyroA.rotation.y = elapsed * 0.65;
      fusionGyroB.rotation.y = -elapsed * 1.35;
      fusionGyroB.rotation.z = elapsed * 0.78;
      // Energy pulse traveling along conduit pipe into HQ
      const pulsePhase = (elapsed * 0.85) % 1;
      conduitPulseOrb.position.x = 0.1 + pulsePhase * 4.65;
      conduitPulseOrb.scale.setScalar(0.85 + Math.sin(elapsed * 8) * 0.2);

      rndHoloCore.rotation.y = elapsed * 0.8;
      rndHoloCore.rotation.x = elapsed * 0.45;
      rndHoloRing.rotation.z = -elapsed * 1.1;

      // Baby R&D Voxel Robot commuting across West Glass Bridge
      westRndBot.holder.visible = true;
      const tW = (Math.sin(elapsed * 0.42) + 1) * 0.5;
      const dirW = Math.cos(elapsed * 0.42) >= 0 ? 1 : -1;
      westRndBot.holder.position.set(
        THREE.MathUtils.lerp(WEST_X + 1.4, -20.5, tW),
        0.06,
        0.2
      );
      westRndBot.holder.rotation.y = dirW > 0 ? Math.PI / 2 : -Math.PI / 2;
      updateRxRobot(westRndBot.rig, elapsed, dt, 'walk');
    } else {
      westRndBot.holder.visible = false;
    }

    westTier2Group.visible = westLvl >= 2;
    if (westLvl >= 2) {
      westTier2Group.scale.y = THREE.MathUtils.damp(westTier2Group.scale.y, 1, 6, dt);
      for (let i = 0; i < turbineRotors.length; i++) {
        turbineRotors[i].rotation.z -= dt * (2.6 + i * 0.35);
      }
    }

    westTier3Group.visible = westLvl >= 3;
    if (westLvl >= 3) {
      westTier3Group.scale.y = THREE.MathUtils.damp(westTier3Group.scale.y, 1, 6, dt);
      westCrownRing.position.y = 3.65 + Math.sin(elapsed * 2.1) * 0.16;
      westSpireOrb.scale.setScalar(0.9 + Math.sin(elapsed * 4.2) * 0.14);
    }

    // --- RIGHT WING (Logistics Terminal & Departing Cargo Shuttle) ---
    eastBlueprint.visible = eastLvl === 0;
    eastBuiltGroup.visible = eastLvl >= 1;
    if (eastLvl >= 1) {
      eastBuiltGroup.scale.y = THREE.MathUtils.damp(eastBuiltGroup.scale.y, 1, 6, dt);

      // Reflect live warehouse inventory fill ratio in 3D storage racks (minimum 3 visible crates)
      const visibleCrates = Math.max(
        3,
        Math.min(
          dynamicWarehouseCrates.length,
          Math.round(warehouseFillRatio * dynamicWarehouseCrates.length)
        )
      );
      for (let i = 0; i < dynamicWarehouseCrates.length; i++) {
        dynamicWarehouseCrates[i].visible = i < visibleCrates;
      }

      // Periodic scenic delivery takeoff even when idle
      if (!shuttleFlightActive) {
        autoLaunchCooldown -= dt;
        if (autoLaunchCooldown <= 0) {
          shuttleFlightActive = true;
          shuttleFlightTime = 0;
          autoLaunchCooldown = 34;
        }
      }

      // Animate Cargo Shuttle flight cycle
      if (shuttleFlightActive) {
        shuttleFlightTime += dt;
        const ft = shuttleFlightTime;

        if (ft < 1.5) {
          // Ignition & thruster spool-up on launch pad
          const u = ft / 1.5;
          shuttleGroup.position.set(
            launchPadCenter.x + Math.sin(ft * 42) * 0.03 * u,
            0.28 + u * 0.15,
            launchPadCenter.z
          );
          shuttleGroup.rotation.set(0, 0, 0);
          shuttleGroup.scale.setScalar(1);
          thrusterFlameMat.opacity = u * 0.78;
          thrusterCoreMat.opacity = u * 0.95;
          padBeaconMat.color.copy(padBeaconIdleColor).lerp(padBeaconLaunchColor, u);
        } else if (ft < 4.3) {
          // Vertical liftoff & hover climb
          const u = (ft - 1.5) / 2.8;
          const ease = u * u * (3 - 2 * u);
          shuttleGroup.position.set(
            launchPadCenter.x,
            0.43 + ease * 8.2,
            launchPadCenter.z
          );
          shuttleGroup.rotation.set(ease * 0.22, -ease * 0.35, -ease * 0.12);
          shuttleGroup.scale.setScalar(1);
          landingSkids.scale.y = Math.max(0.15, 1 - ease * 0.85);
          thrusterFlameMat.opacity = 0.85;
          thrusterCoreMat.opacity = 0.98;
          padBeaconMat.color.copy(padBeaconLaunchColor);
        } else if (ft < 9.5) {
          // Departing orbital arc banking toward North-East sky!
          const u = (ft - 4.3) / 5.2;
          const accel = u * u;
          shuttleGroup.position.set(
            launchPadCenter.x + accel * 38,
            8.63 + accel * 18,
            launchPadCenter.z - accel * 28
          );
          shuttleGroup.rotation.set(0.22 + u * 0.35, -0.35 - u * 0.45, -0.12 - u * 0.24);
          const fadeScale = u > 0.72 ? Math.max(0.02, 1 - (u - 0.72) / 0.28) : 1;
          shuttleGroup.scale.setScalar(fadeScale);
          thrusterFlameMat.opacity = 0.9 * fadeScale;
          thrusterCoreMat.opacity = 1.0 * fadeScale;
          padBeaconMat.color.copy(padBeaconLaunchColor);
        } else if (ft < SHUTTLE_TOTAL_DURATION) {
          // Smooth return descent from South-East horizon back onto launch pad
          const u = (ft - 9.5) / (SHUTTLE_TOTAL_DURATION - 9.5);
          const decel = 1 - Math.pow(1 - u, 3);
          shuttleGroup.position.set(
            launchPadCenter.x + (1 - decel) * 20,
            0.28 + (1 - decel) * 14,
            launchPadCenter.z + (1 - decel) * 12
          );
          shuttleGroup.rotation.set(
            (1 - decel) * -0.18,
            (1 - decel) * 0.38,
            (1 - decel) * 0.14
          );
          const appearScale = Math.min(1, u * 4.5);
          shuttleGroup.scale.setScalar(appearScale);
          landingSkids.scale.y = Math.min(1, 0.15 + decel * 0.85);
          const brakeGlow = Math.sin(u * Math.PI);
          thrusterFlameMat.opacity = brakeGlow * 0.72;
          thrusterCoreMat.opacity = brakeGlow * 0.88;
          padBeaconMat.color.copy(padBeaconLaunchColor).lerp(padBeaconIdleColor, decel);
        } else {
          shuttleFlightActive = false;
          shuttleFlightTime = 0;
          shuttleGroup.position.set(launchPadCenter.x, 0.28, launchPadCenter.z);
          shuttleGroup.rotation.set(0, 0, 0);
          shuttleGroup.scale.setScalar(1);
          landingSkids.scale.y = 1;
          thrusterFlameMat.opacity = 0;
          thrusterCoreMat.opacity = 0;
          padBeaconMat.color.copy(padBeaconIdleColor);
        }

        // Subtle flame flicker
        const flick = 0.88 + Math.sin(elapsed * 45) * 0.16;
        for (let fi = 0; fi < shuttleFlames.length; fi++) {
          shuttleFlames[fi].scale.set(1, flick, 1);
        }
      } else {
        shuttleGroup.position.set(launchPadCenter.x, 0.28, launchPadCenter.z);
        shuttleGroup.rotation.set(0, 0, 0);
        shuttleGroup.scale.setScalar(1);
        landingSkids.scale.y = 1;
        thrusterFlameMat.opacity = 0;
        thrusterCoreMat.opacity = 0;
        padBeaconMat.color.copy(padBeaconIdleColor);
      }

      // Baby Logistics Voxel Robot shuttling across East Bridge
      eastLogisticsBot.holder.visible = true;
      const tE = (Math.sin(elapsed * 0.44 + 1.2) + 1) * 0.5;
      const dirE = Math.cos(elapsed * 0.44 + 1.2) >= 0 ? 1 : -1;
      eastLogisticsBot.holder.position.set(
        THREE.MathUtils.lerp(20.5, EAST_X - 1.4, tE),
        0.06,
        0.2
      );
      eastLogisticsBot.holder.rotation.y = dirE > 0 ? Math.PI / 2 : -Math.PI / 2;
      updateRxRobot(eastLogisticsBot.rig, elapsed, dt, 'walk');
    } else {
      eastLogisticsBot.holder.visible = false;
    }

    eastTier2Group.visible = eastLvl >= 2;
    if (eastLvl >= 2) {
      eastTier2Group.scale.y = THREE.MathUtils.damp(eastTier2Group.scale.y, 1, 6, dt);
      gantryTrolley.position.x = Math.sin(elapsed * 0.72) * 3.1;
    }

    eastTier3Group.visible = eastLvl >= 3;
    if (eastLvl >= 3) {
      eastTier3Group.scale.y = THREE.MathUtils.damp(eastTier3Group.scale.y, 1, 6, dt);
      radarPivot.rotation.y = elapsed * 1.65;
    }

    // --- VERTICAL EXPANSION (Sky-Deck Upper Floors + Twin Animated Glass Elevators) ---
    elevTowerGroup.visible = skyLvl >= 1;
    if (skyLvl >= 1) {
      const targetShaftH = skyLvl === 1 ? 4.4 : skyLvl === 2 ? 7.4 : 10.6;
      for (let i = 0; i < elevScalableShafts.length; i++) {
        elevScalableShafts[i].scale.y = THREE.MathUtils.damp(
          elevScalableShafts[i].scale.y,
          targetShaftH,
          6,
          dt
        );
      }
      const maxTravel = Math.max(2.6, targetShaftH - 1.5);
      elevCabins[0].position.y = 0.85 + ((Math.sin(elapsed * 0.65) + 1) * 0.5) * maxTravel;
      elevCabins[1].position.y = 0.85 + ((Math.sin(elapsed * 0.65 + Math.PI) + 1) * 0.5) * maxTravel;
    }

    skyTier1.visible = skyLvl >= 1;
    if (skyLvl >= 1) {
      skyTier1.scale.y = THREE.MathUtils.damp(skyTier1.scale.y, 1, 6, dt);
      skyExecutiveBot.holder.visible = true;
      const tS = (Math.sin(elapsed * 0.34) + 1) * 0.5;
      const dirS = Math.cos(elapsed * 0.34) >= 0 ? 1 : -1;
      skyExecutiveBot.holder.position.set(
        THREE.MathUtils.lerp(-8.8, 8.8, tS),
        4.16,
        SKY_Z + 0.35
      );
      skyExecutiveBot.holder.rotation.y = dirS > 0 ? Math.PI / 2 : -Math.PI / 2;
      updateRxRobot(skyExecutiveBot.rig, elapsed, dt, 'walk');
    } else {
      skyExecutiveBot.holder.visible = false;
    }

    skyTier2.visible = skyLvl >= 2;
    if (skyLvl >= 2) {
      skyTier2.scale.y = THREE.MathUtils.damp(skyTier2.scale.y, 1, 6, dt);
      skyHoloSphere.rotation.y = elapsed * 0.72;
      skyHoloSphere.rotation.x = elapsed * 0.34;
      skyHoloRing.rotation.z = elapsed * 0.95;
    }

    skyTier3.visible = skyLvl >= 3;
    if (skyLvl >= 3) {
      skyTier3.scale.y = THREE.MathUtils.damp(skyTier3.scale.y, 1, 6, dt);
      apexCrownHalo.position.y = 2.75 + Math.sin(elapsed * 2.2) * 0.16;
      apexCrownHalo.rotation.z = elapsed * 0.65;
    }
  };

  const setInnerCoreMode = (mode: InnerCoreColorMode): void => {
    for (let i = 0; i < allWingBots.length; i++) {
      setRobotInnerCoreColor(allWingBots[i].rig, mode);
    }
  };

  const refreshAppearances = (): void => {
    for (let i = 0; i < allWingBots.length; i++) {
      const rig = allWingBots[i].rig;
      setRobotStudioAppearance(rig, getSavedRobotAppearance(rig.agentId));
    }
  };

  const dispose = (): void => {
    for (let i = 0; i < allWingBots.length; i++) {
      disposeRxRobot(allWingBots[i].rig);
    }
  };

  return {
    group,
    wingHitBoxes,
    wingFocusTargets,
    wingAnchors,
    triggerShuttleLaunch,
    setInnerCoreMode,
    refreshAppearances,
    dispose,
    update,
  };
}
