import * as THREE from 'three';
import { viridis } from '../util/viridis.js';
import { COLOR_MODES, SIZE_MODES } from '../data/colorRamp.js';

/**
 * Build a Points mesh from a packed [SGX, SGY, SGZ, K_or_M, z] catalog.
 * stride must be 5.
 */
export function createGalaxyPoints({ data, count }, opts = {}) {
  const stride = 5;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const ids = new Float32Array(count);

  const zMin = opts.zMin ?? 0.0001;
  const zMax = opts.zMax ?? 0.1;
  const logMin = Math.log10(zMin);
  const logMax = Math.log10(zMax);

  for (let i = 0; i < count; i++) {
    const o = i * stride;
    positions[i * 3 + 0] = data[o + 0];
    positions[i * 3 + 1] = data[o + 1];
    positions[i * 3 + 2] = data[o + 2];

    const z = Math.max(data[o + 4], 1e-5);
    const t = (Math.log10(z) - logMin) / (logMax - logMin);
    const [r, g, b] = viridis(t);
    colors[i * 3 + 0] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;

    ids[i] = i;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('galaxyId', new THREE.BufferAttribute(ids, 1));

  const mat = new THREE.PointsMaterial({
    size: opts.size ?? 1.5,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: opts.opacity ?? 0.9,
  });

  const points = new THREE.Points(geom, mat);
  points.name = opts.name ?? 'galaxies';
  points.userData.catalogStride = stride;
  return points;
}

export function recolorPoints(points, catalog, colorMode, opts = {}) {
  const fn = COLOR_MODES[colorMode]?.fn ?? COLOR_MODES.redshift.fn;
  const colors = points.geometry.getAttribute('color').array;
  const stride = 5;
  const o2 = {
    logMin: Math.log10(opts.zMin ?? 0.0001),
    logMax: Math.log10(opts.zMax ?? 0.1),
    structureColors: opts.structureColors ?? {},
  };
  for (let i = 0; i < catalog.count; i++) {
    const k = i * stride;
    const galaxy = {
      sgx: catalog.data[k],
      sgy: catalog.data[k + 1],
      sgz: catalog.data[k + 2],
      absMag: catalog.data[k + 3],
      z: catalog.data[k + 4],
      structureId: null,
    };
    const [r, g, b] = fn(galaxy, o2);
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  points.geometry.getAttribute('color').needsUpdate = true;
}

export function resizePoints(points, sizeMode) {
  const fn = SIZE_MODES[sizeMode]?.fn ?? SIZE_MODES.constant.fn;
  if (sizeMode === 'constant') {
    points.material.size = 1.5;
  } else {
    points.material.size = fn({ absMag: -20 });
  }
  points.material.needsUpdate = true;
}
