import * as THREE from 'three';
import { reportGlFailure, reportGlRunning } from './gl3d';

/**
 * Zažene WebGL ali vrne null in to sporoči v gl3d, ki sam poskuša znova.
 * Napaka grafike ne sme nikoli podreti cele igre.
 */
export function createSafeRenderer(
  _container: HTMLElement,
  params: THREE.WebGLRendererParameters
): THREE.WebGLRenderer | null {
  let error = '';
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
          if (canvas.isConnected) reportGlFailure('context lost');
        }, 4000);
      });
      canvas.addEventListener('webglcontextrestored', () => window.clearTimeout(timer));
      reportGlRunning();
      return renderer;
    } catch (err) {
      error = String(err);
      // naslednji poskus z manj zahtevnimi nastavitvami
    }
  }
  // Po trenutnem izrisu Reacta, da prizor lahko mirno zaključi zagon.
  window.setTimeout(() => reportGlFailure(error), 0);
  return null;
}
