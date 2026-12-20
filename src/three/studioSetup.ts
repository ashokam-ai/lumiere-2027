import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let cachedSoftwareGl: boolean | null = null;
let cachedWebGLSupported: boolean | null = null;

/**
 * Pure check for whether the current device/browser likely has strict mobile GPU memory limits.
 */
export function isMobileViewportOrDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const smallScreen = window.innerWidth < 768;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  return smallScreen || mobileUa;
}

/**
 * Single-shot cached WebGL probe so we never waste extra WebGL context allocations on mobile.
 */
export function isWebGLAvailable(): boolean {
  if (cachedWebGLSupported !== null) return cachedWebGLSupported;
  if (typeof document === 'undefined') {
    cachedWebGLSupported = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = (
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl')
    ) as WebGL2RenderingContext | WebGLRenderingContext | null;
    if (!gl) {
      cachedWebGLSupported = false;
      cachedSoftwareGl = true;
      return false;
    }
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? '');
      cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      cachedSoftwareGl = false;
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedWebGLSupported = true;
    return true;
  } catch {
    cachedWebGLSupported = false;
    cachedSoftwareGl = true;
    return false;
  }
}

/**
 * Detects software WebGL rasterizers (SwiftShader, llvmpipe, WARP) using the single cached probe.
 */
export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  isWebGLAvailable();
  return cachedSoftwareGl ?? false;
}

export function createStudioRenderer(container: HTMLElement, isSoftwareGl: boolean): THREE.WebGLRenderer | null {
  if (!isWebGLAvailable()) return null;
  try {
    const mobile = isMobileViewportOrDevice();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && !mobile,
      alpha: true,
      powerPreference: mobile ? 'default' : 'high-performance',
      failIfMajorPerformanceCaveat: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !isSoftwareGl && !mobile;
    if (renderer.shadowMap.enabled) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.setSize(Math.max(container.clientWidth, 1), Math.max(container.clientHeight, 1));
    container.appendChild(renderer.domElement);
    return renderer;
  } catch {
    return null;
  }
}

export function attachRoomEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene): THREE.Texture | null {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();
    return envTex;
  } catch {
    return null;
  }
}

/**
 * Attaches a safe webglcontextlost listener so mobile GPU eviction gracefully stops rendering
 * and triggers a visual fallback instead of crashing or spamming errors.
 */
export function attachContextLostHandler(
  canvas: HTMLCanvasElement,
  onLost: () => void
): () => void {
  const handleLost = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', handleLost, false);
  return () => {
    canvas.removeEventListener('webglcontextlost', handleLost, false);
  };
}

/**
 * Software-WebGL & mobile-safe frame scheduler using fenceSync + context-loss guards
 * so CPU rasterizers never starve the main UI thread or throw after context eviction.
 */
export function createFrameScheduler(renderer: THREE.WebGLRenderer, isSoftwareGl: boolean) {
  let frameId = 0;
  let disposed = false;

  const isLost = () => {
    try {
      const gl = renderer.getContext();
      return !gl || (typeof gl.isContextLost === 'function' && gl.isContextLost());
    } catch {
      return true;
    }
  };

  const scheduleNext = (tick: () => void) => {
    if (disposed || isLost()) return;
    if (!isSoftwareGl) {
      frameId = window.requestAnimationFrame(tick);
      return;
    }

    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(tick, 90);
      return;
    }

    try {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || isLost()) {
          if (sync) {
            try {
              gl.deleteSync(sync);
            } catch {
              // ignore after context loss
            }
          }
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(tick, 75);
        }
      };
      frameId = window.setTimeout(poll, 8);
    } catch {
      frameId = window.setTimeout(tick, 90);
    }
  };

  const stop = () => {
    disposed = true;
    window.cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
  };

  return { scheduleNext, stop };
}

