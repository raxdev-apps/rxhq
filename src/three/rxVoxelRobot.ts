import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { AgentId } from '../types/bothq';
import {
  createModernCoffeeMugProp,
  createModernPropsSharedAssets,
  createModernWorkstationProp,
  type ModernCoffeeMugProp,
  type ModernPropsSharedAssets,
  type ModernWorkstationProp,
} from './rxModernProps';

import {
  getSavedInnerCoreMode,
  saveInnerCoreMode,
  type InnerCoreColorMode,
} from '../utils/innerCoreMode';

export { getSavedInnerCoreMode, saveInnerCoreMode, type InnerCoreColorMode };

export type RobotPose = 'idle' | 'walk' | 'work' | 'coffee' | 'overdrive' | 'rest';
export type TapEffectMode = 'vortex' | 'pop3x';

export interface RobotStudioAppearanceConfig {
  accentHex: number | null;
  shellFinish: RobotShellFinish;
}

export type RobotAppearanceMap = Partial<Record<AgentId, RobotStudioAppearanceConfig>>;

const ROBOT_APPEARANCES_STORAGE_KEY = 'rxhq_robot_studio_appearances_v1';
const VALID_SHELL_FINISHES: RobotShellFinish[] = ['ivory', 'titanium', 'obsidian', 'gold', 'mint'];
const appearanceListeners = new Set<(map: RobotAppearanceMap) => void>();

function normalizeAppearanceConfig(raw: unknown): RobotStudioAppearanceConfig {
  if (!raw || typeof raw !== 'object') {
    return { accentHex: null, shellFinish: 'ivory' };
  }
  const obj = raw as Record<string, unknown>;
  const accentHex =
    typeof obj.accentHex === 'number' && Number.isFinite(obj.accentHex) ? obj.accentHex : null;
  const shellFinish =
    typeof obj.shellFinish === 'string' &&
    VALID_SHELL_FINISHES.includes(obj.shellFinish as RobotShellFinish)
      ? (obj.shellFinish as RobotShellFinish)
      : 'ivory';
  return { accentHex, shellFinish };
}

export function getSavedRobotAppearances(): RobotAppearanceMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ROBOT_APPEARANCES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: RobotAppearanceMap = {};
    (['scout', 'oracle', 'manager', 'closer', 'sparky', 'creator'] as AgentId[]).forEach((id) => {
      if (parsed[id]) {
        out[id] = normalizeAppearanceConfig(parsed[id]);
      }
    });
    return out;
  } catch {
    return {};
  }
}

export function getSavedRobotAppearance(agentId: AgentId): RobotStudioAppearanceConfig {
  const map = getSavedRobotAppearances();
  return map[agentId] ?? { accentHex: null, shellFinish: 'ivory' };
}

function persistAppearances(map: RobotAppearanceMap): RobotAppearanceMap {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ROBOT_APPEARANCES_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore storage errors
    }
  }
  appearanceListeners.forEach((fn) => fn(map));
  return map;
}

export function saveRobotAppearance(
  agentId: AgentId,
  config: RobotStudioAppearanceConfig
): RobotAppearanceMap {
  const cur = getSavedRobotAppearances();
  const next: RobotAppearanceMap = {
    ...cur,
    [agentId]: normalizeAppearanceConfig(config),
  };
  return persistAppearances(next);
}

export function saveAllRobotAppearances(config: RobotStudioAppearanceConfig): RobotAppearanceMap {
  const normalized = normalizeAppearanceConfig(config);
  const next: RobotAppearanceMap = {
    scout: { ...normalized },
    oracle: { ...normalized },
    manager: { ...normalized },
    closer: { ...normalized },
    sparky: { ...normalized },
    creator: { ...normalized },
  };
  return persistAppearances(next);
}

export function subscribeRobotAppearances(
  fn: (map: RobotAppearanceMap) => void
): () => void {
  appearanceListeners.add(fn);
  return () => {
    appearanceListeners.delete(fn);
  };
}

export interface RoleStyleConfig {
  id: AgentId;
  // Vibrant accent colors (scout is 100% original RAXDEV green!)
  gColor: number;
  lColor: number;
  // Cap colors
  capColor: number;
  visorRimColor: number;
  // Role cap topper style
  capStyle: 'classic' | 'beret' | 'crown' | 'brim' | 'goggles' | 'halo';
}

export const ROLE_STYLE_CONFIGS: Record<AgentId, RoleStyleConfig> = {
  // SCOUT = Flagship RAXDEV RX Astro mascot (100% official RAXDEV emerald & graphite palette)
  scout: {
    id: 'scout',
    gColor: 0x22c55e,
    lColor: 0x74f2a1,
    capColor: 0x2d303a,
    visorRimColor: 0x18191f,
    capStyle: 'classic',
  },
  // CREATOR = Warm Coral-Orange accents + Terracotta Artist Beret
  creator: {
    id: 'creator',
    gColor: 0xf97316,
    lColor: 0xfdba74,
    capColor: 0xc2410c,
    visorRimColor: 0x7c2d12,
    capStyle: 'beret',
  },
  // CLOSER = Royal Violet accents + Deep Purple Cap with Gold Crest
  closer: {
    id: 'closer',
    gColor: 0x8b5cf6,
    lColor: 0xc4b5fd,
    capColor: 0x4c1d95,
    visorRimColor: 0x2e1065,
    capStyle: 'crown',
  },
  // MANAGER = Warm Golden Amber accents + Dark Cap with Sporty Forward Brim
  manager: {
    id: 'manager',
    gColor: 0xf59e0b,
    lColor: 0xfde047,
    capColor: 0x2b2420,
    visorRimColor: 0x1a1512,
    capStyle: 'brim',
  },
  // SPARKY = Electric Cyan accents + Navy Tech Cap with Glowing Cyan Goggles
  sparky: {
    id: 'sparky',
    gColor: 0x06b6d4,
    lColor: 0x67e8f9,
    capColor: 0x1e293b,
    visorRimColor: 0x0f172a,
    capStyle: 'goggles',
  },
  // ORACLE = Luminous Emerald-Mint accents + Deep Teal Cap with Floating Halo
  oracle: {
    id: 'oracle',
    gColor: 0x10b981,
    lColor: 0x6ee7b7,
    capColor: 0x142c2e,
    visorRimColor: 0x0b1a1c,
    capStyle: 'halo',
  },
};

export const ROLE_ORDER: AgentId[] = [
  'scout',
  'creator',
  'closer',
  'manager',
  'sparky',
  'oracle',
];

// Official RAXDEV neutral palette (warm ivory, warm stone speckle, deep visor obsidian)
const W_MAIN = 0xf4f2eb;
const S_MAIN = 0xd1cec4;
const D_MAIN = 0x13161e;
const GOLD_HYPE = 0xfde047;

type VoxelPart =
  | 'torso'
  | 'head'
  | 'antenna'
  | 'leftArm'
  | 'rightArm'
  | 'leftLeg'
  | 'rightLeg'
  | 'eye'
  | 'cheek'
  | 'core'
  | 'mug'
  | 'steam'
  | 'holo'
  | 'halo';

interface VoxelSpec {
  gx: number;
  gy: number;
  gz: number;
  r: number;
  c: number;
  color: number;
  part: VoxelPart;
  glow: boolean;
  isVisor: boolean;
  scale?: number;
  baseRotY?: number;
  steamIdx?: number;
  overdriveTint?: number;
}

interface CompiledVoxel {
  baseX: number;
  baseY: number;
  baseZ: number;
  scatterX: number;
  scatterY: number;
  scatterZ: number;
  part: VoxelPart;
  scale: number;
  seed: number;
  speed: number;
  baseAngle: number;
  baseRotY: number;
  ampX: number;
  ampY: number;
  ampRot: number;
  steamIdx: number;
  baseColor: THREE.Color;
  overdriveColor: THREE.Color;
}

export interface VoxelGeometryCache {
  getBox: (w: number, h: number, d: number, radius?: number) => THREE.BufferGeometry;
  getCubeShadeTex: () => THREE.CanvasTexture;
  getModernPropsAssets: () => ModernPropsSharedAssets;
  dispose: () => void;
}

