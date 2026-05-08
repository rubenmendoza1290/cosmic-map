import * as THREE from 'three';

const STRIDE = 5;

function findSphereMembers(structure, catalogs) {
  const [cx, cy, cz] = structure.center_mpc;
  const r2 = structure.radius_mpc * structure.radius_mpc;
  const out = [];
  for (const cat of catalogs) {
    for (let i = 0; i < cat.count; i++) {
      const o = i * STRIDE;
      const dx = cat.data[o] - cx;
      const dy = cat.data[o + 1] - cy;
      const dz = cat.data[o + 2] - cz;
      if (dx * dx + dy * dy + dz * dz <= r2) {
        out.push(cat.data[o], cat.data[o + 1], cat.data[o + 2]);
      }
    }
  }
  return out;
}

function findEllipsoidMembers(structure, catalogs) {
  const [cx, cy, cz] = structure.center_mpc;
  const [a, b, c] = structure.semi_axes_mpc;
  const rot = structure.rotation_deg ?? [0, 0, 0];
  const euler = new THREE.Euler(
    THREE.MathUtils.degToRad(rot[0]),
    THREE.MathUtils.degToRad(rot[1]),
    THREE.MathUtils.degToRad(rot[2]),
  );
  const invRot = new THREE.Matrix4().makeRotationFromEuler(euler).invert();
  const v = new THREE.Vector3();
  const out = [];
  for (const cat of catalogs) {
    for (let i = 0; i < cat.count; i++) {
      const o = i * STRIDE;
      v.set(cat.data[o] - cx, cat.data[o + 1] - cy, cat.data[o + 2] - cz);
      v.applyMatrix4(invRot);
      const fx = v.x / a;
      const fy = v.y / b;
      const fz = v.z / c;
      if (fx * fx + fy * fy + fz * fz <= 1) {
        out.push(cat.data[o], cat.data[o + 1], cat.data[o + 2]);
      }
    }
  }
  return out;
}

export function createHighlighter({ scene, twomrs, cf4 }) {
  const catalogs = [twomrs, cf4].filter((c) => c && c.count);
  let currentId = null;
  let mesh = null;

  function dispose() {
    if (mesh) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh = null;
    }
  }

  function clear() {
    dispose();
    currentId = null;
  }

  function setStructure(structure) {
    if (!structure || structure.id === currentId) {
      clear();
      return null;
    }
    dispose();

    let positions;
    if (structure.shape === 'sphere') {
      positions = findSphereMembers(structure, catalogs);
    } else if (structure.shape === 'ellipsoid') {
      positions = findEllipsoidMembers(structure, catalogs);
    } else {
      currentId = null;
      return 0;
    }

    const count = positions.length / 3;
    if (count === 0) {
      currentId = structure.id;
      return 0;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));

    const mat = new THREE.PointsMaterial({
      color: 0x6a1b9a,
      size: 3.5,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      depthTest: true,
    });

    mesh = new THREE.Points(geom, mat);
    mesh.name = 'highlight';
    mesh.renderOrder = 10;
    scene.add(mesh);
    currentId = structure.id;
    return count;
  }

  return { setStructure, clear, currentId: () => currentId };
}
