import * as THREE from 'three';
import { reportGlFailure } from './gl3d';

/**
 * Zažene WebGL ali vrne null in to sporoči v gl3d, ki preklopi na 2D prikaz.
 * Napaka grafike ne sme nikoli podreti cele igre.
 */
export function createSafeRenderer(
  _container: HTMLElement,
  params: THREE.WebGLRendererParameters
): THREE.WebGLRenderer | null {
  for (const p of [
    params,
    { ...params, antialias: false, powerPreference: 'default' as const },
    { alpha: params.alpha, antialias: false, powerPreference: 'low-power' as const, precision: 'mediump' as const },
  ]) {
    try {
      const renderer = new THREE.WebGLRenderer(p);
      const canvas = renderer.domElement;
      let timer = 0;
      canvas.addEventListener('webglcontextlost', () => {
        timer = window.setTimeout(() => {
          if (canvas.isConnected) reportGlFailure(true);
        }, 1800);
      });
      canvas.addEventListener('webglcontextrestored', () => window.clearTimeout(timer));
      return renderer;
    } catch {
      // naslednji poskus z manj zahtevnimi nastavitvami
    }
  }
  // Po trenutnem izrisu Reacta, da prizor lahko mirno zaključi zagon.
  window.setTimeout(() => reportGlFailure(false), 0);
  return null;
}
