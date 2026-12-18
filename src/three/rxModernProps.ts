import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export interface ModernPropsSharedAssets {
  steamTex: THREE.CanvasTexture;
  keyboardTex: THREE.CanvasTexture;
  cremaTex: THREE.CanvasTexture;
  woodTex: THREE.CanvasTexture;
  dispose: () => void;
}

function createSoftSteamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(48, 48, 4, 48, 48, 46);
    grad.addColorStop(0, 'rgba(255, 252, 245, 0.72)');
    grad.addColorStop(0.42, 'rgba(245, 242, 236, 0.32)');
    grad.addColorStop(0.78, 'rgba(235, 235, 235, 0.08)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 96, 96);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWalnutWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#6c4b34';
    ctx.fillRect(0, 0, 256, 128);
    // Warm organic walnut grain streaks
    for (let y = 0; y < 128; y += 2) {
      const wave = Math.sin(y * 0.21) * 14 + Math.cos(y * 0.07) * 9;
      ctx.fillStyle = y % 4 === 0 ? 'rgba(54, 34, 21, 0.28)' : 'rgba(138, 102, 72, 0.16)';
      ctx.fillRect(0, y, 256, 1.5);
      ctx.fillStyle = 'rgba(42, 25, 14, 0.15)';
      ctx.fillRect((y * 13 + wave) % 256, y, 72, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createKeyboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, 256, 96);
    const cols = 13;
    const rows = 4;
    const padX = 10;
    const padY = 10;
    const gap = 4;
    const kw = (256 - padX * 2 - gap * (cols - 1)) / cols;
    const kh = (96 - padY * 2 - gap * (rows - 1)) / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Wide spacebar on bottom row
        if (r === 3 && c >= 4 && c <= 8) {
          if (c === 4) {
            ctx.fillStyle = '#2d3442';
            ctx.fillRect(padX + c * (kw + gap), padY + r * (kh + gap), kw * 5 + gap * 4, kh);
            ctx.fillStyle = '#4ade80';
            ctx.fillRect(
              padX + c * (kw + gap) + 12,
              padY + r * (kh + gap) + kh - 3,
              kw * 5 + gap * 4 - 24,
              2
            );
          }
          continue;
        }
        const x = padX + c * (kw + gap);
        const y = padY + r * (kh + gap);
        ctx.fillStyle = r === 0 && c === 0 ? '#22c55e' : '#2a303d';
        ctx.fillRect(x, y, kw, kh);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x + 1, y + 1, kw - 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEspressoCremaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich dark espresso base + golden-hazelnut crema swirl
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
    grad.addColorStop(0, '#c68b52');
    grad.addColorStop(0.38, '#7a4421');
    grad.addColorStop(0.82, '#3d1f0e');
    grad.addColorStop(1, '#241107');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle steamed milk latte-heart swirl in center
    ctx.fillStyle = 'rgba(246, 232, 212, 0.55)';
    ctx.beginPath();
    ctx.arc(56, 56, 13, 0, Math.PI * 2);
    ctx.arc(72, 56, 13, 0, Math.PI * 2);
    ctx.moveTo(44, 62);
    ctx.lineTo(64, 86);
    ctx.lineTo(84, 62);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMonitorScreenTexture(accentHex: string, label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep studio dark-mode OS backdrop
    const bg = ctx.createLinearGradient(0, 0, 512, 224);
    bg.addColorStop(0, '#090e14');
    bg.addColorStop(1, '#101824');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 224);

    // Top macOS/RXHQ OS title bar
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, 0, 512, 26);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(16, 13, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(30, 13, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(44, 13, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`RXHQ OS · ${label.toUpperCase()}`, 64, 17);
    ctx.fillStyle = accentHex;
    ctx.fillText('● LIVE 60FPS', 418, 17);

    // Left pane: crisp code editor lines
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fillRect(14, 38, 224, 172);
    const codeWidths = [120, 165, 92, 180, 140, 110, 172, 130, 152, 86];
    codeWidths.forEach((w, i) => {
      const y = 52 + i * 15;
      ctx.fillStyle = i % 3 === 0 ? accentHex : i % 2 === 0 ? '#94a3b8' : '#e2e8f0';
      ctx.fillRect(26 + (i % 3) * 10, y, w * 0.72, 6);
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(148,163,184,0.35)';
        ctx.fillRect(34 + w * 0.72, y, 28, 6);
      }
    });

    // Right pane: glowing RX analytics chart & KPI cards
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fillRect(250, 38, 248, 104);

    // Glowing area chart
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    const pts = [118, 102, 108, 86, 92, 68, 76, 56, 62, 48];
    pts.forEach((py, idx) => {
      const px = 264 + idx * 24;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Subtle bars under chart
    for (let b = 0; b < 9; b++) {
      const bh = 18 + ((b * 17 + 11) % 38);
      ctx.fillStyle = b > 6 ? accentHex : 'rgba(255,255,255,0.14)';
      ctx.fillRect(264 + b * 24, 134 - bh, 12, bh);
    }

    // Bottom right KPI blocks
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(250, 152, 118, 58);
    ctx.fillRect(380, 152, 118, 58);
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('+240 RX', 264, 186);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('99.9%', 398, 186);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.fillText('OUTPUT / MIN', 264, 201);
    ctx.fillText('SYNC STATUS', 398, 201);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createModernPropsSharedAssets(): ModernPropsSharedAssets {
  const steamTex = createSoftSteamTexture();
  const keyboardTex = createKeyboardTexture();
  const cremaTex = createEspressoCremaTexture();
  const woodTex = createWalnutWoodTexture();
  return {
    steamTex,
    keyboardTex,
    cremaTex,
    woodTex,
    dispose() {
      steamTex.dispose();
      keyboardTex.dispose();
      cremaTex.dispose();
      woodTex.dispose();
    },
  };
}

export interface ModernWorkstationProp {
  group: THREE.Group;
  screenMat: THREE.MeshStandardMaterial;
  lampGlowMat: THREE.MeshBasicMaterial;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

export function createModernWorkstationProp(
  accentColor: number,
  lightAccentColor: number,
  agentLabel: string,
  shared: ModernPropsSharedAssets
): ModernWorkstationProp {
  const group = new THREE.Group();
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

  const accentHex = `#${accentColor.toString(16).padStart(6, '0')}`;
  const screenTex = createMonitorScreenTexture(accentHex, agentLabel);
  textures.push(screenTex);

  // Materials: warm walnut wood, brushed space-gray aluminum, matte graphite, glowing screen
  const woodMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0xd9b99b,
      map: shared.woodTex,
      roughness: 0.46,
      metalness: 0.05,
    })
  );
  const aluminumMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x3b4252,
      roughness: 0.28,
      metalness: 0.78,
    })
  );
  const darkMetalMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x161922,
      roughness: 0.38,
      metalness: 0.55,
    })
  );
  const accentStripMat = trackM(
    new THREE.MeshBasicMaterial({
      color: lightAccentColor,
      toneMapped: false,
    })
  );

  // 1. Sleek Minimalist Walnut Designer Desk (grounded at y = 0, top surface at y = 0.62)
  const deskZ = 0.74;
  const deskTopY = 0.60;
  const deskW = 1.18;
  const deskD = 0.56;

  const tabletop = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(deskW, 0.042, deskD, 2, 0.012)),
    woodMat
  );
  tabletop.position.set(0, deskTopY, deskZ);
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  group.add(tabletop);

  // Subtle recessed LED accent trim along the back edge of the desk
  const deskLed = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(deskW - 0.14, 0.009, 0.01)),
    accentStripMat
  );
  deskLed.position.set(0, deskTopY + 0.002, deskZ + deskD / 2 + 0.002);
  group.add(deskLed);

  // Sleek tapered gunmetal A-frame desk legs grounded cleanly at y = 0
  const legGeom = trackG(new THREE.CylinderGeometry(0.018, 0.014, deskTopY - 0.01, 10));
  const legPositions: Array<[number, number]> = [
    [-deskW / 2 + 0.09, deskZ - deskD / 2 + 0.07],
    [deskW / 2 - 0.09, deskZ - deskD / 2 + 0.07],
    [-deskW / 2 + 0.09, deskZ + deskD / 2 - 0.07],
    [deskW / 2 - 0.09, deskZ + deskD / 2 - 0.07],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeom, darkMetalMat);
    leg.position.set(lx, (deskTopY - 0.01) / 2, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Subtle horizontal crossbar connecting rear legs for architectural rigidity
  const rearBar = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.011, 0.011, deskW - 0.18, 8)),
    darkMetalMat
  );
  rearBar.rotation.z = Math.PI / 2;
  rearBar.position.set(0, 0.18, deskZ + deskD / 2 - 0.07);
  group.add(rearBar);

  // 2. Modern Ultrawide Frameless Studio Monitor (curved/beveled brushed aluminum housing!)
  const monitorZ = deskZ + 0.16;
  const standBase = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.24, 0.012, 0.16, 2, 0.004)),
    aluminumMat
  );
  standBase.position.set(0, deskTopY + 0.027, monitorZ);
  group.add(standBase);

  const standNeck = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.055, 0.28, 0.024, 2, 0.006)),
    aluminumMat
  );
  standNeck.position.set(0, deskTopY + 0.165, monitorZ + 0.03);
  standNeck.rotation.x = 0.1;
  group.add(standNeck);

  // Slim metallic chassis facing RX Astro (-Z direction toward the robot!)
  const monitorHousing = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.78, 0.36, 0.026, 2, 0.009)),
    darkMetalMat
  );
  monitorHousing.position.set(0, deskTopY + 0.36, monitorZ - 0.01);
  monitorHousing.rotation.x = -0.06;
  monitorHousing.castShadow = true;
  group.add(monitorHousing);

  // Glowing RAXDEV brand accent strip on the back of the monitor (looks awesome when orbited 360°!)
  const backLogoStrip = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(0.18, 0.014, 0.006)),
    accentStripMat
  );
  backLogoStrip.position.set(0, deskTopY + 0.37, monitorZ + 0.006);
  backLogoStrip.rotation.x = -0.06;
  group.add(backLogoStrip);

  // Crisp luminous display facing RX Astro (-Z side)
  const screenMat = trackM(
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: 0xffffff,
      emissiveMap: screenTex,
      emissiveIntensity: 0.95,
      roughness: 0.14,
      metalness: 0.08,
    })
  );
  const screenPlane = new THREE.Mesh(trackG(new THREE.PlaneGeometry(0.74, 0.32)), screenMat);
  screenPlane.position.set(0, deskTopY + 0.36, monitorZ - 0.0245);
  screenPlane.rotation.y = Math.PI;
  screenPlane.rotation.x = 0.06;
  group.add(screenPlane);

  // 3. Sleek Backlit Mechanical Keyboard + Soft Desk Mat + Wireless Mouse (right under RX Astro's hands!)
  const deskMat = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.68, 0.005, 0.24, 1, 0.002)),
    trackM(new THREE.MeshStandardMaterial({ color: 0x1a1f29, roughness: 0.88, metalness: 0.02 }))
  );
  deskMat.position.set(0.02, deskTopY + 0.0235, deskZ - 0.08);
  group.add(deskMat);

  const kbBody = new THREE.Mesh(
    trackG(new RoundedBoxGeometry(0.38, 0.016, 0.135, 2, 0.004)),
    aluminumMat
  );
  kbBody.position.set(-0.05, deskTopY + 0.032, deskZ - 0.09);
  kbBody.rotation.x = -0.08;
  group.add(kbBody);

  const kbKeysMat = trackM(
    new THREE.MeshStandardMaterial({
      map: shared.keyboardTex,
      emissive: accentColor,
      emissiveMap: shared.keyboardTex,
      emissiveIntensity: 0.22,
      roughness: 0.45,
      metalness: 0.15,
    })
  );
  const kbKeys = new THREE.Mesh(trackG(new THREE.PlaneGeometry(0.36, 0.12)), kbKeysMat);
  kbKeys.position.set(-0.05, deskTopY + 0.041, deskZ - 0.09);
  kbKeys.rotation.x = -Math.PI / 2 - 0.08;
  kbKeys.rotation.z = Math.PI;
  group.add(kbKeys);

  // Ergonomic sculpted wireless mouse
  const mouseGeom = trackG(new THREE.SphereGeometry(0.038, 14, 10));
  mouseGeom.scale(0.82, 0.46, 1.3);
  const mouseMesh = new THREE.Mesh(mouseGeom, aluminumMat);
  mouseMesh.position.set(0.24, deskTopY + 0.032, deskZ - 0.09);
  group.add(mouseMesh);

  // 4. Warm Minimalist Architect Desk Lamp on the corner (warm relaxing office mood!)
  const lampX = -0.46;
  const lampZ = deskZ + 0.11;
  const lampBase = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.06, 0.065, 0.016, 18)),
    darkMetalMat
  );
  lampBase.position.set(lampX, deskTopY + 0.029, lampZ);
  group.add(lampBase);

  const lampStem = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.009, 0.011, 0.34, 10)),
    aluminumMat
  );
  lampStem.position.set(lampX, deskTopY + 0.2, lampZ);
  lampStem.rotation.z = -0.18;
  group.add(lampStem);

  const lampShade = new THREE.Mesh(
    trackG(new THREE.ConeGeometry(0.072, 0.095, 18, 1, true)),
    trackM(
      new THREE.MeshStandardMaterial({
        color: 0x262b36,
        roughness: 0.38,
        metalness: 0.45,
        side: THREE.DoubleSide,
      })
    )
  );
  lampShade.position.set(lampX + 0.05, deskTopY + 0.35, lampZ - 0.02);
  lampShade.rotation.z = -0.45;
  lampShade.rotation.x = 0.2;
  group.add(lampShade);

  const lampGlowMat = trackM(
    new THREE.MeshBasicMaterial({
      color: 0xffe4b5,
      toneMapped: false,
    })
  );
  const lampBulb = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.028, 12, 8)), lampGlowMat);
  lampBulb.position.set(lampX + 0.065, deskTopY + 0.325, lampZ - 0.03);
  group.add(lampBulb);

  group.visible = false;
  return { group, screenMat, lampGlowMat, geometries, materials, textures };
}