function createWebsiteCubeShadeTexture(): THREE.CanvasTexture {
  // Exact glossy top highlight strip + clean warm main face + soft lower-right bevel from raxdev-bot-companion
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E8E8E8';
    ctx.fillRect(0, 0, 64, 64);
    const grad = ctx.createLinearGradient(0, 0, 64, 64);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.55, '#EFEFEF');
    grad.addColorStop(1, '#BEBEBE');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.74)';
    ctx.fillRect(6, 5, 52, 11);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createVoxelGeometryCache(): VoxelGeometryCache {
  const map = new Map<string, THREE.BufferGeometry>();
  let shadeTex: THREE.CanvasTexture | null = null;
  let modernAssets: ModernPropsSharedAssets | null = null;
  return {
    getBox(w: number, h: number, d: number, radius?: number) {
      const r = radius ?? Math.min(w, h, d) * 0.25;
      const key = `${w.toFixed(4)}_${h.toFixed(4)}_${d.toFixed(4)}_${r.toFixed(4)}`;
      let geom = map.get(key);
      if (!geom) {
        geom = new RoundedBoxGeometry(w, h, d, 1, r);
        map.set(key, geom);
      }
      return geom;
    },
    getCubeShadeTex() {
      if (!shadeTex) {
        shadeTex = createWebsiteCubeShadeTexture();
      }
      return shadeTex;
    },
    getModernPropsAssets() {
      if (!modernAssets) {
        modernAssets = createModernPropsSharedAssets();
      }
      return modernAssets;
    },
    dispose() {
      map.forEach((g) => g.dispose());
      map.clear();
      if (shadeTex) {
        shadeTex.dispose();
        shadeTex = null;
      }
      if (modernAssets) {
        modernAssets.dispose();
        modernAssets = null;
      }
    },
  };
}

export interface RxVoxelRobotRig {
  agentId: AgentId;
  root: THREE.Group;
  bodyInstanced: THREE.InstancedMesh;
  glowInstanced: THREE.InstancedMesh;
  bodyMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshBasicMaterial;
  innerCoreGroup: THREE.Group;
  innerCoreMat: THREE.MeshBasicMaterial;
  innerCoreBaseColor: THREE.Color;
  headCorePivot: THREE.Group;
  torsoCoreMesh: THREE.Mesh;
  workstationProp: ModernWorkstationProp | null;
  coffeeMugProp: ModernCoffeeMugProp;
  bodyVoxels: CompiledVoxel[];
  glowVoxels: CompiledVoxel[];
  overdriveRing: THREE.Mesh;
  overdriveRingMat: THREE.MeshBasicMaterial;
  hitProxy: THREE.Mesh;
  maxPopScale: number;
  // Animation state
  phaseOffset: number;
  blinkTimer: number;
  blinkDuration: number;
  tapImpulse: number;
  vortexTimer: number;
  vortexDuration: number;
  popTimer: number;
  popDuration: number;
  currentVisualScale: number;
  currentVortexEnvelope: number;
  waveTimer: number;
  happyTimer: number;
  currentWorkBlend: number;
  currentCoffeeBlend: number;
  currentOverdriveBlend: number;
  wasOverdriveTinted: boolean;
  // Smoothed kinematics
  smBodyY: number;
  smBodyTiltX: number;
  smBodyTiltZ: number;
  smTorsoRotY: number;
  smHeadRotX: number;
  smHeadRotY: number;
  smHeadRotZ: number;
  smLArmX: number;
  smRArmX: number;
  smLArmZ: number;
  smRArmZ: number;
  smLLegX: number;
  smRLegX: number;
  smEyeScaleY: number;
  smHappyBlend: number;
  smSleepDim: number;
  // Studio customizer override tint (defaults to white 0xffffff)
  studioShellTint: THREE.Color;
  // Cleanup
  ownedGeometries: THREE.BufferGeometry[];
  ownedMaterials: THREE.Material[];
  ownedTextures: THREE.Texture[];
}

// Official RAXDEV cube pitch & 85% rounded cube proportion (crisp 15% dark gap)
const VOXEL_PITCH = 0.104;
const VOXEL_SIZE = 0.088;

// Zero-GC scratch objects reused every frame
const DUMMY = new THREE.Object3D();
const SLEEP_BODY_TINT = new THREE.Color(0x526074);
const SLEEP_GLOW_TINT = new THREE.Color(0x647896);
const WHITE_COLOR = new THREE.Color(0xffffff);
const SLEEP_CORE_TMP = new THREE.Color();
const SCRATCH_VEC = new THREE.Vector3();
const SCRATCH_PIVOT = new THREE.Vector3();
const SCRATCH_COLOR = new THREE.Color();
const PIVOT_TORSO = new THREE.Vector3(0, 4.5 * VOXEL_PITCH, 0);
const PIVOT_HEAD = new THREE.Vector3(0, 7.2 * VOXEL_PITCH, 0);
const PIVOT_L_ARM = new THREE.Vector3(-4.5 * VOXEL_PITCH, 4.8 * VOXEL_PITCH, 0);
const PIVOT_R_ARM = new THREE.Vector3(4.5 * VOXEL_PITCH, 4.8 * VOXEL_PITCH, 0);
const PIVOT_L_LEG = new THREE.Vector3(-1.55 * VOXEL_PITCH, 1.9 * VOXEL_PITCH, 0);
const PIVOT_R_LEG = new THREE.Vector3(1.55 * VOXEL_PITCH, 1.9 * VOXEL_PITCH, 0);

function speckleIvory(r: number, idx: number): number {
  return (r * 7 + idx * 11) % 6 === 0 ? S_MAIN : W_MAIN;
}

function ellipseRingCount(rx: number, rz: number, pitchFactor = 1.09): number {
  const perimeter =
    Math.PI * (3 * (rx + rz) - Math.sqrt(Math.max(0.01, (3 * rx + rz) * (rx + 3 * rz))));
  const raw = Math.max(6, Math.round(perimeter / pitchFactor));
  return raw % 2 === 0 ? raw : raw + 1;
}