/**
 * Procedural soft radial contact shadow disc texture.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(3, 6, 18, 0.72)');
  grad.addColorStop(0.55, 'rgba(3, 6, 18, 0.28)');
  grad.addColorStop(1, 'rgba(3, 6, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural soft luminous stardust / glow sprite texture.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 250, 232, 1)');
  grad.addColorStop(0.28, 'rgba(245, 212, 128, 0.78)');
  grad.addColorStop(0.62, 'rgba(216, 174, 72, 0.22)');
  grad.addColorStop(1, 'rgba(216, 174, 72, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural subtle woven velvet bump texture for royal gift box & book covers.
 */
export function createVelvetBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 104 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Procedural antique champagne-gold & ivory Roman-numeral clock face CanvasTexture.
 */
export function createClockFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.49);
  bg.addColorStop(0, '#FFF8E4');
  bg.addColorStop(0.74, '#F1E2BE');
  bg.addColorStop(1, '#C9A14A');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
  ctx.fill();

  // Outer engraved rings
  ctx.strokeStyle = '#182856';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#9E731D';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.40, 0, Math.PI * 2);
  ctx.stroke();

  // Tick marks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const rOuter = size * 0.425;
    const rInner = isHour ? size * 0.375 : size * 0.4;
    ctx.strokeStyle = isHour ? '#182856' : '#8A671F';
    ctx.lineWidth = isHour ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
    ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
    ctx.stroke();
  }

  // Roman numerals
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#14224A';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  romans.forEach((label, idx) => {
    const a = (idx / 12) * Math.PI * 2 - Math.PI / 2;
    const rx = cx + Math.cos(a) * size * 0.31;
    const ry = cy + Math.sin(a) * size * 0.31;
    ctx.fillText(label, rx, ry);
  });

  // Subtle center motif
  ctx.fillStyle = '#8F6818';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('2027', cx, cy + 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  return tex;
}

/**
 * Procedural embossed '2027' brushed-gold plaque texture for the Clock Tower facade.
 */
export function createPlaque2027Texture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 192);
  grad.addColorStop(0, '#0E1B42');
  grad.addColorStop(0.5, '#192E69');
  grad.addColorStop(1, '#0E1B42');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#E8C56B';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.fillStyle = '#FFF0C2';
  ctx.font = 'bold 108px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2027', 256, 100);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  return tex;
}

/**
 * Procedural warm glowing Gothic mullioned window texture for the 2027 Clock Tower.
 */
export function createMullionedWindowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0D1B44';
  ctx.fillRect(0, 0, w, h);

  // Warm sunlit golden window gradient inside arch
  const grad = ctx.createLinearGradient(0, 24, 0, h - 18);
  grad.addColorStop(0, '#FFF6D4');
  grad.addColorStop(0.55, '#F5CC6B');
  grad.addColorStop(1, '#C48A22');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(22, h - 18);
  ctx.lineTo(22, 130);
  ctx.arc(w / 2, 130, w / 2 - 22, Math.PI, 0, false);
  ctx.lineTo(w - 22, h - 18);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  // Subtle horizontal & vertical brass mullions
  ctx.strokeStyle = '#182854';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.moveTo(0, 155);
  ctx.lineTo(w, 155);
  ctx.moveTo(0, 248);
  ctx.lineTo(w, 248);
  ctx.stroke();

  // Delicate inner gold diamond rose highlight
  ctx.strokeStyle = '#8F6418';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(w / 2, 92, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer brass window surround
  ctx.strokeStyle = '#DFB654';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(22, h - 18);
  ctx.lineTo(22, 130);
  ctx.arc(w / 2, 130, w / 2 - 22, Math.PI, 0, false);
  ctx.lineTo(w - 22, h - 18);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  return tex;
}

/**
 * Procedural embossed antique-gold & crimson-edged '2027' wax seal medallion texture.
 */
export function createWaxSealTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(cx - 24, cy - 28, 12, cx, cy, size * 0.48);
  grad.addColorStop(0, '#FFF1BD');
  grad.addColorStop(0.55, '#DFAD3C');
  grad.addColorStop(0.9, '#9C6C16');
  grad.addColorStop(1, '#684308');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#5F3D09';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.39, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FFF0B8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#4E3106';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2027', cx, cy + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  return tex;
}

