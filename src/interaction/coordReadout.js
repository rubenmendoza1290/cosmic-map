import * as THREE from 'three';

export function attachCoordReadout({ renderer, camera, hud }) {
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hitPoint = new THREE.Vector3();

  renderer.domElement.addEventListener('mousemove', (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(ground, hitPoint)) {
      hud.setCoordReadout([hitPoint.x, hitPoint.y, hitPoint.z]);
    } else {
      hud.setCoordReadout(null);
    }
  });
}