// ============================================================================
// FLAGSHIP RAXDEV RX ASTRO (Upgraded #3 Astro-Kapsula Hero!)
// - Ultra-clean 360° spherical helmet with curved glossy visor & tall glowing eyes
// - Springy bouncing top antenna gem + sleek temple ear-beacons
// - Tapered capsule torso with breathing RX chest core + compact back power-pack
// - Floating teardrop pod-arms + rounded hover-boots with glowing emerald soles
// - Only ~315 cubes across 2 InstancedMesh draw calls for effortless 60 FPS
//   in both the RAXDEV corner helper widget AND multi-room 3D RXHQ!
// ============================================================================
function buildFlagshipRxAstroSpecs(agentId: AgentId): VoxelSpec[] {
  const style = ROLE_STYLE_CONFIGS[agentId];
  const specs: VoxelSpec[] = [];

  // 1. Springy Top Antenna Gem (bobs playfully on idle, walk & tap!)
  specs.push(
    {
      gx: 0,
      gy: 17.85,
      gz: 0,
      r: 0,
      c: 6,
      color: style.lColor,
      part: 'antenna',
      glow: true,
      isVisor: false,
      scale: 1.08,
      overdriveTint: GOLD_HYPE,
    },
    {
      gx: 0,
      gy: 16.95,
      gz: 0,
      r: 1,
      c: 6,
      color: style.visorRimColor,
      part: 'antenna',
      glow: false,
      isVisor: true,
      scale: 0.66,
    }
  );

  // 2. Top dome cap seal (closed cleanly for overhead camera angles in RXHQ)
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    specs.push({
      gx: Math.sin(a) * 1.18,
      gy: 16.4,
      gz: Math.cos(a) * 1.12,
      r: 1,
      c: 5 + i,
      color: style.capColor,
      part: 'head',
      glow: false,
      isVisor: true,
      baseRotY: a,
    });
  }

  // 3. Smooth Spherical Dome Helmet Rings (r = 1..10, gy = 16..7)
  const sphereHeadRows: Array<[number, number, number, 'cap' | 'brim' | 'ivory' | 'visor']> = [
    [1, 2.25, 2.15, 'cap'],
    [2, 3.48, 3.32, 'cap'],
    [3, 4.28, 4.08, 'cap'],
    [4, 4.68, 4.46, 'brim'],
    [5, 4.86, 4.62, 'ivory'],
    [6, 4.94, 4.7, 'visor'],
    [7, 4.92, 4.68, 'visor'],
    [8, 4.74, 4.52, 'visor'],
    [9, 4.36, 4.18, 'visor'],
    [10, 3.64, 3.48, 'ivory'],
  ];

  for (const [r, rx, rz, kind] of sphereHeadRows) {
    const gy = 17 - r;
    const count = ellipseRingCount(rx, rz, 1.08);
    const step = (Math.PI * 2) / count;

    for (let k = 0; k < count; k++) {
      const theta = (k + 0.5) * step;
      const frontAngle = theta > Math.PI ? theta - Math.PI * 2 : theta;
      const absFront = Math.abs(frontAngle);

      let gx = Math.sin(theta) * rx;
      let gz = Math.cos(theta) * rz;
      let color = r === 5 && absFront <= 0.95 ? W_MAIN : speckleIvory(r, k);
      let glow = false;
      let isVisor = false;
      let part: VoxelPart = 'head';

      if (kind === 'cap') {
        const isFrontBadge = r === 2 && (k === 0 || k === count - 1);
        color = isFrontBadge ? style.gColor : style.capColor;
        glow = isFrontBadge;
        isVisor = !isFrontBadge;
      } else if (kind === 'brim') {
        color = style.visorRimColor;
        isVisor = true;
      } else if (kind === 'visor') {
        // Rounded 6-8-8-6 capsule visor: white ivory frames the top & bottom corners cleanly!
        const visorLimit = r === 6 || r === 9 ? 0.72 : 0.86;
        if (absFront <= visorLimit) {
          // Expressive tall 3-cube glowing RAXDEV eyes
          const isEyeCol = (r === 7 || r === 8 || r === 9) && (k === 1 || k === count - 2);
          // Warm happy cheek sparkles (glow subtly on tap/happy/coffee!)
          const isCheekCol = r === 9 && (k === 2 || k === count - 3);
          if (isEyeCol) {
            part = 'eye';
            color = r === 7 ? style.lColor : style.gColor;
            glow = true;
            gx += Math.sin(theta) * 0.16;
            gz += Math.cos(theta) * 0.16;
          } else if (isCheekCol) {
            // Visor backdrop cube behind cheek + separate pop-in happy cheek glow cube!
            color = D_MAIN;
            isVisor = true;
            specs.push({
              gx: gx + Math.sin(theta) * 0.18,
              gy: gy - 0.05,
              gz: gz + Math.cos(theta) * 0.18,
              r,
              c: k,
              color: style.lColor,
              part: 'cheek',
              glow: true,
              isVisor: false,
              scale: 0.62,
              baseRotY: theta,
              overdriveTint: GOLD_HYPE,
            });
          } else {
            color = D_MAIN;
            isVisor = true;
          }
        }
      }

      specs.push({
        gx,
        gy,
        gz,
        r,
        c: k,
        color,
        part,
        glow,
        isVisor,
        baseRotY: theta,
        overdriveTint: glow ? GOLD_HYPE : undefined,
      });
    }
  }

  // 4. Sleek Temple Ear-Beacons (subtle refined Astro side accents, readable from 3/4 & side)
  for (const side of [-1, 1]) {
    specs.push(
      {
        gx: side * 5.38,
        gy: 10.35,
        gz: -0.1,
        r: 7,
        c: side < 0 ? 0 : 13,
        color: style.capColor,
        part: 'head',
        glow: false,
        isVisor: true,
        scale: 0.92,
      },
      {
        gx: side * 5.38,
        gy: 9.45,
        gz: -0.1,
        r: 8,
        c: side < 0 ? 0 : 13,
        color: style.capColor,
        part: 'head',
        glow: false,
        isVisor: true,
        scale: 0.92,
      },
      {
        gx: side * 5.56,
        gy: 9.9,
        gz: 0.42,
        r: 7,
        c: side < 0 ? 1 : 12,
        color: style.lColor,
        part: 'head',
        glow: true,
        isVisor: false,
        scale: 0.68,
        overdriveTint: GOLD_HYPE,
      }
    );
  }

  // 5. Sleek Tapered Round Capsule Torso (r = 11..15) + Breathing RX Core + Compact Back Power-Pack!
  const capsuleTorsoRows: Array<[number, number, number, 'neck' | 'ivory' | 'belly']> = [
    [11, 2.32, 2.2, 'neck'],
    [12, 3.46, 3.24, 'ivory'],
    [13, 3.78, 3.52, 'belly'],
    [14, 3.52, 3.26, 'belly'],
    [15, 2.84, 2.64, 'ivory'],
  ];

  for (const [r, rx, rz, kind] of capsuleTorsoRows) {
    const gy = 17 - r;
    const count = ellipseRingCount(rx, rz, 1.12);
    const step = (Math.PI * 2) / count;

    for (let k = 0; k < count; k++) {
      const theta = (k + 0.5) * step;
      const frontAngle = theta > Math.PI ? theta - Math.PI * 2 : theta;
      const absFront = Math.abs(frontAngle);
      const isBackCenter = Math.abs(Math.abs(frontAngle) - Math.PI) <= 0.38;

      let gx = Math.sin(theta) * rx;
      let gz = Math.cos(theta) * rz;
      let color = kind === 'neck' ? S_MAIN : speckleIvory(r, k);
      let glow = false;
      let part: VoxelPart = 'torso';
      let isVisor = false;

      if (kind === 'belly' && absFront <= 0.44) {
        color = r === 13 && absFront <= 0.22 ? style.lColor : style.gColor;
        glow = true;
        part = 'core';
        gx += Math.sin(theta) * 0.08;
        gz += Math.cos(theta) * 0.08;
      } else if (kind === 'belly' && isBackCenter) {
        // Compact sleek RX battery/thruster backpack on back (charming when walking away in RXHQ!)
        if (r === 13) {
          color = style.lColor;
          glow = true;
          part = 'core';
        } else {
          color = style.capColor;
          isVisor = true;
        }
        gz -= 0.45;
      }

      specs.push({
        gx,
        gy,
        gz,
        r,
        c: k,
        color,
        part,
        glow,
        isVisor,
        baseRotY: theta,
        overdriveTint: glow ? GOLD_HYPE : undefined,
      });
    }
  }

  // 6. Floating Teardrop Pod-Arms (sculpted & warm, with luminous wrist indicator dot)
  for (const side of [-1, 1]) {
    const armPart: VoxelPart = side < 0 ? 'leftArm' : 'rightArm';
    const armPills: Array<[number, number, number, number, boolean, number]> = [
      [4.45, 5.15, 0.2, W_MAIN, false, 0.96],
      [4.78, 4.15, 0.36, W_MAIN, false, 1.0],
      [4.78, 4.15, -0.44, S_MAIN, false, 0.94],
      [4.68, 3.15, 0.28, W_MAIN, false, 0.94],
      [4.56, 2.25, 0.25, style.lColor, true, 0.84],
    ];
    armPills.forEach(([ax, gy, gz, col, glow, sc], idx) => {
      specs.push({
        gx: side * ax,
        gy,
        gz,
        r: 12 + idx,
        c: side < 0 ? 1 : 12,
        color: col,
        part: armPart,
        glow,
        isVisor: false,
        scale: sc,
        overdriveTint: glow ? GOLD_HYPE : undefined,
      });
    });
  }

  // 7. Compact Rounded Hover-Boots with Glowing Emerald Soles
  for (const side of [-1, 1]) {
    const legPart: VoxelPart = side < 0 ? 'leftLeg' : 'rightLeg';
    const cx = side * 1.52;
    for (const [r, gy, rad, isSole] of [
      [16, 1.12, 0.88, false],
      [17, 0.16, 0.98, true],
    ] as const) {
      const legCount = 6;
      for (let i = 0; i < legCount; i++) {
        const a = ((i + 0.5) / legCount) * Math.PI * 2;
        specs.push({
          gx: cx + Math.sin(a) * rad,
          gy,
          gz: Math.cos(a) * rad,
          r,
          c: side < 0 ? 4 : 9,
          color: isSole ? style.gColor : W_MAIN,
          part: legPart,
          glow: isSole,
          isVisor: false,
          baseRotY: a,
          scale: 0.9,
          overdriveTint: isSole ? GOLD_HYPE : undefined,
        });
      }
    }
  }

  // 8. Role Cap Variations (keeps 100% of RX Astro identity while giving each of the 6 RXHQ workers flair)
  if (style.capStyle === 'beret') {
    const angles = [-0.95, -0.55, -0.15, 0.25];
    angles.forEach((a, idx) => {
      specs.push({
        gx: -1.35 + Math.sin(a) * 1.48,
        gy: 16.95,
        gz: Math.cos(a) * 1.38,
        r: 0,
        c: 3 + idx,
        color: style.capColor,
        part: 'head',
        glow: false,
        isVisor: true,
        baseRotY: a,
      });
    });
  } else if (style.capStyle === 'crown') {
    const crownAngles = [-0.55, 0, 0.55];
    crownAngles.forEach((a, idx) => {
      specs.push({
        gx: Math.sin(a) * 2.25,
        gy: 17.2 + (idx === 1 ? 0.35 : 0.05),
        gz: Math.cos(a) * 2.05,
        r: 0,
        c: 5 + idx,
        color: 0xfbbf24,
        part: 'head',
        glow: true,
        isVisor: false,
        baseRotY: a,
        overdriveTint: GOLD_HYPE,
      });
    });
  } else if (style.capStyle === 'brim') {
    const brimAngles = [-0.62, -0.42, -0.21, 0, 0.21, 0.42, 0.62];
    brimAngles.forEach((a, idx) => {
      specs.push({
        gx: Math.sin(a) * 5.25,
        gy: 13.0,
        gz: Math.cos(a) * 5.42,
        r: 4,
        c: 3 + idx,
        color: style.visorRimColor,
        part: 'head',
        glow: false,
        isVisor: true,
        baseRotY: a,
      });
    });
  } else if (style.capStyle === 'goggles') {
    const goggleAngles = [-0.46, -0.25, 0.25, 0.46];
    goggleAngles.forEach((a, idx) => {
      specs.push({
        gx: Math.sin(a) * 5.15,
        gy: 13.55,
        gz: Math.cos(a) * 5.15,
        r: 4,
        c: 4 + idx,
        color: style.lColor,
        part: 'head',
        glow: true,
        isVisor: false,
        baseRotY: a,
        overdriveTint: GOLD_HYPE,
      });
    });
  } else if (style.capStyle === 'halo') {
    const haloCount = 8;
    for (let i = 0; i < haloCount; i++) {
      const a = (i / haloCount) * Math.PI * 2;
      specs.push({
        gx: Math.sin(a) * 2.85,
        gy: 18.75,
        gz: Math.cos(a) * 2.85,
        r: 0,
        c: i,
        color: style.lColor,
        part: 'halo',
        glow: true,
        isVisor: false,
        scale: 0.84,
        baseRotY: a,
        overdriveTint: GOLD_HYPE,
      });
    }
  }

  return specs;
}

