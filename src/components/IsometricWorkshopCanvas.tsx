import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { AGENT_CONFIGS, AGENT_ORDER, formatCompact, getOverclockTier } from '../data/agents';
import { ROBOT_STILLS } from '../three/robotStills';
import type { AgentId, AgentState, GoldenCrate } from '../types/bothq';

export interface CanvasPulseEvent {
  id: number;
  agentId: AgentId;
  text: string;
  color: string;
}

interface IsometricWorkshopCanvasProps {
  agents: Record<AgentId, AgentState>;
  coins: number;
  selectedAgentId: AgentId | null;
  pendingApprovalsCount: number;
  isOverdriveActive: boolean;
  goldenCrate: GoldenCrate | null;
  pulseEvent: CanvasPulseEvent | null;
  resetViewLabel: string;
  unlockLabel: string;
  goldenCrateLabel: string;
  agentLabels: Record<AgentId, string>;
  onSelectAgent: (id: AgentId | null) => void;
  onTapAgent: (id: AgentId) => void;
  onCollectCrate: (crateId: string) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface FloatingLabel {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface HitRegion {
  type: 'agent' | 'crate';
  id: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

const TILE_W = 58;
const TILE_H = 30;

export const IsometricWorkshopCanvas: React.FC<IsometricWorkshopCanvasProps> = ({
  agents,
  coins,
  selectedAgentId,
  pendingApprovalsCount,
  isOverdriveActive,
  goldenCrate,
  pulseEvent,
  resetViewLabel,
  unlockLabel,
  goldenCrateLabel,
  agentLabels,
  onSelectAgent,
  onTapAgent,
  onCollectCrate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPannedOrZoomed, setIsPannedOrZoomed] = useState(false);

  // Mutable refs for 60 FPS loop without React re-renders
  const propsRef = useRef({
    agents,
    coins,
    selectedAgentId,
    pendingApprovalsCount,
    isOverdriveActive,
    goldenCrate,
    unlockLabel,
    goldenCrateLabel,
    agentLabels,
  });
  propsRef.current = {
    agents,
    coins,
    selectedAgentId,
    pendingApprovalsCount,
    isOverdriveActive,
    goldenCrate,
    unlockLabel,
    goldenCrateLabel,
    agentLabels,
  };

  const cameraRef = useRef({
    panX: 0,
    panY: 0,
    zoom: 1,
    targetPanX: 0,
    targetPanY: 0,
    targetZoom: 1,
  });

  const interactionRef = useRef({
    isDragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    hoveredId: null as string | null,
  });

  const hitRegionsRef = useRef<HitRegion[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const labelsRef = useRef<FloatingLabel[]>([]);
  const scatterTimersRef = useRef<Record<AgentId, number>>({
    scout: 0,
    creator: 0,
    closer: 0,
    manager: 0,
    sparky: 0,
    oracle: 0,
  });

  // Trigger particle bursts from external events (upgrade, unlock, approval)
  const lastPulseIdRef = useRef<number>(0);
  useEffect(() => {
    if (!pulseEvent || pulseEvent.id === lastPulseIdRef.current) return;
    lastPulseIdRef.current = pulseEvent.id;
    scatterTimersRef.current[pulseEvent.agentId] = 1.0;

    const hit = hitRegionsRef.current.find(
      (r) => r.type === 'agent' && r.id === pulseEvent.agentId
    );
    if (hit) {
      spawnBurst(hit.cx, hit.cy - 20, pulseEvent.color, 18);
      labelsRef.current.push({
        x: hit.cx,
        y: hit.cy - 44,
        vy: -36,
        text: pulseEvent.text,
        color: pulseEvent.color,
        life: 1.25,
        maxLife: 1.25,
      });
    }
  }, [pulseEvent]);

  function spawnBurst(x: number, y: number, color: string, count = 12) {
    const palette = [color, '#FAF9F5', '#22C55E', '#FDE047'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 35 + Math.random() * 75;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: 3 + Math.random() * 4,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0.65 + Math.random() * 0.4,
        maxLife: 1.05,
        gravity: 135,
      });
    }
  }

  const handleResetView = () => {
    cameraRef.current.targetPanX = 0;
    cameraRef.current.targetPanY = 0;
    cameraRef.current.targetZoom = 1;
    setIsPannedOrZoomed(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();
    let viewportW = window.innerWidth;
    let viewportH = window.innerHeight;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      viewportW = Math.max(320, rect.width);
      viewportH = Math.max(320, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(viewportW * dpr);
      canvas.height = Math.round(viewportH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Helper: project isometric (ix, iy, z) to screen coordinates
    const makeProjector = (originX: number, originY: number, scale: number) => {
      return (ix: number, iy: number, z = 0) => ({
        x: originX + (ix - iy) * TILE_W * scale,
        y: originY + (ix + iy) * TILE_H * scale - z * scale,
      });
    };

    // Draw an isometric 3-face box centered around (ix, iy) with base at z
    const drawIsoBox = (
      proj: (ix: number, iy: number, z?: number) => { x: number; y: number },
      ix: number,
      iy: number,
      z: number,
      w: number,
      d: number,
      h: number,
      topColor: string,
      leftColor: string,
      rightColor: string,
      strokeColor?: string
    ) => {
      const hw = w / 2;
      const hd = d / 2;

      const t0 = proj(ix - hw, iy - hd, z + h);
      const t1 = proj(ix + hw, iy - hd, z + h);
      const t2 = proj(ix + hw, iy + hd, z + h);
      const t3 = proj(ix - hw, iy + hd, z + h);

      const b1 = proj(ix + hw, iy - hd, z);
      const b2 = proj(ix + hw, iy + hd, z);
      const b3 = proj(ix - hw, iy + hd, z);

      // Left-front face (iy + hd)
      ctx.beginPath();
      ctx.moveTo(t3.x, t3.y);
      ctx.lineTo(t2.x, t2.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.lineTo(b3.x, b3.y);
      ctx.closePath();
      ctx.fillStyle = leftColor;
      ctx.fill();
      if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Right-front face (ix + hw)
      ctx.beginPath();
      ctx.moveTo(t2.x, t2.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.closePath();
      ctx.fillStyle = rightColor;
      ctx.fill();
      if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Top face
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.lineTo(t2.x, t2.y);
      ctx.lineTo(t3.x, t3.y);
      ctx.closePath();
      ctx.fillStyle = topColor;
      ctx.fill();
      if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    };

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    };

    // Draw potted cozy voxel plant
    const drawPlant = (
      proj: (ix: number, iy: number, z?: number) => { x: number; y: number },
      ix: number,
      iy: number,
      z: number,
      scale: number,
      time: number
    ) => {
      drawIsoBox(proj, ix, iy, z, 0.24, 0.24, 11, '#C96D4B', '#A85539', '#8E432B');
      const sway = Math.sin(time * 2.1 + ix * 3) * 1.4 * scale;
      const top = proj(ix, iy, z + 15);
      const leaves = [
        { dx: -6, dy: -5, r: 5.5, c: '#38A169' },
        { dx: 6, dy: -4, r: 5.2, c: '#2F855A' },
        { dx: 0, dy: -10, r: 6.2, c: '#48BB78' },
        { dx: -2, dy: -2, r: 4.5, c: '#68D391' },
      ];
      for (const leaf of leaves) {
        ctx.beginPath();
        ctx.arc(top.x + leaf.dx * scale + sway, top.y + leaf.dy * scale, leaf.r * scale, 0, Math.PI * 2);
        ctx.fillStyle = leaf.c;
        ctx.fill();
      }
    };

    // Draw brass pipe with animated emerald energy pulse between two iso points
    const drawConduit = (
      proj: (ix: number, iy: number, z?: number) => { x: number; y: number },
      points: Array<[number, number, number]>,
      scale: number,
      time: number,
      overdrive: boolean,
      active: boolean
    ) => {
      const pts = points.map(([ix, iy, z]) => proj(ix, iy, z));
      if (pts.length < 2) return;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Dark outer casing
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.strokeStyle = '#5C3D23';
      ctx.lineWidth = 7.2 * scale;
      ctx.stroke();

      // Warm brass pipe body
      ctx.strokeStyle = active ? '#C9965B' : '#4A4640';
      ctx.lineWidth = 4.6 * scale;
      ctx.stroke();

      // Highlight strip
      ctx.strokeStyle = active ? '#F2D2A2' : '#6A655D';
      ctx.lineWidth = 1.4 * scale;
      ctx.stroke();

      // Animated emerald energy packet traveling along conduit
      if (active) {
        const speed = overdrive ? 1.35 : 0.55;
        const progress = (time * speed + points[0][0] * 0.23) % 1;
        const segIdx = Math.min(pts.length - 2, Math.floor(progress * (pts.length - 1)));
        const localT = progress * (pts.length - 1) - segIdx;
        const px = pts[segIdx].x + (pts[segIdx + 1].x - pts[segIdx].x) * localT;
        const py = pts[segIdx].y + (pts[segIdx + 1].y - pts[segIdx].y) * localT;

        ctx.beginPath();
        ctx.arc(px, py, (overdrive ? 4.4 : 3.1) * scale, 0, Math.PI * 2);
        ctx.fillStyle = overdrive ? '#FDE047' : '#4ADE80';
        ctx.shadowColor = overdrive ? '#F59E0B' : '#22C55E';
        ctx.shadowBlur = 10 * scale;
        ctx.fill();
      }
      ctx.restore();
    };

    const labelQueue: Array<() => void> = [];

    // Pravi RX robotki: portreti iz 3D sveta
    const sprites = {} as Record<AgentId, HTMLImageElement>;
    for (const id of AGENT_ORDER) {
      sprites[id] = new Image();
      sprites[id].src = ROBOT_STILLS[id];
    }
    const drawSprite = (id: AgentId, x: number, footY: number, h: number, locked = false): boolean => {
      const img = sprites[id];
      if (!img.complete || !img.naturalWidth) return false;
      const w = (h * img.naturalWidth) / img.naturalHeight;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, footY - h * 0.02, w * 0.3, w * 0.11, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(40, 20, 6, 0.32)';
      ctx.fill();
      if (locked) ctx.globalAlpha = 0.5;
      ctx.drawImage(img, x - w / 2, footY - h, w, h);
      ctx.restore();
      return true;
    };

    // Draw our signature hybrid Cozy-Tactile + RAXDEV Micro-Voxel RX Bot
    const drawRobot = (
      sx: number,
      sy: number,
      scale: number,
      agentId: AgentId,
      accent: string,
      time: number,
      overdrive: boolean,
      scatter: number,
      extra?: { holdingCoffee?: boolean; holdingTablet?: boolean; alertBadge?: boolean }
    ) => {
      const speedMult = overdrive ? 2.1 : 1.0;
      const phase = time * 3.1 * speedMult + agentId.length * 1.7;
      const bob = Math.sin(phase) * 2.4 * scale;
      const scatterOffset = scatter > 0 ? Math.sin(scatter * Math.PI) * 9 * scale : 0;

      const hop = Math.abs(bob) * 0.7 + scatterOffset;
      if (drawSprite(agentId, sx, sy + 16 * scale - hop, 78 * scale)) {
        if (extra?.alertBadge) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx + 24 * scale, sy - 56 * scale, 10 * scale, 0, Math.PI * 2);
          ctx.fillStyle = '#ffc53d';
          ctx.fill();
          ctx.fillStyle = '#3a2404';
          ctx.font = `800 ${Math.round(13 * scale)}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', sx + 24 * scale, sy - 55.5 * scale);
          ctx.restore();
        }
        return;
      }

      ctx.save();
      ctx.translate(sx, sy + bob);

      // Soft ground shadow
      ctx.beginPath();
      ctx.ellipse(0, 14 * scale - bob * 0.6, 15 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fill();

      // Cute feet
      ctx.fillStyle = '#2B2D36';
      drawRoundedRect(-10 * scale, 8 * scale, 7.5 * scale, 6 * scale, 3 * scale);
      ctx.fill();
      drawRoundedRect(2.5 * scale, 8 * scale, 7.5 * scale, 6 * scale, 3 * scale);
      ctx.fill();

      // Torso (cozy rounded shell + warm ivory chest micro-voxel plate)
      const bodyGrad = ctx.createLinearGradient(-13 * scale, -10 * scale, 13 * scale, 10 * scale);
      bodyGrad.addColorStop(0, '#FAF9F5');
      bodyGrad.addColorStop(0.28, accent);
      bodyGrad.addColorStop(1, '#1E2028');
      drawRoundedRect(-12.5 * scale, -8 * scale, 25 * scale, 18.5 * scale, 8 * scale);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1 * scale;
      ctx.stroke();

      // Chest core LED + ivory panel
      drawRoundedRect(-6.5 * scale, -3 * scale, 13 * scale, 8 * scale, 3 * scale);
      ctx.fillStyle = 'rgba(22, 22, 26, 0.72)';
      ctx.fill();
      // 3 micro-voxel core status squares
      const ledColors = overdrive ? ['#FDE047', '#4ADE80', '#FDE047'] : ['#22C55E', accent, '#FAF9F5'];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = ledColors[i];
        ctx.fillRect((-4.2 + i * 3.2) * scale, -0.5 * scale, 2.1 * scale, 2.8 * scale);
      }

      // Arms (animated gently)
      const armWave = Math.sin(phase * 1.4) * 2.2 * scale;
      ctx.fillStyle = accent;
      // Left arm
      drawRoundedRect(-17.5 * scale, (-4 + armWave * 0.6) * scale, 5.5 * scale, 12 * scale, 3 * scale);
      ctx.fill();
      // Right arm
      drawRoundedRect(12 * scale, (-4 - armWave * 0.6) * scale, 5.5 * scale, 12 * scale, 3 * scale);
      ctx.fill();

      // Optional Manager coffee mug (left hand) & holographic emerald tablet (right hand)
      if (extra?.holdingCoffee) {
        drawRoundedRect(-21 * scale, 0 * scale, 7 * scale, 7.5 * scale, 2 * scale);
        ctx.fillStyle = '#FAF9F5';
        ctx.fill();
        ctx.fillStyle = '#6F4E37';
        ctx.fillRect(-19.5 * scale, 0.8 * scale, 4 * scale, 1.5 * scale);
        // Steam wisps
        ctx.strokeStyle = 'rgba(250, 249, 245, 0.65)';
        ctx.lineWidth = 1.2 * scale;
        ctx.beginPath();
        const steamShift = Math.sin(time * 4) * 1.5 * scale;
        ctx.moveTo(-18 * scale, -2 * scale);
        ctx.quadraticCurveTo(-19 * scale + steamShift, -6 * scale, -17 * scale, -9 * scale);
        ctx.stroke();
      }
      if (extra?.holdingTablet) {
        ctx.save();
        ctx.translate(18 * scale, -2 * scale);
        ctx.rotate(-0.15);
        drawRoundedRect(-5 * scale, -8 * scale, 11 * scale, 14 * scale, 2.5 * scale);
        ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
        ctx.fill();
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 1.2 * scale;
        ctx.stroke();
        // Checkmark
        ctx.beginPath();
        ctx.moveTo(-2.2 * scale, -0.5 * scale);
        ctx.lineTo(0, 1.8 * scale);
        ctx.lineTo(3.2 * scale, -3.2 * scale);
        ctx.strokeStyle = '#FAF9F5';
        ctx.lineWidth = 1.5 * scale;
        ctx.stroke();
        ctx.restore();
      }

      // Head helmet (with micro-voxel scatter & ivory crown highlight)
      ctx.save();
      ctx.translate(0, -18 * scale - scatterOffset * 0.5);

      // Floating organic RX micro-voxels around the helmet (living particle signature)
      const mvOffsets = [
        { x: -16, y: -11, p: 0.2 },
        { x: 15, y: -9, p: 1.8 },
        { x: -14, y: 6, p: 3.1 },
        { x: 14, y: 7, p: 4.5 },
      ];
      for (const mv of mvOffsets) {
        const floatY = Math.sin(time * 2.6 + mv.p) * 1.8 * scale;
        const burst = scatterOffset * 1.3;
        const mx = (mv.x + (mv.x > 0 ? burst : -burst)) * scale;
        const my = mv.y * scale + floatY - burst * 0.4;
        ctx.fillStyle = mv.p > 2 ? '#22C55E' : '#FAF9F5';
        ctx.globalAlpha = scatter > 0 ? 0.95 : 0.7;
        ctx.fillRect(mx - 1.6 * scale, my - 1.6 * scale, 3.2 * scale, 3.2 * scale);
      }
      ctx.globalAlpha = 1;

      // Helmet main rounded cube-dome
      const headGrad = ctx.createLinearGradient(-15 * scale, -14 * scale, 14 * scale, 12 * scale);
      headGrad.addColorStop(0, '#FAF9F5');
      headGrad.addColorStop(0.22, accent);
      headGrad.addColorStop(1, '#262830');
      drawRoundedRect(-15 * scale, -13 * scale, 30 * scale, 23 * scale, 10 * scale);
      ctx.fillStyle = headGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1 * scale;
      ctx.stroke();

      // Dark sleek visor
      drawRoundedRect(-11 * scale, -7.5 * scale, 22 * scale, 12.5 * scale, 5.5 * scale);
      ctx.fillStyle = '#141519';
      ctx.fill();

      // Eyes (blinking occasionally + subtle scan)
      const blinkCycle = (time + agentId.charCodeAt(0) * 0.37) % 4.2;
      const isBlinking = blinkCycle > 4.04;
      const scanX = agentId === 'scout' ? Math.sin(time * 2.2) * 2.2 * scale : 0;
      const eyeColor = overdrive ? '#FDE047' : '#4ADE80';

      ctx.fillStyle = eyeColor;
      ctx.shadowColor = eyeColor;
      ctx.shadowBlur = 6 * scale;
      if (isBlinking) {
        ctx.fillRect(-6.5 * scale + scanX, -2 * scale, 4.2 * scale, 1.3 * scale);
        ctx.fillRect(2.3 * scale + scanX, -2 * scale, 4.2 * scale, 1.3 * scale);
      } else {
        ctx.beginPath();
        ctx.arc(-4.4 * scale + scanX, -2 * scale, 2.3 * scale, 0, Math.PI * 2);
        ctx.arc(4.4 * scale + scanX, -2 * scale, 2.3 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Subtle emerald cheek pixels & warm smile
      ctx.fillStyle = 'rgba(34, 197, 94, 0.55)';
      ctx.fillRect(-8.5 * scale, 0.8 * scale, 2 * scale, 1.5 * scale);
      ctx.fillRect(6.5 * scale, 0.8 * scale, 2 * scale, 1.5 * scale);

      ctx.beginPath();
      ctx.arc(0, 0.5 * scale, 2.6 * scale, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = '#FAF9F5';
      ctx.lineWidth = 1.2 * scale;
      ctx.stroke();

      // Antenna
      ctx.strokeStyle = '#E6E4DD';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(0, -13 * scale);
      ctx.lineTo(0, -20 * scale);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -21.5 * scale, 3 * scale, 0, Math.PI * 2);
      ctx.fillStyle = overdrive ? '#FDE047' : accent;
      ctx.shadowColor = overdrive ? '#F59E0B' : accent;
      ctx.shadowBlur = 8 * scale;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Floating Overdrive coffee/sparkle particles
      if (overdrive) {
        for (let k = 0; k < 2; k++) {
          const pT = (time * 1.7 + k * 0.5 + agentId.length) % 1;
          const px = Math.sin(pT * 6 + k) * 9 * scale;
          const py = -22 * scale - pT * 18 * scale;
          ctx.fillStyle = k === 0 ? '#FDE047' : '#4ADE80';
          ctx.globalAlpha = 1 - pT;
          ctx.fillRect(px - 1.5 * scale, py - 1.5 * scale, 3 * scale, 3 * scale);
        }
        ctx.globalAlpha = 1;
      }

      // Scout live approval alert voxel cube
      if (extra?.alertBadge) {
        const bounce = Math.abs(Math.sin(time * 4.5)) * 5 * scale;
        ctx.save();
        ctx.translate(16 * scale, -26 * scale - bounce);
        drawRoundedRect(-8 * scale, -8 * scale, 16 * scale, 16 * scale, 4 * scale);
        ctx.fillStyle = '#22C55E';
        ctx.shadowColor = '#22C55E';
        ctx.shadowBlur = 12 * scale;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#05140A';
        ctx.font = `700 ${Math.round(11 * scale)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', 0, 0.5 * scale);
        ctx.restore();
      }

      ctx.restore(); // head
      ctx.restore(); // robot
    };

    // Draw Locked Hologram Workstation Blueprint
    const drawLockedHologram = (
      proj: (ix: number, iy: number, z?: number) => { x: number; y: number },
      ix: number,
      iy: number,
      z: number,
      scale: number,
      agentId: AgentId,
      unlockCost: number,
      canAfford: boolean,
      isSelected: boolean,
      time: number,
      unlockText: string
    ) => {
      const center = proj(ix, iy, z);
      const pulse = 0.65 + 0.35 * Math.sin(time * 2.8 + ix);
      const baseColor = canAfford ? '#22C55E' : '#94A3B8';

      ctx.save();
      // Dashed isometric footprint
      const p0 = proj(ix - 0.52, iy - 0.52, z + 1);
      const p1 = proj(ix + 0.52, iy - 0.52, z + 1);
      const p2 = proj(ix + 0.52, iy + 0.52, z + 1);
      const p3 = proj(ix - 0.52, iy + 0.52, z + 1);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fillStyle = canAfford
        ? `rgba(34, 197, 94, ${0.1 + 0.06 * pulse})`
        : 'rgba(148, 163, 184, 0.06)';
      ctx.fill();
      ctx.setLineDash([4 * scale, 4 * scale]);
      ctx.strokeStyle = isSelected ? '#4ADE80' : baseColor;
      ctx.lineWidth = (isSelected ? 2 : 1.2) * scale;
      ctx.stroke();
      ctx.setLineDash([]);

      drawSprite(agentId, center.x, center.y + 10 * scale, 70 * scale, true);

      // Napisi se izrišejo po robotkih, da jih ti ne prekrijejo
      labelQueue.push(() => {
        ctx.save();
        // Ime in cena
        const badgeY = center.y + 24 * scale;
        const name = propsRef.current.agentLabels[agentId];
        const price = `${canAfford ? `${unlockText} · ` : ''}${formatCompact(unlockCost, 1)} mRX`;
        const f1 = Math.max(11, Math.round(11 * scale));
        const f2 = Math.max(11, Math.round(10.5 * scale));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `600 ${f2}px "Plus Jakarta Sans", sans-serif`;
        const w2 = ctx.measureText(price).width;
        ctx.font = `800 ${f1}px "Plus Jakarta Sans", sans-serif`;
        const bw = Math.max(w2, ctx.measureText(name).width) + 18;
        const bh = f1 + f2 + 12;
        drawRoundedRect(center.x - bw / 2, badgeY - bh / 2, bw, bh, 8);
        ctx.fillStyle = canAfford ? 'rgba(21, 128, 61, 0.96)' : 'rgba(17, 24, 22, 0.92)';
        ctx.fill();
        ctx.strokeStyle = canAfford ? '#6ee7a0' : 'rgba(255, 255, 255, 0.26)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(name, center.x, badgeY - f2 / 2 - 1);
        ctx.font = `600 ${f2}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = canAfford ? '#dcfce7' : '#c3cec8';
        ctx.fillText(price, center.x, badgeY + f1 / 2 + 2);
        ctx.restore();
      });

      ctx.restore();
      return { cx: center.x, cy: center.y - 18 * scale };
    };

    // Draw Overclock Milestone Pylons (every 10 levels)
    const drawOverclockHalo = (
      proj: (ix: number, iy: number, z?: number) => { x: number; y: number },
      ix: number,
      iy: number,
      z: number,
      tier: number,
      accent: string,
      scale: number,
      time: number
    ) => {
      if (tier <= 0) return;
      const center = proj(ix, iy, z + 2);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(center.x, center.y, 44 * scale, 22 * scale, 0, 0, Math.PI * 2);
      ctx.strokeStyle = tier >= 2 ? '#FDE047' : accent;
      ctx.globalAlpha = 0.4 + 0.25 * Math.sin(time * 3.5);
      ctx.lineWidth = 1.6 * scale;
      ctx.stroke();

      const pylonCount = Math.min(4, tier);
      const corners: Array<[number, number]> = [
        [-0.52, -0.45],
        [0.52, -0.45],
        [0.52, 0.45],
        [-0.52, 0.45],
      ];
      ctx.globalAlpha = 0.9;
      for (let i = 0; i < pylonCount; i++) {
        const [ox, oy] = corners[i];
        drawIsoBox(proj, ix + ox, iy + oy, z, 0.1, 0.1, 12, '#FDE047', '#22C55E', '#15803D');
      }
      ctx.restore();
    };

    // Draw each specific unlocked workstation
    const drawWorkstation = (
      proj: (ix: number, iy: number, z?: number) => { x: number; y: number },
      id: AgentId,
      state: AgentState,
      scale: number,
      time: number,
      overdrive: boolean,
      isSelected: boolean,
      pendingApprovals: number
    ) => {
      const cfg = AGENT_CONFIGS[id];
      const { isoX: ix, isoY: iy, tierElevation: z, accent } = cfg;
      const center = proj(ix, iy, z);
      const overclockTier = getOverclockTier(state.level);

      // Selection highlight ring
      if (isSelected) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(center.x, center.y + 4 * scale, 52 * scale, 26 * scale, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 197, 94, 0.12)';
        ctx.fill();
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 2 * scale;
        ctx.stroke();
        ctx.restore();
      }

      drawOverclockHalo(proj, ix, iy, z, overclockTier, accent, scale, time);

      if (id === 'scout') {
        // Curved teal & cream dual-monitor recon desk
        drawIsoBox(proj, ix - 0.1, iy - 0.28, z, 1.05, 0.42, 16, '#E8DFCA', '#3E8E87', '#2B6E68');
        drawIsoBox(proj, ix + 0.36, iy + 0.02, z, 0.4, 0.56, 16, '#E8DFCA', '#3E8E87', '#2B6E68');

        // Dual monitors with green waveforms
        const m1 = proj(ix - 0.32, iy - 0.34, z + 27);
        const m2 = proj(ix + 0.05, iy - 0.34, z + 27);
        for (const m of [m1, m2]) {
          ctx.save();
          ctx.translate(m.x, m.y);
          drawRoundedRect(-14 * scale, -10 * scale, 28 * scale, 18 * scale, 3 * scale);
          ctx.fillStyle = '#181A20';
          ctx.fill();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.2 * scale;
          ctx.stroke();
          // Animated telemetry wave
          ctx.beginPath();
          for (let px = -10; px <= 10; px += 2) {
            const py = Math.sin(time * (overdrive ? 9 : 4.5) + px * 0.45 + m.x) * 3.5 * scale;
            if (px === -10) ctx.moveTo(px * scale, py);
            else ctx.lineTo(px * scale, py);
          }
          ctx.strokeStyle = '#22C55E';
          ctx.lineWidth = 1.4 * scale;
          ctx.stroke();
          ctx.restore();
        }

        // Rotating satellite dish
        const dishPos = proj(ix - 0.56, iy - 0.35, z + 26);
        ctx.save();
        ctx.translate(dishPos.x, dishPos.y);
        const dishAngle = Math.sin(time * (overdrive ? 3.2 : 1.4)) * 0.45;
        ctx.rotate(dishAngle);
        ctx.beginPath();
        ctx.arc(0, 0, 9 * scale, Math.PI * 0.15, Math.PI * 1.15);
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.5 * scale;
        ctx.stroke();
        // Radar signal arcs
        const ping = (time * 1.5) % 1;
        ctx.beginPath();
        ctx.arc(5 * scale, -7 * scale, (5 + ping * 11) * scale, -Math.PI * 0.65, -Math.PI * 0.15);
        ctx.strokeStyle = `rgba(46, 196, 182, ${1 - ping})`;
        ctx.lineWidth = 1.6 * scale;
        ctx.stroke();
        ctx.restore();

        // Scout robot seated in front of desk
        const botPos = proj(ix, iy + 0.14, z + 12);
        drawRobot(
          botPos.x,
          botPos.y,
          scale * 0.94,
          'scout',
          accent,
          time,
          overdrive,
          scatterTimersRef.current.scout,
          { alertBadge: pendingApprovals > 0 }
        );
      } else if (id === 'creator') {
        // Warm wooden drafting table with blueprint paper
        drawIsoBox(proj, ix + 0.1, iy + 0.02, z, 0.95, 0.56, 14, '#DFB484', '#B58456', '#8E623C');
        // Blueprint sheet on desk
        drawIsoBox(proj, ix + 0.05, iy + 0.02, z + 14.5, 0.58, 0.36, 1, '#FAF9F5', '#E2E8F0', '#CBD5E1');

        // Creator robot behind/left of drafting table
        const botPos = proj(ix - 0.25, iy - 0.22, z + 12);
        drawRobot(
          botPos.x,
          botPos.y,
          scale * 0.95,
          'creator',
          accent,
          time,
          overdrive,
          scatterTimersRef.current.creator
        );

        // Floating multi-colored RX holographic voxel cubes above emitter
        const holoBase = proj(ix + 0.24, iy - 0.04, z + 16);
        const holoGrad = ctx.createRadialGradient(
          holoBase.x,
          holoBase.y - 16 * scale,
          2,
          holoBase.x,
          holoBase.y - 16 * scale,
          22 * scale
        );
        holoGrad.addColorStop(0, 'rgba(46, 196, 182, 0.42)');
        holoGrad.addColorStop(1, 'rgba(46, 196, 182, 0)');
        ctx.fillStyle = holoGrad;
        ctx.beginPath();
        ctx.arc(holoBase.x, holoBase.y - 16 * scale, 22 * scale, 0, Math.PI * 2);
        ctx.fill();

        const cubeColors = ['#22C55E', '#E07A5F', '#38BDF8', '#F59E0B'];
        for (let c = 0; c < 4; c++) {
          const ang = time * (overdrive ? 3.2 : 1.5) + (c * Math.PI) / 2;
          const ox = Math.cos(ang) * 0.14;
          const oy = Math.sin(ang) * 0.14;
          const cz = z + 24 + Math.sin(time * 3 + c * 1.4) * 4.5 + (c % 2) * 5;
          drawIsoBox(
            proj,
            ix + 0.22 + ox,
            iy - 0.02 + oy,
            cz,
            0.13,
            0.13,
            7,
            '#FAF9F5',
            cubeColors[c],
            '#1E293B'
          );
        }
      } else if (id === 'closer') {
        // Royal Violet Pneumatic Dispatch Console + 3 Glass Capsule Tubes + Conveyor Belt
        drawIsoBox(proj, ix + 0.15, iy - 0.25, z, 0.85, 0.52, 22, '#A78BFA', '#7C3AED', '#5B21B6');
        // Conveyor belt extending forward
        drawIsoBox(proj, ix + 0.32, iy + 0.45, z, 0.42, 0.88, 8, '#334155', '#1E293B', '#0F172A');

        // Moving voxel packages along conveyor belt
        for (let k = 0; k < 2; k++) {
          const progress = (time * (overdrive ? 0.9 : 0.42) + k * 0.5) % 1;
          drawIsoBox(
            proj,
            ix + 0.32,
            iy + 0.12 + progress * 0.65,
            z + 8.5,
            0.18,
            0.18,
            7,
            '#FAF9F5',
            '#22C55E',
            '#15803D'
          );
        }

        // 3 Pneumatic glass tubes rising above console
        for (let t = 0; t < 3; t++) {
          const tx = ix - 0.06 + t * 0.22;
          const ty = iy - 0.34;
          const tubeBase = proj(tx, ty, z + 22);
          const tubeTop = proj(tx, ty, z + 46);

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(tubeBase.x, tubeBase.y);
          ctx.lineTo(tubeTop.x, tubeTop.y);
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
          ctx.lineWidth = 9 * scale;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Rising glowing capsule inside tube
          const capT = (time * (overdrive ? 1.8 : 0.85) + t * 0.33) % 1;
          const cy = tubeBase.y + (tubeTop.y - tubeBase.y) * capT;
          ctx.beginPath();
          ctx.arc(tubeBase.x, cy, 3.3 * scale, 0, Math.PI * 2);
          ctx.fillStyle = t === 1 ? '#4ADE80' : '#FBBF24';
          ctx.shadowColor = t === 1 ? '#22C55E' : '#F59E0B';
          ctx.shadowBlur = 8 * scale;
          ctx.fill();
          ctx.restore();
        }

        // Closer bot working at console
        const botPos = proj(ix - 0.28, iy + 0.05, z + 12);
        drawRobot(
          botPos.x,
          botPos.y,
          scale * 0.95,
          'closer',
          accent,
          time,
          overdrive,
          scatterTimersRef.current.closer
        );
      } else if (id === 'manager') {
        // Golden Aura Ring on elevated podium
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(center.x, center.y + 4 * scale, 38 * scale, 19 * scale, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.lineWidth = 2 * scale;
        ctx.stroke();
        ctx.restore();

        // Manager Bot proudly standing with coffee mug + holographic emerald checkmark tablet
        const botPos = proj(ix, iy, z + 14);
        drawRobot(
          botPos.x,
          botPos.y,
          scale * 1.04,
          'manager',
          accent,
          time,
          overdrive,
          scatterTimersRef.current.manager,
          { holdingCoffee: true, holdingTablet: true }
        );
      } else if (id === 'sparky') {
        // Plasma Cooling & Twin Battery Towers
        drawIsoBox(proj, ix + 0.18, iy - 0.28, z, 0.36, 0.36, 30, '#38BDF8', '#1E293B', '#0F172A');
        drawIsoBox(proj, ix - 0.22, iy - 0.34, z, 0.36, 0.36, 26, '#4ADE80', '#1E293B', '#0F172A');

        // Glowing Plasma Coil Pillar
        const coilPos = proj(ix + 0.28, iy + 0.15, z + 20);
        ctx.save();
        const coilRadius = (overdrive ? 15 : 10) * scale;
        const coilGrad = ctx.createRadialGradient(coilPos.x, coilPos.y, 1, coilPos.x, coilPos.y, coilRadius);
        coilGrad.addColorStop(0, '#FAF9F5');
        coilGrad.addColorStop(0.45, overdrive ? '#FDE047' : '#38BDF8');
        coilGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = coilGrad;
        ctx.beginPath();
        ctx.arc(coilPos.x, coilPos.y, coilRadius, 0, Math.PI * 2);
        ctx.fill();

        // Spinning turbine blades
        ctx.translate(coilPos.x, coilPos.y);
        ctx.rotate(time * (overdrive ? 9 : 3.4));
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 1.6 * scale;
        for (let b = 0; b < 3; b++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(7 * scale, 0);
          ctx.stroke();
        }
        ctx.restore();

        const botPos = proj(ix - 0.16, iy + 0.14, z + 12);
        drawRobot(
          botPos.x,
          botPos.y,
          scale * 0.94,
          'sparky',
          accent,
          time,
          overdrive,
          scatterTimersRef.current.sparky
        );
      } else if (id === 'oracle') {
        // Dark server pillars surrounding levitating quantum voxel sphere
        drawIsoBox(proj, ix - 0.38, iy - 0.35, z, 0.24, 0.24, 30, '#10B981', '#18181B', '#09090B');
        drawIsoBox(proj, ix + 0.32, iy - 0.35, z, 0.24, 0.24, 30, '#10B981', '#18181B', '#09090B');

        // Levitating Quantum Emerald Octahedron Core
        const sphereCenter = proj(ix - 0.03, iy - 0.25, z + 34 + Math.sin(time * 2.5) * 4);
        ctx.save();
        const glow = ctx.createRadialGradient(
          sphereCenter.x,
          sphereCenter.y,
          2,
          sphereCenter.x,
          sphereCenter.y,
          24 * scale
        );
        glow.addColorStop(0, 'rgba(16, 185, 129, 0.72)');
        glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sphereCenter.x, sphereCenter.y, 24 * scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(sphereCenter.x, sphereCenter.y);
        const rot = time * (overdrive ? 2.8 : 1.3);
        const s = 11 * scale;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(Math.cos(rot) * s * 0.85, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-Math.cos(rot) * s * 0.85, 0);
        ctx.closePath();
        ctx.fillStyle = '#34D399';
        ctx.fill();
        ctx.strokeStyle = '#FAF9F5';
        ctx.lineWidth = 1.2 * scale;
        ctx.stroke();

        // Orbiting micro-voxels
        for (let o = 0; o < 3; o++) {
          const a = rot * 1.4 + (o * Math.PI * 2) / 3;
          ctx.fillStyle = '#FAF9F5';
          ctx.fillRect(Math.cos(a) * 16 * scale - 1.5, Math.sin(a) * 7 * scale - 1.5, 3 * scale, 3 * scale);
        }
        ctx.restore();

        const botPos = proj(ix, iy + 0.16, z + 12);
        drawRobot(
          botPos.x,
          botPos.y,
          scale * 0.95,
          'oracle',
          accent,
          time,
          overdrive,
          scatterTimersRef.current.oracle
        );
      }

      // Crisp small name + level tag beneath station
      const tagPos = proj(ix, iy + 0.56, z);
      const tagText = `${propsRef.current.agentLabels[id]} · Lv.${state.level}`;
      ctx.font = `800 ${Math.max(11, Math.round(11 * scale))}px "Plus Jakarta Sans", sans-serif`;
      const tw = ctx.measureText(tagText).width;
      const bw = tw + 14 * scale;
      const bh = Math.max(20, 19 * scale);
      drawRoundedRect(tagPos.x - bw / 2, tagPos.y - bh / 2, bw, bh, 5 * scale);
      ctx.fillStyle = isSelected ? 'rgba(20, 42, 28, 0.95)' : 'rgba(10, 12, 15, 0.82)';
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#4ADE80' : 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1 * scale;
      ctx.stroke();
      ctx.fillStyle = isSelected ? '#4ADE80' : '#E5E7EB';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, tagPos.x, tagPos.y + 0.5);

      return { cx: center.x, cy: center.y - 22 * scale };
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const time = now / 1000;

      // Smooth camera interpolation
      const cam = cameraRef.current;
      cam.panX += (cam.targetPanX - cam.panX) * Math.min(1, dt * 10);
      cam.panY += (cam.targetPanY - cam.panY) * Math.min(1, dt * 10);
      cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, dt * 10);

      // Decay bot scatter timers
      for (const id of AGENT_ORDER) {
        if (scatterTimersRef.current[id] > 0) {
          scatterTimersRef.current[id] = Math.max(0, scatterTimersRef.current[id] - dt * 2.6);
        }
      }

      const {
        agents: currentAgents,
        coins: currentCoins,
        selectedAgentId: currentSelected,
        pendingApprovalsCount: pendingCount,
        isOverdriveActive: overdrive,
        goldenCrate: crate,
        unlockLabel: unlockTxt,
        goldenCrateLabel: crateTxt,
      } = propsRef.current;

      // 1. Pure OLED #000000 backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, viewportH);
      sky.addColorStop(0, '#1c3b34');
      sky.addColorStop(1, '#0e1a17');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewportW, viewportH);

      // Responsive auto-fit scale
      const isMobile = viewportW < 640;
      const baseFit = Math.min(viewportW / 660, (viewportH - 125) / 480);
      const scale = Math.max(0.56, Math.min(1.42, baseFit * (isMobile ? 1.06 : 1.0))) * cam.zoom;
      const originX = viewportW * 0.5 + cam.panX;
      const originY = viewportH * (isMobile ? 0.52 : 0.54) + cam.panY;
      const proj = makeProjector(originX, originY, scale);

      // 2. Ultra-faint RAXDEV emerald isometric architectural grid on OLED black
      ctx.save();
      ctx.strokeStyle = overdrive ? 'rgba(245, 158, 11, 0.06)' : 'rgba(34, 197, 94, 0.045)';
      ctx.lineWidth = 1;
      for (let g = -7; g <= 7; g++) {
        const a = proj(g, -7, -14);
        const b = proj(g, 7, -14);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        const c = proj(-7, g, -14);
        const d = proj(7, g, -14);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }

      // Soft ambient diorama under-glow
      const ambient = ctx.createRadialGradient(
        originX,
        originY + 20 * scale,
        20 * scale,
        originX,
        originY + 20 * scale,
        280 * scale
      );
      ambient.addColorStop(
        0,
        overdrive ? 'rgba(245, 158, 11, 0.16)' : 'rgba(212, 163, 115, 0.12)'
      );
      ambient.addColorStop(0.55, 'rgba(34, 197, 94, 0.04)');
      ambient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ambient;
      ctx.fillRect(0, 0, viewportW, viewportH);
      ctx.restore();

      // 3. Multi-tiered Cozy Wooden Workshop Island
      // Under-deck shadow
      const shadowCenter = proj(0, 0.2, -26);
      ctx.beginPath();
      ctx.ellipse(shadowCenter.x, shadowCenter.y, 265 * scale, 138 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.fill();

      // Lower support base & under-deck equipment (inspired by reference image)
      drawIsoBox(proj, 0, 0.1, -18, 5.2, 4.9, 14, '#7C5332', '#5B3A21', '#462B18');
      // Left under-deck teal power module
      drawIsoBox(proj, -2.05, 1.55, -14, 0.72, 0.45, 16, '#4FD1C5', '#2C7A7B', '#234E52');
      // Right under-deck wooden supply crate
      drawIsoBox(proj, 1.85, 1.7, -14, 0.65, 0.48, 16, '#C59260', '#9D6E41', '#7A522E');

      // Main warm wooden workshop floor deck
      drawIsoBox(proj, 0, 0.05, -4, 5.65, 5.15, 16, '#D9AA78', '#B17E4E', '#8A5D36');

      // Subtle wood plank lines across main deck
      ctx.save();
      ctx.strokeStyle = 'rgba(116, 70, 34, 0.24)';
      ctx.lineWidth = 1;
      for (let p = -2.4; p <= 2.4; p += 0.48) {
        const start = proj(p, -2.45, 12.2);
        const end = proj(p, 2.55, 12.2);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
      ctx.restore();

      // Raised Upper Rear Deck (Scout's Mezzanine)
      drawIsoBox(proj, -0.3, -1.45, 12, 2.1, 1.75, 24, '#E5BE8F', '#B88454', '#94653B');
      // 3 neat wooden steps from main floor up to Scout's mezzanine
      drawIsoBox(proj, -0.25, -0.45, 12, 0.85, 0.28, 16, '#E9C99E', '#B88454', '#94653B');
      drawIsoBox(proj, -0.25, -0.22, 12, 0.85, 0.28, 10, '#E9C99E', '#B88454', '#94653B');
      drawIsoBox(proj, -0.25, 0.0, 12, 0.85, 0.24, 5, '#E9C99E', '#B88454', '#94653B');

      // Back-Left Wing Deck (Oracle Quantum Terrace)
      drawIsoBox(proj, -2.0, -1.45, 12, 1.5, 1.55, 16, '#C8A27A', '#9A724B', '#775536');
      // Back-Right Wing Deck (Sparky Plasma Bay)
      drawIsoBox(proj, 1.75, -1.55, 12, 1.55, 1.55, 14, '#C8A27A', '#9A724B', '#775536');

      // Front-Center Elevated Command Podium (Manager) + Twin Wooden Staircases
      drawIsoBox(proj, 0, 1.65, 12, 1.38, 1.25, 12, '#F2D5A7', '#C9935E', '#A37041');
      // Left stairs
      drawIsoBox(proj, -0.82, 1.72, 12, 0.3, 0.56, 8, '#E5BE8F', '#B88454', '#94653B');
      drawIsoBox(proj, -1.04, 1.72, 12, 0.26, 0.56, 4, '#E5BE8F', '#B88454', '#94653B');
      // Right stairs
      drawIsoBox(proj, 0.82, 1.72, 12, 0.3, 0.56, 8, '#E5BE8F', '#B88454', '#94653B');
      drawIsoBox(proj, 1.04, 1.72, 12, 0.26, 0.56, 4, '#E5BE8F', '#B88454', '#94653B');

      // 4. Brass Pneumatic Conduits & Emerald Energy Channels connecting desks
      drawConduit(
        proj,
        [
          [-1.3, -1.5, 30],
          [-1.65, -0.85, 22],
          [-1.65, -0.25, 14],
        ],
        scale,
        time,
        overdrive,
        currentAgents.scout.unlocked && currentAgents.creator.unlocked
      );
      drawConduit(
        proj,
        [
          [0.72, -1.4, 30],
          [1.25, -0.9, 20],
          [1.42, -0.32, 15],
        ],
        scale,
        time,
        overdrive,
        currentAgents.closer.unlocked
      );
      drawConduit(
        proj,
        [
          [1.65, -0.78, 22],
          [1.65, 0.9, 14],
          [0.68, 1.55, 16],
        ],
        scale,
        time,
        overdrive,
        currentAgents.sparky.unlocked || currentAgents.manager.unlocked
      );
      drawConduit(
        proj,
        [
          [-1.35, -1.55, 26],
          [-1.05, -1.55, 32],
        ],
        scale,
        time,
        overdrive,
        currentAgents.oracle.unlocked
      );

      // Potted Cozy Plants around deck corners
      drawPlant(proj, -2.55, 0.95, 12, scale, time);
      drawPlant(proj, 0.62, -0.78, 36, scale, time);
      drawPlant(proj, 2.35, 1.15, 12, scale, time);

      // 5. Render all 6 Workstations depth-sorted (back-to-front by isoX + isoY)
      const sortedIds = [...AGENT_ORDER].sort((a, b) => {
        const ca = AGENT_CONFIGS[a];
        const cb = AGENT_CONFIGS[b];
        return ca.isoX + ca.isoY - (cb.isoX + cb.isoY);
      });

      const nextHitRegions: HitRegion[] = [];

      for (const id of sortedIds) {
        const cfg = AGENT_CONFIGS[id];
        const st = currentAgents[id];
        const isSelected = currentSelected === id;
        const canAfford = currentCoins >= cfg.unlockCost;

        if (st.unlocked) {
          const hit = drawWorkstation(
            proj,
            id,
            st,
            scale,
            time,
            overdrive,
            isSelected,
            pendingCount
          );
          nextHitRegions.push({
            type: 'agent',
            id,
            cx: hit.cx,
            cy: hit.cy,
            rx: 56 * scale,
            ry: 46 * scale,
          });
        } else {
          const hit = drawLockedHologram(
            proj,
            cfg.isoX,
            cfg.isoY,
            cfg.tierElevation,
            scale,
            id,
            cfg.unlockCost,
            canAfford,
            isSelected,
            time,
            unlockTxt
          );
          nextHitRegions.push({
            type: 'agent',
            id,
            cx: hit.cx,
            cy: hit.cy,
            rx: 52 * scale,
            ry: 42 * scale,
          });
        }
      }

      labelQueue.splice(0).forEach((draw) => draw());

      // 6. Render Interactive Golden Voxel Crate (if spawned)
      if (crate) {
        const bobZ = 16 + Math.sin(time * 4.2) * 5.5;
        const cratePos = proj(crate.isoX, crate.isoY, bobZ);

        // Glow ring
        ctx.save();
        const cg = ctx.createRadialGradient(
          cratePos.x,
          cratePos.y - 6 * scale,
          2,
          cratePos.x,
          cratePos.y - 6 * scale,
          30 * scale
        );
        cg.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
        cg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cratePos.x, cratePos.y - 6 * scale, 30 * scale, 0, Math.PI * 2);
        ctx.fill();

        drawIsoBox(
          proj,
          crate.isoX,
          crate.isoY,
          bobZ,
          0.34,
          0.34,
          16,
          '#FEF08A',
          '#F59E0B',
          '#B45309',
          '#FAF9F5'
        );

        // Label above crate
        ctx.font = `700 ${Math.max(10, Math.round(10 * scale))}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#FDE047';
        ctx.textAlign = 'center';
        ctx.fillText(crateTxt, cratePos.x, cratePos.y - 24 * scale);
        ctx.restore();

        nextHitRegions.push({
          type: 'crate',
          id: crate.id,
          cx: cratePos.x,
          cy: cratePos.y - 6 * scale,
          rx: 36 * scale,
          ry: 34 * scale,
        });
      }

      hitRegionsRef.current = nextHitRegions;

      // 7. Update & Render Particles
      const parts = particlesRef.current;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life -= dt;
        if (p.life <= 0) {
          parts.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // 8. Update & Render Floating +RX Popups
      const lbls = labelsRef.current;
      for (let i = lbls.length - 1; i >= 0; i--) {
        const l = lbls[i];
        l.life -= dt;
        if (l.life <= 0) {
          lbls.splice(i, 1);
          continue;
        }
        l.y += l.vy * dt;
        const alpha = Math.min(1, (l.life / l.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(l.text, l.x + 1, l.y + 1);
        ctx.fillStyle = l.color;
        ctx.fillText(l.text, l.x, l.y);
        ctx.restore();
      }

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Hit-testing helper (checks crates first, then front-to-back stations)
  const findHitAt = (clientX: number, clientY: number): HitRegion | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const regions = hitRegionsRef.current;
    // Reverse order so crates and front-most bots win overlap
    for (let i = regions.length - 1; i >= 0; i--) {
      const r = regions[i];
      const nx = (x - r.cx) / r.rx;
      const ny = (y - r.cy) / r.ry;
      if (nx * nx + ny * ny <= 1) {
        return r;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    interactionRef.current.isDragging = true;
    interactionRef.current.moved = false;
    interactionRef.current.startX = e.clientX;
    interactionRef.current.startY = e.clientY;
    interactionRef.current.lastX = e.clientX;
    interactionRef.current.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const inter = interactionRef.current;
    if (inter.isDragging) {
      const dx = e.clientX - inter.lastX;
      const dy = e.clientY - inter.lastY;
      inter.lastX = e.clientX;
      inter.lastY = e.clientY;
      const totalDist = Math.hypot(e.clientX - inter.startX, e.clientY - inter.startY);
      if (totalDist > 7) {
        inter.moved = true;
        cameraRef.current.targetPanX = Math.max(-240, Math.min(240, cameraRef.current.targetPanX + dx));
        cameraRef.current.targetPanY = Math.max(-180, Math.min(180, cameraRef.current.targetPanY + dy));
        setIsPannedOrZoomed(true);
      }
      return;
    }

    const hit = findHitAt(e.clientX, e.clientY);
    inter.hoveredId = hit ? hit.id : null;
    if (canvasRef.current) {
      canvasRef.current.style.cursor = hit ? 'pointer' : 'grab';
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const inter = interactionRef.current;
    inter.isDragging = false;
    if (inter.moved) return;

    const hit = findHitAt(e.clientX, e.clientY);
    if (!hit) {
      onSelectAgent(null);
      return;
    }

    if (hit.type === 'crate') {
      spawnBurst(hit.cx, hit.cy, '#FDE047', 22);
      labelsRef.current.push({
        x: hit.cx,
        y: hit.cy - 18,
        vy: -42,
        text: '+GEMS · +RX',
        color: '#FDE047',
        life: 1.35,
        maxLife: 1.35,
      });
      onCollectCrate(hit.id);
      return;
    }

    const agentId = hit.id as AgentId;
    const state = propsRef.current.agents[agentId];
    onSelectAgent(agentId);

    if (state.unlocked) {
      scatterTimersRef.current[agentId] = 1.0;
      const tapValue = propsRef.current.isOverdriveActive ? 2 : 1;
      spawnBurst(hit.cx, hit.cy - 12, AGENT_CONFIGS[agentId].accent, 9);
      labelsRef.current.push({
        x: hit.cx + (Math.random() - 0.5) * 18,
        y: hit.cy - 34,
        vy: -34,
        text: `+${tapValue} mRX`,
        color: propsRef.current.isOverdriveActive ? '#FDE047' : '#4ADE80',
        life: 0.95,
        maxLife: 0.95,
      });
      onTapAgent(agentId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? -0.09 : 0.09;
    const nextZoom = Math.max(0.72, Math.min(1.65, cameraRef.current.targetZoom + delta));
    cameraRef.current.targetZoom = nextZoom;
    setIsPannedOrZoomed(
      Math.abs(nextZoom - 1) > 0.04 ||
        Math.abs(cameraRef.current.targetPanX) > 4 ||
        Math.abs(cameraRef.current.targetPanY) > 4
    );
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-black select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className="block w-full h-full touch-none"
        aria-label="RXHQ 2.5D Isometric Workshop"
      />
      {isPannedOrZoomed && (
        <button
          type="button"
          onClick={handleResetView}
          className="absolute top-16 left-4 z-20 inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0D0F12]/90 border border-white/10 text-xs font-medium text-neutral-300 hover:text-white hover:border-emerald-500/40 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="whitespace-nowrap">{resetViewLabel}</span>
        </button>
      )}
    </div>
  );
};
