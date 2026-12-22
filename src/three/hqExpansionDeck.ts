import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  getConstructionProgress,
  type ConstructionZoneKey,
  type ExpansionState,
} from '../data/expansionPhases';
import type { AgentId } from '../types/bothq';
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

export interface ExpansionDeckMaterials {
  plinthMat: THREE.Material;
  wallMat: THREE.Material;
  wallTrimMat: THREE.Material;
  darkMetalMat: THREE.Material;
  brassMat: THREE.Material;
  glassMat: THREE.Material;
  emeraldGlowMat: THREE.Material;
  warmBulbMat: THREE.Material;
}

export interface ExpansionDeckHandle {
  group: THREE.Group;
  hitBox: THREE.Mesh;
  zoneHitBoxes: Record<ConstructionZoneKey, THREE.Mesh>;
  zoneFocusTargets: Record<ConstructionZoneKey, THREE.Vector3>;
  droneHitBox: THREE.Mesh;
  droneWorldPos: THREE.Vector3;
  badgeAnchor: THREE.Vector3;
  campusCenter: THREE.Vector3;
  zoneAnchors: Record<ConstructionZoneKey, THREE.Vector3>;
  setInnerCoreMode: (mode: InnerCoreColorMode) => void;
  refreshAppearances: () => void;
  dispose: () => void;
  update: (
    expansion: ExpansionState,
    elapsed: number,
    dt: number,
    forceLockedDemo?: boolean,
    nowMs?: number,
    droneActive?: boolean
  ) => void;
}

interface DimmableEntry {
  mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
  litColor: THREE.Color;
  darkColor: THREE.Color;
}

interface ConstructionSiteRig {
  group: THREE.Group;
  cranePivot: THREE.Group;
  trolleyGroup: THREE.Group;
  hoistCable: THREE.Mesh;
  hoistLoad: THREE.Mesh;
  beacons: THREE.Mesh[];
  phaseOffset: number;
}

const DARK_OFF_LED = new THREE.Color(0x0d131c);

/**
 * Korak 5B — Monumental Panoramic 3D Expansion Campus (Full 39.2m × 11.4m Span)
 * Directly connected to the HQ via 3 illuminated North Glass Sky-Bridges + West & East
 * Perimeter Walkways leading from real sliding glass doors, with live patrolling Campus & Builder bots:
 *  - West Wing   (x = -12.8): Phase 2 RAXDEV Skyscraper (~7.2m grand glass & brass tower)
 *  - Center Wing (x =   0.0): Phase 3 Robot Factory (wide automated robotics bay + conveyors + 3D printer)
 *  - East Wing   (x = +12.8): Phase 4 Data Campus (expanded solar park + twin cooling towers + Quantum Core)
 *
 * Performance: ZERO extra shadow lights, shared geometries/materials, zero per-frame allocations.
 */