function compileVoxels(specs: VoxelSpec[], glowOnly: boolean, phaseOffset: number): CompiledVoxel[] {
  const out: CompiledVoxel[] = [];
  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    if (s.glow !== glowOnly) continue;

    const baseX = s.gx * VOXEL_PITCH;
    const baseY = (s.gy + 0.5) * VOXEL_PITCH;
    const baseZ = s.gz * VOXEL_PITCH;

    // Verbatim RAXDEV organic mosaic shimmer amplitudes
    const seed = s.r * 17.3 + s.c * 31.7 + phaseOffset;
    const speed = 1.8 + Math.abs(Math.sin(seed)) * 1.4;
    const baseAngle = s.isVisor ? 0 : Math.sin(seed * 1.3) * 0.08;
    const ampX = s.isVisor ? 0.0026 : 0.0108;
    const ampY = s.isVisor ? 0.0034 : 0.0122;
    const ampRot = s.isVisor ? 0.009 : 0.07;

    out.push({
      baseX,
      baseY,
      baseZ,
      scatterX: s.gx * 0.062,
      scatterY: (8.5 - s.r) * 0.062,
      scatterZ: s.gz * 0.062,
      part: s.part,
      scale: s.scale ?? 1,
      seed,
      speed,
      baseAngle,
      baseRotY: s.baseRotY ?? 0,
      ampX,
      ampY,
      ampRot,
      steamIdx: s.steamIdx ?? 0,
      baseColor: new THREE.Color(s.color),
      overdriveColor: new THREE.Color(s.overdriveTint ?? s.color),
    });
  }
  return out;
}

export interface CreateRxRobotOptions {
  /** Skip attaching the scaling desk prop when robot lives inside a permanent 3D office room */
  disableBuiltInDesk?: boolean;
  /** Peak scale on pop3x tap (defaults to 3.0x for studio & corner helper) */
  maxPopScale?: number;
  /** Initial inner core color mode (defaults to saved preference or 'ivory') */
  innerCoreMode?: InnerCoreColorMode;
}

