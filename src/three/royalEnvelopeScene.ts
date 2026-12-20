import * as THREE from 'three';
import {
  attachContextLostHandler,
  attachRoomEnvironment,
  createContactShadowTexture,
  createFrameScheduler,
  createGlowSpriteTexture,
  createStudioRenderer,
  createVelvetBumpTexture,
  createWaxSealTexture,
  detectSoftwareWebGL,
} from './studioSetup';

export interface RoyalEnvelopeHandle {
  open: () => void;
  close: () => void;
  dispose: () => void;
}

/**
 * Procedural dark obsidian-glass card texture with luminous gold-foil geometric frame & '2027' emblem.
 * Strictly zero white/ivory paper anywhere!
 */
function createDarkGoldFoilCardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 640;
  const h = 420;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#090F22');
  bg.addColorStop(0.5, '#0F1834');
  bg.addColorStop(1, '#070B19');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle pearlescent prism sheen wash
  const sheen = ctx.createLinearGradient(0, 0, w, 0);
  sheen.addColorStop(0, 'rgba(245, 207, 122, 0.08)');
  sheen.addColorStop(0.35, 'rgba(244, 184, 196, 0.08)');
  sheen.addColorStop(0.65, 'rgba(180, 214, 255, 0.08)');
  sheen.addColorStop(1, 'rgba(216, 194, 255, 0.08)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Gold-foil double hairline frame
  ctx.strokeStyle = '#E8BE5A';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.strokeStyle = 'rgba(255, 236, 184, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  // Subtle geometric starburst crest at center top
  ctx.save();
  ctx.translate(w / 2, 138);
  ctx.fillStyle = '#F5CF7A';
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(7, -10);
    ctx.lineTo(0, -2);
    ctx.lineTo(-7, -10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = '#FFF0C2';
  ctx.font = 'bold 68px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2027', w / 2, 248);

  ctx.fillStyle = '#D9B25A';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('Royal New Year Edition', w / 2, 314);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  return tex;
}

