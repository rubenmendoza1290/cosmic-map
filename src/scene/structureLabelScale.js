import * as THREE from 'three';

/**
 * Per-frame: keep each structure label's font fixed at the CSS-defined size
 * (10px), but fade opacity in/out based on the structure's projected
 * screen-space radius so small structures only emerge as you zoom in.
 *
 *   pxR < 3        -> hidden
 *   3 <= pxR < 8   -> opacity ramps 0 -> 1
 *   pxR >= 8       -> opacity 1
 */
export function createStructureLabelScaler(spec, labelDivs) {
  const tmp = new THREE.Vector3();
  let cleared = false;

  return function update(camera, renderer) {
    if (!cleared) {
      for (const div of Object.values(labelDivs)) div.style.fontSize = '';
      cleared = true;
    }

    const fovTanH = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const halfHeight = renderer.domElement.clientHeight / 2;
    if (halfHeight <= 0) return;

    for (const s of spec.structures) {
      const div = labelDivs[s.id];
      if (!div) continue;

      const worldR = s.shape === 'sphere'
        ? (s.radius_mpc ?? 1)
        : Math.max(...(s.semi_axes_mpc ?? [s.radius_mpc ?? 1]));

      tmp.fromArray(s.center_mpc);
      const dist = camera.position.distanceTo(tmp);
      if (!Number.isFinite(dist) || dist < 1e-6) continue;

      const pxR = (worldR / dist) * (halfHeight / fovTanH);

      if (pxR < 3) {
        if (div.style.display !== 'none') div.style.display = 'none';
        continue;
      }

      if (div.style.display === 'none') div.style.display = '';
      const opacity = pxR < 8 ? (pxR - 3) / 5 : 1;
      div.style.opacity = String(opacity);
    }
  };
}
