import * as THREE from 'three';
import {
  eiffelLegThickness,
  eiffelOuterHalfSpan,
} from '../utils/celebrationGame';

export interface EiffelTowerBuild {
  root: THREE.Group;
  sparkleUniforms: {
    uTime: { value: number };
    uSparkleIntensity: { value: number };
  };
  beaconPivot: THREE.Group;
  beaconSprite: THREE.Sprite;
  beaconBulbMat: THREE.MeshBasicMaterial;
  warmWindowMats: THREE.MeshStandardMaterial[];
  summitHitProxy: THREE.Mesh;
  structuralHeight: number;
  summitDeckY: number;
  spireTipY: number;
  dispose: () => void;
}

export interface ParachuteRig {
  root: THREE.Group;
  canopyGroup: THREE.Group;
  canopyMat: THREE.MeshPhysicalMaterial;
  linesMat: THREE.LineBasicMaterial;
  attachAnchor: THREE.Group;
}

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();

/**
 * Generates a subtle procedural brushed metallic champagne-gold / bronze bump & roughness map.
 */
function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const shade = 108 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }
  // Faint riveted structural seam lines
  ctx.fillStyle = 'rgba(55,55,55,0.45)';
  ctx.fillRect(0, 64, size, 2);
  ctx.fillRect(0, 192, size, 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}

/**
 * Procedural illuminated Parisian wrought-iron frieze & warm observation pavilion window strip.
 */
