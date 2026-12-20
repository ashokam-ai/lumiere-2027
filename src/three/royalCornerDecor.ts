import * as THREE from 'three';
import {
  attachContextLostHandler,
  attachRoomEnvironment,
  createFrameScheduler,
  createGlowSpriteTexture,
  createStudioRenderer,
  detectSoftwareWebGL,
} from './studioSetup';

export interface CornerDecorHandle {
  dispose: () => void;
}

/**
 * Renders an ornate, gently swaying 3D Royal Gold Silk Tassel accompanied by sparkling
 * faceted crystal chandelier prisms in a lightweight transparent corner WebGL canvas.
 */
export function mountRoyalCornerDecor(
  container: HTMLElement,
  side: 'left' | 'right',
  onFallback?: () => void
): CornerDecorHandle | null {
  try {
    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    if (!renderer) {
      onFallback?.();
      return null;
    }
    const scene = new THREE.Scene();
    const envTex = attachRoomEnvironment(renderer, scene);

  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
  camera.position.set(0, -1.1, 5.2);
  camera.lookAt(0, -1.35, 0);

  const key = new THREE.DirectionalLight(0xfff1cc, 2.8);
  key.position.set(side === 'left' ? 3 : -3, 2, 4);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xd4b5ff, 1.5);
  rim.position.set(side === 'left' ? -3 : 3, -1, -2);
  scene.add(rim);

  const glowTex = createGlowSpriteTexture();

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b84f,
    roughness: 0.22,
    metalness: 0.94,
    clearcoat: 0.65,
    emissive: 0x614209,
    emissiveIntensity: 0.18,
  });

  const silkMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9a838,
    roughness: 0.42,
    metalness: 0.68,
    sheen: 1.0,
    sheenColor: new THREE.Color(0xfff2cc),
  });

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8f0ff,
    roughness: 0.06,
    metalness: 0.22,
    iridescence: 1.0,
    iridescenceIOR: 1.48,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 520,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  });

  const root = new THREE.Group();
  root.position.set(side === 'left' ? -0.15 : 0.15, 0.2, 0);
  scene.add(root);

  // Main swinging 3D Royal Gold Silk Tassel
  const tasselPivot = new THREE.Group();
  tasselPivot.position.set(side === 'left' ? -0.18 : 0.18, 0.15, 0);
  root.add(tasselPivot);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.15, 10), silkMat);
  cord.position.y = -0.58;
  tasselPivot.add(cord);

  const knot = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.042, 10, 18), goldMat);
  knot.position.y = -1.16;
  tasselPivot.add(knot);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.24, 0.26, 16), goldMat);
  cap.position.y = -1.36;
  tasselPivot.add(cap);

  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.92, 16, 1, true), silkMat);
  skirt.position.y = -1.94;
  tasselPivot.add(skirt);

  // Layered individual fringe strands around the tassel bell for tactile silhouette
  const strandGeo = new THREE.CylinderGeometry(0.018, 0.01, 0.88, 6);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const strand = new THREE.Mesh(strandGeo, i % 2 === 0 ? silkMat : goldMat);
    strand.position.set(Math.cos(a) * 0.18, -1.92, Math.sin(a) * 0.18);
    strand.rotation.z = -Math.cos(a) * 0.12;
    strand.rotation.x = Math.sin(a) * 0.12;
    tasselPivot.add(strand);
  }

  // Sparkling secondary crystal chandelier prism drop
  const prismPivots: Array<{ group: THREE.Group; phase: number; len: number }> = [];
  const specs = [
    { x: side === 'left' ? 0.58 : -0.58, len: 1.05, scale: 1.0, phase: 1.2 },
    { x: side === 'left' ? -0.68 : 0.68, len: 0.72, scale: 0.78, phase: 2.6 },
  ];

  for (const s of specs) {
    const pGroup = new THREE.Group();
    pGroup.position.set(s.x, 0.15, 0.12);
    root.add(pGroup);

    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, s.len, 6), goldMat);
    chain.position.y = -s.len / 2;
    pGroup.add(chain);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 * s.scale, 0), crystalMat);
    gem.scale.set(0.85, 1.45, 0.85);
    gem.position.y = -s.len - 0.18 * s.scale;
    pGroup.add(gem);

    const sparkle = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfff5db,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sparkle.scale.set(0.68 * s.scale, 0.68 * s.scale, 1);
    sparkle.position.y = -s.len - 0.18 * s.scale;
    pGroup.add(sparkle);

    prismPivots.push({ group: pGroup, phase: s.phase, len: s.len });
  }

  let elapsed = 0;
  let lastTime = performance.now();

  const renderFrame = (dt: number) => {
    elapsed += dt;
    const phaseShift = side === 'left' ? 0 : 1.7;
    tasselPivot.rotation.z = Math.sin(elapsed * 1.15 + phaseShift) * 0.085;
    tasselPivot.rotation.x = Math.cos(elapsed * 0.85 + phaseShift) * 0.035;
    for (const p of prismPivots) {
      p.group.rotation.z = Math.sin(elapsed * 1.4 + p.phase) * 0.095;
      p.group.rotation.y = elapsed * 0.7 + p.phase;
    }
    renderer.render(scene, camera);
  };

  renderFrame(0.016);
  const scheduler = createFrameScheduler(renderer, isSoftwareGl);
  const tick = () => {
    const now = performance.now();
    const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.25);
    lastTime = now;
    renderFrame(dt);
    scheduler.scheduleNext(tick);
  };
  scheduler.scheduleNext(tick);

    const handleResize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };
    window.addEventListener('resize', handleResize);

    const detachLost = attachContextLostHandler(renderer.domElement, () => {
      scheduler.stop();
      onFallback?.();
    });

    return {
      dispose: () => {
        scheduler.stop();
        detachLost();
        window.removeEventListener('resize', handleResize);
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
        envTex?.dispose();
        glowTex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      },
    };
  } catch {
    onFallback?.();
    return null;
  }
}