export interface ModernCoffeeMugProp {
  group: THREE.Group;
  steamSprites: THREE.Mesh[];
  steamMats: THREE.MeshBasicMaterial[];
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

export function createModernCoffeeMugProp(
  accentColor: number,
  shared: ModernPropsSharedAssets
): ModernCoffeeMugProp {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackM = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Sculpted glazed stoneware coffee mug profile (LatheGeometry = silky smooth real ceramic!)
  const lathePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.082, 0.0),
    new THREE.Vector2(0.094, 0.015),
    new THREE.Vector2(0.105, 0.085),
    new THREE.Vector2(0.11, 0.175),
    new THREE.Vector2(0.104, 0.195),
    new THREE.Vector2(0.094, 0.194),
    new THREE.Vector2(0.088, 0.155),
  ];
  const ceramicMat = trackM(
    new THREE.MeshPhysicalMaterial({
      color: 0xf7f1e6,
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    })
  );
  const mugBody = new THREE.Mesh(trackG(new THREE.LatheGeometry(lathePts, 24)), ceramicMat);
  mugBody.castShadow = true;
  group.add(mugBody);

  // Sleek glazed accent sleeve band around the middle of the mug
  const bandMat = trackM(
    new THREE.MeshPhysicalMaterial({
      color: accentColor,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.5,
    })
  );
  const bandMesh = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.1095, 0.1055, 0.058, 24, 1, true)),
    bandMat
  );
  bandMesh.position.y = 0.105;
  group.add(bandMesh);

  // Smooth C-shaped glazed ceramic handle
  const handleMesh = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(0.056, 0.015, 10, 20, Math.PI * 1.12)),
    ceramicMat
  );
  handleMesh.position.set(0.102, 0.102, 0);
  handleMesh.rotation.z = -Math.PI * 0.56;
  group.add(handleMesh);

  // Rich hot espresso + golden crema surface inside the mug!
  const coffeeSurface = new THREE.Mesh(
    trackG(new THREE.CircleGeometry(0.094, 22)),
    trackM(
      new THREE.MeshStandardMaterial({
        map: shared.cremaTex,
        roughness: 0.18,
        metalness: 0.04,
      })
    )
  );
  coffeeSurface.rotation.x = -Math.PI / 2;
  coffeeSurface.position.y = 0.168;
  group.add(coffeeSurface);

  // 4 layered soft rising translucent steam wisps (realistic curling hot vapor!)
  const steamGeom = trackG(new THREE.PlaneGeometry(0.18, 0.18));
  const steamSprites: THREE.Mesh[] = [];
  const steamMats: THREE.MeshBasicMaterial[] = [];

  for (let i = 0; i < 4; i++) {
    const sMat = trackM(
      new THREE.MeshBasicMaterial({
        map: shared.steamTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const puff = new THREE.Mesh(steamGeom, sMat);
    puff.position.set(0, 0.21, 0);
    group.add(puff);
    steamSprites.push(puff);
    steamMats.push(sMat);
  }

  group.visible = false;
  return { group, steamSprites, steamMats, geometries, materials };
}
