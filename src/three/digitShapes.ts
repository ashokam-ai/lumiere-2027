import * as THREE from 'three';

/**
 * Builds crisp, beveled extruded 3D metallic digit geometry for '2', '0', and '7'
 * without relying on external font JSON downloads.
 */
export function createExtrudedDigitMesh(
  digit: '2' | '0' | '7',
  material: THREE.Material,
  height = 0.72
): THREE.Mesh {
  const s = height;
  const shape = new THREE.Shape();

  if (digit === '0') {
    // Rounded royal oval with inner cutout
    const rx = s * 0.34;
    const ry = s * 0.5;
    shape.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path();
    hole.absellipse(0, 0, rx * 0.54, ry * 0.64, 0, Math.PI * 2, true, 0);
    shape.holes.push(hole);
  } else if (digit === '7') {
    const w = s * 0.58;
    const h = s;
    const t = s * 0.145;
    shape.moveTo(-w * 0.5, h * 0.5);
    shape.lineTo(w * 0.5, h * 0.5);
    shape.lineTo(w * 0.5, h * 0.5 - t);
    shape.lineTo(w * 0.04, -h * 0.5);
    shape.lineTo(-w * 0.22, -h * 0.5);
    shape.lineTo(w * 0.26, h * 0.5 - t);
    shape.lineTo(-w * 0.5, h * 0.5 - t);
    shape.closePath();
  } else {
    // Sculpted bold serif-inspired '2'
    const w = s * 0.58;
    const h = s;
    const t = s * 0.145;
    shape.moveTo(-w * 0.48, h * 0.25);
    shape.bezierCurveTo(-w * 0.48, h * 0.56, w * 0.48, h * 0.58, w * 0.48, h * 0.22);
    shape.bezierCurveTo(w * 0.48, h * 0.04, w * 0.22, -h * 0.12, -w * 0.12, -h * 0.34);
    shape.lineTo(w * 0.48, -h * 0.34);
    shape.lineTo(w * 0.48, -h * 0.5);
    shape.lineTo(-w * 0.48, -h * 0.5);
    shape.lineTo(-w * 0.48, -h * 0.34);
    shape.bezierCurveTo(-w * 0.1, -h * 0.08, w * 0.22, h * 0.06, w * 0.22, h * 0.22);
    shape.bezierCurveTo(w * 0.22, h * 0.38, -w * 0.2, h * 0.38, -w * 0.2, h * 0.18);
    shape.lineTo(-w * 0.2, h * 0.18 + t * 0.05);
    shape.lineTo(-w * 0.48, h * 0.25);
    shape.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: s * 0.18,
    bevelEnabled: true,
    bevelThickness: s * 0.036,
    bevelSize: s * 0.025,
    bevelSegments: 3,
    curveSegments: 20,
  });
  geo.center();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
