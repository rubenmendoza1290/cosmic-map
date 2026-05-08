import * as THREE from 'three';

export function createFlyTo({ camera, controls }) {
  let active = null;

  function fly(targetXYZ, distMpc = 50, durMs = 1500) {
    const target = new THREE.Vector3(...targetXYZ);
    const dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
    if (dir.lengthSq() < 1e-6) dir.set(1, 1, 1).normalize();
    const finalCamPos = new THREE.Vector3().copy(target).addScaledVector(dir, distMpc);
    active = {
      startCam: camera.position.clone(),
      startTarget: controls.target.clone(),
      endCam: finalCamPos,
      endTarget: target,
      t0: performance.now(),
      dur: durMs,
    };
  }

  function tick() {
    if (!active) return;
    const t = Math.min(1, (performance.now() - active.t0) / active.dur);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(active.startCam, active.endCam, ease);
    controls.target.lerpVectors(active.startTarget, active.endTarget, ease);
    if (t >= 1) active = null;
  }

  return { fly, tick };
}
