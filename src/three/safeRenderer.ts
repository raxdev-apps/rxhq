import * as THREE from 'three';
import { openGlContext, reportGlFailure, reportGlRunning, glLevel } from './gl3d';

export interface StartedRenderer {
  renderer: THREE.WebGLRenderer;
  /** Brskalnik riše s procesorjem namesto z grafično kartico. */
  isSoftwareGl: boolean;
}

/**
 * Zažene 3D z eno samo grafično povezavo. Če ne gre, vrne null in to sporoči v gl3d,
 * ki sam poskuša znova. Napaka grafike ne sme nikoli podreti cele igre.
 */
export function startRenderer(params: THREE.WebGLRendererParameters): StartedRenderer | null {
  let error = '';
  const opened = openGlContext({
    alpha: Boolean(params.alpha),
    antialias: Boolean(params.antialias),
    powerPreference: params.powerPreference,
  });
  if (opened) {
    try {
      const { canvas, gl, software } = opened;
      const renderer = new THREE.WebGLRenderer({ ...params, canvas, context: gl });
      let timer = 0;
      canvas.addEventListener('webglcontextlost', () => {
        timer = window.setTimeout(() => {
          if (canvas.isConnected) reportGlFailure(`context lost (level ${glLevel()})`, true);
        }, 2500);
      });
      canvas.addEventListener('webglcontextrestored', () => window.clearTimeout(timer));
      reportGlRunning();
      return { renderer, isSoftwareGl: import.meta.env.VITE_RX_THEME_TEST ? false : software };
    } catch (err) {
      error = `renderer: ${String(err)}`;
    }
  }
  // Po trenutnem izrisu Reacta, da prizor lahko mirno zaključi zagon.
  window.setTimeout(() => reportGlFailure(error, Boolean(error)), 0);
  return null;
}