export function createRxVoxelRobot(
  agentId: AgentId,
  geomCache?: VoxelGeometryCache,
  phaseOffset = 0,
  options?: CreateRxRobotOptions
): RxVoxelRobotRig {
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];

  const voxelGeom = geomCache
    ? geomCache.getBox(VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE * 0.25)
    : (() => {
        const g = new RoundedBoxGeometry(VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE, 1, VOXEL_SIZE * 0.25);
        ownedGeometries.push(g);
        return g;
      })();

  const shadeTex = geomCache
    ? geomCache.getCubeShadeTex()
    : (() => {
        const t = createWebsiteCubeShadeTexture();
        ownedTextures.push(t);
        return t;
      })();

  const specs = buildFlagshipRxAstroSpecs(agentId);
  const bodyVoxels = compileVoxels(specs, false, phaseOffset);
  const glowVoxels = compileVoxels(specs, true, phaseOffset);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: shadeTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  ownedMaterials.push(bodyMat);

  const bodyInstanced = new THREE.InstancedMesh(voxelGeom, bodyMat, Math.max(1, bodyVoxels.length));
  bodyInstanced.castShadow = true;
  bodyInstanced.receiveShadow = false;
  bodyInstanced.frustumCulled = false;
  bodyVoxels.forEach((v, idx) => bodyInstanced.setColorAt(idx, v.baseColor));
  if (bodyInstanced.instanceColor) bodyInstanced.instanceColor.needsUpdate = true;

  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: shadeTex,
    toneMapped: false,
  });
  ownedMaterials.push(glowMat);

  const glowInstanced = new THREE.InstancedMesh(voxelGeom, glowMat, Math.max(1, glowVoxels.length));
  glowInstanced.castShadow = false;
  glowInstanced.receiveShadow = false;
  glowInstanced.frustumCulled = false;
  glowVoxels.forEach((v, idx) => glowInstanced.setColorAt(idx, v.baseColor));
  if (glowInstanced.instanceColor) glowInstanced.instanceColor.needsUpdate = true;

  // Lightweight recessed dark ellipsoid cores inside head & capsule torso (zero back-cube bleed-through)
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x07080b });
  ownedMaterials.push(coreMat);

  const headGeom = new THREE.SphereGeometry(1, 16, 12);
  const torsoGeom = new THREE.SphereGeometry(1, 14, 10);
  ownedGeometries.push(headGeom, torsoGeom);

  const innerCoreGroup = new THREE.Group();
  const headCorePivot = new THREE.Group();
  headCorePivot.position.copy(PIVOT_HEAD);

  const headCoreMesh = new THREE.Mesh(headGeom, coreMat);
  headCoreMesh.scale.set(4.32 * VOXEL_PITCH, 4.78 * VOXEL_PITCH, 4.06 * VOXEL_PITCH);
  headCoreMesh.position.set(0, 11.65 * VOXEL_PITCH - PIVOT_HEAD.y, 0);
  headCorePivot.add(headCoreMesh);

  const torsoCoreMesh = new THREE.Mesh(torsoGeom, coreMat);
  torsoCoreMesh.scale.set(3.18 * VOXEL_PITCH, 2.35 * VOXEL_PITCH, 2.95 * VOXEL_PITCH);
  torsoCoreMesh.position.set(0, 4.25 * VOXEL_PITCH, 0);

  innerCoreGroup.add(headCorePivot, torsoCoreMesh);

  // Realistic Modern 3D Props (sleek walnut workstation + glazed hot ceramic coffee mug with rising steam!)
  const styleCfg = ROLE_STYLE_CONFIGS[agentId];
  let ownedModernShared: ModernPropsSharedAssets | null = null;
  const sharedProps = geomCache
    ? geomCache.getModernPropsAssets()
    : (() => {
        ownedModernShared = createModernPropsSharedAssets();
        return ownedModernShared;
      })();

  const workstationProp = options?.disableBuiltInDesk
    ? null
    : createModernWorkstationProp(
        styleCfg.gColor,
        styleCfg.lColor,
        agentId,
        sharedProps
      );
  const coffeeMugProp = createModernCoffeeMugProp(styleCfg.gColor, sharedProps);

  if (workstationProp) {
    ownedGeometries.push(...workstationProp.geometries);
    ownedMaterials.push(...workstationProp.materials);
    ownedTextures.push(...workstationProp.textures);
  }
  ownedGeometries.push(...coffeeMugProp.geometries);
  ownedMaterials.push(...coffeeMugProp.materials);
  if (ownedModernShared) {
    ownedTextures.push(
      ownedModernShared.steamTex,
      ownedModernShared.keyboardTex,
      ownedModernShared.cremaTex,
      ownedModernShared.woodTex
    );
  }

  const root = new THREE.Group();
  root.name = `rx_astro_${agentId}`;
  root.add(innerCoreGroup, bodyInstanced, glowInstanced, coffeeMugProp.group);
  if (workstationProp) {
    root.add(workstationProp.group);
  }

  // Subtle overdrive aura ring
  const ringGeom = new THREE.RingGeometry(0.58, 0.74, 32);
  ownedGeometries.push(ringGeom);
  const overdriveRingMat = new THREE.MeshBasicMaterial({
    color: styleCfg.lColor,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  ownedMaterials.push(overdriveRingMat);
  const overdriveRing = new THREE.Mesh(ringGeom, overdriveRingMat);
  overdriveRing.rotation.x = -Math.PI / 2;
  overdriveRing.position.y = 0.025;
  root.add(overdriveRing);

  // Invisible tap raycasting box
  const proxyGeom = new THREE.BoxGeometry(1.45, 2.05, 1.25);
  ownedGeometries.push(proxyGeom);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  ownedMaterials.push(proxyMat);
  const hitProxy = new THREE.Mesh(proxyGeom, proxyMat);
  hitProxy.position.set(0, 1.0, 0);
  hitProxy.userData.agentId = agentId;
  root.add(hitProxy);

  const rig: RxVoxelRobotRig = {
    agentId,
    root,
    bodyInstanced,
    glowInstanced,
    bodyMat,
    glowMat,
    innerCoreGroup,
    innerCoreMat: coreMat,
    innerCoreBaseColor: new THREE.Color(0xebe7de),
    headCorePivot,
    torsoCoreMesh,
    workstationProp,
    coffeeMugProp,
    bodyVoxels,
    glowVoxels,
    overdriveRing,
    overdriveRingMat,
    hitProxy,
    maxPopScale: options?.maxPopScale ?? 3.0,
    phaseOffset,
    blinkTimer: 2.2 + (phaseOffset % 1.8),
    blinkDuration: 0,
    tapImpulse: 0,
    vortexTimer: 0,
    vortexDuration: 1.65,
    popTimer: 0,
    popDuration: 1.15,
    currentVisualScale: 1,
    currentVortexEnvelope: 0,
    waveTimer: 2.2,
    happyTimer: 0,
    currentWorkBlend: 0,
    currentCoffeeBlend: 0,
    currentOverdriveBlend: 0,
    wasOverdriveTinted: false,
    smBodyY: 0,
    smBodyTiltX: 0,
    smBodyTiltZ: 0,
    smTorsoRotY: 0,
    smHeadRotX: 0,
    smHeadRotY: 0,
    smHeadRotZ: 0,
    smLArmX: 0,
    smRArmX: 0,
    smLArmZ: 0,
    smRArmZ: 0,
    smLLegX: 0,
    smRLegX: 0,
    smEyeScaleY: 1,
    smHappyBlend: 0,
    smSleepDim: 0,
    studioShellTint: new THREE.Color(0xffffff),
    ownedGeometries,
    ownedMaterials,
    ownedTextures,
  };

  setRobotInnerCoreColor(rig, options?.innerCoreMode ?? getSavedInnerCoreMode());
  const savedApp = getSavedRobotAppearance(agentId);
  if (savedApp.accentHex !== null || savedApp.shellFinish !== 'ivory') {
    setRobotStudioAppearance(rig, savedApp);
  }
  updateRxRobot(rig, 0, 0.016, 'idle');
  return rig;
}

export function setRobotInnerCoreColor(
  rig: RxVoxelRobotRig,
  mode: InnerCoreColorMode
): void {
  const style = ROLE_STYLE_CONFIGS[rig.agentId];
  if (mode === 'ivory') {
    rig.innerCoreBaseColor.setHex(0xebe7de);
  } else if (mode === 'roleMain') {
    rig.innerCoreBaseColor.setHex(style.gColor);
  } else {
    rig.innerCoreBaseColor.setHex(0x07080b);
  }
  SLEEP_CORE_TMP.copy(rig.innerCoreBaseColor).multiplyScalar(0.36);
  rig.innerCoreMat.color.lerpColors(rig.innerCoreBaseColor, SLEEP_CORE_TMP, rig.smSleepDim);
}

export type RobotShellFinish = 'ivory' | 'titanium' | 'obsidian' | 'gold' | 'mint';

const SHELL_FINISH_PRESETS: Record<
  RobotShellFinish,
  { tint: number; roughness: number; metalness: number }
> = {
  ivory: { tint: 0xffffff, roughness: 0.62, metalness: 0.04 },
  titanium: { tint: 0xcbd5e1, roughness: 0.3, metalness: 0.52 },
  obsidian: { tint: 0x4b5563, roughness: 0.38, metalness: 0.42 },
  gold: { tint: 0xfde68a, roughness: 0.28, metalness: 0.68 },
  mint: { tint: 0xa7f3d0, roughness: 0.48, metalness: 0.16 },
};

export function setRobotStudioAppearance(
  rig: RxVoxelRobotRig,
  opts: {
    accentHex?: number | null;
    shellFinish?: RobotShellFinish;
    roughness?: number;
    metalness?: number;
  }
): void {
  const finish = opts.shellFinish ?? 'ivory';
  const preset = SHELL_FINISH_PRESETS[finish];
  rig.studioShellTint.setHex(preset.tint);
  rig.bodyMat.roughness = opts.roughness ?? preset.roughness;
  rig.bodyMat.metalness = opts.metalness ?? preset.metalness;

  const style = ROLE_STYLE_CONFIGS[rig.agentId];
  const baseAccent = opts.accentHex != null ? new THREE.Color(opts.accentHex) : null;
  const lightAccent = baseAccent ? baseAccent.clone().lerp(WHITE_COLOR, 0.34) : null;
  const origG = new THREE.Color(style.gColor);
  const origL = new THREE.Color(style.lColor);
  const origCap = new THREE.Color(style.capColor);

  // Update glow voxels (eyes, core, ears, antennas, cuffs) live
  for (let i = 0; i < rig.glowVoxels.length; i++) {
    const v = rig.glowVoxels[i];
    if (baseAccent && lightAccent) {
      const col = v.part === 'eye' || v.part === 'core' ? lightAccent : baseAccent;
      v.baseColor.copy(col);
      rig.glowInstanced.setColorAt(i, col);
    } else {
      const col = v.part === 'eye' ? origL : origG;
      v.baseColor.copy(col);
      rig.glowInstanced.setColorAt(i, col);
    }
  }
  if (rig.glowInstanced.instanceColor) {
    rig.glowInstanced.instanceColor.needsUpdate = true;
  }

  // Update accent/cap body voxels live without changing ivory shell voxels
  for (let i = 0; i < rig.bodyVoxels.length; i++) {
    const v = rig.bodyVoxels[i];
    const isRoleColored =
      v.baseColor.equals(origG) || v.baseColor.equals(origL) || v.baseColor.equals(origCap);
    if (isRoleColored || (v.part === 'head' && v.baseY > 1.38)) {
      if (baseAccent) {
        const col = v.baseY > 1.45 ? baseAccent.clone().multiplyScalar(0.82) : baseAccent;
        rig.bodyInstanced.setColorAt(i, col);
      } else {
        rig.bodyInstanced.setColorAt(i, v.baseColor);
      }
    }
  }
  if (rig.bodyInstanced.instanceColor) {
    rig.bodyInstanced.instanceColor.needsUpdate = true;
  }
}

export function triggerRobotTap(
  rig: RxVoxelRobotRig,
  effect: TapEffectMode = 'vortex'
): void {
  rig.waveTimer = 2.6;
  rig.happyTimer = 2.8;
  if (effect === 'pop3x') {
    rig.popDuration = 1.15;
    rig.popTimer = rig.popDuration;
    rig.vortexTimer = 0;
    rig.tapImpulse = 0.25;
  } else {
    rig.vortexDuration = 1.65;
    rig.vortexTimer = rig.vortexDuration;
    rig.popTimer = 0;
    rig.tapImpulse = 0.15;
  }
}

function rotateAroundPivot(
  px: number,
  py: number,
  pz: number,
  pivot: THREE.Vector3,
  rx: number,
  ry: number,
  rz: number
): THREE.Vector3 {
  let dx = px - pivot.x;
  let dy = py - pivot.y;
  let dz = pz - pivot.z;

  if (rx !== 0) {
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    const ny = dy * cx - dz * sx;
    const nz = dy * sx + dz * cx;
    dy = ny;
    dz = nz;
  }
  if (ry !== 0) {
    const cy = Math.cos(ry);
    const sy = Math.sin(ry);
    const nx = dx * cy + dz * sy;
    const nz = -dx * sy + dz * cy;
    dx = nx;
    dz = nz;
  }
  if (rz !== 0) {
    const cz = Math.cos(rz);
    const sz = Math.sin(rz);
    const nx = dx * cz - dy * sz;
    const ny = dx * sz + dy * cz;
    dx = nx;
    dy = ny;
  }

  SCRATCH_VEC.set(pivot.x + dx, pivot.y + dy, pivot.z + dz);
  return SCRATCH_VEC;
}

export function updateRxRobot(
  rig: RxVoxelRobotRig,
  elapsed: number,
  dt: number,
  pose: RobotPose
): void {
  const safeDt = Math.min(dt, 0.05);
  const t = elapsed + rig.phaseOffset;

  rig.currentWorkBlend = THREE.MathUtils.damp(rig.currentWorkBlend, pose === 'work' ? 1 : 0, 8, safeDt);
  rig.currentCoffeeBlend = THREE.MathUtils.damp(
    rig.currentCoffeeBlend,
    pose === 'coffee' ? 1 : 0,
    8,
    safeDt
  );
  rig.currentOverdriveBlend = THREE.MathUtils.damp(
    rig.currentOverdriveBlend,
    pose === 'overdrive' ? 1 : 0,
    7,
    safeDt
  );

  if (rig.tapImpulse > 0.001) {
    rig.tapImpulse = THREE.MathUtils.damp(rig.tapImpulse, 0, 5.2, safeDt);
  } else {
    rig.tapImpulse = 0;
  }

  // 1. Continuous Forward Voxel Vortex & Reassemble (strictly forward 2 full 360° turns, zero reversal!)
  let vortexEnv = 0;
  let vortexProgress = 0;
  let vortexSpinProgress = 0;
  if (rig.vortexTimer > 0) {
    rig.vortexTimer = Math.max(0, rig.vortexTimer - safeDt);
    vortexProgress = 1 - rig.vortexTimer / Math.max(0.001, rig.vortexDuration);
    const p = vortexProgress;
    // Monotonic C1 smoothstep for forward angular travel (0 -> 1)
    vortexSpinProgress = p * p * (3 - 2 * p);
    // Smooth C1 radial expansion envelope: 16 * p^2 * (1 - p)^2 (0 -> 1 at mid -> 0 at end)
    const pq = p * (1 - p);
    vortexEnv = 16 * pq * pq;
  }
  rig.currentVortexEnvelope = vortexEnv;

  // 2. Elastic Scale Pop-Up & Shrink-Back (1.0 -> maxPopScale -> 1.0)
  let popScale = 1.0;
  if (rig.popTimer > 0) {
    rig.popTimer = Math.max(0, rig.popTimer - safeDt);
    const p = 1 - rig.popTimer / Math.max(0.001, rig.popDuration);
    const bell = Math.sin(p * Math.PI);
    // Smooth snappy ease up to maxPopScale and elastic settle back to 1.0x
    const shaped = Math.pow(Math.max(0, bell), 0.78);
    popScale = 1.0 + (rig.maxPopScale - 1.0) * shaped;
  }
  rig.currentVisualScale = popScale;
  rig.root.scale.setScalar(popScale);

  if (rig.waveTimer > 0) {
    rig.waveTimer = Math.max(0, rig.waveTimer - safeDt);
  }
  if (rig.happyTimer > 0) {
    rig.happyTimer = Math.max(0, rig.happyTimer - safeDt);
  }

  // Happy glow cheeks blend in warmly on tap, coffee sip, or overdrive!
  const targetHappy =
    rig.happyTimer > 0 || pose === 'overdrive' || (pose === 'coffee' && Math.sin(t * 1.55) > 0.35)
      ? 1
      : 0;
  rig.smHappyBlend = THREE.MathUtils.damp(rig.smHappyBlend, targetHappy, 9, safeDt);

  // Gentle weightless hover float + friendly curious head sway
  let bodyY = 0.055 + Math.sin(t * 2.4) * 0.034;
  let bodyTiltX = 0;
  let bodyTiltZ = Math.sin(t * 1.1) * 0.018;
  let torsoRotY = 0;

  let headRotX = Math.sin(t * 1.2) * 0.025;
  let headRotY = Math.sin(t * 0.78) * 0.085;
  let headRotZ = Math.sin(t * 0.95) * 0.032;

  let lArmX = 0;
  let rArmX = 0;
  let lArmZ = 0.04;
  let rArmZ = -0.04;
  let lLegX = 0;
  let rLegX = 0;

  const isWaving = pose === 'idle' && rig.waveTimer > 0;
  if (isWaving) {
    rArmZ = 0.52 + Math.sin(elapsed * 11.5) * 0.28;
    rArmX = -0.22;
    headRotZ = -0.08;
  } else if (pose === 'walk') {
    const stride = t * 5.4;
    const s = Math.sin(stride);
    const bounce = Math.abs(Math.cos(stride));
    bodyY = 0.045 + bounce * 0.058;
    bodyTiltX = 0.08;
    bodyTiltZ = s * 0.045;
    torsoRotY = -s * 0.09;
    headRotY = s * 0.06;
    lLegX = s * 0.46;
    rLegX = -s * 0.46;
    lArmX = -s * 0.45;
    rArmX = s * 0.45;
  } else if (pose === 'work') {
    const typeFast = t * 11.8;
    bodyY = 0.035 + Math.sin(t * 2.8) * 0.012;
    bodyTiltX = 0.055;
    lArmX = -1.08 + Math.sin(typeFast) * 0.13;
    rArmX = -1.08 + Math.sin(typeFast + Math.PI * 0.85) * 0.13;
    lArmZ = -0.22;
    rArmZ = 0.22;
    headRotX = 0.04;
    headRotY = Math.sin(t * 1.65) * 0.15;
  } else if (pose === 'coffee') {
    const sip = Math.max(0, Math.sin(t * 1.55));
    const lift = sip * sip;
    bodyY = 0.045 + Math.sin(t * 2.0) * 0.018;
    bodyTiltZ = -0.02 + lift * 0.045;
    rArmX = -0.78 - lift * 0.44;
    rArmZ = 0.18 + lift * 0.1;
    headRotX = -0.04 - lift * 0.09;
    headRotZ = 0.06 * lift;
  } else if (pose === 'overdrive') {
    const hype = t * 9.5;
    const hop = Math.abs(Math.sin(hype * 0.5));
    bodyY = 0.055 + hop * 0.13;
    torsoRotY = Math.sin(hype * 0.5) * 0.18;
    bodyTiltZ = Math.sin(hype * 0.5) * 0.065;
    lArmX = -1.35 + Math.sin(hype) * 0.25;
    rArmX = -1.35 - Math.sin(hype) * 0.25;
    lArmZ = 0.34;
    rArmZ = -0.34;
    lLegX = Math.sin(hype * 0.5) * 0.2;
    rLegX = -Math.sin(hype * 0.5) * 0.2;
  } else if (pose === 'rest') {
    // Cozy lounging/sleeping on the office couch while locked
    const breath = Math.sin(t * 1.15);
    bodyY = 0.22 + breath * 0.016;
    bodyTiltX = -0.24;
    bodyTiltZ = 0.06 + Math.sin(t * 0.65) * 0.025;
    torsoRotY = 0.06;
    headRotX = 0.16 + breath * 0.035;
    headRotY = Math.sin(t * 0.42) * 0.07;
    headRotZ = 0.18 + Math.sin(t * 0.72) * 0.028;
    lArmX = -0.34;
    rArmX = -0.34;
    lArmZ = 0.26;
    rArmZ = -0.26;
    lLegX = -1.18;
    rLegX = -1.1;
  }

  const damp = 12;
  rig.smBodyY = THREE.MathUtils.damp(rig.smBodyY, bodyY, damp, safeDt);
  rig.smBodyTiltX = THREE.MathUtils.damp(rig.smBodyTiltX, bodyTiltX, damp, safeDt);
  rig.smBodyTiltZ = THREE.MathUtils.damp(rig.smBodyTiltZ, bodyTiltZ, damp, safeDt);
  rig.smTorsoRotY = THREE.MathUtils.damp(rig.smTorsoRotY, torsoRotY, damp, safeDt);
  rig.smHeadRotX = THREE.MathUtils.damp(rig.smHeadRotX, headRotX, damp, safeDt);
  rig.smHeadRotY = THREE.MathUtils.damp(rig.smHeadRotY, headRotY, damp, safeDt);
  rig.smHeadRotZ = THREE.MathUtils.damp(rig.smHeadRotZ, headRotZ, damp, safeDt);
  rig.smLArmX = THREE.MathUtils.damp(rig.smLArmX, lArmX, damp, safeDt);
  rig.smRArmX = THREE.MathUtils.damp(rig.smRArmX, rArmX, damp, safeDt);
  rig.smLArmZ = THREE.MathUtils.damp(rig.smLArmZ, lArmZ, damp, safeDt);
  rig.smRArmZ = THREE.MathUtils.damp(rig.smRArmZ, rArmZ, damp, safeDt);
  rig.smLLegX = THREE.MathUtils.damp(rig.smLLegX, lLegX, damp, safeDt);
  rig.smRLegX = THREE.MathUtils.damp(rig.smRLegX, rLegX, damp, safeDt);

  // Sync inner dark core seamlessly with body float, torso twist & head rotation
  rig.innerCoreGroup.position.y = rig.smBodyY;
  rig.innerCoreGroup.rotation.set(rig.smBodyTiltX, 0, rig.smBodyTiltZ);
  rig.headCorePivot.rotation.set(
    rig.smHeadRotX,
    rig.smHeadRotY + rig.smTorsoRotY * 0.45,
    rig.smHeadRotZ
  );
  rig.torsoCoreMesh.rotation.y = rig.smTorsoRotY;
  const coreScale = Math.max(0.001, 1 - Math.max(rig.tapImpulse * 0.85, vortexEnv * 3.8));
  rig.innerCoreGroup.scale.setScalar(coreScale);
  rig.innerCoreGroup.visible = coreScale > 0.04;

  // Smooth moonlit dimming when resting/sleeping in a dark locked office!
  rig.smSleepDim = THREE.MathUtils.damp(rig.smSleepDim, pose === 'rest' ? 1 : 0, 6, safeDt);
  rig.bodyMat.color.lerpColors(rig.studioShellTint, SLEEP_BODY_TINT, rig.smSleepDim);
  rig.glowMat.color.lerpColors(WHITE_COLOR, SLEEP_GLOW_TINT, rig.smSleepDim);
  SLEEP_CORE_TMP.copy(rig.innerCoreBaseColor).multiplyScalar(0.36);
  rig.innerCoreMat.color.lerpColors(rig.innerCoreBaseColor, SLEEP_CORE_TMP, rig.smSleepDim);
  rig.bodyMat.envMapIntensity = THREE.MathUtils.lerp(1.0, 0.3, rig.smSleepDim);

  // Warm friendly eye blink + happy squint
  rig.blinkTimer -= safeDt;
  if (rig.blinkTimer <= 0) {
    rig.blinkDuration = 0.12;
    rig.blinkTimer = 3.98;
  }
  let targetEyeY = 1.0;
  if (pose === 'rest') {
    targetEyeY = 0.18;
  } else if (rig.blinkDuration > 0) {
    rig.blinkDuration -= safeDt;
    targetEyeY = 0.16;
  } else if (pose === 'coffee' && Math.sin(t * 1.55) > 0.45) {
    targetEyeY = 0.42;
  } else if (rig.happyTimer > 1.8) {
    targetEyeY = 0.56;
  }
  rig.smEyeScaleY = THREE.MathUtils.damp(rig.smEyeScaleY, targetEyeY, 28, safeDt);

  // Subtle living chest RX core breathing pulse & springy antenna sway
  const corePulse = 1 + Math.sin(t * 3.1) * 0.045;
  const antennaSwayX = Math.sin(t * 3.8) * 0.025 + rig.tapImpulse * 0.05;
  const antennaSwayY = Math.cos(t * 4.2) * 0.022 + rig.tapImpulse * 0.09;

  const scatterAmount = rig.tapImpulse;
  const updateColor = rig.currentOverdriveBlend > 0.002 || rig.wasOverdriveTinted;
  rig.wasOverdriveTinted = rig.currentOverdriveBlend > 0.002;

  const updateBatch = (
    mesh: THREE.InstancedMesh,
    voxels: CompiledVoxel[],
    isGlowBatch: boolean
  ) => {
    for (let i = 0; i < voxels.length; i++) {
      const v = voxels[i];
      let px = v.baseX;
      let py = v.baseY;
      let pz = v.baseZ;
      let sx = v.scale;
      let sy = v.scale;
      let sz = v.scale;
      let rx = 0;
      let ry = v.baseRotY;
      let rz = 0;

      if (v.part === 'leftLeg' || v.part === 'rightLeg') {
        const legRx = v.part === 'leftLeg' ? rig.smLLegX : rig.smRLegX;
        const pvt = v.part === 'leftLeg' ? PIVOT_L_LEG : PIVOT_R_LEG;
        const pos = rotateAroundPivot(px, py, pz, pvt, legRx, 0, 0);
        px = pos.x;
        py = pos.y;
        pz = pos.z;
        rx = legRx;
      } else if (v.part === 'leftArm' || v.part === 'rightArm') {
        const aRx = v.part === 'leftArm' ? rig.smLArmX : rig.smRArmX;
        const aRz = v.part === 'leftArm' ? rig.smLArmZ : rig.smRArmZ;
        const pvt = v.part === 'leftArm' ? PIVOT_L_ARM : PIVOT_R_ARM;
        const pos = rotateAroundPivot(px, py, pz, pvt, aRx, rig.smTorsoRotY, aRz);
        px = pos.x;
        py = pos.y;
        pz = pos.z;
        rx = aRx;
        ry += rig.smTorsoRotY;
        rz = aRz;
        if (v.part === 'rightArm' && isWaving) {
          px += 0.04;
          py += 0.055 + Math.sin(elapsed * 11.5) * 0.026;
        }
      } else if (
        v.part === 'head' ||
        v.part === 'eye' ||
        v.part === 'cheek' ||
        v.part === 'antenna' ||
        v.part === 'halo'
      ) {
        if (v.part === 'halo') {
          const haloPos = rotateAroundPivot(px, py, pz, PIVOT_HEAD, 0, t * 0.9, 0);
          px = haloPos.x;
          py = haloPos.y + Math.sin(t * 2.2 + v.seed) * 0.015;
          pz = haloPos.z;
          ry += t * 0.9;
        } else if (v.part === 'antenna') {
          px += antennaSwayX;
          py += antennaSwayY;
        }
        const totalHeadY = rig.smHeadRotY + rig.smTorsoRotY * 0.45;
        const pos = rotateAroundPivot(
          px,
          py,
          pz,
          PIVOT_HEAD,
          rig.smHeadRotX,
          totalHeadY,
          rig.smHeadRotZ
        );
        px = pos.x;
        py = pos.y;
        pz = pos.z;
        rx = rig.smHeadRotX;
        ry += totalHeadY;
        rz = rig.smHeadRotZ;
        if (v.part === 'eye') {
          sy *= rig.smEyeScaleY;
        } else if (v.part === 'cheek') {
          const cb = rig.smHappyBlend;
          if (cb < 0.03) {
            sx = sy = sz = 0.0001;
          } else {
            sx = sy = sz = v.scale * cb;
          }
        }
      } else if (v.part === 'torso' || v.part === 'core') {
        const pos = rotateAroundPivot(px, py, pz, PIVOT_TORSO, 0, rig.smTorsoRotY, 0);
        px = pos.x;
        py = pos.y;
        pz = pos.z;
        ry += rig.smTorsoRotY;
        if (v.part === 'core') {
          sx *= corePulse;
          sy *= corePulse;
          sz *= corePulse;
        }
      } else if (v.part === 'mug' || v.part === 'steam') {
        const blend = rig.currentCoffeeBlend;
        if (blend < 0.02) {
          sx = sy = sz = 0.0001;
        } else {
          if (v.part === 'steam') {
            const cycle = (((t * 0.85 + v.steamIdx * 0.33) % 1) + 1) % 1;
            py += cycle * 0.22;
            px += Math.sin(t * 2.2 + v.steamIdx) * 0.02;
            const steamScale = blend * Math.sin(cycle * Math.PI) * v.scale;
            sx = sy = sz = Math.max(0.0001, steamScale);
          } else {
            sx = sy = sz = blend * v.scale;
          }
          const pos = rotateAroundPivot(
            px,
            py,
            pz,
            PIVOT_R_ARM,
            rig.smRArmX,
            rig.smTorsoRotY,
            rig.smRArmZ
          );
          px = pos.x;
          py = pos.y;
          pz = pos.z;
        }
      } else if (v.part === 'holo') {
        const blend = rig.currentWorkBlend;
        if (blend < 0.02) {
          sx = sy = sz = 0.0001;
        } else {
          sx = sy = sz = blend * v.scale;
          py += Math.sin(t * 2.8) * 0.018;
        }
      }

      if (v.part !== 'holo') {
        SCRATCH_PIVOT.set(0, 0.5, 0);
        const bodyPos = rotateAroundPivot(px, py, pz, SCRATCH_PIVOT, rig.smBodyTiltX, 0, rig.smBodyTiltZ);
        px = bodyPos.x;
        py = bodyPos.y + rig.smBodyY;
        pz = bodyPos.z;
      }

      // Signature RAXDEV organic cube shimmer
      const ox = Math.sin(t * v.speed + v.seed) * v.ampX + v.scatterX * scatterAmount;
      const oy = Math.cos(t * (v.speed * 0.9) + v.seed) * v.ampY + v.scatterY * scatterAmount;
      const oz = v.scatterZ * scatterAmount;
      const organicRot =
        v.baseAngle +
        Math.sin(t * v.speed + v.seed * 1.4) * v.ampRot +
        scatterAmount * Math.sin(v.seed) * 0.35;

      let finalX = px + ox;
      let finalY = py + oy;
      let finalZ = pz + oz;
      let finalRx = rx;
      let finalRy = ry;
      let finalRz = rz + organicRot;

      // Continuous Forward 3D Voxel Vortex & Seamless Reassemble (spins forward 2 full turns, never reverses!)
      if (vortexProgress > 0.0005 && vortexProgress < 0.9995 && sx > 0.001) {
        const heightNorm = Math.max(0, Math.min(1, finalY / 1.95));
        // 2 full forward revolutions (0 -> 4*PI) + height-staggered funnel spiral (guaranteed forward velocity > 0)
        const forwardSpin = vortexSpinProgress * Math.PI * 4.0;
        const spiralLead = vortexEnv * (heightNorm * 1.45 + (v.seed % 0.65));
        const swirlAngle = forwardSpin + spiralLead;
        const radialScale = 1 + vortexEnv * (0.7 + heightNorm * 1.25);
        const cosA = Math.cos(swirlAngle);
        const sinA = Math.sin(swirlAngle);
        const rxPos = finalX * radialScale;
        const rzPos = finalZ * radialScale;
        finalX = rxPos * cosA - rzPos * sinA;
        finalZ = rxPos * sinA + rzPos * cosA;
        finalY += vortexEnv * (0.24 + Math.sin(v.seed + vortexProgress * Math.PI * 2) * 0.16);
        // Cubes also spin continuously forward by exact full turns (0 -> 2*PI)
        const cubeForwardTurn = vortexSpinProgress * Math.PI * 2.0;
        finalRx += cubeForwardTurn;
        finalRy += forwardSpin * 0.5;
        finalRz += cubeForwardTurn;
      }

      DUMMY.position.set(finalX, finalY, finalZ);
      DUMMY.rotation.set(finalRx, finalRy, finalRz);
      DUMMY.scale.set(sx, sy, sz);
      DUMMY.updateMatrix();
      mesh.setMatrixAt(i, DUMMY.matrix);

      if (isGlowBatch && updateColor) {
        SCRATCH_COLOR.lerpColors(v.baseColor, v.overdriveColor, rig.currentOverdriveBlend);
        mesh.setColorAt(i, SCRATCH_COLOR);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (isGlowBatch && updateColor && mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  };

  updateBatch(rig.bodyInstanced, rig.bodyVoxels, false);
  updateBatch(rig.glowInstanced, rig.glowVoxels, true);

  // Animate Realistic Modern Workstation (Desk + Curved RAXDEV Monitor + Backlit Keyboard + Lamp)
  if (rig.workstationProp) {
    const workBlend = rig.currentWorkBlend;
    rig.workstationProp.group.visible = workBlend > 0.02;
    if (workBlend > 0.02) {
      const deskScale = 0.72 + 0.28 * workBlend;
      rig.workstationProp.group.scale.set(deskScale, workBlend, deskScale);
      rig.workstationProp.screenMat.emissiveIntensity = 0.92 + Math.sin(t * 2.6) * 0.09;
    }
  }

  // Animate Realistic Hot Glazed Ceramic Coffee Mug & Rising Steam Wisps in Right Hand!
  const coffeeBlend = rig.currentCoffeeBlend;
  rig.coffeeMugProp.group.visible = coffeeBlend > 0.02 && vortexEnv < 0.25;
  if (rig.coffeeMugProp.group.visible) {
    const handPos = rotateAroundPivot(
      0.56,
      0.27,
      0.16,
      PIVOT_R_ARM,
      rig.smRArmX,
      rig.smTorsoRotY,
      rig.smRArmZ
    );
    SCRATCH_PIVOT.set(0, 0.5, 0);
    const worldHand = rotateAroundPivot(
      handPos.x,
      handPos.y,
      handPos.z,
      SCRATCH_PIVOT,
      rig.smBodyTiltX,
      0,
      rig.smBodyTiltZ
    );
    rig.coffeeMugProp.group.position.set(
      worldHand.x + 0.02,
      worldHand.y + rig.smBodyY - 0.07,
      worldHand.z + 0.07
    );
    const sipTilt = Math.max(0, Math.sin(t * 1.55));
    rig.coffeeMugProp.group.rotation.set(
      -0.06 - sipTilt * sipTilt * 0.16,
      rig.smTorsoRotY - 0.35,
      -0.04
    );
    rig.coffeeMugProp.group.scale.setScalar(coffeeBlend * (1 - vortexEnv));

    // Smooth curling translucent hot coffee steam wisps
    for (let si = 0; si < rig.coffeeMugProp.steamSprites.length; si++) {
      const puff = rig.coffeeMugProp.steamSprites[si];
      const sMat = rig.coffeeMugProp.steamMats[si];
      const cycle = (((t * 0.55 + si * 0.25) % 1) + 1) % 1;
      puff.position.set(
        Math.sin(t * 2.1 + si * 1.7) * (0.018 + cycle * 0.032),
        0.2 + cycle * 0.34,
        Math.cos(t * 1.7 + si * 2.1) * (0.015 + cycle * 0.025)
      );
      puff.rotation.y = si * 0.78 + t * 0.35;
      const puffScale = 0.55 + cycle * 0.95;
      puff.scale.setScalar(puffScale);
      sMat.opacity = Math.sin(cycle * Math.PI) * 0.58 * coffeeBlend;
    }
  }

  const ringOpacity = rig.currentOverdriveBlend * (0.48 + Math.sin(t * 7.5) * 0.16);
  rig.overdriveRing.visible = ringOpacity > 0.01;
  rig.overdriveRingMat.opacity = ringOpacity;
  rig.overdriveRing.scale.setScalar(1 + rig.currentOverdriveBlend * (0.06 + Math.sin(t * 6.0) * 0.05));
}

export function disposeRxRobot(rig: RxVoxelRobotRig): void {
  rig.bodyInstanced.dispose();
  rig.glowInstanced.dispose();
  rig.ownedGeometries.forEach((g) => g.dispose());
  rig.ownedMaterials.forEach((m) => m.dispose());
  rig.ownedTextures.forEach((t) => t.dispose());
}