export function mountRoyalEnvelopeScene(
  container: HTMLElement,
  initiallyOpen: boolean,
  onUserTapOpen: () => void,
  onFallback?: () => void
): RoyalEnvelopeHandle | null {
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
  const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 60);

  const computeCamZ = (w: number, h: number, openAmt: number) => {
    const aspect = w / Math.max(h, 1);
    const closedDist = aspect < 1.25 ? 8.6 / Math.max(aspect * 0.85, 0.72) : 7.4;
    return THREE.MathUtils.lerp(closedDist, closedDist * 1.08, openAmt);
  };
  camera.position.set(0.22, 1.15, computeCamZ(width, height, initiallyOpen ? 1 : 0));
  camera.lookAt(0, 0.15, 0);

  // Luxury palace jewelry lighting rig
  const hemi = new THREE.HemisphereLight(0x98b5ff, 0x201508, 0.82);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1cf, 3.0);
  keyLight.position.set(4.5, 6.2, 6.2);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  const prismRim = new THREE.DirectionalLight(0xdcc0ff, 2.0);
  prismRim.position.set(-5.2, 3.2, -3.2);
  scene.add(prismRim);

  const warmEdge = new THREE.DirectionalLight(0xf0be54, 1.65);
  warmEdge.position.set(4.2, -1.5, -2.5);
  scene.add(warmEdge);

  const velvetBump = createVelvetBumpTexture();
  const shadowTex = createContactShadowTexture();
  const glowTex = createGlowSpriteTexture();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const waxSealTex = createWaxSealTexture(maxAniso);
  const darkFoilTex = createDarkGoldFoilCardTexture(maxAniso);

  // Grounded soft contact shadow
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 3.1),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = -1.6;
  scene.add(shadowDisc);

  // Materials
  const darkVelvetMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c173a,
    roughness: 0.9,
    metalness: 0.08,
    envMapIntensity: 0.25,
    sheen: 0.88,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(0xdcb056),
    bumpMap: velvetBump,
    bumpScale: 0.024,
  });

  const velvetFlapMat = new THREE.MeshPhysicalMaterial({
    color: 0x12204f,
    roughness: 0.84,
    metalness: 0.1,
    envMapIntensity: 0.28,
    sheen: 0.92,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color(0xf0c96a),
    bumpMap: velvetBump,
    bumpScale: 0.02,
    side: THREE.DoubleSide,
  });

  const liquidGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xebc057,
    roughness: 0.16,
    metalness: 0.96,
    clearcoat: 0.85,
    emissive: 0x6e4b0a,
    emissiveIntensity: 0.22,
  });

  const silkRibbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2ae38,
    roughness: 0.28,
    metalness: 0.82,
    sheen: 0.9,
    sheenColor: new THREE.Color(0xfff0c4),
    emissive: 0x6f4c0c,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 1,
  });

  const darkCardMat = new THREE.MeshStandardMaterial({
    map: darkFoilTex,
    roughness: 0.3,
    metalness: 0.45,
    envMapIntensity: 0.65,
  });

  // === Hero Root: Sleek 3D Dark-Velvet & Gold-Trimmed Luxury Envelope ===
  const envRoot = new THREE.Group();
  envRoot.position.y = -0.05;
  scene.add(envRoot);

  const envW = 4.25;
  const envH = 2.68;
  const envD = 0.24;

  // Envelope body pocket
  const body = new THREE.Mesh(new THREE.BoxGeometry(envW, envH, envD), darkVelvetMat);
  body.castShadow = true;
  body.receiveShadow = true;
  envRoot.add(body);

  // Subtle geometric gold-trimmed front edge moldings
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(envW + 0.08, 0.065, envD + 0.05), liquidGoldMat);
  topTrim.position.y = envH / 2;
  const botTrim = new THREE.Mesh(new THREE.BoxGeometry(envW + 0.08, 0.065, envD + 0.05), liquidGoldMat);
  botTrim.position.y = -envH / 2;
  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.065, envH + 0.04, envD + 0.05), liquidGoldMat);
  leftTrim.position.x = -envW / 2;
  const rightTrim = new THREE.Mesh(new THREE.BoxGeometry(0.065, envH + 0.04, envD + 0.05), liquidGoldMat);
  rightTrim.position.x = envW / 2;
  envRoot.add(topTrim, botTrim, leftTrim, rightTrim);

  // Subtle recessed diagonal V-fold gold piping on lower envelope front face
  const pipingLen = Math.hypot(envW / 2, envH * 0.56);
  const pipingAngle = Math.atan2(envH * 0.56, envW / 2);
  const pipeL = new THREE.Mesh(new THREE.BoxGeometry(pipingLen, 0.025, 0.03), liquidGoldMat);
  pipeL.position.set(-envW * 0.25, -envH * 0.22, envD / 2 + 0.012);
  pipeL.rotation.z = pipingAngle;
  const pipeR = new THREE.Mesh(new THREE.BoxGeometry(pipingLen, 0.025, 0.03), liquidGoldMat);
  pipeR.position.set(envW * 0.25, -envH * 0.22, envD / 2 + 0.012);
  pipeR.rotation.z = -pipingAngle;
  envRoot.add(pipeL, pipeR);

  // === Dark-Glass Gold-Foil Card sliding smoothly upward when opened (NO white paper!) ===
  const slidingCard = new THREE.Group();
  slidingCard.position.set(0, 0, envD / 2 - 0.06);
  envRoot.add(slidingCard);

  const cardPlate = new THREE.Mesh(new THREE.BoxGeometry(3.58, 2.28, 0.05), [
    liquidGoldMat,
    liquidGoldMat,
    liquidGoldMat,
    liquidGoldMat,
    darkCardMat,
    darkVelvetMat,
  ]);
  slidingCard.add(cardPlate);

  // === Hinged Triangular Top Velvet Flap with Gold Edge ===
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, envH / 2, envD / 2 + 0.025);
  envRoot.add(flapPivot);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-envW / 2 + 0.02, 0);
  flapShape.lineTo(envW / 2 - 0.02, 0);
  flapShape.lineTo(0, -envH * 0.62);
  flapShape.closePath();

  const flapMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(flapShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2 }),
    velvetFlapMat
  );
  flapPivot.add(flapMesh);

  // Gold edge line tracing the flap V-outline
  const flapEdgeLen = Math.hypot(envW / 2 - 0.02, envH * 0.62);
  const flapEdgeAng = Math.atan2(envH * 0.62, envW / 2 - 0.02);
  const fEdgeL = new THREE.Mesh(new THREE.BoxGeometry(flapEdgeLen, 0.036, 0.06), liquidGoldMat);
  fEdgeL.position.set(-envW * 0.25, -envH * 0.31, 0.02);
  fEdgeL.rotation.z = -flapEdgeAng;
  const fEdgeR = new THREE.Mesh(new THREE.BoxGeometry(flapEdgeLen, 0.036, 0.06), liquidGoldMat);
  fEdgeR.position.set(envW * 0.25, -envH * 0.31, 0.02);
  fEdgeR.rotation.z = flapEdgeAng;
  flapPivot.add(fEdgeL, fEdgeR);

  // === Golden Silk Ribbons wrapping horizontally & vertically ===
  const ribbonRig = new THREE.Group();
  ribbonRig.position.z = envD / 2 + 0.08;
  envRoot.add(ribbonRig);

  const hRibbon = new THREE.Mesh(new THREE.BoxGeometry(envW + 0.16, 0.14, 0.035), silkRibbonMat);
  hRibbon.position.y = -0.18;
  const vRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.14, envH + 0.16, 0.035), silkRibbonMat);
  ribbonRig.add(hRibbon, vRibbon);

  // Delicate silk ribbon bow loops
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, -0.18, 0.06);
  ribbonRig.add(bowGroup);
  const loopGeo = new THREE.TorusGeometry(0.32, 0.042, 10, 26);
  const bowLoops: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const l = new THREE.Mesh(loopGeo, silkRibbonMat);
    l.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.18, 0.01);
    l.rotation.z = a;
    l.scale.set(1.28, 0.62, 0.7);
    bowGroup.add(l);
    bowLoops.push(l);
  }

  // === Glowing 3D Liquid-Gold '2027' Emblem + 3D Golden Geometric Starburst ===
  const sealGroup = new THREE.Group();
  sealGroup.position.set(0, -0.18, envD / 2 + 0.17);
  envRoot.add(sealGroup);

  // 12 beveled geometric starburst rays radiating behind the '2027' wax seal
  const rayGeoLong = new THREE.ConeGeometry(0.065, 0.44, 4);
  const rayGeoShort = new THREE.ConeGeometry(0.045, 0.28, 4);
  const starburstGroup = new THREE.Group();
  sealGroup.add(starburstGroup);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const isLong = i % 2 === 0;
    const ray = new THREE.Mesh(isLong ? rayGeoLong : rayGeoShort, liquidGoldMat);
    const dist = isLong ? 0.56 : 0.48;
    ray.position.set(Math.cos(angle) * dist, Math.sin(angle) * dist, -0.02);
    ray.rotation.z = angle - Math.PI / 2;
    starburstGroup.add(ray);
  }

  // Crisp glowing liquid-gold seal halo behind starburst
  const sealHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffdf8a,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sealHalo.scale.set(2.35, 2.35, 1);
  sealHalo.position.z = -0.06;
  sealGroup.add(sealHalo);

  // Embossed 3D '2027' medallion coin with upright horizontal text face
  const sealCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.41, 0.12, 32), liquidGoldMat);
  sealCoin.rotation.x = Math.PI / 2;
  sealGroup.add(sealCoin);

  const sealFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 32),
    new THREE.MeshStandardMaterial({
      map: waxSealTex,
      roughness: 0.28,
      metalness: 0.72,
      envMapIntensity: 0.72,
    })
  );
  sealFace.position.z = 0.065;
  sealGroup.add(sealFace);

  const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.032, 10, 32), liquidGoldMat);
  sealRing.position.z = 0.066;
  sealGroup.add(sealRing);

  // Back ambient prism aura behind opened envelope
  const backAura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xe6c373,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  backAura.scale.set(6.5, 4.4, 1);
  backAura.position.set(0, 0.35, -0.8);
  envRoot.add(backAura);

  // === Golden-Prism Stardust Burst Particle System (160 rising particles) ===
  const dustCount = 160;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustVelocities = new Float32Array(dustCount * 3);
  const dustGeo = new THREE.BufferGeometry();
  const dustMat = new THREE.PointsMaterial({
    size: 0.28,
    map: glowTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    color: 0xffeab8,
  });

  const resetBurstParticles = () => {
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 1.4;
      dustPositions[i * 3 + 1] = -0.18 + (Math.random() - 0.5) * 0.7;
      dustPositions[i * 3 + 2] = 0.45 + Math.random() * 0.35;

      const angle = Math.random() * Math.PI * 2;
      const spread = 0.9 + Math.random() * 2.8;
      dustVelocities[i * 3] = Math.cos(angle) * spread * 0.8;
      dustVelocities[i * 3 + 1] = 1.2 + Math.random() * 2.9;
      dustVelocities[i * 3 + 2] = (Math.random() - 0.2) * 1.4;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  };
  resetBurstParticles();

  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  envRoot.add(dustPoints);

  // Click raycasting directly on the velvet envelope, flap, ribbon, or starburst seal
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const handlePointerDown = (event: PointerEvent) => {
    if (targetOpen) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects([body, flapMesh, sealCoin, hRibbon, vRibbon]);
    if (hits.length > 0) {
      event.stopPropagation();
      onUserTapOpen();
    }
  };
  renderer.domElement.style.cursor = 'pointer';
  renderer.domElement.addEventListener('pointerdown', handlePointerDown);

  let targetOpen = initiallyOpen;
  let openProgress = initiallyOpen ? 1 : 0;
  let burstAge = initiallyOpen ? 10 : 99;
  let elapsed = 0;
  let lastTime = performance.now();

  const applyState = (rawDt: number) => {
    elapsed += rawDt;
    const speed = targetOpen ? 0.92 : 1.35;
    openProgress = targetOpen
      ? Math.min(1, openProgress + rawDt * speed)
      : Math.max(0, openProgress - rawDt * speed);

    // Stage 1 (0 -> 0.42): Starburst seal rotates & dissolves while golden silk ribbons untie
    const ribT = THREE.MathUtils.clamp(openProgress / 0.42, 0, 1);
    const easedRib = 1 - Math.pow(1 - ribT, 2);
    silkRibbonMat.opacity = Math.max(0, 1 - easedRib * 1.15);
    ribbonRig.visible = silkRibbonMat.opacity > 0.02;
    hRibbon.scale.x = 1 + easedRib * 0.6;
    vRibbon.scale.y = 1 + easedRib * 0.55;
    bowGroup.position.z = 0.06 + easedRib * 1.1;
    bowLoops.forEach((loop, idx) => {
      loop.rotation.y = easedRib * 1.1 * (idx % 2 === 0 ? 1 : -1);
    });

    sealGroup.visible = easedRib < 0.98;
    sealGroup.position.z = envD / 2 + 0.17 + easedRib * 0.95;
    sealGroup.scale.setScalar(Math.max(0.01, 1 - easedRib * 0.45));
    starburstGroup.rotation.z = elapsed * 0.36 + easedRib * 2.1;
    sealHalo.material.opacity = (0.64 + Math.sin(elapsed * 2.4) * 0.14) * (1 - easedRib);

    // Stage 2 (0.16 -> 0.72): Velvet flap hinges open cleanly in 3D
    const flapT = THREE.MathUtils.clamp((openProgress - 0.16) / 0.56, 0, 1);
    const easedFlap = 1 - Math.pow(1 - flapT, 3);
    flapPivot.rotation.x = -easedFlap * Math.PI * 0.94;

    // Stage 3 (0.38 -> 1.0): Dark-glass gold-foil card glides upward & forward cleanly in front of open flap
    const cardT = THREE.MathUtils.clamp((openProgress - 0.38) / 0.62, 0, 1);
    const easedCard = 1 - Math.pow(1 - cardT, 3);
    slidingCard.position.y = easedCard * 1.25;
    slidingCard.position.z = envD / 2 - 0.06 + easedCard * 0.42;
    slidingCard.rotation.x = -easedCard * 0.04;

    // Elegant living levitation & 3/4 tilt
    envRoot.position.y = -0.1 + Math.sin(elapsed * 1.2) * 0.05 - easedCard * 0.22;
    const closedY = -0.22 + Math.sin(elapsed * 0.5) * 0.08;
    envRoot.rotation.y = THREE.MathUtils.lerp(closedY, Math.sin(elapsed * 0.45) * 0.04, easedCard);
    envRoot.rotation.x = THREE.MathUtils.lerp(0.18, 0.06, easedFlap);

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.position.z = computeCamZ(w, h, easedFlap);
    camera.lookAt(0, THREE.MathUtils.lerp(0.05, 0.35, easedCard), 0);

    backAura.material.opacity = 0.22 + easedCard * 0.24;

    // Stardust particle burst
    if (burstAge < 3.0) {
      burstAge += rawDt;
      const step = Math.min(rawDt, 0.2);
      const posAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        const ix = i * 3;
        posAttr.array[ix] += dustVelocities[ix] * step;
        posAttr.array[ix + 1] += dustVelocities[ix + 1] * step;
        posAttr.array[ix + 2] += dustVelocities[ix + 2] * step;
        dustVelocities[ix + 1] -= 0.58 * step;
      }
      posAttr.needsUpdate = true;
      dustMat.opacity = burstAge < 0.25 ? burstAge / 0.25 : Math.max(0, 1 - (burstAge - 0.25) / 2.75);
    } else {
      dustMat.opacity = 0;
    }
  };

  applyState(0);
  renderer.render(scene, camera);

  const scheduler = createFrameScheduler(renderer, isSoftwareGl);
  const tick = () => {
    const now = performance.now();
    const rawDt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.35);
    lastTime = now;
    applyState(rawDt);
    renderer.render(scene, camera);
    scheduler.scheduleNext(tick);
  };
  scheduler.scheduleNext(tick);

  const handleResize = () => {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.position.z = computeCamZ(w, h, openProgress);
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
      open: () => {
        if (!targetOpen) {
          targetOpen = true;
          resetBurstParticles();
          burstAge = 0;
          lastTime = performance.now();
          renderer.domElement.style.cursor = 'default';
        }
      },
      close: () => {
        targetOpen = false;
        burstAge = 99;
        lastTime = performance.now();
        renderer.domElement.style.cursor = 'pointer';
      },
      dispose: () => {
        scheduler.stop();
        detachLost();
        window.removeEventListener('resize', handleResize);
        renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Sprite) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
        envTex?.dispose();
        velvetBump.dispose();
        shadowTex.dispose();
        glowTex.dispose();
        waxSealTex.dispose();
        darkFoilTex.dispose();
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
