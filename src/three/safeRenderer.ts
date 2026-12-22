import * as THREE from 'three';

function isSl(): boolean {
  return !(document.documentElement.lang || 'sl').toLowerCase().startsWith('en');
}

function showNotice(container: HTMLElement): void {
  if (container.querySelector('[data-rx-no3d]')) return;
  const sl = isSl();
  const box = document.createElement('div');
  box.setAttribute('data-rx-no3d', '1');
  box.setAttribute('role', 'status');
  box.style.cssText =
    'position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;background:#0b0f0d;color:#f3f1ea;font:400 14px/1.5 Inter,system-ui,sans-serif';
  const title = document.createElement('strong');
  title.style.fontSize = '17px';
  title.textContent = sl ? '3D prikaza trenutno ni mogoče zagnati' : 'The 3D view can’t start right now';
  const text = document.createElement('span');
  text.style.cssText = 'max-width:440px;color:#c3cac5';
  text.textContent = sl
    ? 'Igra deluje naprej prek spodnjega menija. Za 3D zapri druge zavihke z igrami ali znova zaženi brskalnik. Če ne pomaga, v nastavitvah brskalnika vklopi grafično (strojno) pospeševanje.'
    : 'The game still works through the menu below. For 3D, close other game tabs or restart the browser. If that doesn’t help, turn on graphics (hardware) acceleration in your browser settings.';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = sl ? 'Poskusi znova' : 'Try again';
  btn.style.cssText =
    'pointer-events:auto;min-height:44px;margin-top:6px;padding:0 20px;border:0;border-radius:12px;background:#4ade80;color:#06210f;font:700 14px Inter,system-ui,sans-serif;cursor:pointer';
  btn.onclick = () => window.location.reload();
  box.append(title, text, btn);
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  container.appendChild(box);
}

/**
 * Zažene WebGL ali vrne null in v `container` pokaže obvestilo.
 * Napaka grafike ne sme nikoli podreti cele igre.
 */
export function createSafeRenderer(
  container: HTMLElement,
  params: THREE.WebGLRendererParameters
): THREE.WebGLRenderer | null {
  for (const p of [params, { ...params, antialias: false, powerPreference: 'default' as const }]) {
    try {
      const renderer = new THREE.WebGLRenderer(p);
      const canvas = renderer.domElement;
      let timer = 0;
      canvas.addEventListener('webglcontextlost', () => {
        timer = window.setTimeout(() => {
          if (canvas.isConnected) showNotice(container);
        }, 4000);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        window.clearTimeout(timer);
        container.querySelector('[data-rx-no3d]')?.remove();
      });
      return renderer;
    } catch {
      // naslednji poskus z manj zahtevnimi nastavitvami
    }
  }
  container.replaceChildren();
  showNotice(container);
  return null;
}
