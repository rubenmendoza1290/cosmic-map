import * as THREE from 'three';

export function createFilamentMesh({ data, count }) {
  const positions = new Float32Array(count * 6);
  positions.set(data);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.LineBasicMaterial({
    color: 0x88aaff,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });

  const lines = new THREE.LineSegments(geom, mat);
  lines.name = 'filaments';
  return lines;
}
