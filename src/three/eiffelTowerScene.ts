import * as THREE from 'three';
import {
  attachContextLostHandler,
  attachRoomEnvironment,
  createFrameScheduler,
  createGlowSpriteTexture,
  createStudioRenderer,
  detectSoftwareWebGL,
} from './studioSetup';
import {
  buildGoldenSilkParachuteRig,
  buildHyperRealisticEiffelTower,
  ParachuteRig,
} from './eiffelTowerModel';
import { buildCompositeGiftBox, RoyalGiftBoxRig } from './giftBoxModel';
import {
  computeEiffelLandingSlot,
  computeParachuteSway,
  createRoyalGift,
  RoyalGiftBox,
} from '../utils/celebrationGame';

export interface EiffelTowerCallbacks {
  onSparkleChange: (sparkleOn: boolean) => void;
  onGiftDropped: (totalDropped: number) => void;
  onGiftUnlocked: (gift: RoyalGiftBox, totalUnlocked: number) => void;
}

export interface EiffelTowerHandle {
  toggleSparkle: () => void;
  dropTowerGift: () => void;
  unlockLatestGift: () => void;
  dispose: () => void;
}

interface ParachuteDropItem {
  data: RoyalGiftBox;
  parachute: ParachuteRig;
  giftRig: RoyalGiftBoxRig;
  aura: THREE.Sprite;
  sparkles: THREE.Points;
  sparkleVels: Float32Array;
  sparkleAge: number;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  progress: number; // 0 summit launch -> 1 landed on terrace
  landed: boolean;
  canopyFade: number;
  openProgress: number;
  phase: number;
}

/**
 * Procedural dark-sapphire Parisian Champ de Mars stone esplanade floor glow texture.
 */
function createEsplanadeFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.49);
  bg.addColorStop(0, 'rgba(248, 208, 122, 0.34)');
  bg.addColorStop(0.26, 'rgba(218, 168, 76, 0.22)');
  bg.addColorStop(0.48, 'rgba(42, 62, 128, 0.36)');
  bg.addColorStop(0.75, 'rgba(18, 28, 68, 0.16)');
  bg.addColorStop(1, 'rgba(12, 18, 48, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric bronze esplanade architectural paving rings
  ctx.strokeStyle = 'rgba(244, 208, 124, 0.28)';
  ctx.lineWidth = 3;
  [size * 0.22, size * 0.34, size * 0.42].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a realistic soft-edged volumetric golden searchlight beam cone using custom GLSL Fresnel fade.
 */
function createVolumetricBeamCone(length = 9.5, farRadius = 1.45): {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
} {
  const geo = new THREE.CylinderGeometry(0.055, farRadius, length, 28, 1, true);
  // Shift cylinder so narrow tip sits at origin (0,0,0) and extends along +X axis
  geo.translate(0, -length * 0.5, 0);
  geo.rotateZ(Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xffe6a0) },
      uIntensity: { value: 0.44 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        // Longitudinal fade from intense summit turret down to wispy night air
        float distFade = pow(clamp(vUv.y, 0.0, 1.0), 1.65);
        // Smooth edge feathering via Fresnel so it never looks like a hard cone
        float ndv = abs(dot(normalize(vNormal), normalize(vViewPos)));
        float edgeFade = pow(ndv, 1.75);
        float alpha = distFade * edgeFade * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, material);
  return { mesh, material };
}

