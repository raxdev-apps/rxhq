import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Gl3dStatus } from './No3D';
import { useGl3d } from '../three/gl3d';
import { ROBOT_STILLS } from '../three/robotStills';
import { createSafeRenderer } from '../three/safeRenderer';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RxHqVoxelLogo, drawRxHqVoxelLogoCanvas } from './RxHqVoxelLogo';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Coffee,
  Download,
  Footprints,
  Laptop,
  Maximize2,
  MonitorSmartphone,
  Moon,
  Orbit,
  Palette,
  RotateCcw,
  RotateCw,
  Sliders,
  Smile,
  Sparkles,
  Sun,
  Users,
  User,
  X,
  Zap,
} from 'lucide-react';
import { AGENT_CONFIGS } from '../data/agents';
import type { TranslationPack } from '../i18n/translations';
import { soundEngine } from '../services/sound';
import {
  createRxVoxelRobot,
  createVoxelGeometryCache,
  disposeRxRobot,
  getSavedInnerCoreMode,
  getSavedRobotAppearance,
  getSavedRobotAppearances,
  ROLE_ORDER,
  ROLE_STYLE_CONFIGS,
  saveAllRobotAppearances,
  saveInnerCoreMode,
  saveRobotAppearance,
  setRobotInnerCoreColor,
  setRobotStudioAppearance,
  triggerRobotTap,
  updateRxRobot,
  type InnerCoreColorMode,
  type RobotAppearanceMap,
  type RobotPose,
  type RobotShellFinish,
  type RxVoxelRobotRig,
  type TapEffectMode,
} from '../three/rxVoxelRobot';
import type { AgentId } from '../types/bothq';

interface RxRobotStudio3DProps {
  t: TranslationPack;
  lang?: 'sl' | 'en';
  initialAgentId?: AgentId;
  innerCoreMode?: InnerCoreColorMode;
  onChangeInnerCoreMode?: (mode: InnerCoreColorMode) => void;
  onClose: () => void;
}

type StudioViewMode = 'single' | 'lineup' | 'corner';
type StudioBackdropTheme = 'cyber' | 'oled' | 'showroom' | 'blueprint';
type StudioLightingMood = 'studio' | 'night' | 'warm' | 'neon';
type StudioDockTab = 'animate' | 'customize';

const CORNER_BOX_SIZE = 152;
const CORNER_MARGIN = 22;

const STUDIO_COLOR_SWATCHES: Array<{ labelSl: string; labelEn: string; hex: number | null; css: string }> = [
  { labelSl: 'Privzeto', labelEn: 'Default', hex: null, css: 'linear-gradient(135deg,#22c55e,#38bdf8,#a855f7)' },
  { labelSl: 'Smaragd', labelEn: 'Emerald', hex: 0x22c55e, css: '#22c55e' },
  { labelSl: 'Cian', labelEn: 'Cyan', hex: 0x06b6d4, css: '#06b6d4' },
  { labelSl: 'Zlata', labelEn: 'Gold', hex: 0xf59e0b, css: '#f59e0b' },
  { labelSl: 'Vijolična', labelEn: 'Violet', hex: 0x8b5cf6, css: '#8b5cf6' },
  { labelSl: 'Rdeča', labelEn: 'Red', hex: 0xef4444, css: '#ef4444' },
  { labelSl: 'Roza', labelEn: 'Pink', hex: 0xec4899, css: '#ec4899' },
  { labelSl: 'Ledena', labelEn: 'Ice', hex: 0x60a5fa, css: '#60a5fa' },
];

function drawBigStudioCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    robotName: string;
    roleText: string;
    accentHex: string;
    finishLabel: string;
    innerLabel: string;
    poseLabel: string;
    theme: StudioBackdropTheme;
    lang: 'sl' | 'en';
  }
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  const palettes: Record<
    StudioBackdropTheme,
    { bg0: string; bg1: string; grid: string; border: string; sub: string }
  > = {
    cyber: {
      bg0: '#060a12',
      bg1: '#0c1828',
      grid: 'rgba(56, 189, 248, 0.12)',
      border: opts.accentHex,
      sub: '#94a3b8',
    },
    oled: {
      bg0: '#030406',
      bg1: '#090c12',
      grid: 'rgba(255, 255, 255, 0.05)',
      border: 'rgba(255, 255, 255, 0.25)',
      sub: '#64748b',
    },
    showroom: {
      bg0: '#16110d',
      bg1: '#261c14',
      grid: 'rgba(245, 194, 107, 0.11)',
      border: '#d4a656',
      sub: '#d6c3a8',
    },
    blueprint: {
      bg0: '#07152e',
      bg1: '#0b2552',
      grid: 'rgba(147, 197, 253, 0.18)',
      border: '#60a5fa',
      sub: '#bfdbfe',
    },
  };
  const pal = palettes[opts.theme];

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, pal.bg0);
  grad.addColorStop(0.5, pal.bg1);
  grad.addColorStop(1, pal.bg0);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural LED grid
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Center radial studio glow behind the robot
  const cx = W / 2;
  const cy = H * 0.56;
  const glow = ctx.createRadialGradient(cx, cy, 24, cx, cy, 380);
  glow.addColorStop(0, `${opts.accentHex}44`);
  glow.addColorStop(0.55, `${opts.accentHex}14`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Crisp LED wall border frame
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // Top Header Strip with upgraded 3D voxel RXHQ wordmark
  const studioLogo = drawRxHqVoxelLogoCanvas(ctx, 54, 40, 7.2, 1.4);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 32px sans-serif';
  ctx.fillText('· 3D STUDIO', 54 + studioLogo.width + 20, 80);

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.sub;
  ctx.font = '700 22px monospace';
  ctx.fillText('LIVE CONFIGURATOR · 60 FPS', W - 56, 76);
  ctx.textAlign = 'left';

  // Left Live Spec Card on Big Screen
  ctx.fillStyle = 'rgba(7, 11, 18, 0.62)';
  ctx.fillRect(54, 140, 340, 290);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 140, 340, 290);

  ctx.fillStyle = opts.accentHex;
  ctx.font = '900 34px sans-serif';
  ctx.fillText(opts.robotName.toUpperCase(), 78, 194);
  ctx.fillStyle = pal.sub;
  ctx.font = '600 18px sans-serif';
  ctx.fillText(opts.roleText.slice(0, 28), 78, 224);

  const specs =
    opts.lang === 'sl'
      ? [
          ['BARVA', opts.accentHex.toUpperCase()],
          ['OHIŠJE', opts.finishLabel.toUpperCase()],
          ['NOTRANJOST', opts.innerLabel.toUpperCase()],
          ['ANIMACIJA', opts.poseLabel.toUpperCase()],
        ]
      : [
          ['COLOR', opts.accentHex.toUpperCase()],
          ['SHELL', opts.finishLabel.toUpperCase()],
          ['INNER CORE', opts.innerLabel.toUpperCase()],
          ['ANIMATION', opts.poseLabel.toUpperCase()],
        ];
  specs.forEach(([k, v], i) => {
    const sy = 276 + i * 38;
    ctx.fillStyle = pal.sub;
    ctx.font = '700 15px monospace';
    ctx.fillText(k, 78, sy);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px monospace';
    ctx.fillText(v, 206, sy);
  });

  // Right Live Studio Telemetry & Spectrum Bars on Big Screen
  ctx.fillStyle = 'rgba(7, 11, 18, 0.62)';
  ctx.fillRect(W - 394, 140, 340, 290);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.strokeRect(W - 394, 140, 340, 290);

  ctx.fillStyle = pal.sub;
  ctx.font = '700 16px monospace';
  ctx.fillText(
    opts.lang === 'sl' ? 'STUDIO SPEKTER & KALIBRACIJA' : 'STUDIO SPECTRUM & CALIBRATION',
    W - 370,
    180
  );

  for (let b = 0; b < 14; b++) {
    const bh = 36 + ((b * 37 + 19) % 120);
    ctx.fillStyle = b % 3 === 0 ? opts.accentHex : 'rgba(148, 163, 184, 0.45)';
    ctx.fillRect(W - 370 + b * 21, 354 - bh, 13, bh);
  }
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 16px monospace';
  ctx.fillText('VOXEL CORE · SYNCED', W - 370, 398);

  // Subtle giant watermark ring centered behind robot
  ctx.strokeStyle = `${opts.accentHex}55`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(cx, cy, 212, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function createSoftRadialTexture(
  innerColor: string,
  outerColor: string,
  size = 128
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.55, innerColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const RxRobotStudio3D: React.FC<RxRobotStudio3DProps> = ({
  t,
  lang = 'sl',
  initialAgentId = 'scout',
  innerCoreMode: controlledInnerCore,
  onChangeInnerCoreMode,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gl3d = useGl3d();
  const [selectedAgent, setSelectedAgent] = useState<AgentId>(initialAgentId);
  const [pose, setPose] = useState<RobotPose>('work');
  const [viewMode, setViewMode] = useState<StudioViewMode>('single');
  const [tapEffect, setTapEffect] = useState<TapEffectMode>('pop3x');
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [localInnerCore, setLocalInnerCore] = useState<InnerCoreColorMode>(() =>
    getSavedInnerCoreMode()
  );
  const innerCoreMode = controlledInnerCore ?? localInnerCore;
  const handleSelectInnerCore = (mode: InnerCoreColorMode) => {
    setLocalInnerCore(mode);
    saveInnerCoreMode(mode);
    onChangeInnerCoreMode?.(mode);
  };
  const [controlsOpen, setControlsOpen] = useState<boolean>(() => window.innerWidth >= 640 && window.innerHeight >= 500);
  const [dockTab, setDockTab] = useState<StudioDockTab>('customize');
  const [appearances, setAppearances] = useState<RobotAppearanceMap>(() =>
    getSavedRobotAppearances()
  );
  const currentAppearance = appearances[selectedAgent] ?? {
    accentHex: null,
    shellFinish: 'ivory' as RobotShellFinish,
  };
  const customAccentHex = currentAppearance.accentHex;
  const shellFinish = currentAppearance.shellFinish;
  const updateCurrentAppearance = (patch: {
    accentHex?: number | null;
    shellFinish?: RobotShellFinish;
  }) => {
    const nextCfg = {
      accentHex: patch.accentHex !== undefined ? patch.accentHex : currentAppearance.accentHex,
      shellFinish:
        patch.shellFinish !== undefined ? patch.shellFinish : currentAppearance.shellFinish,
    };
    if (viewMode === 'lineup') {
      setAppearances(saveAllRobotAppearances(nextCfg));
    } else {
      setAppearances(saveRobotAppearance(selectedAgent, nextCfg));
    }
  };
  const [backdropTheme, setBackdropTheme] = useState<StudioBackdropTheme>('cyber');
  const [lightingMood, setLightingMood] = useState<StudioLightingMood>('studio');
  const [bubbleIdx, setBubbleIdx] = useState<number>(0);
  const [cornerChatOpen, setCornerChatOpen] = useState<boolean>(false);
  const [cornerOffset, setCornerOffset] = useState<{ right: number; bottom: number }>({
    right: CORNER_MARGIN,
    bottom: CORNER_MARGIN,
  });

  const poseRef = useRef<RobotPose>(pose);
  poseRef.current = pose;
  const viewModeRef = useRef<StudioViewMode>(viewMode);
  viewModeRef.current = viewMode;
  const selectedAgentRef = useRef<AgentId>(selectedAgent);
  selectedAgentRef.current = selectedAgent;
  const tapEffectRef = useRef<TapEffectMode>(tapEffect);
  tapEffectRef.current = tapEffect;
  const autoSpinRef = useRef<boolean>(autoSpin);
  autoSpinRef.current = autoSpin;
  const cornerOffsetRef = useRef(cornerOffset);
  cornerOffsetRef.current = cornerOffset;
  const clickTimerRef = useRef<number | null>(null);
  const cornerDragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origRight: number;
    origBottom: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origRight: CORNER_MARGIN, origBottom: CORNER_MARGIN });

  const sceneBridgeRef = useRef<{
    triggerTap: (agentId?: AgentId, effect?: TapEffectMode) => void;
    resetCamera: (mode: StudioViewMode) => void;
    applyStage: (mode: StudioViewMode, agentId: AgentId) => void;
    applyInnerCore: (mode: InnerCoreColorMode) => void;
    applyStudioCustomization: (opts: {
      agentId: AgentId;
      appearances: RobotAppearanceMap;
      accentHex: number | null;
      shellFinish: RobotShellFinish;
      backdropTheme: StudioBackdropTheme;
      lightingMood: StudioLightingMood;
      robotName: string;
      roleText: string;
      innerLabel: string;
      poseLabel: string;
      lang: 'sl' | 'en';
    }) => void;
  } | null>(null);

  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge) return;
    bridge.applyStage(viewMode, selectedAgent);
  }, [viewMode, selectedAgent]);

  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge) return;
    bridge.applyInnerCore(innerCoreMode);
  }, [innerCoreMode]);

  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge) return;
    const innerLabel =
      lang === 'sl'
        ? innerCoreMode === 'ivory'
          ? 'Bela'
          : innerCoreMode === 'roleMain'
            ? 'Barva'
            : 'Črna'
        : innerCoreMode === 'ivory'
          ? 'White'
          : innerCoreMode === 'roleMain'
            ? 'Color'
            : 'Black';
    const poseLabel =
      pose === 'rest' ? (lang === 'sl' ? 'Spanje' : 'Sleep') : t.studio3d.poses[pose];
    bridge.applyStudioCustomization({
      agentId: selectedAgent,
      appearances,
      accentHex: customAccentHex,
      shellFinish,
      backdropTheme,
      lightingMood,
      robotName: t.agents[selectedAgent].name,
      roleText: t.agents[selectedAgent].role,
      innerLabel,
      poseLabel,
      lang,
    });
  }, [
    selectedAgent,
    appearances,
    customAccentHex,
    shellFinish,
    backdropTheme,
    lightingMood,
    innerCoreMode,
    pose,
    lang,
    t,
  ]);

  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge) return;
    bridge.resetCamera(viewMode);
  }, [viewMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL detection (tunes rendering cost without altering scene fidelity)
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const glProbe = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      const dbg = glProbe?.getExtension('WEBGL_debug_renderer_info');
      const rendererName = dbg ? String(glProbe?.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      isSoftwareGl = /swiftshader|llvmpipe|software|microsoft basic render|warp/i.test(rendererName);
      glProbe?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      isSoftwareGl = false;
    }

    let viewportW = Math.max(container.clientWidth, 320);
    let viewportH = Math.max(container.clientHeight, 320);

    const renderer = createSafeRenderer(container, {
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    if (!renderer) return;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(viewportW, viewportH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const bgColor = new THREE.Color(0x07090b);
    const scene = new THREE.Scene();
    scene.background = bgColor;
    scene.fog = new THREE.Fog(0x07090b, 15, 32);

    // Studio IBL via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    if ('environmentIntensity' in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.72;
    }

    const camera = new THREE.PerspectiveCamera(36, viewportW / viewportH, 0.1, 60);
    camera.position.set(1.65, 1.52, 4.35);

    // Dedicated lightweight camera for live Bottom-Right Corner Widget preview (reuses exact same WebGL context!)
    const cornerCamera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    cornerCamera.position.set(0.18, 1.05, 3.65);
    cornerCamera.lookAt(0, 0.96, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.9, 0.25);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 12.5;
    controls.minPolarAngle = 0.24;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.autoRotateSpeed = 1.05;

    // 2. Crisp Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x1c1f24, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
    keyLight.position.set(3.4, 6.4, 5.4);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(512, 512);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -5.8;
      keyLight.shadow.camera.right = 5.8;
      keyLight.shadow.camera.top = 4.6;
      keyLight.shadow.camera.bottom = -4.6;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x4ade80, 0.65);
    rimLight.position.set(-4.0, 3.6, -4.4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xfaf9f5, 0.85);
    fillLight.position.set(-1.5, 1.8, 5.4);
    scene.add(fillLight);

    // 3. Warm Honey-Oak Turntable Pedestal + Wide 6-Agent Stage
    const stageGeoms: THREE.BufferGeometry[] = [];
    const stageMats: THREE.Material[] = [];
    const stageTextures: THREE.Texture[] = [];

    const trackGeom = <T extends THREE.BufferGeometry>(g: T): T => {
      stageGeoms.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      stageMats.push(m);
      return m;
    };

    const floorGlowTex = createSoftRadialTexture('rgba(34, 197, 94, 0.14)', 'rgba(7, 9, 11, 0)');
    stageTextures.push(floorGlowTex);
    const floorPlane = new THREE.Mesh(
      trackGeom(new THREE.CircleGeometry(10.0, 40)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: floorGlowTex,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.y = -0.145;
    scene.add(floorPlane);

    const oakTopMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x563d2d,
        roughness: 0.74,
        metalness: 0.04,
      })
    );
    const darkBaseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x241b16,
        roughness: 0.65,
        metalness: 0.2,
      })
    );
    const emeraldTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 0.85,
        roughness: 0.25,
        metalness: 0.2,
      })
    );

    const singlePedestal = new THREE.Group();
    scene.add(singlePedestal);

    const oakTop = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(1.42, 1.48, 0.09, 48)), oakTopMat);
    oakTop.position.y = -0.045;
    oakTop.receiveShadow = true;
    singlePedestal.add(oakTop);

    const darkRim = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(1.52, 1.58, 0.08, 48)), darkBaseMat);
    darkRim.position.y = -0.11;
    darkRim.receiveShadow = true;
    singlePedestal.add(darkRim);

    const glowRing = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(1.5, 0.015, 10, 64)), emeraldTrimMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = -0.072;
    singlePedestal.add(glowRing);

    const wideStage = new THREE.Group();
    wideStage.visible = false;
    scene.add(wideStage);

    const wideTop = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(4.6, 4.72, 0.09, 64)), oakTopMat);
    wideTop.position.set(0, -0.045, -0.15);
    wideTop.receiveShadow = true;
    wideStage.add(wideTop);

    const wideRim = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(4.78, 4.9, 0.08, 64)), darkBaseMat);
    wideRim.position.set(0, -0.11, -0.15);
    wideRim.receiveShadow = true;
    wideStage.add(wideRim);

    const wideRing = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(4.74, 0.018, 10, 80)), emeraldTrimMat);
    wideRing.rotation.x = Math.PI / 2;
    wideRing.position.set(0, -0.072, -0.15);
    wideStage.add(wideRing);

    // HUGE CURVED MODERN STUDIO LED CANVAS ("VELIKO PLATNO") + DUAL SOFTBOX PILLARS!
    const studioArchGroup = new THREE.Group();
    scene.add(studioArchGroup);

    const bigScreenCanvas = document.createElement('canvas');
    bigScreenCanvas.width = 1408;
    bigScreenCanvas.height = 576;
    const initSavedApp = getSavedRobotAppearance(selectedAgentRef.current);
    const initEffectiveHex =
      initSavedApp.accentHex ?? ROLE_STYLE_CONFIGS[selectedAgentRef.current].gColor;
    const initRoleHex = `#${initEffectiveHex.toString(16).padStart(6, '0')}`;
    const initFinishLabels: Record<RobotShellFinish, string> =
      lang === 'sl'
        ? { ivory: 'Slonovina', titanium: 'Titan', obsidian: 'Obsidian', gold: 'Zlato', mint: 'Mint' }
        : { ivory: 'Ivory', titanium: 'Titanium', obsidian: 'Obsidian', gold: 'Gold', mint: 'Mint' };
    drawBigStudioCanvas(bigScreenCanvas, {
      robotName: t.agents[selectedAgentRef.current].name,
      roleText: t.agents[selectedAgentRef.current].role,
      accentHex: initRoleHex,
      finishLabel: initFinishLabels[initSavedApp.shellFinish],
      innerLabel:
        lang === 'sl'
          ? innerCoreMode === 'ivory'
            ? 'Bela'
            : innerCoreMode === 'roleMain'
              ? 'Barva'
              : 'Črna'
          : innerCoreMode === 'ivory'
            ? 'White'
            : innerCoreMode === 'roleMain'
              ? 'Color'
              : 'Black',
      poseLabel:
        poseRef.current === 'rest'
          ? lang === 'sl'
            ? 'Spanje'
            : 'Sleep'
          : t.studio3d.poses[poseRef.current],
      theme: 'cyber',
      lang,
    });
    const bigScreenTex = new THREE.CanvasTexture(bigScreenCanvas);
    bigScreenTex.colorSpace = THREE.SRGBColorSpace;
    bigScreenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    stageTextures.push(bigScreenTex);

    // Wide curved cinema LED wall wrapping softly behind the turntable
    // Flip horizontal UVs (u -> 1 - u) because we view the inside (THREE.BackSide) of the cylinder
    const curvedScreenGeom = trackGeom(
      new THREE.CylinderGeometry(6.8, 6.8, 4.3, 44, 1, true, Math.PI * 0.7, Math.PI * 0.6)
    );
    const uvAttr = curvedScreenGeom.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setX(i, 1 - uvAttr.getX(i));
    }
    uvAttr.needsUpdate = true;
    const curvedScreenMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: bigScreenTex,
        side: THREE.BackSide,
        toneMapped: false,
      })
    );
    const curvedScreenMesh = new THREE.Mesh(curvedScreenGeom, curvedScreenMat);
    curvedScreenMesh.position.set(0, 2.25, 2.35);
    studioArchGroup.add(curvedScreenMesh);

    // Architectural dark aluminum frame arcs top & bottom of the huge screen
    const screenArchTrimGeom = trackGeom(
      new THREE.TorusGeometry(6.84, 0.06, 10, 48, Math.PI * 0.62)
    );
    const archTrimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x161c28, roughness: 0.32, metalness: 0.72 })
    );
    for (const ty of [0.08, 4.42]) {
      const trim = new THREE.Mesh(screenArchTrimGeom, archTrimMat);
      trim.rotation.x = Math.PI / 2;
      trim.rotation.z = Math.PI * 0.19;
      trim.position.set(0, ty, 2.35);
      studioArchGroup.add(trim);
    }

    // Twin vertical studio softbox light panels flanking the curved screen
    const softPanelFrameGeom = trackGeom(new THREE.BoxGeometry(0.18, 3.6, 0.72));
    const softPanelGlowGeom = trackGeom(new THREE.PlaneGeometry(0.56, 3.35));
    const softPanelGlowMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, toneMapped: false, side: THREE.DoubleSide })
    );
    for (const side of [-1, 1]) {
      const panelG = new THREE.Group();
      panelG.position.set(side * 5.65, 1.9, -2.15);
      panelG.rotation.y = side * -0.52;
      const frame = new THREE.Mesh(softPanelFrameGeom, archTrimMat);
      panelG.add(frame);
      const glowFace = new THREE.Mesh(softPanelGlowGeom, softPanelGlowMat);
      glowFace.position.set(-side * 0.1, 0, 0);
      glowFace.rotation.y = -side * (Math.PI / 2);
      panelG.add(glowFace);
      studioArchGroup.add(panelG);
    }

    // Signature soft green underglow oval shadow under feet
    const shadowTex = createSoftRadialTexture('rgba(34, 197, 94, 0.44)', 'rgba(0, 0, 0, 0)');
    stageTextures.push(shadowTex);
    const contactShadowGeom = trackGeom(new THREE.PlaneGeometry(1.32, 1.12));
    const contactShadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );

    // 4. Build All 6 Flagship RX Astro Rigs sharing ONE RoundedBox geometry & shade texture
    const geomCache = createVoxelGeometryCache();
    const rigs = new Map<AgentId, RxVoxelRobotRig>();
    const hitProxies: THREE.Object3D[] = [];

    ROLE_ORDER.forEach((id, idx) => {
      const rig = createRxVoxelRobot(id, geomCache, idx * 1.15);
      const cShadow = new THREE.Mesh(contactShadowGeom, contactShadowMat);
      cShadow.rotation.x = -Math.PI / 2;
      cShadow.position.y = 0.012;
      rig.root.add(cShadow);

      scene.add(rig.root);
      rigs.set(id, rig);
      hitProxies.push(rig.hitProxy);
    });

    // Camera transition state
    let isCameraLerping = false;
    const camGoalPos = new THREE.Vector3(1.65, 1.65, 5.15);
    const camGoalTarget = new THREE.Vector3(0, 1.05, 0.1);
    camera.position.copy(camGoalPos);
    controls.target.copy(camGoalTarget);

    const resetCamera = (mode: StudioViewMode) => {
      if (mode === 'lineup') {
        camGoalPos.set(0, 2.55, 9.2);
        camGoalTarget.set(0, 1.05, 0.15);
      } else {
        camGoalPos.set(1.65, 1.65, 5.15);
        camGoalTarget.set(0, 1.05, 0.1);
      }
      isCameraLerping = mode !== 'corner';
    };

    const applyStage = (mode: StudioViewMode, activeAgent: AgentId) => {
      const isCorner = mode === 'corner';
      scene.background = isCorner ? null : bgColor;
      floorPlane.visible = !isCorner;
      studioArchGroup.visible = !isCorner;
      singlePedestal.visible = mode === 'single';
      wideStage.visible = mode === 'lineup';

      ROLE_ORDER.forEach((id, idx) => {
        const rig = rigs.get(id);
        if (!rig) return;
        if (mode === 'single') {
          rig.root.visible = id === activeAgent;
          rig.root.position.set(0, 0, 0);
          rig.root.rotation.set(0, 0, 0);
        } else if (mode === 'corner') {
          rig.root.visible = id === activeAgent;
          rig.root.position.set(0, 0, 0);
          rig.root.rotation.set(0, -0.18, 0);
        } else {
          rig.root.visible = true;
          const norm = (idx - 2.5) / 2.5;
          const x = norm * 3.35;
          const z = -0.82 + Math.cos(norm * 1.15) * 0.95;
          rig.root.position.set(x, 0, z);
          rig.root.rotation.set(0, -norm * 0.34, 0);
        }
      });
    };

    applyStage(viewModeRef.current, selectedAgentRef.current);

    sceneBridgeRef.current = {
      triggerTap: (agentId, effect) => {
        const chosenEffect = effect ?? tapEffectRef.current;
        if (viewModeRef.current === 'lineup' && !agentId) {
          rigs.forEach((r) => triggerRobotTap(r, chosenEffect));
        } else {
          const rig = rigs.get(agentId ?? selectedAgentRef.current);
          if (rig) triggerRobotTap(rig, chosenEffect);
        }
      },
      resetCamera,
      applyStage,
      applyInnerCore: (mode) => {
        rigs.forEach((r) => setRobotInnerCoreColor(r, mode));
      },
      applyStudioCustomization: (opts) => {
        const effectiveAccent = opts.accentHex ?? ROLE_STYLE_CONFIGS[opts.agentId].gColor;
        const accentCss = `#${effectiveAccent.toString(16).padStart(6, '0')}`;

        // Update every robot's live color & shell material from the unified Studio map
        rigs.forEach((r, rid) => {
          const cfg = opts.appearances[rid] ?? { accentHex: null, shellFinish: 'ivory' };
          setRobotStudioAppearance(r, {
            accentHex: cfg.accentHex,
            shellFinish: cfg.shellFinish,
          });
        });

        // Sync turntable neon trim & rim light to chosen color!
        emeraldTrimMat.color.setHex(effectiveAccent);
        emeraldTrimMat.emissive.setHex(effectiveAccent);
        rimLight.color.setHex(effectiveAccent);

        // Apply studio lighting mood
        if (opts.lightingMood === 'night') {
          keyLight.intensity = 0.72;
          keyLight.color.setHex(0x93c5fd);
          hemiLight.intensity = 0.45;
          fillLight.intensity = 0.35;
          rimLight.intensity = 1.35;
          softPanelGlowMat.color.setHex(0x38bdf8);
        } else if (opts.lightingMood === 'warm') {
          keyLight.intensity = 2.05;
          keyLight.color.setHex(0xffe0b2);
          hemiLight.intensity = 1.1;
          fillLight.intensity = 0.9;
          rimLight.intensity = 0.8;
          softPanelGlowMat.color.setHex(0xfff1d6);
        } else if (opts.lightingMood === 'neon') {
          keyLight.intensity = 1.15;
          keyLight.color.setHex(0xe2e8f0);
          hemiLight.intensity = 0.65;
          fillLight.intensity = 0.6;
          rimLight.intensity = 1.8;
          softPanelGlowMat.color.setHex(effectiveAccent);
        } else {
          keyLight.intensity = 1.85;
          keyLight.color.setHex(0xfff5e4);
          hemiLight.intensity = 1.05;
          fillLight.intensity = 0.85;
          rimLight.intensity = 0.65;
          softPanelGlowMat.color.setHex(0xf8fafc);
        }

        const finishNames: Record<RobotShellFinish, string> =
          opts.lang === 'sl'
            ? {
                ivory: 'Slonovina',
                titanium: 'Titan',
                obsidian: 'Obsidian',
                gold: 'Zlato',
                mint: 'Mint',
              }
            : {
                ivory: 'Ivory',
                titanium: 'Titanium',
                obsidian: 'Obsidian',
                gold: 'Gold',
                mint: 'Mint',
              };
        drawBigStudioCanvas(bigScreenCanvas, {
          robotName: opts.robotName,
          roleText: opts.roleText,
          accentHex: accentCss,
          finishLabel: finishNames[opts.shellFinish],
          innerLabel: opts.innerLabel,
          poseLabel: opts.poseLabel,
          theme: opts.backdropTheme,
          lang: opts.lang,
        });
        bigScreenTex.needsUpdate = true;
      },
    };

    const onControlsStart = () => {
      isCameraLerping = false;
    };
    controls.addEventListener('start', onControlsStart);

    // 5. Click-to-Poke Raycasting
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (viewModeRef.current === 'corner') return;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 7) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const visibleProxies = hitProxies.filter((p) => p.parent?.visible);
      const hits = raycaster.intersectObjects(visibleProxies, false);
      if (hits.length > 0) {
        const hitAgent = hits[0].object.userData.agentId as AgentId | undefined;
        if (hitAgent) {
          const rig = rigs.get(hitAgent);
          if (rig) {
            soundEngine.playTap();
            if (viewModeRef.current === 'lineup') {
              setSelectedAgent(hitAgent);
            }
            // 1 click -> 3x Pop, 2 clicks -> Full Forward Cube Vortex!
            if (clickTimerRef.current !== null) {
              window.clearTimeout(clickTimerRef.current);
              clickTimerRef.current = null;
              setTapEffect('vortex');
              triggerRobotTap(rig, 'vortex');
            } else {
              clickTimerRef.current = window.setTimeout(() => {
                clickTimerRef.current = null;
                setTapEffect('pop3x');
                triggerRobotTap(rig, 'pop3x');
              }, 230);
            }
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // 6. Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      viewportW = Math.max(Math.floor(entry.contentRect.width), 320);
      viewportH = Math.max(Math.floor(entry.contentRect.height), 320);
      camera.aspect = viewportW / viewportH;
      camera.updateProjectionMatrix();
      renderer.setSize(viewportW, viewportH);
    });
    resizeObserver.observe(container);

    // 7. Smooth 60 FPS GPU / Fence-Paced Software-GL Loop
    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const scheduleNext = (cb: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        rafId = window.requestAnimationFrame(cb);
        return;
      }
      const gl = renderer.getContext();
      if (gl instanceof WebGL2RenderingContext) {
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (fence) {
          gl.flush();
          const poll = () => {
            if (disposed) {
              gl.deleteSync(fence);
              return;
            }
            const status = gl.clientWaitSync(fence, 0, 0);
            if (status === gl.TIMEOUT_EXPIRED) {
              timeoutId = window.setTimeout(poll, 16);
              return;
            }
            gl.deleteSync(fence);
            timeoutId = window.setTimeout(cb, 80);
          };
          timeoutId = window.setTimeout(poll, 16);
          return;
        }
      }
      timeoutId = window.setTimeout(cb, 80);
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const mode = viewModeRef.current;
      const activePose = mode === 'corner' ? 'idle' : poseRef.current;

      rigs.forEach((rig) => {
        if (rig.root.visible) {
          updateRxRobot(rig, elapsed, dt, activePose);
          if (mode === 'single') {
            rig.root.position.y = -0.34 * (rig.currentVisualScale - 1);
          } else {
            rig.root.position.y = 0;
          }
        }
      });

      if (mode === 'corner') {
        // Dynamically expand the bottom-right scissor viewport when popping 3x or swirling into a vortex
        // so RX Astro grows freely out of the corner with ZERO edge clipping!
        const activeRig = rigs.get(selectedAgentRef.current);
        const popScale = activeRig?.currentVisualScale ?? 1;
        const vortexEnv = activeRig?.currentVortexEnvelope ?? 0;
        const expandFactor = Math.max(popScale, 1 + vortexEnv * 0.85);
        const maxBox = Math.max(CORNER_BOX_SIZE, Math.min(viewportW - 24, viewportH - 72, 460));
        const dynBox = Math.min(maxBox, Math.round(CORNER_BOX_SIZE * expandFactor));

        cornerCamera.position.set(
          0.18 * expandFactor,
          1.02 * popScale + vortexEnv * 0.12,
          3.65 * expandFactor
        );
        cornerCamera.lookAt(0, 0.96 * popScale, 0);

        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, viewportW, viewportH);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, true);

        const offset = cornerOffsetRef.current;
        const centerX = viewportW - offset.right - CORNER_BOX_SIZE / 2;
        const centerY = offset.bottom + CORNER_BOX_SIZE / 2;
        const x = Math.max(0, Math.min(viewportW - dynBox, Math.round(centerX - dynBox / 2)));
        const y = Math.max(0, Math.min(viewportH - dynBox, Math.round(centerY - dynBox / 2)));
        renderer.setScissorTest(true);
        renderer.setScissor(x, y, dynBox, dynBox);
        renderer.setViewport(x, y, dynBox, dynBox);
        renderer.render(scene, cornerCamera);
        renderer.setScissorTest(false);
      } else {
        if (isCameraLerping) {
          const alpha = 1 - Math.exp(-6.5 * dt);
          camera.position.lerp(camGoalPos, alpha);
          controls.target.lerp(camGoalTarget, alpha);
          if (
            camera.position.distanceTo(camGoalPos) < 0.02 &&
            controls.target.distanceTo(camGoalTarget) < 0.02
          ) {
            isCameraLerping = false;
          }
        }
        controls.autoRotate = autoSpinRef.current && !isCameraLerping;
        controls.update();

        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, viewportW, viewportH);
        renderer.setClearColor(bgColor, 1);
        renderer.render(scene, camera);
      }

      scheduleNext(tick);
    };

    tick();

    return () => {
      disposed = true;
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
      sceneBridgeRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();

      rigs.forEach((rig) => disposeRxRobot(rig));
      rigs.clear();
      geomCache.dispose();
      stageGeoms.forEach((g) => g.dispose());
      stageMats.forEach((m) => m.dispose());
      stageTextures.forEach((tex) => tex.dispose());
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // sprosti 3D kontekst brskalnika

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeCopy = t.agents[selectedAgent];
  const activeAccent = AGENT_CONFIGS[selectedAgent].accent;
  const activeBubbleText = t.studio3d.cornerBubbles[bubbleIdx % t.studio3d.cornerBubbles.length];

  const poseButtons: Array<{ id: RobotPose; label: string; icon: React.ReactNode }> = [
    { id: 'idle', label: t.studio3d.poses.idle, icon: <Smile className="w-3.5 h-3.5" /> },
    { id: 'walk', label: t.studio3d.poses.walk, icon: <Footprints className="w-3.5 h-3.5" /> },
    { id: 'work', label: t.studio3d.poses.work, icon: <Laptop className="w-3.5 h-3.5" /> },
    { id: 'coffee', label: t.studio3d.poses.coffee, icon: <Coffee className="w-3.5 h-3.5" /> },
    { id: 'overdrive', label: t.studio3d.poses.overdrive, icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'rest', label: lang === 'sl' ? 'Spanje' : 'Sleep', icon: <Moon className="w-3.5 h-3.5" /> },
  ];

  const handleSelectAgent = (id: AgentId) => {
    soundEngine.playTap();
    setSelectedAgent(id);
    if (viewMode === 'lineup') {
      setViewMode('single');
    }
  };

  const handleSelectPose = (nextPose: RobotPose) => {
    if (nextPose === 'overdrive') {
      soundEngine.playOverdrive();
    } else {
      soundEngine.playTap();
    }
    setPose(nextPose);
  };

  const handleTriggerEffect = (effect: TapEffectMode) => {
    setTapEffect(effect);
    soundEngine.playTap();
    sceneBridgeRef.current?.triggerTap(viewMode === 'lineup' ? undefined : selectedAgent, effect);
  };

  const handleCornerTap = () => {
    soundEngine.playTap();
    if (clickTimerRef.current !== null) {
      // Double-click -> Full Forward Cube Vortex!
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      setTapEffect('vortex');
      setBubbleIdx((i) => (i + 1) % t.studio3d.cornerBubbles.length);
      sceneBridgeRef.current?.triggerTap(selectedAgent, 'vortex');
    } else {
      // Single-click -> 3x Pop + toggle RX Chat helper panel!
      clickTimerRef.current = window.setTimeout(() => {
        clickTimerRef.current = null;
        setTapEffect('pop3x');
        setCornerChatOpen((open) => !open);
        setBubbleIdx((i) => (i + 1) % t.studio3d.cornerBubbles.length);
        sceneBridgeRef.current?.triggerTap(selectedAgent, 'pop3x');
      }, 230);
    }
  };

  const handleCornerPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    cornerDragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origRight: cornerOffset.right,
      origBottom: cornerOffset.bottom,
    };
  };

  const handleCornerPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = cornerDragRef.current;
    if (!drag.active) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      const maxRight = Math.max(16, window.innerWidth - CORNER_BOX_SIZE - 16);
      const maxBottom = Math.max(16, window.innerHeight - CORNER_BOX_SIZE - 76);
      setCornerOffset({
        right: Math.max(12, Math.min(maxRight, drag.origRight - dx)),
        bottom: Math.max(12, Math.min(maxBottom, drag.origBottom - dy)),
      });
    }
  };

  const handleCornerPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = cornerDragRef.current;
    if (!drag.active) return;
    drag.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if capture already released
    }
    if (!drag.moved) {
      handleCornerTap();
    }
  };

  const handleDownloadZipBackup = async () => {
    soundEngine.playTap();
    try {
      const res = await fetch('/exports/rxhq-bothq-backup.zip', { cache: 'no-store' });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'rxhq-bothq-backup.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore download errors
    }
  };

  const headerSubtitle =
    viewMode === 'corner'
      ? t.studio3d.cornerTitle
      : viewMode === 'lineup'
        ? t.studio3d.lineupTitle
        : `${t.studio3d.heroSubtitle} · ${activeCopy.name}`;

  return (
    <div className="fixed inset-0 z-40 bg-[#07090B] text-[#FAF9F5] select-none overflow-hidden">
      {/* Live RAXDEV Portal & Google Menu Backdrop when previewing the Bottom-Right Corner Companion */}
      {viewMode === 'corner' && (
        <div className="fixed inset-0 z-10 pt-[72px] px-4 sm:px-8 flex flex-col items-center justify-center bg-[#06080A]">
          <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#0C1016] p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-white/8 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                <span className="font-display text-lg font-bold tracking-tight">
                  RAX<span className="text-[#22C55E]">DEV</span>
                </span>
              </div>
              <RxHqVoxelLogo height={16} />
            </div>

            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-display font-bold text-[#FAF9F5]">
                {t.studio3d.cornerCardTitle}
              </h2>
              <p className="text-sm text-neutral-400 leading-relaxed">
                {t.studio3d.cornerCardBody}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {['RXHQ', 'RAX Apps', 'RX Rewards'].map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-white/8 bg-[#11161F] px-3 py-3 text-center text-xs font-medium text-neutral-300"
                >
                  {item}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleTriggerEffect('vortex')}
                  className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    tapEffect === 'vortex'
                      ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/10 bg-white/5 text-neutral-300 hover:text-white'
                  }`}
                >
                  <Orbit className="w-3.5 h-3.5" />
                  <span>{t.studio3d.vortexBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTriggerEffect('pop3x')}
                  className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    tapEffect === 'pop3x'
                      ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/10 bg-white/5 text-neutral-300 hover:text-white'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>{t.studio3d.pop3xBtn}</span>
                </button>
              </div>
              <p className="text-xs text-emerald-400/90">{t.studio3d.cornerHint} ↘</p>
            </div>
          </div>
        </div>
      )}

      {!gl3d.ok && viewMode !== 'corner' && (
        <div className="rx-studio-still">
          <img src={ROBOT_STILLS[selectedAgent]} alt={t.agents[selectedAgent].name} />
          <Gl3dStatus lang={lang} />
        </div>
      )}

      {/* Dedicated Full-Viewport Three.js Canvas Mount (floats transparently over corner in 'corner' mode) */}
      <div
        ref={mountRef}
        className={`fixed inset-0 ${
          viewMode === 'corner'
            ? 'z-20 pointer-events-none'
            : 'z-0 cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Interactive Draggable Corner Target + Speech Bubble / RX Chat Panel in 'corner' mode */}
      {viewMode === 'corner' && (
        <div
          className="fixed z-25 flex flex-col items-end"
          style={{ right: `${cornerOffset.right}px`, bottom: `${cornerOffset.bottom}px` }}
        >
          {cornerChatOpen ? (
            <div className="mb-2 w-[270px] sm:w-[300px] rounded-2xl border border-[#22C55E]/55 bg-[#0D1118]/96 p-3.5 shadow-2xl space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                  <span className="text-xs font-bold text-[#FAF9F5]">RX Astro</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCornerChatOpen(false)}
                  className="p-1 rounded-md text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label={t.inspector.close}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-neutral-200 leading-relaxed">
                {t.studio3d.cornerChatGreeting}
              </p>
              <div className="rounded-lg border border-white/10 bg-[#141A24] px-2.5 py-2 text-[11px] text-neutral-400">
                {t.studio3d.cornerChatPlaceholder}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleCornerTap}
              className="mb-1 max-w-[230px] rounded-2xl border border-[#22C55E]/75 bg-[#101319]/95 px-3.5 py-2 text-xs font-semibold text-[#74F2A1] shadow-xl hover:bg-[#151A22] transition-colors cursor-pointer text-right"
            >
              {activeBubbleText}
            </button>
          )}
          <button
            type="button"
            onPointerDown={handleCornerPointerDown}
            onPointerMove={handleCornerPointerMove}
            onPointerUp={handleCornerPointerUp}
            aria-label={t.studio3d.cornerHint}
            className="rounded-full bg-transparent cursor-grab active:cursor-grabbing focus:outline-none touch-none"
            style={{ width: `${CORNER_BOX_SIZE}px`, height: `${CORNER_BOX_SIZE}px` }}
          />
        </div>
      )}

      {/* Minimal Top Studio Header (no backdrop-blur over WebGL) */}
      <header className="rx-studio-head fixed top-0 left-0 right-0 z-30 h-[54px] px-3 sm:px-5 bg-[#0B0E12]/92 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 shrink-0 sm:shrink sm:min-w-0">
          <button
            type="button"
            aria-label={t.studio3d.backToWorkshop}
            onClick={() => {
              soundEngine.playTap();
              onClose();
            }}
            className="min-h-[38px] px-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-neutral-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.studio3d.backToWorkshop}</span>
          </button>

          <div className="min-w-0 hidden sm:flex items-center gap-2.5 truncate">
            <RxHqVoxelLogo height={18} />
            <span className="text-white/20 text-xs hidden sm:inline">/</span>
            <span className="text-xs font-medium text-neutral-300 truncate">{headerSubtitle}</span>
          </div>
        </div>

        {/* Right View Mode + Orbit Tools */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex rounded-lg border border-white/12 bg-[#0F1319] p-0.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setViewMode('single');
              }}
              className={`min-h-[32px] px-2 sm:px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'single'
                  ? 'bg-[#22C55E] text-black font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>{t.studio3d.soloView}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setViewMode('lineup');
              }}
              className={`min-h-[32px] px-2 sm:px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'lineup'
                  ? 'bg-[#22C55E] text-black font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t.studio3d.lineupView}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setSelectedAgent('scout');
                setViewMode('corner');
              }}
              className={`min-h-[32px] px-2 sm:px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'corner'
                  ? 'bg-[#22C55E] text-black font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              <MonitorSmartphone className="w-3.5 h-3.5" />
              <span>{t.studio3d.cornerView}</span>
            </button>
          </div>

          {viewMode !== 'corner' && (
            <>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setAutoSpin((v) => !v);
                }}
                className={`min-h-[36px] min-w-[36px] px-2 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  autoSpin
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/10 bg-white/5 text-neutral-400 hover:text-white'
                }`}
                title={t.studio3d.autoSpin}
                aria-label={t.studio3d.autoSpin}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.studio3d.autoSpin}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  sceneBridgeRef.current?.resetCamera(viewMode);
                }}
                className="min-h-[36px] min-w-[36px] rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                title={t.canvasHints.resetView}
                aria-label={t.canvasHints.resetView}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleDownloadZipBackup}
            className="min-h-[36px] px-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-xs font-semibold text-emerald-300 hidden sm:inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            title={lang === 'sl' ? 'Prenesi ZIP backup' : 'Download ZIP backup'}
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Backup .zip</span>
          </button>
        </div>
      </header>

      {/* Collapsible Bottom Control Dock (hidden in corner preview so bottom-right stays 100% clear) */}
      {viewMode !== 'corner' && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-[780px] flex flex-col items-center pointer-events-none">
          <div className="rx-studio-tabs pointer-events-auto mb-1.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setControlsOpen((v) => !v);
              }}
              className="px-3 py-1 rounded-lg bg-[#0D1016]/95 border border-white/12 text-[11px] font-medium text-neutral-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {controlsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              <span>{controlsOpen ? t.studio3d.hideControls : t.studio3d.showControls}</span>
            </button>

            {controlsOpen && (
              <div className="inline-flex rounded-lg bg-[#0D1016]/95 border border-white/12 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setDockTab('customize');
                  }}
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    dockTab === 'customize'
                      ? 'bg-[#22C55E] text-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  <Palette className="w-3 h-3" />
                  <span>{lang === 'sl' ? 'Barve & Platno' : 'Colors & Stage'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setDockTab('animate');
                  }}
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    dockTab === 'animate'
                      ? 'bg-[#22C55E] text-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  <Sliders className="w-3 h-3" />
                  <span>{lang === 'sl' ? 'Robotki & Poze' : 'Robots & Poses'}</span>
                </button>
              </div>
            )}
          </div>

          {controlsOpen && (
            <div className="rx-studio-panel pointer-events-auto w-full rounded-2xl bg-[#0B0E14]/96 border border-white/12 p-3 sm:p-3.5 shadow-2xl space-y-2.5">
              {/* Row 1: All 6 RX Astro Characters (always accessible) */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {ROLE_ORDER.map((id) => {
                  const isSelected = viewMode === 'single' && selectedAgent === id;
                  const dotColor = AGENT_CONFIGS[id].accent;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectAgent(id)}
                      className={`min-h-[34px] px-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-500/18 border-emerald-400/80 text-white'
                          : 'bg-[#12161F] border-white/8 text-neutral-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span className="truncate">{t.agents[id].name}</span>
                    </button>
                  );
                })}
              </div>

              {dockTab === 'customize' ? (
                <div className="space-y-2 pt-1.5 border-t border-white/8">
                  {/* Accent / Visor Color Swatches + Reset */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-neutral-400 mr-0.5">
                        {lang === 'sl' ? 'Barva:' : 'Color:'}
                      </span>
                      {STUDIO_COLOR_SWATCHES.map((sw) => {
                        const active = customAccentHex === sw.hex;
                        const swLabel = lang === 'sl' ? sw.labelSl : sw.labelEn;
                        return (
                          <button
                            key={sw.labelEn}
                            type="button"
                            onClick={() => {
                              soundEngine.playTap();
                              updateCurrentAppearance({ accentHex: sw.hex });
                            }}
                            title={swLabel}
                            className={`h-7 px-2 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                              active
                                ? 'bg-white/12 border-emerald-400 text-white font-semibold'
                                : 'bg-[#12161F] border-white/10 text-neutral-300 hover:border-white/30'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                              style={{ background: sw.css }}
                            />
                            <span className="hidden md:inline">{swLabel}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        updateCurrentAppearance({ accentHex: null, shellFinish: 'ivory' });
                        setBackdropTheme('cyber');
                        setLightingMood('studio');
                        handleSelectInnerCore('ivory');
                      }}
                      className="h-7 px-2.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/12 text-[11px] font-medium text-neutral-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{lang === 'sl' ? 'Ponastavi' : 'Reset'}</span>
                    </button>
                  </div>

                  {/* Shell Finish + Inner Core */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/8">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-neutral-400">
                        {lang === 'sl' ? 'Ohišje:' : 'Shell:'}
                      </span>
                      {(
                        [
                          { id: 'ivory', label: lang === 'sl' ? 'Slonovina' : 'Ivory' },
                          { id: 'titanium', label: lang === 'sl' ? 'Titan' : 'Titanium' },
                          { id: 'obsidian', label: 'Obsidian' },
                          { id: 'gold', label: lang === 'sl' ? 'Zlato' : 'Gold' },
                          { id: 'mint', label: 'Mint' },
                        ] as Array<{ id: RobotShellFinish; label: string }>
                      ).map((fin) => (
                        <button
                          key={fin.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            updateCurrentAppearance({ shellFinish: fin.id });
                          }}
                          className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                            shellFinish === fin.id
                              ? 'bg-emerald-500/18 border-emerald-400 text-white font-semibold'
                              : 'bg-[#12161F] border-white/10 text-neutral-300 hover:text-white'
                          }`}
                        >
                          {fin.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-neutral-400">
                        {lang === 'sl' ? 'Notranjost:' : 'Inner:'}
                      </span>
                      {(
                        [
                          { id: 'ivory', label: lang === 'sl' ? 'Bela' : 'White', swatch: '#ebe7de' },
                          {
                            id: 'roleMain',
                            label: lang === 'sl' ? 'Barva' : 'Color',
                            swatch: `#${ROLE_STYLE_CONFIGS[selectedAgent].gColor.toString(16).padStart(6, '0')}`,
                          },
                          { id: 'black', label: lang === 'sl' ? 'Črna' : 'Black', swatch: '#07080b' },
                        ] as Array<{ id: InnerCoreColorMode; label: string; swatch: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            handleSelectInnerCore(opt.id);
                          }}
                          className={`h-7 px-2 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            innerCoreMode === opt.id
                              ? 'bg-emerald-500/18 border-emerald-400 text-white font-semibold'
                              : 'bg-[#12161F] border-white/10 text-neutral-300 hover:text-white'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/25 shrink-0"
                            style={{ backgroundColor: opt.swatch }}
                          />
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Big Backdrop Screen Theme + Studio Lighting Mood */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/8">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-neutral-400">
                        {lang === 'sl' ? 'Platno:' : 'Stage:'}
                      </span>
                      {(
                        [
                          { id: 'cyber', label: 'Cyber LED' },
                          { id: 'oled', label: lang === 'sl' ? 'OLED Temno' : 'OLED Dark' },
                          { id: 'showroom', label: 'Showroom' },
                          { id: 'blueprint', label: lang === 'sl' ? 'Načrt' : 'Blueprint' },
                        ] as Array<{ id: StudioBackdropTheme; label: string }>
                      ).map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setBackdropTheme(th.id);
                          }}
                          className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                            backdropTheme === th.id
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                              : 'bg-[#12161F] border-white/10 text-neutral-300 hover:text-white'
                          }`}
                        >
                          {th.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-neutral-400">
                        {lang === 'sl' ? 'Luč:' : 'Light:'}
                      </span>
                      {(
                        [
                          { id: 'studio', label: 'Studio', icon: <Sun className="w-3 h-3" /> },
                          { id: 'night', label: lang === 'sl' ? 'Noč' : 'Night', icon: <Moon className="w-3 h-3" /> },
                          { id: 'warm', label: lang === 'sl' ? 'Toplo' : 'Warm', icon: <Sparkles className="w-3 h-3" /> },
                          { id: 'neon', label: 'Neon', icon: <Zap className="w-3 h-3" /> },
                        ] as Array<{ id: StudioLightingMood; label: string; icon: React.ReactNode }>
                      ).map((lm) => (
                        <button
                          key={lm.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setLightingMood(lm.id);
                          }}
                          className={`h-7 px-2 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            lightingMood === lm.id
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-semibold'
                              : 'bg-[#12161F] border-white/10 text-neutral-300 hover:text-white'
                          }`}
                        >
                          {lm.icon}
                          <span>{lm.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 pt-1.5 border-t border-white/8">
                  {/* Live Smooth Animations + Tap Scatter Burst */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {poseButtons.map((btn) => {
                        const active = pose === btn.id;
                        return (
                          <button
                            key={btn.id}
                            type="button"
                            onClick={() => handleSelectPose(btn.id)}
                            className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                              active
                                ? btn.id === 'overdrive'
                                  ? 'bg-amber-400 text-black border-amber-300 font-semibold'
                                  : btn.id === 'rest'
                                    ? 'bg-sky-400 text-black border-sky-300 font-semibold'
                                    : 'bg-[#22C55E] text-black border-[#4ADE80] font-semibold'
                                : 'bg-[#12161F] border-white/8 text-neutral-300 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            {btn.icon}
                            <span>{btn.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleTriggerEffect('vortex')}
                        className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          tapEffect === 'vortex'
                            ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                            : 'border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/18 text-emerald-300'
                        }`}
                      >
                        <Orbit className="w-3.5 h-3.5" />
                        <span>{t.studio3d.vortexBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTriggerEffect('pop3x')}
                        className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          tapEffect === 'pop3x'
                            ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                            : 'border-white/12 bg-white/6 hover:bg-white/12 text-neutral-200'
                        }`}
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>{t.studio3d.pop3xBtn}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-neutral-400 px-0.5">
                    <span className="truncate">
                      <strong className="text-white">{activeCopy.name}</strong> · {activeCopy.role}
                    </span>
                    <span className="text-neutral-500 shrink-0">{t.studio3d.dragHint}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
