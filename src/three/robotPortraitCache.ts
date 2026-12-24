import { useEffect, useMemo, useState } from 'react';
import { isGlOk } from './gl3d';
import { ROBOT_STILLS } from './robotStills';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AGENT_ORDER } from '../data/agents';
import type { AgentId } from '../types/bothq';
import {
  createRxVoxelRobot,
  createVoxelGeometryCache,
  disposeRxRobot,
  getSavedRobotAppearances,
  subscribeRobotAppearances,
  type InnerCoreColorMode,
} from './rxVoxelRobot';

export type RobotPortraitMap = Partial<Record<AgentId, string>>;

const portraitCacheByMode: Partial<Record<InnerCoreColorMode, RobotPortraitMap>> = {};
const pendingModes = new Set<InnerCoreColorMode>();
const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((fn) => fn());
}

export function invalidateRobotPortraits(): void {
  (Object.keys(portraitCacheByMode) as InnerCoreColorMode[]).forEach((k) => {
    delete portraitCacheByMode[k];
  });
  notifyListeners();
}

subscribeRobotAppearances(() => {
  invalidateRobotPortraits();
});

/**
 * Allows WelcomeHero3DStage (when already mounted) to share its captured transparent
 * 3D robot PNGs directly into the in-game HUD cache with zero extra WebGL cost.
 */
export function seedRobotPortraits(
  mode: InnerCoreColorMode,
  portraits: RobotPortraitMap
): void {
  const existing = portraitCacheByMode[mode] ?? {};
  portraitCacheByMode[mode] = { ...existing, ...portraits };
  notifyListeners();
}

function generatePortraitsOffscreen(mode: InnerCoreColorMode): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (pendingModes.has(mode) || !isGlOk()) return;

  const existing = portraitCacheByMode[mode];
  if (existing && AGENT_ORDER.every((id) => Boolean(existing[id]))) return;

  if (mode === 'roleMain' && Object.keys(getSavedRobotAppearances()).length === 0) return;

  pendingModes.add(mode);

  // Schedule off the critical render tick so drawer open animation remains silky 60fps
  window.setTimeout(() => {
    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    const geomCache = createVoxelGeometryCache();

    try {
      const canvas = document.createElement('canvas');
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'default',
        preserveDrawingBuffer: true,
      });
      renderer.setPixelRatio(1);
      renderer.setSize(220, 260, false);
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.22;

      const scene = new THREE.Scene();
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();

      const hemi = new THREE.HemisphereLight(0xfff4e0, 0x1b1712, 1.5);
      scene.add(hemi);
      const key = new THREE.DirectionalLight(0xfff2dc, 2.25);
      key.position.set(3.4, 5.2, 4.6);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x34d399, 0.85);
      rim.position.set(-3.2, 2.8, -2.6);
      scene.add(rim);

      const cam = new THREE.PerspectiveCamera(30, 220 / 260, 0.1, 30);
      // Dovolj prostora nad glavo tudi za anteno in Arhitektov oblak kock
      cam.position.set(0.44, 1.2, 4.5);
      cam.lookAt(0, 1.08, 0);

      const result: RobotPortraitMap = { ...(portraitCacheByMode[mode] ?? {}) };

      for (const id of AGENT_ORDER) {
        if (result[id]) continue;
        const rig = createRxVoxelRobot(id, geomCache, 0, {
          disableBuiltInDesk: true,
          innerCoreMode: mode,
        });
        rig.root.position.set(0, 0.02, 0);
        rig.root.rotation.y = 0.24;
        scene.add(rig.root);
        renderer.render(scene, cam);
        try {
          result[id] = renderer.domElement.toDataURL('image/png');
        } catch {
          // ignore snapshot error in restricted canvas environments
        }
        scene.remove(rig.root);
        disposeRxRobot(rig);
      }

      portraitCacheByMode[mode] = result;
      notifyListeners();
    } catch {
      // Fallback gracefully to accented monogram badges if WebGL context limit is hit
    } finally {
      geomCache.dispose();
      envTarget?.dispose();
      pmrem?.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
      pendingModes.delete(mode);
    }
  }, 60);
}

/**
 * React hook returning cached transparent-background 3D portraits of all 6 real RXHQ voxel robots.
 */
export function useRobotPortraits(mode: InnerCoreColorMode = 'ivory'): RobotPortraitMap {
  const [portraits, setPortraits] = useState<RobotPortraitMap>(
    () => portraitCacheByMode[mode] ?? {}
  );

  useEffect(() => {
    const sync = () => {
      const cur = portraitCacheByMode[mode];
      setPortraits(cur ?? {});
      if (!cur || !AGENT_ORDER.every((id) => Boolean(cur[id]))) {
        generatePortraitsOffscreen(mode);
      }
    };
    listeners.add(sync);
    sync();

    return () => {
      listeners.delete(sync);
    };
  }, [mode]);

  return useMemo(() => ({ ...ROBOT_STILLS, ...portraits }), [portraits]);
}