export function mountEiffelTowerScene(
  container: HTMLElement,
  callbacksRef: React.MutableRefObject<EiffelTowerCallbacks>,
  onFallback?: () => void
): EiffelTowerHandle | null {
  try {
    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    if (!renderer) {
      onFallback?.();
      return null;
    }
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0c163a, 0.018);
    const envTex = attachRoomEnvironment(renderer, scene);

  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);
  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 90);

  const applyResponsiveCamera = (w: number, h: number) => {
    const aspect = w / Math.max(h, 1);
    camera.aspect = aspect;
    // Frame entire monumental 9.88-unit tower cleanly with generous sky space for volumetric beams
    const dist = aspect < 1.3 ? 19.2 + (1.3 - aspect) * 6.5 : 17.6;
    camera.position.set(0, 4.95, Math.min(dist, 25.0));
    camera.lookAt(0, 4.65, 0);
    camera.updateProjectionMatrix();
  };
  applyResponsiveCamera(width, height);

  // Monumental Paris night lighting rig (warm golden uplights + crisp sapphire moonlight)
  const hemi = new THREE.HemisphereLight(0xa4c0ff, 0x2b1d0c, 0.85);
  scene.add(hemi);

  const moonKey = new THREE.DirectionalLight(0xfff1d0, 2.75);
  moonKey.position.set(7.5, 11.5, 8.5);
  moonKey.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    moonKey.shadow.mapSize.set(1024, 1024);
    moonKey.shadow.bias = -0.0004;
  }
  scene.add(moonKey);

  const sapphireRim = new THREE.DirectionalLight(0xa8baff, 1.9);
  sapphireRim.position.set(-8.0, 5.5, -7.0);
  scene.add(sapphireRim);

  // Warm Parisian floodlights washing upward through the sweeping base arch
  const archUplight = new THREE.PointLight(0xffcb68, 1.65, 11);
  archUplight.position.set(0, 0.85, 0.35);
  scene.add(archUplight);

  const upperWash = new THREE.PointLight(0xffe09c, 1.15, 14);
  upperWash.position.set(0, 5.2, 2.8);
  scene.add(upperWash);

  const glowTex = createGlowSpriteTexture();
  const esplanadeTex = createEsplanadeFloorTexture();

  // Champ de Mars luminous stone esplanade anchoring the tower flush at y = 0
  const floorDisk = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 11.6),
    new THREE.MeshBasicMaterial({
      map: esplanadeTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  floorDisk.rotation.x = -Math.PI / 2;
  floorDisk.position.y = 0.004;
  scene.add(floorDisk);

  // Distant Paris sky subtle horizon stardust
  const skyCount = 120;
  const skyPos = new Float32Array(skyCount * 3);
  for (let i = 0; i < skyCount; i++) {
    skyPos[i * 3] = (Math.random() - 0.5) * 32;
    skyPos[i * 3 + 1] = 1.0 + Math.random() * 14;
    skyPos[i * 3 + 2] = -6.0 - Math.random() * 12;
  }
  const skyGeo = new THREE.BufferGeometry();
  skyGeo.setAttribute('position', new THREE.BufferAttribute(skyPos, 3));
  scene.add(
    new THREE.Points(
      skyGeo,
      new THREE.PointsMaterial({
        color: 0xfff3d4,
        size: 0.14,
        map: glowTex,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );

  // === Build the Hyper-Realistic 3D Paris Eiffel Tower ===
  const tower = buildHyperRealisticEiffelTower(glowTex, isSoftwareGl);
  scene.add(tower.root);

  // === Dual Rotating Volumetric Golden Searchlight Beams at Summit ===
  const beamA = createVolumetricBeamCone(10.5, 1.55);
  beamA.mesh.rotation.z = -0.06; // graceful slight downward atmospheric sweep
  const beamB = createVolumetricBeamCone(10.5, 1.55);
  beamB.mesh.rotation.y = Math.PI;
  beamB.mesh.rotation.z = -0.06;
  tower.beaconPivot.add(beamA.mesh, beamB.mesh);

  // Slight dramatic 3/4 starting yaw so you immediately see depth across all 4 sweeping curved legs!
  let towerTargetYaw = 0.42;
  tower.root.rotation.y = towerTargetYaw;

  let sparkleOn = true;
  let totalUnlocked = 0;

  // === Interactive Parachute Gift Drop Collection ===
  const drops: ParachuteDropItem[] = [];

  const launchParachuteGift = () => {
    const slotIdx = drops.length;
    const giftData = createRoyalGift(slotIdx);
    const target = computeEiffelLandingSlot(slotIdx);

    const parachute = buildGoldenSilkParachuteRig();
    const giftRig = buildCompositeGiftBox(0x060914, '#F2C96B', 0.84);
    parachute.attachAnchor.add(giftRig.root);

    // Subtle warm golden aura halo beneath/around gift when opened
    const aura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffd978,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    aura.scale.set(1.25, 1.25, 1);
    aura.position.set(0, 0.72, 0);
    giftRig.root.add(aura);

    // Confetti sparkle burst upon opening
    const spCount = 54;
    const spPos = new Float32Array(spCount * 3);
    const spVels = new Float32Array(spCount * 3);
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
    const spPoints = new THREE.Points(
      spGeo,
      new THREE.PointsMaterial({
        size: 0.25,
        map: glowTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        color: 0xffe49c,
      })
    );
    spPoints.position.set(0, 0.56, 0);
    giftRig.root.add(spPoints);

    // Launch cleanly to the open side of the summit observation balcony so the full billowing silk canopy reads unmistakably!
    const sideDir = target.x === 0 ? (slotIdx % 2 === 0 ? -1 : 1) : Math.sign(target.x);
    const startX = sideDir * 2.05;
    const startZ = 1.45;
    const startY = tower.summitDeckY - 1.55;
    parachute.root.position.set(startX, startY, startZ);
    scene.add(parachute.root);

    drops.push({
      data: giftData,
      parachute,
      giftRig,
      aura,
      sparkles: spPoints,
      sparkleVels: spVels,
      sparkleAge: 99,
      startX,
      startZ,
      targetX: target.x,
      targetZ: target.z,
      progress: 0,
      landed: false,
      canopyFade: 1.0,
      openProgress: 0,
      phase: Math.random() * Math.PI * 2,
    });

    callbacksRef.current.onGiftDropped(drops.length);
  };

  const triggerUnlockGift = (item: ParachuteDropItem) => {
    // If tapped mid-air or via button before touchdown, gracefully bring it right onto the terrace!
    if (!item.landed) {
      item.progress = 1;
      item.landed = true;
      item.parachute.root.position.set(item.targetX, 0, item.targetZ);
      item.parachute.root.rotation.set(0, 0, 0);
      item.canopyFade = Math.min(item.canopyFade, 0.25);
    }

    if (!item.data.opened) {
      item.data.opened = true;
      totalUnlocked += 1;
      const attr = item.sparkles.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < 54; i++) {
        attr.array[i * 3] = (Math.random() - 0.5) * 0.22;
        attr.array[i * 3 + 1] = 0;
        attr.array[i * 3 + 2] = (Math.random() - 0.5) * 0.22;
        item.sparkleVels[i * 3] = (Math.random() - 0.5) * 2.8;
        item.sparkleVels[i * 3 + 1] = 2.1 + Math.random() * 2.9;
        item.sparkleVels[i * 3 + 2] = (Math.random() - 0.5) * 2.8;
      }
      attr.needsUpdate = true;
      item.sparkleAge = 0;
    }
    callbacksRef.current.onGiftUnlocked(item.data, totalUnlocked);
  };

  const toggleSparkle = () => {
    sparkleOn = !sparkleOn;
    callbacksRef.current.onSparkleChange(sparkleOn);
  };

  // === Interactive Drag-to-Orbit + Summit / Gift Box Tap Raycasting ===
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let isDragging = false;
  let pointerMoved = false;
  let dragStartX = 0;
  let dragStartYaw = towerTargetYaw;

  const onPointerDown = (event: PointerEvent) => {
    isDragging = true;
    pointerMoved = false;
    dragStartX = event.clientX;
    dragStartYaw = towerTargetYaw;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!isDragging) return;
    const dx = event.clientX - dragStartX;
    if (Math.abs(dx) > 5) pointerMoved = true;
    if (pointerMoved) {
      towerTargetYaw = dragStartYaw + dx * 0.009;
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!isDragging) return;
    isDragging = false;
    if (pointerMoved) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    // 1. Gift box hit -> open with paper-blast pop & 2027 blessing
    const giftHits = raycaster.intersectObjects(
      drops.map((d) => d.giftRig.hitProxy),
      false
    );
    if (giftHits.length > 0) {
      event.stopPropagation();
      const target = drops.find((d) => d.giftRig.hitProxy === giftHits[0].object);
      if (target) triggerUnlockGift(target);
      return;
    }

    // 2. Summit / spire tap -> launch realistic parachute gift drop!
    if (raycaster.intersectObject(tower.summitHitProxy, false).length > 0) {
      event.stopPropagation();
      launchParachuteGift();
    }
  };

  renderer.domElement.style.cursor = 'grab';
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  // === Real Wall-Clock Sub-Stepped Loop ===
  let elapsed = 0;
  let lastTime = performance.now();

  const stepPhysics = (stepDt: number) => {
    elapsed += stepDt;

    // Gentle continuous monumental showcase rotation unless user dragged
    if (!isDragging) {
      towerTargetYaw += stepDt * 0.075;
    }
    tower.root.rotation.y = THREE.MathUtils.damp(tower.root.rotation.y, towerTargetYaw, 6.0, stepDt);

    // Authentic Paris champagne sparkle LED shader & sweeping volumetric searchlights
    tower.sparkleUniforms.uTime.value = elapsed;
    tower.sparkleUniforms.uSparkleIntensity.value = THREE.MathUtils.damp(
      tower.sparkleUniforms.uSparkleIntensity.value,
      sparkleOn ? 1.0 : 0.14,
      3.5,
      stepDt
    );

    tower.beaconPivot.rotation.y += stepDt * 0.52;
    const beamTarget = sparkleOn ? 0.44 : 0.24;
    beamA.material.uniforms.uIntensity.value = THREE.MathUtils.damp(
      beamA.material.uniforms.uIntensity.value,
      beamTarget,
      3.2,
      stepDt
    );
    beamB.material.uniforms.uIntensity.value = beamA.material.uniforms.uIntensity.value;
    tower.beaconSprite.material.opacity = sparkleOn ? 0.88 + Math.sin(elapsed * 5.0) * 0.1 : 0.58;
    archUplight.intensity = THREE.MathUtils.damp(archUplight.intensity, sparkleOn ? 1.85 : 1.25, 3.0, stepDt);

    // Realistic gentle golden silk parachute drops drifting from summit down to base terrace
    for (const d of drops) {
      if (!d.landed) {
        // Serene ~4.2s parachute descent with wind sway & horizontal breeze arc
        d.progress = Math.min(1, d.progress + stepDt * 0.24);
        const p = d.progress;
        const easeDrift = 1 - Math.pow(1 - p, 2.2);
        const sway = computeParachuteSway(elapsed, d.phase);
        const windAmp = Math.sin(p * Math.PI); // smooth taper to 0 at launch & touchdown!

        const curX = THREE.MathUtils.lerp(d.startX, d.targetX, easeDrift) + sway.offsetX * windAmp * 1.45;
        const curZ = THREE.MathUtils.lerp(d.startZ, d.targetZ, easeDrift) + sway.offsetZ * windAmp * 1.2;
        const curY = THREE.MathUtils.lerp(tower.summitDeckY - 1.55, 0, p);

        d.parachute.root.position.set(curX, curY, curZ);
        d.parachute.root.rotation.z = sway.tiltZ * windAmp;
        d.parachute.root.rotation.x = sway.tiltX * windAmp;
        d.parachute.root.rotation.y = Math.sin(elapsed * 0.8 + d.phase) * 0.22;

        // Subtle silk breathing pulse as air catches the golden canopy
        const puff = 1 + Math.sin(elapsed * 3.1 + d.phase) * 0.032;
        d.parachute.canopyGroup.scale.set(puff, 1 / puff, puff);

        if (d.progress >= 1) {
          d.landed = true;
          d.parachute.root.position.set(d.targetX, 0, d.targetZ);
          d.parachute.root.rotation.set(0, 0, 0);
        }
      } else {
        // Canopy softly collapses and fades out once grounded so gift cube rests cleanly
        if (d.canopyFade > 0.01) {
          d.canopyFade = Math.max(0, d.canopyFade - stepDt * 0.9);
          d.parachute.canopyMat.opacity = d.canopyFade * 0.96;
          d.parachute.linesMat.opacity = d.canopyFade * 0.78;
          d.parachute.canopyGroup.position.y = 0.55 + d.canopyFade * 1.1;
          d.parachute.canopyGroup.scale.set(1.0 + (1 - d.canopyFade) * 0.28, d.canopyFade, 1.0 + (1 - d.canopyFade) * 0.28);
          if (d.canopyFade <= 0.01) {
            d.parachute.canopyGroup.visible = false;
            d.parachute.linesMat.opacity = 0;
          }
        }
        d.giftRig.root.rotation.y = Math.sin(elapsed * 0.55 + d.targetX) * 0.16 - 0.26;
      }

      if (d.data.opened) {
        d.openProgress = Math.min(1, d.openProgress + stepDt * 2.8);
        const eased = 1 - Math.pow(1 - d.openProgress, 3);
        d.giftRig.lidPivot.rotation.x = -eased * 2.15;
        const gMat = d.giftRig.innerGlowMesh.material as THREE.MeshPhysicalMaterial;
        gMat.opacity = eased * 0.98;
        d.giftRig.innerGlowMesh.rotation.y += stepDt * 2.6;
        d.giftRig.innerGlowMesh.position.y = 0.52 + eased * 0.42 + Math.sin(elapsed * 2.4) * 0.03;
        d.aura.material.opacity = eased * (0.68 + Math.sin(elapsed * 3.1) * 0.12);
        d.aura.position.y = 0.54 + eased * 0.4;
      }

      if (d.sparkleAge < 2.2) {
        d.sparkleAge += stepDt;
        const attr = d.sparkles.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < 54; i++) {
          attr.array[i * 3] += d.sparkleVels[i * 3] * stepDt;
          attr.array[i * 3 + 1] += d.sparkleVels[i * 3 + 1] * stepDt;
          attr.array[i * 3 + 2] += d.sparkleVels[i * 3 + 2] * stepDt;
          d.sparkleVels[i * 3 + 1] -= 3.4 * stepDt;
        }
        attr.needsUpdate = true;
        (d.sparkles.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - d.sparkleAge / 2.2);
      }
    }
  };

  stepPhysics(0.016);
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }
  renderer.render(scene, camera);

  const scheduler = createFrameScheduler(renderer, isSoftwareGl);
  const tick = () => {
    const now = performance.now();
    let remaining = Math.min(Math.max((now - lastTime) / 1000, 0), 0.5);
    lastTime = now;
    while (remaining > 0.0001) {
      const sub = Math.min(remaining, 0.025);
      stepPhysics(sub);
      remaining -= sub;
    }
    renderer.render(scene, camera);
    scheduler.scheduleNext(tick);
  };
  scheduler.scheduleNext(tick);

  const handleResize = () => {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    applyResponsiveCamera(w, h);
    renderer.setSize(w, h);
    renderer.render(scene, camera);
  };
  window.addEventListener('resize', handleResize);

    const detachLost = attachContextLostHandler(renderer.domElement, () => {
      scheduler.stop();
      onFallback?.();
    });

    return {
      toggleSparkle,
      dropTowerGift: launchParachuteGift,
      unlockLatestGift: () => {
        const nextClosed = drops.find((d) => !d.data.opened) ?? drops[drops.length - 1];
        if (nextClosed) triggerUnlockGift(nextClosed);
      },
      dispose: () => {
        scheduler.stop();
        detachLost();
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        tower.dispose();
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Sprite || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
        envTex?.dispose();
        glowTex.dispose();
        esplanadeTex.dispose();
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
