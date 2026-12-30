import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { glLevel } from '../three/gl3d';
import { ogrej } from '../three/ogrej';
import { startRenderer } from '../three/safeRenderer';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  Building2,
  Eye,
  EyeOff,
  Layers,
  Leaf,
  Maximize2,
  Minimize2,
  Moon,
  Rocket,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Sunset,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { AGENT_CONFIGS, AGENT_ORDER, formatCompact, getOverclockTier } from '../data/agents';
import { soundEngine } from '../services/sound';
import { Zlepek } from '../vas/zlepek';
import { ura, vDelavnici } from '../vas/dan';
import { sejnaOdprta, studioOdprt } from '../vas/pravila';
import { zatemni } from '../vas/tema';
import { casPoUri } from '../vas/videz';
import { Igra3D, pozlati, VRSTNI_RED, type Izbor } from '../vas/Vas3D';
import type { Stanje as StanjeVasi } from '../vas/pravila';
import { getSavedEcoMode, saveEcoMode } from '../utils/ecoMode';
import type { AgentId, AgentState, GoldenCrate, Lang } from '../types/bothq';
import { MeetingRoomBriefCard } from './MeetingRoomBriefCard';
import kovanecRx from '../assets/znaki/rx-ploskev.webp';
import { drawRxHqVoxelLogoCanvas } from './RxHqVoxelLogo';
import {
  createModernWorkstationProp,
  type ModernWorkstationProp,
} from '../three/rxModernProps';
import {
  ROLE_STYLE_CONFIGS,
  createRxVoxelRobot,
  createVoxelGeometryCache,
  disposeRxRobot,
  getSavedRobotAppearance,
  setRobotInnerCoreColor,
  setRobotStudioAppearance,
  subscribeRobotAppearances,
  triggerRobotTap,
  updateRxRobot,
  type InnerCoreColorMode,
  type RobotPose,
  type RxVoxelRobotRig,
} from '../three/rxVoxelRobot';
import {
  getEvolutionBadge,
  getEvolutionMilestone,
  type Rxdev1SkinId,
} from '../data/evolutionAndShop';
import {
  CONSTRUCTION_CONFIGS,
  createInitialExpansionState,
  formatCountdownMmSs,
  getConstructionProgress,
  type ConstructionZoneKey,
  type ExpansionFocusKey,
  type ExpansionState,
  type SpatialWingKey,
} from '../data/expansionPhases';
import { buildHqExpansionDeck } from '../three/hqExpansionDeck';
import { buildHqSpatialWings } from '../three/hqSpatialWings';
import { buildTechCitySurroundings } from '../three/buildTechCitySurroundings';
import { CITY_PLOT_CONFIGS, CITY_PLOT_ORDER, type CityPlotKey } from '../data/economyV2';
import type { CanvasPulseEvent } from './IsometricWorkshopCanvas';

export type AtmosphereMode = 'day' | 'sunset' | 'night' | 'auto';

export interface VipFlashContract {
  id: string;
  agentId: AgentId;
  rewardRx: number;
  rewardEnergy: number;
  rewardLp: number;
  expiresAt: number;
}

interface RxHqOffice3DProps {
  /** Ali igralec mesto gleda. Dokler je odprta začetna stran, se mesto le gradi v ozadju in ne riše. */
  aktivno?: boolean;
  /** true, ko je mesto zgrajeno in ogreto; false ob odstranitvi. */
  onPripravljeno?: (da: boolean) => void;
  agents: Record<AgentId, AgentState>;
  agentLabels?: Record<AgentId, string>;
  lang?: Lang;
  coins: number;
  rxPerSec?: number;
  expansion?: ExpansionState;
  nowMs?: number;
  miniRobotsCount?: number;
  prestigeCount?: number;
  selectedAgentId: AgentId | null;
  pendingApprovalsCount: number;
  isOverdriveActive: boolean;
  goldenCrate: GoldenCrate | null;
  goldenDroneActive?: boolean;
  vipContract?: VipFlashContract | null;
  cinemaMode?: boolean;
  pulseEvent: CanvasPulseEvent | null;
  resetViewLabel: string;
  unlockLabel: string;
  goldenCrateLabel: string;
  innerCoreMode: InnerCoreColorMode;
  equippedRxdev1Skin?: Rxdev1SkinId;
  dailyMeetingClaimed?: boolean;
  warehouseFillRatio?: number;
  shuttleLaunchSeq?: number;
  activeDeliveriesCount?: number;
  activeDroneDeliveriesCount?: number;
  onClaimDailyMeetingBonus?: () => void;
  onChangeInnerCoreMode: (mode: InnerCoreColorMode) => void;
  onOpenRobotStudio?: () => void;
  onOpenExpansion?: (zone?: ExpansionFocusKey) => void;
  onClaimGoldenDrone?: () => void;
  onCompleteVipContract?: (contractId: string) => void;
  onToggleCinemaMode?: () => void;
  onSelectAgent: (id: AgentId | null) => void;
  onTapAgent: (id: AgentId) => void;
  onCollectCrate: (crateId: string) => void;
  /** RXHQ vas za pisarnami: stanje, povezava s prizorom in klik na postajo ali Kovnico. */
  vas?: { stanje: () => StanjeVasi; pripni: (igra: Igra3D | null) => void; klik: (izbor: Izbor) => void; skladisce: () => void; soba: (i: number) => void };
}

interface OfficeLayoutSpec {
  id: AgentId;
  wing: 'north' | 'south';
  officeCenterX: number;
  officeCenterZ: number;
  deskX: number;
  deskZ: number;
  deskYaw: number;
  roomExitX: number;
  roomExitZ: number;
  doorX: number;
  doorZ: number;
  hallwayZ: number;
  coffeeX: number;
  coffeeZ: number;
  coffeeYaw: number;
}

const OFFICE_LAYOUTS: Record<AgentId, OfficeLayoutSpec> = {
  scout: {
    id: 'scout',
    wing: 'south',
    officeCenterX: -7.35,
    officeCenterZ: 5.1,
    deskX: -8.65,
    deskZ: 4.85,
    deskYaw: 0.78,
    roomExitX: -6.8,
    roomExitZ: 3.65,
    doorX: -6.8,
    doorZ: 2.55,
    hallwayZ: 1.72,
    coffeeX: -1.25,
    coffeeZ: 1.18,
    coffeeYaw: 0.35,
  },
  oracle: {
    id: 'oracle',
    wing: 'south',
    officeCenterX: 0.0,
    officeCenterZ: 5.1,
    deskX: -1.3,
    deskZ: 4.85,
    deskYaw: 0.78,
    roomExitX: 0.55,
    roomExitZ: 3.65,
    doorX: 0.55,
    doorZ: 2.55,
    hallwayZ: 1.72,
    coffeeX: 0.0,
    coffeeZ: 1.18,
    coffeeYaw: -0.18,
  },
  creator: {
    id: 'creator',
    wing: 'south',
    officeCenterX: 7.35,
    officeCenterZ: 5.1,
    deskX: 6.05,
    deskZ: 4.85,
    deskYaw: 0.78,
    roomExitX: 7.9,
    roomExitZ: 3.65,
    doorX: 7.9,
    doorZ: 2.55,
    hallwayZ: 1.72,
    coffeeX: 1.25,
    coffeeZ: 1.18,
    coffeeYaw: -0.35,
  },
  closer: {
    id: 'closer',
    wing: 'north',
    officeCenterX: 7.35,
    officeCenterZ: -5.1,
    deskX: 5.57,
    deskZ: -5.45,
    deskYaw: 0.78,
    roomExitX: 7.9,
    roomExitZ: -3.75,
    doorX: 7.9,
    doorZ: -2.55,
    hallwayZ: -1.72,
    coffeeX: 1.25,
    coffeeZ: -1.16,
    coffeeYaw: -0.22,
  },
  sparky: {
    id: 'sparky',
    wing: 'north',
    officeCenterX: 0.0,
    officeCenterZ: -5.1,
    deskX: -1.78,
    deskZ: -5.45,
    deskYaw: 0.78,
    roomExitX: 0.55,
    roomExitZ: -3.75,
    doorX: 0.55,
    doorZ: -2.55,
    hallwayZ: -1.72,
    coffeeX: 0.0,
    coffeeZ: -1.16,
    coffeeYaw: 0.05,
  },
  manager: {
    id: 'manager',
    wing: 'north',
    officeCenterX: -7.35,
    officeCenterZ: -5.1,
    deskX: -9.13,
    deskZ: -5.45,
    deskYaw: 0.78,
    roomExitX: -6.8,
    roomExitZ: -3.75,
    doorX: -6.8,
    doorZ: -2.55,
    hallwayZ: -1.72,
    coffeeX: -1.25,
    coffeeZ: -1.16,
    coffeeYaw: 0.22,
  },
};

type BotRoutinePhase = 'working' | 'to_coffee' | 'coffee' | 'to_desk' | 'to_meeting' | 'meeting';

const BOARDROOM_CENTER_X = -15.48;
const BOARDROOM_SEATS: Record<AgentId, { x: number; z: number; yaw: number }> = {
  scout: { x: BOARDROOM_CENTER_X - 1.78, z: -1.75, yaw: Math.PI * 0.42 },
  oracle: { x: BOARDROOM_CENTER_X - 1.78, z: 0.05, yaw: Math.PI * 0.5 },
  manager: { x: BOARDROOM_CENTER_X - 1.78, z: 1.85, yaw: Math.PI * 0.58 },
  creator: { x: BOARDROOM_CENTER_X + 1.78, z: -1.75, yaw: -Math.PI * 0.42 },
  sparky: { x: BOARDROOM_CENTER_X + 1.78, z: 0.05, yaw: -Math.PI * 0.5 },
  closer: { x: BOARDROOM_CENTER_X + 1.78, z: 1.85, yaw: -Math.PI * 0.58 },
};

const QUALITY_KEY = 'rxhq_kakovost_v1';
/** Ploskev pravega kovanca RX za vitrino v Bankirjevi pisarni. */
let kovMat: THREE.MeshStandardMaterial | null = null;
function kovanecMat() {
  if (!kovMat) { const t = new THREE.TextureLoader().load(kovanecRx); t.colorSpace = THREE.SRGBColorSpace; t.center.set(0.5, 0.5); kovMat = new THREE.MeshStandardMaterial({ map: t, metalness: 0.35, roughness: 0.38 }); }
  return kovMat;
}

function loadQualityStep(): number {
  try { return Math.max(0, Math.min(2, Math.floor(Number(localStorage.getItem(QUALITY_KEY)) || 0))); } catch { return 0; }
}
function saveQualityStep(step: number): void {
  try { localStorage.setItem(QUALITY_KEY, String(step)); } catch { /* brez shrambe */ }
}
const LABELS_STORAGE_KEY = 'raxdev_bothq_show_robot_labels_v1';

interface OfficeRuntime {
  id: AgentId;
  /** 1 = veliki robotek je v pisarni, 0 = pomaga v svoji delavnici. */
  mera?: number;
  spec: OfficeLayoutSpec;
  rig: RxVoxelRobotRig;
  workstation: ModernWorkstationProp;
  rugMat: THREE.MeshStandardMaterial;
  rugUnlockedColor: THREE.Color;
  rugLockedColor: THREE.Color;
  lampBulbMat: THREE.MeshBasicMaterial;
  lampShadeMat: THREE.MeshStandardMaterial;
  boardFaceMat: THREE.MeshBasicMaterial | null;
  darkFloorMat: THREE.MeshBasicMaterial;
  darkFloorMesh: THREE.Mesh;
  darkVeilMat: THREE.MeshBasicMaterial;
  darkVeilMesh: THREE.Mesh;
  dimmableMats: Array<{ mat: THREE.MeshStandardMaterial; litColor: THREE.Color; darkColor: THREE.Color }>;
  sigGlowMats: Array<{ mat: THREE.MeshBasicMaterial; activeHex: number; darkHex: number }>;
  couchSeatX: number;
  couchSeatZ: number;
  couchYaw: number;
  zzzGroup: THREE.Group;
  zzzSprites: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; offset: number }>;
  selectionRing: THREE.Mesh;
  selectionRingMat: THREE.MeshBasicMaterial;
  lockedPad: THREE.Group;
  overclockBeacon: THREE.Mesh;
  overclockBeaconMat: THREE.MeshBasicMaterial;
  evoMk2Holo: THREE.Mesh;
  evoMk3Ring: THREE.Mesh;
  evoMk4Orbit: THREE.Group;
  evoApexCrown: THREE.Group;
  wasUnlocked: boolean;
  // Autonomous movement state
  phase: BotRoutinePhase;
  phaseTimer: number;
  waypoints: Array<[number, number]>;
  waypointIdx: number;
  posX: number;
  posZ: number;
  yaw: number;
}

interface FloatingPopupItem {
  id: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
  el: HTMLDivElement;
}

export function createHoneyOakFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c89b6e';
    ctx.fillRect(0, 0, 512, 512);
    const plankRows = 16;
    const rowH = 512 / plankRows;
    const shades = ['#cf9f70', '#c49263', '#d4a678', '#be8b5c', '#cba074'];
    for (let r = 0; r < plankRows; r++) {
      const y = r * rowH;
      const offset = (r % 3) * 140;
      for (let seg = -1; seg < 4; seg++) {
        const x = seg * 180 + offset;
        const shade = shades[(r * 7 + seg * 3 + 10) % shades.length];
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, 178, rowH - 1.5);
        ctx.fillStyle = 'rgba(92, 57, 29, 0.10)';
        ctx.fillRect(x + 8, y + rowH * 0.35, 160, 1.2);
        ctx.fillRect(x + 22, y + rowH * 0.68, 130, 1.0);
      }
      ctx.fillStyle = 'rgba(72, 44, 22, 0.22)';
      ctx.fillRect(0, y + rowH - 1.5, 512, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.8, 3.4);
  tex.needsUpdate = true;
  return tex;
}

function createZzzSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(147, 197, 253, 0.85)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#dbeafe';
    ctx.fillText('Z', 32, 34);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawBoardroomScreenCanvas(canvas: HTMLCanvasElement, lang: 'sl' | 'en'): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, 1024, 448);
  grad.addColorStop(0, '#0a0f18');
  grad.addColorStop(0.5, '#111827');
  grad.addColorStop(1, '#09131c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 448);

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 996, 420);

  // Header
  const logoSize = drawRxHqVoxelLogoCanvas(ctx, 44, 34, 5.6, 1.1);
  ctx.fillStyle = '#faf9f5';
  ctx.font = '900 32px sans-serif';
  ctx.fillText(lang === 'sl' ? '· SEJNA SOBA' : '· BOARDROOM', 44 + logoSize.width + 16, 68);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 22px monospace';
  ctx.fillText(
    lang === 'sl' ? 'DNEVNI SESTANEK  09:00–10:00' : 'DAILY STANDUP  09:00–10:00',
    lang === 'sl' ? 555 : 590,
    68
  );

  const cols =
    lang === 'sl'
      ? [
          {
            x: 44,
            accent: '#38bdf8',
            title: '1. PREGLED ZA NAZAJ',
            lines: ['✓ RX proizvodnja & KPI', '✓ Zaključene naloge', '✓ Analiza uspešnosti'],
            bar: 0.84,
          },
          {
            x: 368,
            accent: '#22c55e',
            title: '2. PLAN DELA DANES',
            lines: ['▸ Prioritete pisarn', '▸ Potrditev predlogov', '▸ 2× Turbo koordinacija'],
            bar: 0.72,
          },
          {
            x: 692,
            accent: '#fbbf24',
            title: '3. CILJI ZA NAPREJ',
            lines: ['★ Evolucija & sinergije', '★ Širitev HQ (F2–F5)', '★ Mesečni RXP vrh'],
            bar: 0.91,
          },
        ]
      : [
          {
            x: 44,
            accent: '#38bdf8',
            title: '1. RETROSPECTIVE',
            lines: ['✓ RX output & KPIs', '✓ Completed tasks', '✓ Efficiency review'],
            bar: 0.84,
          },
          {
            x: 368,
            accent: '#22c55e',
            title: '2. TODAY WORK PLAN',
            lines: ['▸ Office priorities', '▸ Proposal approvals', '▸ 2× Turbo sync'],
            bar: 0.72,
          },
          {
            x: 692,
            accent: '#fbbf24',
            title: '3. NEXT MILESTONES',
            lines: ['★ Evolution & synergies', '★ HQ Expansion (P2–P5)', '★ Monthly RXP top rank'],
            bar: 0.91,
          },
        ];

  cols.forEach((c) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(c.x, 114, 288, 286);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, 114, 288, 286);

    ctx.fillStyle = c.accent;
    ctx.fillRect(c.x, 114, 288, 8);

    ctx.font = '800 20px monospace';
    ctx.fillText(c.title, c.x + 18, 158);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 19px sans-serif';
    c.lines.forEach((ln, idx) => {
      ctx.fillText(ln, c.x + 18, 206 + idx * 44);
    });

    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(c.x + 18, 354, 252, 14);
    ctx.fillStyle = c.accent;
    ctx.fillRect(c.x + 18, 354, Math.round(252 * c.bar), 14);
  });
}

function createBoardroomScreenTexture(lang: 'sl' | 'en'): {
  tex: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 448;
  drawBoardroomScreenCanvas(canvas, lang);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return { tex, canvas };
}

function drawStudioWallScreenCanvas(canvas: HTMLCanvasElement, lang: 'sl' | 'en'): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, 1024, 448);
  grad.addColorStop(0, '#070b14');
  grad.addColorStop(0.5, '#0c1526');
  grad.addColorStop(1, '#08131d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 448);

  // Subtle futuristic studio grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= 1024; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 448);
    ctx.stroke();
  }
  for (let y = 0; y <= 448; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Glowing border frame
  ctx.strokeStyle = 'rgba(34, 197, 94, 0.72)';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 996, 420);

  // Header badge with new 3D voxel RXHQ logo
  const logoSize = drawRxHqVoxelLogoCanvas(ctx, 46, 36, 6.2, 1.2);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 34px sans-serif';
  ctx.fillText('· 3D STUDIO', 46 + logoSize.width + 18, 73);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 20px monospace';
  ctx.fillText('LIVE COLOR & ANIMATION LAB', 506, 71);

  // Left panel: Color palette swatches
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(46, 114, 290, 276);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 114, 290, 276);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 18px monospace';
  ctx.fillText(lang === 'sl' ? 'BARVE & MATERIALI' : 'COLORS & MATERIALS', 68, 150);

  const swatches = ['#22c55e', '#38bdf8', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899', '#eab308', '#f8fafc'];
  swatches.forEach((col, i) => {
    const colX = 72 + (i % 4) * 62;
    const colY = 178 + Math.floor(i / 4) * 62;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(colX, colY, 44, 44, 10);
    ctx.fill();
  });
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(68, 326, 246, 10);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(68, 350, 186, 10);

  // Center: Holographic Turntable Blueprint Ring
  const cx = 540;
  const cy = 248;
  const radGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 130);
  radGrad.addColorStop(0, 'rgba(34, 197, 94, 0.35)');
  radGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.16)');
  radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = radGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RX ASTRO', cx, cy + 6);
  ctx.fillStyle = '#4ade80';
  ctx.font = '700 17px monospace';
  ctx.fillText('360° LIVE PREVIEW', cx, cy + 36);
  ctx.textAlign = 'left';

  // Right panel: Lighting & Pose Controls readout
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(720, 114, 258, 276);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(720, 114, 258, 276);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 18px monospace';
  ctx.fillText(lang === 'sl' ? 'NASTAVITVE' : 'SETTINGS', 742, 150);

  const rows =
    lang === 'sl'
      ? [
          ['NOTRANJOST', 'BELA / BARVA / ČRNA', '#22c55e'],
          ['ODSEV', 'MAT ↔ KOVINA', '#38bdf8'],
          ['POZA', 'DELO · KAVA · SPANJE', '#f59e0b'],
          ['EFEKTI', '3× POP · VORTEX', '#a855f7'],
        ]
      : [
          ['INNER CORE', 'WHITE / COLOR / BLACK', '#22c55e'],
          ['FINISH', 'MATTE ↔ METAL', '#38bdf8'],
          ['POSE', 'WORK · COFFEE · SLEEP', '#f59e0b'],
          ['EFFECTS', '3× POP · VORTEX', '#a855f7'],
        ];
  rows.forEach(([lbl, val, col], ri) => {
    const ry = 192 + ri * 52;
    ctx.fillStyle = col;
    ctx.fillRect(742, ry - 12, 6, 30);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 15px monospace';
    ctx.fillText(lbl, 758, ry);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 14px monospace';
    ctx.fillText(val, 758, ry + 18);
  });
}

function createStudioWallScreenTexture(lang: 'sl' | 'en'): {
  tex: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 448;
  drawStudioWallScreenCanvas(canvas, lang);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return { tex, canvas };
}

function createHqSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Subtle dark emerald radial backdrop behind the voxel wordmark
    const bgGrad = ctx.createLinearGradient(0, 0, 512, 128);
    bgGrad.addColorStop(0, '#07140d');
    bgGrad.addColorStop(0.55, '#0c151d');
    bgGrad.addColorStop(1, '#101622');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.62)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 112);

    const logoBox = drawRxHqVoxelLogoCanvas(ctx, 32, 33, 7.6, 1.4);

    // Subtle divider + subtitle
    const divX = 32 + logoBox.width + 20;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.fillRect(divX, 34, 2, 60);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 18px monospace';
    ctx.fillText('RAXDEV', divX + 18, 59);
    ctx.fillStyle = '#4ade80';
    ctx.font = '600 16px monospace';
    ctx.fillText('HEADQUARTERS', divX + 18, 84);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWallBoardTexture(
  title: string,
  accentHex: string,
  mode: 'radar' | 'studio' | 'deals'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f141d';
    ctx.fillRect(0, 0, 256, 144);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 136);

    ctx.fillStyle = accentHex;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(title, 14, 24);

    if (mode === 'radar') {
      // Radar rings + glowing nodes
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.35)';
      ctx.lineWidth = 1.5;
      [18, 34, 48].forEach((r) => {
        ctx.beginPath();
        ctx.arc(68, 84, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.fillStyle = accentHex;
      [
        [54, 68],
        [86, 78],
        [72, 102],
      ].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      });
      // Right telemetry bars
      [74, 96, 52, 108, 82].forEach((w, i) => {
        ctx.fillStyle = i % 2 === 0 ? accentHex : '#475569';
        ctx.fillRect(132, 46 + i * 17, w, 9);
      });
    } else if (mode === 'studio') {
      // Color palette swatches + layout wireframe cards
      const swatches = ['#f97316', '#fbbf24', '#22c55e', '#38bdf8', '#a855f7'];
      swatches.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(16 + i * 44, 38, 34, 26);
      });
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(16, 76, 104, 52);
      ctx.fillRect(130, 76, 110, 52);
      ctx.fillStyle = accentHex;
      ctx.fillRect(24, 86, 62, 8);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(24, 102, 84, 6);
      ctx.fillRect(140, 86, 86, 10);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(140, 106, 54, 8);
    } else {
      // Sales pipeline curve + closed deal bars
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      [118, 104, 96, 78, 82, 58, 46].forEach((y, i) => {
        const x = 18 + i * 36;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const h = 24 + i * 10;
        ctx.fillStyle = i >= 4 ? accentHex : 'rgba(139, 92, 246, 0.35)';
        ctx.fillRect(22 + i * 36, 130 - h, 18, h);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFloorEmblemTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(212, 166, 86, 0.72)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(34, 197, 94, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 96, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RX', 128, 118);

    ctx.fillStyle = 'rgba(34, 197, 94, 0.85)';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('RAXDEV HQ', 128, 164);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function shortestAngleLerp(current: number, target: number, factor: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

export const RxHqOffice3D: React.FC<RxHqOffice3DProps> = ({
  aktivno = true,
  onPripravljeno,
  agents,
  agentLabels,
  lang = 'sl',
  coins,
  rxPerSec = 0,
  expansion,
  nowMs = Date.now(),
  miniRobotsCount = 0,
  prestigeCount = 0,
  selectedAgentId,
  pendingApprovalsCount,
  isOverdriveActive,
  goldenCrate,
  goldenDroneActive = false,
  vipContract = null,
  cinemaMode = false,
  pulseEvent,
  resetViewLabel,
  unlockLabel,
  goldenCrateLabel,
  innerCoreMode,
  dailyMeetingClaimed = false,
  warehouseFillRatio = 0.35,
  shuttleLaunchSeq = 0,
  activeDeliveriesCount = 0,
  activeDroneDeliveriesCount = 0,
  onClaimDailyMeetingBonus,
  onChangeInnerCoreMode,
  onOpenRobotStudio,
  onOpenExpansion,
  onClaimGoldenDrone,
  onCompleteVipContract,
  onToggleCinemaMode,
  onSelectAgent,
  onTapAgent,
  onCollectCrate,
  vas,
}) => {
  const vasRef = useRef(vas);
  vasRef.current = vas;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const popupsLayerRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<AgentId, HTMLButtonElement | null>>({
    scout: null,
    creator: null,
    closer: null,
    manager: null,
    sparky: null,
    oracle: null,
  });
  const crateBadgeRef = useRef<HTMLButtonElement | null>(null);
  const droneBadgeRef = useRef<HTMLButtonElement | null>(null);
  const vipBadgeRef = useRef<HTMLButtonElement | null>(null);
  const studioBadgeRef = useRef<HTMLButtonElement | null>(null);
  const meetingBadgeRef = useRef<HTMLButtonElement | null>(null);
  const expansionBadgeRef = useRef<HTMLButtonElement | null>(null);
  const constructionBadgeRefs = useRef<Record<ConstructionZoneKey, HTMLButtonElement | null>>({
    skyscraper: null,
    factory: null,
    campus: null,
  });

  const agentsRef = useRef(agents);
  const expansionRef = useRef<ExpansionState>(expansion ?? createInitialExpansionState());
  const selectedAgentRef = useRef(selectedAgentId);
  const overdriveRef = useRef(isOverdriveActive);
  const goldenCrateRef = useRef(goldenCrate);
  const goldenDroneActiveRef = useRef(goldenDroneActive);
  const vipContractRef = useRef(vipContract);
  const cinemaModeRef = useRef(cinemaMode);
  const miniRobotsCountRef = useRef(miniRobotsCount);
  const prestigeCountRef = useRef(prestigeCount);
  const warehouseFillRatioRef = useRef(warehouseFillRatio);
  const activeDeliveriesRef = useRef(activeDeliveriesCount);
  const activeDroneDeliveriesRef = useRef(activeDroneDeliveriesCount);
  const callbacksRef = useRef({
    onSelectAgent,
    onTapAgent,
    onCollectCrate,
    onOpenRobotStudio,
    onOpenExpansion,
    onClaimGoldenDrone,
    onCompleteVipContract,
  });

  agentsRef.current = agents;
  expansionRef.current = expansion ?? createInitialExpansionState();
  selectedAgentRef.current = selectedAgentId;
  overdriveRef.current = isOverdriveActive;
  goldenCrateRef.current = goldenCrate;
  goldenDroneActiveRef.current = goldenDroneActive;
  vipContractRef.current = vipContract;
  cinemaModeRef.current = cinemaMode;
  miniRobotsCountRef.current = miniRobotsCount;
  prestigeCountRef.current = prestigeCount;
  warehouseFillRatioRef.current = warehouseFillRatio;
  activeDeliveriesRef.current = activeDeliveriesCount;
  activeDroneDeliveriesRef.current = activeDroneDeliveriesCount;
  callbacksRef.current = {
    onSelectAgent,
    onTapAgent,
    onCollectCrate,
    onOpenRobotStudio,
    onOpenExpansion,
    onClaimGoldenDrone,
    onCompleteVipContract,
  };

  const aktivnoRef = useRef(aktivno);
  aktivnoRef.current = aktivno;
  const onPripravljenoRef = useRef(onPripravljeno);
  onPripravljenoRef.current = onPripravljeno;
  /** Dokler se mesto gradi, funkcij prizora še ne smemo klicati. */
  const zgrajenoRef = useRef(false);
  const resetCameraFnRef = useRef<(() => void) | null>(null);
  const focusAgentFnRef = useRef<((id: AgentId | null) => void) | null>(null);
  const focusMeetingRoomFnRef = useRef<(() => void) | null>(null);
  const focusCampusFnRef = useRef<(() => void) | null>(null);
  const focusCampusZoneFnRef = useRef<((zone: ConstructionZoneKey) => void) | null>(null);
  const focusSpatialWingFnRef = useRef<((wing: SpatialWingKey) => void) | null>(null);
  const focusCityPlotFnRef = useRef<((plotKey: CityPlotKey) => void) | null>(null);
  const triggerShuttleLaunchFnRef = useRef<(() => void) | null>(null);
  const triggerVortexFnRef = useRef<((id: AgentId) => void) | null>(null);
  const spawnPopupFnRef = useRef<((evt: CanvasPulseEvent) => void) | null>(null);
  const applyInnerCoreFnRef = useRef<((mode: InnerCoreColorMode) => void) | null>(null);
  const applyScreenLangFnRef = useRef<((nextLang: 'sl' | 'en') => void) | null>(null);
  const langRef = useRef<'sl' | 'en'>(lang);
  langRef.current = lang;
  const innerCoreModeRef = useRef<InnerCoreColorMode>(innerCoreMode);
  innerCoreModeRef.current = innerCoreMode;

  const applyEcoModeFnRef = useRef<((enabled: boolean) => void) | null>(null);
  const [ecoMode, setEcoMode] = useState<boolean>(() => getSavedEcoMode() || glLevel() >= 2);
  const ecoModeRef = useRef<boolean>(ecoMode);
  ecoModeRef.current = ecoMode;

  useEffect(() => {
    if (zgrajenoRef.current) applyEcoModeFnRef.current?.(ecoMode);
  }, [ecoMode]);

  useEffect(() => {
    if (shuttleLaunchSeq > 0 && zgrajenoRef.current) {
      triggerShuttleLaunchFnRef.current?.();
    }
  }, [shuttleLaunchSeq]);

  // Korak 7: 3D Atmosphere Cycle (Day / Sunset / Cyber Night / Auto)
  const [atmosphereMode, setAtmosphereMode] = useState<AtmosphereMode>(() => {
    try {
      const saved = localStorage.getItem('rxhq_atmosphere_mode');
      if (saved === 'day' || saved === 'sunset' || saved === 'night' || saved === 'auto') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return import.meta.env.VITE_RX_THEME_TEST ? 'sunset' : 'auto';
  });
  const atmosphereModeRef = useRef<AtmosphereMode>(atmosphereMode);
  atmosphereModeRef.current = atmosphereMode;

  // Toggle to show/hide floating robot nameplates above their heads
  const [showRobotLabels, setShowRobotLabels] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LABELS_STORAGE_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const showRobotLabelsRef = useRef(showRobotLabels);
  showRobotLabelsRef.current = showRobotLabels;

  // Daily 09:00–10:00 scheduled team meeting + manual preview toggle + brief card
  const [isClockMeetingHour, setIsClockMeetingHour] = useState<boolean>(
    () => ura() === 9
  );
  const [manualMeetingActive, setManualMeetingActive] = useState(false);
  const [showMeetingCard, setShowMeetingCard] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const meetingActiveRef = useRef(isClockMeetingHour || manualMeetingActive);
  meetingActiveRef.current = isClockMeetingHour || manualMeetingActive;

  useEffect(() => {
    const checkClock = () => setIsClockMeetingHour(ura() === 9);
    const tid = window.setInterval(checkClock, 15_000);
    window.addEventListener('rxhq-ura', checkClock);
    return () => { window.clearInterval(tid); window.removeEventListener('rxhq-ura', checkClock); };
  }, []);

  // Non-destructive 1-click preview toggle so users with all 6 offices already unlocked can test dark locked offices + couch sleeping anytime!
  // Nastavitve iz menija Več (svetloba, varčna slika) in dnevni sestanek
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as { atmos?: AtmosphereMode; eco?: boolean; sestanek?: boolean };
      if (d.atmos) {
        setAtmosphereMode(d.atmos);
        try { localStorage.setItem('rxhq_atmosphere_mode', d.atmos); } catch { /* brez shrambe */ }
      }
      if (typeof d.eco === 'boolean') { setEcoMode(d.eco); saveEcoMode(d.eco); }
      if (d.sestanek) { setShowMeetingCard(true); if (zgrajenoRef.current) focusMeetingRoomFnRef.current?.(); }
      if (d.sestanek === false) { setShowMeetingCard(false); setManualMeetingActive(false); }
    };
    window.addEventListener('rxhq:3d', on);
    return () => window.removeEventListener('rxhq:3d', on);
  }, []);

  const [previewLockedDemo, setPreviewLockedDemo] = useState(false);
  const [demoWokenIds, setDemoWokenIds] = useState<Partial<Record<AgentId, boolean>>>({});
  const previewLockedDemoRef = useRef(false);
  const demoWokenIdsRef = useRef<Partial<Record<AgentId, boolean>>>({});
  previewLockedDemoRef.current = previewLockedDemo;
  demoWokenIdsRef.current = demoWokenIds;

  useEffect(() => {
    if (zgrajenoRef.current && applyInnerCoreFnRef.current) {
      applyInnerCoreFnRef.current(innerCoreMode);
    }
  }, [innerCoreMode]);

  useEffect(() => {
    if (zgrajenoRef.current && applyScreenLangFnRef.current) {
      applyScreenLangFnRef.current(lang);
    }
  }, [lang]);

  useEffect(() => {
    if (zgrajenoRef.current && focusAgentFnRef.current) {
      focusAgentFnRef.current(selectedAgentId);
    }
  }, [selectedAgentId]);

  useEffect(() => {
    if (pulseEvent && zgrajenoRef.current && spawnPopupFnRef.current) {
      spawnPopupFnRef.current(pulseEvent);
    }
  }, [pulseEvent]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    let konec: (() => void) | undefined;
    let ustavljeno = false;
    let urnik = 0;
    let dotik = 0;
    let zasilno: (() => void) | null = null;
    const gradnja = (function* (): Generator<'cakaj' | void, (() => void) | undefined, void> {

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    yield;

    const initialEco = ecoModeRef.current;
    const started = startRenderer({
      antialias: true,
      alpha: false,
      powerPreference: initialEco ? 'low-power' : 'high-performance',
    });
    if (!started) return undefined;
    const { renderer, isSoftwareGl } = started;
    zasilno = () => { renderer.dispose(); renderer.forceContextLoss(); };
    // Kakovost: začnemo ostro (do 2 pike na zaslonsko točko) in jo znižamo samo, če naprava res ne dohaja.
    let kakovost = loadQualityStep();
    const pikeNaTocko = (eco: boolean) =>
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, eco ? 1.5 : [2, 1.6, 1.3][kakovost]);
    const applyEcoSettings = (enabled: boolean) => {
      renderer.setPixelRatio(pikeNaTocko(enabled));
      renderer.shadowMap.enabled = !isSoftwareGl && !enabled;
      renderer.shadowMap.needsUpdate = true;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h);
    };
    applyEcoModeFnRef.current = applyEcoSettings;
    renderer.setPixelRatio(pikeNaTocko(initialEco));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = !isSoftwareGl && !initialEco;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    yield;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070a0f);
    scene.fog = new THREE.Fog(0x070a0f, 76, 178);
    yield;

    renderer.capabilities.getMaxAnisotropy(); // vprašamo zdaj, da pozneje ne čakamo na grafiko
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.65;
    yield;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.25, 240);
    const defaultCamPos = new THREE.Vector3(0.0, 26.2, 33.0);
    const defaultTarget = new THREE.Vector3(0.0, 0.8, -1.8);
    camera.position.copy(defaultCamPos);
    yield;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = true;
    controls.screenSpacePanning = false;
    controls.minDistance = 7.2;
    controls.maxDistance = vas ? 95 : 48;
    controls.minPolarAngle = 0.34;
    controls.maxPolarAngle = 1.24;
    controls.target.copy(defaultTarget);
    if (import.meta.env.VITE_RX_THEME_TEST) {
      // samo zasebni preizkus: posnetki za predstavitveno stran in škatlo
      (window as unknown as { __foto?: unknown }).__foto = {
        scene, camera, THREE, pozlati, robot: (id: AgentId, f = 0) => createRxVoxelRobot(id, geomCache, f, { disableBuiltInDesk: true, innerCoreMode: 'ivory' }),
        slika: (w: number, h: number, p: number[], t: number[], fov = 42, q = 0.95) => {
          const s0 = renderer.getSize(new THREE.Vector2()), r0 = renderer.getPixelRatio();
          const c = new THREE.PerspectiveCamera(fov, w / h, (window as unknown as { __blizu?: number }).__blizu ?? 0.5, 260);
          c.position.set(p[0], p[1], p[2]); c.lookAt(t[0], t[1], t[2]); c.updateMatrixWorld();
          renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.shadowMap.needsUpdate = true; renderer.render(scene, c);
          const u = renderer.domElement.toDataURL('image/webp', q);
          renderer.setPixelRatio(r0); renderer.setSize(s0.x, s0.y, false);
          return u;
        },
      };
    }
    controls.update();
    yield;

    let cameraLerpActive = false;
    const goalCamPos = defaultCamPos.clone();
    const goalTarget = defaultTarget.clone();
    yield;

    const onControlStart = () => {
      cameraLerpActive = false;
    };
    controls.addEventListener('start', onControlStart);
    yield;

    resetCameraFnRef.current = () => {
      goalCamPos.copy(defaultCamPos);
      goalTarget.copy(defaultTarget);
      cameraLerpActive = true;
    };
    yield;

    focusAgentFnRef.current = (id: AgentId | null) => {
      if (!id) return;
      const spec = OFFICE_LAYOUTS[id];
      goalTarget.set(spec.officeCenterX, 0.8, spec.officeCenterZ);
      goalCamPos.set(spec.officeCenterX + 1.8, 9.0, spec.officeCenterZ + 9.2);
      cameraLerpActive = true;
    };
    yield;

    focusMeetingRoomFnRef.current = () => {
      igraVasi?.ustavi();
      goalTarget.set(BOARDROOM_CENTER_X, 0.8, 0.1);
      goalCamPos.set(BOARDROOM_CENTER_X + 2.6, 10.4, 11.4);
      cameraLerpActive = true;
    };
    yield;

    focusCampusFnRef.current = () => {
      goalTarget.set(0.0, 1.4, -14.8);
      goalCamPos.set(0.0, 17.6, 5.8);
      cameraLerpActive = true;
    };
    yield;

    focusCampusZoneFnRef.current = (zone: ConstructionZoneKey) => {
      const zx = zone === 'skyscraper' ? -12.8 : zone === 'factory' ? 0.0 : 12.8;
      const zy = zone === 'skyscraper' ? 2.4 : 1.7;
      goalTarget.set(zx, zy, -15.8);
      goalCamPos.set(zx * 0.72, 13.4, 0.8);
      cameraLerpActive = true;
    };
    yield;

    focusSpatialWingFnRef.current = (wing: SpatialWingKey) => {
      if (wing === 'westWing') {
        goalTarget.set(-25.8, 1.5, 0.4);
        goalCamPos.set(-24.2, 14.5, 16.5);
      } else if (wing === 'eastWing') {
        goalTarget.set(25.8, 1.5, 0.6);
        goalCamPos.set(24.2, 14.5, 16.5);
      } else {
        goalTarget.set(0.0, 6.2, -7.8);
        goalCamPos.set(0.0, 15.2, 16.4);
      }
      cameraLerpActive = true;
    };
    yield;

    focusCityPlotFnRef.current = (plotKey: CityPlotKey) => {
      const cfg = CITY_PLOT_CONFIGS[plotKey];
      goalTarget.set(cfg.worldX, 1.5, cfg.worldZ);
      goalCamPos.set(cfg.worldX * 0.85, 15.0, cfg.worldZ + 17.5);
      cameraLerpActive = true;
    };
    yield;

    // Warm Cozy Studio Lighting (ONLY 1 shadow-casting directional light for locked 60 FPS!)
    const hemiLight = new THREE.HemisphereLight(0xfff4e2, 0x1e293b, 0.94);
    scene.add(hemiLight);
    yield;

    const sunLight = new THREE.DirectionalLight(0xfff3de, 1.44);
    sunLight.position.set(14, 24, 14);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 4;
      sunLight.shadow.camera.far = 68;
      sunLight.shadow.camera.left = -24;
      sunLight.shadow.camera.right = 24;
      sunLight.shadow.camera.top = 24;
      sunLight.shadow.camera.bottom = -16;
      sunLight.shadow.bias = -0.0006;
    }
    scene.add(sunLight);
    yield;

    const coolFill = new THREE.DirectionalLight(0x93c5fd, 0.44);
    coolFill.position.set(-14, 10, -11);
    scene.add(coolFill);
    if (vasRef.current) coolFill.visible = false; // v vasi jo nadomesti nebo: ena luč manj v vsaki točki slike
    yield;

    const sceneGeoms: THREE.BufferGeometry[] = [];
    const sceneMats: THREE.Material[] = [];
    const sceneTexs: THREE.Texture[] = [];
    const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
      sceneGeoms.push(g);
      return g;
    };
    const trackM = <T extends THREE.Material>(m: T): T => {
      sceneMats.push(m);
      return m;
    };
    const trackT = <T extends THREE.Texture>(t: T): T => {
      sceneTexs.push(t);
      return t;
    };
    yield;

    const geomCache = createVoxelGeometryCache();
    const modernShared = geomCache.getModernPropsAssets();
    yield;

    // =========================================================================
    // 1. ARCHITECTURAL MULTI-ROOM RXHQ FLOORPLATE, ACOUSTIC WOOD SLATS & GLASS
    // =========================================================================
    const hqGroup = new THREE.Group();
    scene.add(hqGroup);
    yield;

    const floorTex = trackT(createHoneyOakFloorTexture());
    const hqSignTex = trackT(createHqSignTexture());
    const floorEmblemTex = trackT(createFloorEmblemTexture());
    yield;

    const floorMat = trackM(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.54,
        metalness: 0.04,
      })
    );
    const plinthMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x11151d,
        roughness: 0.65,
        metalness: 0.25,
      })
    );
    const wallMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x1e2430,
        roughness: 0.72,
        metalness: 0.1,
      })
    );
    const wallTrimMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x2f3746,
        roughness: 0.42,
        metalness: 0.42,
      })
    );
    const warmWoodMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xb68459,
        map: modernShared.woodTex,
        roughness: 0.46,
        metalness: 0.05,
      })
    );
    const walnutDarkMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x6f4a2f,
        map: modernShared.woodTex,
        roughness: 0.48,
        metalness: 0.06,
      })
    );
    const glassMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.2,
        roughness: 0.12,
        metalness: 0.08,
        depthWrite: false,
      })
    );
    const darkMetalMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x171b24,
        roughness: 0.35,
        metalness: 0.65,
      })
    );
    const brassMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xd4a656,
        roughness: 0.3,
        metalness: 0.84,
      })
    );
    const emeraldGlowMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        toneMapped: false,
      })
    );
    const warmBulbMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0xffe4b0,
        toneMapped: false,
      })
    );
    const creamFabricMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xe6ded3,
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const bookColors = [0x22c55e, 0xf97316, 0x38bdf8, 0xf59e0b, 0x8b5cf6, 0xe2e8f0].map((c) =>
      trackM(new THREE.MeshStandardMaterial({ color: c, roughness: 0.72, metalness: 0.04 }))
    );
    yield;

    const HQ_W = 22.4;
    const HQ_D = 15.8;
    yield;

    const plinth = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(HQ_W + 0.7, 0.62, HQ_D + 0.7, 2, 0.08)),
      plinthMat
    );
    plinth.position.y = -0.34;
    plinth.receiveShadow = true;
    hqGroup.add(plinth);
    yield;

    const ledFront = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(HQ_W + 0.5, 0.04, 0.06)),
      emeraldGlowMat
    );
    ledFront.position.set(0, -0.05, HQ_D / 2 + 0.33);
    hqGroup.add(ledFront);
    yield;

    const mainFloor = new THREE.Mesh(trackG(new THREE.BoxGeometry(HQ_W, 0.06, HQ_D)), floorMat);
    mainFloor.position.y = -0.03;
    mainFloor.receiveShadow = true;
    hqGroup.add(mainFloor);
    yield;

    // Central hallway slate inlay runner + RXHQ brass/emerald emblem
    const hallRunnerMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x1b222e,
        roughness: 0.62,
        metalness: 0.08,
      })
    );
    const hallRunner = new THREE.Mesh(
      trackG(new THREE.PlaneGeometry(HQ_W - 1.2, 4.4)),
      hallRunnerMat
    );
    hallRunner.rotation.x = -Math.PI / 2;
    hallRunner.position.set(0, 0.004, 0);
    hallRunner.receiveShadow = true;
    hqGroup.add(hallRunner);
    yield;

    const guideLineGeom = trackG(new THREE.BoxGeometry(HQ_W - 1.8, 0.008, 0.045));
    for (const gz of [-2.14, 2.14]) {
      const gl = new THREE.Mesh(guideLineGeom, emeraldGlowMat);
      gl.position.set(0, 0.006, gz);
      hqGroup.add(gl);
    }
    yield;

    // Two subtle inlaid RXHQ floor emblems in the East & West atrium lanes
    const emblemMat = trackM(
      new THREE.MeshBasicMaterial({
        map: floorEmblemTex,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      })
    );
    const emblemGeom = trackG(new THREE.PlaneGeometry(1.85, 1.85));
    for (const ex of [-3.35, 3.35]) {
      const em = new THREE.Mesh(emblemGeom, emblemMat);
      em.rotation.x = -Math.PI / 2;
      em.position.set(ex, 0.008, 0);
      hqGroup.add(em);
    }
    yield;

    // Panoramic Architectural North Glass Wall + 3 Open Automatic Sliding Glass Door Portals to 3D Campus!
    const northZ = -HQ_D / 2;
    const northWallSegments: Array<[number, number]> = [
      [-11.2, -7.65],
      [-5.35, -0.45],
      [2.15, 7.05],
      [9.35, 11.2],
    ];
    const northDoorPortals: Array<{ x: number; w: number }> = [
      { x: -6.5, w: 2.3 }, // West Door -> Skyscraper Bridge (clear walk-through lane!)
      { x: 0.85, w: 2.6 }, // Grand Central Door -> Robot Factory & Main Campus Bridge
      { x: 8.2, w: 2.3 }, // East Door -> Data Campus Bridge
    ];
    yield;

    // Low warm-oak & charcoal wainscoting knee-wall + crystal-clear panoramic glass curtain above
    const slatGeom = trackG(new THREE.BoxGeometry(0.08, 0.46, 0.045));
    const slatPositions: number[] = [];
    for (const [x1, x2] of northWallSegments) {
      const segW = x2 - x1;
      const segCx = (x1 + x2) / 2;
      const knee = new THREE.Mesh(trackG(new THREE.BoxGeometry(segW, 0.54, 0.22)), wallMat);
      knee.position.set(segCx, 0.27, northZ);
      knee.receiveShadow = true;
      hqGroup.add(knee);

      const sill = new THREE.Mesh(trackG(new THREE.BoxGeometry(segW + 0.04, 0.07, 0.28)), wallTrimMat);
      sill.position.set(segCx, 0.56, northZ);
      hqGroup.add(sill);

      // Clear panoramic glass pane so the entire 3D Campus behind is 100% visible!
      const glassPane = new THREE.Mesh(trackG(new THREE.BoxGeometry(segW, 1.98, 0.07)), glassMat);
      glassPane.position.set(segCx, 1.58, northZ);
      hqGroup.add(glassPane);

      const topBeam = new THREE.Mesh(trackG(new THREE.BoxGeometry(segW + 0.04, 0.09, 0.24)), wallTrimMat);
      topBeam.position.set(segCx, 2.6, northZ);
      hqGroup.add(topBeam);

      for (let sx = x1 + 0.16; sx <= x2 - 0.16; sx += 0.24) {
        slatPositions.push(sx);
      }
    }
    yield;

    const slatInstanced = new THREE.InstancedMesh(slatGeom, warmWoodMat, slatPositions.length);
    const slatDummy = new THREE.Object3D();
    slatPositions.forEach((sx, idx) => {
      slatDummy.position.set(sx, 0.28, northZ + 0.13);
      slatDummy.updateMatrix();
      slatInstanced.setMatrixAt(idx, slatDummy.matrix);
    });
    slatInstanced.instanceMatrix.needsUpdate = true;
    hqGroup.add(slatInstanced);
    yield;

    // 3 Wide Open Automatic Sliding Glass Door Portals directly connecting HQ to the Campus Sky-Bridges
    const portalPostGeom = trackG(new THREE.BoxGeometry(0.14, 2.66, 0.28));
    const slidingLeafGeom = trackG(new THREE.BoxGeometry(0.55, 2.38, 0.06));
    for (const dp of northDoorPortals) {
      const halfW = dp.w / 2;
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(portalPostGeom, darkMetalMat);
        jamb.position.set(dp.x + side * halfW, 1.33, northZ);
        hqGroup.add(jamb);

        // Parted sliding glass door leaf tucked smoothly at each side of the open doorway
        const leaf = new THREE.Mesh(slidingLeafGeom, glassMat);
        leaf.position.set(dp.x + side * (halfW - 0.32), 1.22, northZ - 0.08);
        hqGroup.add(leaf);
      }
      const header = new THREE.Mesh(trackG(new THREE.BoxGeometry(dp.w + 0.26, 0.2, 0.3)), wallTrimMat);
      header.position.set(dp.x, 2.58, northZ);
      hqGroup.add(header);

      const headerLed = new THREE.Mesh(trackG(new THREE.BoxGeometry(dp.w - 0.18, 0.045, 0.06)), emeraldGlowMat);
      headerLed.position.set(dp.x, 2.47, northZ + 0.14);
      hqGroup.add(headerLed);
    }
    yield;

    // Elevated Illuminated RXHQ Brand Arch Plaque above the Grand Central Glass Portal (zero view obstruction!)
    const signFrame = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(4.78, 1.26, 0.18, 2, 0.04)),
      darkMetalMat
    );
    signFrame.position.set(0.85, 3.24, northZ);
    hqGroup.add(signFrame);
    yield;

    const signBoard = new THREE.Mesh(
      trackG(new THREE.PlaneGeometry(4.56, 1.08)),
      trackM(
        new THREE.MeshBasicMaterial({
          map: hqSignTex,
          toneMapped: false,
        })
      )
    );
    signBoard.position.set(0.85, 3.24, northZ + 0.1);
    hqGroup.add(signBoard);
    yield;

    // West partition wall with open Boardroom archway in central hallway (z = -2.15 .. +2.15)
    const westNorthWall = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.24, 2.25, 5.65)), wallMat);
    westNorthWall.position.set(-HQ_W / 2, 1.125, -5.08);
    westNorthWall.receiveShadow = true;
    hqGroup.add(westNorthWall);
    const westSouthWall = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.24, 0.72, 5.65)), wallMat);
    westSouthWall.position.set(-HQ_W / 2, 0.36, 5.08);
    hqGroup.add(westSouthWall);
    const westArchHeader = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.28, 0.35, 4.45)), wallTrimMat);
    westArchHeader.position.set(-HQ_W / 2, 2.28, 0);
    hqGroup.add(westArchHeader);
    yield;

    // East partition wall with open studio archway in central hallway (z = -2.15 .. +2.15)
    const eastNorthWall = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.24, 2.25, 5.65)), wallMat);
    eastNorthWall.position.set(HQ_W / 2, 1.125, -5.08);
    eastNorthWall.receiveShadow = true;
    hqGroup.add(eastNorthWall);
    const eastSouthWall = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.24, 0.72, 5.65)), wallMat);
    eastSouthWall.position.set(HQ_W / 2, 0.36, 5.08);
    hqGroup.add(eastSouthWall);
    const archHeader = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.28, 0.35, 4.45)), wallTrimMat);
    archHeader.position.set(HQ_W / 2, 2.28, 0);
    hqGroup.add(archHeader);
    yield;

    const frontCurb = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(HQ_W + 0.24, 0.36, 0.22)),
      wallMat
    );
    frontCurb.position.set(0, 0.18, HQ_D / 2);
    hqGroup.add(frontCurb);
    yield;

    // =========================================================================
    // 1A. WEST WING: EXECUTIVE SEJNA SOBA (BOARDROOM · DAILY 09:00–10:00)
    // =========================================================================
    const BOARD_W = 8.4;
    const BOARD_X = BOARDROOM_CENTER_X;
    const boardroomWingGroup = new THREE.Group();
    hqGroup.add(boardroomWingGroup);
    yield;

    const boardPlinth = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(BOARD_W + 0.4, 0.62, HQ_D + 0.7, 2, 0.08)),
      plinthMat
    );
    boardPlinth.position.set(BOARD_X - 0.12, -0.34, 0);
    boardPlinth.receiveShadow = true;
    boardroomWingGroup.add(boardPlinth);
    yield;

    const boardFloorMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x161b26,
        roughness: 0.48,
        metalness: 0.12,
      })
    );
    const boardFloor = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(BOARD_W, 0.06, HQ_D)),
      boardFloorMat
    );
    boardFloor.position.set(BOARD_X, -0.03, 0);
    boardFloor.receiveShadow = true;
    boardroomWingGroup.add(boardFloor);
    yield;

    const amberBoardGlowMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        toneMapped: false,
      })
    );
    const boardFrontLed = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(BOARD_W + 0.2, 0.045, 0.06)),
      amberBoardGlowMat
    );
    boardFrontLed.position.set(BOARD_X - 0.06, -0.05, HQ_D / 2 + 0.33);
    boardroomWingGroup.add(boardFrontLed);
    yield;

    // Boardroom North & West Walls + Front Cutaway Curb
    const boardBackWall = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(BOARD_W + 0.35, 3.25, 0.24)),
      wallMat
    );
    boardBackWall.position.set(BOARD_X - 0.05, 1.625, -HQ_D / 2);
    boardBackWall.receiveShadow = true;
    boardroomWingGroup.add(boardBackWall);
    yield;

    const boardBackCap = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(BOARD_W + 0.4, 0.09, 0.32)),
      wallTrimMat
    );
    boardBackCap.position.set(BOARD_X - 0.05, 3.28, -HQ_D / 2);
    boardroomWingGroup.add(boardBackCap);
    yield;

    // Boardroom West Exterior Wall with Open Campus Walkway Sliding Doorway (z = -0.9 .. +1.3)
    const boardWestBack = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.24, 2.75, 7.0)),
      wallMat
    );
    boardWestBack.position.set(BOARD_X - BOARD_W / 2, 1.375, -4.4);
    boardroomWingGroup.add(boardWestBack);
    yield;

    const boardWestFront = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.24, 0.72, 6.6)),
      wallMat
    );
    boardWestFront.position.set(BOARD_X - BOARD_W / 2, 0.36, 4.6);
    boardroomWingGroup.add(boardWestFront);
    yield;

    const boardWestDoorHeader = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.3, 0.24, 2.45)),
      wallTrimMat
    );
    boardWestDoorHeader.position.set(BOARD_X - BOARD_W / 2, 2.48, 0.2);
    boardroomWingGroup.add(boardWestDoorHeader);
    const boardWestDoorLed = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.06, 0.045, 2.05)),
      emeraldGlowMat
    );
    boardWestDoorLed.position.set(BOARD_X - BOARD_W / 2 - 0.14, 2.36, 0.2);
    boardroomWingGroup.add(boardWestDoorLed);
    yield;

    const boardFrontCurb = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(BOARD_W + 0.24, 0.36, 0.22)),
      wallMat
    );
    boardFrontCurb.position.set(BOARD_X, 0.18, HQ_D / 2);
    boardroomWingGroup.add(boardFrontCurb);
    yield;

    // Large Wall-Mounted Daily Strategy & Standup Display (09:00–10:00)
    const boardScreenPack = createBoardroomScreenTexture(langRef.current);
    yield;
    const boardScreenTex = trackT(boardScreenPack.tex);
    boardScreenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const boardScreenFrame = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(6.55, 2.86, 0.16, 2, 0.04)),
      darkMetalMat
    );
    boardScreenFrame.position.set(BOARD_X, 1.72, -HQ_D / 2 + 0.26);
    boardScreenFrame.castShadow = true;
    boardroomWingGroup.add(boardScreenFrame);
    yield;

    const boardScreenFace = new THREE.Mesh(
      trackG(new THREE.PlaneGeometry(6.25, 2.62)),
      trackM(
        new THREE.MeshBasicMaterial({
          map: boardScreenTex,
          toneMapped: false,
        })
      )
    );
    boardScreenFace.position.set(BOARD_X, 1.72, -HQ_D / 2 + 0.35);
    boardroomWingGroup.add(boardScreenFace);
    yield;

    // Executive Woven Area Rug under Conference Table
    const boardRugMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    const boardRug = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(5.8, 0.03, 7.2, 2, 0.04)),
      boardRugMat
    );
    boardRug.position.set(BOARD_X, 0.018, 0.1);
    boardRug.receiveShadow = true;
    boardroomWingGroup.add(boardRug);
    yield;

    // Composite Executive Conference Table (Walnut top + Brass trim + Dual pedestals + Center Hologram Strip)
    const confTableGroup = new THREE.Group();
    confTableGroup.position.set(BOARD_X, 0, 0.05);
    boardroomWingGroup.add(confTableGroup);
    yield;

    const tableTop = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(2.25, 0.12, 5.4, 2, 0.05)),
      walnutDarkMat
    );
    tableTop.position.set(0, 0.78, 0);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    confTableGroup.add(tableTop);
    yield;

    const tableInlay = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.42, 0.015, 4.4)),
      brassMat
    );
    tableInlay.position.set(0, 0.845, 0);
    confTableGroup.add(tableInlay);
    yield;

    const tableHoloMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.5,
        toneMapped: false,
      })
    );
    const tableHoloStrip = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.16, 0.02, 3.85)),
      tableHoloMat
    );
    tableHoloStrip.position.set(0, 0.855, 0);
    confTableGroup.add(tableHoloStrip);
    yield;

    const pedGeom = trackG(new RoundedBoxGeometry(0.76, 0.74, 0.56, 2, 0.04));
    for (const pz of [-1.55, 1.55]) {
      const ped = new THREE.Mesh(pedGeom, darkMetalMat);
      ped.position.set(0, 0.37, pz);
      ped.castShadow = true;
      confTableGroup.add(ped);
    }
    yield;

    // 6 Sleek Executive Chairs around the Conference Table + Mini Tablet Pads on the Table
    const boardChairSeatGeom = trackG(new RoundedBoxGeometry(0.62, 0.1, 0.62, 2, 0.03));
    const boardChairBackGeom = trackG(new RoundedBoxGeometry(0.58, 0.62, 0.1, 2, 0.03));
    const boardChairLegGeom = trackG(new THREE.CylinderGeometry(0.05, 0.24, 0.42, 10));
    const padGeom = trackG(new THREE.BoxGeometry(0.28, 0.018, 0.38));
    const chairLeatherMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x272d3a,
        roughness: 0.56,
        metalness: 0.12,
      })
    );
    yield;

    const chairPlacements: Array<{ x: number; z: number; rotY: number; padX: number }> = [
      { x: BOARD_X - 1.92, z: -1.75, rotY: Math.PI / 2, padX: -0.72 },
      { x: BOARD_X - 1.92, z: 0.05, rotY: Math.PI / 2, padX: -0.72 },
      { x: BOARD_X - 1.92, z: 1.85, rotY: Math.PI / 2, padX: -0.72 },
      { x: BOARD_X + 1.92, z: -1.75, rotY: -Math.PI / 2, padX: 0.72 },
      { x: BOARD_X + 1.92, z: 0.05, rotY: -Math.PI / 2, padX: 0.72 },
      { x: BOARD_X + 1.92, z: 1.85, rotY: -Math.PI / 2, padX: 0.72 },
    ];
    chairPlacements.forEach((cp) => {
      const ch = new THREE.Group();
      ch.position.set(cp.x, 0, cp.z);
      ch.rotation.y = cp.rotY;
      const leg = new THREE.Mesh(boardChairLegGeom, darkMetalMat);
      leg.position.y = 0.21;
      ch.add(leg);
      const seat = new THREE.Mesh(boardChairSeatGeom, chairLeatherMat);
      seat.position.y = 0.44;
      ch.add(seat);
      const back = new THREE.Mesh(boardChairBackGeom, chairLeatherMat);
      back.position.set(0, 0.78, -0.26);
      ch.add(back);
      boardroomWingGroup.add(ch);

      const pad = new THREE.Mesh(padGeom, darkMetalMat);
      pad.position.set(cp.padX, 0.85, cp.z - 0.05);
      confTableGroup.add(pad);
    });
    yield;

    // Floating Linear Brass/Warm LED Pendant Bar above the Conference Table
    const pendantBar = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(0.18, 0.09, 4.4, 2, 0.02)),
      brassMat
    );
    pendantBar.position.set(BOARD_X, 2.75, 0.05);
    boardroomWingGroup.add(pendantBar);
    const pendantGlow = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.1, 0.03, 4.2)),
      warmBulbMat
    );
    pendantGlow.position.set(BOARD_X, 2.7, 0.05);
    boardroomWingGroup.add(pendantGlow);
    yield;

    // Clickable Boardroom Hit Zone
    const boardroomHitBox = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(BOARD_W - 0.3, 2.6, HQ_D - 0.6)),
      trackM(new THREE.MeshBasicMaterial({ visible: false }))
    );
    boardroomHitBox.position.set(BOARD_X, 1.3, 0);
    boardroomHitBox.userData.isMeetingRoom = true;
    boardroomWingGroup.add(boardroomHitBox);
    yield;

    // =========================================================================
    // 1B. LARGE MODERN 3D STUDIO WING ("RX 3D STUDIO") RIGHT NEXT TO THE OFFICES!
    // =========================================================================
    const STUDIO_W = 8.4;
    const STUDIO_X = HQ_W / 2 + STUDIO_W / 2 + 0.08;
    const studioWingGroup = new THREE.Group();
    hqGroup.add(studioWingGroup);
    yield;

    const studioPlinth = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(STUDIO_W + 0.4, 0.62, HQ_D + 0.7, 2, 0.08)),
      plinthMat
    );
    studioPlinth.position.set(STUDIO_X + 0.12, -0.34, 0);
    studioPlinth.receiveShadow = true;
    studioWingGroup.add(studioPlinth);
    yield;

    const studioStageFloorMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x121824,
        roughness: 0.44,
        metalness: 0.16,
      })
    );
    const studioFloor = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(STUDIO_W, 0.06, HQ_D)),
      studioStageFloorMat
    );
    studioFloor.position.set(STUDIO_X, -0.03, 0);
    studioFloor.receiveShadow = true;
    studioWingGroup.add(studioFloor);
    yield;

    const cyanStudioGlowMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        toneMapped: false,
      })
    );
    const studioFrontLed = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(STUDIO_W + 0.2, 0.045, 0.06)),
      cyanStudioGlowMat
    );
    studioFrontLed.position.set(STUDIO_X + 0.06, -0.05, HQ_D / 2 + 0.33);
    studioWingGroup.add(studioFrontLed);
    yield;

    // Studio North & East Architectural Walls + Front Cutaway Curb
    const studioBackWall = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(STUDIO_W + 0.35, 3.35, 0.24)),
      wallMat
    );
    studioBackWall.position.set(STUDIO_X + 0.05, 1.675, -HQ_D / 2);
    studioBackWall.receiveShadow = true;
    studioWingGroup.add(studioBackWall);
    yield;

    const studioBackCap = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(STUDIO_W + 0.4, 0.09, 0.32)),
      wallTrimMat
    );
    studioBackCap.position.set(STUDIO_X + 0.05, 3.38, -HQ_D / 2);
    studioWingGroup.add(studioBackCap);
    yield;

    // Studio East Exterior Wall with Open Campus Walkway Sliding Doorway (z = -0.9 .. +1.3)
    const studioEastBack = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.24, 2.85, 7.0)),
      wallMat
    );
    studioEastBack.position.set(STUDIO_X + STUDIO_W / 2, 1.425, -4.4);
    studioWingGroup.add(studioEastBack);
    yield;

    const studioEastFront = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.24, 0.72, 6.6)),
      wallMat
    );
    studioEastFront.position.set(STUDIO_X + STUDIO_W / 2, 0.36, 4.6);
    studioWingGroup.add(studioEastFront);
    yield;

    const studioEastDoorHeader = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.3, 0.24, 2.45)),
      wallTrimMat
    );
    studioEastDoorHeader.position.set(STUDIO_X + STUDIO_W / 2, 2.48, 0.2);
    studioWingGroup.add(studioEastDoorHeader);
    const studioEastDoorLed = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.06, 0.045, 2.05)),
      emeraldGlowMat
    );
    studioEastDoorLed.position.set(STUDIO_X + STUDIO_W / 2 + 0.14, 2.36, 0.2);
    studioWingGroup.add(studioEastDoorLed);
    yield;

    const studioFrontCurb = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(STUDIO_W + 0.24, 0.36, 0.22)),
      wallMat
    );
    studioFrontCurb.position.set(STUDIO_X, 0.18, HQ_D / 2);
    studioWingGroup.add(studioFrontCurb);
    yield;

    // MASSIVE MODERN LED STUDIO CANVAS SCREEN ("VELIKO PLATNO" — 6.6m wide × 2.85m tall!)
    const studioScreenPack = createStudioWallScreenTexture(langRef.current);
    const studioScreenTex = trackT(studioScreenPack.tex);
    const bigScreenFrame = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(6.85, 3.05, 0.18, 2, 0.04)),
      darkMetalMat
    );
    bigScreenFrame.position.set(STUDIO_X, 1.76, -HQ_D / 2 + 0.28);
    bigScreenFrame.castShadow = true;
    studioWingGroup.add(bigScreenFrame);
    yield;

    const bigScreenFace = new THREE.Mesh(
      trackG(new THREE.PlaneGeometry(6.55, 2.82)),
      trackM(
        new THREE.MeshBasicMaterial({
          map: studioScreenTex,
          toneMapped: false,
        })
      )
    );
    bigScreenFace.position.set(STUDIO_X, 1.76, -HQ_D / 2 + 0.38);
    studioWingGroup.add(bigScreenFace);
    yield;

    // Glowing overhead studio light gantry bar above the huge screen
    const screenTopLed = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(6.6, 0.055, 0.055)),
      emeraldGlowMat
    );
    screenTopLed.position.set(STUDIO_X, 3.22, -HQ_D / 2 + 0.42);
    studioWingGroup.add(screenTopLed);
    yield;

    // Illuminated Circular 3D Turntable Stage right in front of the huge screen
    const turntableX = STUDIO_X;
    const turntableZ = -1.15;
    const stageBase = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(2.38, 2.52, 0.14, 48)),
      darkMetalMat
    );
    stageBase.position.set(turntableX, 0.07, turntableZ);
    stageBase.receiveShadow = true;
    studioWingGroup.add(stageBase);
    yield;

    const stageDeck = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(2.12, 2.18, 0.12, 48)),
      warmWoodMat
    );
    stageDeck.position.set(turntableX, 0.18, turntableZ);
    stageDeck.receiveShadow = true;
    studioWingGroup.add(stageDeck);
    yield;

    const stageNeonRing = new THREE.Mesh(
      trackG(new THREE.TorusGeometry(2.26, 0.032, 10, 64)),
      cyanStudioGlowMat
    );
    stageNeonRing.rotation.x = Math.PI / 2;
    stageNeonRing.position.set(turntableX, 0.18, turntableZ);
    studioWingGroup.add(stageNeonRing);
    yield;

    // 6 Gently Orbiting Color Swatch Orbs over the 3D Studio Turntable
    const studioOrbsGroup = new THREE.Group();
    studioOrbsGroup.position.set(turntableX, 1.02, turntableZ);
    const orbGeom = trackG(new THREE.SphereGeometry(0.14, 14, 12));
    const orbPalette = [0x22c55e, 0x38bdf8, 0xf59e0b, 0x8b5cf6, 0xef4444, 0xf8fafc];
    orbPalette.forEach((hex, oi) => {
      const ang = (oi / orbPalette.length) * Math.PI * 2;
      const orb = new THREE.Mesh(
        orbGeom,
        trackM(new THREE.MeshBasicMaterial({ color: hex, toneMapped: false }))
      );
      orb.position.set(Math.cos(ang) * 1.48, Math.sin(oi * 1.3) * 0.16, Math.sin(ang) * 1.48);
      studioOrbsGroup.add(orb);
    });
    studioWingGroup.add(studioOrbsGroup);
    yield;

    // Live Showcase Robot Standing Proudly on the 3D Studio Turntable!
    const studioShowcaseRig = createRxVoxelRobot('scout', geomCache, 0.4, {
      disableBuiltInDesk: true,
      maxPopScale: 2.2,
      innerCoreMode: innerCoreModeRef.current,
    });
    studioShowcaseRig.root.position.set(turntableX, 0.24, turntableZ);
    studioShowcaseRig.root.rotation.y = -0.35;
    studioWingGroup.add(studioShowcaseRig.root);
    yield;

    // Dual Modern Studio Softbox Light Stands flanking the turntable
    const softboxStandGeom = trackG(new THREE.CylinderGeometry(0.028, 0.034, 2.15, 10));
    const softboxHeadGeom = trackG(new RoundedBoxGeometry(0.76, 0.56, 0.18, 2, 0.03));
    const softboxFaceGeom = trackG(new THREE.PlaneGeometry(0.66, 0.46));
    const softboxFaceMat = trackM(new THREE.MeshBasicMaterial({ color: 0xf8fafc, toneMapped: false }));
    for (const side of [-1, 1]) {
      const sb = new THREE.Group();
      sb.position.set(turntableX + side * 3.1, 0, turntableZ - 1.9);
      sb.rotation.y = side * -0.58;
      const baseRing = new THREE.Mesh(
        trackG(new THREE.CylinderGeometry(0.32, 0.36, 0.05, 14)),
        darkMetalMat
      );
      baseRing.position.y = 0.025;
      sb.add(baseRing);
      const pole = new THREE.Mesh(softboxStandGeom, wallTrimMat);
      pole.position.y = 1.08;
      sb.add(pole);
      const box = new THREE.Mesh(softboxHeadGeom, darkMetalMat);
      box.position.set(0, 2.18, 0);
      box.rotation.x = 0.25;
      sb.add(box);
      const face = new THREE.Mesh(softboxFaceGeom, softboxFaceMat);
      face.position.set(0, 2.16, 0.095);
      face.rotation.x = 0.25;
      sb.add(face);
      studioWingGroup.add(sb);
    }
    yield;

    // Modern Studio Director's Color & Settings Control Console (South side of studio wing)
    const consoleDesk = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(3.8, 0.76, 0.92, 2, 0.05)),
      walnutDarkMat
    );
    consoleDesk.position.set(STUDIO_X, 0.38, 4.35);
    consoleDesk.castShadow = true;
    consoleDesk.receiveShadow = true;
    studioWingGroup.add(consoleDesk);
    yield;

    const consoleStrip = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(3.55, 0.04, 0.05)),
      emeraldGlowMat
    );
    consoleStrip.position.set(STUDIO_X, 0.72, 4.82);
    studioWingGroup.add(consoleStrip);
    yield;

    // 3 angled studio control monitors on the console
    const cMonGeom = trackG(new THREE.BoxGeometry(0.86, 0.52, 0.04));
    for (const mx of [-1.05, 0, 1.05]) {
      const mon = new THREE.Mesh(cMonGeom, darkMetalMat);
      mon.position.set(STUDIO_X + mx, 1.04, 4.25);
      mon.rotation.y = -mx * 0.22;
      studioWingGroup.add(mon);
      const mGlow = new THREE.Mesh(
        trackG(new THREE.PlaneGeometry(0.78, 0.44)),
        mx === 0 ? emeraldGlowMat : cyanStudioGlowMat
      );
      mGlow.position.set(STUDIO_X + mx, 1.04, 4.225);
      mGlow.rotation.y = Math.PI - mx * 0.22;
      studioWingGroup.add(mGlow);
    }
    yield;

    // Clickable Studio Wing Hit Zone
    const studioHitBox = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(STUDIO_W - 0.3, 2.6, HQ_D - 0.6)),
      trackM(new THREE.MeshBasicMaterial({ visible: false }))
    );
    studioHitBox.position.set(STUDIO_X, 1.3, 0);
    studioHitBox.userData.isStudioWing = true;
    studioWingGroup.add(studioHitBox);
    yield;

    // =========================================================================
    // 1C. KORAK 5 — NORTH 3D EXPANSION CAMPUS DECK (PHASES 2–4 LIVE 3D MODULES)
    // =========================================================================
    const expansionDeck = buildHqExpansionDeck(
      HQ_W,
      HQ_D,
      {
        plinthMat,
        wallMat,
        wallTrimMat,
        darkMetalMat,
        brassMat,
        glassMat,
        emeraldGlowMat,
        warmBulbMat,
      },
      trackG,
      trackM,
      geomCache,
      innerCoreModeRef.current
    );
    hqGroup.add(expansionDeck.group);
    if (vasRef.current) {
      // stare ploščadi za pisarnami je zamenjalo dvorišče linije, zlati dron pa leti naprej
      let dron: THREE.Object3D = expansionDeck.droneHitBox;
      while (dron.parent && dron.parent !== expansionDeck.group) dron = dron.parent;
      hqGroup.add(dron);
      expansionDeck.group.visible = false;
    }
    yield;

    // 1D. KORAK 8C — LEFT WING, RIGHT WING (+ CARGO SHUTTLE) & VERTICAL SKY-DECK FLOORS
    const spatialWings = buildHqSpatialWings(
      HQ_W,
      HQ_D,
      {
        plinthMat,
        wallMat,
        wallTrimMat,
        darkMetalMat,
        brassMat,
        glassMat,
        emeraldGlowMat,
        warmBulbMat,
      },
      trackG,
      trackM,
      geomCache,
      innerCoreModeRef.current
    );
    hqGroup.add(spatialWings.group);
    if (vasRef.current) spatialWings.group.visible = false;
    triggerShuttleLaunchFnRef.current = spatialWings.triggerShuttleLaunch;
    yield;

    // 1E. RXHQ 2.0 — REALISTIC 3D RAXDEV TECH CITY SURROUNDINGS & 4 EXTERIOR CITY PLOTS
    const techCity = buildTechCitySurroundings(renderer.capabilities.getMaxAnisotropy());
    scene.add(techCity.root);
    const igraVasi = vasRef.current
      ? new Igra3D({ scene, camera, renderer, controls, techCity: techCity.root, hq: hqGroup }, vasRef.current.stanje, () => langRef.current)
      : null;
    if (igraVasi) {
      yield* igraVasi.zgradi();
      controls.addEventListener('start', () => igraVasi.ustavi());
      igraVasi.poglej('vas', null, true);
    }
    yield;

    // Glass & Charcoal Office Partitions
    const dividerWallGeom = trackG(new THREE.BoxGeometry(0.08, 1.75, 5.15));
    const dividerBaseGeom = trackG(new THREE.BoxGeometry(0.14, 0.22, 5.2));
    const dividerTopGeom = trackG(new THREE.BoxGeometry(0.12, 0.07, 5.2));
    for (const divX of [-3.68, 3.68]) {
      for (const divZ of [-5.15, 5.15]) {
        const glassPane = new THREE.Mesh(dividerWallGeom, glassMat);
        glassPane.position.set(divX, 1.05, divZ);
        hqGroup.add(glassPane);

        const baseRail = new THREE.Mesh(dividerBaseGeom, wallTrimMat);
        baseRail.position.set(divX, 0.11, divZ);
        hqGroup.add(baseRail);

        const topRail = new THREE.Mesh(dividerTopGeom, wallTrimMat);
        topRail.position.set(divX, 1.94, divZ);
        hqGroup.add(topRail);
      }
    }
    yield;

    // Hallway Glass Fronts with Wide Open Doorways
    const leftGlassGeom = trackG(new THREE.BoxGeometry(3.0, 1.45, 0.07));
    const rightGlassGeom = trackG(new THREE.BoxGeometry(1.75, 1.45, 0.07));
    const leftRailGeom = trackG(new THREE.BoxGeometry(3.04, 0.14, 0.12));
    const rightRailGeom = trackG(new THREE.BoxGeometry(1.79, 0.14, 0.12));
    const doorPostGeom = trackG(new THREE.BoxGeometry(0.11, 1.98, 0.11));
    yield;

    for (const id of AGENT_ORDER) {
      const spec = OFFICE_LAYOUTS[id];
      const fz = spec.doorZ;
      const leftCenterX = spec.officeCenterX - 2.05;
      const lp = new THREE.Mesh(leftGlassGeom, glassMat);
      lp.position.set(leftCenterX, 0.9, fz);
      hqGroup.add(lp);

      const lr = new THREE.Mesh(leftRailGeom, wallTrimMat);
      lr.position.set(leftCenterX, 0.08, fz);
      hqGroup.add(lr);

      const rightCenterX = spec.officeCenterX + 2.68;
      const rp = new THREE.Mesh(rightGlassGeom, glassMat);
      rp.position.set(rightCenterX, 0.9, fz);
      hqGroup.add(rp);

      const rr = new THREE.Mesh(rightRailGeom, wallTrimMat);
      rr.position.set(rightCenterX, 0.08, fz);
      hqGroup.add(rr);

      for (const px of [spec.doorX - 1.1, spec.doorX + 1.1]) {
        const post = new THREE.Mesh(doorPostGeom, darkMetalMat);
        post.position.set(px, 0.99, fz);
        hqGroup.add(post);
      }
    }
    yield;

    // =========================================================================
    // 2. RICH COZY COFFEE LOUNGE (Espresso Bar + Pastry Case + Stools + Sofas)
    // =========================================================================
    const coffeeLounge = new THREE.Group();
    hqGroup.add(coffeeLounge);
    yield;

    const marbleMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xeae4da,
        roughness: 0.24,
        metalness: 0.05,
      })
    );
    const stainlessMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.22,
        metalness: 0.85,
      })
    );
    const sofaFabricMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const plantPotMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xb86646,
        roughness: 0.65,
        metalness: 0.04,
      })
    );
    const leafMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x2d7a53,
        roughness: 0.58,
        metalness: 0.02,
      })
    );
    const pastryMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xd9914b,
        roughness: 0.65,
        metalness: 0.02,
      })
    );
    yield;

    // Warm Cafe Area Rug anchoring the Espresso Island
    const cafeRug = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(4.8, 0.016, 2.9, 1, 0.01)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x2a241f, roughness: 0.94, metalness: 0.01 }))
    );
    cafeRug.position.set(0, 0.01, 0);
    cafeRug.receiveShadow = true;
    coffeeLounge.add(cafeRug);
    yield;

    // Walnut & Marble Espresso Counter
    const counterBase = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(3.4, 0.82, 1.08, 2, 0.04)),
      warmWoodMat
    );
    counterBase.position.set(0, 0.41, 0);
    counterBase.castShadow = true;
    counterBase.receiveShadow = true;
    coffeeLounge.add(counterBase);
    yield;

    const counterTop = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(3.54, 0.07, 1.22, 2, 0.02)),
      marbleMat
    );
    counterTop.position.set(0, 0.85, 0);
    counterTop.castShadow = true;
    counterTop.receiveShadow = true;
    coffeeLounge.add(counterTop);
    yield;

    const kickPlate = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(3.44, 0.09, 1.1)),
      brassMat
    );
    kickPlate.position.set(0, 0.05, 0);
    coffeeLounge.add(kickPlate);
    yield;

    // Dual-Group Espresso Machine + Coffee Grinder
    const espressoBody = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(0.92, 0.48, 0.46, 2, 0.04)),
      stainlessMat
    );
    espressoBody.position.set(-0.62, 1.12, 0);
    espressoBody.castShadow = true;
    coffeeLounge.add(espressoBody);
    yield;

    const espressoTop = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(0.84, 0.06, 0.38, 2, 0.01)),
      darkMetalMat
    );
    espressoTop.position.set(-0.62, 1.38, 0);
    coffeeLounge.add(espressoTop);
    yield;

    const espressoLed = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.28, 0.025, 0.02)),
      emeraldGlowMat
    );
    espressoLed.position.set(-0.62, 1.24, 0.235);
    coffeeLounge.add(espressoLed);
    yield;

    // Coffee Bean Grinder beside espresso machine
    const grinderBase = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.11, 0.13, 0.3, 14)),
      darkMetalMat
    );
    grinderBase.position.set(0.05, 1.03, -0.06);
    coffeeLounge.add(grinderBase);
    const grinderHopper = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.12, 0.06, 0.2, 14)),
      glassMat
    );
    grinderHopper.position.set(0.05, 1.28, -0.06);
    coffeeLounge.add(grinderHopper);
    yield;

    // Glass Pastry Cloche Dome with Golden Croissants!
    const pastryPlate = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 18)),
      marbleMat
    );
    pastryPlate.position.set(1.12, 0.9, 0.04);
    coffeeLounge.add(pastryPlate);
    yield;

    const pastryGeom = trackG(new THREE.TorusGeometry(0.065, 0.032, 8, 12, Math.PI * 1.4));
    [
      [1.04, 0.94, 0.08],
      [1.2, 0.94, 0.02],
      [1.1, 0.95, -0.06],
    ].forEach(([px, py, pz], idx) => {
      const croissant = new THREE.Mesh(pastryGeom, pastryMat);
      croissant.position.set(px, py, pz);
      croissant.rotation.x = Math.PI / 2;
      croissant.rotation.z = idx * 1.4;
      coffeeLounge.add(croissant);
    });
    yield;

    const pastryDome = new THREE.Mesh(
      trackG(new THREE.SphereGeometry(0.26, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
      glassMat
    );
    pastryDome.position.set(1.12, 0.91, 0.04);
    coffeeLounge.add(pastryDome);
    yield;

    // Stacked white porcelain cups
    const miniCupGeom = trackG(new THREE.CylinderGeometry(0.065, 0.052, 0.11, 14));
    [
      [0.44, 0.94, -0.18],
      [0.58, 0.94, 0.14],
      [0.72, 0.94, -0.1],
      [0.52, 1.05, -0.14],
    ].forEach(([cx, cy, cz]) => {
      const cup = new THREE.Mesh(miniCupGeom, marbleMat);
      cup.position.set(cx, cy, cz);
      coffeeLounge.add(cup);
    });
    yield;

    // Bar Stools tucked cleanly on the East & West ends of the Coffee Counter
    const stoolSeatGeom = trackG(new THREE.CylinderGeometry(0.2, 0.19, 0.06, 16));
    const stoolLegGeom = trackG(new THREE.CylinderGeometry(0.028, 0.036, 0.56, 10));
    const stoolRingGeom = trackG(new THREE.TorusGeometry(0.14, 0.014, 8, 16));
    for (const sx of [-2.02, 2.02]) {
      for (const sz of [-0.32, 0.32]) {
        const stool = new THREE.Group();
        stool.position.set(sx, 0, sz);
        const sLeg = new THREE.Mesh(stoolLegGeom, brassMat);
        sLeg.position.y = 0.28;
        stool.add(sLeg);
        const sSeat = new THREE.Mesh(stoolSeatGeom, walnutDarkMat);
        sSeat.position.y = 0.58;
        stool.add(sSeat);
        const sRing = new THREE.Mesh(stoolRingGeom, darkMetalMat);
        sRing.rotation.x = Math.PI / 2;
        sRing.position.y = 0.2;
        stool.add(sRing);
        coffeeLounge.add(stool);
      }
    }
    yield;

    // Espresso Steam Wisps
    const espressoSteamSprites: THREE.Mesh[] = [];
    const espressoSteamMats: THREE.MeshBasicMaterial[] = [];
    const cafeSteamGeom = trackG(new THREE.PlaneGeometry(0.26, 0.26));
    for (let i = 0; i < 3; i++) {
      const sm = trackM(
        new THREE.MeshBasicMaterial({
          map: modernShared.steamTex,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const sp = new THREE.Mesh(cafeSteamGeom, sm);
      sp.position.set(-0.62, 1.48, 0);
      coffeeLounge.add(sp);
      espressoSteamSprites.push(sp);
      espressoSteamMats.push(sm);
    }
    yield;

    // Two Cozy Mid-Century Lounge Clusters (Sofa + Cushions + Coffee Table + Books + Mugs)
    const sofaSeatGeom = trackG(new RoundedBoxGeometry(2.1, 0.36, 0.86, 2, 0.08));
    const sofaBackGeom = trackG(new RoundedBoxGeometry(2.1, 0.56, 0.22, 2, 0.07));
    const sofaArmGeom = trackG(new RoundedBoxGeometry(0.2, 0.46, 0.86, 2, 0.06));
    const cushionGeom = trackG(new RoundedBoxGeometry(0.38, 0.34, 0.14, 2, 0.05));
    const tableTopGeom = trackG(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 20));
    const tableLegGeom = trackG(new THREE.CylinderGeometry(0.05, 0.08, 0.36, 12));
    const magGeom = trackG(new THREE.BoxGeometry(0.28, 0.025, 0.2));
    yield;

    for (const side of [-1, 1]) {
      const lx = side * 6.55;
      const sofaGroup = new THREE.Group();
      sofaGroup.position.set(lx, 0, 0);

      const seat = new THREE.Mesh(sofaSeatGeom, sofaFabricMat);
      seat.position.set(0, 0.24, 0);
      seat.castShadow = true;
      sofaGroup.add(seat);

      const back = new THREE.Mesh(sofaBackGeom, sofaFabricMat);
      back.position.set(0, 0.54, -0.34);
      sofaGroup.add(back);

      for (const ax of [-0.96, 0.96]) {
        const arm = new THREE.Mesh(sofaArmGeom, sofaFabricMat);
        arm.position.set(ax, 0.38, 0);
        sofaGroup.add(arm);
      }

      // Cozy accent pillows on sofa
      const pillow1 = new THREE.Mesh(cushionGeom, creamFabricMat);
      pillow1.position.set(-0.62, 0.52, -0.16);
      pillow1.rotation.set(-0.2, 0.18, 0.08);
      sofaGroup.add(pillow1);

      const pillow2 = new THREE.Mesh(cushionGeom, bookColors[side < 0 ? 0 : 3]);
      pillow2.position.set(0.64, 0.52, -0.16);
      pillow2.rotation.set(-0.22, -0.2, -0.06);
      sofaGroup.add(pillow2);

      // Low walnut coffee table + magazines + ceramic mug
      const tx = side * -1.85;
      const cTableTop = new THREE.Mesh(tableTopGeom, warmWoodMat);
      cTableTop.position.set(tx, 0.38, 0.08);
      sofaGroup.add(cTableTop);

      const cTableLeg = new THREE.Mesh(tableLegGeom, darkMetalMat);
      cTableLeg.position.set(tx, 0.18, 0.08);
      sofaGroup.add(cTableLeg);

      const mag = new THREE.Mesh(magGeom, bookColors[side < 0 ? 2 : 1]);
      mag.position.set(tx - 0.12, 0.42, 0.04);
      mag.rotation.y = 0.25;
      sofaGroup.add(mag);

      const tableCup = new THREE.Mesh(miniCupGeom, marbleMat);
      tableCup.position.set(tx + 0.18, 0.46, 0.15);
      sofaGroup.add(tableCup);

      coffeeLounge.add(sofaGroup);
    }
    yield;

    // Shared Furniture Helpers (Plants, Bookshelves, Credenzas, Floor Lamps — reused across all 6 offices!)
    const potGeom = trackG(new THREE.CylinderGeometry(0.26, 0.19, 0.42, 12));
    const foliageGeom = trackG(new THREE.DodecahedronGeometry(0.32, 0));
    const addPlant = (x: number, z: number, scale = 1.0) => {
      const p = new THREE.Group();
      p.position.set(x, 0, z);
      p.scale.setScalar(scale);
      const pot = new THREE.Mesh(potGeom, plantPotMat);
      pot.position.y = 0.21;
      pot.castShadow = true;
      p.add(pot);

      const f1 = new THREE.Mesh(foliageGeom, leafMat);
      f1.position.set(0, 0.62, 0);
      f1.scale.set(1.0, 1.15, 1.0);
      p.add(f1);

      const f2 = new THREE.Mesh(foliageGeom, leafMat);
      f2.position.set(0.18, 0.78, 0.12);
      f2.scale.set(0.72, 0.78, 0.72);
      p.add(f2);

      const f3 = new THREE.Mesh(foliageGeom, leafMat);
      f3.position.set(-0.16, 0.74, -0.1);
      f3.scale.set(0.68, 0.72, 0.68);
      p.add(f3);
      hqGroup.add(p);
    };
    yield;

    const shelfFrameGeom = trackG(new RoundedBoxGeometry(1.18, 1.56, 0.36, 1, 0.02));
    const shelfBoardGeom = trackG(new THREE.BoxGeometry(1.08, 0.04, 0.32));
    const bookGeom = trackG(new THREE.BoxGeometry(0.08, 0.26, 0.2));
    const addBookshelf = (
      x: number,
      z: number,
      rotY = 0,
      seed = 0,
      woodOverride?: THREE.MeshStandardMaterial
    ) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const frame = new THREE.Mesh(shelfFrameGeom, darkMetalMat);
      frame.position.y = 0.78;
      frame.castShadow = true;
      g.add(frame);

      [0.36, 0.82, 1.28].forEach((sy, sIdx) => {
        const board = new THREE.Mesh(shelfBoardGeom, woodOverride ?? warmWoodMat);
        board.position.set(0, sy, 0.02);
        g.add(board);

        // Colorful upright books & binders on each shelf
        for (let b = 0; b < 5; b++) {
          const bk = new THREE.Mesh(bookGeom, bookColors[(seed + sIdx * 2 + b) % bookColors.length]);
          bk.position.set(-0.38 + b * 0.14, sy + 0.15, 0.04);
          bk.rotation.z = b === 4 ? -0.18 : 0;
          g.add(bk);
        }
      });
      hqGroup.add(g);
    };
    yield;

    const credenzaBodyGeom = trackG(new RoundedBoxGeometry(1.48, 0.54, 0.42, 2, 0.03));
    const credenzaLegGeom = trackG(new THREE.CylinderGeometry(0.02, 0.015, 0.16, 8));
    const credenzaHandleGeom = trackG(new THREE.BoxGeometry(0.18, 0.022, 0.03));
    const addCredenza = (
      x: number,
      z: number,
      rotY = 0,
      walnutOverride?: THREE.MeshStandardMaterial,
      creamOverride?: THREE.MeshStandardMaterial
    ) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const body = new THREE.Mesh(credenzaBodyGeom, walnutOverride ?? walnutDarkMat);
      body.position.y = 0.42;
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);

      for (const lx of [-0.62, 0.62]) {
        for (const lz of [-0.14, 0.14]) {
          const leg = new THREE.Mesh(credenzaLegGeom, darkMetalMat);
          leg.position.set(lx, 0.08, lz);
          g.add(leg);
        }
      }
      for (const hx of [-0.36, 0.36]) {
        const handle = new THREE.Mesh(credenzaHandleGeom, brassMat);
        handle.position.set(hx, 0.46, 0.22);
        g.add(handle);
      }
      // Small decorative tabletop item (stack of design books + ceramic cup)
      const topBook = new THREE.Mesh(magGeom, creamOverride ?? creamFabricMat);
      topBook.position.set(-0.32, 0.705, 0);
      topBook.rotation.y = 0.12;
      g.add(topBook);
      const topCup = new THREE.Mesh(miniCupGeom, marbleMat);
      topCup.position.set(0.36, 0.745, 0.04);
      g.add(topCup);
      hqGroup.add(g);
    };
    yield;

    const lampBaseGeom = trackG(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 16));
    const lampPoleGeom = trackG(new THREE.CylinderGeometry(0.022, 0.026, 1.62, 10));
    const lampShadeGeom = trackG(new THREE.CylinderGeometry(0.16, 0.24, 0.28, 16, 1, true));
    const lampBulbGeom = trackG(new THREE.SphereGeometry(0.08, 10, 8));
    const addFloorLamp = (x: number, z: number, initiallyLit: boolean) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const base = new THREE.Mesh(lampBaseGeom, brassMat);
      base.position.y = 0.02;
      g.add(base);
      const pole = new THREE.Mesh(lampPoleGeom, darkMetalMat);
      pole.position.y = 0.83;
      g.add(pole);
      const shadeMat = trackM(
        new THREE.MeshStandardMaterial({
          color: initiallyLit ? 0xf1ebe1 : 0x242c3a,
          roughness: 0.9,
          metalness: 0.02,
          side: THREE.DoubleSide,
        })
      );
      const shade = new THREE.Mesh(lampShadeGeom, shadeMat);
      shade.position.y = 1.62;
      g.add(shade);
      const bulbMat = trackM(
        new THREE.MeshBasicMaterial({
          color: initiallyLit ? 0xfff2cf : 0x161c28,
          toneMapped: false,
        })
      );
      const bulb = new THREE.Mesh(lampBulbGeom, bulbMat);
      bulb.position.y = 1.56;
      g.add(bulb);
      hqGroup.add(g);
      return { bulbMat, shadeMat };
    };
    yield;

    const trashGeom = trackG(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 12));
    const poufGeom = trackG(new THREE.CylinderGeometry(0.28, 0.26, 0.34, 16));
    yield;

    // Shared Modern 2-Seater Office Couch & Dark Room Overlay Geometries (60 FPS!)
    const officeCouchBaseGeom = trackG(new RoundedBoxGeometry(1.56, 0.14, 0.78, 2, 0.03));
    const officeCouchSeatGeom = trackG(new RoundedBoxGeometry(1.32, 0.16, 0.68, 2, 0.06));
    const officeCouchBackGeom = trackG(new RoundedBoxGeometry(1.52, 0.48, 0.18, 2, 0.06));
    const officeCouchArmGeom = trackG(new RoundedBoxGeometry(0.16, 0.38, 0.76, 2, 0.05));
    const officeCouchLegGeom = trackG(new THREE.CylinderGeometry(0.024, 0.018, 0.14, 8));
    const officeCouchPillowGeom = trackG(new RoundedBoxGeometry(0.32, 0.28, 0.12, 2, 0.05));
    const officeDarkFloorGeom = trackG(new THREE.PlaneGeometry(6.84, 4.84));
    const officeDarkVeilGeom = trackG(new THREE.BoxGeometry(6.88, 2.52, 4.86));
    const zzzSpriteGeom = trackG(new THREE.PlaneGeometry(0.28, 0.28));
    const zzzTex = trackT(createZzzSpriteTexture());
    const officeCouchMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0x303b4d,
        roughness: 0.9,
        metalness: 0.03,
      })
    );
    yield;

    // Place Hallway & Corner Greenery
    addPlant(-10.15, -1.05, 1.15);
    addPlant(10.15, -1.05, 1.15);
    addPlant(-10.15, 1.05, 1.05);
    addPlant(10.15, 1.05, 1.05);
    addPlant(-4.25, -7.1, 0.94);
    addPlant(3.0, -7.1, 0.94);
    addPlant(10.35, -7.1, 0.94);
    addPlant(-4.25, 7.05, 0.9);
    addPlant(3.0, 7.05, 0.9);
    addPlant(10.35, 7.05, 0.9);
    yield;

    // =========================================================================
    // 3. SIX RICHLY FURNISHED AGENT OFFICES + SIGNATURE ROLE PROPS + RX ASTRO
    // =========================================================================
    const hitTargets: THREE.Object3D[] = [];
    const offices = new Map<AgentId, OfficeRuntime>();
    const animatedProps: Array<{ id: AgentId; fn: (t: number) => void }> = [];
    yield;

    const rugGeom = trackG(new RoundedBoxGeometry(5.85, 0.025, 4.1, 1, 0.01));
    const selRingGeom = trackG(new THREE.RingGeometry(0.9, 1.12, 32));
    const officeHitGeom = trackG(new THREE.BoxGeometry(6.6, 0.4, 4.8));
    const invisibleHitMat = trackM(new THREE.MeshBasicMaterial({ visible: false }));
    const chairSeatGeom = trackG(new RoundedBoxGeometry(0.56, 0.08, 0.52, 1, 0.03));
    const chairBackGeom = trackG(new RoundedBoxGeometry(0.54, 0.52, 0.08, 1, 0.03));
    const chairBaseGeom = trackG(new THREE.CylinderGeometry(0.24, 0.28, 0.38, 10));
    const beaconGeom = trackG(new THREE.OctahedronGeometry(0.22, 0));
    const boardFrameGeom = trackG(new THREE.BoxGeometry(2.35, 1.32, 0.06));
    const boardFaceGeom = trackG(new THREE.PlaneGeometry(2.22, 1.2));
    yield;

    // North Office Signature Data TVs — seated cleanly on sleek stands above each office credenza
    // so all 3 North Sliding Glass Doors & panoramic Campus views stay 100% unobstructed!
    const wallBoardFaceMats = new Map<AgentId, THREE.MeshBasicMaterial>();
    const tvStandNeckGeom = trackG(new THREE.BoxGeometry(0.14, 0.24, 0.06));
    const tvStandBaseGeom = trackG(new THREE.BoxGeometry(0.62, 0.035, 0.2));
    const wallBoardConfigs: Array<{
      id: AgentId;
      x: number;
      title: string;
      hex: string;
      mode: 'radar' | 'studio' | 'deals';
    }> = [
      { id: 'manager', x: OFFICE_LAYOUTS.manager.officeCenterX - 1.85, title: 'BANKIR · RXDEV6', hex: '#f1b63a', mode: 'radar' },
      { id: 'sparky', x: OFFICE_LAYOUTS.sparky.officeCenterX - 1.85, title: 'ANALITIK · RXDEV5', hex: '#a468f5', mode: 'studio' },
      { id: 'closer', x: OFFICE_LAYOUTS.closer.officeCenterX - 1.85, title: 'KREATIVC · RXDEV4', hex: '#ff7f3f', mode: 'deals' },
    ];
    wallBoardConfigs.forEach((wb) => {
      const bScale = 0.74;
      const bTex = trackT(createWallBoardTexture(wb.title, wb.hex, wb.mode));
      const boardG = new THREE.Group();
      boardG.position.set(wb.x, 1.32, -7.36);

      const screenGroup = new THREE.Group();
      screenGroup.scale.setScalar(bScale);
      const frame = new THREE.Mesh(boardFrameGeom, darkMetalMat);
      screenGroup.add(frame);
      const faceMat = trackM(
        new THREE.MeshBasicMaterial({
          map: bTex,
          color: agentsRef.current[wb.id]?.unlocked ? 0xffffff : 0x1a2233,
          toneMapped: false,
        })
      );
      wallBoardFaceMats.set(wb.id, faceMat);
      const face = new THREE.Mesh(boardFaceGeom, faceMat);
      face.position.z = 0.035;
      screenGroup.add(face);
      boardG.add(screenGroup);

      // Sleek minimalist dark-metal pedestal stand resting right on top of the credenza (y = 0.70)
      const standNeck = new THREE.Mesh(tvStandNeckGeom, darkMetalMat);
      standNeck.position.set(0, -0.5, -0.02);
      boardG.add(standNeck);
      const standBase = new THREE.Mesh(tvStandBaseGeom, darkMetalMat);
      standBase.position.set(0, -0.605, 0.02);
      boardG.add(standBase);

      hqGroup.add(boardG);
    });
    yield;

    for (const [idx, id] of AGENT_ORDER.entries()) {
      const spec = OFFICE_LAYOUTS[id];
      const styleCfg = ROLE_STYLE_CONFIGS[id];
      const initialAgent = agentsRef.current[id];
      const isNorth = spec.wing === 'north';
      const sigGlowMats: Array<{ mat: THREE.MeshBasicMaterial; activeHex: number; darkHex: number }> = [];
      const dimmableMats: Array<{ mat: THREE.MeshStandardMaterial; litColor: THREE.Color; darkColor: THREE.Color }> = [];
      const registerDimmable = (mat: THREE.MeshStandardMaterial, darkScale = 0.22) => {
        const litColor = mat.color.clone();
        const darkColor = litColor.clone().multiplyScalar(darkScale).lerp(new THREE.Color(0x080d18), 0.35);
        if (!initialAgent.unlocked) mat.color.copy(darkColor);
        dimmableMats.push({ mat, litColor, darkColor });
        return mat;
      };
      yield;

      // Per-office furniture material clones so locked rooms genuinely darken to twilight without flat smoke boxes!
      const roomWalnutMat = registerDimmable(trackM(walnutDarkMat.clone()), 0.22);
      const roomWarmWoodMat = registerDimmable(trackM(warmWoodMat.clone()), 0.22);
      const roomCouchFabricMat = registerDimmable(trackM(officeCouchMat.clone()), 0.26);
      const roomCreamMat = registerDimmable(trackM(creamFabricMat.clone()), 0.22);
      const roomChairFabricMat = registerDimmable(trackM(sofaFabricMat.clone()), 0.26);
      const roomPoufMat = registerDimmable(trackM(bookColors[idx % bookColors.length].clone()), 0.22);
      yield;

      const officeGroup = new THREE.Group();
      hqGroup.add(officeGroup);
      yield;

      // Cozy woven rug filling the office warmly (dims dark when office is locked!)
      const rugUnlockedColor = new THREE.Color(styleCfg.gColor).lerp(new THREE.Color(0x1f2633), 0.72);
      const rugLockedColor = new THREE.Color(0x090d16);
      const rugMat = trackM(
        new THREE.MeshStandardMaterial({
          color: initialAgent.unlocked ? rugUnlockedColor.clone() : rugLockedColor.clone(),
          roughness: 0.92,
          metalness: 0.02,
        })
      );
      const rug = new THREE.Mesh(rugGeom, rugMat);
      rug.position.set(spec.officeCenterX, 0.014, spec.officeCenterZ);
      rug.receiveShadow = true;
      officeGroup.add(rug);
      yield;

      // Permanent Realistic Modern Walnut Workstation
      const workstation = createModernWorkstationProp(
        styleCfg.gColor,
        styleCfg.lColor,
        id,
        modernShared
      );
      workstation.group.visible = true;
      workstation.group.position.set(spec.deskX, 0, spec.deskZ);
      workstation.group.rotation.y = spec.deskYaw;
      officeGroup.add(workstation.group);
      sceneGeoms.push(...workstation.geometries);
      sceneMats.push(...workstation.materials);
      sceneTexs.push(...workstation.textures);
      workstation.materials.forEach((m) => {
        if (m !== workstation.screenMat && m instanceof THREE.MeshStandardMaterial) {
          registerDimmable(m, 0.24);
        }
      });
      yield;

      // Minimalist Executive Swivel Chair behind desk
      const chairGroup = new THREE.Group();
      chairGroup.position.set(
        spec.deskX - Math.sin(spec.deskYaw) * 0.62,
        0,
        spec.deskZ - Math.cos(spec.deskYaw) * 0.62
      );
      chairGroup.rotation.y = spec.deskYaw;
      const cBase = new THREE.Mesh(chairBaseGeom, darkMetalMat);
      cBase.position.y = 0.19;
      chairGroup.add(cBase);
      const cSeat = new THREE.Mesh(chairSeatGeom, roomChairFabricMat);
      cSeat.position.y = 0.4;
      chairGroup.add(cSeat);
      const cBack = new THREE.Mesh(chairBackGeom, roomChairFabricMat);
      cBack.position.set(0, 0.68, -0.22);
      chairGroup.add(cBack);
      officeGroup.add(chairGroup);
      yield;

      // Standard Cozy Room Furnishings (Credenza, Bookshelf, Warm Floor Lamp, Waste Basket, Visitor Pouf)
      // In North offices, keep the entire walk-through lane (cx - 0.45 .. cx + 2.15) 100% clear for the Campus Sliding Door!
      const backZ = isNorth ? -7.25 : 7.15;
      const frontCornerZ = isNorth ? -3.25 : 3.25;
      const { bulbMat: lampBulbMat, shadeMat: lampShadeMat } = addFloorLamp(
        isNorth ? spec.officeCenterX - 3.15 : spec.officeCenterX - 3.05,
        backZ,
        initialAgent.unlocked
      );
      addCredenza(
        isNorth ? spec.officeCenterX - 1.85 : spec.officeCenterX + 1.35,
        backZ,
        isNorth ? 0 : Math.PI,
        roomWalnutMat,
        roomCreamMat
      );
      addBookshelf(
        isNorth ? spec.officeCenterX - 3.25 : spec.officeCenterX - 3.15,
        spec.officeCenterZ + (isNorth ? 0.55 : -0.55),
        Math.PI / 2,
        idx,
        roomWarmWoodMat
      );
      yield;

      // Modern 2-Seater Office Lounge Couch (locked robots rest peacefully here until unlocked!)
      // In North offices, tucked cleanly against the right partition wall so the Campus Doorway is wide open!
      const couchX = isNorth ? spec.officeCenterX + 2.82 : spec.officeCenterX + 1.12;
      const couchZ = isNorth ? -5.15 : spec.officeCenterZ + 0.25;
      const couchYaw = isNorth ? -Math.PI / 2 : -0.34;
      const couchGroup = new THREE.Group();
      couchGroup.position.set(couchX, 0, couchZ);
      couchGroup.rotation.y = couchYaw;
      yield;

      const cFrame = new THREE.Mesh(officeCouchBaseGeom, roomWalnutMat);
      cFrame.position.set(0, 0.17, 0);
      cFrame.castShadow = true;
      cFrame.receiveShadow = true;
      couchGroup.add(cFrame);
      yield;

      for (const lx of [-0.66, 0.66]) {
        for (const lz of [-0.28, 0.28]) {
          const leg = new THREE.Mesh(officeCouchLegGeom, roomWalnutMat);
          leg.position.set(lx, 0.07, lz);
          couchGroup.add(leg);
        }
      }
      yield;

      const cSeatMesh = new THREE.Mesh(officeCouchSeatGeom, roomCouchFabricMat);
      cSeatMesh.position.set(0, 0.30, 0.03);
      cSeatMesh.castShadow = true;
      cSeatMesh.receiveShadow = true;
      couchGroup.add(cSeatMesh);
      yield;

      const cBackMesh = new THREE.Mesh(officeCouchBackGeom, roomCouchFabricMat);
      cBackMesh.position.set(0, 0.52, -0.30);
      cBackMesh.castShadow = true;
      couchGroup.add(cBackMesh);
      yield;

      for (const ax of [-0.70, 0.70]) {
        const arm = new THREE.Mesh(officeCouchArmGeom, roomCouchFabricMat);
        arm.position.set(ax, 0.42, 0);
        arm.castShadow = true;
        couchGroup.add(arm);
      }
      yield;

      const rolePillowMat = registerDimmable(
        trackM(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(styleCfg.gColor).lerp(new THREE.Color(0x1f2937), 0.35),
            roughness: 0.88,
            metalness: 0.02,
          })
        ),
        0.26
      );
      const pillowLeft = new THREE.Mesh(officeCouchPillowGeom, rolePillowMat);
      pillowLeft.position.set(-0.46, 0.48, -0.14);
      pillowLeft.rotation.set(-0.22, 0.24, 0.1);
      couchGroup.add(pillowLeft);
      yield;

      const pillowRight = new THREE.Mesh(officeCouchPillowGeom, roomCreamMat);
      pillowRight.position.set(0.48, 0.47, -0.14);
      pillowRight.rotation.set(-0.18, -0.26, -0.08);
      couchGroup.add(pillowRight);
      yield;

      officeGroup.add(couchGroup);
      yield;

      // Seat world anchor where the locked robot reclines comfortably
      const couchSeatX = couchX + Math.sin(couchYaw) * 0.06;
      const couchSeatZ = couchZ + Math.cos(couchYaw) * 0.06;
      yield;

      // Floating Sleepy Zzz Sprites above the couch (visible only while robot is resting/locked)
      const zzzGroup = new THREE.Group();
      zzzGroup.position.set(couchSeatX, 1.18, couchSeatZ);
      zzzGroup.visible = !initialAgent.unlocked;
      const zzzSprites: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; offset: number }> = [];
      for (let zi = 0; zi < 3; zi++) {
        const zm = trackM(
          new THREE.MeshBasicMaterial({
            map: zzzTex,
            color: 0x93c5fd,
            transparent: true,
            opacity: 0.0,
            depthWrite: false,
            side: THREE.DoubleSide,
            toneMapped: false,
          })
        );
        const zMesh = new THREE.Mesh(zzzSpriteGeom, zm);
        zMesh.renderOrder = 6;
        zzzGroup.add(zMesh);
        zzzSprites.push({ mesh: zMesh, mat: zm, offset: zi * 0.33 });
      }
      hqGroup.add(zzzGroup);
      yield;

      // Small waste bin beside desk + cozy visitor pouf in front-right lounge corner
      const trash = new THREE.Mesh(trashGeom, darkMetalMat);
      trash.position.set(spec.deskX - 0.65, 0.14, spec.deskZ + 0.72);
      officeGroup.add(trash);
      yield;

      const pouf = new THREE.Mesh(poufGeom, roomPoufMat);
      pouf.position.set(
        isNorth ? spec.officeCenterX - 2.65 : spec.officeCenterX + 2.68,
        0.17,
        frontCornerZ
      );
      pouf.castShadow = true;
      officeGroup.add(pouf);
      yield;

      // UNIQUE SIGNATURE ROLE PROPS (tucked cleanly in back-right corner with generous doorway & couch clearance)
      const sigX = isNorth ? spec.officeCenterX + 2.88 : spec.officeCenterX + 2.68;
      const sigZ = isNorth ? -7.12 : 5.68;
      yield;

      if (id === 'scout') {
        // Sleek Server / Analytics Rack Tower with pulsing green telemetry bars
        const rack = new THREE.Mesh(
          trackG(new RoundedBoxGeometry(0.68, 1.52, 0.56, 2, 0.03)),
          darkMetalMat
        );
        rack.position.set(sigX, 0.76, sigZ);
        rack.castShadow = true;
        officeGroup.add(rack);
        const ledBarMat = trackM(
          new THREE.MeshBasicMaterial({
            color: initialAgent.unlocked ? 0x4ade80 : 0x162226,
            toneMapped: false,
          })
        );
        sigGlowMats.push({ mat: ledBarMat, activeHex: 0x4ade80, darkHex: 0x162226 });
        const barGeom = trackG(new THREE.BoxGeometry(0.42, 0.04, 0.03));
        [0.45, 0.72, 0.99, 1.26].forEach((ly, li) => {
          const bar = new THREE.Mesh(barGeom, ledBarMat);
          bar.position.set(sigX, ly, sigZ + 0.285);
          officeGroup.add(bar);
          animatedProps.push({
            id,
            fn: (t) => {
              bar.scale.x = 0.55 + Math.abs(Math.sin(t * 2.2 + li * 1.1)) * 0.45;
            },
          });
        });
      } else if (id === 'creator') {
        // Modern Wooden Artist / UI Blueprint Easel with Colorful Canvas
        const easelG = new THREE.Group();
        easelG.position.set(sigX, 0, sigZ);
        easelG.rotation.y = -0.52;
        const eLegGeom = trackG(new THREE.CylinderGeometry(0.022, 0.025, 1.55, 8));
        [
          [-0.28, 0.14, 0.12],
          [0.28, 0.14, -0.12],
          [0, -0.28, 0],
        ].forEach(([lx, lz, rz]) => {
          const el = new THREE.Mesh(eLegGeom, warmWoodMat);
          el.position.set(lx, 0.74, lz);
          el.rotation.z = rz;
          el.rotation.x = lz < 0 ? 0.24 : -0.1;
          easelG.add(el);
        });
        const artBoard = new THREE.Mesh(
          trackG(new RoundedBoxGeometry(0.95, 0.68, 0.04, 1, 0.01)),
          creamFabricMat
        );
        artBoard.position.set(0, 1.05, 0.08);
        artBoard.rotation.x = -0.14;
        easelG.add(artBoard);
        const artAccent = new THREE.Mesh(
          trackG(new THREE.BoxGeometry(0.76, 0.46, 0.02)),
          bookColors[1]
        );
        artAccent.position.set(0, 1.05, 0.105);
        artAccent.rotation.x = -0.14;
        easelG.add(artAccent);
        officeGroup.add(easelG);
      } else if (id === 'closer') {
        // Glass Trophy Pedestal with Spinning Golden RX Coin + Brass Dispatch Tube
        const ped = new THREE.Mesh(
          trackG(new RoundedBoxGeometry(0.56, 0.92, 0.56, 2, 0.02)),
          darkMetalMat
        );
        ped.position.set(sigX, 0.46, sigZ);
        officeGroup.add(ped);
        const caseGlass = new THREE.Mesh(
          trackG(new THREE.BoxGeometry(0.52, 0.58, 0.52)),
          glassMat
        );
        caseGlass.position.set(sigX, 1.21, sigZ);
        officeGroup.add(caseGlass);
        const trophyCoin = new THREE.Mesh(
          trackG(new THREE.CylinderGeometry(0.19, 0.19, 0.045, 48)),
          [brassMat, kovanecMat(), kovanecMat()]
        );
        trophyCoin.rotation.order = 'YXZ';
        trophyCoin.rotation.x = Math.PI / 2;
        trophyCoin.position.set(sigX, 1.22, sigZ);
        officeGroup.add(trophyCoin);
        animatedProps.push({
          id,
          fn: (t) => {
            trophyCoin.rotation.y = t * 1.4;
            trophyCoin.position.y = 1.22 + Math.sin(t * 2.5) * 0.04;
          },
        });
      } else if (id === 'manager') {
        // Executive Round Meeting Side Table with Brass Base & Coffee Cups
        const mTableTop = new THREE.Mesh(
          trackG(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 20)),
          walnutDarkMat
        );
        mTableTop.position.set(sigX - 0.12, 0.62, sigZ);
        mTableTop.castShadow = true;
        officeGroup.add(mTableTop);
        const mTableLeg = new THREE.Mesh(
          trackG(new THREE.CylinderGeometry(0.05, 0.18, 0.6, 12)),
          brassMat
        );
        mTableLeg.position.set(sigX - 0.12, 0.3, sigZ);
        officeGroup.add(mTableLeg);
        const mCup = new THREE.Mesh(miniCupGeom, marbleMat);
        mCup.position.set(sigX, 0.7, sigZ + 0.12);
        officeGroup.add(mCup);
      } else if (id === 'sparky') {
        // Glowing Cyan Plasma Overdrive Cooling Core Pillar
        const coreBase = new THREE.Mesh(
          trackG(new THREE.CylinderGeometry(0.32, 0.38, 0.32, 16)),
          darkMetalMat
        );
        coreBase.position.set(sigX, 0.16, sigZ);
        officeGroup.add(coreBase);
        const coreGlass = new THREE.Mesh(
          trackG(new THREE.CylinderGeometry(0.24, 0.24, 1.25, 16)),
          glassMat
        );
        coreGlass.position.set(sigX, 0.94, sigZ);
        officeGroup.add(coreGlass);
        const cyanCoilMat = trackM(
          new THREE.MeshBasicMaterial({
            color: initialAgent.unlocked ? 0x38bdf8 : 0x162636,
            toneMapped: false,
          })
        );
        sigGlowMats.push({ mat: cyanCoilMat, activeHex: 0x38bdf8, darkHex: 0x162636 });
        const coilGeom = trackG(new THREE.TorusGeometry(0.18, 0.028, 8, 20));
        [0.58, 0.92, 1.26].forEach((cy, ci) => {
          const coil = new THREE.Mesh(coilGeom, cyanCoilMat);
          coil.rotation.x = Math.PI / 2;
          coil.position.set(sigX, cy, sigZ);
          officeGroup.add(coil);
          animatedProps.push({
            id,
            fn: (t) => {
              coil.position.y = cy + Math.sin(t * 3.0 + ci * 1.2) * 0.04;
            },
          });
        });
      } else if (id === 'oracle') {
        // Floating Holographic Market Globe with Orbiting Emerald Rings
        const stand = new THREE.Mesh(
          trackG(new THREE.CylinderGeometry(0.22, 0.3, 0.78, 16)),
          darkMetalMat
        );
        stand.position.set(sigX, 0.39, sigZ);
        officeGroup.add(stand);
        const globeMat = trackM(
          new THREE.MeshBasicMaterial({
            color: initialAgent.unlocked ? 0x38bdf8 : 0x172434,
            wireframe: true,
            transparent: true,
            opacity: 0.72,
          })
        );
        sigGlowMats.push({ mat: globeMat, activeHex: 0x38bdf8, darkHex: 0x172434 });
        const globe = new THREE.Mesh(trackG(new THREE.IcosahedronGeometry(0.28, 1)), globeMat);
        globe.position.set(sigX, 1.18, sigZ);
        officeGroup.add(globe);
        const ringMat = trackM(
          new THREE.MeshBasicMaterial({
            color: initialAgent.unlocked ? 0x60a5fa : 0x172434,
            toneMapped: false,
          })
        );
        sigGlowMats.push({ mat: ringMat, activeHex: 0x60a5fa, darkHex: 0x172434 });
        const orbitRing = new THREE.Mesh(trackG(new THREE.TorusGeometry(0.4, 0.018, 8, 28)), ringMat);
        orbitRing.position.set(sigX, 1.18, sigZ);
        orbitRing.rotation.x = 1.1;
        officeGroup.add(orbitRing);
        animatedProps.push({
          id,
          fn: (t) => {
            globe.rotation.y = t * 0.9;
            orbitRing.rotation.z = t * 1.15;
            orbitRing.rotation.y = Math.sin(t * 0.6) * 0.4;
          },
        });
      }
      yield;

      // Dark Powered-Down Room Overlay (deep floor shadow + subtle BackSide inner wall depth, zero floating front box!)
      const darkFloorMat = trackM(
        new THREE.MeshBasicMaterial({
          color: 0x02040a,
          transparent: true,
          opacity: initialAgent.unlocked ? 0 : 0.80,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      const darkFloorMesh = new THREE.Mesh(officeDarkFloorGeom, darkFloorMat);
      darkFloorMesh.rotation.x = -Math.PI / 2;
      darkFloorMesh.position.set(spec.officeCenterX, 0.022, spec.officeCenterZ);
      darkFloorMesh.visible = !initialAgent.unlocked;
      darkFloorMesh.renderOrder = 2;
      officeGroup.add(darkFloorMesh);
      yield;

      const darkVeilMat = trackM(
        new THREE.MeshBasicMaterial({
          color: 0x02050d,
          transparent: true,
          opacity: initialAgent.unlocked ? 0 : 0.30,
          depthWrite: false,
          side: THREE.BackSide,
        })
      );
      const darkVeilMesh = new THREE.Mesh(officeDarkVeilGeom, darkVeilMat);
      darkVeilMesh.position.set(spec.officeCenterX, 1.28, spec.officeCenterZ);
      darkVeilMesh.visible = !initialAgent.unlocked;
      darkVeilMesh.renderOrder = 3;
      officeGroup.add(darkVeilMesh);
      yield;

      // Floating Overclock Tier Crystal Beacon (lights up at Lv.10+)
      const overclockBeaconMat = trackM(
        new THREE.MeshBasicMaterial({
          color: styleCfg.lColor,
          toneMapped: false,
        })
      );
      const overclockBeacon = new THREE.Mesh(beaconGeom, overclockBeaconMat);
      overclockBeacon.position.set(
        spec.officeCenterX + 1.4,
        1.48,
        spec.officeCenterZ + (isNorth ? -1.85 : 1.85)
      );
      overclockBeacon.visible = false;
      officeGroup.add(overclockBeacon);
      yield;

      // Keep lockedPad hidden so the dark room + couch-resting robot remain the clean hero focal point
      const lockedPad = new THREE.Group();
      lockedPad.visible = false;
      officeGroup.add(lockedPad);
      yield;

      // Office selection ring
      const selectionRingMat = trackM(
        new THREE.MeshBasicMaterial({
          color: styleCfg.lColor,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const selectionRing = new THREE.Mesh(selRingGeom, selectionRingMat);
      selectionRing.rotation.x = -Math.PI / 2;
      selectionRing.position.set(
        initialAgent.unlocked ? spec.deskX : couchSeatX,
        0.035,
        initialAgent.unlocked ? spec.deskZ : couchSeatZ
      );
      officeGroup.add(selectionRing);
      yield;

      // Clickable office floor zone
      const officeHit = new THREE.Mesh(officeHitGeom, invisibleHitMat);
      officeHit.position.set(spec.officeCenterX, 0.2, spec.officeCenterZ);
      officeHit.userData.officeId = id;
      officeGroup.add(officeHit);
      hitTargets.push(officeHit);
      yield;

      // Locked Flagship RX Astro Character (100% preserved! Visible resting on couch when locked!)
      const rig = createRxVoxelRobot(id, geomCache, idx * 1.17, {
        disableBuiltInDesk: true,
        maxPopScale: 2.35,
        innerCoreMode: innerCoreModeRef.current,
      });
      rig.root.position.set(
        initialAgent.unlocked ? spec.deskX : couchSeatX,
        initialAgent.unlocked ? 0 : 0.14,
        initialAgent.unlocked ? spec.deskZ : couchSeatZ
      );
      rig.root.rotation.y = initialAgent.unlocked ? spec.deskYaw : couchYaw;
      rig.root.visible = true;
      rig.hitProxy.userData.robotId = id;
      if (vasRef.current && VRSTNI_RED.indexOf(id) < vasRef.current.stanje().mesta.length) pozlati(rig.bodyInstanced.material as THREE.MeshStandardMaterial);
      hqGroup.add(rig.root);
      hitTargets.push(rig.hitProxy);
      yield;

      // Korak 3 — Shared Lightweight 3D Evolution Visuals (Lvl 10 Mk II, Lvl 25 Mk III, Lvl 50 Mk IV, Lvl 100 Apex)
      const evoColorHex = ROLE_STYLE_CONFIGS[id].gColor;
      const evoMk2Holo = new THREE.Mesh(
        trackG(new THREE.PlaneGeometry(0.92, 0.34)),
        trackM(
          new THREE.MeshBasicMaterial({
            color: evoColorHex,
            transparent: true,
            opacity: 0.42,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
      evoMk2Holo.position.set(
        spec.deskX,
        1.56,
        spec.deskZ + (spec.wing === 'north' ? -0.58 : 0.58)
      );
      evoMk2Holo.rotation.y = spec.deskYaw;
      evoMk2Holo.visible = initialAgent.unlocked && initialAgent.level >= 10;
      officeGroup.add(evoMk2Holo);
      yield;

      const evoMk3Ring = new THREE.Mesh(
        trackG(new THREE.TorusGeometry(0.68, 0.024, 8, 32)),
        trackM(
          new THREE.MeshBasicMaterial({
            color: evoColorHex,
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
          })
        )
      );
      evoMk3Ring.rotation.x = Math.PI / 2;
      evoMk3Ring.position.y = 0.08;
      evoMk3Ring.visible = initialAgent.unlocked && initialAgent.level >= 25;
      rig.root.add(evoMk3Ring);
      yield;

      const evoMk4Orbit = new THREE.Group();
      evoMk4Orbit.position.y = 1.08;
      evoMk4Orbit.visible = initialAgent.unlocked && initialAgent.level >= 50;
      const orbGeom = trackG(new THREE.OctahedronGeometry(0.095, 0));
      const orbMat = trackM(
        new THREE.MeshBasicMaterial({
          color: evoColorHex,
          toneMapped: false,
        })
      );
      for (const side of [-1, 1]) {
        const orb = new THREE.Mesh(orbGeom, orbMat);
        orb.position.set(side * 0.68, 0, 0);
        evoMk4Orbit.add(orb);
      }
      rig.root.add(evoMk4Orbit);
      yield;

      const evoApexCrown = new THREE.Group();
      evoApexCrown.position.y = 2.08;
      evoApexCrown.visible = initialAgent.unlocked && initialAgent.level >= 100;
      const apexRingMat = trackM(
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.92,
          toneMapped: false,
        })
      );
      const apexRing = new THREE.Mesh(
        trackG(new THREE.TorusGeometry(0.42, 0.026, 8, 28)),
        apexRingMat
      );
      apexRing.rotation.x = Math.PI / 2;
      evoApexCrown.add(apexRing);
      const apexDiamond = new THREE.Mesh(
        trackG(new THREE.OctahedronGeometry(0.14, 0)),
        trackM(new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false }))
      );
      apexDiamond.position.y = 0.16;
      evoApexCrown.add(apexDiamond);
      rig.root.add(evoApexCrown);
      yield;

      const startWalkingForDemo = idx === 1 && initialAgent.unlocked;
      const runtime: OfficeRuntime = {
        id,
        spec,
        rig,
        workstation,
        rugMat,
        rugUnlockedColor,
        rugLockedColor,
        lampBulbMat,
        lampShadeMat,
        boardFaceMat: wallBoardFaceMats.get(id) ?? null,
        darkFloorMat,
        darkFloorMesh,
        darkVeilMat,
        darkVeilMesh,
        dimmableMats,
        sigGlowMats,
        couchSeatX,
        couchSeatZ,
        couchYaw,
        zzzGroup,
        zzzSprites,
        selectionRing,
        selectionRingMat,
        lockedPad,
        overclockBeacon,
        overclockBeaconMat,
        evoMk2Holo,
        evoMk3Ring,
        evoMk4Orbit,
        evoApexCrown,
        wasUnlocked: initialAgent.unlocked,
        phase: startWalkingForDemo ? 'to_coffee' : 'working',
        phaseTimer: startWalkingForDemo ? 0 : 7.5 + idx * 4.3,
        waypoints: startWalkingForDemo
          ? [
              [spec.roomExitX, spec.roomExitZ],
              [spec.doorX, spec.doorZ],
              [spec.doorX, spec.hallwayZ],
              [spec.coffeeX, spec.hallwayZ],
              [spec.coffeeX, spec.coffeeZ],
            ]
          : [],
        waypointIdx: 0,
        posX: initialAgent.unlocked ? spec.deskX : couchSeatX,
        posZ: initialAgent.unlocked ? spec.deskZ : couchSeatZ,
        yaw: initialAgent.unlocked ? spec.deskYaw : couchYaw,
      };
      offices.set(id, runtime);
      yield;
    }
    yield;

    hitTargets.push(expansionDeck.droneHitBox);
    if (!igraVasi) {
      hitTargets.push(expansionDeck.zoneHitBoxes.skyscraper);
      hitTargets.push(expansionDeck.zoneHitBoxes.factory);
      hitTargets.push(expansionDeck.zoneHitBoxes.campus);
      hitTargets.push(spatialWings.wingHitBoxes.westWing);
      hitTargets.push(spatialWings.wingHitBoxes.eastWing);
      hitTargets.push(spatialWings.wingHitBoxes.skyDeck);
      for (const plotKey of CITY_PLOT_ORDER) {
        hitTargets.push(techCity.plotHitBoxes[plotKey]);
      }
    }
    hitTargets.push(studioHitBox);
    hitTargets.push(boardroomHitBox);
    if (!igraVasi) hitTargets.push(expansionDeck.hitBox);
    yield;

    applyInnerCoreFnRef.current = (mode: InnerCoreColorMode) => {
      offices.forEach((o) => setRobotInnerCoreColor(o.rig, mode));
      setRobotInnerCoreColor(studioShowcaseRig, mode);
      miniBots.forEach((mb) => setRobotInnerCoreColor(mb.rig, mode));
      expansionDeck.setInnerCoreMode(mode);
      spatialWings.setInnerCoreMode(mode);
    };
    yield;

    triggerVortexFnRef.current = (id: AgentId) => {
      const runtime = offices.get(id);
      if (runtime) triggerRobotTap(runtime.rig, 'vortex');
    };
    yield;

    applyScreenLangFnRef.current = (nextLang: 'sl' | 'en') => {
      drawBoardroomScreenCanvas(boardScreenPack.canvas, nextLang);
      boardScreenTex.needsUpdate = true;
      drawStudioWallScreenCanvas(studioScreenPack.canvas, nextLang);
      studioScreenTex.needsUpdate = true;
    };
    yield;

    // =========================================================================
    // 4. COZY AMBIENT WARM LIGHT MOTES (1 single THREE.Points draw call!)
    // =========================================================================
    const moteCount = 44;
    const motePositions = new Float32Array(moteCount * 3);
    const moteSeeds = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 20.5;
      motePositions[i * 3 + 1] = 0.6 + Math.random() * 3.2;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 14.0;
      moteSeeds[i] = Math.random() * Math.PI * 2;
    }
    const moteGeom = trackG(new THREE.BufferGeometry());
    moteGeom.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = trackM(
      new THREE.PointsMaterial({
        color: 0xffe4b5,
        size: 0.14,
        map: modernShared.steamTex,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const ambientMotes = new THREE.Points(moteGeom, moteMat);
    hqGroup.add(ambientMotes);
    yield;

    // =========================================================================
    // 4B. KORAK 4: PHASE 3 FACTORY BABY VOXEL ROBOTS & PHASE 5 PRESTIGE HALO
    // =========================================================================
    const miniBotSpecs: Array<{
      roleId: AgentId;
      laneZ: number;
      minX: number;
      maxX: number;
      speed: number;
      phase: number;
    }> = [
      { roleId: 'scout', laneZ: -1.05, minX: -8.2, maxX: 6.4, speed: 1.45, phase: 0.0 },
      { roleId: 'creator', laneZ: 0.95, minX: -7.6, maxX: 6.8, speed: 1.68, phase: 1.7 },
      { roleId: 'closer', laneZ: -0.15, minX: -8.4, maxX: 2.2, speed: 1.32, phase: 3.1 },
      { roleId: 'manager', laneZ: 1.32, minX: -6.8, maxX: 7.0, speed: 1.54, phase: 4.5 },
      { roleId: 'sparky', laneZ: -1.35, minX: -7.2, maxX: 5.8, speed: 1.76, phase: 2.4 },
      { roleId: 'oracle', laneZ: 0.45, minX: -8.0, maxX: 2.1, speed: 1.42, phase: 5.2 },
    ];
    yield;

    const miniBots: Array<{
      holder: THREE.Group;
      rig: RxVoxelRobotRig;
      spec: (typeof miniBotSpecs)[number];
      curX: number;
      curZ: number;
      curYaw: number;
    }> = miniBotSpecs.map((spec) => {
      const holder = new THREE.Group();
      holder.scale.setScalar(0.42);
      const rig = createRxVoxelRobot(spec.roleId, geomCache, spec.phase, {
        disableBuiltInDesk: true,
        innerCoreMode: innerCoreModeRef.current,
      });
      holder.add(rig.root);
      holder.visible = false;
      hqGroup.add(holder);
      const initX = (spec.minX + spec.maxX) * 0.5;
      return { holder, rig, spec, curX: initX, curZ: spec.laneZ, curYaw: Math.PI / 2 };
    });
    yield;

    // Live-sync EVERY 3D robot in HQ (offices, showcase, mini-bots, campus, spatial wings)
    // to the exact colors & shell finish configured in 3D Robot Studio!
    const applyStudioAppearancesNow = () => {
      offices.forEach((o, id) => {
        setRobotStudioAppearance(o.rig, getSavedRobotAppearance(id));
      });
      setRobotStudioAppearance(studioShowcaseRig, getSavedRobotAppearance('scout'));
      miniBots.forEach((mb) => {
        setRobotStudioAppearance(mb.rig, getSavedRobotAppearance(mb.rig.agentId));
      });
      expansionDeck.refreshAppearances();
      spatialWings.refreshAppearances();
    };
    applyStudioAppearancesNow();
    const unsubscribeStudioAppearances = subscribeRobotAppearances(applyStudioAppearancesNow);
    yield;

    const prestigeRingMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const prestigeRing = new THREE.Mesh(
      trackG(new THREE.RingGeometry(1.72, 1.94, 48)),
      prestigeRingMat
    );
    prestigeRing.rotation.x = -Math.PI / 2;
    prestigeRing.position.set(0, 0.045, 0);
    prestigeRing.visible = false;
    hqGroup.add(prestigeRing);
    yield;

    // =========================================================================
    // 5. CLICKABLE 3D GOLDEN VOXEL CRATE IN CENTRAL HALLWAY
    // =========================================================================
    const crateGroup = new THREE.Group();
    crateGroup.position.set(3.35, 0.58, 0.0);
    crateGroup.visible = false;
    hqGroup.add(crateGroup);
    yield;

    const crateMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.72,
      })
    );
    const crateBox = new THREE.Mesh(
      trackG(new RoundedBoxGeometry(0.76, 0.76, 0.76, 2, 0.08)),
      crateMat
    );
    crateBox.castShadow = true;
    crateGroup.add(crateBox);
    yield;

    const crateBandH = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.8, 0.14, 0.8)),
      warmBulbMat
    );
    crateGroup.add(crateBandH);
    yield;

    const crateBandV = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.14, 0.8, 0.8)),
      warmBulbMat
    );
    crateGroup.add(crateBandV);
    yield;

    const crateHalo = new THREE.Mesh(
      trackG(new THREE.RingGeometry(0.65, 0.86, 24)),
      trackM(
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
        })
      )
    );
    crateHalo.rotation.x = -Math.PI / 2;
    crateHalo.position.y = -0.52;
    crateGroup.add(crateHalo);
    yield;

    const crateHit = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(1.35, 1.35, 1.35)),
      invisibleHitMat
    );
    crateHit.userData.isCrate = true;
    crateGroup.add(crateHit);
    hitTargets.push(crateHit);
    yield;

    // =========================================================================
    // 6. FLOATING DOM POPUPS (+RX / LVL UP) — ZERO REACT RE-RENDERS PER FRAME
    // =========================================================================
    const activePopups: FloatingPopupItem[] = [];
    let popupIdSeq = 1;
    yield;

    spawnPopupFnRef.current = (evt: CanvasPulseEvent) => {
      const layer = popupsLayerRef.current;
      const runtime = offices.get(evt.agentId);
      if (!layer || !runtime) return;

      const el = document.createElement('div');
      el.textContent = evt.text;
      el.style.position = 'absolute';
      el.style.left = '0';
      el.style.top = '0';
      el.style.pointerEvents = 'none';
      el.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
      el.style.fontWeight = '700';
      el.style.fontSize = '13px';
      el.style.color = evt.color;
      el.style.textShadow = '0 2px 10px rgba(0,0,0,0.85)';
      el.style.whiteSpace = 'nowrap';
      el.style.willChange = 'transform, opacity';
      layer.appendChild(el);

      activePopups.push({
        id: popupIdSeq++,
        worldX: runtime.posX,
        worldY: 2.35,
        worldZ: runtime.posZ,
        text: evt.text,
        color: evt.color,
        age: 0,
        maxAge: 1.15,
        el,
      });

      while (activePopups.length > 18) {
        const oldest = activePopups.shift();
        if (oldest) oldest.el.remove();
      }
    };
    yield;

    // =========================================================================
    // 7. POINTER INTERACTION (1-CLICK = +RX + POP + SELECT · 2-CLICK = VORTEX!)
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDownTime = 0;
    let lastRobotClickId: AgentId | null = null;
    let lastRobotClickTime = 0;
    yield;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      pointerDownTime = performance.now();
    };
    yield;

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      const dtClick = performance.now() - pointerDownTime;
      if (Math.hypot(dx, dy) > 8 || dtClick > 700) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      if (igraVasi && igraVasi.pogledZdaj === 'vas') {
        const izbor = igraVasi.zadetek(pointerNdc.x, pointerNdc.y);
        // tudi iz pogleda na vas se dotik pisarne odpre kot pisarna
        raycaster.setFromCamera(pointerNdc, camera);
        const pisarna = izbor || !hqGroup.visible ? null : raycaster.intersectObjects(hitTargets, false).find((h) => h.object.userData.officeId);
        if (pisarna) { callbacksRef.current.onSelectAgent(pisarna.object.userData.officeId as AgentId); return; }
        if (!izbor && igraVasi.naDvoriscu(pointerNdc.x, pointerNdc.y)) { vasRef.current?.skladisce(); return; }
        vasRef.current?.klik(izbor);
        return;
      }
      raycaster.setFromCamera(pointerNdc, camera);

      const hits = raycaster.intersectObjects(hitTargets, false);
      if (igraVasi && !hits.some((h) => h.object.userData.officeId || h.object.userData.robotId) && igraVasi.naDvoriscu(pointerNdc.x, pointerNdc.y)) {
        vasRef.current?.skladisce();
        return;
      }
      if (hits.length === 0) {
        callbacksRef.current.onSelectAgent(null);
        return;
      }

      const droneHitRes = hits.find(
        (h) =>
          Boolean(h.object.userData.isGoldenDrone) &&
          goldenDroneActiveRef.current &&
          !previewLockedDemoRef.current
      );
      if (droneHitRes && callbacksRef.current.onClaimGoldenDrone) {
        callbacksRef.current.onClaimGoldenDrone();
        return;
      }

      const crateHitRes = hits.find((h) => h.object.userData.isCrate && crateGroup.visible);
      if (crateHitRes && goldenCrateRef.current) {
        callbacksRef.current.onCollectCrate(goldenCrateRef.current.id);
        return;
      }

      // dotik tal pisarne ima prednost pred sosednjim studiem in sejno sobo
      const naPisarni = Boolean(vasRef.current) && hits.some((h) => Boolean(h.object.userData.officeId));
      const studioWingHitRes = naPisarni ? undefined : hits.find((h) => Boolean(h.object.userData.isStudioWing));
      if (studioWingHitRes && callbacksRef.current.onOpenRobotStudio) {
        soundEngine.playTap();
        callbacksRef.current.onOpenRobotStudio();
        return;
      }

      const meetingRoomHitRes = naPisarni ? undefined : hits.find((h) => Boolean(h.object.userData.isMeetingRoom));
      if (meetingRoomHitRes) {
        soundEngine.playTap();
        if (vasRef.current && !sejnaOdprta(vasRef.current.stanje())) { vasRef.current.soba(0); return; }
        callbacksRef.current.onSelectAgent(null);
        setShowMeetingCard(true);
        focusMeetingRoomFnRef.current?.();
        return;
      }

      const spatialWingHitRes = hits.find((h) => Boolean(h.object.userData.spatialWing));
      if (spatialWingHitRes && callbacksRef.current.onOpenExpansion) {
        const wing = spatialWingHitRes.object.userData.spatialWing as SpatialWingKey;
        soundEngine.playTap();
        callbacksRef.current.onSelectAgent(null);
        focusSpatialWingFnRef.current?.(wing);
        callbacksRef.current.onOpenExpansion(wing);
        return;
      }

      const expansionZoneHitRes = hits.find((h) => Boolean(h.object.userData.expansionZone));
      if (expansionZoneHitRes && callbacksRef.current.onOpenExpansion) {
        const zone = expansionZoneHitRes.object.userData.expansionZone as ConstructionZoneKey;
        soundEngine.playTap();
        callbacksRef.current.onSelectAgent(null);
        focusCampusZoneFnRef.current?.(zone);
        callbacksRef.current.onOpenExpansion(zone);
        return;
      }

      const cityPlotHitRes = hits.find((h) => Boolean(h.object.userData.cityPlotKey));
      if (cityPlotHitRes && callbacksRef.current.onOpenExpansion) {
        const plotKey = cityPlotHitRes.object.userData.cityPlotKey as CityPlotKey;
        soundEngine.playTap();
        callbacksRef.current.onSelectAgent(null);
        focusCityPlotFnRef.current?.(plotKey);
        callbacksRef.current.onOpenExpansion(plotKey);
        return;
      }

      const expansionDeckHitRes = hits.find((h) => Boolean(h.object.userData.isExpansionDeck));
      if (expansionDeckHitRes && callbacksRef.current.onOpenExpansion) {
        soundEngine.playTap();
        callbacksRef.current.onSelectAgent(null);
        focusCampusFnRef.current?.();
        callbacksRef.current.onOpenExpansion();
        return;
      }

      const isVisuallyUnlockedNow = (aid: AgentId) => {
        if (previewLockedDemoRef.current) {
          return aid === 'scout' || Boolean(demoWokenIdsRef.current[aid]);
        }
        return Boolean(agentsRef.current[aid]?.unlocked);
      };

      const robotHitRes = hits.find((h) => Boolean(h.object.userData.robotId));

      if (robotHitRes) {
        const rid = robotHitRes.object.userData.robotId as AgentId;
        const runtime = offices.get(rid);
        const isUnlocked = isVisuallyUnlockedNow(rid);
        if (previewLockedDemoRef.current && !isUnlocked) {
          soundEngine.playUnlock();
          setDemoWokenIds((prev) => ({ ...prev, [rid]: true }));
          return;
        }
        if (isUnlocked) {
          const activeVip = vipContractRef.current;
          if (activeVip && activeVip.agentId === rid && callbacksRef.current.onCompleteVipContract) {
            if (runtime) triggerRobotTap(runtime.rig, 'vortex');
            callbacksRef.current.onCompleteVipContract(activeVip.id);
            return;
          }
          const now = performance.now();
          const isDouble = lastRobotClickId === rid && now - lastRobotClickTime < 340;
          lastRobotClickId = rid;
          lastRobotClickTime = now;

          if (runtime) {
            triggerRobotTap(runtime.rig, isDouble ? 'vortex' : 'pop3x');
          }
          callbacksRef.current.onTapAgent(rid);
        }
        callbacksRef.current.onSelectAgent(rid);
        return;
      }

      const officeHitRes = hits.find((h) => h.object.userData.officeId);
      if (officeHitRes) {
        const oid = officeHitRes.object.userData.officeId as AgentId;
        const isUnlocked = isVisuallyUnlockedNow(oid);
        if (previewLockedDemoRef.current && !isUnlocked) {
          soundEngine.playUnlock();
          setDemoWokenIds((prev) => ({ ...prev, [oid]: true }));
          return;
        }
        if (isUnlocked) {
          const activeVip = vipContractRef.current;
          const runtime = offices.get(oid);
          if (activeVip && activeVip.agentId === oid && callbacksRef.current.onCompleteVipContract) {
            if (runtime) triggerRobotTap(runtime.rig, 'vortex');
            callbacksRef.current.onCompleteVipContract(activeVip.id);
            return;
          }
          if (runtime) triggerRobotTap(runtime.rig, 'pop3x');
          callbacksRef.current.onTapAgent(oid);
        }
        callbacksRef.current.onSelectAgent(oid);
      }
    };
    yield;

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    yield;

    // =========================================================================
    // 8. RESIZE OBSERVER & MAIN 60 FPS ANIMATION LOOP (Zero per-frame GC!)
    // =========================================================================
    let viewW = width;
    let viewH = height;
    yield;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = Math.max(1, Math.floor(entry.contentRect.width));
        const nh = Math.max(1, Math.floor(entry.contentRect.height));
        if (nw !== viewW || nh !== viewH) {
          viewW = nw;
          viewH = nh;
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
          renderer.render(scene, camera); // brez praznega bliska, ko telefon skrije naslovno vrstico
        }
      }
    });
    resizeObserver.observe(container);
    yield;

    const projectVec = new THREE.Vector3();
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    yield;

    const glCtx = isSoftwareGl ? renderer.getContext() : null;
    const isWebGL2 = Boolean(
      glCtx && typeof WebGL2RenderingContext !== 'undefined' && glCtx instanceof WebGL2RenderingContext
    );
    let pendingFence: WebGLSync | null = null;
    yield;

    let lastRenderAt = 0;
    let startedAt = performance.now();
    let meraMs = 0;
    let meraN = 0;
    let pocasnih = 0;
    let slicicaN = 0;
    let lahki = false;
    const lahke = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
    const robotskeMreze: Array<[THREE.InstancedMesh, THREE.BufferGeometry, THREE.BufferGeometry]> = [];
    if (igraVasi) {
      hqGroup.traverse((o) => {
        const q = o as THREE.InstancedMesh;
        if (!q.isInstancedMesh || q.count < 20 || (q.geometry.attributes.position?.count ?? 0) < 200) return;
        let l = lahke.get(q.geometry);
        if (!l) {
          q.geometry.computeBoundingBox();
          const box = q.geometry.boundingBox!, v = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
          l = trackG(new THREE.BoxGeometry(v.x, v.y, v.z).translate(c.x, c.y, c.z));
          lahke.set(q.geometry, l);
        }
        robotskeMreze.push([q, q.geometry, l]);
      });
    }
    const sobeTemne = [false, false];
    const zlepek = igraVasi ? new Zlepek(hqGroup, new Set(hitTargets)) : null;
    yield;

    const animateFrame = (now: number) => {
      if (disposed) return;

      // 0% GPU/CPU poraba, ko je zavihek v ozadju
      if (document.visibilityState === 'hidden' || !aktivnoRef.current) {
        lastTime = now;
        lastRenderAt = 0;
        startedAt = now;
        meraMs = meraN = 0;
        rafId = window.requestAnimationFrame(animateFrame);
        return;
      }

      // Eco 3D način: mirnih ~30 FPS za tekoče delovanje brez gretja telefona
      if (ecoModeRef.current && !isSoftwareGl && now - lastRenderAt < 31) {
        rafId = window.requestAnimationFrame(animateFrame);
        return;
      }
      if (!ecoModeRef.current && !isSoftwareGl && lastRenderAt) {
        // Povprečje 120 sličic; po zagonu počakamo, da se naložijo prevajalniki in teksture.
        const ms = now - lastRenderAt;
        if (ms < 250 && now - startedAt > 6000) {
          meraMs += ms;
          if (++meraN >= 120) {
            const avg = meraMs / meraN;
            meraMs = meraN = 0;
            pocasnih = avg > 24 ? pocasnih + 1 : 0;
            if (pocasnih >= 2 && kakovost < 2) {
              kakovost += 1;
              pocasnih = 0;
              saveQualityStep(kakovost);
              applyEcoSettings(false);
            }
          }
        }
      }
      lastRenderAt = now;

      if (isSoftwareGl && isWebGL2 && glCtx && pendingFence) {
        const gl2 = glCtx as WebGL2RenderingContext;
        const status = gl2.clientWaitSync(pendingFence, 0, 0);
        if (status === gl2.TIMEOUT_EXPIRED) {
          timeoutId = window.setTimeout(() => animateFrame(performance.now()), 24);
          return;
        }
        gl2.deleteSync(pendingFence);
        pendingFence = null;
      }

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      elapsed += dt;

      if (cameraLerpActive) {
        const k = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(goalCamPos, k);
        controls.target.lerp(goalTarget, k);
        if (
          camera.position.distanceTo(goalCamPos) < 0.06 &&
          controls.target.distanceTo(goalTarget) < 0.06
        ) {
          cameraLerpActive = false;
        }
      }
      controls.update();

      const liveAgents = agentsRef.current;
      const selectedId = selectedAgentRef.current;
      const isOverdrive = overdriveRef.current;
      const crate = goldenCrateRef.current;

      // Korak 7: Smooth Zero-Allocation 3D Day / Sunset / Cyber Night Lighting Transition
      const rawAtmos = atmosphereModeRef.current;
      const resolvedAtmos: 'day' | 'sunset' | 'night' =
        rawAtmos === 'auto'
          ? (() => {
              const hr = ura();
              if (hr >= 6 && hr < 17) return 'day';
              if (hr >= 17 && hr < 21) return 'sunset';
              return 'night';
            })()
          : rawAtmos;

      const atmosLerp = 1 - Math.exp(-3.2 * dt);
      const targetBgHex =
        igraVasi
          ? resolvedAtmos === 'sunset' ? 0xb16042 : resolvedAtmos === 'night' ? 0x030712 : igraVasi.nebo.getHex(THREE.LinearSRGBColorSpace)
          : resolvedAtmos === 'sunset' ? 0x160d14 : resolvedAtmos === 'night' ? 0x03060d : 0x070a0f;
      const targetSunHex =
        resolvedAtmos === 'sunset' ? 0xff9b5e : resolvedAtmos === 'night' ? 0x60a5fa : 0xfff3de;
      const targetHemiSkyHex =
        resolvedAtmos === 'sunset' ? 0xffc896 : resolvedAtmos === 'night' ? 0x1e3a5f : 0xfff4e2;
      const targetHemiGndHex =
        resolvedAtmos === 'sunset' ? 0x2b182e : resolvedAtmos === 'night' ? 0x050811 : 0x1e293b;
      const targetFillHex =
        resolvedAtmos === 'sunset' ? 0xc084fc : resolvedAtmos === 'night' ? 0x38bdf8 : 0x93c5fd;

      if (igraVasi) {
        const cas = rawAtmos === 'auto' ? casPoUri(ura()) : rawAtmos === 'sunset' ? 'vecer' : rawAtmos === 'night' ? 'noc' : 'dan';
        igraVasi.vz.svetloba(cas, dt, { sonce: sunLight, nebo: hemiLight, polnilo: coolFill }, igraVasi.nebo, [igraVasi.g, igraVasi.linija.g], igraVasi.miruje);
      } else {
      // Direct RGB channel lerp (zero per-frame THREE.Color allocations!)
      const bgC = scene.background as THREE.Color;
      bgC.r += (((targetBgHex >> 16) & 255) / 255 - bgC.r) * atmosLerp;
      bgC.g += (((targetBgHex >> 8) & 255) / 255 - bgC.g) * atmosLerp;
      bgC.b += ((targetBgHex & 255) / 255 - bgC.b) * atmosLerp;
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(bgC);
      }

      sunLight.color.r += (((targetSunHex >> 16) & 255) / 255 - sunLight.color.r) * atmosLerp;
      sunLight.color.g += (((targetSunHex >> 8) & 255) / 255 - sunLight.color.g) * atmosLerp;
      sunLight.color.b += ((targetSunHex & 255) / 255 - sunLight.color.b) * atmosLerp;

      hemiLight.color.r += (((targetHemiSkyHex >> 16) & 255) / 255 - hemiLight.color.r) * atmosLerp;
      hemiLight.color.g += (((targetHemiSkyHex >> 8) & 255) / 255 - hemiLight.color.g) * atmosLerp;
      hemiLight.color.b += ((targetHemiSkyHex & 255) / 255 - hemiLight.color.b) * atmosLerp;

      hemiLight.groundColor.r +=
        (((targetHemiGndHex >> 16) & 255) / 255 - hemiLight.groundColor.r) * atmosLerp;
      hemiLight.groundColor.g +=
        (((targetHemiGndHex >> 8) & 255) / 255 - hemiLight.groundColor.g) * atmosLerp;
      hemiLight.groundColor.b +=
        ((targetHemiGndHex & 255) / 255 - hemiLight.groundColor.b) * atmosLerp;

      coolFill.color.r += (((targetFillHex >> 16) & 255) / 255 - coolFill.color.r) * atmosLerp;
      coolFill.color.g += (((targetFillHex >> 8) & 255) / 255 - coolFill.color.g) * atmosLerp;
      coolFill.color.b += ((targetFillHex & 255) / 255 - coolFill.color.b) * atmosLerp;

      const baseSunInt =
        resolvedAtmos === 'sunset' ? 1.56 : resolvedAtmos === 'night' ? 0.56 : 1.42;
      const baseHemiInt =
        resolvedAtmos === 'sunset' ? 0.86 : resolvedAtmos === 'night' ? 0.46 : 0.92;
      const baseFillInt =
        resolvedAtmos === 'sunset' ? 0.52 : resolvedAtmos === 'night' ? 0.58 : 0.44;
      const targetExposure =
        resolvedAtmos === 'sunset' ? 1.13 : resolvedAtmos === 'night' ? 1.24 : 1.14;

      sunLight.intensity = THREE.MathUtils.damp(
        sunLight.intensity,
        isOverdrive ? baseSunInt + 0.24 : baseSunInt,
        5,
        dt
      );
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        isOverdrive ? baseHemiInt + 0.14 : baseHemiInt,
        5,
        dt
      );
      coolFill.intensity = THREE.MathUtils.damp(coolFill.intensity, baseFillInt, 5, dt);
      renderer.toneMappingExposure = THREE.MathUtils.damp(
        renderer.toneMappingExposure,
        targetExposure,
        4,
        dt
      );

      }

      // Gentle floating light motes drift + Phase 5 Prestige golden/diamond aura
      ambientMotes.position.y = Math.sin(elapsed * 0.5) * 0.14;
      ambientMotes.rotation.y = elapsed * 0.015;

      const pCount = prestigeCountRef.current;
      if (pCount >= 2) {
        moteMat.color.setHex(0x7dd3fc);
        prestigeRing.visible = true;
        prestigeRingMat.color.setHex(0x38bdf8);
        prestigeRingMat.opacity = 0.34 + Math.sin(elapsed * 2.4) * 0.1;
        prestigeRing.rotation.z = elapsed * 0.22;
      } else if (pCount === 1) {
        moteMat.color.setHex(0xfde047);
        prestigeRing.visible = true;
        prestigeRingMat.color.setHex(0xfbbf24);
        prestigeRingMat.opacity = 0.3 + Math.sin(elapsed * 2.1) * 0.09;
        prestigeRing.rotation.z = elapsed * 0.18;
      } else {
        moteMat.color.setHex(0xffe4b5);
        prestigeRing.visible = false;
      }

      // Phase 3 Robot Factory baby voxel patrol robots cruising the central hallway
      // with solid-body hardware collision avoidance around all 6 big robots, coffee bar & each other!
      // mali robotki delajo samo v delavnicah, pisarne so za velike
      const visibleMiniCount = vasRef.current ? 0 : Math.min(miniBots.length, Math.max(0, miniRobotsCountRef.current));
      const BIG_HARDWARE_RADIUS = 1.32;
      const BABY_HARDWARE_RADIUS = 0.68;
      const miniLerp = 1 - Math.exp(-6.5 * dt);

      for (let i = 0; i < miniBots.length; i++) {
        const mb = miniBots[i];
        const show = i < visibleMiniCount;
        mb.holder.visible = show;
        if (show) {
          const sp = mb.spec;
          const span = sp.maxX - sp.minX;
          const pingPong = (Math.sin(elapsed * (sp.speed * 0.22) + sp.phase) + 1) * 0.5;
          const velSign = Math.cos(elapsed * (sp.speed * 0.22) + sp.phase) >= 0 ? 1 : -1;
          let targetX = sp.minX + span * pingPong;
          let targetZ = sp.laneZ;

          // 2 solver passes so baby robots cleanly steer around solid hardware bodies
          for (let pass = 0; pass < 2; pass++) {
            // 1) Keep strictly outside every big robot's physical hardware chassis
            for (let j = 0; j < AGENT_ORDER.length; j++) {
              const big = offices.get(AGENT_ORDER[j]);
              if (!big) continue;
              const dx = targetX - big.posX;
              const dz = targetZ - big.posZ;
              const distSq = dx * dx + dz * dz;
              if (distSq < BIG_HARDWARE_RADIUS * BIG_HARDWARE_RADIUS) {
                const dist = Math.sqrt(distSq);
                if (dist < 0.05) {
                  // Sidestep laterally into open hallway lane
                  targetZ += targetZ >= 0 ? BIG_HARDWARE_RADIUS : -BIG_HARDWARE_RADIUS;
                } else {
                  const push = BIG_HARDWARE_RADIUS - dist;
                  targetX += (dx / dist) * push;
                  targetZ += (dz / dist) * push;
                }
              }
            }

            // 2) Keep clear of the central espresso coffee counter island
            if (targetX > -1.78 && targetX < 1.78 && targetZ > -0.78 && targetZ < 0.78) {
              targetZ = targetZ >= 0 ? 0.88 : -0.88;
            }

            // 3) Keep baby robots from overlapping each other's hardware bodies
            for (let j = 0; j < visibleMiniCount; j++) {
              if (j === i) continue;
              const other = miniBots[j];
              const dx = targetX - other.curX;
              const dz = targetZ - other.curZ;
              const distSq = dx * dx + dz * dz;
              if (distSq < BABY_HARDWARE_RADIUS * BABY_HARDWARE_RADIUS) {
                const dist = Math.sqrt(distSq) || 0.001;
                const push = (BABY_HARDWARE_RADIUS - dist) * 0.55;
                targetX += (dx / dist) * push;
                targetZ += (dz / dist) * push;
              }
            }

            // Keep inside hallway corridor bounds
            targetZ = THREE.MathUtils.clamp(targetZ, -1.62, 1.62);
          }

          const prevX = mb.curX;
          const prevZ = mb.curZ;
          mb.curX += (targetX - mb.curX) * miniLerp;
          mb.curZ += (targetZ - mb.curZ) * miniLerp;

          // Final hard hardware-separation clamp after lerp so fast big robots never clip a baby robot
          for (let j = 0; j < AGENT_ORDER.length; j++) {
            const big = offices.get(AGENT_ORDER[j]);
            if (!big) continue;
            const dx = mb.curX - big.posX;
            const dz = mb.curZ - big.posZ;
            const distSq = dx * dx + dz * dz;
            const hardMin = 1.18;
            if (distSq < hardMin * hardMin) {
              const dist = Math.sqrt(distSq) || 0.001;
              mb.curX = big.posX + (dx / dist) * hardMin;
              mb.curZ = THREE.MathUtils.clamp(big.posZ + (dz / dist) * hardMin, -1.68, 1.68);
            }
          }

          const mvX = mb.curX - prevX;
          const mvZ = mb.curZ - prevZ;
          const desiredYaw =
            mvX * mvX + mvZ * mvZ > 0.00004
              ? Math.atan2(mvX, mvZ)
              : velSign > 0
                ? Math.PI / 2
                : -Math.PI / 2;
          let yawDiff = desiredYaw - mb.curYaw;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          mb.curYaw += yawDiff * Math.min(1, dt * 9);

          mb.holder.position.set(mb.curX, 0.01, mb.curZ);
          mb.holder.rotation.y = mb.curYaw;
          updateRxRobot(mb.rig, elapsed, dt, 'walk');
        }
      }

      // Korak 5 & 6 — Animate North 3D Expansion Campus, Prestige Halo & Flying Golden Delivery Drone
      expansionDeck.update(
        expansionRef.current,
        elapsed,
        dt,
        previewLockedDemoRef.current,
        Date.now(),
        goldenDroneActiveRef.current
      );

      // Korak 8C — Animate Left Wing, Right Wing (+ Cargo Shuttle) & Vertical Sky-Deck Floors
      spatialWings.update(
        expansionRef.current,
        elapsed,
        dt,
        warehouseFillRatioRef.current
      );

      // RXHQ 2.0 — Sync & Animate RAXDEV Tech City (Trucks, Helipad Drone, City Plots & Cranes)
      techCity.syncState(
        expansionRef.current,
        activeDeliveriesRef.current,
        activeDroneDeliveriesRef.current
      );
      techCity.update(elapsed, dt);

      const isRoomUnlocked = (aid: AgentId) =>
        previewLockedDemoRef.current
          ? aid === 'scout' || Boolean(demoWokenIdsRef.current[aid])
          : Boolean(liveAgents[aid]?.unlocked);

      // Animate signature room props only inside unlocked offices!
      for (let i = 0; i < animatedProps.length; i++) {
        const item = animatedProps[i];
        if (isRoomUnlocked(item.id)) {
          item.fn(elapsed);
        }
      }

      // Animate Espresso Machine Steam Wisps
      for (let i = 0; i < espressoSteamSprites.length; i++) {
        const sp = espressoSteamSprites[i];
        const sm = espressoSteamMats[i];
        const cyc = (((elapsed * 0.45 + i * 0.33) % 1) + 1) % 1;
        sp.position.set(
          -0.62 + Math.sin(elapsed * 1.8 + i * 2.1) * (0.04 + cyc * 0.08),
          1.42 + cyc * 0.62,
          Math.cos(elapsed * 1.5 + i * 1.6) * 0.04
        );
        sp.rotation.y = elapsed * 0.35 + i;
        sp.scale.setScalar(0.65 + cyc * 1.15);
        sm.opacity = Math.sin(cyc * Math.PI) * 0.42;
      }

      const walkSpeed = isOverdrive ? 2.55 : 1.85;
      const dimLerpK = 1 - Math.exp(-7 * dt);

      // zaklenjena sejna soba in studio imata ugasnjene luči
      if (vasRef.current) {
        const st = vasRef.current.stanje(), a = !sejnaOdprta(st), b = !studioOdprt(st);
        if (a !== sobeTemne[0]) { sobeTemne[0] = a; zatemni(boardroomWingGroup, a); }
        if (b !== sobeTemne[1]) { sobeTemne[1] = b; zatemni(studioWingGroup, b); studioShowcaseRig.root.visible = !b; }
      }
      const isMeetingNow = meetingActiveRef.current && !sobeTemne[0];
      tableHoloMat.opacity = isMeetingNow
        ? 0.72 + Math.sin(elapsed * 3.8) * 0.18
        : 0.24 + Math.sin(elapsed * 1.4) * 0.06;
      const activeSpeakerIdx = Math.floor(elapsed / 3.4) % AGENT_ORDER.length;
      const activeSpeakerId = AGENT_ORDER[activeSpeakerIdx];

      offices.forEach((office) => {
        const state = liveAgents[office.id];
        const spec = office.spec;
        const isUnlocked = isRoomUnlocked(office.id);
        const isSelected = selectedId === office.id;

        if (isUnlocked && !office.wasUnlocked) {
          // Newly unlocked robot wakes up off the couch, springs alive, and walks to its desk!
          triggerRobotTap(office.rig, 'pop3x');
          office.posX = office.couchSeatX;
          office.posZ = office.couchSeatZ;
          office.yaw = office.couchYaw;
          office.phase = 'to_desk';
          office.waypoints = [[spec.deskX, spec.deskZ]];
          office.waypointIdx = 0;
        }
        office.wasUnlocked = isUnlocked;
        office.rig.root.visible = true;
        office.lockedPad.visible = false;

        // Smooth dark-room floor shadow & inner-wall twilight transitions
        office.darkFloorMat.opacity = THREE.MathUtils.damp(
          office.darkFloorMat.opacity,
          isUnlocked ? 0 : 0.80,
          7,
          dt
        );
        office.darkFloorMesh.visible = office.darkFloorMat.opacity > 0.01;

        office.darkVeilMat.opacity = THREE.MathUtils.damp(
          office.darkVeilMat.opacity,
          isUnlocked ? 0 : 0.30,
          7,
          dt
        );
        office.darkVeilMesh.visible = office.darkVeilMat.opacity > 0.01;

        // Rug & ALL room furniture genuinely darken / brighten smoothly!
        office.rugMat.color.lerp(
          isUnlocked ? office.rugUnlockedColor : office.rugLockedColor,
          dimLerpK
        );
        for (let di = 0; di < office.dimmableMats.length; di++) {
          const dm = office.dimmableMats[di];
          dm.mat.color.lerp(isUnlocked ? dm.litColor : dm.darkColor, dimLerpK);
        }
        office.lampBulbMat.color.setHex(isUnlocked ? 0xfff2cf : 0x121824);
        office.lampShadeMat.color.setHex(isUnlocked ? 0xf1ebe1 : 0x1d2433);
        if (office.boardFaceMat) {
          office.boardFaceMat.color.setHex(isUnlocked ? 0xffffff : 0x161d2b);
        }
        for (let si = 0; si < office.sigGlowMats.length; si++) {
          const entry = office.sigGlowMats[si];
          entry.mat.color.setHex(isUnlocked ? entry.activeHex : entry.darkHex);
        }

        office.workstation.screenMat.color.setHex(isUnlocked ? 0xffffff : 0x101622);
        office.workstation.screenMat.emissiveIntensity = isUnlocked
          ? (isOverdrive ? 1.25 : 0.92) + Math.sin(elapsed * 2.4 + office.rig.phaseOffset) * 0.08
          : 0.0;
        office.workstation.lampGlowMat.color.setHex(isUnlocked ? 0xffe4b5 : 0x121824);

        const tier = getOverclockTier(state.level);
        office.overclockBeacon.visible = isUnlocked && tier >= 1;
        if (office.overclockBeacon.visible) {
          office.overclockBeacon.rotation.y = elapsed * 1.4 + office.rig.phaseOffset;
          office.overclockBeacon.position.y =
            1.48 + Math.sin(elapsed * 2.8 + office.rig.phaseOffset) * 0.1;
          office.overclockBeacon.scale.setScalar(0.85 + Math.min(tier, 5) * 0.12);
        }

        // Korak 3 — Animate 3D Evolution Milestones (Lvl 10, 25, 50, 100)
        office.evoMk2Holo.visible = isUnlocked && state.level >= 10;
        if (office.evoMk2Holo.visible) {
          office.evoMk2Holo.position.y =
            1.56 + Math.sin(elapsed * 2.4 + office.rig.phaseOffset) * 0.05;
        }
        office.evoMk3Ring.visible = isUnlocked && state.level >= 25;
        if (office.evoMk3Ring.visible) {
          const pulse = 1 + Math.sin(elapsed * 3.2 + office.rig.phaseOffset) * 0.08;
          office.evoMk3Ring.scale.setScalar(pulse);
        }
        office.evoMk4Orbit.visible = isUnlocked && state.level >= 50;
        if (office.evoMk4Orbit.visible) {
          office.evoMk4Orbit.rotation.y = elapsed * 2.1 + office.rig.phaseOffset;
          office.evoMk4Orbit.position.y =
            1.08 + Math.sin(elapsed * 3.0 + office.rig.phaseOffset) * 0.07;
        }
        office.evoApexCrown.visible = isUnlocked && state.level >= 100;
        if (office.evoApexCrown.visible) {
          office.evoApexCrown.rotation.y = elapsed * 1.8 + office.rig.phaseOffset;
          office.evoApexCrown.position.y =
            2.06 + Math.sin(elapsed * 2.6 + office.rig.phaseOffset) * 0.08;
        }

        const targetRingOpacity = isSelected ? 0.72 + Math.sin(elapsed * 5.2) * 0.16 : 0;
        office.selectionRingMat.opacity = THREE.MathUtils.damp(
          office.selectionRingMat.opacity,
          targetRingOpacity,
          10,
          dt
        );
        office.selectionRing.visible = office.selectionRingMat.opacity > 0.015;
        if (office.selectionRing.visible) {
          office.selectionRing.position.set(
            isUnlocked ? office.posX : office.couchSeatX,
            0.035,
            isUnlocked ? office.posZ : office.couchSeatZ
          );
        }

        if (!isUnlocked) {
          // Locked robot rests/snoozes comfortably on its dark office couch!
          office.posX = office.couchSeatX;
          office.posZ = office.couchSeatZ;
          office.yaw = office.couchYaw;
          office.rig.root.position.set(office.couchSeatX, 0.14, office.couchSeatZ);
          office.rig.root.rotation.y = office.couchYaw;
          updateRxRobot(office.rig, elapsed, dt, 'rest');

          // Gentle floating pale-blue Zzz sprites rising above the snoozing robot
          office.zzzGroup.visible = true;
          for (let zi = 0; zi < office.zzzSprites.length; zi++) {
            const zItem = office.zzzSprites[zi];
            const cyc = (((elapsed * 0.34 + zItem.offset + office.rig.phaseOffset * 0.12) % 1) + 1) % 1;
            zItem.mesh.position.set(
              0.12 + Math.sin(elapsed * 1.6 + zi * 1.8) * 0.08 + cyc * 0.22,
              0.18 + cyc * 0.85,
              0.08
            );
            zItem.mesh.quaternion.copy(camera.quaternion);
            zItem.mesh.scale.setScalar(0.55 + cyc * 0.55);
            zItem.mat.opacity = Math.sin(cyc * Math.PI) * 0.78;
          }
        } else {
          office.zzzGroup.visible = false;
          let pose: RobotPose = 'work';
          const seat = BOARDROOM_SEATS[office.id];

          // Daily 09:00–10:00 (or manual standup) automatic transition into/out of Sejna soba
          if (isMeetingNow && office.phase !== 'to_meeting' && office.phase !== 'meeting') {
            office.phase = 'to_meeting';
            const inHallwayAlready = Math.abs(office.posZ) < 2.25;
            office.waypoints = inHallwayAlready
              ? [
                  [-HQ_W / 2 - 0.55, spec.hallwayZ * 0.55],
                  [seat.x, seat.z],
                ]
              : [
                  [spec.roomExitX, spec.roomExitZ],
                  [spec.doorX, spec.doorZ],
                  [spec.doorX, spec.hallwayZ],
                  [-HQ_W / 2 - 0.55, spec.hallwayZ * 0.55],
                  [seat.x, seat.z],
                ];
            office.waypointIdx = 0;
          } else if (!isMeetingNow && (office.phase === 'to_meeting' || office.phase === 'meeting')) {
            office.phase = 'to_desk';
            office.waypoints = [
              [-HQ_W / 2 - 0.55, spec.hallwayZ * 0.55],
              [spec.doorX, spec.hallwayZ],
              [spec.doorX, spec.doorZ],
              [spec.roomExitX, spec.roomExitZ],
              [spec.deskX, spec.deskZ],
            ];
            office.waypointIdx = 0;
          }

          if (office.phase === 'working') {
            pose = isOverdrive ? 'overdrive' : 'work';
            office.posX = THREE.MathUtils.damp(office.posX, spec.deskX, 8, dt);
            office.posZ = THREE.MathUtils.damp(office.posZ, spec.deskZ, 8, dt);
            office.yaw = shortestAngleLerp(office.yaw, spec.deskYaw, 1 - Math.exp(-8 * dt));
            office.phaseTimer -= dt;
            if (office.phaseTimer <= 0 && !isOverdrive) {
              office.phase = 'to_coffee';
              office.waypoints = [
                [spec.roomExitX, spec.roomExitZ],
                [spec.doorX, spec.doorZ],
                [spec.doorX, spec.hallwayZ],
                [spec.coffeeX, spec.hallwayZ],
                [spec.coffeeX, spec.coffeeZ],
              ];
              office.waypointIdx = 0;
            }
          } else if (
            office.phase === 'to_coffee' ||
            office.phase === 'to_desk' ||
            office.phase === 'to_meeting'
          ) {
            pose = 'walk';
            const wp = office.waypoints[office.waypointIdx];
            if (wp) {
              const dx = wp[0] - office.posX;
              const dz = wp[1] - office.posZ;
              const dist = Math.hypot(dx, dz);
              if (dist < 0.16) {
                office.posX = wp[0];
                office.posZ = wp[1];
                office.waypointIdx += 1;
                if (office.waypointIdx >= office.waypoints.length) {
                  if (office.phase === 'to_coffee') {
                    office.phase = 'coffee';
                    office.phaseTimer = 6.2 + (office.rig.phaseOffset % 3.5);
                    soundEngine.playRobotEspressoSteam();
                  } else if (office.phase === 'to_meeting') {
                    office.phase = 'meeting';
                    office.phaseTimer = 60;
                  } else {
                    office.phase = 'working';
                    office.phaseTimer = 13.5 + (office.rig.phaseOffset % 8.5);
                  }
                }
              } else {
                const effSpeed = office.phase === 'to_meeting' ? walkSpeed * 1.45 : walkSpeed;
                const step = Math.min(dist, effSpeed * dt);
                office.posX += (dx / dist) * step;
                office.posZ += (dz / dist) * step;
                const moveYaw = Math.atan2(dx, dz);
                office.yaw = shortestAngleLerp(office.yaw, moveYaw, 1 - Math.exp(-10 * dt));
              }
            }
          } else if (office.phase === 'meeting') {
            pose = office.id === activeSpeakerId ? 'coffee' : 'idle';
            office.posX = THREE.MathUtils.damp(office.posX, seat.x, 8, dt);
            office.posZ = THREE.MathUtils.damp(office.posZ, seat.z, 8, dt);
            office.yaw = shortestAngleLerp(office.yaw, seat.yaw, 1 - Math.exp(-8 * dt));
          } else if (office.phase === 'coffee') {
            pose = isOverdrive ? 'overdrive' : 'coffee';
            office.yaw = shortestAngleLerp(office.yaw, spec.coffeeYaw, 1 - Math.exp(-7 * dt));
            office.phaseTimer -= dt * (isOverdrive ? 2.4 : 1);
            if (office.phaseTimer <= 0) {
              office.phase = 'to_desk';
              office.waypoints = [
                [spec.coffeeX, spec.hallwayZ],
                [spec.doorX, spec.hallwayZ],
                [spec.doorX, spec.doorZ],
                [spec.roomExitX, spec.roomExitZ],
                [spec.deskX, spec.deskZ],
              ];
              office.waypointIdx = 0;
            }
          }

          office.rig.root.position.set(office.posX, 0, office.posZ);
          office.rig.root.rotation.y = office.yaw;
          updateRxRobot(office.rig, elapsed, dt, pose);
          // En veliki robotek na barvo: ko pomaga v svoji delavnici, je njegova pisarna prazna.
          const mesto = VRSTNI_RED.indexOf(office.id);
          const odsoten = !!vasRef.current && vasRef.current.stanje().post[mesto] > 0 && vDelavnici(mesto);
          office.mera = THREE.MathUtils.damp(office.mera ?? 1, odsoten ? 0 : 1, 5, dt);
          office.rig.root.scale.multiplyScalar(Math.max(0.0001, office.mera));
          office.rig.root.visible = office.mera > 0.02;
        }

        const badgeEl = labelRefs.current[office.id];
        if (badgeEl) {
          if (!showRobotLabelsRef.current || cinemaModeRef.current) {
            badgeEl.style.opacity = '0';
            badgeEl.style.pointerEvents = 'none';
          } else {
            if (isUnlocked) {
              projectVec.set(office.posX, 2.38, office.posZ);
            } else {
              projectVec.set(office.couchSeatX, 2.02, office.couchSeatZ);
            }
            projectVec.project(camera);
            const visible = projectVec.z < 1 && projectVec.z > -1;
            if (visible) {
              const sx = (projectVec.x * 0.5 + 0.5) * viewW;
              const sy = (-projectVec.y * 0.5 + 0.5) * viewH;
              badgeEl.style.opacity = '1';
              badgeEl.style.pointerEvents = 'auto';
              badgeEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
            } else {
              badgeEl.style.opacity = '0';
              badgeEl.style.pointerEvents = 'none';
            }
          }
        }
      });

      // Animate 3D Studio Wing Showcase Robot & Color Orbs
      studioOrbsGroup.rotation.y = elapsed * 0.55;
      studioShowcaseRig.root.rotation.y = -0.35 + Math.sin(elapsed * 0.65) * 0.55;
      updateRxRobot(studioShowcaseRig, elapsed, dt, isOverdrive ? 'overdrive' : 'idle');

      const studioBadgeEl = studioBadgeRef.current;
      if (studioBadgeEl) {
        if (cinemaModeRef.current) {
          studioBadgeEl.style.opacity = '0';
          studioBadgeEl.style.pointerEvents = 'none';
        } else {
          projectVec.set(STUDIO_X, 3.65, -HQ_D / 2 + 0.5);
          projectVec.project(camera);
          if (projectVec.z < 1 && projectVec.z > -1) {
            const sx = (projectVec.x * 0.5 + 0.5) * viewW;
            const sy = (-projectVec.y * 0.5 + 0.5) * viewH;
            studioBadgeEl.style.opacity = '1';
            studioBadgeEl.style.pointerEvents = 'auto';
            studioBadgeEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            studioBadgeEl.style.opacity = '0';
            studioBadgeEl.style.pointerEvents = 'none';
          }
        }
      }

      const meetingBadgeEl = meetingBadgeRef.current;
      if (meetingBadgeEl) {
        if (cinemaModeRef.current) {
          meetingBadgeEl.style.opacity = '0';
          meetingBadgeEl.style.pointerEvents = 'none';
        } else {
          projectVec.set(BOARD_X, 3.55, -HQ_D / 2 + 0.5);
          projectVec.project(camera);
          if (projectVec.z < 1 && projectVec.z > -1) {
            const sx = (projectVec.x * 0.5 + 0.5) * viewW;
            const sy = (-projectVec.y * 0.5 + 0.5) * viewH;
            meetingBadgeEl.style.opacity = '1';
            meetingBadgeEl.style.pointerEvents = 'auto';
            meetingBadgeEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            meetingBadgeEl.style.opacity = '0';
            meetingBadgeEl.style.pointerEvents = 'none';
          }
        }
      }

      const expansionBadgeEl = expansionBadgeRef.current;
      if (expansionBadgeEl) {
        if (!showRobotLabelsRef.current || cinemaModeRef.current) {
          expansionBadgeEl.style.opacity = '0';
          expansionBadgeEl.style.pointerEvents = 'none';
        } else {
          projectVec.copy(expansionDeck.badgeAnchor);
          projectVec.project(camera);
          if (projectVec.z < 1 && projectVec.z > -1) {
            const sx = (projectVec.x * 0.5 + 0.5) * viewW;
            const sy = (-projectVec.y * 0.5 + 0.5) * viewH;
            expansionBadgeEl.style.opacity = '1';
            expansionBadgeEl.style.pointerEvents = 'auto';
            expansionBadgeEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            expansionBadgeEl.style.opacity = '0';
            expansionBadgeEl.style.pointerEvents = 'none';
          }
        }
      }

      // Project floating 3D countdown badges above active construction sites
      const activeConMap = expansionRef.current.activeConstructions;
      const zoneKeys: ConstructionZoneKey[] = ['skyscraper', 'factory', 'campus'];
      for (let zi = 0; zi < zoneKeys.length; zi++) {
        const zk = zoneKeys[zi];
        const cEl = constructionBadgeRefs.current[zk];
        if (!cEl) continue;
        const isZoneBuilding =
          !cinemaModeRef.current &&
          !previewLockedDemoRef.current &&
          Boolean(activeConMap?.[zk]);
        if (!isZoneBuilding) {
          cEl.style.opacity = '0';
          cEl.style.pointerEvents = 'none';
          continue;
        }
        projectVec.copy(expansionDeck.zoneAnchors[zk]);
        projectVec.project(camera);
        if (projectVec.z < 1 && projectVec.z > -1) {
          const sx = (projectVec.x * 0.5 + 0.5) * viewW;
          const sy = (-projectVec.y * 0.5 + 0.5) * viewH;
          cEl.style.opacity = '1';
          cEl.style.pointerEvents = 'auto';
          cEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        } else {
          cEl.style.opacity = '0';
          cEl.style.pointerEvents = 'none';
        }
      }

      // Project floating 3D VIP Flash Contract badge above the active office robot
      const vipEl = vipBadgeRef.current;
      if (vipEl) {
        const activeVip = vipContractRef.current;
        const vipOffice = activeVip ? offices.get(activeVip.agentId) : undefined;
        if (activeVip && vipOffice && !previewLockedDemoRef.current && !cinemaModeRef.current) {
          projectVec.set(
            vipOffice.posX,
            3.02 + Math.sin(elapsed * 4.2) * 0.12,
            vipOffice.posZ
          );
          projectVec.project(camera);
          if (projectVec.z < 1 && projectVec.z > -1) {
            const sx = (projectVec.x * 0.5 + 0.5) * viewW;
            const sy = (-projectVec.y * 0.5 + 0.5) * viewH;
            vipEl.style.opacity = '1';
            vipEl.style.pointerEvents = 'auto';
            vipEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            vipEl.style.opacity = '0';
            vipEl.style.pointerEvents = 'none';
          }
        } else {
          vipEl.style.opacity = '0';
          vipEl.style.pointerEvents = 'none';
        }
      }

      // Project floating 3D sky badge above the flying Golden Delivery Drone
      const droneEl = droneBadgeRef.current;
      if (droneEl) {
        if (goldenDroneActiveRef.current && !previewLockedDemoRef.current && !cinemaModeRef.current) {
          projectVec.copy(expansionDeck.droneWorldPos);
          projectVec.project(camera);
          if (projectVec.z < 1 && projectVec.z > -1) {
            const sx = (projectVec.x * 0.5 + 0.5) * viewW;
            const sy = (-projectVec.y * 0.5 + 0.5) * viewH;
            droneEl.style.opacity = '1';
            droneEl.style.pointerEvents = 'auto';
            droneEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            droneEl.style.opacity = '0';
            droneEl.style.pointerEvents = 'none';
          }
        } else {
          droneEl.style.opacity = '0';
          droneEl.style.pointerEvents = 'none';
        }
      }

      crateGroup.visible = Boolean(crate);
      const crateEl = crateBadgeRef.current;
      if (crate) {
        crateGroup.position.y = 0.62 + Math.sin(elapsed * 3.4) * 0.14;
        crateBox.rotation.y = elapsed * 1.15;
        crateBandH.rotation.y = elapsed * 1.15;
        crateBandV.rotation.y = elapsed * 1.15;
        crateHalo.scale.setScalar(1 + Math.sin(elapsed * 4.2) * 0.1);

        if (crateEl) {
          projectVec.set(crateGroup.position.x, crateGroup.position.y + 0.95, crateGroup.position.z);
          projectVec.project(camera);
          const sx = (projectVec.x * 0.5 + 0.5) * viewW;
          const sy = (-projectVec.y * 0.5 + 0.5) * viewH;
          crateEl.style.opacity = '1';
          crateEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      } else if (crateEl) {
        crateEl.style.opacity = '0';
      }

      for (let i = activePopups.length - 1; i >= 0; i--) {
        const p = activePopups[i];
        p.age += dt;
        if (p.age >= p.maxAge) {
          p.el.remove();
          activePopups.splice(i, 1);
          continue;
        }
        const prog = p.age / p.maxAge;
        projectVec.set(p.worldX, p.worldY + prog * 1.35, p.worldZ);
        projectVec.project(camera);
        const sx = (projectVec.x * 0.5 + 0.5) * viewW;
        const sy = (-projectVec.y * 0.5 + 0.5) * viewH;
        p.el.style.opacity = String(Math.max(0, 1 - prog * prog));
        p.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(1 + prog * 0.12).toFixed(2)})`;
      }

      if (zlepek && hqGroup.visible) {
        zlepek.korak(dt);
        // od daleč zaobljeni robovi kock niso vidni, zato robotke rišemo z devetkrat lažjimi kockami
        const razdalja = camera.position.distanceTo(controls.target);
        if (lahki ? razdalja < 24 : razdalja > 28) {
          lahki = !lahki;
          robotskeMreze.forEach(([q, polna, lahka]) => { q.geometry = lahki ? lahka : polna; });
        }
      }
      if (igraVasi) {
        igraVasi.slicica(dt);
        // senca pisarn se riše samo, ko so pisarne v kadru, in ne pri vsaki sličici
        sunLight.shadow.autoUpdate = false;
        slicicaN += 1;
        if (hqGroup.visible && slicicaN % (kakovost ? 8 : 3) === 0) sunLight.shadow.needsUpdate = true;
      }
      renderer.render(scene, camera);

      if (isSoftwareGl && isWebGL2 && glCtx) {
        const gl2 = glCtx as WebGL2RenderingContext;
        pendingFence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        timeoutId = window.setTimeout(() => animateFrame(performance.now()), 75);
      } else {
        rafId = window.requestAnimationFrame(animateFrame);
      }
    };
    yield;

    // Ogrevanje: prevajalniki, teksture in mreže gredo na grafiko po malem, še preden igralec mesto vidi.
    if (igraVasi) { const rob: THREE.Object3D[] = []; hqGroup.traverse((o) => { if (o.name.startsWith('rx_astro_')) rob.push(o); }); igraVasi.vz.pisarne(hqGroup, rob); }
    yield* ogrej(renderer, scene, camera, [sunLight, ...(igraVasi ? [igraVasi.svetloba] : [])], igraVasi ? [hqGroup] : []);
    if (igraVasi) vasRef.current?.pripni(igraVasi);
    lastTime = performance.now();
    startedAt = lastTime;

    if (isSoftwareGl) {
      timeoutId = window.setTimeout(() => animateFrame(performance.now()), 30);
    } else {
      rafId = window.requestAnimationFrame(animateFrame);
    }
    yield;

    return () => {
      disposed = true;
      vasRef.current?.pripni(null);
      igraVasi?.dispose();
      zlepek?.dispose();
      robotskeMreze.forEach(([q, polna]) => { q.geometry = polna; });
      applyEcoModeFnRef.current = null;
      unsubscribeStudioAppearances();
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      if (isSoftwareGl && isWebGL2 && glCtx && pendingFence) {
        (glCtx as WebGL2RenderingContext).deleteSync(pendingFence);
        pendingFence = null;
      }
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      activePopups.forEach((p) => p.el.remove());
      activePopups.length = 0;

      offices.forEach((o) => disposeRxRobot(o.rig));
      offices.clear();
      disposeRxRobot(studioShowcaseRig);
      miniBots.forEach((mb) => disposeRxRobot(mb.rig));
      expansionDeck.dispose();
      spatialWings.dispose();
      techCity.dispose();
      geomCache.dispose();

      sceneGeoms.forEach((g) => g.dispose());
      sceneMats.forEach((m) => m.dispose());
      sceneTexs.forEach((t) => t.dispose());
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // sprosti 3D kontekst brskalnika
    };
    })();
    // Mesto gradimo po koščkih: v ozadju po malem in nikoli med drsenjem, po vstopu hitreje.
    const ob = () => { dotik = performance.now(); };
    window.addEventListener('scroll', ob, { capture: true, passive: true });
    window.addEventListener('touchmove', ob, { passive: true });
    window.addEventListener('wheel', ob, { passive: true });
    const korak = () => {
      if (ustavljeno) return;
      const zdaj = performance.now();
      const vOzadju = !aktivnoRef.current;
      if (!vOzadju || zdaj - dotik > 180) {
        const meja = zdaj + (vOzadju ? 8 : 26);
        for (;;) {
          const k = gradnja.next();
          if (k.done) {
            konec = k.value;
            if (konec) {
              zgrajenoRef.current = true;
              applyScreenLangFnRef.current?.(langRef.current);
              applyInnerCoreFnRef.current?.(innerCoreModeRef.current);
              if (ecoModeRef.current !== zacetniEco) applyEcoModeFnRef.current?.(ecoModeRef.current);
              performance.mark('mesto-ok');
              onPripravljenoRef.current?.(true);
            }
            return;
          }
          if (k.value === 'cakaj' || performance.now() > meja) break;
        }
      }
      urnik = window.setTimeout(korak, vOzadju ? 16 : 4);
    };
    const zacetniEco = ecoModeRef.current;
    urnik = window.setTimeout(korak, 0);
    return () => {
      ustavljeno = true;
      window.clearTimeout(urnik);
      window.removeEventListener('scroll', ob, { capture: true });
      window.removeEventListener('touchmove', ob);
      window.removeEventListener('wheel', ob);
      onPripravljenoRef.current?.(false);
      zgrajenoRef.current = false;
      if (konec) konec();
      else zasilno?.();
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#070A0F]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {AGENT_ORDER.map((id) => {
          const state = agents[id];
          const cfg = AGENT_CONFIGS[id];
          const isVisuallyUnlocked = previewLockedDemo
            ? id === 'scout' || Boolean(demoWokenIds[id])
            : state.unlocked;
          const isSelected = selectedAgentId === id;
          const canUnlock = !isVisuallyUnlocked && coins >= cfg.unlockCost;
          const hasScoutAlert = id === 'scout' && isVisuallyUnlocked && pendingApprovalsCount > 0;

          return (
            <button
              key={id}
              ref={(el) => {
                labelRefs.current[id] = el;
              }}
              type="button"
              onClick={() => {
                if (previewLockedDemo && !isVisuallyUnlocked) {
                  soundEngine.playUnlock();
                  setDemoWokenIds((prev) => ({ ...prev, [id]: true }));
                  return;
                }
                if (isVisuallyUnlocked) onTapAgent(id);
                onSelectAgent(id);
              }}
              style={{ opacity: 0, willChange: 'transform, opacity' }}
              className={`pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors shadow-lg ${
                isVisuallyUnlocked
                  ? isSelected
                    ? 'bg-[#101622] border-emerald-400 text-white'
                    : 'bg-[#0C1018]/92 border-white/15 text-neutral-100 hover:border-emerald-400/70'
                  : canUnlock
                    ? 'bg-slate-950/95 border-sky-400/75 text-sky-200 hover:border-emerald-400'
                    : 'bg-[#0C1018]/90 border-white/10 text-neutral-400 hover:border-white/25'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: isVisuallyUnlocked ? cfg.accent : '#475569' }}
              />
              <span className="uppercase tracking-wider font-bold text-[10px]">
                {agentLabels?.[id] ?? id}
              </span>
              {isVisuallyUnlocked ? (
                <>
                  <span className="font-mono text-[10px] text-neutral-300">Lv.{state.level}</span>
                  {state.level >= 10 && (
                    <span
                      className="px-1 py-0.2 rounded font-mono text-[9px] font-bold text-black leading-tight"
                      style={{ backgroundColor: getEvolutionMilestone(state.level).color }}
                    >
                      {getEvolutionBadge(getEvolutionMilestone(state.level), lang)}
                    </span>
                  )}
                </>
              ) : (
                <span className="font-mono text-[10px] text-sky-300">
                  💤 {unlockLabel} · {formatCompact(cfg.unlockCost, 0)} mRX
                </span>
              )}
              {hasScoutAlert && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded bg-amber-500 text-black font-bold text-[10px]">
                  !{pendingApprovalsCount}
                </span>
              )}
            </button>
          );
        })}

        <button
          ref={studioBadgeRef}
          type="button"
          onClick={() => {
            soundEngine.playTap();
            onOpenRobotStudio?.();
          }}
          style={{ opacity: 0, willChange: 'transform, opacity' }}
          className="pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B1322]/95 border border-sky-400/80 text-sky-200 hover:bg-sky-950 hover:border-emerald-400 text-[11px] font-bold tracking-wide shadow-xl transition-colors cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span>
            {lang === 'sl' ? '3D STUDIO · BARVE & PLATNO' : '3D STUDIO · COLORS & STAGE'}
          </span>
        </button>

        <button
          ref={meetingBadgeRef}
          type="button"
          onClick={() => {
            soundEngine.playTap();
            onSelectAgent(null);
            setShowMeetingCard(true);
            focusMeetingRoomFnRef.current?.();
          }}
          style={{ opacity: 0, willChange: 'transform, opacity' }}
          className={`pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-[11px] font-bold tracking-wide shadow-xl transition-colors cursor-pointer ${
            isClockMeetingHour || manualMeetingActive
              ? 'bg-amber-950/95 border-amber-400 text-amber-200 hover:border-emerald-400'
              : 'bg-[#121620]/95 border-amber-400/60 text-amber-200 hover:bg-amber-950/70 hover:border-amber-300'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isClockMeetingHour || manualMeetingActive ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          <span>
            {lang === 'sl'
              ? isClockMeetingHour || manualMeetingActive
                ? 'SEJNA SOBA · SESTANEK V TEKU'
                : 'SEJNA SOBA · 09:00–10:00'
              : isClockMeetingHour || manualMeetingActive
                ? 'BOARDROOM · STANDUP LIVE'
                : 'BOARDROOM · 09:00–10:00'}
          </span>
        </button>

        <button
          ref={expansionBadgeRef}
          type="button"
          onClick={() => {
            soundEngine.playTap();
            onSelectAgent(null);
            onOpenExpansion?.();
          }}
          style={{ opacity: 0, willChange: 'transform, opacity' }}
          className="pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0C1422]/95 border border-cyan-400/70 text-cyan-200 hover:bg-cyan-950 hover:border-emerald-400 text-[11px] font-bold tracking-wide shadow-xl transition-colors cursor-pointer"
        >
          {Object.keys(expansion?.activeConstructions ?? {}).length > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
          )}
          <span>
            {lang === 'sl'
              ? `3D KAMPUS · ${[expansion?.skyscraperUnlocked, expansion?.factoryUnlocked, expansion?.campusUnlocked].filter(Boolean).length}/3 FAZA`
              : `3D CAMPUS · ${[expansion?.skyscraperUnlocked, expansion?.factoryUnlocked, expansion?.campusUnlocked].filter(Boolean).length}/3 BUILT`}
          </span>
        </button>

        {(['skyscraper', 'factory', 'campus'] as const).map((zone) => {
          const activeItem = expansion?.activeConstructions?.[zone];
          const prog = getConstructionProgress(activeItem, nowMs);
          const cfg = CONSTRUCTION_CONFIGS[zone];
          return (
            <button
              key={zone}
              ref={(el) => {
                constructionBadgeRefs.current[zone] = el;
              }}
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onSelectAgent(null);
                focusCampusZoneFnRef.current?.(zone);
                onOpenExpansion?.(zone);
              }}
              style={{ opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
              className="absolute left-0 top-0 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#12161E]/95 border border-amber-400 text-amber-200 hover:bg-amber-950/90 hover:border-emerald-400 text-[11px] font-mono font-bold shadow-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
              <span>{formatCountdownMmSs(prog.remainingSec)}</span>
              <span className="text-emerald-300 text-[10px]">
                · {lang === 'sl' ? 'POSPEŠI »' : `FAST »`} ({cfg.diamondCost}💎)
              </span>
            </button>
          );
        })}

        <button
          ref={vipBadgeRef}
          type="button"
          onClick={() => {
            if (vipContract) {
              triggerVortexFnRef.current?.(vipContract.agentId);
              onCompleteVipContract?.(vipContract.id);
            }
          }}
          style={{
            opacity: 0,
            pointerEvents: vipContract ? 'auto' : 'none',
            willChange: 'transform, opacity',
          }}
          className="absolute left-0 top-0 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-violet-600/95 text-white font-bold text-[11px] tracking-wide shadow-2xl border border-violet-300 hover:bg-violet-500 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>
            {lang === 'sl' ? 'VIP NAROČILO' : 'VIP CONTRACT'} · +
            {vipContract ? formatCompact(vipContract.rewardRx, 0) : '0'} mRX ·{' '}
            {vipContract ? Math.max(1, Math.ceil((vipContract.expiresAt - nowMs) / 1000)) : 0}s
          </span>
        </button>

        <button
          ref={droneBadgeRef}
          type="button"
          onClick={() => {
            if (goldenDroneActive) onClaimGoldenDrone?.();
          }}
          style={{
            opacity: 0,
            pointerEvents: goldenDroneActive ? 'auto' : 'none',
            willChange: 'transform, opacity',
          }}
          className="absolute left-0 top-0 flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-400 text-black font-bold text-[11px] tracking-wide shadow-2xl border border-amber-100 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>✦</span>
          <span>
            {lang === 'sl' ? 'VIP DRON · klikni' : 'VIP DRONE · click'}
          </span>
        </button>

        <button
          hidden={Boolean(vas)}
          ref={crateBadgeRef}
          type="button"
          onClick={() => {
            if (goldenCrate) onCollectCrate(goldenCrate.id);
          }}
          style={{
            opacity: 0,
            pointerEvents: goldenCrate ? 'auto' : 'none',
            willChange: 'transform, opacity',
          }}
          className="absolute left-0 top-0 px-3 py-1 rounded-md bg-amber-400 text-black font-bold text-[11px] tracking-wide shadow-xl border border-amber-200 hover:bg-amber-300 transition-colors"
        >
          ★ {goldenCrateLabel}
        </button>

        <div ref={popupsLayerRef} className="pointer-events-none absolute inset-0" />
      </div>

      {/* Daily 09:00–10:00 Boardroom Meeting Plan Card */}
      {showMeetingCard && (
        <MeetingRoomBriefCard
          lang={lang}
          agents={agents}
          agentLabels={agentLabels}
          rxPerSec={rxPerSec}
          pendingApprovalsCount={pendingApprovalsCount}
          isClockMeetingHour={isClockMeetingHour}
          manualMeetingActive={manualMeetingActive}
          dailyMeetingClaimed={dailyMeetingClaimed}
          onToggleManualMeeting={() => {
            soundEngine.playTap();
            setManualMeetingActive((prev) => {
              const next = !prev;
              if (next) focusMeetingRoomFnRef.current?.();
              return next;
            });
          }}
          onClaimDailyPlan={() => onClaimDailyMeetingBonus?.()}
          onClose={() => setShowMeetingCard(false)}
        />
      )}

      {/* Bottom-right Compact Controls (or discrete Exit Cinema button in Cinema Mode) */}
      {vas ? null : cinemaMode ? (
        <div className="fixed bottom-4 right-4 z-30 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              const order: AtmosphereMode[] = ['day', 'sunset', 'night', 'auto'];
              const next = order[(order.indexOf(atmosphereMode) + 1) % order.length];
              setAtmosphereMode(next);
              try {
                localStorage.setItem('rxhq_atmosphere_mode', next);
              } catch {
                // ignore
              }
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#0E131C]/90 border border-white/15 text-[11px] font-medium text-neutral-200 hover:text-white hover:border-amber-400/70 transition-colors cursor-pointer"
          >
            {atmosphereMode === 'sunset' ? (
              <Sunset className="w-3.5 h-3.5 text-amber-400" />
            ) : atmosphereMode === 'night' ? (
              <Moon className="w-3.5 h-3.5 text-sky-400" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span>
              {atmosphereMode === 'day'
                ? lang === 'sl'
                  ? 'Dan'
                  : 'Day'
                : atmosphereMode === 'sunset'
                  ? lang === 'sl'
                    ? 'Zahod'
                    : 'Sunset'
                  : atmosphereMode === 'night'
                    ? lang === 'sl'
                      ? 'Noč'
                      : 'Night'
                    : lang === 'sl'
                      ? 'Avto'
                      : 'Auto'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onToggleCinemaMode?.();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500/90 hover:bg-emerald-400 text-black text-[11px] font-bold shadow-xl transition-colors cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>{lang === 'sl' ? 'Izhod iz kina' : 'Exit Cinema'}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Mobile (< md): 2-button warm Obsidian & Brass dock + collapsible 3D View Tools popover */}
          <div className="md:hidden fixed bottom-[76px] right-2.5 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                resetCameraFnRef.current?.();
              }}
              title={resetViewLabel}
              aria-label={resetViewLabel}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-[#16130F]/96 border border-[#D6A85A]/30 text-emerald-300 active:scale-95 shadow-[0_8px_20px_rgba(0,0,0,0.55)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setMobileToolsOpen((prev) => !prev);
              }}
              title={lang === 'sl' ? '3D Pogled & Orodja' : '3D View & Tools'}
              aria-label={lang === 'sl' ? '3D Pogled & Orodja' : '3D View & Tools'}
              aria-expanded={mobileToolsOpen}
              className={`min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-xl border text-xs font-bold active:scale-95 shadow-[0_8px_20px_rgba(0,0,0,0.55)] cursor-pointer ${
                mobileToolsOpen
                  ? 'bg-[#251D13] border-[#E6BE73]/75 text-[#FAF6EF]'
                  : 'bg-[#16130F]/96 border-[#D6A85A]/32 text-[#F3D291]'
              }`}
            >
              {mobileToolsOpen ? (
                <X className="w-4 h-4 text-[#E6BE73]" />
              ) : (
                <SlidersHorizontal className="w-4 h-4 text-[#E6BE73]" />
              )}
              <span>{lang === 'sl' ? '3D' : '3D'}</span>
            </button>
          </div>

          {mobileToolsOpen && (
            <div className="md:hidden fixed bottom-[128px] right-2.5 z-30 w-[min(324px,calc(100vw-20px))] rounded-2xl bg-[#16130F]/98 border border-[#D6A85A]/38 shadow-[0_18px_48px_rgba(0,0,0,0.8)] overflow-hidden animate-panel-in">
              <div className="rxhq-brass-hairline h-[1.5px] w-full" aria-hidden="true" />
              <div className="px-3.5 py-2.5 border-b border-[#D6A85A]/18 flex items-center justify-between gap-2 bg-[#1B1611]">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#E6BE73]">
                  {lang === 'sl' ? '3D Pogled & Kamera' : '3D View & Camera'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileToolsOpen(false)}
                  className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-stone-400 hover:text-white cursor-pointer"
                  aria-label={lang === 'sl' ? 'Zapri' : 'Close'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 space-y-2.5">
                {/* 3D Zones / Wings */}
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                    {lang === 'sl' ? 'Skok kamere' : 'Camera Focus'}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        onSelectAgent(null);
                        focusSpatialWingFnRef.current?.('westWing');
                        setMobileToolsOpen(false);
                      }}
                      className="min-h-[42px] px-2.5 rounded-xl bg-[#1F1A14] border border-emerald-400/25 text-xs font-semibold text-emerald-200 inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{lang === 'sl' ? 'Levo krilo' : 'West Wing'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        onSelectAgent(null);
                        focusSpatialWingFnRef.current?.('skyDeck');
                        setMobileToolsOpen(false);
                      }}
                      className="min-h-[42px] px-2.5 rounded-xl bg-[#1F1A14] border border-amber-400/25 text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{lang === 'sl' ? 'Sky-Deck' : 'Sky-Deck'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        onSelectAgent(null);
                        focusSpatialWingFnRef.current?.('eastWing');
                        setMobileToolsOpen(false);
                      }}
                      className="min-h-[42px] px-2.5 rounded-xl bg-[#1F1A14] border border-sky-400/25 text-xs font-semibold text-sky-200 inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      <Rocket className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>{lang === 'sl' ? 'Desno krilo' : 'East Wing'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        onSelectAgent(null);
                        focusCampusFnRef.current?.();
                        setMobileToolsOpen(false);
                      }}
                      className="min-h-[42px] px-2.5 rounded-xl bg-[#1F1A14] border border-cyan-400/25 text-xs font-semibold text-cyan-200 inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      <Building2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>{lang === 'sl' ? 'Kampus' : 'Campus'}</span>
                    </button>
                  </div>
                </div>

                {/* Scene Toggles */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      const order: AtmosphereMode[] = ['day', 'sunset', 'night', 'auto'];
                      const next = order[(order.indexOf(atmosphereMode) + 1) % order.length];
                      setAtmosphereMode(next);
                      try {
                        localStorage.setItem('rxhq_atmosphere_mode', next);
                      } catch {
                        // ignore
                      }
                    }}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1F1A14] border border-[#D6A85A]/25 text-xs font-semibold text-[#FAF6EF] inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
                  >
                    {atmosphereMode === 'sunset' ? (
                      <Sunset className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    ) : atmosphereMode === 'night' ? (
                      <Moon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    ) : (
                      <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    )}
                    <span className="truncate">
                      {atmosphereMode === 'day'
                        ? lang === 'sl'
                          ? 'Dan'
                          : 'Day'
                        : atmosphereMode === 'sunset'
                          ? lang === 'sl'
                            ? 'Zahod'
                            : 'Sunset'
                          : atmosphereMode === 'night'
                            ? lang === 'sl'
                              ? 'Noč'
                              : 'Night'
                            : lang === 'sl'
                              ? 'Avto'
                              : 'Auto'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      setShowRobotLabels((prev) => {
                        const next = !prev;
                        try {
                          localStorage.setItem(LABELS_STORAGE_KEY, next ? '1' : '0');
                        } catch {
                          // ignore
                        }
                        return next;
                      });
                    }}
                    className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 cursor-pointer ${
                      !showRobotLabels
                        ? 'bg-emerald-950/85 border-emerald-400/55 text-emerald-200'
                        : 'bg-[#1F1A14] border-[#D6A85A]/25 text-stone-200'
                    }`}
                  >
                    {showRobotLabels ? (
                      <EyeOff className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate">
                      {lang === 'sl'
                        ? showRobotLabels
                          ? 'Skrij imena'
                          : 'Prikaži imena'
                        : showRobotLabels
                          ? 'Hide names'
                          : 'Show names'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      onSelectAgent(null);
                      setShowMeetingCard((prev) => {
                        const next = !prev;
                        if (next) focusMeetingRoomFnRef.current?.();
                        return next;
                      });
                      setMobileToolsOpen(false);
                    }}
                    className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 cursor-pointer ${
                      showMeetingCard || isClockMeetingHour || manualMeetingActive
                        ? 'bg-amber-950/90 border-amber-400/65 text-amber-200'
                        : 'bg-[#1F1A14] border-[#D6A85A]/25 text-stone-200'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">{lang === 'sl' ? 'Sejna soba' : 'Boardroom'}</span>
                  </button>

                  {onToggleCinemaMode ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        setMobileToolsOpen(false);
                        onToggleCinemaMode();
                      }}
                      className="min-h-[42px] px-2.5 rounded-xl bg-[#1F1A14] border border-violet-400/30 text-xs font-semibold text-violet-200 inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                      <span className="truncate">{lang === 'sl' ? 'Kino način' : 'Cinema'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        setDemoWokenIds({});
                        setPreviewLockedDemo((prev) => !prev);
                      }}
                      className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 cursor-pointer ${
                        previewLockedDemo
                          ? 'bg-indigo-950/90 border-sky-400/65 text-sky-200'
                          : 'bg-[#1F1A14] border-[#D6A85A]/25 text-stone-200'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span className="truncate">{lang === 'sl' ? 'Temne pisarne' : 'Dark demo'}</span>
                    </button>
                  )}
                </div>

                {/* Inner Core Color */}
                <div className="pt-1 border-t border-white/8 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                    {lang === 'sl' ? 'Jedro robotkov' : 'Robot Core'}
                  </span>
                  <div className="inline-flex items-center gap-1">
                    {(
                      [
                        { id: 'ivory', label: lang === 'sl' ? 'Bela' : 'White', swatch: '#ebe7de' },
                        { id: 'roleMain', label: lang === 'sl' ? 'Barva' : 'Color', swatch: '#22c55e' },
                        { id: 'black', label: lang === 'sl' ? 'Črna' : 'Black', swatch: '#07080b' },
                      ] as Array<{ id: InnerCoreColorMode; label: string; swatch: string }>
                    ).map((opt) => {
                      const active = innerCoreMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            onChangeInnerCoreMode(opt.id);
                          }}
                          className={`min-h-[34px] px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            active
                              ? 'bg-emerald-500/20 text-white border border-emerald-400/70'
                              : 'bg-white/[0.04] text-stone-300 border border-white/10'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: opt.swatch }}
                          />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Desktop (md+): Refined warm Obsidian & Brushed Brass inline 3D toolbar */}
          <div className="hidden md:flex fixed bottom-[72px] right-5 z-20 items-center gap-1.5 flex-wrap justify-end">
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                const order: AtmosphereMode[] = ['day', 'sunset', 'night', 'auto'];
                const next = order[(order.indexOf(atmosphereMode) + 1) % order.length];
                setAtmosphereMode(next);
                try {
                  localStorage.setItem('rxhq_atmosphere_mode', next);
                } catch {
                  // ignore
                }
              }}
              title={
                lang === 'sl'
                  ? 'Osvetlitev: Dan / Sončni zahod / Kibernetska noč / Avto'
                  : 'Atmosphere: Day / Sunset / Cyber Night / Auto'
              }
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                atmosphereMode === 'sunset'
                  ? 'bg-orange-950/92 border-amber-400/75 text-amber-200'
                  : atmosphereMode === 'night'
                    ? 'bg-slate-950/95 border-sky-400/75 text-sky-200'
                    : 'bg-[#16130F]/95 border-[#D6A85A]/26 text-stone-200 hover:text-white hover:border-[#E6BE73]/60'
              }`}
            >
              {atmosphereMode === 'sunset' ? (
                <Sunset className="w-3.5 h-3.5 text-amber-400" />
              ) : atmosphereMode === 'night' ? (
                <Moon className="w-3.5 h-3.5 text-sky-400" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span>
                {atmosphereMode === 'day'
                  ? lang === 'sl'
                    ? 'Dan'
                    : 'Day'
                  : atmosphereMode === 'sunset'
                    ? lang === 'sl'
                      ? 'Zahod'
                      : 'Sunset'
                    : atmosphereMode === 'night'
                      ? lang === 'sl'
                        ? 'Noč'
                        : 'Night'
                      : lang === 'sl'
                        ? 'Avto'
                        : 'Auto'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setShowRobotLabels((prev) => {
                  const next = !prev;
                  try {
                    localStorage.setItem(LABELS_STORAGE_KEY, next ? '1' : '0');
                  } catch {
                    // ignore storage errors
                  }
                  return next;
                });
              }}
              title={
                lang === 'sl'
                  ? showRobotLabels
                    ? 'Skrij napise nad glavami robotkov'
                    : 'Prikaži napise nad glavami robotkov'
                  : showRobotLabels
                    ? 'Hide robot nameplates'
                    : 'Show robot nameplates'
              }
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                !showRobotLabels
                  ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200 shadow-lg'
                  : 'bg-[#16130F]/95 border-[#D6A85A]/26 text-stone-200 hover:text-white hover:border-emerald-400/60'
              }`}
            >
              {showRobotLabels ? (
                <EyeOff className="w-3.5 h-3.5 text-stone-300" />
              ) : (
                <Eye className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>
                {lang === 'sl'
                  ? showRobotLabels
                    ? 'Skrij imena'
                    : 'Prikaži imena'
                  : showRobotLabels
                    ? 'Hide names'
                    : 'Show names'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onSelectAgent(null);
                setShowMeetingCard((prev) => {
                  const next = !prev;
                  if (next) focusMeetingRoomFnRef.current?.();
                  return next;
                });
              }}
              title={
                lang === 'sl'
                  ? 'Sejna soba · Vsak dan 09:00–10:00 sestanek robotkov'
                  : 'Boardroom · Daily 09:00–10:00 team standup'
              }
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                showMeetingCard || isClockMeetingHour || manualMeetingActive
                  ? 'bg-amber-950/95 border-amber-400 text-amber-200 shadow-lg'
                  : 'bg-[#16130F]/95 border-[#D6A85A]/26 text-stone-200 hover:text-white hover:border-amber-400/60'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-amber-300" />
              <span>{lang === 'sl' ? 'Sejna soba' : 'Boardroom'}</span>
            </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setEcoMode((prev) => {
                const next = !prev;
                saveEcoMode(next);
                return next;
              });
            }}
            title={
              lang === 'sl'
                ? ecoMode
                  ? 'Eco 3D aktiven (varčen način za hitro delovanje — klikni za HD 3D)'
                  : 'HD 3D aktiven (klikni za varčni Eco 3D način)'
                : ecoMode
                  ? 'Eco 3D active (fast battery-saving mode — click for HD 3D)'
                  : 'HD 3D active (click for fast Eco 3D mode)'
            }
            aria-pressed={ecoMode}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
              ecoMode
                ? 'bg-emerald-500/18 border-emerald-400/55 text-emerald-200 hover:bg-emerald-500/26'
                : 'bg-[#0E131C]/94 border-white/12 text-neutral-300 hover:text-white hover:border-emerald-400/50'
            }`}
          >
            <Leaf className={`w-3.5 h-3.5 ${ecoMode ? 'text-emerald-300' : 'text-neutral-400'}`} />
            <span className="hidden md:inline">{ecoMode ? 'Eco' : 'HD'}</span>
          </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setDemoWokenIds({});
                setPreviewLockedDemo((prev) => !prev);
              }}
              title={
                lang === 'sl'
                  ? 'Predogled temnih zaklenjenih pisarn (ne izbriše napredka)'
                  : 'Preview dark locked offices (keeps your progress)'
              }
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                previewLockedDemo
                  ? 'bg-indigo-950/95 border-sky-400 text-sky-200 shadow-lg'
                  : 'bg-[#16130F]/95 border-[#D6A85A]/26 text-stone-200 hover:text-white hover:border-sky-400/60'
              }`}
            >
              <Moon className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden xl:inline">
                {lang === 'sl'
                  ? previewLockedDemo
                    ? 'Prikaži moje HQ'
                    : 'Test temnih pisarn'
                  : previewLockedDemo
                    ? 'Show my HQ'
                    : 'Dark offices demo'}
              </span>
            </button>

            <div
              className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[#16130F]/95 border border-[#D6A85A]/26"
              title={lang === 'sl' ? 'Barva notranjosti robotkov' : 'Robot inner core color'}
            >
              {(
                [
                  { id: 'ivory', label: lang === 'sl' ? 'Bela' : 'White', swatch: '#ebe7de' },
                  { id: 'roleMain', label: lang === 'sl' ? 'Barva' : 'Color', swatch: '#22c55e' },
                  { id: 'black', label: lang === 'sl' ? 'Črna' : 'Black', swatch: '#07080b' },
                ] as Array<{ id: InnerCoreColorMode; label: string; swatch: string }>
              ).map((opt) => {
                const active = innerCoreMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      onChangeInnerCoreMode(opt.id);
                    }}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/20 text-white border border-emerald-400/70'
                        : 'text-stone-400 hover:text-white border border-transparent'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span className="hidden lg:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#16130F]/95 border border-[#D6A85A]/30">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onSelectAgent(null);
                  focusSpatialWingFnRef.current?.('westWing');
                }}
                title={lang === 'sl' ? 'Levo krilo: Energija & R&D' : 'Left Wing: Energy & R&D'}
                className="px-2 py-1 rounded text-[11px] font-semibold text-emerald-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Zap className="w-3 h-3 text-emerald-400" />
                <span className="hidden xl:inline">{lang === 'sl' ? 'Levo' : 'West'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onSelectAgent(null);
                  focusSpatialWingFnRef.current?.('skyDeck');
                }}
                title={lang === 'sl' ? 'Višinska širitev: Sky-Deck nadstropja' : 'Vertical Expansion: Sky-Deck'}
                className="px-2 py-1 rounded text-[11px] font-semibold text-amber-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Layers className="w-3 h-3 text-amber-400" />
                <span className="hidden xl:inline">{lang === 'sl' ? 'Višina' : 'Sky'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onSelectAgent(null);
                  focusSpatialWingFnRef.current?.('eastWing');
                }}
                title={lang === 'sl' ? 'Desno krilo: Logistika & Tovorna ladja' : 'Right Wing: Logistics & Shuttle'}
                className="px-2 py-1 rounded text-[11px] font-semibold text-sky-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Rocket className="w-3 h-3 text-sky-400" />
                <span className="hidden xl:inline">{lang === 'sl' ? 'Desno' : 'East'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onSelectAgent(null);
                  focusCampusFnRef.current?.();
                }}
                title={lang === 'sl' ? 'Približaj Severni 3D Kampus' : 'Focus North 3D Campus'}
                className="px-2 py-1 rounded text-[11px] font-semibold text-cyan-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Building2 className="w-3 h-3 text-cyan-400" />
                <span className="hidden lg:inline">{lang === 'sl' ? 'Kampus' : 'Campus'}</span>
              </button>
            </div>

            {onToggleCinemaMode && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onToggleCinemaMode();
                }}
                title={
                  lang === 'sl'
                    ? 'Kino način (skrij ves vmesnik za čist 3D pogled)'
                    : 'Cinema Mode (hide HUD for pure 3D view)'
                }
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#16130F]/95 border border-[#D6A85A]/26 text-[11px] font-semibold text-stone-200 hover:text-white hover:border-emerald-400/50 transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-violet-300" />
                <span className="hidden lg:inline">{lang === 'sl' ? 'Kino' : 'Cinema'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => resetCameraFnRef.current?.()}
              title={resetViewLabel}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#16130F]/95 border border-[#D6A85A]/26 text-[11px] font-semibold text-stone-200 hover:text-white hover:border-emerald-400/50 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
              <span>{resetViewLabel}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
