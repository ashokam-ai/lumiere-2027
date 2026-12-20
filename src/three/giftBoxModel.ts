import * as THREE from 'three';

export interface RoyalGiftBoxRig {
  root: THREE.Group;
  lidPivot: THREE.Group;
  ribbonGroup: THREE.Group;
  innerGlowMesh: THREE.Mesh;
  hitProxy: THREE.Mesh;
}

/**
 * Builds a composite multi-part shiny 3D gift box with hinged lid (pivoted at rear edge),
 * satin ribbon crossbars, 4-loop sculptural bow, and glowing golden treasure core inside.
 * Bottom sits cleanly flush at y = 0.
 */
export function buildCompositeGiftBox(
  boxColorHex: number,
  ribbonColorHex: string,
  scale = 1
): RoyalGiftBoxRig {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const w = 0.72;
  const h = 0.56;
  const d = 0.72;
  const lidH = 0.15;

  const boxMat = new THREE.MeshPhysicalMaterial({
    color: boxColorHex,
    roughness: 0.34,
    metalness: 0.45,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.22,
  });

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(ribbonColorHex),
    roughness: 0.22,
    metalness: 0.84,
    emissive: new THREE.Color(ribbonColorHex),
    emissiveIntensity: 0.18,
  });

  // 1. Primary box body (bottom at y = 0)
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  // Subtle gold base molding rim
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.03, 0.05, d + 0.03),
    ribbonMat
  );
  trim.position.y = 0.025;
  root.add(trim);

  // Body cross ribbons
  const ribX = new THREE.Mesh(new THREE.BoxGeometry(w + 0.025, h + 0.005, 0.11), ribbonMat);
  ribX.position.y = h / 2;
  const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.11, h + 0.005, d + 0.025), ribbonMat);
  ribZ.position.y = h / 2;
  root.add(ribX, ribZ);

  // Faceted golden diamond treasure core seated inside box
  const innerGlowMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe494,
    emissive: 0xd99b22,
    emissiveIntensity: 0.72,
    roughness: 0.06,
    metalness: 0.55,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.0,
  });
  const innerGlowMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), innerGlowMat);
  innerGlowMesh.scale.set(0.95, 1.32, 0.95);
  innerGlowMesh.position.y = h * 0.72;
  root.add(innerGlowMesh);

  // 2. Hinged Lid Group pivoted at back edge (z = -d/2) so it physically flips open in 3D!
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, h, -d / 2);
  root.add(lidPivot);

  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, lidH, d + 0.06), boxMat);
  lidMesh.position.set(0, lidH / 2, d / 2);
  lidMesh.castShadow = true;
  lidPivot.add(lidMesh);

  // Lid ribbon cross
  const ribbonGroup = new THREE.Group();
  ribbonGroup.position.set(0, lidH, d / 2);
  lidPivot.add(ribbonGroup);

  const lidRibX = new THREE.Mesh(new THREE.BoxGeometry(w + 0.085, 0.03, 0.12), ribbonMat);
  const lidRibZ = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, d + 0.085), ribbonMat);
  ribbonGroup.add(lidRibX, lidRibZ);

  // 4-loop satin bow on lid top
  const loopGeo = new THREE.TorusGeometry(0.12, 0.032, 10, 20);
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    loop.position.set(Math.cos(angle) * 0.11, 0.09, Math.sin(angle) * 0.11);
    loop.rotation.y = -angle;
    loop.rotation.x = 0.45;
    loop.scale.set(1.15, 0.78, 1);
    ribbonGroup.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), ribbonMat);
  knot.position.y = 0.065;
  ribbonGroup.add(knot);

  // Invisible simplified proxy for crisp reliable raycasting
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.25, h + lidH + 0.35, d + 0.25),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = (h + lidH) / 2;
  root.add(hitProxy);

  return { root, lidPivot, ribbonGroup, innerGlowMesh, hitProxy };
}