export function buildHqExpansionDeck(
  _hqWidth: number,
  hqDepth: number,
  mats: ExpansionDeckMaterials,
  trackG: <T extends THREE.BufferGeometry>(g: T) => T,
  trackM: <T extends THREE.Material>(m: T) => T,
  geomCache: VoxelGeometryCache,
  innerCoreMode: InnerCoreColorMode = 'ivory'
): ExpansionDeckHandle {
  const DECK_W = 39.2;
  const DECK_D = 11.4;
  const BRIDGE_GAP = 1.65;
  const DECK_Z = -(hqDepth / 2 + BRIDGE_GAP + DECK_D / 2); // ~ -15.25
  const DECK_FRONT_Z = -(hqDepth / 2 + BRIDGE_GAP); // ~ -9.55
  const PROMENADE_Z = DECK_FRONT_Z - 1.15; // ~ -10.70
  const PAD_Z = DECK_Z - 0.85; // ~ -16.10

  const ZONE_X = {
    skyscraper: -12.8,
    factory: 0.0,
    campus: 12.8,
  } as const;

  const group = new THREE.Group();

  const makeZoneDimmableStd = (
    list: DimmableEntry[],
    litHex: number,
    darkHex: number,
    roughness: number,
    metalness: number
  ): THREE.MeshStandardMaterial => {
    const mat = trackM(
      new THREE.MeshStandardMaterial({
        color: darkHex,
        roughness,
        metalness,
      })
    );
    list.push({
      mat,
      litColor: new THREE.Color(litHex),
      darkColor: new THREE.Color(darkHex),
    });
    return mat;
  };

  const makeZoneDimmableBasic = (
    list: DimmableEntry[],
    litHex: number,
    darkHex = 0x0d131c
  ): THREE.MeshBasicMaterial => {
    const mat = trackM(
      new THREE.MeshBasicMaterial({
        color: darkHex,
        toneMapped: false,
      })
    );
    list.push({
      mat,
      litColor: new THREE.Color(litHex),
      darkColor: new THREE.Color(darkHex),
    });
    return mat;
  };

  const skyDimList: DimmableEntry[] = [];
  const factoryDimList: DimmableEntry[] = [];
  const campusDimList: DimmableEntry[] = [];

  // Shared architectural deck materials
  const deckSurfaceMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x151b26,
      roughness: 0.62,
      metalness: 0.16,
    })
  );
  const promenadeMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x1d2534,
      roughness: 0.54,
      metalness: 0.14,
    })
  );
  const padSlateMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x1c2432,
      roughness: 0.56,
      metalness: 0.2,
    })
  );
  const planterSoilMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x26201c,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const foliageMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x2a7a52,
      roughness: 0.62,
      metalness: 0.04,
    })
  );
  const northRimLedMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0x1f4b6e,
      toneMapped: false,
    })
  );
  const bridgeLedMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      toneMapped: false,
    })
  );
  const northRimLitColor = new THREE.Color(0x38bdf8);
  const northRimBuildColor = new THREE.Color(0xf59e0b);
  const northRimIdleColor = new THREE.Color(0x1f4b6e);

  // Shared 3D Construction Site materials
  const scaffSteelMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x8695a8,
      roughness: 0.4,
      metalness: 0.72,
    })
  );
  const timberPlankMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x9a693f,
      roughness: 0.82,
      metalness: 0.06,
    })
  );
  const craneAmberMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.34,
      metalness: 0.32,
    })
  );
  const craneCharcoalMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x1e2532,
      roughness: 0.48,
      metalness: 0.58,
    })
  );
  const concreteWeightMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x525d6d,
      roughness: 0.84,
      metalness: 0.08,
    })
  );
  const barrierAmberGlowMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      toneMapped: false,
    })
  );
  const beaconPulseMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      toneMapped: false,
    })
  );
  const beaconHotColor = new THREE.Color(0xfde047);
  const beaconDimColor = new THREE.Color(0xb45309);
  const cyanVoxelLoadMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.25,
    })
  );
  const blueprintLineMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0x2c5a8a,
      transparent: true,
      opacity: 0.72,
      toneMapped: false,
    })
  );
  const idleBarrierMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x2c3647,
      roughness: 0.52,
      metalness: 0.35,
    })
  );
  const idleAmberStripMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x854d0e,
      roughness: 0.45,
      metalness: 0.22,
    })
  );

  // ===========================================================================
  // 1. MONUMENTAL FULL-WIDTH CAMPUS DECK + PROMENADE BOULEVARD
  // ===========================================================================
  const deckPlinth = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(DECK_W + 0.9, 0.72, DECK_D + 0.5, 2, 0.1)),
    mats.plinthMat
  );
  deckPlinth.position.set(0, -0.34, DECK_Z);
  deckPlinth.receiveShadow = true;
  group.add(deckPlinth);

  const deckTop = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(DECK_W, 0.08, DECK_D)),
    deckSurfaceMat
  );
  deckTop.position.set(0, 0.0, DECK_Z);
  deckTop.receiveShadow = true;
  group.add(deckTop);

  // Illuminated Campus Promenade Boulevard running across the entire front edge (robot walkway!)
  const promenadeMesh = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(DECK_W - 1.2, 0.03, 2.25)),
    promenadeMat
  );
  promenadeMesh.position.set(0, 0.055, PROMENADE_Z);
  promenadeMesh.receiveShadow = true;
  group.add(promenadeMesh);

  const promLedGeom = trackG(new THREE.BoxGeometry(DECK_W - 1.4, 0.02, 0.055));
  for (const lz of [PROMENADE_Z - 1.05, PROMENADE_Z + 1.05]) {
    const led = new THREE.Mesh(promLedGeom, northRimLedMat);
    led.position.set(0, 0.075, lz);
    group.add(led);
  }

  // Front & back campus architectural perimeter LED rims
  const rimEdgeGeom = trackG(new THREE.BoxGeometry(DECK_W - 0.6, 0.05, 0.07));
  const northRimLed = new THREE.Mesh(rimEdgeGeom, northRimLedMat);
  northRimLed.position.set(0, 0.05, DECK_Z - DECK_D / 2 + 0.08);
  group.add(northRimLed);
  const southRimLed = new THREE.Mesh(rimEdgeGeom, bridgeLedMat);
  southRimLed.position.set(0, 0.05, DECK_FRONT_Z - 0.05);
  group.add(southRimLed);

  // Decorative architectural greenery planters along the Campus Promenade between zones
  const planterBoxGeom = trackG(new RoundedBoxGeometry(1.7, 0.36, 0.8, 2, 0.04));
  const soilGeom = trackG(new THREE.BoxGeometry(1.5, 0.06, 0.62));
  const bushGeom = trackG(new RoundedBoxGeometry(0.46, 0.42, 0.46, 2, 0.08));
  for (const px of [-6.45, 6.45]) {
    const pl = new THREE.Group();
    pl.position.set(px, 0.05, PROMENADE_Z - 1.6);
    const box = new THREE.Mesh(planterBoxGeom, mats.wallTrimMat);
    box.position.y = 0.18;
    const soil = new THREE.Mesh(soilGeom, planterSoilMat);
    soil.position.y = 0.35;
    pl.add(box, soil);
    for (const bx of [-0.46, 0, 0.46]) {
      const bush = new THREE.Mesh(bushGeom, foliageMat);
      bush.position.set(bx, 0.56 + (bx === 0 ? 0.08 : 0), 0);
      pl.add(bush);
    }
    group.add(pl);
  }

  // ===========================================================================
  // 2. FIVE ILLUMINATED GLASS BRIDGES & SIDE WALKWAYS CONNECTING HQ DOORS -> CAMPUS
  // ===========================================================================
  const bridgeLen = BRIDGE_GAP + 0.55;
  const bridgeCenterZ = -(hqDepth / 2 + BRIDGE_GAP / 2);
  const bridgeRailGlassGeom = trackG(new THREE.BoxGeometry(0.06, 0.68, bridgeLen));
  const bridgeRailTopGeom = trackG(new THREE.BoxGeometry(0.09, 0.06, bridgeLen));
  const bridgeGuideGeom = trackG(new THREE.BoxGeometry(0.06, 0.025, bridgeLen + 0.4));

  const buildNorthBridge = (bx: number, bw: number) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bridgeCenterZ);

    const slab = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(bw, 0.16, bridgeLen, 2, 0.03)),
      promenadeMat
    );
    slab.position.y = -0.02;
    slab.receiveShadow = true;
    bg.add(slab);

    for (const side of [-1, 1]) {
      const rx = side * (bw / 2 - 0.06);
      const glassRail = new THREE.Mesh(bridgeRailGlassGeom, mats.glassMat);
      glassRail.position.set(rx, 0.38, 0);
      bg.add(glassRail);

      const topBar = new THREE.Mesh(bridgeRailTopGeom, mats.brassMat);
      topBar.position.set(rx, 0.74, 0);
      bg.add(topBar);

      const led = new THREE.Mesh(bridgeGuideGeom, bridgeLedMat);
      led.position.set(rx - side * 0.14, 0.07, 0);
      bg.add(led);
    }
    group.add(bg);
  };

  // 3 Direct North Glass Bridges aligned with the 3 clear HQ North Sliding Glass Doors!
  buildNorthBridge(-6.5, 2.35); // West Bridge -> Skyscraper Plaza
  buildNorthBridge(0.85, 2.65); // Grand Central Bridge -> Robot Factory & Main Campus Plaza
  buildNorthBridge(8.2, 2.35); // East Bridge -> Data Campus

  // West & East Exterior Perimeter Walkways connecting Boardroom West Door & Studio East Door directly to Campus!
  const sideWalkLen = hqDepth / 2 + BRIDGE_GAP + 2.4; // spans from z = +1.3 to z = -10.8
  const sideWalkCenterZ = (1.3 + PROMENADE_Z) / 2;
  const sideWalkSlabGeom = trackG(new RoundedBoxGeometry(1.75, 0.14, sideWalkLen, 2, 0.03));
  const sideWalkLedGeom = trackG(new THREE.BoxGeometry(0.055, 0.022, sideWalkLen - 0.2));
  const sideWalkRailGeom = trackG(new THREE.BoxGeometry(0.06, 0.62, sideWalkLen));

  for (const side of [-1, 1]) {
    const sx = side * 20.48;
    const sw = new THREE.Mesh(sideWalkSlabGeom, promenadeMat);
    sw.position.set(sx, -0.02, sideWalkCenterZ);
    sw.receiveShadow = true;
    group.add(sw);

    const outerRail = new THREE.Mesh(sideWalkRailGeom, mats.glassMat);
    outerRail.position.set(sx + side * 0.82, 0.34, sideWalkCenterZ);
    group.add(outerRail);

    const outerLed = new THREE.Mesh(sideWalkLedGeom, bridgeLedMat);
    outerLed.position.set(sx + side * 0.68, 0.06, sideWalkCenterZ);
    group.add(outerLed);

    // Connector landing turning smoothly onto the Campus Promenade
    const turnLanding = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(2.5, 0.14, 2.35, 2, 0.03)),
      promenadeMat
    );
    turnLanding.position.set(side * 19.65, -0.02, PROMENADE_Z);
    group.add(turnLanding);
  }

  // ===========================================================================
  // 3. THREE ENLARGED ZONE PADS + IDLE BLUEPRINT PLOTS
  // ===========================================================================
  const padSpecs = [
    { key: 'skyscraper' as const, x: ZONE_X.skyscraper, w: 10.6, d: 8.1 },
    { key: 'factory' as const, x: ZONE_X.factory, w: 11.4, d: 8.1 },
    { key: 'campus' as const, x: ZONE_X.campus, w: 10.6, d: 8.1 },
  ];

  const bollardGeom = trackG(new THREE.CylinderGeometry(0.08, 0.1, 0.42, 8));
  const bollardCapGeom = trackG(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 8));
  const footingGeom = trackG(new RoundedBoxGeometry(0.96, 0.18, 0.96, 2, 0.04));
  const stackedBeamGeom = trackG(new THREE.BoxGeometry(2.35, 0.15, 0.19));
  const idleBarrierPostGeom = trackG(new THREE.BoxGeometry(0.11, 0.56, 0.11));
  const idleBarrierRailGeom = trackG(new THREE.BoxGeometry(2.45, 0.15, 0.08));
  const idleBarrierStripGeom = trackG(new THREE.BoxGeometry(0.42, 0.156, 0.09));

  const zoneDarkPadMats: THREE.MeshBasicMaterial[] = [];
  const zoneDarkPadMeshes: THREE.Mesh[] = [];
  const idlePlotGroups: THREE.Group[] = [];

  padSpecs.forEach((ps) => {
    const pad = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(ps.w, 0.12, ps.d, 2, 0.05)),
      padSlateMat
    );
    pad.position.set(ps.x, 0.08, PAD_Z);
    pad.receiveShadow = true;
    group.add(pad);

    const bxOff = ps.w / 2 - 0.35;
    const bzOff = ps.d / 2 - 0.35;
    for (const bx of [-bxOff, bxOff]) {
      for (const bz of [-bzOff, bzOff]) {
        const b = new THREE.Mesh(bollardGeom, mats.darkMetalMat);
        b.position.set(ps.x + bx, 0.32, PAD_Z + bz);
        group.add(b);
        const cap = new THREE.Mesh(bollardCapGeom, mats.brassMat);
        cap.position.set(ps.x + bx, 0.55, PAD_Z + bz);
        group.add(cap);
      }
    }

    // Subtle twilight veil when locked (lighter than before so the plot stays crisp & readable!)
    const darkPadMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0x060a14,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    const darkPadMesh = new THREE.Mesh(
      trackG(new THREE.PlaneGeometry(ps.w - 0.25, ps.d - 0.25)),
      darkPadMat
    );
    darkPadMesh.rotation.x = -Math.PI / 2;
    darkPadMesh.position.set(ps.x, 0.145, PAD_Z);
    group.add(darkPadMesh);
    zoneDarkPadMats.push(darkPadMat);
    zoneDarkPadMeshes.push(darkPadMesh);

    // Architectural Idle Blueprint Construction Plot (shown while locked & not building)
    const idlePlot = new THREE.Group();
    idlePlot.position.set(ps.x, 0.15, PAD_Z);

    const bpW = ps.w - 1.5;
    const bpD = ps.d - 1.5;
    const bpEdgeX = trackG(new THREE.BoxGeometry(bpW, 0.022, 0.075));
    const bpEdgeZ = trackG(new THREE.BoxGeometry(0.075, 0.022, bpD));
    const bpCrossX = trackG(new THREE.BoxGeometry(bpW - 0.3, 0.015, 0.035));
    const bpCrossZ = trackG(new THREE.BoxGeometry(0.035, 0.015, bpD - 0.3));

    for (const bz of [-bpD / 2, bpD / 2]) {
      const ex = new THREE.Mesh(bpEdgeX, blueprintLineMat);
      ex.position.set(0, 0.015, bz);
      idlePlot.add(ex);
    }
    for (const bx of [-bpW / 2, bpW / 2]) {
      const ez = new THREE.Mesh(bpEdgeZ, blueprintLineMat);
      ez.position.set(bx, 0.015, 0);
      idlePlot.add(ez);
    }
    const cx = new THREE.Mesh(bpCrossX, blueprintLineMat);
    cx.position.y = 0.012;
    const cz = new THREE.Mesh(bpCrossZ, blueprintLineMat);
    cz.position.y = 0.012;
    idlePlot.add(cx, cz);

    // 4 heavy concrete foundation footings
    for (const fx of [-bpW * 0.32, bpW * 0.32]) {
      for (const fz of [-bpD * 0.32, bpD * 0.32]) {
        const ft = new THREE.Mesh(footingGeom, concreteWeightMat);
        ft.position.set(fx, 0.09, fz);
        idlePlot.add(ft);
      }
    }

    // Stacked steel I-beams waiting on plot
    for (let gi = 0; gi < 3; gi++) {
      const beam = new THREE.Mesh(stackedBeamGeom, craneCharcoalMat);
      beam.position.set(-bpW * 0.22, 0.08 + (gi === 2 ? 0.15 : 0), bpD * 0.35 + (gi % 2) * 0.24);
      idlePlot.add(beam);
    }

    // Perimeter front barriers (amber/charcoal safety rails)
    for (const bx of [-2.4, 2.4]) {
      const bGroup = new THREE.Group();
      bGroup.position.set(bx, 0, ps.d / 2 - 0.28);
      for (const pxOff of [-1.02, 1.02]) {
        const post = new THREE.Mesh(idleBarrierPostGeom, idleBarrierMat);
        post.position.set(pxOff, 0.28, 0);
        bGroup.add(post);
      }
      const rail = new THREE.Mesh(idleBarrierRailGeom, idleBarrierMat);
      rail.position.set(0, 0.42, 0);
      bGroup.add(rail);
      for (const sx of [-0.65, 0.65]) {
        const strip = new THREE.Mesh(idleBarrierStripGeom, idleAmberStripMat);
        strip.position.set(sx, 0.42, 0);
        bGroup.add(strip);
      }
      idlePlot.add(bGroup);
    }

    group.add(idlePlot);
    idlePlotGroups.push(idlePlot);
  });

  // ===========================================================================
  // 4. ENLARGED 3D CONSTRUCTION SITE RIGS (SCAFFOLDING + TOWER CRANE + BARRIERS)
  // ===========================================================================
  const scaffPoleGeom = trackG(new THREE.CylinderGeometry(0.052, 0.052, 1, 6));
  const scaffRailUnitGeom = trackG(new THREE.BoxGeometry(1, 0.065, 0.065));
  const scaffPlankUnitGeom = trackG(new THREE.BoxGeometry(1, 0.055, 0.48));
  const activeBarrierRailGeom = trackG(new THREE.BoxGeometry(2.85, 0.18, 0.09));
  const activeBarrierStripeGeom = trackG(new THREE.BoxGeometry(0.38, 0.188, 0.1));
  const beaconDomeGeom = trackG(new THREE.SphereGeometry(0.115, 8, 6));
  const craneBaseGeom = trackG(new RoundedBoxGeometry(1.05, 0.34, 1.05, 2, 0.04));
  const craneMastPostGeom = trackG(new THREE.BoxGeometry(0.085, 1, 0.085));
  const craneMastRingGeom = trackG(new THREE.BoxGeometry(0.52, 0.07, 0.52));
  const craneCabGeom = trackG(new RoundedBoxGeometry(0.74, 0.64, 0.66, 2, 0.05));
  const craneCabGlassGeom = trackG(new THREE.BoxGeometry(0.48, 0.34, 0.68));
  const craneJibGeom = trackG(new THREE.BoxGeometry(5.6, 0.22, 0.34));
  const craneCounterGeom = trackG(new RoundedBoxGeometry(0.92, 0.52, 0.66, 2, 0.04));
  const craneApexGeom = trackG(new THREE.ConeGeometry(0.32, 0.88, 4));
  const trolleyGeom = trackG(new RoundedBoxGeometry(0.38, 0.2, 0.42, 2, 0.03));
  const cableGeom = trackG(new THREE.CylinderGeometry(0.02, 0.02, 1, 6));
  const voxelLoadGeom = trackG(new RoundedBoxGeometry(0.76, 0.64, 0.76, 2, 0.06));

  const buildConstructionSiteRig = (
    zoneX: number,
    scaffW: number,
    scaffD: number,
    scaffH: number,
    craneH: number,
    phaseOffset: number
  ): ConstructionSiteRig => {
    const rigGroup = new THREE.Group();
    rigGroup.position.set(zoneX, 0.14, PAD_Z);
    rigGroup.visible = false;

    const halfW = scaffW / 2;
    const halfD = scaffD / 2;

    for (const px of [-halfW, 0, halfW]) {
      for (const pz of [-halfD, halfD]) {
        const pole = new THREE.Mesh(scaffPoleGeom, scaffSteelMat);
        pole.scale.set(1, scaffH, 1);
        pole.position.set(px, scaffH / 2, pz);
        rigGroup.add(pole);
      }
    }

    const tiers = scaffH > 4.2 ? [1.35, 2.75, 4.15, 5.55] : [1.35, 2.75];
    tiers.forEach((ty, idx) => {
      if (ty > scaffH) return;
      for (const pz of [-halfD, halfD]) {
        const rFront = new THREE.Mesh(scaffRailUnitGeom, scaffSteelMat);
        rFront.scale.set(scaffW, 1, 1);
        rFront.position.set(0, ty, pz);
        rigGroup.add(rFront);
      }
      for (const px of [-halfW, halfW]) {
        const rSide = new THREE.Mesh(scaffRailUnitGeom, scaffSteelMat);
        rSide.scale.set(scaffD, 1, 1);
        rSide.rotation.y = Math.PI / 2;
        rSide.position.set(px, ty, 0);
        rigGroup.add(rSide);
      }
      const plankFront = new THREE.Mesh(scaffPlankUnitGeom, timberPlankMat);
      plankFront.scale.set(scaffW - 0.35, 1, 1);
      plankFront.position.set(0, ty + 0.04, halfD - 0.2);
      rigGroup.add(plankFront);

      if (idx % 2 === 0) {
        const plankSide = new THREE.Mesh(scaffPlankUnitGeom, timberPlankMat);
        plankSide.scale.set(scaffD - 0.4, 1, 1);
        plankSide.rotation.y = Math.PI / 2;
        plankSide.position.set(-halfW + 0.2, ty + 0.04, 0);
        rigGroup.add(plankSide);
      }
    });

    // Tower Crane at back-right corner
    const craneX = halfW + 0.85;
    const craneZ = -halfD + 0.4;
    const craneBase = new THREE.Mesh(craneBaseGeom, concreteWeightMat);
    craneBase.position.set(craneX, 0.17, craneZ);
    rigGroup.add(craneBase);

    for (const mx of [-0.22, 0.22]) {
      for (const mz of [-0.22, 0.22]) {
        const post = new THREE.Mesh(craneMastPostGeom, craneCharcoalMat);
        post.scale.set(1, craneH, 1);
        post.position.set(craneX + mx, craneH / 2 + 0.16, craneZ + mz);
        rigGroup.add(post);
      }
    }
    const collarCount = Math.max(5, Math.floor(craneH / 0.95));
    for (let ci = 1; ci <= collarCount; ci++) {
      const collar = new THREE.Mesh(craneMastRingGeom, craneAmberMat);
      collar.position.set(craneX, 0.3 + (ci / collarCount) * (craneH - 0.35), craneZ);
      rigGroup.add(collar);
    }

    const cranePivot = new THREE.Group();
    cranePivot.position.set(craneX, craneH + 0.3, craneZ);
    rigGroup.add(cranePivot);

    const apex = new THREE.Mesh(craneApexGeom, craneAmberMat);
    apex.position.set(0, 0.72, 0);
    apex.rotation.y = Math.PI / 4;
    cranePivot.add(apex);

    const cab = new THREE.Mesh(craneCabGeom, craneAmberMat);
    cab.position.set(0, 0.2, 0.48);
    cranePivot.add(cab);

    const cabGlass = new THREE.Mesh(craneCabGlassGeom, mats.glassMat);
    cabGlass.position.set(0, 0.22, 0.5);
    cranePivot.add(cabGlass);

    const jib = new THREE.Mesh(craneJibGeom, craneAmberMat);
    jib.position.set(-1.68, 0.48, 0);
    cranePivot.add(jib);

    const counterWeight = new THREE.Mesh(craneCounterGeom, concreteWeightMat);
    counterWeight.position.set(1.0, 0.36, 0);
    cranePivot.add(counterWeight);

    const trolleyGroup = new THREE.Group();
    trolleyGroup.position.set(-3.1, 0.32, 0);
    cranePivot.add(trolleyGroup);

    const trolley = new THREE.Mesh(trolleyGeom, craneCharcoalMat);
    trolleyGroup.add(trolley);

    const hoistCable = new THREE.Mesh(cableGeom, scaffSteelMat);
    hoistCable.scale.set(1, 1.8, 1);
    hoistCable.position.y = -0.9;
    trolleyGroup.add(hoistCable);

    const hoistLoad = new THREE.Mesh(voxelLoadGeom, cyanVoxelLoadMat);
    hoistLoad.position.y = -2.1;
    trolleyGroup.add(hoistLoad);

    const beacons: THREE.Mesh[] = [];
    for (const bx of [-2.6, 2.6]) {
      const bWrap = new THREE.Group();
      bWrap.position.set(bx, 0, halfD + 0.65);
      for (const pxOff of [-1.2, 1.2]) {
        const post = new THREE.Mesh(idleBarrierPostGeom, craneCharcoalMat);
        post.position.set(pxOff, 0.28, 0);
        bWrap.add(post);
      }
      const rail = new THREE.Mesh(activeBarrierRailGeom, craneCharcoalMat);
      rail.position.set(0, 0.45, 0);
      bWrap.add(rail);
      for (const sx of [-0.88, 0, 0.88]) {
        const stripe = new THREE.Mesh(activeBarrierStripeGeom, barrierAmberGlowMat);
        stripe.position.set(sx, 0.45, 0);
        bWrap.add(stripe);
      }
      const beacon = new THREE.Mesh(beaconDomeGeom, beaconPulseMat);
      beacon.position.set(bx < 0 ? -1.2 : 1.2, 0.65, 0);
      bWrap.add(beacon);
      beacons.push(beacon);
      rigGroup.add(bWrap);
    }

    const tipBeacon = new THREE.Mesh(beaconDomeGeom, beaconPulseMat);
    tipBeacon.position.set(-4.42, 0.68, 0);
    cranePivot.add(tipBeacon);
    beacons.push(tipBeacon);

    group.add(rigGroup);
    return {
      group: rigGroup,
      cranePivot,
      trolleyGroup,
      hoistCable,
      hoistLoad,
      beacons,
      phaseOffset,
    };
  };

  const constructionRigs: Record<ConstructionZoneKey, ConstructionSiteRig> = {
    skyscraper: buildConstructionSiteRig(ZONE_X.skyscraper, 7.6, 6.2, 6.0, 7.1, 0),
    factory: buildConstructionSiteRig(ZONE_X.factory, 8.6, 6.2, 3.6, 5.1, 2.1),
    campus: buildConstructionSiteRig(ZONE_X.campus, 8.0, 6.2, 3.6, 5.1, 4.2),
  };

  // ===========================================================================
  // 5. ZONE 1 (WEST, x = -12.8): ENLARGED PHASE 2 — RAXDEV SKYSCRAPER TOWER (1.42× SCALE!)
  // ===========================================================================
  const skyscraperGroup = new THREE.Group();
  skyscraperGroup.position.set(ZONE_X.skyscraper, 0.14, PAD_Z);
  const SKY_SCALE = 1.42;
  skyscraperGroup.scale.set(SKY_SCALE, SKY_SCALE, SKY_SCALE);
  group.add(skyscraperGroup);

  const skyWallMat = makeZoneDimmableStd(skyDimList, 0x222938, 0x161c28, 0.72, 0.12);
  const skyTrimMat = makeZoneDimmableStd(skyDimList, 0x353f52, 0x1f2634, 0.44, 0.42);
  const skyBrassMat = makeZoneDimmableStd(skyDimList, 0xc8a35f, 0x6b5a3a, 0.34, 0.76);
  const skyGlassMat = makeZoneDimmableStd(skyDimList, 0x234c7a, 0x102238, 0.16, 0.72);
  const skyLobbyGlowMat = makeZoneDimmableBasic(skyDimList, 0x22c55e);
  const skyHeliGlowMat = makeZoneDimmableBasic(skyDimList, 0xf59e0b);
  const skyWarmGlowMat = makeZoneDimmableBasic(skyDimList, 0xffe4b0);
  const skyDishGlowMat = makeZoneDimmableBasic(skyDimList, 0x38bdf8);

  const mktStripMat = trackM(new THREE.MeshBasicMaterial({ color: 0x0d131c, toneMapped: false }));
  const rndStripMat = trackM(new THREE.MeshBasicMaterial({ color: 0x0d131c, toneMapped: false }));
  const srvStripMat = trackM(new THREE.MeshBasicMaterial({ color: 0x0d131c, toneMapped: false }));
  const mktLitColor = new THREE.Color(0xf59e0b);
  const rndLitColor = new THREE.Color(0x38bdf8);
  const srvLitColor = new THREE.Color(0x22c55e);

  const mktGlassMat = trackM(
    new THREE.MeshStandardMaterial({ color: 0x0c1524, roughness: 0.18, metalness: 0.72 })
  );
  const rndGlassMat = trackM(
    new THREE.MeshStandardMaterial({ color: 0x0c1524, roughness: 0.18, metalness: 0.72 })
  );
  const srvGlassMat = trackM(
    new THREE.MeshStandardMaterial({ color: 0x0c1524, roughness: 0.18, metalness: 0.72 })
  );
  const floorGlassLitColor = new THREE.Color(0x234c7a);
  const floorGlassDarkColor = new THREE.Color(0x0c1524);

  const lobbyCore = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(4.4, 0.92, 3.6, 2, 0.05)),
    skyWallMat
  );
  lobbyCore.position.set(0, 0.46, 0);
  lobbyCore.castShadow = true;
  lobbyCore.receiveShadow = true;
  skyscraperGroup.add(lobbyCore);

  const lobbyGlass = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(4.52, 0.56, 3.72)),
    skyGlassMat
  );
  lobbyGlass.position.set(0, 0.48, 0);
  skyscraperGroup.add(lobbyGlass);

  // Executive glass entrance canopy facing the Campus Promenade!
  const canopyRoof = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(2.2, 0.08, 0.95, 2, 0.02)),
    skyBrassMat
  );
  canopyRoof.position.set(0, 0.72, 2.2);
  skyscraperGroup.add(canopyRoof);

  const lobbyGlowBand = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(4.58, 0.06, 3.78)),
    skyLobbyGlowMat
  );
  lobbyGlowBand.position.set(0, 0.88, 0);
  skyscraperGroup.add(lobbyGlowBand);

  const floorShellGeom = trackG(new RoundedBoxGeometry(3.85, 0.94, 3.15, 2, 0.04));
  const floorGlassGeom = trackG(new THREE.BoxGeometry(3.96, 0.62, 3.26));
  const floorStripGeom = trackG(new THREE.BoxGeometry(4.02, 0.06, 3.32));
  const floorRibGeom = trackG(new THREE.BoxGeometry(0.11, 0.96, 0.11));

  const buildSkyscraperFloor = (
    yBase: number,
    glassMat: THREE.Material,
    stripMat: THREE.Material
  ): THREE.Group => {
    const fg = new THREE.Group();
    fg.position.y = yBase;
    const core = new THREE.Mesh(floorShellGeom, skyWallMat);
    core.position.y = 0.47;
    core.castShadow = true;
    fg.add(core);

    const glass = new THREE.Mesh(floorGlassGeom, glassMat);
    glass.position.y = 0.49;
    fg.add(glass);

    const strip = new THREE.Mesh(floorStripGeom, stripMat);
    strip.position.y = 0.89;
    fg.add(strip);

    for (const rx of [-1.96, 1.96]) {
      for (const rz of [-1.61, 1.61]) {
        const rib = new THREE.Mesh(floorRibGeom, skyBrassMat);
        rib.position.set(rx, 0.48, rz);
        fg.add(rib);
      }
    }
    return fg;
  };

  skyscraperGroup.add(
    buildSkyscraperFloor(0.94, mktGlassMat, mktStripMat),
    buildSkyscraperFloor(1.9, rndGlassMat, rndStripMat),
    buildSkyscraperFloor(2.86, srvGlassMat, srvStripMat)
  );

  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, 3.82, 0);
  skyscraperGroup.add(roofGroup);

  const roofDeck = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(4.05, 0.14, 3.35, 2, 0.03)),
    skyTrimMat
  );
  roofDeck.position.y = 0.07;
  roofGroup.add(roofDeck);

  const heliRing = new THREE.Mesh(
    trackG(new THREE.RingGeometry(0.74, 0.92, 24)),
    skyHeliGlowMat
  );
  heliRing.rotation.x = -Math.PI / 2;
  heliRing.position.set(-0.55, 0.15, 0);
  roofGroup.add(heliRing);

  const hSideGeom = trackG(new THREE.BoxGeometry(0.11, 0.02, 0.72));
  const hMidGeom = trackG(new THREE.BoxGeometry(0.46, 0.02, 0.11));
  for (const hx of [-0.78, -0.32]) {
    const hs = new THREE.Mesh(hSideGeom, skyWarmGlowMat);
    hs.position.set(hx, 0.155, 0);
    roofGroup.add(hs);
  }
  const hm = new THREE.Mesh(hMidGeom, skyWarmGlowMat);
  hm.position.set(-0.55, 0.155, 0);
  roofGroup.add(hm);

  const dishMount = new THREE.Group();
  dishMount.position.set(1.15, 0.14, -0.55);
  roofGroup.add(dishMount);

  const dishPost = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.08, 0.12, 0.5, 10)),
    skyTrimMat
  );
  dishPost.position.y = 0.25;
  dishMount.add(dishPost);

  const dishPivot = new THREE.Group();
  dishPivot.position.y = 0.56;
  dishMount.add(dishPivot);

  const dishBowl = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.48, 0.12, 0.16, 16)),
    skyBrassMat
  );
  dishBowl.rotation.x = Math.PI * 0.34;
  dishPivot.add(dishBowl);

  const dishTip = new THREE.Mesh(
    trackG(new THREE.SphereGeometry(0.08, 10, 8)),
    skyDishGlowMat
  );
  dishTip.position.set(0, 0.18, 0.18);
  dishPivot.add(dishTip);

  const spireMesh = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.025, 0.05, 1.15, 8)),
    skyTrimMat
  );
  spireMesh.position.set(1.38, 0.68, 0.85);
  roofGroup.add(spireMesh);
  const spireBeacon = new THREE.Mesh(
    trackG(new THREE.SphereGeometry(0.075, 10, 8)),
    skyLobbyGlowMat
  );
  spireBeacon.position.set(1.38, 1.28, 0.85);
  roofGroup.add(spireBeacon);

  // ===========================================================================
  // 6. ZONE 2 (CENTER, x = 0.0): ENLARGED PHASE 3 — ROBOT FACTORY (1.46× SCALE!)
  // ===========================================================================
  const factoryGroup = new THREE.Group();
  factoryGroup.position.set(ZONE_X.factory, 0.14, PAD_Z);
  const FAC_SCALE = 1.46;
  factoryGroup.scale.set(FAC_SCALE, FAC_SCALE, FAC_SCALE);
  group.add(factoryGroup);

  const facMetalMat = makeZoneDimmableStd(factoryDimList, 0x262f3e, 0x171d29, 0.48, 0.45);
  const facWallMat = makeZoneDimmableStd(factoryDimList, 0x1f2736, 0x141a24, 0.7, 0.14);
  const facOrangeMat = makeZoneDimmableStd(factoryDimList, 0xd97706, 0x6c4212, 0.42, 0.32);
  const facBrassMat = makeZoneDimmableStd(factoryDimList, 0xc8a35f, 0x625236, 0.34, 0.72);
  const facCrateMat = makeZoneDimmableStd(factoryDimList, 0xe6e1d7, 0x5c6472, 0.46, 0.12);
  const facGreenGlowMat = makeZoneDimmableBasic(factoryDimList, 0x22c55e);
  const facCyanGlowMat = makeZoneDimmableBasic(factoryDimList, 0x38bdf8);
  const facAmberGlowMat = makeZoneDimmableBasic(factoryDimList, 0xf59e0b);

  const beltBed = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(5.1, 0.24, 1.05, 2, 0.03)),
    facMetalMat
  );
  beltBed.position.set(0, 0.48, 0.72);
  beltBed.castShadow = true;
  factoryGroup.add(beltBed);

  const beltTrack = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(4.92, 0.04, 0.78)),
    mats.plinthMat
  );
  beltTrack.position.set(0, 0.61, 0.72);
  factoryGroup.add(beltTrack);

  const railGeom = trackG(new THREE.BoxGeometry(5.04, 0.08, 0.06));
  for (const rz of [0.24, 1.2]) {
    const rail = new THREE.Mesh(railGeom, facOrangeMat);
    rail.position.set(0, 0.63, rz);
    factoryGroup.add(rail);
  }
  const convLegGeom = trackG(new THREE.BoxGeometry(0.14, 0.42, 0.88));
  for (const lx of [-2.15, -0.72, 0.72, 2.15]) {
    const leg = new THREE.Mesh(convLegGeom, facMetalMat);
    leg.position.set(lx, 0.21, 0.72);
    factoryGroup.add(leg);
  }

  const archFrameGeom = trackG(new RoundedBoxGeometry(0.42, 1.08, 1.24, 2, 0.04));
  for (const ax of [-2.36, 2.36]) {
    const arch = new THREE.Mesh(archFrameGeom, facWallMat);
    arch.position.set(ax, 0.58, 0.72);
    arch.castShadow = true;
    factoryGroup.add(arch);
  }
  const exitBeacon = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(0.14, 0.08, 0.84)),
    facGreenGlowMat
  );
  exitBeacon.position.set(2.36, 1.15, 0.72);
  factoryGroup.add(exitBeacon);

  const conveyorCrates: THREE.Group[] = [];
  const crateBoxGeom = trackG(new RoundedBoxGeometry(0.42, 0.34, 0.42, 2, 0.04));
  const crateVisorGeom = trackG(new THREE.BoxGeometry(0.28, 0.1, 0.04));
  const crateTopGeom = trackG(new THREE.BoxGeometry(0.16, 0.06, 0.16));
  for (let i = 0; i < 4; i++) {
    const cg = new THREE.Group();
    const box = new THREE.Mesh(crateBoxGeom, facCrateMat);
    box.position.y = 0.18;
    cg.add(box);
    const visor = new THREE.Mesh(crateVisorGeom, i % 2 === 0 ? facGreenGlowMat : facCyanGlowMat);
    visor.position.set(0, 0.22, 0.215);
    cg.add(visor);
    const topKnob = new THREE.Mesh(crateTopGeom, facBrassMat);
    topKnob.position.y = 0.37;
    cg.add(topKnob);
    cg.position.set(-1.55 + i * 1.04, 0.63, 0.72);
    factoryGroup.add(cg);
    conveyorCrates.push(cg);
  }

  const printerGroup = new THREE.Group();
  printerGroup.position.set(-1.15, 0, -0.95);
  factoryGroup.add(printerGroup);

  const printerPlate = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(2.15, 0.26, 1.65, 2, 0.04)),
    facWallMat
  );
  printerPlate.position.y = 0.13;
  printerPlate.castShadow = true;
  printerGroup.add(printerPlate);

  const heatBed = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(1.48, 0.04, 1.16)),
    facMetalMat
  );
  heatBed.position.y = 0.28;
  printerGroup.add(heatBed);

  const bedGlowRing = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(1.56, 0.025, 1.24)),
    facGreenGlowMat
  );
  bedGlowRing.position.y = 0.27;
  printerGroup.add(bedGlowRing);

  const gantryColGeom = trackG(new THREE.BoxGeometry(0.16, 1.85, 0.2));
  for (const gx of [-0.95, 0.95]) {
    const col = new THREE.Mesh(gantryColGeom, facMetalMat);
    col.position.set(gx, 1.05, 0);
    col.castShadow = true;
    printerGroup.add(col);
  }
  const gantryTopBar = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(2.12, 0.16, 0.24)),
    facOrangeMat
  );
  gantryTopBar.position.set(0, 1.94, 0);
  printerGroup.add(gantryTopBar);

  const printCarriage = new THREE.Group();
  printCarriage.position.set(0, 1.38, 0);
  printerGroup.add(printCarriage);

  const carriageCrossbar = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(1.88, 0.1, 0.16)),
    facBrassMat
  );
  printCarriage.add(carriageCrossbar);

  const printHead = new THREE.Group();
  printHead.position.set(0, -0.06, 0);
  printCarriage.add(printHead);

  const nozzleBody = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.28, 0.28, 0.28, 2, 0.03)),
    facMetalMat
  );
  printHead.add(nozzleBody);

  const laserBeam = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.025, 0.06, 0.85, 8)),
    facGreenGlowMat
  );
  laserBeam.position.y = -0.52;
  laserBeam.visible = false;
  printHead.add(laserBeam);

  const printedBlock = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.46, 0.42, 0.46, 2, 0.04)),
    facCrateMat
  );
  printedBlock.position.set(0, 0.49, 0);
  printerGroup.add(printedBlock);

  // Articulated Robotic Assembly Arm
  const armBaseGroup = new THREE.Group();
  armBaseGroup.position.set(1.55, 0, -0.85);
  factoryGroup.add(armBaseGroup);

  const armPedestal = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.42, 0.52, 0.44, 14)),
    facWallMat
  );
  armPedestal.position.y = 0.22;
  armPedestal.castShadow = true;
  armBaseGroup.add(armPedestal);

  const armTurret = new THREE.Group();
  armTurret.position.y = 0.44;
  armBaseGroup.add(armTurret);

  const armLower = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.22, 0.96, 0.22, 2, 0.03)),
    facOrangeMat
  );
  armLower.position.set(0, 0.46, 0.12);
  armLower.rotation.x = 0.28;
  armTurret.add(armLower);

  const armForearm = new THREE.Group();
  armForearm.position.set(0, 0.9, 0.26);
  armTurret.add(armForearm);

  const armUpper = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.18, 0.18, 0.92, 2, 0.03)),
    facMetalMat
  );
  armUpper.position.set(0, 0, 0.42);
  armForearm.add(armUpper);

  const armTipGlow = new THREE.Mesh(
    trackG(new THREE.SphereGeometry(0.11, 10, 8)),
    facAmberGlowMat
  );
  armTipGlow.position.set(0, -0.04, 0.92);
  armForearm.add(armTipGlow);

  // ===========================================================================
  // 7. ZONE 3 (EAST, x = +12.8): ENLARGED PHASE 4 — DATA CAMPUS (1.42× SCALE!)
  // ===========================================================================
  const campusGroup = new THREE.Group();
  campusGroup.position.set(ZONE_X.campus, 0.14, PAD_Z);
  const CAM_SCALE = 1.42;
  campusGroup.scale.set(CAM_SCALE, CAM_SCALE, CAM_SCALE);
  group.add(campusGroup);

  const camConcreteMat = makeZoneDimmableStd(campusDimList, 0x3b475a, 0x232b38, 0.78, 0.08);
  const camMetalMat = makeZoneDimmableStd(campusDimList, 0x2c3648, 0x19202e, 0.46, 0.44);
  const camBrassMat = makeZoneDimmableStd(campusDimList, 0xc8a35f, 0x625236, 0.34, 0.74);
  const camSolarMat = makeZoneDimmableStd(campusDimList, 0x163869, 0x0e213d, 0.18, 0.65);
  const camCyanGlowMat = makeZoneDimmableBasic(campusDimList, 0x38bdf8);
  const camVioletGlowMat = makeZoneDimmableBasic(campusDimList, 0xa855f7);

  const quantumCoreMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x0e1a2a,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.2,
      metalness: 0.45,
    })
  );
  const qLitColor = new THREE.Color(0x38bdf8);
  const qDarkColor = new THREE.Color(0x162942);
  const qLitEmissive = new THREE.Color(0x0ea5e9);
  const qDarkEmissive = new THREE.Color(0x000000);

  const solarArrayGroup = new THREE.Group();
  solarArrayGroup.position.set(-1.35, 0, 0.85);
  campusGroup.add(solarArrayGroup);

  const solarPanelGeom = trackG(new RoundedBoxGeometry(0.86, 0.05, 1.18, 2, 0.015));
  const solarFrameGeom = trackG(new THREE.BoxGeometry(0.92, 0.035, 1.24));
  const solarLegGeom = trackG(new THREE.CylinderGeometry(0.04, 0.05, 0.48, 8));

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const sp = new THREE.Group();
      sp.position.set((col - 1) * 1.04, 0.42, (row - 0.5) * 1.32);
      const leg = new THREE.Mesh(solarLegGeom, camMetalMat);
      leg.position.y = -0.2;
      sp.add(leg);

      const tilt = new THREE.Group();
      tilt.rotation.x = 0.42;
      const frame = new THREE.Mesh(solarFrameGeom, camMetalMat);
      const cells = new THREE.Mesh(solarPanelGeom, camSolarMat);
      cells.position.y = 0.015;
      tilt.add(frame, cells);
      sp.add(tilt);
      solarArrayGroup.add(sp);
    }
  }

  const coolingFans: THREE.Group[] = [];
  const towerBodyGeom = trackG(new THREE.CylinderGeometry(0.58, 0.78, 1.65, 16));
  const towerRimGeom = trackG(new THREE.TorusGeometry(0.58, 0.055, 8, 20));
  const towerGlowRingGeom = trackG(new THREE.TorusGeometry(0.68, 0.03, 8, 20));
  const fanBladeGeom = trackG(new THREE.BoxGeometry(0.92, 0.035, 0.13));

  for (let ti = 0; ti < 2; ti++) {
    const ct = new THREE.Group();
    ct.position.set(-1.95 + ti * 1.62, 0, -1.18);

    const body = new THREE.Mesh(towerBodyGeom, camConcreteMat);
    body.position.y = 0.825;
    body.castShadow = true;
    ct.add(body);

    const topRim = new THREE.Mesh(towerRimGeom, camMetalMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = 1.65;
    ct.add(topRim);

    const glowRing = new THREE.Mesh(towerGlowRingGeom, camCyanGlowMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = 0.42;
    ct.add(glowRing);

    const fanHub = new THREE.Group();
    fanHub.position.y = 1.56;
    const b1 = new THREE.Mesh(fanBladeGeom, camBrassMat);
    const b2 = new THREE.Mesh(fanBladeGeom, camBrassMat);
    b2.rotation.y = Math.PI / 2;
    fanHub.add(b1, b2);
    ct.add(fanHub);
    coolingFans.push(fanHub);

    campusGroup.add(ct);
  }

  const quantumGroup = new THREE.Group();
  quantumGroup.position.set(1.62, 0, -0.05);
  campusGroup.add(quantumGroup);

  const qBase = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.95, 1.15, 0.42, 6)),
    camMetalMat
  );
  qBase.position.y = 0.21;
  qBase.castShadow = true;
  quantumGroup.add(qBase);

  const qBaseRing = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(0.98, 0.04, 8, 24)),
    camVioletGlowMat
  );
  qBaseRing.rotation.x = Math.PI / 2;
  qBaseRing.position.y = 0.43;
  quantumGroup.add(qBaseRing);

  const quantumCoreCrystal = new THREE.Mesh(
    trackG(new THREE.OctahedronGeometry(0.46, 0)),
    quantumCoreMat
  );
  quantumCoreCrystal.position.y = 1.02;
  quantumGroup.add(quantumCoreCrystal);

  const gyroOuter = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(0.84, 0.04, 10, 32)),
    camBrassMat
  );
  gyroOuter.position.y = 1.38;
  quantumGroup.add(gyroOuter);

  const gyroInner = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(0.66, 0.032, 10, 28)),
    camCyanGlowMat
  );
  gyroInner.position.y = 1.38;
  quantumGroup.add(gyroInner);

  // ===========================================================================
  // 8. LIVE BABY VOXEL CAMPUS PATROL & BUILDER ROBOTS (IDENTICAL TO OFFICE ROBOTS!)
  // ===========================================================================
  interface BabyCampusBot {
    holder: THREE.Group;
    rig: RxVoxelRobotRig;
  }

  const buildBabyCampusBot = (
    roleId: AgentId,
    phaseOffset: number,
    babyScale = 0.46
  ): BabyCampusBot => {
    const holder = new THREE.Group();
    holder.scale.setScalar(babyScale);
    const rig = createRxVoxelRobot(roleId, geomCache, phaseOffset, {
      disableBuiltInDesk: true,
      innerCoreMode,
    });
    holder.add(rig.root);
    holder.visible = false;
    group.add(holder);
    return { holder, rig };
  };

  // Baby Builder Bot (Manager gold-amber voxel baby shuttling through Center Door across Bridge!)
  const builderBot = buildBabyCampusBot('manager', 0.35, 0.46);

  // Baby Courier Bot A (Scout emerald voxel baby patrolling the full 34m Campus Promenade)
  const courierBotA = buildBabyCampusBot('scout', 1.65, 0.46);

  // Baby Courier Bot B (Sparky cyan voxel baby commuting right through the Center HQ Door & Sky-Bridge!)
  const courierBotB = buildBabyCampusBot('sparky', 2.95, 0.46);

  // Baby West Bridge Bot (Creator coral voxel baby walking through the West North Sliding Door!)
  const westBridgeBot = buildBabyCampusBot('creator', 4.1, 0.45);

  // Baby East Bridge Bot (Closer violet voxel baby walking through the East North Sliding Door!)
  const eastBridgeBot = buildBabyCampusBot('closer', 5.25, 0.45);

  const allBabyCampusBots: BabyCampusBot[] = [
    builderBot,
    courierBotA,
    courierBotB,
    westBridgeBot,
    eastBridgeBot,
  ];

  // ===========================================================================
  // 8B. PRESTIGE 3D PLAZA CROWN HALO (GOLD AT PRESTIGE 1, DIAMOND AT PRESTIGE 2+)
  // ===========================================================================
  const prestigePlazaMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.0,
      toneMapped: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const prestigePlazaHalo = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(2.35, 0.065, 10, 48)),
    prestigePlazaMat
  );
  prestigePlazaHalo.rotation.x = Math.PI / 2;
  prestigePlazaHalo.position.set(0, 0.14, PROMENADE_Z);
  prestigePlazaHalo.visible = false;
  group.add(prestigePlazaHalo);

  // ===========================================================================
  // 8C. INTERACTIVE 3D GOLDEN DELIVERY DRONE (BONUS RX / ⚡ / 💎 SKY EVENT!)
  // ===========================================================================
  const droneGroup = new THREE.Group();
  droneGroup.visible = false;
  const droneGoldMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.78,
    })
  );
  const droneTrimMat = trackM(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 })
  );
  const droneGlowMat = trackM(
    new THREE.MeshBasicMaterial({ color: 0xfef08a, toneMapped: false })
  );
  const droneRotorMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
    })
  );

  const droneBody = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(1.15, 0.34, 0.78, 2, 0.08)),
    droneGoldMat
  );
  droneGroup.add(droneBody);

  const droneVisor = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(0.68, 0.14, 0.08)),
    droneGlowMat
  );
  droneVisor.position.set(0, 0.02, 0.38);
  droneGroup.add(droneVisor);

  // Hanging glowing cargo crate underneath the drone
  const droneCargo = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.54, 0.44, 0.54, 2, 0.06)),
    mats.emeraldGlowMat
  );
  droneCargo.position.set(0, -0.44, 0);
  droneGroup.add(droneCargo);

  const droneBeaconRing = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(0.95, 0.035, 8, 32)),
    droneGlowMat
  );
  droneBeaconRing.rotation.x = Math.PI / 2;
  droneBeaconRing.position.set(0, -0.1, 0);
  droneGroup.add(droneBeaconRing);

  const rotorArmGeom = trackG(new THREE.BoxGeometry(0.95, 0.06, 0.08));
  const rotorDiscGeom = trackG(new THREE.CylinderGeometry(0.36, 0.36, 0.025, 16));
  const droneRotors: THREE.Mesh[] = [];
  for (const [rx, rz] of [
    [-0.78, -0.58],
    [0.78, -0.58],
    [-0.78, 0.58],
    [0.78, 0.58],
  ] as const) {
    const arm = new THREE.Mesh(rotorArmGeom, droneTrimMat);
    arm.position.set(rx * 0.55, 0.08, rz * 0.55);
    arm.rotation.y = Math.atan2(rx, rz);
    droneGroup.add(arm);

    const disc = new THREE.Mesh(rotorDiscGeom, droneRotorMat);
    disc.position.set(rx, 0.18, rz);
    droneGroup.add(disc);
    droneRotors.push(disc);
  }

  const droneHitBox = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(2.6, 2.0, 2.2)),
    trackM(new THREE.MeshBasicMaterial({ visible: false }))
  );
  droneHitBox.userData.isGoldenDrone = true;
  droneGroup.add(droneHitBox);
  group.add(droneGroup);

  const droneWorldPos = new THREE.Vector3(0, 6.2, -9.5);

  // Individual clickable hitboxes per 3D Campus Wing (Skyscraper, Robot Factory, Data Campus)
  const invisibleZoneMat = trackM(new THREE.MeshBasicMaterial({ visible: false }));
  const makeZoneHitBox = (zone: ConstructionZoneKey, x: number, w: number, h: number): THREE.Mesh => {
    const hb = new THREE.Mesh(trackG(new THREE.BoxGeometry(w, h, 9.4)), invisibleZoneMat);
    hb.position.set(x, h / 2, PAD_Z + 0.35);
    hb.userData.expansionZone = zone;
    hb.userData.isExpansionDeck = true;
    group.add(hb);
    return hb;
  };
  const zoneHitBoxes: Record<ConstructionZoneKey, THREE.Mesh> = {
    skyscraper: makeZoneHitBox('skyscraper', ZONE_X.skyscraper, 11.4, 8.2),
    factory: makeZoneHitBox('factory', ZONE_X.factory, 12.0, 6.2),
    campus: makeZoneHitBox('campus', ZONE_X.campus, 11.4, 6.2),
  };

  const zoneFocusTargets: Record<ConstructionZoneKey, THREE.Vector3> = {
    skyscraper: new THREE.Vector3(ZONE_X.skyscraper, 2.4, PAD_Z),
    factory: new THREE.Vector3(ZONE_X.factory, 1.8, PAD_Z),
    campus: new THREE.Vector3(ZONE_X.campus, 1.8, PAD_Z),
  };

  // Fallback deck click hitbox across the Promenade & remaining Campus surface
  const hitBox = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(DECK_W, 1.8, DECK_D)),
    invisibleZoneMat
  );
  hitBox.position.set(0, 0.9, DECK_Z);
  hitBox.userData.isExpansionDeck = true;
  group.add(hitBox);

  const badgeAnchor = new THREE.Vector3(0, 5.4, DECK_FRONT_Z - 1.2);
  const campusCenter = new THREE.Vector3(0, 1.4, DECK_Z + 0.6);
  const zoneAnchors: Record<ConstructionZoneKey, THREE.Vector3> = {
    skyscraper: new THREE.Vector3(ZONE_X.skyscraper, 7.65, PAD_Z),
    factory: new THREE.Vector3(ZONE_X.factory, 5.45, PAD_Z),
    campus: new THREE.Vector3(ZONE_X.campus, 5.45, PAD_Z),
  };

  let dishAngle = 0;
  let conveyorClock = 0;
  let printerClock = 0;
  let fanAngle = 0;
  let quantumClock = 0;

  const animateRig = (rig: ConstructionSiteRig, elapsed: number, isBuilding: boolean): void => {
    rig.group.visible = isBuilding;
    if (!isBuilding) return;
    const t = elapsed + rig.phaseOffset;
    rig.cranePivot.rotation.y = -0.58 + Math.sin(t * 0.52) * 0.42;
    rig.trolleyGroup.position.x = -3.0 + Math.sin(t * 0.78) * 0.65;
    const cableLen = 1.55 + (Math.sin(t * 1.15) * 0.5 + 0.5) * 1.35;
    rig.hoistCable.scale.set(1, cableLen, 1);
    rig.hoistCable.position.y = -cableLen / 2;
    rig.hoistLoad.position.y = -cableLen - 0.34;
    rig.hoistLoad.rotation.y = t * 0.7;

    const pulseScale = 0.9 + (Math.sin(elapsed * 5.2 + rig.phaseOffset) * 0.5 + 0.5) * 0.32;
    for (let i = 0; i < rig.beacons.length; i++) {
      rig.beacons[i].scale.setScalar(pulseScale);
    }
  };

  const prestigeGoldColor = new THREE.Color(0xfbbf24);
  const prestigeDiamondColor = new THREE.Color(0x38bdf8);

  const update = (
    expansion: ExpansionState,
    elapsed: number,
    dt: number,
    forceLockedDemo = false,
    nowMs = Date.now(),
    droneActive = false
  ): void => {
    const skyOn = !forceLockedDemo && expansion.skyscraperUnlocked;
    const facOn = !forceLockedDemo && expansion.factoryUnlocked;
    const camOn = !forceLockedDemo && expansion.campusUnlocked;

    const skyProg =
      !forceLockedDemo && !skyOn
        ? getConstructionProgress(expansion.activeConstructions?.skyscraper, nowMs)
        : { active: false, progress: 0, remainingSec: 0 };
    const facProg =
      !forceLockedDemo && !facOn
        ? getConstructionProgress(expansion.activeConstructions?.factory, nowMs)
        : { active: false, progress: 0, remainingSec: 0 };
    const camProg =
      !forceLockedDemo && !camOn
        ? getConstructionProgress(expansion.activeConstructions?.campus, nowMs)
        : { active: false, progress: 0, remainingSec: 0 };

    const anyOn = skyOn || facOn || camOn;
    const anyBuilding = skyProg.active || facProg.active || camProg.active;

    const lerpK = 1 - Math.exp(-6.5 * dt);
    const pCount = forceLockedDemo ? 0 : expansion.prestigeCount;

    const rimTargetColor = anyBuilding
      ? northRimBuildColor
      : pCount >= 2
        ? prestigeDiamondColor
        : pCount === 1
          ? prestigeGoldColor
          : anyOn
            ? northRimLitColor
            : northRimIdleColor;
    northRimLedMat.color.lerp(rimTargetColor, lerpK);

    // Prestige 3D Plaza Crown Halo
    if (pCount >= 1) {
      prestigePlazaHalo.visible = true;
      prestigePlazaMat.color.copy(pCount >= 2 ? prestigeDiamondColor : prestigeGoldColor);
      prestigePlazaMat.opacity = 0.55 + Math.sin(elapsed * 2.8) * 0.2;
      prestigePlazaHalo.rotation.z = elapsed * 0.45;
      prestigePlazaHalo.scale.setScalar(0.96 + Math.sin(elapsed * 2.1) * 0.04);
    } else {
      prestigePlazaHalo.visible = false;
    }

    // Interactive 3D Golden Delivery Drone swooping gracefully across HQ & Campus skies
    droneGroup.visible = droneActive && !forceLockedDemo;
    if (droneGroup.visible) {
      const theta = elapsed * 0.48;
      const dx = Math.sin(theta) * 12.6;
      const dz = -7.2 + Math.sin(theta * 2.0) * 5.2;
      const dy = 6.15 + Math.sin(elapsed * 2.4) * 0.36;
      const vx = Math.cos(theta) * 12.6 * 0.48;
      const vz = Math.cos(theta * 2.0) * 5.2 * 0.96;
      droneGroup.position.set(dx, dy, dz);
      droneGroup.rotation.y = Math.atan2(vx, vz);
      droneGroup.rotation.z = THREE.MathUtils.clamp(-vx * 0.025, -0.22, 0.22);
      droneGroup.rotation.x = 0.08;
      droneBeaconRing.scale.setScalar(0.9 + Math.sin(elapsed * 6.0) * 0.14);
      droneCargo.rotation.y = elapsed * 1.4;
      for (let ri = 0; ri < droneRotors.length; ri++) {
        droneRotors[ri].rotation.y = elapsed * (ri % 2 === 0 ? 18 : -18);
      }
      droneWorldPos.set(dx, dy + 0.95, dz);
    }

    if (anyBuilding) {
      const pulseT = Math.sin(elapsed * 5.2) * 0.5 + 0.5;
      beaconPulseMat.color.copy(beaconDimColor).lerp(beaconHotColor, pulseT);
    }

    const zoneUnlocked = [skyOn, facOn, camOn];
    const zoneBuilding = [skyProg.active, facProg.active, camProg.active];
    for (let zi = 0; zi < 3; zi++) {
      const clearPad = zoneUnlocked[zi] || zoneBuilding[zi];
      zoneDarkPadMats[zi].opacity = THREE.MathUtils.damp(
        zoneDarkPadMats[zi].opacity,
        clearPad ? 0 : 0.42,
        7,
        dt
      );
      zoneDarkPadMeshes[zi].visible = zoneDarkPadMats[zi].opacity > 0.01;
      idlePlotGroups[zi].visible = !zoneUnlocked[zi] && !zoneBuilding[zi];
    }

    animateRig(constructionRigs.skyscraper, elapsed, skyProg.active);
    animateRig(constructionRigs.factory, elapsed, facProg.active);
    animateRig(constructionRigs.campus, elapsed, camProg.active);

    // Animate Baby Builder Voxel Robot shuttling across clear HQ Center Door & Bridge to construction site
    const CENTER_BRIDGE_X = 0.85;
    builderBot.holder.visible = anyBuilding;
    if (anyBuilding) {
      const targetZoneX = skyProg.active
        ? ZONE_X.skyscraper
        : facProg.active
          ? ZONE_X.factory
          : ZONE_X.campus;
      const cycle = (((elapsed * 0.16) % 1) + 1) % 1;
      if (cycle < 0.25) {
        // Walk out through the open HQ Center Sliding Glass Door across bridge onto Promenade
        const u = cycle / 0.25;
        builderBot.holder.position.set(
          CENTER_BRIDGE_X,
          0.06,
          THREE.MathUtils.lerp(-5.35, PROMENADE_Z, u)
        );
        builderBot.holder.rotation.y = Math.PI;
      } else if (cycle < 0.5) {
        // Walk along Promenade to the active construction zone
        const u = (cycle - 0.25) / 0.25;
        const bx = THREE.MathUtils.lerp(CENTER_BRIDGE_X, targetZoneX, u);
        builderBot.holder.position.set(bx, 0.06, PROMENADE_Z);
        builderBot.holder.rotation.y = targetZoneX < CENTER_BRIDGE_X ? -Math.PI / 2 : Math.PI / 2;
      } else if (cycle < 0.75) {
        // Walk back to the Central Bridge
        const u = (cycle - 0.5) / 0.25;
        const bx = THREE.MathUtils.lerp(targetZoneX, CENTER_BRIDGE_X, u);
        builderBot.holder.position.set(bx, 0.06, PROMENADE_Z);
        builderBot.holder.rotation.y = targetZoneX < CENTER_BRIDGE_X ? Math.PI / 2 : -Math.PI / 2;
      } else {
        // Walk back into HQ through the open Center Sliding Glass Door
        const u = (cycle - 0.75) / 0.25;
        builderBot.holder.position.set(
          CENTER_BRIDGE_X,
          0.06,
          THREE.MathUtils.lerp(PROMENADE_Z, -5.35, u)
        );
        builderBot.holder.rotation.y = 0;
      }
      updateRxRobot(builderBot.rig, elapsed, dt, 'walk');
    }

    // Animate Baby Campus Courier Voxel Robots once any wing is unlocked
    courierBotA.holder.visible = anyOn;
    courierBotB.holder.visible = anyOn;
    if (anyOn) {
      const tA = (Math.sin(elapsed * 0.28) + 1) * 0.5;
      const dirA = Math.cos(elapsed * 0.28) >= 0 ? 1 : -1;
      courierBotA.holder.position.set(
        THREE.MathUtils.lerp(-15.5, 15.5, tA),
        0.06,
        PROMENADE_Z - 0.32
      );
      courierBotA.holder.rotation.y = dirA > 0 ? Math.PI / 2 : -Math.PI / 2;
      updateRxRobot(courierBotA.rig, elapsed, dt, 'walk');

      // Baby Bot B commutes back & forth right through the open Center HQ Door & Sky-Bridge!
      const tB = (Math.sin(elapsed * 0.42 + 1.1) + 1) * 0.5;
      const dirB = Math.cos(elapsed * 0.42 + 1.1) >= 0 ? 1 : -1;
      courierBotB.holder.position.set(
        CENTER_BRIDGE_X,
        0.06,
        THREE.MathUtils.lerp(PROMENADE_Z - 0.4, -5.35, tB)
      );
      courierBotB.holder.rotation.y = dirB > 0 ? 0 : Math.PI;
      updateRxRobot(courierBotB.rig, elapsed, dt, 'walk');
    }

    // Baby West Bridge Bot walks through the open West North Sliding Door (-6.5) -> Skyscraper!
    westBridgeBot.holder.visible = skyOn || skyProg.active;
    if (westBridgeBot.holder.visible) {
      const tW = (Math.sin(elapsed * 0.36 + 0.5) + 1) * 0.5;
      const dirW = Math.cos(elapsed * 0.36 + 0.5) >= 0 ? 1 : -1;
      westBridgeBot.holder.position.set(
        -6.5,
        0.06,
        THREE.MathUtils.lerp(PROMENADE_Z - 0.2, -5.35, tW)
      );
      westBridgeBot.holder.rotation.y = dirW > 0 ? 0 : Math.PI;
      updateRxRobot(westBridgeBot.rig, elapsed, dt, 'walk');
    }

    // Baby East Bridge Bot walks through the open East North Sliding Door (+8.2) -> Data Campus!
    eastBridgeBot.holder.visible = camOn || camProg.active;
    if (eastBridgeBot.holder.visible) {
      const tE = (Math.sin(elapsed * 0.38 + 2.3) + 1) * 0.5;
      const dirE = Math.cos(elapsed * 0.38 + 2.3) >= 0 ? 1 : -1;
      eastBridgeBot.holder.position.set(
        8.2,
        0.06,
        THREE.MathUtils.lerp(PROMENADE_Z - 0.2, -5.35, tE)
      );
      eastBridgeBot.holder.rotation.y = dirE > 0 ? 0 : Math.PI;
      updateRxRobot(eastBridgeBot.rig, elapsed, dt, 'walk');
    }

    // --- Phase 2: RAXDEV Skyscraper ---
    skyscraperGroup.visible = skyOn || skyProg.active;
    if (skyscraperGroup.visible) {
      const targetScaleY = SKY_SCALE * (skyOn ? 1 : 0.2 + skyProg.progress * 0.8);
      skyscraperGroup.scale.y = THREE.MathUtils.damp(skyscraperGroup.scale.y, targetScaleY, 6, dt);
    }
    for (let i = 0; i < skyDimList.length; i++) {
      const d = skyDimList[i];
      d.mat.color.lerp(skyOn ? d.litColor : d.darkColor, lerpK);
    }
    const mktLit = skyOn && expansion.floors.marketing;
    const rndLit = skyOn && expansion.floors.rnd;
    const srvLit = skyOn && expansion.floors.serverRoom;
    mktStripMat.color.lerp(mktLit ? mktLitColor : DARK_OFF_LED, lerpK);
    rndStripMat.color.lerp(rndLit ? rndLitColor : DARK_OFF_LED, lerpK);
    srvStripMat.color.lerp(srvLit ? srvLitColor : DARK_OFF_LED, lerpK);
    mktGlassMat.color.lerp(mktLit ? floorGlassLitColor : floorGlassDarkColor, lerpK);
    rndGlassMat.color.lerp(rndLit ? floorGlassLitColor : floorGlassDarkColor, lerpK);
    srvGlassMat.color.lerp(srvLit ? floorGlassLitColor : floorGlassDarkColor, lerpK);

    if (skyOn) {
      dishAngle += dt * 0.65;
      dishPivot.rotation.y = dishAngle;
      spireBeacon.scale.setScalar(0.92 + Math.sin(elapsed * 3.2) * 0.12);
    } else {
      spireBeacon.scale.setScalar(1);
    }

    // --- Phase 3: Robot Factory ---
    factoryGroup.visible = facOn || facProg.active;
    if (factoryGroup.visible) {
      const targetScaleY = FAC_SCALE * (facOn ? 1 : 0.22 + facProg.progress * 0.78);
      factoryGroup.scale.y = THREE.MathUtils.damp(factoryGroup.scale.y, targetScaleY, 6, dt);
    }
    for (let i = 0; i < factoryDimList.length; i++) {
      const d = factoryDimList[i];
      d.mat.color.lerp(facOn ? d.litColor : d.darkColor, lerpK);
    }
    laserBeam.visible = facOn;

    if (facOn) {
      const beltSpeed = 0.72 + Math.min(1.2, (expansion.conveyors + expansion.assemblyLines) * 0.12);
      conveyorClock += dt * beltSpeed * 0.22;
      for (let i = 0; i < conveyorCrates.length; i++) {
        const cg = conveyorCrates[i];
        const tNorm = (((conveyorClock + i * 0.25) % 1) + 1) % 1;
        cg.position.x = -2.1 + tNorm * 4.2;
        const edgeFade = Math.min(tNorm * 8, (1 - tNorm) * 8, 1);
        cg.scale.setScalar(Math.max(0.05, edgeFade));
      }

      printerClock += dt;
      printHead.position.x = Math.sin(printerClock * 2.4) * 0.56;
      printCarriage.position.y = 1.24 + Math.sin(printerClock * 0.9) * 0.14;
      const buildProgress = 0.35 + (Math.sin(printerClock * 0.9) * 0.5 + 0.5) * 0.65;
      printedBlock.scale.y = buildProgress;
      printedBlock.position.y = 0.28 + buildProgress * 0.21;

      armTurret.rotation.y = Math.sin(printerClock * 1.15) * 0.55;
      armForearm.rotation.x = 0.18 + Math.sin(printerClock * 2.3) * 0.24;
    }

    // --- Phase 4: Data Campus ---
    campusGroup.visible = camOn || camProg.active;
    if (campusGroup.visible) {
      const targetScaleY = CAM_SCALE * (camOn ? 1 : 0.22 + camProg.progress * 0.78);
      campusGroup.scale.y = THREE.MathUtils.damp(campusGroup.scale.y, targetScaleY, 6, dt);
    }
    for (let i = 0; i < campusDimList.length; i++) {
      const d = campusDimList[i];
      d.mat.color.lerp(camOn ? d.litColor : d.darkColor, lerpK);
    }
    quantumCoreMat.color.lerp(camOn ? qLitColor : qDarkColor, lerpK);
    quantumCoreMat.emissive.lerp(camOn ? qLitEmissive : qDarkEmissive, lerpK);
    quantumCoreMat.emissiveIntensity = THREE.MathUtils.damp(
      quantumCoreMat.emissiveIntensity,
      camOn ? 0.9 : 0,
      6,
      dt
    );

    if (camOn) {
      const fanSpeed = 2.6 + Math.min(4, expansion.coolingTowers * 0.55);
      fanAngle += dt * fanSpeed;
      for (let i = 0; i < coolingFans.length; i++) {
        coolingFans[i].rotation.y = fanAngle * (i === 0 ? 1 : -1);
      }

      quantumClock += dt;
      const targetY = 1.55 + Math.sin(quantumClock * 2.2) * 0.11;
      quantumCoreCrystal.position.y = THREE.MathUtils.damp(
        quantumCoreCrystal.position.y,
        targetY,
        6,
        dt
      );
      quantumCoreCrystal.rotation.y = quantumClock * 1.1;
      quantumCoreCrystal.rotation.x = Math.sin(quantumClock * 0.8) * 0.25;

      gyroOuter.position.y = THREE.MathUtils.damp(gyroOuter.position.y, 1.55, 6, dt);
      gyroInner.position.y = THREE.MathUtils.damp(gyroInner.position.y, 1.55, 6, dt);
      gyroOuter.rotation.x = quantumClock * 0.85;
      gyroOuter.rotation.y = quantumClock * 0.55;
      gyroInner.rotation.y = -quantumClock * 1.25;
      gyroInner.rotation.z = quantumClock * 0.72;
    } else {
      quantumCoreCrystal.position.y = THREE.MathUtils.damp(
        quantumCoreCrystal.position.y,
        1.02,
        5,
        dt
      );
      gyroOuter.position.y = THREE.MathUtils.damp(gyroOuter.position.y, 1.38, 5, dt);
      gyroInner.position.y = THREE.MathUtils.damp(gyroInner.position.y, 1.38, 5, dt);
    }
  };

  const setInnerCoreMode = (mode: InnerCoreColorMode): void => {
    for (let i = 0; i < allBabyCampusBots.length; i++) {
      setRobotInnerCoreColor(allBabyCampusBots[i].rig, mode);
    }
  };

  const refreshAppearances = (): void => {
    for (let i = 0; i < allBabyCampusBots.length; i++) {
      const rig = allBabyCampusBots[i].rig;
      setRobotStudioAppearance(rig, getSavedRobotAppearance(rig.agentId));
    }
  };

  const dispose = (): void => {
    for (let i = 0; i < allBabyCampusBots.length; i++) {
      disposeRxRobot(allBabyCampusBots[i].rig);
    }
  };

  return {
    group,
    hitBox,
    zoneHitBoxes,
    zoneFocusTargets,
    droneHitBox,
    droneWorldPos,
    badgeAnchor,
    campusCenter,
    zoneAnchors,
    setInnerCoreMode,
    refreshAppearances,
    dispose,
    update,
  };
}
