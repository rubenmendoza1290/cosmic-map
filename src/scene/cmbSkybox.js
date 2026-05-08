import * as THREE from 'three';

const CMB_RADIUS_MPC = 14000;

export function createCmbSkybox(textureUrl) {
  const tex = new THREE.TextureLoader().load(textureUrl);
  tex.colorSpace = THREE.SRGBColorSpace;

  const geom = new THREE.SphereGeometry(CMB_RADIUS_MPC, 64, 32);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    side: THREE.BackSide,
    depthWrite: false,
    transparent: true,
    opacity: 0.85,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = 'cmb_skybox';
  mesh.renderOrder = -1;
  return mesh;
}