function createDeckFacadeTexture(bays: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich champagne-bronze spandrel frame
  ctx.fillStyle = '#2d2112';
  ctx.fillRect(0, 0, w, h);

  // Horizontal bronze cornice bands
  const bandGrad = ctx.createLinearGradient(0, 0, 0, 22);
  bandGrad.addColorStop(0, '#f3d284');
  bandGrad.addColorStop(1, '#8c6626');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, 0, w, 18);
  ctx.fillRect(0, h - 18, w, 18);

  // Illuminated arched observation gallery windows
  const step = w / bays;
  for (let i = 0; i < bays; i++) {
    const x = i * step + step * 0.14;
    const ww = step * 0.72;
    const wg = ctx.createLinearGradient(0, 28, 0, h - 26);
    wg.addColorStop(0, '#fff4cf');
    wg.addColorStop(0.55, '#f2c15d');
    wg.addColorStop(1, '#b8761c');
    ctx.fillStyle = wg;
    ctx.fillRect(x, 28, ww, h - 54);

    // Subtle vertical mullions
    ctx.fillStyle = '#261a0e';
    ctx.fillRect(x + ww * 0.48, 28, Math.max(2, ww * 0.06), h - 54);
    ctx.fillRect(x, h * 0.56, ww, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * Helper to collect crisp 3D steel girders/struts for single-draw-call InstancedMesh rendering,
 * plus exact anchored coordinates for thousands of twinkling LED fairy lights.
 */
class TrussCollector {
  public matrices: THREE.Matrix4[] = [];
  public lightPositions: number[] = [];
  public lightPhases: number[] = [];
  public lightSizes: number[] = [];
  public lightColors: number[] = [];

  public addStrut(a: THREE.Vector3, b: THREE.Vector3, thickness: number, lightsPerMeter = 0): void {
    _dir.subVectors(b, a);
    const len = _dir.length();
    if (len < 0.01) return;
    _mid.addVectors(a, b).multiplyScalar(0.5);
    _dir.multiplyScalar(1 / len);
    _quat.setFromUnitVectors(_up, _dir);
    _scale.set(thickness, len, thickness);
    _mat4.compose(_mid, _quat, _scale);
    this.matrices.push(_mat4.clone());

    if (lightsPerMeter > 0) {
      const count = Math.floor(len * lightsPerMeter);
      for (let i = 0; i <= count; i++) {
        const f = count === 0 ? 0.5 : i / count;
        this.pushLight(
          a.x + (b.x - a.x) * f,
          a.y + (b.y - a.y) * f,
          a.z + (b.z - a.z) * f,
          0.9 + Math.random() * 0.9
        );
      }
    }
  }

  public pushLight(x: number, y: number, z: number, sizeScale = 1.0, preferWhite = false): void {
    this.lightPositions.push(x, y, z);
    this.lightPhases.push(Math.random() * Math.PI * 2);
    this.lightSizes.push(sizeScale);
    // Authentic mix of warm golden floodlight LEDs & crisp diamond-white sparkle strobes
    const isWhite = preferWhite || Math.random() > 0.62;
    if (isWhite) {
      this.lightColors.push(1.0, 0.98, 0.92);
    } else {
      this.lightColors.push(1.0, 0.8 + Math.random() * 0.14, 0.44 + Math.random() * 0.18);
    }
  }
}

/**
 * Returns the 4 corner points of one leg's rectangular box-girder at normalized height `t`
 * in quadrant (sx, sz) where sx, sz ∈ {-1, +1}.
 */
function legCornerQuad(
  sx: number,
  sz: number,
  t: number,
  y: number
): [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3] {
  const outer = eiffelOuterHalfSpan(t);
  const thick = eiffelLegThickness(t);
  const inner = Math.max(0.02, outer - thick);
  // Corner order around the leg perimeter: outer-outer, inner-outer, inner-inner, outer-inner
  return [
    new THREE.Vector3(sx * outer, y, sz * outer),
    new THREE.Vector3(sx * inner, y, sz * outer),
    new THREE.Vector3(sx * inner, y, sz * inner),
    new THREE.Vector3(sx * outer, y, sz * inner),
  ];
}

/**
 * Builds a hyper-realistic, architecturally authentic 3D Paris Eiffel Tower
 * in brushed metallic champagne-gold steel with true open cross-braced lattice legs,
 * sweeping semicircular base arches, three tiered observation decks, slender broadcast spire,
 * ~2,800 twinkling champagne-sparkle LED lights, and a rotating summit searchlight turret.
 */
export function buildHyperRealisticEiffelTower(
  glowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
): EiffelTowerBuild {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const warmWindowMats: THREE.MeshStandardMaterial[] = [];

  const H_STRUCT = 7.75; // Top of main concave steel lattice collar (below summit pavilion)
  const Y_DECK1 = 1.72; // Real 1st floor ratio ~0.222
  const Y_DECK2 = 3.58; // Real 2nd floor ratio ~0.462
  const Y_SUMMIT_BASE = 7.62;
  const Y_SUMMIT_TOP = 8.24;
  const Y_SPIRE_TIP = 9.88;

  const brushedTex = createBrushedMetalTexture();
  const deck1FacadeTex = createDeckFacadeTexture(16);
  const deck2FacadeTex = createDeckFacadeTexture(12);
  const summitFacadeTex = createDeckFacadeTexture(10);
  disposables.push(brushedTex, deck1FacadeTex, deck2FacadeTex, summitFacadeTex);

  // Authentic brushed champagne-gold Parisian ironwork PBR material (balanced contrast for razor-sharp latticework)
  const goldIronMat = new THREE.MeshStandardMaterial({
    color: 0xc99649,
    metalness: 0.88,
    roughness: 0.32,
    bumpMap: brushedTex,
    bumpScale: 0.018,
    envMapIntensity: 1.05,
    emissive: 0x2a1a05,
    emissiveIntensity: 0.12,
  });

  // Slightly deeper bronze-gold for solid masonry trims & structural cornices
  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x9b7438,
    metalness: 0.82,
    roughness: 0.36,
    envMapIntensity: 0.95,
    emissive: 0x221506,
    emissiveIntensity: 0.16,
  });

  // Warm sculpted stone pedestals grounding each curved leg
  const pierStoneMat = new THREE.MeshStandardMaterial({
    color: 0x352e2a,
    roughness: 0.72,
    metalness: 0.18,
    envMapIntensity: 0.28,
  });

  disposables.push(goldIronMat, darkBronzeMat, pierStoneMat);

  const collector = new TrussCollector();

  // === 1. Four Curved Sweeping Lattice Legs (Base -> 1st Floor -> 2nd Floor) ===
  const legBays: Array<{ y0: number; y1: number; steps: number; thick: number }> = [
    { y0: 0.14, y1: Y_DECK1, steps: 9, thick: 0.044 },
    { y0: Y_DECK1 + 0.12, y1: Y_DECK2, steps: 9, thick: 0.036 },
  ];

  const quadrants: Array<[number, number]> = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ];

  for (const [sx, sz] of quadrants) {
    for (const seg of legBays) {
      for (let i = 0; i < seg.steps; i++) {
        const ya = seg.y0 + ((seg.y1 - seg.y0) * i) / seg.steps;
        const yb = seg.y0 + ((seg.y1 - seg.y0) * (i + 1)) / seg.steps;
        const ta = ya / H_STRUCT;
        const tb = yb / H_STRUCT;
        const qA = legCornerQuad(sx, sz, ta, ya);
        const qB = legCornerQuad(sx, sz, tb, yb);

        const chordT = seg.thick * (1.28 - ta * 0.42);
        const braceT = seg.thick * (0.64 - ta * 0.18);

        // 4 main curved corner chords + 4 horizontal transoms + 8 X-brace diagonals!
        for (let c = 0; c < 4; c++) {
          const next = (c + 1) % 4;
          const lights = c === 0 || c === 3 ? 2.4 : 1.0;
          collector.addStrut(qA[c], qB[c], chordT, lights);
          collector.addStrut(qA[c], qA[next], braceT * 1.15, 0.8);
          if (i === seg.steps - 1) {
            collector.addStrut(qB[c], qB[next], braceT * 1.15, 0.8);
          }
          // Authentic diagonal X-bracing lacework across every leg face
          collector.addStrut(qA[c], qB[next], braceT, 0);
          collector.addStrut(qA[next], qB[c], braceT, 0);
        }
      }
    }
  }

  // === 2. Four Iconic Semicircular Sweeping Base Arches (N, S, E, W facades) ===
  const archBaseHalf = 1.4; // inner pier face span at ground
  const archApexY = 1.48;
  const archCenterY = 0.24;
  const archSteps = 18;
  const archOuterR = archBaseHalf;
  const archInnerR = archBaseHalf - 0.16;

  const archFaces: Array<(s: number, y: number, offsetOut: number) => THREE.Vector3> = [
    (s, y, o) => new THREE.Vector3(s, y, eiffelOuterHalfSpan(y / H_STRUCT) - o),
    (s, y, o) => new THREE.Vector3(s, y, -(eiffelOuterHalfSpan(y / H_STRUCT) - o)),
    (s, y, o) => new THREE.Vector3(eiffelOuterHalfSpan(y / H_STRUCT) - o, y, s),
    (s, y, o) => new THREE.Vector3(-(eiffelOuterHalfSpan(y / H_STRUCT) - o), y, s),
  ];

  for (const mapFace of archFaces) {
    for (const faceDepth of [0.04, 0.22]) {
      let prevOuter: THREE.Vector3 | null = null;
      let prevInner: THREE.Vector3 | null = null;
      for (let i = 0; i <= archSteps; i++) {
        const theta = Math.PI * (0.04 + (0.92 * i) / archSteps);
        const cx = Math.cos(theta);
        const sy = Math.sin(theta);
        const pOut = mapFace(cx * archOuterR, archCenterY + sy * (archApexY - archCenterY), faceDepth);
        const pIn = mapFace(cx * archInnerR, archCenterY + sy * (archApexY - archCenterY - 0.14), faceDepth);

        if (prevOuter && prevInner) {
          collector.addStrut(prevOuter, pOut, 0.03, faceDepth < 0.1 ? 3.5 : 0);
          collector.addStrut(prevInner, pIn, 0.026, 0);
          collector.addStrut(prevOuter, pIn, 0.017, 0);
          collector.addStrut(prevInner, pOut, 0.017, 0);
        }

        // Delicate radial spandrel posts up to the 1st-floor deck girder
        if (i > 1 && i < archSteps - 1 && i % 2 === 0 && faceDepth < 0.1) {
          const deckP = mapFace(cx * archOuterR, Y_DECK1 - 0.08, faceDepth);
          if (deckP.y - pOut.y > 0.08) {
            collector.addStrut(pOut, deckP, 0.018, 0);
          }
        }
        prevOuter = pOut;
        prevInner = pIn;
      }
    }
  }

  // === 3. Concave Upper Tapered Lattice Shaft (2nd Floor -> Summit) ===
  const shaftSteps = 18;
  const yShaftStart = Y_DECK2 + 0.18;
  const yShaftEnd = Y_SUMMIT_BASE;
  for (let i = 0; i < shaftSteps; i++) {
    const ya = yShaftStart + ((yShaftEnd - yShaftStart) * i) / shaftSteps;
    const yb = yShaftStart + ((yShaftEnd - yShaftStart) * (i + 1)) / shaftSteps;
    const ta = ya / H_STRUCT;
    const tb = yb / H_STRUCT;
    const rA = eiffelOuterHalfSpan(ta);
    const rB = eiffelOuterHalfSpan(tb);

    const cornersA = [
      new THREE.Vector3(rA, ya, rA),
      new THREE.Vector3(-rA, ya, rA),
      new THREE.Vector3(-rA, ya, -rA),
      new THREE.Vector3(rA, ya, -rA),
    ];
    const cornersB = [
      new THREE.Vector3(rB, yb, rB),
      new THREE.Vector3(-rB, yb, rB),
      new THREE.Vector3(-rB, yb, -rB),
      new THREE.Vector3(rB, yb, -rB),
    ];

    const chordT = 0.044 - (i / shaftSteps) * 0.018;
    const braceT = chordT * 0.56;

    for (let c = 0; c < 4; c++) {
      const next = (c + 1) % 4;
      collector.addStrut(cornersA[c], cornersB[c], chordT, 3.0);
      collector.addStrut(cornersA[c], cornersA[next], braceT * 1.18, 1.8);
      // Iconic dense upper shaft X-bracing
      collector.addStrut(cornersA[c], cornersB[next], braceT, 0);
      collector.addStrut(cornersA[next], cornersB[c], braceT, 0);

      // Subtle inner elevator core lattice column
      const coreR = rA * 0.44;
      const coreRb = rB * 0.44;
      const ca = new THREE.Vector3(Math.sign(cornersA[c].x) * coreR, ya, Math.sign(cornersA[c].z) * coreR);
      const cb = new THREE.Vector3(Math.sign(cornersB[c].x) * coreRb, yb, Math.sign(cornersB[c].z) * coreRb);
      collector.addStrut(ca, cb, braceT * 0.8, 0);
    }
  }

  // Build single-draw-call InstancedMesh for ALL steel girders & trusses!
  const beamGeo = new THREE.BoxGeometry(1, 1, 1);
  const latticeInstanced = new THREE.InstancedMesh(beamGeo, goldIronMat, collector.matrices.length);
  latticeInstanced.castShadow = !isSoftwareGl;
  latticeInstanced.receiveShadow = !isSoftwareGl;
  for (let i = 0; i < collector.matrices.length; i++) {
    latticeInstanced.setMatrixAt(i, collector.matrices[i]);
  }
  latticeInstanced.instanceMatrix.needsUpdate = true;
  root.add(latticeInstanced);
  disposables.push(beamGeo);

  // === 4. Four Grounded Granite & Bronze Masonry Pedestals ===
  const pierGroup = new THREE.Group();
  for (const [sx, sz] of quadrants) {
    const baseOuter = eiffelOuterHalfSpan(0);
    const thick = eiffelLegThickness(0);
    const center = baseOuter - thick * 0.5;
    const plinthLower = new THREE.Mesh(new THREE.BoxGeometry(thick + 0.34, 0.14, thick + 0.34), pierStoneMat);
    plinthLower.position.set(sx * center, 0.07, sz * center);
    plinthLower.receiveShadow = !isSoftwareGl;
    pierGroup.add(plinthLower);

    const plinthUpper = new THREE.Mesh(new THREE.BoxGeometry(thick + 0.18, 0.09, thick + 0.18), darkBronzeMat);
    plinthUpper.position.set(sx * center, 0.185, sz * center);
    pierGroup.add(plinthUpper);
    disposables.push(plinthLower.geometry, plinthUpper.geometry);
  }
  root.add(pierGroup);

  // === 5. Three Authentic Tiered Observation Decks / Balconies ===
  const addObservationDeck = (
    y: number,
    width: number,
    height: number,
    facadeTex: THREE.CanvasTexture,
    hasUpperMezzanine: boolean,
    lightRingCount: number
  ) => {
    const deckGroup = new THREE.Group();
    deckGroup.position.y = y;

    // Lower cantilevered flared soffit plate
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(width * 1.04, 0.08, width * 1.04), darkBronzeMat);
    soffit.position.y = -0.06;
    deckGroup.add(soffit);
    disposables.push(soffit.geometry);

    // Ornate glowing window pavilion gallery
    const facadeMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      emissiveMap: facadeTex,
      emissive: new THREE.Color(0xffc966),
      emissiveIntensity: 0.72,
      roughness: 0.25,
      metalness: 0.35,
    });
    warmWindowMats.push(facadeMat);
    disposables.push(facadeMat);

    const pavilion = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, height, width * 0.94), facadeMat);
    pavilion.position.y = height * 0.5 - 0.02;
    deckGroup.add(pavilion);
    disposables.push(pavilion.geometry);

    // Wide overhanging balcony promenade cornice + golden edge band
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(width * 1.12, 0.07, width * 1.12), goldIronMat);
    balcony.position.y = height + 0.01;
    deckGroup.add(balcony);
    disposables.push(balcony.geometry);

    // Crisp outer balcony balustrade railing ring
    const railH = 0.095;
    const rHalf = width * 0.55;
    const railTop = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(rHalf * 2, railH, rHalf * 2)),
      new THREE.LineBasicMaterial({ color: 0xf4cf7a, transparent: true, opacity: 0.85 })
    );
    railTop.position.y = height + 0.045 + railH * 0.5;
    deckGroup.add(railTop);
    disposables.push(railTop.geometry, railTop.material as THREE.Material);

    // Optional stepped upper mezzanine (2nd floor authentic Eiffel silhouette)
    if (hasUpperMezzanine) {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, height * 0.72, width * 0.78), facadeMat);
      upper.position.y = height + height * 0.36 + 0.04;
      deckGroup.add(upper);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.06, width * 0.88), goldIronMat);
      cap.position.y = height + height * 0.72 + 0.06;
      deckGroup.add(cap);
      disposables.push(upper.geometry, cap.geometry);
    }

    // Perimeter fairy lights gleaming tightly along deck cornice
    for (let i = 0; i < lightRingCount; i++) {
      const frac = i / lightRingCount;
      const side = Math.floor(frac * 4);
      const s = (frac * 4 - side) * 2 - 1;
      const p = width * 0.555;
      const lx = side === 0 ? s * p : side === 1 ? p : side === 2 ? -s * p : -p;
      const lz = side === 0 ? p : side === 1 ? -s * p : side === 2 ? -p : s * p;
      collector.pushLight(lx, y + height + 0.02, lz, 1.35, true);
      collector.pushLight(lx * 0.94, y - 0.06, lz * 0.94, 1.15, false);
    }

    root.add(deckGroup);
  };

  addObservationDeck(Y_DECK1, 2.28, 0.22, deck1FacadeTex, false, 64);
  addObservationDeck(Y_DECK2, 1.36, 0.19, deck2FacadeTex, true, 48);

  // === 6. Summit / 3rd Floor Observation Deck, Dome & Rotating Beacon Housing ===
  const summitGroup = new THREE.Group();
  summitGroup.position.y = Y_SUMMIT_BASE;

  const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 0.22, 8), darkBronzeMat);
  flare.position.y = 0.06;
  flare.rotation.y = Math.PI / 8;
  summitGroup.add(flare);

  const summitGallery = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 12), goldIronMat);
  summitGallery.position.y = 0.18;
  summitGroup.add(summitGallery);

  const summitGlassMat = new THREE.MeshStandardMaterial({
    map: summitFacadeTex,
    emissiveMap: summitFacadeTex,
    emissive: new THREE.Color(0xffd782),
    emissiveIntensity: 0.92,
    roughness: 0.18,
    metalness: 0.25,
  });
  warmWindowMats.push(summitGlassMat);

  const summitPavilion = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.28, 12), summitGlassMat);
  summitPavilion.position.y = 0.34;
  summitGroup.add(summitPavilion);

  const summitBalconyUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 12), goldIronMat);
  summitBalconyUpper.position.y = 0.48;
  summitGroup.add(summitBalconyUpper);

  const cupola = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    goldIronMat
  );
  cupola.position.y = 0.5;
  summitGroup.add(cupola);

  disposables.push(
    flare.geometry,
    summitGallery.geometry,
    summitPavilion.geometry,
    summitGlassMat,
    summitBalconyUpper.geometry,
    cupola.geometry
  );
  root.add(summitGroup);

  // Add summit gallery sparkle ring
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    collector.pushLight(Math.cos(a) * 0.47, Y_SUMMIT_BASE + 0.19, Math.sin(a) * 0.47, 1.5, true);
    collector.pushLight(Math.cos(a) * 0.37, Y_SUMMIT_BASE + 0.49, Math.sin(a) * 0.37, 1.4, true);
  }

  // Rotating Summit Beacon Turret (volumetric golden searchlight beams attach inside eiffelTowerScene)
  const beaconPivot = new THREE.Group();
  beaconPivot.position.y = Y_SUMMIT_TOP - 0.08;
  const beaconBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), beaconBulbMat);
  beaconPivot.add(beaconBulb);
  const beaconSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfff0be,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  beaconSprite.scale.set(1.25, 1.25, 1);
  beaconPivot.add(beaconSprite);
  root.add(beaconPivot);
  disposables.push(beaconBulb.geometry, beaconBulbMat, beaconSprite.material);

  // === 7. Tall Slender Broadcast Spire ===
  const spireGroup = new THREE.Group();
  const mastLower = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.125, 0.78, 8), goldIronMat);
  mastLower.position.y = Y_SUMMIT_TOP + 0.36;
  const mastUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.048, 1.05, 8), goldIronMat);
  mastUpper.position.y = Y_SUMMIT_TOP + 1.18;
  spireGroup.add(mastLower, mastUpper);
  disposables.push(mastLower.geometry, mastUpper.geometry);

  // Authentic antenna cross collars & miniature radar rings along the spire
  [0.24, 0.56, 0.92, 1.26].forEach((offsetY, idx) => {
    const r = 0.13 - idx * 0.024;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(r, 0.009, 6, 16), goldIronMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = Y_SUMMIT_TOP + offsetY;
    spireGroup.add(collar);
    disposables.push(collar.geometry);
    collector.pushLight(0, Y_SUMMIT_TOP + offsetY, r, 1.25, true);
    collector.pushLight(0, Y_SUMMIT_TOP + offsetY, -r, 1.25, true);
  });

  // Glowing summit spire tip beacon
  const tipLight = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe096,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tipLight.position.y = Y_SPIRE_TIP;
  tipLight.scale.set(0.55, 0.55, 1);
  spireGroup.add(tipLight);
  disposables.push(tipLight.material);
  root.add(spireGroup);

  // === 8. Thousands of Twinkling Champagne-Sparkle LED Fairy Lights (Custom GLSL Shader!) ===
  // Add an extra fine dust of champagne lights tucked tightly along every leg/shaft face
  const extraCount = 1200;
  for (let i = 0; i < extraCount; i++) {
    const t = Math.pow(Math.random(), 1.18); // slightly denser on lower grand legs & arches
    const y = 0.22 + t * (Y_SUMMIT_BASE - 0.22);
    const outer = eiffelOuterHalfSpan(t);
    const thick = eiffelLegThickness(t);
    const face = Math.floor(Math.random() * 4);
    const spread = Math.random();

    if (y < Y_DECK2) {
      // Cluster tightly onto the 4 curved lattice legs (never floating in empty center arch!)
      const sx = Math.random() > 0.5 ? 1 : -1;
      const sz = Math.random() > 0.5 ? 1 : -1;
      const lx = sx * (outer - spread * thick * 0.92);
      const lz = sz * (outer - Math.random() * thick * 0.92);
      collector.pushLight(lx, y, lz, 0.72 + Math.random() * 0.78);
    } else {
      // Cluster tightly onto the 4 faces of the tapered upper iron lattice shaft
      const u = (spread * 2 - 1) * outer;
      const lx = face === 0 ? u : face === 1 ? outer : face === 2 ? -u : -outer;
      const lz = face === 0 ? outer : face === 1 ? -u : face === 2 ? -outer : u;
      collector.pushLight(lx, y, lz, 0.68 + Math.random() * 0.85);
    }
  }

  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.Float32BufferAttribute(collector.lightPositions, 3));
  sparkleGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(collector.lightPhases, 1));
  sparkleGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(collector.lightSizes, 1));
  sparkleGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(collector.lightColors, 3));

  const sparkleUniforms = {
    uTime: { value: 0 },
    uSparkleIntensity: { value: 1.0 },
  };

  const sparkleMat = new THREE.ShaderMaterial({
    uniforms: sparkleUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uSparkleIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        // Authentic Paris night illumination + crisp hourly champagne-sparkle LED strobes
        float waveA = sin(uTime * 4.8 + aPhase * 6.13);
        float waveB = sin(uTime * 8.9 + aPhase * 11.7);
        float strobe = smoothstep(0.72, 0.995, waveA * 0.55 + waveB * 0.55);
        float warmBase = 0.26 + 0.1 * sin(uTime * 1.4 + aPhase);
        vTwinkle = mix(warmBase, warmBase + strobe * 1.42, uSparkleIntensity);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (aSize * (1.85 + strobe * uSparkleIntensity * 4.1)) * (25.0 / max(-mvPosition.z, 1.0));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        // Soft bright LED core + subtle diamond cross glint
        float core = exp(-d * d * 24.0);
        float halo = smoothstep(0.5, 0.0, d) * 0.35;
        float crossGlint = exp(-abs(uv.x) * 18.0) * exp(-abs(uv.y) * 5.0) * 0.25 +
                           exp(-abs(uv.y) * 18.0) * exp(-abs(uv.x) * 5.0) * 0.25;
        float alpha = (core + halo + crossGlint) * vTwinkle;
        gl_FragColor = vec4(vColor * (1.0 + core * 0.65), min(alpha, 1.0));
      }
    `,
  });

  const sparklePoints = new THREE.Points(sparkleGeo, sparkleMat);
  sparklePoints.frustumCulled = false;
  root.add(sparklePoints);
  disposables.push(sparkleGeo, sparkleMat);

  // Invisible generous hit proxy around summit/upper tower so tapping the summit is effortless
  const summitHitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.72, 2.5, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  summitHitProxy.position.y = Y_SUMMIT_TOP + 0.15;
  root.add(summitHitProxy);
  disposables.push(summitHitProxy.geometry, summitHitProxy.material as THREE.Material);

  return {
    root,
    sparkleUniforms,
    beaconPivot,
    beaconSprite,
    beaconBulbMat,
    warmWindowMats,
    summitHitProxy,
    structuralHeight: H_STRUCT,
    summitDeckY: Y_SUMMIT_BASE + 0.24,
    spireTipY: Y_SPIRE_TIP,
    dispose: () => {
      for (const item of disposables) item.dispose();
    },
  };
}

/**
 * Builds a realistic billowing multi-panel golden silk parachute with 12 delicate taut rigging lines
 * designed to suspend the luxury obsidian-and-gold gift cube down from the Eiffel Tower summit.
 */
export function buildGoldenSilkParachuteRig(): ParachuteRig {
  const root = new THREE.Group();
  const canopyGroup = new THREE.Group();
  canopyGroup.position.y = 1.98; // suspended majestically above the gift box
  root.add(canopyGroup);

  // Procedural scalloped, billowing multi-gore parachute dome BufferGeometry
  const radSegs = 36; // 12 gores × 3 segments
  const ringSegs = 12;
  const radius = 1.06;
  const height = 0.6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= ringSegs; r++) {
    const v = r / ringSegs; // 0 apex -> 1 skirt edge
    const phi = v * (Math.PI * 0.56);
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);

    for (let s = 0; s <= radSegs; s++) {
      const u = s / radSegs;
      const theta = u * Math.PI * 2;
      // Billowing 12-gore pillowed silk ripple!
      const goreWave = Math.abs(Math.sin(theta * 6));
      const billow = 1 + goreWave * 0.095 * sinP;
      const scallop = v * v * Math.sin(theta * 6) * 0.032;

      const x = Math.cos(theta) * radius * sinP * billow;
      const z = Math.sin(theta) * radius * sinP * billow;
      const y = (cosP - 0.1) * height + scallop;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < ringSegs; r++) {
    for (let s = 0; s < radSegs; s++) {
      const a = r * (radSegs + 1) + s;
      const b = a + radSegs + 1;
      indices.push(a, b, a + 1);
      indices.push(b, b + 1, a + 1);
    }
  }

  const canopyGeo = new THREE.BufferGeometry();
  canopyGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  canopyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  canopyGeo.setIndex(indices);
  canopyGeo.computeVertexNormals();

  // Warm luminous champagne-gold silk material with subtle satin sheen
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4cf76,
    emissive: 0x6e470c,
    emissiveIntensity: 0.32,
    roughness: 0.34,
    metalness: 0.42,
    sheen: 0.9,
    sheenRoughness: 0.25,
    sheenColor: new THREE.Color(0xfff4cf),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.96,
  });

  const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat);
  canopyGroup.add(canopyMesh);

  // Subtle decorative champagne gold seam cords on the canopy rim
  const rimPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    const theta = (i / 48) * Math.PI * 2;
    const scallop = Math.sin(theta * 6) * 0.032;
    const rOuter = radius * Math.sin(Math.PI * 0.56) * (1 + Math.abs(Math.sin(theta * 6)) * 0.095);
    rimPts.push(new THREE.Vector3(Math.cos(theta) * rOuter, -0.09 * height + scallop, Math.sin(theta) * rOuter));
  }
  const rimGeo = new THREE.BufferGeometry().setFromPoints(rimPts);
  const rimMat = new THREE.LineBasicMaterial({ color: 0xfff0c2, transparent: true, opacity: 0.85 });
  canopyGroup.add(new THREE.Line(rimGeo, rimMat));

  // 12 delicate taut suspension rigging lines meeting cleanly at the harness ring above the gift box
  const lineVerts: number[] = [];
  const harnessY = 0.64;
  const skirtBaseY = 1.98 - 0.09 * height;
  for (let i = 0; i < 12; i++) {
    const theta = (i / 12) * Math.PI * 2;
    const rEdge = radius * Math.sin(Math.PI * 0.56);
    lineVerts.push(Math.cos(theta) * rEdge, skirtBaseY, Math.sin(theta) * rEdge);
    lineVerts.push(0, harnessY, 0);
  }
  const linesGeo = new THREE.BufferGeometry();
  linesGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
  const linesMat = new THREE.LineBasicMaterial({ color: 0xfff0c2, transparent: true, opacity: 0.88 });
  const lines = new THREE.LineSegments(linesGeo, linesMat);
  root.add(lines);

  // Brass swivel ring right above the gift bow
  const swivel = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.011, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf5d482, metalness: 0.9, roughness: 0.2 })
  );
  swivel.position.y = harnessY;
  root.add(swivel);

  const attachAnchor = new THREE.Group();
  root.add(attachAnchor);

  return { root, canopyGroup, canopyMat, linesMat, attachAnchor };
}
