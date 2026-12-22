import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createSafeRenderer } from '../three/safeRenderer';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sparkles, RotateCw, Coffee, Cpu, Zap, Play } from 'lucide-react';
import { AGENT_ORDER } from '../data/agents';
import { createInitialExpansionState, type ExpansionState } from '../data/expansionPhases';
import type { TranslationPack } from '../i18n/translations';
import type { AgentId, Lang } from '../types/bothq';
import { buildHqExpansionDeck, type ExpansionDeckHandle } from '../three/hqExpansionDeck';
import {
  createRxVoxelRobot,
  createVoxelGeometryCache,
  disposeRxRobot,
  getSavedRobotAppearance,
  ROLE_STYLE_CONFIGS,
  setRobotStudioAppearance,
  subscribeRobotAppearances,
  triggerRobotTap,
  updateRxRobot,
  type InnerCoreColorMode,
  type RobotPose,
  type RxVoxelRobotRig,
} from '../three/rxVoxelRobot';
import { HeroStill, No3DChip } from './No3D';
import { useGl3d } from '../three/gl3d';
import { seedRobotPortraits } from '../three/robotPortraitCache';
import { soundEngine } from '../services/sound';
import { getSavedEcoMode } from '../utils/ecoMode';

export type WelcomeStageMode = 'entrance' | 'meeting' | 'squad' | 'office' | 'campus' | 'spotlight';

export interface CapturedHqSnapshots {
  officeUrl: string;
  campusUrl: string;
  robotsCloseUrl: string;
  agentPortraits: Partial<Record<AgentId, string>>;
}

interface WelcomeHero3DStageProps {
  lang: Lang;
  t: TranslationPack;
  mode: WelcomeStageMode;
  spotlightAgent: AgentId;
  innerCoreMode: InnerCoreColorMode;
  waveTriggerNonce: number;
  entranceReplayNonce?: number;
  onChangeMode: (mode: WelcomeStageMode) => void;
  onSelectSpotlightAgent: (id: AgentId) => void;
  onTriggerWave: () => void;
  onReplayEntrance?: () => void;
  onSnapshotsCaptured?: (snaps: CapturedHqSnapshots) => void;
}

// All 6 RXHQ robots aligned shoulder-to-shoulder in ONE crisp horizontal row
const LINEUP_POSITIONS: Array<{ id: AgentId; x: number; z: number; rotY: number }> = [
  { id: 'oracle', x: -3.5, z: 0.05, rotY: 0.12 },
  { id: 'creator', x: -2.1, z: 0.05, rotY: 0.06 },
  { id: 'scout', x: -0.7, z: 0.05, rotY: 0.02 },
  { id: 'manager', x: 0.7, z: 0.05, rotY: -0.02 },
  { id: 'closer', x: 2.1, z: 0.05, rotY: -0.06 },
  { id: 'sparky', x: 3.5, z: 0.05, rotY: -0.12 },
];

// All 6 RXHQ robots seated around the curved executive conference table (100% faces visible to viewer)
const MEETING_SEATS: Record<
  AgentId,
  {
    x: number;
    y: number;
    z: number;
    rotY: number;
    tabletPos: [number, number, number];
    tabletRotY: number;
    mugOffsetX: number;
  }
> = {
  oracle: {
    x: -3.08,
    y: 0.02,
    z: 0.16,
    rotY: 0.52,
    tabletPos: [-2.42, 0.675, 0.56],
    tabletRotY: 0.48,
    mugOffsetX: -0.34,
  },
  creator: {
    x: -1.82,
    y: 0.02,
    z: -0.56,
    rotY: 0.22,
    tabletPos: [-1.52, 0.675, 0.05],
    tabletRotY: 0.2,
    mugOffsetX: -0.3,
  },
  scout: {
    x: -0.62,
    y: 0.02,
    z: -0.76,
    rotY: 0.07,
    tabletPos: [-0.58, 0.675, -0.02],
    tabletRotY: 0.06,
    mugOffsetX: -0.28,
  },
  manager: {
    x: 0.62,
    y: 0.02,
    z: -0.76,
    rotY: -0.07,
    tabletPos: [0.58, 0.675, -0.02],
    tabletRotY: -0.06,
    mugOffsetX: 0.28,
  },
  closer: {
    x: 1.82,
    y: 0.02,
    z: -0.56,
    rotY: -0.22,
    tabletPos: [1.52, 0.675, 0.05],
    tabletRotY: -0.2,
    mugOffsetX: 0.3,
  },
  sparky: {
    x: 3.08,
    y: 0.02,
    z: 0.16,
    rotY: -0.52,
    tabletPos: [2.42, 0.675, 0.56],
    tabletRotY: -0.48,
    mugOffsetX: 0.34,
  },
};

const MEETING_SEAT_ORDER: AgentId[] = ['oracle', 'creator', 'scout', 'manager', 'closer', 'sparky'];

function createFullShowcaseExpansion(): ExpansionState {
  const base = createInitialExpansionState();
  return {
    ...base,
    skyscraperUnlocked: true,
    floors: {
      marketing: true,
      rnd: true,
      serverRoom: true,
    },
    hiredEngineers: 3,
    hiredManagers: 2,
    factoryUnlocked: true,
    conveyors: 3,
    printers3d: 2,
    assemblyLines: 2,
    miniRobotsBuilt: 12,
    campusUnlocked: true,
    coolingTowers: 2,
    solarPlants: 2,
    quantumUnits: 2,
    prestigeCount: 1,
    prestigePermanentMultiplier: 2,
  };
}

function createWarmWoodFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d4aa78';
    ctx.fillRect(0, 0, 512, 512);
    const plankH = 32;
    for (let y = 0; y < 512; y += plankH) {
      const shade = ((y / plankH) % 3) * 8 - 8;
      ctx.fillStyle = `rgb(${210 + shade}, ${168 + shade}, ${122 + shade})`;
      ctx.fillRect(0, y, 512, plankH - 1);
      ctx.fillStyle = 'rgba(72, 46, 24, 0.22)';
      ctx.fillRect(0, y + plankH - 1, 512, 1);
      ctx.fillStyle = 'rgba(110, 70, 35, 0.07)';
      ctx.fillRect(0, y + 8, 512, 3);
      ctx.fillRect(0, y + 20, 512, 2);
      const seamX = ((y * 5) % 420) + 40;
      ctx.fillStyle = 'rgba(72, 46, 24, 0.25)';
      ctx.fillRect(seamX, y, 1, plankH);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createOfficeScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c131d';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('RXHQ · LIVE WORKFLOW', 28, 48);
    ctx.beginPath();
    ctx.arc(110, 148, 58, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(110, 148, 32, 0, Math.PI * 2);
    ctx.stroke();
    const bars = [0.85, 0.68, 0.92, 0.76];
    bars.forEach((v, i) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(210, 92 + i * 32, 260, 16);
      ctx.fillStyle = i % 2 === 0 ? '#4ade80' : '#fbbf24';
      ctx.fillRect(210, 92 + i * 32, Math.round(260 * v), 16);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBoardroomScreenTexture(isSl: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 460);
    grad.addColorStop(0, '#0e131b');
    grad.addColorStop(0.5, '#131b26');
    grad.addColorStop(1, '#0d1419');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 460);

    // Subtle architectural grid
    ctx.strokeStyle = 'rgba(245, 194, 107, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 460);
      ctx.stroke();
    }
    for (let y = 0; y <= 460; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Gold/emerald framing border
    ctx.strokeStyle = 'rgba(245, 194, 107, 0.52)';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 16, 992, 428);

    // Top Header
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(isSl ? 'RXHQ · KONFERENČNI SESTANEK EKIPE' : 'RXHQ · EXECUTIVE BOARDROOM BRIEFING', 44, 66);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('6 / 6 AGENTS ACTIVE', 980, 64);
    ctx.textAlign = 'left';

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(44, 86);
    ctx.lineTo(980, 86);
    ctx.stroke();

    // Left Panel: Production Growth Curve
    ctx.fillStyle = 'rgba(17, 24, 34, 0.78)';
    ctx.fillRect(44, 112, 450, 294);
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.28)';
    ctx.strokeRect(44, 112, 450, 294);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(isSl ? 'PROIZVODNJA & TRG RX' : 'PRODUCTION & RX OUTPUT', 66, 146);

    const pts = [
      [70, 345],
      [135, 318],
      [205, 326],
      [275, 272],
      [345, 232],
      [410, 194],
      [468, 168],
    ];
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Fill area under curve
    ctx.lineTo(468, 378);
    ctx.lineTo(70, 378);
    ctx.closePath();
    const areaGrad = ctx.createLinearGradient(0, 160, 0, 378);
    areaGrad.addColorStop(0, 'rgba(74, 222, 128, 0.28)');
    areaGrad.addColorStop(1, 'rgba(74, 222, 128, 0.02)');
    ctx.fillStyle = areaGrad;
    ctx.fill();

    // Right Panel: 6 Agent Status Bars
    ctx.fillStyle = 'rgba(17, 24, 34, 0.78)';
    ctx.fillRect(524, 112, 456, 294);
    ctx.strokeStyle = 'rgba(245, 194, 107, 0.28)';
    ctx.strokeRect(524, 112, 456, 294);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(isSl ? 'EKIPA 6 RX ROBOTKOV' : '6 RX AGENT SYNC', 548, 146);

    const rows: Array<[string, string, number]> = [
      ['RXDEV1', '#22c55e', 0.96],
      ['ARHITEKT', '#10b981', 0.89],
      ['BANKIR', '#f59e0b', 0.93],
      ['KREATIVC', '#f97316', 0.88],
      ['ANALITIK', '#06b6d4', 0.91],
      ['INŽENIR', '#8b5cf6', 0.95],
    ];
    rows.forEach(([label, hex, val], idx) => {
      const y = 178 + idx * 36;
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(label, 548, y + 12);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(656, y, 294, 14);
      ctx.fillStyle = hex;
      ctx.fillRect(656, y, Math.round(294 * val), 14);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const WelcomeHero3DStage: React.FC<WelcomeHero3DStageProps> = ({
  lang,
  t,
  mode,
  spotlightAgent,
  innerCoreMode,
  waveTriggerNonce,
  entranceReplayNonce = 0,
  onChangeMode,
  onSelectSpotlightAgent,
  onTriggerWave,
  onReplayEntrance,
  onSnapshotsCaptured,
}) => {
  const isSl = lang === 'sl';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<WelcomeStageMode>(mode);
  const spotlightAgentRef = useRef<AgentId>(spotlightAgent);
  const poseRef = useRef<RobotPose>('work');
  const [spotlightPose, setSpotlightPose] = useState<RobotPose>('work');
  const [activeBotBanner, setActiveBotBanner] = useState<AgentId | null>(null);
  const bannerTimerRef = useRef<number>(0);

  const triggerSingleBotRef = useRef<((id: AgentId) => void) | null>(null);
  const triggerWaveRef = useRef<(() => void) | null>(null);
  const replayEntranceRef = useRef<(() => void) | null>(null);
  const onSnapshotsCapturedRef = useRef(onSnapshotsCaptured);
  const onSelectSpotlightAgentRef = useRef(onSelectSpotlightAgent);

  modeRef.current = mode;
  spotlightAgentRef.current = spotlightAgent;
  poseRef.current = spotlightPose;
  onSnapshotsCapturedRef.current = onSnapshotsCaptured;
  onSelectSpotlightAgentRef.current = onSelectSpotlightAgent;

  useEffect(() => {
    if (waveTriggerNonce > 0) {
      triggerWaveRef.current?.();
    }
  }, [waveTriggerNonce]);

  useEffect(() => {
    if (entranceReplayNonce > 0) {
      replayEntranceRef.current?.();
    }
  }, [entranceReplayNonce]);

  useEffect(() => {
    if (mode === 'entrance') {
      replayEntranceRef.current?.();
    } else if (mode === 'spotlight') {
      triggerSingleBotRef.current?.(spotlightAgent);
    }
  }, [mode, spotlightAgent]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const isEco = getSavedEcoMode();
    const renderer = createSafeRenderer(container, {
      antialias: !isSoftwareGl && !isEco,
      powerPreference: isEco ? 'low-power' : 'high-performance',
      alpha: true,
    });
    if (!renderer) return;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    const livePixelRatio = isSoftwareGl || isEco ? 1 : Math.min(window.devicePixelRatio, 1.5);
    renderer.setPixelRatio(livePixelRatio);
    renderer.setSize(width, height);
    renderer.setClearColor(0x181410, 1);
    renderer.shadowMap.enabled = !isSoftwareGl && !isEco;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x181410);
    scene.fog = new THREE.Fog(0x181410, 22, 60);

    // Procedural studio IBL so brushed brass, glass & robot metallic accents catch natural highlights
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    if ('environmentIntensity' in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.65;
    }

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 140);
    if (modeRef.current === 'entrance') {
      camera.position.set(0.45, 1.62, -1.65);
      camera.lookAt(0, 1.04, -5.05);
    } else {
      camera.position.set(0, 2.75, 7.65);
      camera.lookAt(0, 1.02, -0.35);
    }

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackM = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const geomCache = createVoxelGeometryCache();

    // Bright, warm architectural studio lighting (single 512x512 shadow map for fast load & locked 60 FPS)
    const hemiLight = new THREE.HemisphereLight(0xfff4e2, 0x2c221a, 1.24);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe7c8, 1.98);
    sunLight.position.set(10, 16, 11);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(512, 512);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 48;
      sunLight.shadow.camera.left = -14;
      sunLight.shadow.camera.right = 14;
      sunLight.shadow.camera.top = 14;
      sunLight.shadow.camera.bottom = -14;
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);

    const warmRimLight = new THREE.DirectionalLight(0xfbbf24, 0.78);
    warmRimLight.position.set(-10, 7, -8);
    scene.add(warmRimLight);

    const emeraldBounce = new THREE.DirectionalLight(0x4ade80, 0.45);
    emeraldBounce.position.set(7, 3, -9);
    scene.add(emeraldBounce);

    const woodTex = createWarmWoodFloorTexture();
    woodTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.push(woodTex);
    const screenTex = createOfficeScreenTexture();
    screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.push(screenTex);
    const boardroomScreenTex = createBoardroomScreenTexture(isSl);
    boardroomScreenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.push(boardroomScreenTex);

    // =========================================================================
    // GROUP A: SHARED 6-ROBOT SHOWCASE (CONFERENCE ROOM MEETING + SINGLE ROW + SPOTLIGHT)
    // =========================================================================
    const squadGroup = new THREE.Group();
    scene.add(squadGroup);

    const glassMat = trackM(
      new THREE.MeshPhysicalMaterial({
        color: 0xfff5e6,
        transparent: true,
        opacity: 0.16,
        roughness: 0.12,
        metalness: 0.05,
        depthWrite: false,
      })
    );
    const frameMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0x2a231d, roughness: 0.44, metalness: 0.62 })
    );
    const brassAccentMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0xe6b85c, roughness: 0.28, metalness: 0.82 })
    );
    const darkWalnutMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0x563925, roughness: 0.48, metalness: 0.08 })
    );
    const chairLeatherMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0x262220, roughness: 0.72, metalness: 0.08 })
    );
    const chairChromeMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0x3b4250, roughness: 0.34, metalness: 0.8 })
    );

    // -------------------------------------------------------------------------
    // DECOR A1: WIDE WARM OAK GALLERY PODIUM (FOR ALL 6 ROBOTS IN ONE STRAIGHT ROW)
    // -------------------------------------------------------------------------
    const squadStageDecor = new THREE.Group();
    squadStageDecor.visible = false;
    squadGroup.add(squadStageDecor);

    const lineupPlinth = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(10.6, 0.42, 6.2)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x221b16, roughness: 0.72, metalness: 0.16 }))
    );
    lineupPlinth.position.set(0, -0.22, 0.55);
    lineupPlinth.receiveShadow = true;
    squadStageDecor.add(lineupPlinth);

    const lineupOakTop = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(10.2, 0.06, 5.8)),
      trackM(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.56, metalness: 0.05 }))
    );
    lineupOakTop.position.set(0, 0.01, 0.55);
    lineupOakTop.receiveShadow = true;
    squadStageDecor.add(lineupOakTop);

    // Clean brushed-brass front & side perimeter trim + glowing emerald alignment strip under the 6 robots
    const frontBrassBar = new THREE.Mesh(trackG(new THREE.BoxGeometry(10.28, 0.055, 0.07)), brassAccentMat);
    frontBrassBar.position.set(0, 0.04, 3.45);
    squadStageDecor.add(frontBrassBar);

    const rearBrassBar = new THREE.Mesh(trackG(new THREE.BoxGeometry(10.28, 0.055, 0.07)), brassAccentMat);
    rearBrassBar.position.set(0, 0.04, -2.35);
    squadStageDecor.add(rearBrassBar);

    const lineupEmeraldLine = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(8.6, 0.018, 0.06)),
      trackM(
        new THREE.MeshBasicMaterial({
          color: 0x4ade80,
          transparent: true,
          opacity: 0.55,
        })
      )
    );
    lineupEmeraldLine.position.set(0, 0.045, 0.78);
    squadStageDecor.add(lineupEmeraldLine);

    // Panoramic linear architectural glass backdrop behind the straight row of 6 robots
    for (let i = -3; i <= 3; i++) {
      const paneGroup = new THREE.Group();
      paneGroup.position.set(i * 1.42, 1.4, -2.2);
      paneGroup.add(new THREE.Mesh(trackG(new THREE.BoxGeometry(1.34, 2.6, 0.05)), glassMat));
      const postL = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.06, 2.66, 0.09)), frameMat);
      postL.position.x = -0.69;
      paneGroup.add(postL);
      const topBar = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.42, 0.07, 0.09)), frameMat);
      topBar.position.y = 1.3;
      paneGroup.add(topBar);
      squadStageDecor.add(paneGroup);
    }

    // -------------------------------------------------------------------------
    // DECOR A0: TRUE HEXAGONAL 3D STUDIO ROOM + 6 SPACED PC WORKSTATIONS
    // 6-sided glass & walnut architectural studio room; RXDEV1 walks around its
    // desk and sits down at its computer just like the other 5 robots!
    // -------------------------------------------------------------------------
    const entranceStageDecor = new THREE.Group();
    entranceStageDecor.visible = modeRef.current === 'entrance';
    squadGroup.add(entranceStageDecor);

    const hexCenterZ = -0.15;
    const hexFloorR = 5.42;

    // Wide Architectural Hexagonal Studio Platform (flat edges at North & South)
    const entHexPlinth = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(5.68, 5.94, 0.4, 6)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x1e1813, roughness: 0.72, metalness: 0.16 }))
    );
    entHexPlinth.rotation.y = Math.PI / 6;
    entHexPlinth.position.set(0, -0.21, hexCenterZ);
    entHexPlinth.receiveShadow = true;
    entranceStageDecor.add(entHexPlinth);

    const entHexOak = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(hexFloorR, hexFloorR, 0.06, 6)),
      trackM(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.54, metalness: 0.05 }))
    );
    entHexOak.rotation.y = Math.PI / 6;
    entHexOak.position.set(0, 0.01, hexCenterZ);
    entHexOak.receiveShadow = true;
    entranceStageDecor.add(entHexOak);

    // Brushed-Brass Hexagonal Perimeter Rim (RingGeometry with rotation.x = -PI/2 already has flat North/South edges matching entHexOak)
    const entHexBrassRim = new THREE.Mesh(
      trackG(new THREE.RingGeometry(5.32, 5.44, 6)),
      trackM(
        new THREE.MeshStandardMaterial({
          color: 0xe6b85c,
          roughness: 0.28,
          metalness: 0.82,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      )
    );
    entHexBrassRim.rotation.x = -Math.PI / 2;
    entHexBrassRim.position.set(0, 0.046, hexCenterZ);
    entranceStageDecor.add(entHexBrassRim);

    // Glowing Inner Emerald Hexagonal Inlay Ring connecting all 6 workstations (concentric with oak hex)
    const hexFloorRingMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const hexFloorRing = new THREE.Mesh(trackG(new THREE.RingGeometry(1.94, 2.04, 6)), hexFloorRingMat);
    hexFloorRing.rotation.x = -Math.PI / 2;
    hexFloorRing.position.set(0, 0.049, hexCenterZ);
    entranceStageDecor.add(hexFloorRing);

    // Dark obsidian recessed entrance runway leading from the North hex portal to the hex center
    const portalZ = -4.78;
    const runwayBed = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(1.82, 0.024, 5.15)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x15110d, roughness: 0.45, metalness: 0.35 }))
    );
    runwayBed.position.set(0, 0.045, -2.52);
    entranceStageDecor.add(runwayBed);

    for (const side of [-1, 1]) {
      const runwayRail = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.05, 0.03, 5.18)), brassAccentMat);
      runwayRail.position.set(side * 0.91, 0.049, -2.52);
      entranceStageDecor.add(runwayRail);
    }

    // 5 sequential illuminated emerald floor chevrons that sweep forward beneath RXDEV1's footsteps
    const runwayStrips: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < 5; i++) {
      const stripMat = trackM(
        new THREE.MeshBasicMaterial({
          color: 0x4ade80,
          transparent: true,
          opacity: 0.12,
        })
      );
      runwayStrips.push(stripMat);
      const strip = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.34, 0.018, 0.13)), stripMat);
      strip.position.set(0, 0.062, -4.42 + i * 1.0);
      entranceStageDecor.add(strip);
    }

    // Glowing Hexagonal Center Core Pad where RXDEV1 pauses to trigger the team welcome wave
    const centerWelcomeRingMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
      })
    );
    const centerWelcomeRing = new THREE.Mesh(trackG(new THREE.RingGeometry(0.68, 0.84, 6)), centerWelcomeRingMat);
    centerWelcomeRing.rotation.x = -Math.PI / 2;
    centerWelcomeRing.position.set(0, 0.052, 0.02);
    entranceStageDecor.add(centerWelcomeRing);

    // =========================================================================
    // TRUE 6-SIDED HEXAGONAL STUDIO ROOM WALLS (3 FULL REAR WALLS + 2 LOW CUTAWAY RAILS)
    // Exact hex vertices at R = 5.36 centered at (0, -0.15):
    //   North edge: (-2.68, -4.78) <-> (+2.68, -4.78) [Portal Wall]
    //   NW edge:    (-5.36, -0.15) <-> (-2.68, -4.78) [Angled +60° Glass/Walnut Wall]
    //   NE edge:    (+2.68, -4.78) <-> (+5.36, -0.15) [Angled -60° Glass/Walnut Wall]
    //   SW/SE edges: low sleek cutaway glass-brass rails so camera sightlines stay 100% open!
    // =========================================================================
    const hexRoomWallH = 2.95;
    const hexCornerPositions: Array<[number, number, boolean]> = [
      [-5.34, hexCenterZ, true],
      [-2.67, portalZ, true],
      [2.67, portalZ, true],
      [5.34, hexCenterZ, true],
      [-2.67, hexCenterZ + 4.62, false],
      [2.67, hexCenterZ + 4.62, false],
    ];
    const tallHexPillarGeom = trackG(new THREE.BoxGeometry(0.24, hexRoomWallH + 0.16, 0.24));
    const tallHexPillarBrassGeom = trackG(new THREE.BoxGeometry(0.27, 0.08, 0.27));
    const lowHexPostGeom = trackG(new THREE.BoxGeometry(0.16, 0.56, 0.16));

    hexCornerPositions.forEach(([px, pz, isTall]) => {
      if (isTall) {
        const col = new THREE.Mesh(tallHexPillarGeom, frameMat);
        col.position.set(px, (hexRoomWallH + 0.16) / 2, pz);
        col.castShadow = true;
        entranceStageDecor.add(col);
        const cap = new THREE.Mesh(tallHexPillarBrassGeom, brassAccentMat);
        cap.position.set(px, hexRoomWallH + 0.06, pz);
        entranceStageDecor.add(cap);
      } else {
        const post = new THREE.Mesh(lowHexPostGeom, frameMat);
        post.position.set(px, 0.3, pz);
        entranceStageDecor.add(post);
      }
    });

    // Angled North-West (+60°) & North-East (-60°) Panoramic Hexagonal Glass & Walnut Walls
    const hexCoveMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.42,
      })
    );
    for (const side of [-1, 1]) {
      const angledWall = new THREE.Group();
      angledWall.position.set(side * 4.005, 0, (hexCenterZ + portalZ) / 2);
      angledWall.rotation.y = -side * (Math.PI / 3);

      const wallLen = 5.34;
      // Lower walnut wainscoting + brushed-brass dado rail
      const wainscot = new THREE.Mesh(trackG(new THREE.BoxGeometry(wallLen, 0.64, 0.15)), darkWalnutMat);
      wainscot.position.y = 0.34;
      wainscot.receiveShadow = true;
      angledWall.add(wainscot);

      const dadoBrass = new THREE.Mesh(trackG(new THREE.BoxGeometry(wallLen, 0.045, 0.18)), brassAccentMat);
      dadoBrass.position.y = 0.67;
      angledWall.add(dadoBrass);

      // Panoramic studio glass window
      const pane = new THREE.Mesh(trackG(new THREE.BoxGeometry(wallLen - 0.1, hexRoomWallH - 0.72, 0.06)), glassMat);
      pane.position.y = 0.68 + (hexRoomWallH - 0.72) / 2;
      angledWall.add(pane);

      // Vertical architectural mullions splitting each angled hex wall into 3 crisp bays
      for (const mx of [-0.9, 0.9]) {
        const mullion = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.08, hexRoomWallH, 0.12)), frameMat);
        mullion.position.set(mx, hexRoomWallH / 2, 0);
        angledWall.add(mullion);
      }

      // Upper studio fascia beam + glowing emerald cove strip + brass crown trim
      const topFascia = new THREE.Mesh(trackG(new THREE.BoxGeometry(wallLen + 0.06, 0.22, 0.18)), frameMat);
      topFascia.position.y = hexRoomWallH;
      angledWall.add(topFascia);

      const topBrass = new THREE.Mesh(trackG(new THREE.BoxGeometry(wallLen, 0.042, 0.2)), brassAccentMat);
      topBrass.position.y = hexRoomWallH - 0.12;
      angledWall.add(topBrass);

      const coveStrip = new THREE.Mesh(trackG(new THREE.BoxGeometry(wallLen - 0.3, 0.036, 0.05)), hexCoveMat);
      coveStrip.position.set(0, hexRoomWallH - 0.04, 0.1);
      angledWall.add(coveStrip);

      entranceStageDecor.add(angledWall);

      // Low cutaway glass & brass architectural railing on SW & SE hex edges (keeps camera sightlines 100% clear!)
      const frontSideRail = new THREE.Group();
      frontSideRail.position.set(side * 4.005, 0, hexCenterZ + 2.31);
      frontSideRail.rotation.y = side * (Math.PI / 3);

      const lowGlass = new THREE.Mesh(trackG(new THREE.BoxGeometry(wallLen - 0.14, 0.44, 0.05)), glassMat);
      lowGlass.position.y = 0.26;
      frontSideRail.add(lowGlass);

      const lowTopBar = new THREE.Mesh(trackG(new THREE.BoxGeometry(wallLen - 0.08, 0.045, 0.09)), brassAccentMat);
      lowTopBar.position.y = 0.5;
      frontSideRail.add(lowTopBar);

      entranceStageDecor.add(frontSideRail);
    }

    // North Hexagonal Portal Wall at z = -4.78 with twin sliding glass & brass doors
    for (const side of [-1, 1]) {
      // Flanking glass & walnut wall segments connecting portal frame (±1.42) to hex corners (±2.67)
      const flankW = 1.24;
      const flankX = side * 2.04;
      const sideWallGlass = new THREE.Mesh(trackG(new THREE.BoxGeometry(flankW, hexRoomWallH - 0.72, 0.06)), glassMat);
      sideWallGlass.position.set(flankX, 0.68 + (hexRoomWallH - 0.72) / 2, portalZ);
      entranceStageDecor.add(sideWallGlass);

      const sideWallBase = new THREE.Mesh(trackG(new THREE.BoxGeometry(flankW, 0.64, 0.15)), darkWalnutMat);
      sideWallBase.position.set(flankX, 0.34, portalZ);
      entranceStageDecor.add(sideWallBase);

      const sideDado = new THREE.Mesh(trackG(new THREE.BoxGeometry(flankW, 0.045, 0.18)), brassAccentMat);
      sideDado.position.set(flankX, 0.67, portalZ);
      entranceStageDecor.add(sideDado);

      const sideTopBeam = new THREE.Mesh(trackG(new THREE.BoxGeometry(flankW + 0.08, 0.22, 0.18)), frameMat);
      sideTopBeam.position.set(flankX, hexRoomWallH, portalZ);
      entranceStageDecor.add(sideTopBeam);

      // Portal Frame Pillar flanking the 2.68m doorway
      const pillar = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.22, hexRoomWallH + 0.14, 0.26)), frameMat);
      pillar.position.set(side * 1.42, (hexRoomWallH + 0.14) / 2, portalZ);
      pillar.castShadow = true;
      entranceStageDecor.add(pillar);

      const pillarBrass = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.048, hexRoomWallH, 0.28)), brassAccentMat);
      pillarBrass.position.set(side * 1.31, hexRoomWallH / 2, portalZ);
      entranceStageDecor.add(pillarBrass);
    }

    const portalHeader = new THREE.Mesh(trackG(new THREE.BoxGeometry(3.12, 0.34, 0.3)), frameMat);
    portalHeader.position.set(0, hexRoomWallH, portalZ);
    entranceStageDecor.add(portalHeader);

    const portalHeaderBrass = new THREE.Mesh(trackG(new THREE.BoxGeometry(3.02, 0.052, 0.32)), brassAccentMat);
    portalHeaderBrass.position.set(0, hexRoomWallH - 0.17, portalZ);
    entranceStageDecor.add(portalHeaderBrass);

    const portalBeaconMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.45,
      })
    );
    const portalBeacon = new THREE.Mesh(trackG(new THREE.BoxGeometry(2.44, 0.058, 0.08)), portalBeaconMat);
    portalBeacon.position.set(0, hexRoomWallH - 0.04, portalZ + 0.15);
    entranceStageDecor.add(portalBeacon);

    const alcoveBackdrop = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(3.0, 3.05, 0.12)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x16120e, roughness: 0.8, metalness: 0.15 }))
    );
    alcoveBackdrop.position.set(0, 1.52, portalZ - 1.38);
    entranceStageDecor.add(alcoveBackdrop);

    const alcoveHaloMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.22,
      })
    );
    const alcoveHalo = new THREE.Mesh(trackG(new THREE.PlaneGeometry(2.15, 2.3)), alcoveHaloMat);
    alcoveHalo.position.set(0, 1.38, portalZ - 1.29);
    entranceStageDecor.add(alcoveHalo);

    // Twin Animated Sliding Frosted-Glass & Brass Studio Doors
    const doorGlassMat = trackM(
      new THREE.MeshPhysicalMaterial({
        color: 0xdff7ec,
        transparent: true,
        opacity: 0.34,
        roughness: 0.18,
        metalness: 0.1,
        depthWrite: false,
      })
    );
    const buildSlidingDoor = (side: -1 | 1) => {
      const door = new THREE.Group();
      door.position.set(side * 0.65, 1.4, portalZ + 0.02);
      const pane = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.28, 2.66, 0.05)), doorGlassMat);
      door.add(pane);
      const topRail = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.3, 0.085, 0.08)), frameMat);
      topRail.position.y = 1.31;
      door.add(topRail);
      const botRail = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.3, 0.11, 0.08)), frameMat);
      botRail.position.y = -1.3;
      door.add(botRail);
      const midBrass = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.28, 0.045, 0.07)), brassAccentMat);
      midBrass.position.y = -0.1;
      door.add(midBrass);
      const edgeGlow = new THREE.Mesh(
        trackG(new THREE.BoxGeometry(0.036, 2.58, 0.075)),
        portalBeaconMat
      );
      edgeGlow.position.x = -side * 0.63;
      door.add(edgeGlow);
      return door;
    };
    const entranceDoorL = buildSlidingDoor(-1);
    const entranceDoorR = buildSlidingDoor(1);
    entranceStageDecor.add(entranceDoorL);
    entranceStageDecor.add(entranceDoorR);

    // =========================================================================
    // 6 SPACED INDIVIDUAL HEXAGONAL COMPUTER WORKSTATIONS (100% VISIBLE!)
    // Every robot sits cleanly behind its own desktop PC monitor & keyboard!
    // =========================================================================
    const makeHexSlot = (
      rx: number,
      rz: number,
      dx: number,
      dz: number,
      watchPortalRotY: number
    ) => {
      const workRotY = Math.atan2(dx - rx, dz - rz);
      return {
        robotPos: new THREE.Vector3(rx, 0.02, rz),
        deskPos: [dx, dz] as [number, number],
        deskRotY: workRotY,
        watchPortalRotY,
        workRotY,
      };
    };

    const ENTRANCE_HEX_SLOTS: Record<
      AgentId,
      {
        robotPos: THREE.Vector3;
        deskPos: [number, number];
        deskRotY: number;
        watchPortalRotY: number;
        workRotY: number;
      }
    > = {
      creator: makeHexSlot(-1.62, -2.18, -1.32, -1.42, 0.98),
      manager: makeHexSlot(1.62, -2.18, 1.32, -1.42, -0.98),
      oracle: makeHexSlot(-3.65, -0.18, -2.82, -0.15, 1.05),
      closer: makeHexSlot(3.65, -0.18, 2.82, -0.15, -1.05),
      sparky: makeHexSlot(-2.48, 1.72, -1.68, 1.42, 0.72),
      scout: makeHexSlot(2.48, 1.72, 1.68, 1.42, 0),
    };
    const ENTRANCE_GREET_ORDER: Array<Exclude<AgentId, 'scout'>> = [
      'creator',
      'manager',
      'closer',
      'sparky',
      'oracle',
    ];

    // Shared geometries for all 6 sleek walnut & brushed-brass desktop PC stations + swivel chairs
    const hexDeskTopGeom = trackG(new THREE.BoxGeometry(1.22, 0.065, 0.58));
    const hexDeskBrassGeom = trackG(new THREE.BoxGeometry(1.26, 0.024, 0.62));
    const hexDeskLegGeom = trackG(new THREE.BoxGeometry(0.08, 0.54, 0.44));
    const hexPcMatGeom = trackG(new THREE.BoxGeometry(0.76, 0.012, 0.28));
    const hexKeyboardGeom = trackG(new THREE.BoxGeometry(0.42, 0.022, 0.14));
    const hexMouseGeom = trackG(new THREE.BoxGeometry(0.07, 0.02, 0.1));
    const hexMonStandGeom = trackG(new THREE.BoxGeometry(0.07, 0.18, 0.05));
    const hexMonBaseGeom = trackG(new THREE.BoxGeometry(0.24, 0.018, 0.16));
    const hexMonFrameGeom = trackG(new THREE.BoxGeometry(0.62, 0.34, 0.036));
    const hexMonScreenGeom = trackG(new THREE.PlaneGeometry(0.56, 0.28));
    const hexChairSeatGeom = trackG(new THREE.BoxGeometry(0.5, 0.075, 0.48));
    const hexChairBackGeom = trackG(new THREE.BoxGeometry(0.48, 0.56, 0.075));
    const hexChairStemGeom = trackG(new THREE.CylinderGeometry(0.04, 0.05, 0.34, 10));
    const hexChairBaseGeom = trackG(new THREE.CylinderGeometry(0.29, 0.32, 0.04, 12));

    const hexDeskGlowMats: Partial<Record<AgentId, THREE.MeshBasicMaterial>> = {};

    AGENT_ORDER.forEach((id) => {
      const slot = ENTRANCE_HEX_SLOTS[id];
      const roleHex = ROLE_STYLE_CONFIGS[id].gColor;

      // Desk local -Z points directly toward the robot; local +Z points away toward hex center
      const deskGroup = new THREE.Group();
      deskGroup.position.set(slot.deskPos[0], 0.04, slot.deskPos[1]);
      deskGroup.rotation.y = slot.deskRotY;

      const top = new THREE.Mesh(hexDeskTopGeom, darkWalnutMat);
      top.position.y = 0.56;
      top.castShadow = true;
      top.receiveShadow = true;
      deskGroup.add(top);

      const trim = new THREE.Mesh(hexDeskBrassGeom, brassAccentMat);
      trim.position.y = 0.535;
      deskGroup.add(trim);

      for (const lx of [-0.5, 0.5]) {
        const leg = new THREE.Mesh(hexDeskLegGeom, chairChromeMat);
        leg.position.set(lx, 0.27, 0);
        deskGroup.add(leg);
      }

      // Desk mat, keyboard & mouse positioned cleanly on the robot's side (-Z)
      const deskMatMesh = new THREE.Mesh(hexPcMatGeom, chairLeatherMat);
      deskMatMesh.position.set(0, 0.598, -0.11);
      deskGroup.add(deskMatMesh);

      const keyboard = new THREE.Mesh(hexKeyboardGeom, frameMat);
      keyboard.position.set(-0.07, 0.614, -0.14);
      deskGroup.add(keyboard);

      const mouse = new THREE.Mesh(hexMouseGeom, frameMat);
      mouse.position.set(0.24, 0.612, -0.14);
      deskGroup.add(mouse);

      // Sleek Desktop Computer Monitor facing the robot (-Z face glows with screen!)
      const monBase = new THREE.Mesh(hexMonBaseGeom, chairChromeMat);
      monBase.position.set(0, 0.602, 0.13);
      deskGroup.add(monBase);

      const monStand = new THREE.Mesh(hexMonStandGeom, chairChromeMat);
      monStand.position.set(0, 0.69, 0.14);
      deskGroup.add(monStand);

      const monFrame = new THREE.Mesh(hexMonFrameGeom, frameMat);
      monFrame.position.set(0, 0.85, 0.11);
      monFrame.rotation.x = 0.08;
      deskGroup.add(monFrame);

      const glowMat = trackM(
        new THREE.MeshBasicMaterial({
          color: roleHex,
          transparent: true,
          opacity: id === 'scout' ? 0.32 : 0.85,
        })
      );
      hexDeskGlowMats[id] = glowMat;

      // Glowing monitor display facing the seated robot (-Z side)
      const monScreen = new THREE.Mesh(hexMonScreenGeom, glowMat);
      monScreen.position.set(0, 0.85, 0.09);
      monScreen.rotation.y = Math.PI;
      monScreen.rotation.x = -0.08;
      deskGroup.add(monScreen);

      // Subtle glowing role accent bar on the rear (+Z) of the monitor & desk edge
      const rearAccent = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.36, 0.026, 0.015)), glowMat);
      rearAccent.position.set(0, 0.86, 0.132);
      deskGroup.add(rearAccent);

      const frontGlowStrip = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.96, 0.022, 0.022)), glowMat);
      frontGlowStrip.position.set(0, 0.56, 0.305);
      deskGroup.add(frontGlowStrip);

      entranceStageDecor.add(deskGroup);

      // Executive Swivel Chair positioned behind the robot, aligned with its desk!
      const chair = new THREE.Group();
      chair.position.set(slot.robotPos.x, 0.04, slot.robotPos.z);
      chair.rotation.y = slot.workRotY;
      const seat = new THREE.Mesh(hexChairSeatGeom, chairLeatherMat);
      seat.position.y = 0.35;
      chair.add(seat);
      const back = new THREE.Mesh(hexChairBackGeom, chairLeatherMat);
      back.position.set(0, 0.64, -0.24);
      back.rotation.x = -0.1;
      chair.add(back);
      const backBrass = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.46, 0.032, 0.082)), brassAccentMat);
      backBrass.position.set(0, 0.92, -0.27);
      chair.add(backBrass);
      const stem = new THREE.Mesh(hexChairStemGeom, chairChromeMat);
      stem.position.y = 0.18;
      chair.add(stem);
      const base = new THREE.Mesh(hexChairBaseGeom, brassAccentMat);
      base.position.y = 0.02;
      chair.add(base);
      entranceStageDecor.add(chair);
    });

    // Subtle pulsing emerald arrival beacon at RXDEV1's 6th hexagonal PC workstation
    const scoutDeskBeaconMat = trackM(
      new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    const scoutDeskBeacon = new THREE.Mesh(trackG(new THREE.RingGeometry(0.58, 0.72, 24)), scoutDeskBeaconMat);
    scoutDeskBeacon.rotation.x = -Math.PI / 2;
    scoutDeskBeacon.position.set(
      ENTRANCE_HEX_SLOTS.scout.robotPos.x,
      0.052,
      ENTRANCE_HEX_SLOTS.scout.robotPos.z
    );
    entranceStageDecor.add(scoutDeskBeacon);

    // Cozy Front-Left Side Play Corner (Kotiček za male robotke) — safely off to the side!
    const playCornerCenter = new THREE.Vector3(-1.92, 0.04, 3.38);
    const playMatMesh = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.92, 0.96, 0.024, 24)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x26201a, roughness: 0.88, metalness: 0.04 }))
    );
    playMatMesh.position.set(playCornerCenter.x, 0.052, playCornerCenter.z);
    playMatMesh.receiveShadow = true;
    entranceStageDecor.add(playMatMesh);

    const playMatRim = new THREE.Mesh(
      trackG(new THREE.RingGeometry(0.88, 0.95, 24)),
      trackM(new THREE.MeshStandardMaterial({ color: 0xe6b85c, roughness: 0.3, metalness: 0.8, side: THREE.DoubleSide }))
    );
    playMatRim.rotation.x = -Math.PI / 2;
    playMatRim.position.set(playCornerCenter.x, 0.066, playCornerCenter.z);
    entranceStageDecor.add(playMatRim);

    // Mini colorful voxel building blocks resting calmly in the center of the play mat
    const toyBlockGeom = trackG(new THREE.BoxGeometry(0.13, 0.13, 0.13));
    const toyColors = [0x4ade80, 0xfbbf24, 0x38bdf8];
    const toyStaticOffsets: Array<[number, number, number, number]> = [
      [-0.1, 0.13, 0.05, 0.25],
      [0.09, 0.13, 0.07, -0.35],
      [0.0, 0.26, 0.06, 0.5],
    ];
    toyStaticOffsets.forEach(([ox, oy, oz, ry], idx) => {
      const blk = new THREE.Mesh(
        toyBlockGeom,
        trackM(
          new THREE.MeshStandardMaterial({
            color: toyColors[idx],
            emissive: toyColors[idx],
            emissiveIntensity: 0.22,
            roughness: 0.35,
            metalness: 0.2,
          })
        )
      );
      blk.position.set(playCornerCenter.x + ox, oy, playCornerCenter.z + oz);
      blk.rotation.y = ry;
      blk.castShadow = true;
      entranceStageDecor.add(blk);
    });

    // Floating holographic toy cube that the 3 mini robots gently toss back and forth in their side corner
    const playToyOrb = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(0.14, 0.14, 0.14)),
      trackM(
        new THREE.MeshStandardMaterial({
          color: 0x4ade80,
          emissive: 0x4ade80,
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.35,
        })
      )
    );
    playToyOrb.position.set(playCornerCenter.x, 0.44, playCornerCenter.z);
    entranceStageDecor.add(playToyOrb);

    // -------------------------------------------------------------------------
    // DECOR A2: EXECUTIVE GLASS CONFERENCE ROOM (ALL 6 ROBOTS AT A LIVE MEETING!)
    // -------------------------------------------------------------------------
    const meetingStageDecor = new THREE.Group();
    squadGroup.add(meetingStageDecor);

    const confPlinth = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(12.6, 0.38, 8.2)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x201a15, roughness: 0.74, metalness: 0.14 }))
    );
    confPlinth.position.set(0, -0.19, 0.0);
    confPlinth.receiveShadow = true;
    meetingStageDecor.add(confPlinth);

    const confFloor = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(12.2, 0.06, 7.8)),
      trackM(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.54, metalness: 0.04 }))
    );
    confFloor.position.set(0, 0.01, 0.0);
    confFloor.receiveShadow = true;
    meetingStageDecor.add(confFloor);

    // Warm espresso woven boardroom rug with subtle brass border frame (offset Y to avoid Z-fighting)
    const confRugBorder = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(9.05, 0.02, 5.15)),
      brassAccentMat
    );
    confRugBorder.position.set(0, 0.048, 0.35);
    meetingStageDecor.add(confRugBorder);

    const confRug = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(8.92, 0.024, 5.02)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x2b241f, roughness: 0.9, metalness: 0.02 }))
    );
    confRug.position.set(0, 0.054, 0.35);
    confRug.receiveShadow = true;
    meetingStageDecor.add(confRug);

    // Rear Architectural Feature Wall: Slatted acoustic walnut center + flanking floor-to-ceiling glass bays
    const backWallPanel = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(4.85, 3.05, 0.16)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.62, metalness: 0.08 }))
    );
    backWallPanel.position.set(0, 1.54, -3.52);
    backWallPanel.receiveShadow = true;
    meetingStageDecor.add(backWallPanel);

    // Subtle vertical wooden acoustic slats flanking the boardroom presentation screen
    for (let sx = -2.25; sx <= 2.25; sx += 0.25) {
      const slat = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.06, 2.96, 0.04)), darkWalnutMat);
      slat.position.set(sx, 1.54, -3.42);
      meetingStageDecor.add(slat);
    }

    // Wide Executive Strategy Display Screen mounted cleanly on the rear walnut wall
    const boardScreenFrame = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(3.96, 1.78, 0.08)),
      frameMat
    );
    boardScreenFrame.position.set(0, 2.02, -3.37);
    meetingStageDecor.add(boardScreenFrame);

    const boardScreenFace = new THREE.Mesh(
      trackG(new THREE.PlaneGeometry(3.8, 1.66)),
      trackM(new THREE.MeshBasicMaterial({ map: boardroomScreenTex, toneMapped: false }))
    );
    boardScreenFace.position.set(0, 2.02, -3.32);
    meetingStageDecor.add(boardScreenFace);

    // Flanking Panoramic Glass Conference Walls + Vertical Brass Mullions
    for (const side of [-1, 1]) {
      const glassBay = new THREE.Mesh(trackG(new THREE.BoxGeometry(3.55, 3.02, 0.06)), glassMat);
      glassBay.position.set(side * 4.22, 1.54, -3.52);
      meetingStageDecor.add(glassBay);

      const topRail = new THREE.Mesh(trackG(new THREE.BoxGeometry(3.62, 0.09, 0.12)), frameMat);
      topRail.position.set(side * 4.22, 3.06, -3.52);
      meetingStageDecor.add(topRail);

      for (const mx of [2.52, 4.22, 5.95]) {
        const mullion = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.065, 3.06, 0.1)), frameMat);
        mullion.position.set(side * mx, 1.54, -3.52);
        meetingStageDecor.add(mullion);
      }

      // Corner ceramic architectural planters with stylized voxel greenery
      const pot = new THREE.Mesh(
        trackG(new THREE.CylinderGeometry(0.32, 0.25, 0.56, 18)),
        trackM(new THREE.MeshStandardMaterial({ color: 0x3f3730, roughness: 0.72, metalness: 0.1 }))
      );
      pot.position.set(side * 5.25, 0.32, -2.75);
      pot.castShadow = true;
      meetingStageDecor.add(pot);

      const foliageMat = trackM(
        new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.75, metalness: 0.05 })
      );
      const leaf1 = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.42, 0.58, 0.42)), foliageMat);
      leaf1.position.set(side * 5.25, 0.85, -2.75);
      leaf1.rotation.y = 0.35;
      meetingStageDecor.add(leaf1);
      const leaf2 = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.28, 0.44, 0.28)), foliageMat);
      leaf2.position.set(side * 5.14, 1.24, -2.68);
      leaf2.rotation.y = -0.45;
      meetingStageDecor.add(leaf2);
    }

    // Suspended Warm Architectural Linear Pendant Light above the conference table
    const pendantBar = new THREE.Mesh(trackG(new THREE.BoxGeometry(4.9, 0.08, 0.16)), frameMat);
    pendantBar.position.set(0, 3.38, 0.25);
    meetingStageDecor.add(pendantBar);
    const pendantGlow = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(4.74, 0.03, 0.1)),
      trackM(new THREE.MeshBasicMaterial({ color: 0xfff3d1, toneMapped: false }))
    );
    pendantGlow.position.set(0, 3.33, 0.25);
    meetingStageDecor.add(pendantGlow);
    for (const px of [-2.1, 2.1]) {
      const rod = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.014, 0.014, 1.2, 8)), brassAccentMat);
      rod.position.set(px, 3.98, 0.25);
      meetingStageDecor.add(rod);
    }

    // Curved 3-Segment Executive Walnut & Brass Conference Table (open arc so all 6 faces remain 100% visible!)
    const tableGroup = new THREE.Group();
    meetingStageDecor.add(tableGroup);

    // Center tabletop leaf
    const centerTop = new THREE.Mesh(trackG(new THREE.BoxGeometry(3.82, 0.075, 1.34)), darkWalnutMat);
    centerTop.position.set(0, 0.62, 0.44);
    centerTop.castShadow = true;
    centerTop.receiveShadow = true;
    tableGroup.add(centerTop);

    const centerBrassTrim = new THREE.Mesh(trackG(new THREE.BoxGeometry(3.86, 0.025, 1.38)), brassAccentMat);
    centerBrassTrim.position.set(0, 0.595, 0.44);
    tableGroup.add(centerBrassTrim);

    // Left & Right gently angled executive conference wings
    for (const side of [-1, 1]) {
      const wingGroup = new THREE.Group();
      wingGroup.position.set(side * 2.64, 0.62, 0.88);
      wingGroup.rotation.y = -side * 0.46;

      const wingTop = new THREE.Mesh(trackG(new THREE.BoxGeometry(2.08, 0.075, 1.26)), darkWalnutMat);
      wingTop.castShadow = true;
      wingTop.receiveShadow = true;
      wingGroup.add(wingTop);

      const wingBrass = new THREE.Mesh(trackG(new THREE.BoxGeometry(2.11, 0.025, 1.3)), brassAccentMat);
      wingBrass.position.y = -0.025;
      wingGroup.add(wingBrass);

      const wingLeg = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.28, 0.56, 0.62)), chairChromeMat);
      wingLeg.position.set(side * 0.35, -0.3, 0);
      wingLeg.castShadow = true;
      wingGroup.add(wingLeg);

      const wingFoot = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.42, 0.04, 0.84)), brassAccentMat);
      wingFoot.position.set(side * 0.35, -0.56, 0);
      wingGroup.add(wingFoot);

      tableGroup.add(wingGroup);
    }

    // Twin central architectural table pedestals
    for (const lx of [-1.25, 1.25]) {
      const ped = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.32, 0.56, 0.72)), chairChromeMat);
      ped.position.set(lx, 0.34, 0.44);
      ped.castShadow = true;
      tableGroup.add(ped);
      const foot = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.46, 0.04, 0.92)), brassAccentMat);
      foot.position.set(lx, 0.08, 0.44);
      tableGroup.add(foot);
    }

    // Central Tabletop 3D Holographic RXHQ Core Projector
    const holoBase = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.44, 0.48, 0.036, 32)),
      brassAccentMat
    );
    holoBase.position.set(0, 0.675, 0.58);
    tableGroup.add(holoBase);

    const holoEmitterGlow = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.34, 0.34, 0.018, 28)),
      trackM(new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.75 }))
    );
    holoEmitterGlow.position.set(0, 0.695, 0.58);
    tableGroup.add(holoEmitterGlow);

    const meetingHoloGroup = new THREE.Group();
    meetingHoloGroup.position.set(0, 1.02, 0.58);
    tableGroup.add(meetingHoloGroup);

    const holoCoreMesh = new THREE.Mesh(
      trackG(new THREE.OctahedronGeometry(0.19, 0)),
      trackM(
        new THREE.MeshBasicMaterial({
          color: 0x4ade80,
          wireframe: true,
          transparent: true,
          opacity: 0.85,
        })
      )
    );
    meetingHoloGroup.add(holoCoreMesh);

    const holoInnerCore = new THREE.Mesh(
      trackG(new THREE.OctahedronGeometry(0.1, 0)),
      trackM(
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.78,
        })
      )
    );
    meetingHoloGroup.add(holoInnerCore);

    const holoRingA = new THREE.Mesh(
      trackG(new THREE.TorusGeometry(0.32, 0.01, 10, 48)),
      trackM(new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.62 }))
    );
    holoRingA.rotation.x = Math.PI * 0.38;
    meetingHoloGroup.add(holoRingA);

    const holoRingB = new THREE.Mesh(
      trackG(new THREE.TorusGeometry(0.4, 0.008, 10, 48)),
      trackM(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.52 }))
    );
    holoRingB.rotation.x = Math.PI * 0.52;
    holoRingB.rotation.y = Math.PI * 0.25;
    meetingHoloGroup.add(holoRingB);

    // 6 Composite Executive Conference Chairs + 6 Per-Seat Glass Tablets & Espresso Mugs
    const mugBodyGeom = trackG(new THREE.CylinderGeometry(0.055, 0.048, 0.11, 14));
    const mugCoasterGeom = trackG(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 16));
    const mugMat = trackM(new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.35, metalness: 0.05 }));
    const coffeeTopGeom = trackG(new THREE.CircleGeometry(0.048, 12));
    const coffeeTopMat = trackM(new THREE.MeshBasicMaterial({ color: 0x3e2212 }));
    const tabletBodyGeom = trackG(new THREE.BoxGeometry(0.38, 0.02, 0.26));
    const tabletScreenGeom = trackG(new THREE.PlaneGeometry(0.34, 0.22));
    const tabletDarkMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.3, metalness: 0.6 })
    );

    MEETING_SEAT_ORDER.forEach((id) => {
      const seat = MEETING_SEATS[id];
      const roleHex = ROLE_STYLE_CONFIGS[id].gColor;

      // Composite 6-part Executive Conference Chair positioned cleanly around each seated robot
      const chair = new THREE.Group();
      chair.position.set(seat.x, 0.06, seat.z);
      chair.rotation.y = seat.rotY;

      const baseStar = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.38, 0.42, 0.045, 6)), chairChromeMat);
      baseStar.position.y = 0.025;
      chair.add(baseStar);

      const pole = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.055, 0.065, 0.22, 12)), chairChromeMat);
      pole.position.y = 0.14;
      chair.add(pole);

      const cushion = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.84, 0.1, 0.78)), chairLeatherMat);
      cushion.position.set(0, 0.24, -0.06);
      cushion.castShadow = true;
      chair.add(cushion);

      const backrest = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.78, 0.86, 0.11)), chairLeatherMat);
      backrest.position.set(0, 0.74, -0.46);
      backrest.rotation.x = -0.09;
      backrest.castShadow = true;
      chair.add(backrest);

      const roleCrest = new THREE.Mesh(
        trackG(new THREE.BoxGeometry(0.74, 0.05, 0.12)),
        trackM(
          new THREE.MeshStandardMaterial({
            color: roleHex,
            emissive: roleHex,
            emissiveIntensity: 0.38,
            roughness: 0.3,
            metalness: 0.2,
          })
        )
      );
      roleCrest.position.set(0, 1.18, -0.5);
      chair.add(roleCrest);

      for (const armSide of [-1, 1]) {
        const armRest = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.075, 0.06, 0.56)), brassAccentMat);
        armRest.position.set(armSide * 0.48, 0.48, -0.14);
        chair.add(armRest);
        const armPost = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.055, 0.24, 0.06)), chairChromeMat);
        armPost.position.set(armSide * 0.48, 0.36, -0.22);
        chair.add(armPost);
      }

      meetingStageDecor.add(chair);

      // Personal Executive Glass Tablet + Espresso Mug on the conference table in front of each robot
      const deskProps = new THREE.Group();
      deskProps.position.set(seat.tabletPos[0], seat.tabletPos[1], seat.tabletPos[2]);
      deskProps.rotation.y = seat.tabletRotY;

      const tabBody = new THREE.Mesh(tabletBodyGeom, tabletDarkMat);
      tabBody.rotation.x = 0.08;
      deskProps.add(tabBody);

      const tabGlow = new THREE.Mesh(
        tabletScreenGeom,
        trackM(new THREE.MeshBasicMaterial({ color: roleHex, transparent: true, opacity: 0.58 }))
      );
      tabGlow.rotation.x = -Math.PI / 2 + 0.08;
      tabGlow.position.y = 0.013;
      deskProps.add(tabGlow);

      const coaster = new THREE.Mesh(mugCoasterGeom, brassAccentMat);
      coaster.position.set(seat.mugOffsetX, -0.008, 0.02);
      deskProps.add(coaster);

      const mug = new THREE.Mesh(mugBodyGeom, mugMat);
      mug.position.set(seat.mugOffsetX, 0.048, 0.02);
      deskProps.add(mug);

      const coffeeSurf = new THREE.Mesh(coffeeTopGeom, coffeeTopMat);
      coffeeSurf.rotation.x = -Math.PI / 2;
      coffeeSurf.position.set(seat.mugOffsetX, 0.104, 0.02);
      deskProps.add(coffeeSurf);

      tableGroup.add(deskProps);
    });

    // -------------------------------------------------------------------------
    // BUILD ALL 6 REAL RXHQ VOXEL ROBOTS (SHARED BETWEEN MEETING, SINGLE ROW & SPOTLIGHT!)
    // -------------------------------------------------------------------------
    const squadRigs: Record<
      AgentId,
      {
        rig: RxVoxelRobotRig;
        holder: THREE.Group;
        disc: THREE.Mesh;
        lineupPos: THREE.Vector3;
        lineupRotY: number;
        meetingPos: THREE.Vector3;
        meetingRotY: number;
      }
    > = {} as Record<
      AgentId,
      {
        rig: RxVoxelRobotRig;
        holder: THREE.Group;
        disc: THREE.Mesh;
        lineupPos: THREE.Vector3;
        lineupRotY: number;
        meetingPos: THREE.Vector3;
        meetingRotY: number;
      }
    >;
    const hitBoxes: THREE.Mesh[] = [];
    const hitMat = trackM(new THREE.MeshBasicMaterial({ visible: false }));
    const hitGeom = trackG(new THREE.CylinderGeometry(0.62, 0.62, 1.75, 10));

    LINEUP_POSITIONS.forEach((cfg, idx) => {
      const seat = MEETING_SEATS[cfg.id];
      const holder = new THREE.Group();
      holder.position.set(seat.x, seat.y, seat.z);
      holder.rotation.y = seat.rotY;

      const rig = createRxVoxelRobot(cfg.id, geomCache, idx * 0.85, {
        disableBuiltInDesk: true,
        innerCoreMode,
      });
      holder.add(rig.root);

      const roleHex = ROLE_STYLE_CONFIGS[cfg.id].gColor;
      const disc = new THREE.Mesh(
        trackG(new THREE.RingGeometry(0.54, 0.63, 28)),
        trackM(
          new THREE.MeshBasicMaterial({
            color: roleHex,
            transparent: true,
            opacity: 0.58,
            side: THREE.DoubleSide,
          })
        )
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.015;
      disc.visible = false;
      holder.add(disc);

      const hit = new THREE.Mesh(hitGeom, hitMat);
      hit.position.y = 0.88;
      hit.userData.agentId = cfg.id;
      holder.add(hit);
      hitBoxes.push(hit);

      squadGroup.add(holder);
      squadRigs[cfg.id] = {
        rig,
        holder,
        disc,
        lineupPos: new THREE.Vector3(cfg.x, 0.04, cfg.z),
        lineupRotY: cfg.rotY,
        meetingPos: new THREE.Vector3(seat.x, seat.y, seat.z),
        meetingRotY: seat.rotY,
      };
    });

    const babyRoles: AgentId[] = ['scout', 'sparky', 'manager'];
    const babyBots = babyRoles.map((roleId, i) => {
      const holder = new THREE.Group();
      holder.scale.setScalar(0.43);
      const phase = i * ((Math.PI * 2) / 3) + 0.35;
      const initX = playCornerCenter.x + Math.cos(phase) * 0.54;
      const initZ = playCornerCenter.z + Math.sin(phase) * 0.54;
      const initYaw = Math.atan2(playCornerCenter.x - initX, playCornerCenter.z - initZ);
      holder.position.set(initX, 0.064, initZ);
      holder.rotation.y = initYaw;
      const rig = createRxVoxelRobot(roleId, geomCache, 3.1 + i * 1.4, {
        disableBuiltInDesk: true,
        innerCoreMode,
      });
      holder.add(rig.root);

      const babyHit = new THREE.Mesh(hitGeom, hitMat);
      babyHit.position.y = 0.88;
      babyHit.userData.babyIndex = i;
      holder.add(babyHit);
      hitBoxes.push(babyHit);

      squadGroup.add(holder);
      return { holder, rig, phase, curX: initX, curZ: initZ, curYaw: initYaw };
    });

    const moteCount = 65;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const r = 1.4 + Math.random() * 6.5;
      const a = Math.random() * Math.PI * 2;
      motePos[i * 3] = Math.cos(a) * r;
      motePos[i * 3 + 1] = 0.4 + Math.random() * 3.8;
      motePos[i * 3 + 2] = Math.sin(a) * r - 0.5;
    }
    const moteGeom = trackG(new THREE.BufferGeometry());
    moteGeom.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = trackM(
      new THREE.PointsMaterial({
        color: 0xfde68a,
        size: 0.075,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    const motes = new THREE.Points(moteGeom, moteMat);
    squadGroup.add(motes);

    // =========================================================================
    // GROUP B: REAL BRIGHT RXHQ GLASS OFFICE DIORAMA (Twin Offices + Hallway!)
    // =========================================================================
    const officeGroup = new THREE.Group();
    officeGroup.visible = false;
    scene.add(officeGroup);

    const officeBase = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(11.6, 0.36, 7.6)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x201b17, roughness: 0.75, metalness: 0.14 }))
    );
    officeBase.position.y = -0.18;
    officeBase.receiveShadow = true;
    officeGroup.add(officeBase);

    const officeFloor = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(11.2, 0.06, 7.2)),
      trackM(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.56, metalness: 0.04 }))
    );
    officeFloor.position.y = 0.03;
    officeFloor.receiveShadow = true;
    officeGroup.add(officeFloor);

    // Emerald Office Rug (Left) & Amber/Coral Office Rug (Right)
    const rugEmerald = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(4.4, 0.025, 4.6)),
      trackM(new THREE.MeshStandardMaterial({ color: 0x35b66c, roughness: 0.88, metalness: 0.02 }))
    );
    rugEmerald.position.set(-2.75, 0.07, 0.15);
    rugEmerald.receiveShadow = true;
    officeGroup.add(rugEmerald);

    const rugAmber = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(4.4, 0.025, 4.6)),
      trackM(new THREE.MeshStandardMaterial({ color: 0xd97745, roughness: 0.88, metalness: 0.02 }))
    );
    rugAmber.position.set(2.75, 0.07, 0.15);
    rugAmber.receiveShadow = true;
    officeGroup.add(rugAmber);

    // North Glass Wall + Open Sliding Glass Doorway with emerald floor guide
    const wallDarkMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0x282d37, roughness: 0.5, metalness: 0.45 })
    );
    const northWallLeft = new THREE.Mesh(trackG(new THREE.BoxGeometry(4.2, 2.55, 0.14)), glassMat);
    northWallLeft.position.set(-3.4, 1.32, -3.45);
    officeGroup.add(northWallLeft);

    const northWallRight = new THREE.Mesh(trackG(new THREE.BoxGeometry(4.2, 2.55, 0.14)), glassMat);
    northWallRight.position.set(3.4, 1.32, -3.45);
    officeGroup.add(northWallRight);

    const centerDivider = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.1, 2.2, 5.4)), glassMat);
    centerDivider.position.set(0, 1.14, -0.7);
    officeGroup.add(centerDivider);

    // Top aluminum rail & sliding doorway arch
    const northTopRail = new THREE.Mesh(trackG(new THREE.BoxGeometry(11.2, 0.14, 0.2)), wallDarkMat);
    northTopRail.position.set(0, 2.6, -3.45);
    officeGroup.add(northTopRail);

    const doorFrameL = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.14, 2.55, 0.22)), wallDarkMat);
    doorFrameL.position.set(-1.15, 1.32, -3.45);
    officeGroup.add(doorFrameL);
    const doorFrameR = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.14, 2.55, 0.22)), wallDarkMat);
    doorFrameR.position.set(1.15, 1.32, -3.45);
    officeGroup.add(doorFrameR);

    const doorGlowStrip = new THREE.Mesh(
      trackG(new THREE.BoxGeometry(2.15, 0.03, 0.16)),
      trackM(new THREE.MeshBasicMaterial({ color: 0x4ade80 }))
    );
    doorGlowStrip.position.set(0, 0.075, -3.45);
    officeGroup.add(doorGlowStrip);

    // Walnut Desks, Monitors, TV Stand, Couches & Warm Floor Lamps in both offices
    const walnutMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0x6b472d, roughness: 0.55, metalness: 0.08 })
    );
    const screenMat = trackM(new THREE.MeshBasicMaterial({ map: screenTex }));
    const metalLegMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0x1d232d, roughness: 0.42, metalness: 0.72 })
    );
    const sofaMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0x4a5568, roughness: 0.82, metalness: 0.05 })
    );
    const bulbMat = trackM(new THREE.MeshBasicMaterial({ color: 0xfff0c2 }));

    [-2.85, 2.85].forEach((ox, idx) => {
      // Credenza + Elevated Data TV Stand (clear of the doorway!)
      const credenza = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.85, 0.62, 0.52)), walnutMat);
      credenza.position.set(ox + (idx === 0 ? -0.95 : 0.95), 0.37, -2.9);
      credenza.castShadow = true;
      officeGroup.add(credenza);

      const tvPanel = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.9, 0.98, 0.08)), metalLegMat);
      tvPanel.position.set(ox + (idx === 0 ? -0.95 : 0.95), 1.48, -2.92);
      officeGroup.add(tvPanel);

      const tvScreen = new THREE.Mesh(trackG(new THREE.PlaneGeometry(1.76, 0.86)), screenMat);
      tvScreen.position.set(ox + (idx === 0 ? -0.95 : 0.95), 1.48, -2.87);
      officeGroup.add(tvScreen);

      // Executive Desk + Monitor
      const deskTop = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.95, 0.09, 0.95)), walnutMat);
      deskTop.position.set(ox, 0.78, -0.45);
      deskTop.castShadow = true;
      deskTop.receiveShadow = true;
      officeGroup.add(deskTop);

      [-0.85, 0.85].forEach((lx) => {
        const leg = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.08, 0.72, 0.8)), metalLegMat);
        leg.position.set(ox + lx, 0.39, -0.45);
        officeGroup.add(leg);
      });

      const mon = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.05, 0.56, 0.06)), metalLegMat);
      mon.position.set(ox, 1.18, -0.68);
      officeGroup.add(mon);
      const monFace = new THREE.Mesh(trackG(new THREE.PlaneGeometry(0.96, 0.48)), screenMat);
      monFace.position.set(ox, 1.18, -0.64);
      officeGroup.add(monFace);

      // Cozy Sofa + Warm Standing Lamp
      const sofa = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.75, 0.55, 0.78)), sofaMat);
      sofa.position.set(ox + (idx === 0 ? -1.15 : 1.15), 0.34, 1.85);
      sofa.castShadow = true;
      officeGroup.add(sofa);

      const lampPole = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 10)), metalLegMat);
      lampPole.position.set(ox + (idx === 0 ? -2.0 : 2.0), 0.9, -2.85);
      officeGroup.add(lampPole);
      const lampShade = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.18, 0.28, 0.32, 16)), bulbMat);
      lampShade.position.set(ox + (idx === 0 ? -2.0 : 2.0), 1.82, -2.85);
      officeGroup.add(lampShade);
    });

    // Real RX Robots working inside the 3D office diorama + real Baby Robot commuting through glass doors!
    const officeBotLeft = createRxVoxelRobot('scout', geomCache, 0.4, {
      disableBuiltInDesk: true,
      innerCoreMode,
    });
    officeBotLeft.root.position.set(-2.85, 0.08, 0.45);
    officeBotLeft.root.rotation.y = Math.PI;
    officeGroup.add(officeBotLeft.root);

    const officeBotRight = createRxVoxelRobot('creator', geomCache, 1.6, {
      disableBuiltInDesk: true,
      innerCoreMode,
    });
    officeBotRight.root.position.set(2.85, 0.08, 0.45);
    officeBotRight.root.rotation.y = Math.PI * 0.92;
    officeGroup.add(officeBotRight.root);

    const officeBabyHolder = new THREE.Group();
    officeBabyHolder.scale.setScalar(0.44);
    officeBabyHolder.position.set(-3.75, 0.08, 1.05);
    officeBabyHolder.rotation.y = 0.58;
    const officeBabyBot = createRxVoxelRobot('manager', geomCache, 2.2, {
      disableBuiltInDesk: true,
      innerCoreMode,
    });
    officeBabyHolder.add(officeBabyBot.root);
    officeGroup.add(officeBabyHolder);

    // =========================================================================
    // GROUP C: LAZY-BUILT 3D RXHQ EXPANSION CAMPUS, FACTORY & GOLDEN DRONE
    // Built on demand (campus tab or background snapshot) so initial load is instant!
    // =========================================================================
    const campusWrapper = new THREE.Group();
    campusWrapper.visible = false;
    scene.add(campusWrapper);

    const campusExpansion = createFullShowcaseExpansion();
    const deckMats = {
      plinthMat: trackM(new THREE.MeshStandardMaterial({ color: 0x26221e, roughness: 0.78, metalness: 0.14 })),
      wallMat: trackM(new THREE.MeshStandardMaterial({ color: 0x332d27, roughness: 0.62, metalness: 0.25 })),
      wallTrimMat: trackM(new THREE.MeshStandardMaterial({ color: 0x4b4239, roughness: 0.48, metalness: 0.35 })),
      darkMetalMat: trackM(new THREE.MeshStandardMaterial({ color: 0x283140, roughness: 0.38, metalness: 0.65 })),
      brassMat: trackM(new THREE.MeshStandardMaterial({ color: 0xf2c567, roughness: 0.28, metalness: 0.78 })),
      glassMat: trackM(
        new THREE.MeshPhysicalMaterial({
          color: 0xe6f4ff,
          transparent: true,
          opacity: 0.3,
          roughness: 0.12,
          metalness: 0.08,
          depthWrite: false,
        })
      ),
      emeraldGlowMat: trackM(new THREE.MeshBasicMaterial({ color: 0x4ade80 })),
      warmBulbMat: trackM(new THREE.MeshBasicMaterial({ color: 0xfde68a })),
    };

    let expansionDeck: ExpansionDeckHandle | null = null;
    const ensureExpansionDeck = (): ExpansionDeckHandle => {
      if (!expansionDeck) {
        expansionDeck = buildHqExpansionDeck(
          22.6,
          15.8,
          deckMats,
          trackG,
          trackM,
          geomCache,
          innerCoreMode
        );
        expansionDeck.group.position.set(0, 0, 15.2);
        campusWrapper.add(expansionDeck.group);
      }
      return expansionDeck;
    };

    // =========================================================================
    // INTERACTIVE HANDLERS (Vortex on Click + Domino Wave + Entrance Replay)
    // =========================================================================
    let disposed = false;
    const goalCamPos = new THREE.Vector3(
      modeRef.current === 'entrance' ? 0.45 : 0,
      modeRef.current === 'entrance' ? 1.62 : 2.75,
      modeRef.current === 'entrance' ? -1.65 : 7.65
    );
    const goalLookAt = new THREE.Vector3(
      0,
      1.04,
      modeRef.current === 'entrance' ? -5.05 : -0.35
    );
    const currentLookAt = goalLookAt.clone();
    const entranceCenterPos = new THREE.Vector3(0, 0.04, 0.02);

    const waveTimers: number[] = [];
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let entranceElapsed = prefersReducedMotion ? 6.2 : 0;
    let entranceHeroBurstDone = prefersReducedMotion;
    let entranceTeamWaveDone = prefersReducedMotion;

    const resetEntranceSequence = () => {
      entranceElapsed = prefersReducedMotion ? 6.2 : 0;
      entranceHeroBurstDone = prefersReducedMotion;
      entranceTeamWaveDone = prefersReducedMotion;
      const scout = squadRigs.scout;
      if (scout) {
        if (prefersReducedMotion) {
          scout.holder.position.copy(ENTRANCE_HEX_SLOTS.scout.robotPos);
          scout.holder.rotation.y = ENTRANCE_HEX_SLOTS.scout.workRotY;
        } else {
          scout.holder.position.set(0, 0.04, -5.28);
          scout.holder.rotation.y = 0;
        }
      }
      ENTRANCE_GREET_ORDER.forEach((id) => {
        const slot = ENTRANCE_HEX_SLOTS[id];
        const entry = squadRigs[id];
        if (entry && slot) {
          entry.holder.position.copy(slot.robotPos);
          entry.holder.rotation.y = prefersReducedMotion ? slot.workRotY : slot.watchPortalRotY;
        }
      });
      if (!prefersReducedMotion) {
        camera.position.set(0.45, 1.62, -1.65);
        currentLookAt.set(0, 1.04, -5.05);
      }
    };

    replayEntranceRef.current = resetEntranceSequence;

    triggerSingleBotRef.current = (id: AgentId) => {
      const entry = squadRigs[id];
      if (!entry) return;
      triggerRobotTap(entry.rig, 'vortex');
      setActiveBotBanner(id);
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(() => setActiveBotBanner(null), 2600);
    };

    triggerWaveRef.current = () => {
      waveTimers.forEach((tid) => window.clearTimeout(tid));
      waveTimers.length = 0;
      MEETING_SEAT_ORDER.forEach((id, idx) => {
        const tid = window.setTimeout(() => {
          const entry = squadRigs[id];
          if (entry) triggerRobotTap(entry.rig, 'vortex');
        }, idx * 145);
        waveTimers.push(tid);
      });
      babyBots.forEach((b, idx) => {
        const tid = window.setTimeout(() => {
          triggerRobotTap(b.rig, 'vortex');
        }, 260 + idx * 180);
        waveTimers.push(tid);
      });
    };

    if (modeRef.current !== 'entrance') {
      const introTid = window.setTimeout(() => {
        triggerWaveRef.current?.();
      }, 550);
      waveTimers.push(introTid);
    }

    const pointerNdc = new THREE.Vector2(0, 0);
    const targetParallax = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      targetParallax.set(THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1));
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 10) return;

      if (modeRef.current === 'office') {
        soundEngine.playTap();
        triggerRobotTap(officeBotLeft, 'vortex');
        triggerRobotTap(officeBotRight, 'vortex');
        triggerRobotTap(officeBabyBot, 'vortex');
        return;
      }

      if (modeRef.current === 'campus') {
        soundEngine.playTap();
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.set(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
      );
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitBoxes, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        if (typeof data.agentId === 'string') {
          const aid = data.agentId as AgentId;
          soundEngine.playTap();
          triggerSingleBotRef.current?.(aid);
          if (modeRef.current === 'spotlight') {
            onSelectSpotlightAgentRef.current(aid);
          }
          return;
        }
        if (typeof data.babyIndex === 'number') {
          const b = babyBots[data.babyIndex];
          if (b) {
            soundEngine.playTap();
            triggerRobotTap(b.rig, 'vortex');
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // =========================================================================
    // NON-BLOCKING STAGGERED SNAPSHOT CAPTURE (ZERO INITIAL LOAD FREEZE!)
    // Captures 1 lightweight card or robot portrait per staggered tick while
    // restoring live scene immediately so the 60 FPS entrance never stutters.
    // =========================================================================
    const snapTimers: number[] = [];
    const snapCam = new THREE.PerspectiveCamera(34, 800 / 500, 0.1, 140);
    const portraitCam = new THREE.PerspectiveCamera(31, 260 / 320, 0.1, 40);
    portraitCam.position.set(0.48, 0.96, 3.68);
    portraitCam.lookAt(0, 0.82, 0);

    const capturedState: CapturedHqSnapshots = {
      officeUrl: '',
      campusUrl: '',
      robotsCloseUrl: '',
      agentPortraits: {},
    };

    const emitSnapshots = () => {
      if (!onSnapshotsCapturedRef.current) return;
      onSnapshotsCapturedRef.current({
        officeUrl: capturedState.officeUrl,
        campusUrl: capturedState.campusUrl,
        robotsCloseUrl: capturedState.robotsCloseUrl,
        agentPortraits: { ...capturedState.agentPortraits },
      });
    };

    const runIsolatedSnapshot = (fn: () => void) => {
      if (disposed) return;

      const prevBg = scene.background instanceof THREE.Color ? scene.background.clone() : scene.background;
      const prevFog = scene.fog;
      const prevHemiInt = hemiLight.intensity;
      const prevSunInt = sunLight.intensity;
      const prevExposure = renderer.toneMappingExposure;

      const prevSquadVis = squadGroup.visible;
      const prevEntranceVis = entranceStageDecor.visible;
      const prevMeetingVis = meetingStageDecor.visible;
      const prevLineupVis = squadStageDecor.visible;
      const prevOfficeVis = officeGroup.visible;
      const prevCampusVis = campusWrapper.visible;
      const prevMotesVis = motes.visible;

      const savedAgents = AGENT_ORDER.map((id) => {
        const e = squadRigs[id];
        return {
          id,
          vis: e.holder.visible,
          discVis: e.disc.visible,
          px: e.holder.position.x,
          py: e.holder.position.y,
          pz: e.holder.position.z,
          ry: e.holder.rotation.y,
        };
      });
      const savedBabies = babyBots.map((b) => ({
        vis: b.holder.visible,
        px: b.holder.position.x,
        py: b.holder.position.y,
        pz: b.holder.position.z,
        ry: b.holder.rotation.y,
      }));

      try {
        fn();
      } catch {
        // ignore WebGL readback failures on restricted browsers
      }

      // Restore exact live state immediately and re-render live frame so zero flicker ever occurs
      savedAgents.forEach((s) => {
        const e = squadRigs[s.id];
        e.holder.visible = s.vis;
        e.disc.visible = s.discVis;
        e.holder.position.set(s.px, s.py, s.pz);
        e.holder.rotation.y = s.ry;
      });
      savedBabies.forEach((s, i) => {
        const b = babyBots[i];
        b.holder.visible = s.vis;
        b.holder.position.set(s.px, s.py, s.pz);
        b.holder.rotation.y = s.ry;
      });

      squadGroup.visible = prevSquadVis;
      entranceStageDecor.visible = prevEntranceVis;
      meetingStageDecor.visible = prevMeetingVis;
      squadStageDecor.visible = prevLineupVis;
      officeGroup.visible = prevOfficeVis;
      campusWrapper.visible = prevCampusVis;
      motes.visible = prevMotesVis;
      scene.background = prevBg;
      scene.fog = prevFog;
      renderer.setClearColor(0x181410, 1);
      hemiLight.intensity = prevHemiInt;
      sunLight.intensity = prevSunInt;
      renderer.toneMappingExposure = prevExposure;

      renderer.setPixelRatio(livePixelRatio);
      const curW = Math.max(320, container.clientWidth);
      const curH = Math.max(280, container.clientHeight);
      renderer.setSize(curW, curH, false);
      camera.aspect = curW / curH;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };

    const scheduleStaggeredSnapshots = () => {
      if (!onSnapshotsCapturedRef.current) return;

      const tasks: Array<() => void> = [
        // 1) Glass Offices 16:10 snapshot (800x500 — 2.5x faster than 1280x800, crisp on cards)
        () => {
          runIsolatedSnapshot(() => {
            updateRxRobot(officeBotLeft, 2.4, 0.016, 'work');
            updateRxRobot(officeBotRight, 1.2, 0.016, 'coffee');
            updateRxRobot(officeBabyBot, 1.8, 0.016, 'idle');
            renderer.setPixelRatio(1);
            renderer.setSize(800, 500, false);
            squadGroup.visible = false;
            campusWrapper.visible = false;
            officeGroup.visible = true;
            scene.background = new THREE.Color(0x1b1713);
            hemiLight.intensity = 1.55;
            sunLight.intensity = 2.35;
            renderer.toneMappingExposure = 1.28;
            snapCam.position.set(0.6, 5.4, 8.6);
            snapCam.lookAt(0, 0.65, -0.6);
            renderer.render(scene, snapCam);
            capturedState.officeUrl = renderer.domElement.toDataURL('image/jpeg', 0.86);
          });
          emitSnapshots();
        },
        // 2) Single-Row 6 Robots 16:10 snapshot
        () => {
          runIsolatedSnapshot(() => {
            renderer.setPixelRatio(1);
            renderer.setSize(800, 500, false);
            officeGroup.visible = false;
            campusWrapper.visible = false;
            squadGroup.visible = true;
            entranceStageDecor.visible = false;
            meetingStageDecor.visible = false;
            squadStageDecor.visible = true;
            AGENT_ORDER.forEach((id) => {
              const entry = squadRigs[id];
              entry.holder.visible = true;
              entry.disc.visible = true;
              entry.holder.position.copy(entry.lineupPos);
              entry.holder.rotation.y = entry.lineupRotY;
            });
            babyBots.forEach((b, i) => {
              b.holder.visible = true;
              const a = i * ((Math.PI * 2) / 3) + 0.4;
              const bx = 3.95 + Math.cos(a) * 0.44;
              const bz = 2.05 + Math.sin(a) * 0.44;
              b.holder.position.set(bx, 0.04, bz);
              b.holder.rotation.y = Math.atan2(3.95 - bx, 2.05 - bz);
            });
            scene.background = new THREE.Color(0x1b1611);
            hemiLight.intensity = 1.48;
            sunLight.intensity = 2.28;
            renderer.toneMappingExposure = 1.24;
            snapCam.position.set(0, 2.25, 9.15);
            snapCam.lookAt(0, 0.94, 0.05);
            renderer.render(scene, snapCam);
            capturedState.robotsCloseUrl = renderer.domElement.toDataURL('image/jpeg', 0.86);
          });
          emitSnapshots();
        },
        // 3..8) 6 Individual Transparent Full-Body Robot Portraits (1 per tick!)
        ...AGENT_ORDER.map((targetId, idx) => () => {
          runIsolatedSnapshot(() => {
            scene.background = null;
            scene.fog = null;
            renderer.setClearColor(0x000000, 0);
            renderer.setPixelRatio(1);
            renderer.setSize(260, 320, false);
            officeGroup.visible = false;
            campusWrapper.visible = false;
            squadGroup.visible = true;
            entranceStageDecor.visible = false;
            squadStageDecor.visible = false;
            meetingStageDecor.visible = false;
            motes.visible = false;
            babyBots.forEach((b) => {
              b.holder.visible = false;
            });
            AGENT_ORDER.forEach((id) => {
              const entry = squadRigs[id];
              entry.disc.visible = false;
              entry.holder.visible = id === targetId;
              if (id === targetId) {
                entry.holder.position.set(0, 0.04, 0);
                entry.holder.rotation.y = 0.24;
                updateRxRobot(entry.rig, 2.2 + idx * 0.4, 0.016, idx % 2 === 0 ? 'work' : 'idle');
              }
            });
            hemiLight.intensity = 1.48;
            sunLight.intensity = 2.28;
            renderer.toneMappingExposure = 1.24;
            renderer.render(scene, portraitCam);
            capturedState.agentPortraits[targetId] = renderer.domElement.toDataURL('image/png');
          });
          if (idx === AGENT_ORDER.length - 1) {
            seedRobotPortraits(innerCoreMode, capturedState.agentPortraits);
          }
          emitSnapshots();
        }),
        // 9) Lazy-built Northern Campus & Golden Drone snapshot (built only after entrance is underway!)
        () => {
          runIsolatedSnapshot(() => {
            const deck = ensureExpansionDeck();
            renderer.setPixelRatio(1);
            renderer.setSize(800, 500, false);
            squadGroup.visible = false;
            officeGroup.visible = false;
            campusWrapper.visible = true;
            scene.background = new THREE.Color(0x1a2230);
            hemiLight.intensity = 1.85;
            sunLight.intensity = 2.65;
            renderer.toneMappingExposure = 1.35;
            deck.update(campusExpansion, 3.8, 0.016, false, Date.now(), true);
            snapCam.position.set(13.8, 10.6, 17.8);
            snapCam.lookAt(0.2, 1.6, -0.4);
            renderer.render(scene, snapCam);
            capturedState.campusUrl = renderer.domElement.toDataURL('image/jpeg', 0.86);
          });
          emitSnapshots();
        },
      ];

      tasks.forEach((task, index) => {
        const delay = index === tasks.length - 1 ? 1850 : 380 + index * 135;
        const tid = window.setTimeout(task, delay);
        snapTimers.push(tid);
      });
    };

    // =========================================================================
    // RESIZE OBSERVER & ZERO-ALLOCATION 60 FPS ANIMATION LOOP
    // =========================================================================
    let viewW = width;
    let viewH = height;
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
        }
      }
    });
    resizeObserver.observe(container);

    const smoothParallax = new THREE.Vector2(0, 0);

    if (modeRef.current === 'entrance') {
      resetEntranceSequence();
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    let lastRenderAt = 0;
    const easeOutCubic = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    const easeInOutCubic = (x: number) => {
      const tNorm = Math.min(1, Math.max(0, x));
      return tNorm < 0.5 ? 4 * tNorm * tNorm * tNorm : 1 - Math.pow(-2 * tNorm + 2, 3) / 2;
    };

    const animate = (now: number) => {
      if (disposed) return;
      if (document.visibilityState === 'hidden') {
        lastTime = now;
        rafId = window.requestAnimationFrame(animate);
        return;
      }
      if (isEco && now - lastRenderAt < 31) {
        rafId = window.requestAnimationFrame(animate);
        return;
      }
      lastRenderAt = now;
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      elapsed += dt;

      const curMode = modeRef.current;
      const curSpotlight = spotlightAgentRef.current;
      const k = 1 - Math.exp(-5.2 * dt);

      smoothParallax.x += (targetParallax.x - smoothParallax.x) * k;
      smoothParallax.y += (targetParallax.y - smoothParallax.y) * k;

      squadGroup.visible =
        curMode === 'entrance' || curMode === 'meeting' || curMode === 'squad' || curMode === 'spotlight';
      entranceStageDecor.visible = curMode === 'entrance';
      meetingStageDecor.visible = curMode === 'meeting';
      squadStageDecor.visible = curMode === 'squad' || curMode === 'spotlight';
      officeGroup.visible = curMode === 'office';
      campusWrapper.visible = curMode === 'campus';

      if (curMode === 'entrance') {
        entranceElapsed += dt;
        const et = entranceElapsed;

        const lerpAngleShort = (cur: number, target: number, factor: number) => {
          let diff = target - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          return cur + diff * factor;
        };

        // 1) Sliding Glass & Brass Portal Doors glide smoothly open (0.2s -> 1.3s)
        const doorOpen = easeInOutCubic((et - 0.2) / 1.1);
        const doorOffset = 0.65 + doorOpen * 1.18;
        entranceDoorL.position.x = -doorOffset;
        entranceDoorR.position.x = doorOffset;

        // Studio lighting warms dramatically from intimate portal spotlight to full warm gold studio
        const revealWarmth = easeOutCubic((et - 1.0) / 2.1);
        const targetHemiEnt = 0.88 + revealWarmth * 0.54;
        const targetSunEnt = 1.38 + revealWarmth * 0.88;
        hemiLight.intensity += (targetHemiEnt - hemiLight.intensity) * k;
        sunLight.intensity += (targetSunEnt - sunLight.intensity) * k;

        portalBeaconMat.opacity = 0.35 + doorOpen * 0.55 + Math.sin(elapsed * 3.2) * 0.08;
        alcoveHaloMat.opacity = 0.26 - revealWarmth * 0.12 + Math.sin(elapsed * 2.4) * 0.04;
        hexFloorRingMat.opacity = et > 2.6 ? 0.36 + Math.sin(elapsed * 2.4) * 0.1 : 0.14 + revealWarmth * 0.14;

        // 2) Solo Hero Robot (RXDEV1 / scout):
        //    0.70s -> 2.65s: strides through portal down runway straight to the hexagonal center core
        //    2.65s -> 3.65s: greets all 5 teammates with 360° Voxel Vortex
        //    3.65s -> 5.65s: walks cleanly AROUND the front & outer side of its desk (ZERO desk clipping!)
        //    > 5.65s: sits down in its swivel chair facing its computer monitor just like the other 5!
        const scout = squadRigs.scout;
        const scoutSlot = ENTRANCE_HEX_SLOTS.scout;
        scout.holder.visible = true;
        scout.disc.visible = false;

        const walkInProgress = easeInOutCubic((et - 0.7) / 1.95);
        const heroRunwayZ = -5.28 + walkInProgress * (entranceCenterPos.z - -5.28);
        let scoutPose: RobotPose = 'work';

        if (et < 2.65) {
          scout.holder.position.set(0, 0.04, heroRunwayZ);
          scout.holder.rotation.y = et > 0.7 && et < 2.55 ? Math.sin(et * 4.8) * 0.04 : 0;
          scoutPose = et < 0.7 ? 'idle' : 'walk';
        } else if (et < 3.65) {
          scout.holder.position.lerp(entranceCenterPos, k);
          const greetYaw = Math.sin((et - 2.65) * 3.2) * 0.22;
          scout.holder.rotation.y = lerpAngleShort(scout.holder.rotation.y, greetYaw, k);
          scoutPose = 'overdrive';
        } else if (et < 5.75) {
          // Smooth cubic Bezier path AROUND the front-outer perimeter of RXDEV1's desk (1.0m+ clearance!)
          const u = easeInOutCubic((et - 3.65) / 2.0);
          const om = 1 - u;
          const p0x = 0.0;
          const p0z = 0.02;
          const p1x = 0.42;
          const p1z = 2.95;
          const p2x = 3.45;
          const p2z = 2.95;
          const p3x = scoutSlot.robotPos.x;
          const p3z = scoutSlot.robotPos.z;

          const sx =
            om * om * om * p0x +
            3 * om * om * u * p1x +
            3 * om * u * u * p2x +
            u * u * u * p3x;
          const sz =
            om * om * om * p0z +
            3 * om * om * u * p1z +
            3 * om * u * u * p2z +
            u * u * u * p3z;

          // Analytic Bezier tangent so RXDEV1 always faces along its walking curve
          const tx =
            3 * om * om * (p1x - p0x) +
            6 * om * u * (p2x - p1x) +
            3 * u * u * (p3x - p2x);
          const tz =
            3 * om * om * (p1z - p0z) +
            6 * om * u * (p2z - p1z) +
            3 * u * u * (p3z - p2z);
          const walkYaw = Math.atan2(tx, tz);

          const seatDrop = easeInOutCubic((u - 0.84) / 0.16);
          scout.holder.position.set(sx, 0.04 - seatDrop * 0.02, sz);
          const desiredYaw = u > 0.82 ? scoutSlot.workRotY : walkYaw;
          scout.holder.rotation.y = lerpAngleShort(scout.holder.rotation.y, desiredYaw, Math.min(1, dt * 8.5));
          scoutPose = u < 0.9 ? 'walk' : 'work';
        } else {
          scout.holder.position.lerp(scoutSlot.robotPos, k);
          const seatedYaw = scoutSlot.workRotY + smoothParallax.x * 0.08;
          scout.holder.rotation.y = lerpAngleShort(scout.holder.rotation.y, seatedYaw, k);
          scoutPose = 'work';
        }
        updateRxRobot(scout.rig, elapsed, dt, scoutPose);

        // Pulse RXDEV1's 6th PC monitor while waiting, then power up fully once RXDEV1 sits down!
        const scoutDeskMat = hexDeskGlowMats.scout;
        if (scoutDeskMat) {
          scoutDeskMat.opacity = et > 5.45 ? 0.9 : 0.28 + Math.sin(elapsed * 4.2) * 0.15;
        }
        scoutDeskBeaconMat.opacity = et > 5.55 ? 0.12 : 0.38 + Math.sin(elapsed * 4.6) * 0.22;

        // Sequential emerald runway strips sweep forward underneath RXDEV1's footsteps
        for (let i = 0; i < runwayStrips.length; i++) {
          const stripZ = -4.42 + i * 1.0;
          const dist = Math.abs(heroRunwayZ - stripZ);
          const passed = heroRunwayZ >= stripZ - 0.25;
          const peak = et < 3.0 ? Math.max(0, 1 - dist / 1.15) : 0;
          const baseGlow = et > 2.8 ? 0.24 + Math.sin(elapsed * 2.5 - i * 0.55) * 0.08 : passed ? 0.32 : 0.08;
          runwayStrips[i].opacity = Math.min(0.95, baseGlow + peak * 0.65);
        }
        centerWelcomeRingMat.opacity =
          et > 2.5 && et < 3.85
            ? 0.62 + Math.sin(elapsed * 4.5) * 0.18
            : 0.22 + Math.sin(elapsed * 2.2) * 0.06;

        // 3) Trigger WAU Hero Voxel Vortex + Clockwise Hexagonal Team Welcome Wave!
        if (!entranceHeroBurstDone && et >= 2.65) {
          entranceHeroBurstDone = true;
          triggerRobotTap(scout.rig, 'vortex');
        }
        if (!entranceTeamWaveDone && et >= 2.9) {
          entranceTeamWaveDone = true;
          ENTRANCE_GREET_ORDER.forEach((id, idx) => {
            const tid = window.setTimeout(() => {
              if (!disposed && modeRef.current === 'entrance') {
                triggerRobotTap(squadRigs[id].rig, 'vortex');
              }
            }, idx * 120);
            waveTimers.push(tid);
          });
        }

        // 4) All 5 teammates seated at their hexagonal computers — 100% visible at all times!
        const workTurn = easeInOutCubic((et - 2.3) / 1.2);
        ENTRANCE_GREET_ORDER.forEach((id, idx) => {
          const slot = ENTRANCE_HEX_SLOTS[id];
          const entry = squadRigs[id];
          entry.holder.visible = true;
          entry.disc.visible = false;
          entry.holder.position.lerp(slot.robotPos, k);
          const baseYaw = lerpAngleShort(slot.watchPortalRotY, slot.workRotY, workTurn);
          entry.holder.rotation.y = lerpAngleShort(
            entry.holder.rotation.y,
            baseYaw + smoothParallax.x * 0.08,
            k
          );
          const teammatePose: RobotPose =
            et >= 2.85 && et <= 4.15 ? 'overdrive' : idx % 3 === 0 ? 'coffee' : 'work';
          updateRxRobot(entry.rig, elapsed + idx * 0.35, dt, teammatePose);
        });

        // 5) Mini voxel robots play calmly together in their cozy front-left side corner (never roaming across the studio!)
        const tossPhase = (elapsed * 0.48) % 3;
        const fromIdx = Math.floor(tossPhase) % 3;
        const toIdx = (fromIdx + 1) % 3;
        const tossU = tossPhase - Math.floor(tossPhase);
        const tossSmooth = easeInOutCubic(tossU);

        babyBots.forEach((b, i) => {
          b.holder.visible = true;
          const seatAngle = b.phase + Math.sin(elapsed * 0.55 + i * 2.1) * 0.08;
          const tx = playCornerCenter.x + Math.cos(seatAngle) * 0.56;
          const tz = playCornerCenter.z + Math.sin(seatAngle) * 0.56;
          b.curX += (tx - b.curX) * k;
          b.curZ += (tz - b.curZ) * k;

          // Face gently inward toward their shared toy cube & teammates in the side corner
          const lookInYaw =
            Math.atan2(playCornerCenter.x - b.curX, playCornerCenter.z - b.curZ) +
            Math.sin(elapsed * 1.15 + i * 1.9) * 0.16;
          b.curYaw = lerpAngleShort(b.curYaw, lookInYaw, Math.min(1, dt * 6));

          b.holder.position.set(b.curX, 0.064, b.curZ);
          b.holder.rotation.y = b.curYaw;
          const babyPose: RobotPose =
            et >= 2.95 && et <= 4.1
              ? 'overdrive'
              : i === fromIdx || i === toIdx
                ? 'work'
                : 'idle';
          updateRxRobot(b.rig, elapsed * 0.85 + i * 1.1, dt, babyPose);
        });

        // Gently arc the mini glowing voxel toy cube between the 3 mini robots inside their play mat
        const fromBot = babyBots[fromIdx];
        const toBot = babyBots[toIdx];
        if (fromBot && toBot) {
          const ox = fromBot.curX + (toBot.curX - fromBot.curX) * tossSmooth;
          const oz = fromBot.curZ + (toBot.curZ - fromBot.curZ) * tossSmooth;
          const arcY = 0.44 + Math.sin(tossU * Math.PI) * 0.24;
          playToyOrb.position.set(
            playCornerCenter.x + (ox - playCornerCenter.x) * 0.58,
            arcY,
            playCornerCenter.z + (oz - playCornerCenter.z) * 0.58
          );
          playToyOrb.rotation.y = elapsed * 1.8;
          playToyOrb.rotation.x = elapsed * 1.2;
        }

        // 6) Elevated Architectural Hero Camera Sweep (portal close-up -> full hexagonal studio room reveal!)
        const camPull = easeInOutCubic((et - 0.6) / 2.6);
        const cx = 0.45 * (1 - camPull) + Math.sin(camPull * Math.PI) * 0.72 + smoothParallax.x * (0.2 + camPull * 0.95);
        const cy = 1.62 + camPull * (4.55 - 1.62) - smoothParallax.y * (0.12 + camPull * 0.32);
        const cz = -1.65 + camPull * (10.75 - -1.65) + Math.abs(smoothParallax.x) * 0.25 * camPull;
        goalCamPos.set(cx, cy, cz);

        const lx = smoothParallax.x * (0.1 + camPull * 0.24);
        const ly = 1.04 + camPull * (0.72 - 1.04);
        const lz = -5.05 + camPull * (-0.22 - -5.05);
        goalLookAt.set(lx, ly, lz);
      } else {
        // Smoothly balance studio lighting across non-entrance scenes
        const targetHemi =
          curMode === 'campus' ? 1.75 : curMode === 'office' ? 1.48 : curMode === 'meeting' ? 1.32 : 1.2;
        const targetSun =
          curMode === 'campus' ? 2.55 : curMode === 'office' ? 2.25 : curMode === 'meeting' ? 2.08 : 1.98;
        hemiLight.intensity += (targetHemi - hemiLight.intensity) * k;
        sunLight.intensity += (targetSun - sunLight.intensity) * k;
      }

      if (curMode === 'meeting') {
        goalCamPos.set(
          smoothParallax.x * 1.15,
          2.72 - smoothParallax.y * 0.34,
          7.65 + Math.abs(smoothParallax.x) * 0.3
        );
        goalLookAt.set(smoothParallax.x * 0.3, 1.0, -0.35);

        // Rotate speaker every ~3.6 seconds so the boardroom discussion looks genuinely alive!
        const activeSpeakerIdx = Math.floor(elapsed / 3.6) % MEETING_SEAT_ORDER.length;

        MEETING_SEAT_ORDER.forEach((id, idx) => {
          const entry = squadRigs[id];
          entry.holder.visible = true;
          entry.disc.visible = false;
          entry.holder.position.lerp(entry.meetingPos, k);
          const speakTurn = idx === activeSpeakerIdx ? Math.sin(elapsed * 2.1) * 0.14 : 0;
          const targetRot = entry.meetingRotY + speakTurn + smoothParallax.x * 0.14;
          entry.holder.rotation.y += (targetRot - entry.holder.rotation.y) * k;
          const pose: RobotPose =
            idx === activeSpeakerIdx
              ? 'overdrive'
              : idx % 3 === 0
                ? 'coffee'
                : idx % 2 === 0
                  ? 'work'
                  : 'idle';
          updateRxRobot(entry.rig, elapsed, dt, pose);
        });

        // Animate central holographic tabletop core & orbital rings
        meetingHoloGroup.position.y = 1.02 + Math.sin(elapsed * 2.2) * 0.045;
        holoCoreMesh.rotation.y = elapsed * 0.85;
        holoCoreMesh.rotation.x = elapsed * 0.42;
        holoInnerCore.rotation.y = -elapsed * 1.3;
        holoRingA.rotation.z = elapsed * 0.72;
        holoRingB.rotation.z = -elapsed * 0.54;

        // Mini voxel robots play quietly together in the front-left corner of the boardroom (off to the side!)
        const meetCornerX = -4.65;
        const meetCornerZ = 2.35;
        babyBots.forEach((b, i) => {
          b.holder.visible = true;
          const seatAng = b.phase + Math.sin(elapsed * 0.5 + i * 2.0) * 0.08;
          const tx = meetCornerX + Math.cos(seatAng) * 0.48;
          const tz = meetCornerZ + Math.sin(seatAng) * 0.48;
          b.curX += (tx - b.curX) * k;
          b.curZ += (tz - b.curZ) * k;
          const targetYaw =
            Math.atan2(meetCornerX - b.curX, meetCornerZ - b.curZ) +
            Math.sin(elapsed * 1.1 + i * 1.7) * 0.15;
          let diff = targetYaw - b.curYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          b.curYaw += diff * Math.min(1, dt * 6);
          b.holder.position.set(b.curX, 0.065, b.curZ);
          b.holder.rotation.y = b.curYaw;
          updateRxRobot(b.rig, elapsed * 0.85 + i, dt, i === 0 ? 'work' : 'idle');
        });
      } else if (curMode === 'squad') {
        goalCamPos.set(
          smoothParallax.x * 1.15,
          2.35 - smoothParallax.y * 0.34,
          9.55 + Math.abs(smoothParallax.x) * 0.35
        );
        goalLookAt.set(smoothParallax.x * 0.32, 0.96, 0.05);

        AGENT_ORDER.forEach((id, idx) => {
          const entry = squadRigs[id];
          entry.holder.visible = true;
          entry.disc.visible = true;
          entry.holder.position.lerp(entry.lineupPos, k);
          const targetRot = entry.lineupRotY + smoothParallax.x * 0.2;
          entry.holder.rotation.y += (targetRot - entry.holder.rotation.y) * k;
          const pose: RobotPose = idx === 0 ? 'overdrive' : idx % 2 === 0 ? 'work' : 'idle';
          updateRxRobot(entry.rig, elapsed, dt, pose);
        });

        // Mini voxel robots play calmly together in a side corner on the front-right of the gallery stage
        const squadCornerX = 3.95;
        const squadCornerZ = 2.15;
        babyBots.forEach((b, i) => {
          b.holder.visible = true;
          const seatAng = b.phase + Math.sin(elapsed * 0.55 + i * 2.1) * 0.08;
          const tx = squadCornerX + Math.cos(seatAng) * 0.48;
          const tz = squadCornerZ + Math.sin(seatAng) * 0.48;
          b.curX += (tx - b.curX) * k;
          b.curZ += (tz - b.curZ) * k;
          const targetYaw =
            Math.atan2(squadCornerX - b.curX, squadCornerZ - b.curZ) +
            Math.sin(elapsed * 1.1 + i * 1.8) * 0.16;
          let diff = targetYaw - b.curYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          b.curYaw += diff * Math.min(1, dt * 6);
          b.holder.position.set(b.curX, 0.04, b.curZ);
          b.holder.rotation.y = b.curYaw;
          updateRxRobot(b.rig, elapsed * 0.85 + i, dt, i === 1 ? 'work' : 'idle');
        });
      } else if (curMode === 'office') {
        goalCamPos.set(
          0.5 + smoothParallax.x * 1.4,
          5.35 - smoothParallax.y * 0.65,
          8.65
        );
        goalLookAt.set(smoothParallax.x * 0.45, 0.65, -0.6);

        updateRxRobot(officeBotLeft, elapsed, dt, 'work');
        updateRxRobot(officeBotRight, elapsed + 1.2, dt, 'coffee');

        // Baby voxel robot plays calmly in the front-left sofa lounge corner instead of roaming the hallway
        officeBabyHolder.position.set(-3.75, 0.08, 1.05);
        officeBabyHolder.rotation.y = 0.58 + Math.sin(elapsed * 0.9) * 0.22;
        updateRxRobot(officeBabyBot, elapsed * 0.85, dt, 'idle');
      } else if (curMode === 'spotlight') {
        goalCamPos.set(smoothParallax.x * 0.85, 1.72 - smoothParallax.y * 0.25, 3.55);
        goalLookAt.set(0, 0.92, 0);

        AGENT_ORDER.forEach((id) => {
          const entry = squadRigs[id];
          const isFocus = id === curSpotlight;
          entry.holder.visible = isFocus;
          entry.disc.visible = isFocus;
          if (isFocus) {
            entry.holder.position.x += (0 - entry.holder.position.x) * k;
            entry.holder.position.y += (0.04 - entry.holder.position.y) * k;
            entry.holder.position.z += (0 - entry.holder.position.z) * k;
            entry.holder.rotation.y = Math.sin(elapsed * 0.55) * 0.65 + smoothParallax.x * 0.45;
            updateRxRobot(entry.rig, elapsed, dt, poseRef.current);
          }
        });
        babyBots.forEach((b) => {
          b.holder.visible = false;
        });
      } else if (curMode === 'campus') {
        const orbitAngle = Math.sin(elapsed * 0.16) * 0.34 + smoothParallax.x * 0.22;
        goalCamPos.set(
          Math.sin(orbitAngle) * 23.5,
          11.2 - smoothParallax.y * 1.5,
          Math.cos(orbitAngle) * 20.5
        );
        goalLookAt.set(0, 1.8, -0.6);
        ensureExpansionDeck().update(campusExpansion, elapsed, dt, false, now, true);
      }

      camera.position.lerp(goalCamPos, k);
      currentLookAt.lerp(goalLookAt, k);
      camera.lookAt(currentLookAt);

      motes.rotation.y = elapsed * 0.05;
      motes.position.y = Math.sin(elapsed * 0.65) * 0.12;

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    const syncWelcomeRobotAppearances = () => {
      AGENT_ORDER.forEach((id) => {
        setRobotStudioAppearance(squadRigs[id].rig, getSavedRobotAppearance(id));
      });
      babyBots.forEach((b) => {
        setRobotStudioAppearance(b.rig, getSavedRobotAppearance(b.rig.agentId));
      });
      setRobotStudioAppearance(officeBotLeft, getSavedRobotAppearance(officeBotLeft.agentId));
      setRobotStudioAppearance(officeBotRight, getSavedRobotAppearance(officeBotRight.agentId));
      setRobotStudioAppearance(officeBabyBot, getSavedRobotAppearance(officeBabyBot.agentId));
      expansionDeck?.refreshAppearances();
    };
    const unsubscribeWelcomeAppearances = subscribeRobotAppearances(syncWelcomeRobotAppearances);

    // Start live 60 FPS entrance immediately, then stagger background card & portrait captures!
    rafId = window.requestAnimationFrame(animate);
    scheduleStaggeredSnapshots();

    return () => {
      disposed = true;
      unsubscribeWelcomeAppearances();
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(bannerTimerRef.current);
      waveTimers.forEach((tid) => window.clearTimeout(tid));
      snapTimers.forEach((tid) => window.clearTimeout(tid));
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);

      AGENT_ORDER.forEach((id) => disposeRxRobot(squadRigs[id].rig));
      babyBots.forEach((b) => disposeRxRobot(b.rig));
      disposeRxRobot(officeBotLeft);
      disposeRxRobot(officeBotRight);
      disposeRxRobot(officeBabyBot);
      expansionDeck?.dispose();
      geomCache.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((tx) => tx.dispose());
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // sprosti 3D kontekst brskalnika
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [innerCoreMode, isSl]);

  const gl3d = useGl3d();
  const bannerAgentInfo = activeBotBanner ? t.agents[activeBotBanner] : null;

  return (
    <div className="rounded-2xl overflow-hidden border border-amber-100/15 bg-[#17130F] shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
      {/* Top interactive mode bar */}
      <div className="px-4 sm:px-6 py-3 border-b border-amber-100/10 bg-[#1B1612] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#110E0B] border border-amber-100/10 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'entrance', sl: 'Vstop v Studio', en: 'Studio Entrance' },
              { id: 'meeting', sl: 'Konferenčna soba', en: 'Boardroom Meeting' },
              { id: 'squad', sl: 'V isti vrsti', en: 'Single Row' },
              { id: 'office', sl: 'Steklene Pisarne', en: 'Glass Offices' },
              { id: 'campus', sl: 'Kampus & Zlati Dron', en: 'Campus & Drone' },
              { id: 'spotlight', sl: '360° Portret', en: '360° Portrait' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onChangeMode(tab.id);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === tab.id
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-300/30'
                  : 'text-stone-400 hover:text-stone-100 border border-transparent'
              }`}
            >
              {isSl ? tab.sl : tab.en}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {mode === 'entrance' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                replayEntranceRef.current?.();
                onReplayEntrance?.();
              }}
              className="min-h-[34px] px-3.5 py-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>{isSl ? 'Ponovi uvod' : 'Replay Intro'}</span>
            </button>
          )}
          {(mode === 'entrance' || mode === 'meeting' || mode === 'squad' || mode === 'spotlight') && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onTriggerWave();
              }}
              className="min-h-[34px] px-3.5 py-1.5 rounded-lg border border-amber-300/35 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{isSl ? 'Sproži Voxel Val' : 'Trigger Voxel Wave'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Live 3D Interactive WebGL Canvas */}
      <div className="relative w-full aspect-[16/9] min-h-[320px] sm:min-h-[450px] bg-[#181410]">
        <HeroStill lang={lang} mode={mode} agent={spotlightAgent} chip={false} />
        <div
          ref={mountRef}
          className="relative w-full h-full cursor-pointer"
          aria-label={isSl ? 'Interaktivni 3D prikaz RXHQ robotkov' : 'Interactive 3D RXHQ robot showcase'}
        />

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#14100D]/90 via-[#14100D]/30 to-transparent"
          aria-hidden="true"
        />

        {!gl3d.ok && <No3DChip lang={lang} />}

        {bannerAgentInfo &&
          (mode === 'entrance' || mode === 'meeting' || mode === 'squad' || mode === 'spotlight') && (
            <div className="pointer-events-none absolute top-4 left-4 right-4 sm:right-auto max-w-md rounded-xl bg-[#18130F]/95 border border-amber-200/20 px-4 py-2.5">
              <div className="text-xs font-mono text-amber-300">
                {isSl ? '360° Voxel Vortex aktiviran' : '360° Voxel Vortex triggered'}
              </div>
              <div className="text-sm font-semibold text-[#FAF6EF] mt-0.5">
                {bannerAgentInfo.name} · <span className="text-stone-300 font-normal">{bannerAgentInfo.role}</span>
              </div>
            </div>
          )}

        <div className="absolute bottom-3.5 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
          <p className="text-xs sm:text-sm text-stone-200 font-medium">
            {mode === 'entrance'
              ? isSl
                ? 'RXDEV1 vstopa v šestkotni 3D studio do svoje mize — vseh 6 robotkov je pregledno vidnih (klikni za 360° Voxel Vortex).'
                : 'RXDEV1 enters the 6-desk hexagonal 3D studio to take its workstation — all 6 robots clearly visible (click for 360° Voxel Vortex).'
              : mode === 'meeting'
                ? isSl
                  ? 'Vseh 6 RX robotkov na strateškem sestanku v konferenčni sobi — klikni kateregakoli za 360° Voxel Vortex.'
                  : 'All 6 RX robots at a live boardroom strategy meeting — click any robot for a 360° Voxel Vortex.'
                : mode === 'squad'
                  ? isSl
                    ? 'Vseh 6 RX robotkov poravnanih v isti vrsti (z baby robotki spredaj) — klikni za 360° Voxel Vortex.'
                    : 'All 6 RX robots lined up side-by-side in a single row — click any robot for a 360° Voxel Vortex.'
                  : mode === 'office'
                    ? isSl
                      ? 'Resnični 3D pisarni z odprtimi drsnimi vrati, monitorji in baby robotkom na prehodu (klikni za Vortex).'
                      : 'Real 3D glass offices with open sliding doors, live screens, and a patrolling baby robot (click for Vortex).'
                    : mode === 'campus'
                      ? isSl
                        ? 'Resnični 3D severni kampus: nebotičnik, tovarna z baby robotki, podatkovni center in VIP dron.'
                        : 'Real 3D Northern Campus: skyscraper, baby-robot factory, data park, and VIP drone.'
                      : `${t.agents[spotlightAgent].name} — ${t.agents[spotlightAgent].role}`}
          </p>

          {mode === 'spotlight' && (
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'work', labelSl: 'Delo', labelEn: 'Work', Icon: Cpu },
                  { id: 'coffee', labelSl: 'Kava', labelEn: 'Coffee', Icon: Coffee },
                  { id: 'overdrive', labelSl: 'Turbo', labelEn: 'Turbo', Icon: Zap },
                ] as const
              ).map(({ id, labelSl, labelEn, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setSpotlightPose(id);
                  }}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    spotlightPose === id
                      ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                      : 'bg-[#120F0C]/85 text-stone-300 hover:text-white border border-amber-100/15'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{isSl ? labelSl : labelEn}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  triggerSingleBotRef.current?.(spotlightAgent);
                }}
                className="px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-300/35 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Vortex</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {mode === 'spotlight' && (
        <div className="px-4 sm:px-6 py-3 border-t border-amber-100/10 bg-[#1B1612] flex items-center gap-2 overflow-x-auto no-scrollbar">
          {AGENT_ORDER.map((id) => {
            const active = spotlightAgent === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onSelectSpotlightAgent(id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                    : 'bg-[#120F0C] text-stone-300 hover:text-white border border-amber-100/10'
                }`}
              >
                {t.agents[id].name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
