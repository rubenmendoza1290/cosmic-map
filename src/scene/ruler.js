import * as THREE from 'three';

export function createRuler({ scene, renderer, picker, hud, twomrs, cf4 }) {
  const group = new THREE.Group();
  group.name = 'ruler';
  scene.add(group);

  let armed = false;
  let pts = [];

  function clear() {
    while (group.children.length) {
      const c = group.children.pop();
      c.geometry.dispose();
      c.material.dispose();
    }
    pts = [];
    hud.setRulerReadout('');
  }

  function pickToWorld(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    const hit = picker.pick(ndcX, ndcY);
    if (!hit) return null;
    const cat = hit.layer === '2mrs' ? twomrs : cf4;
    const o = hit.index * 5;
    return new THREE.Vector3(cat.data[o], cat.data[o + 1], cat.data[o + 2]);
  }

  function onClick(e) {
    if (!armed) return;
    const p = pickToWorld(e);
    if (!p) return;
    pts.push(p);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.6, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xffeb3b }),
    );
    dot.position.copy(p);
    group.add(dot);

    if (pts.length === 2) {
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geom, new THREE.LineBasicMaterial({ color: 0xffeb3b }));
      group.add(line);
      const d = pts[0].distanceTo(pts[1]);
      hud.setRulerReadout(`${d.toFixed(2)} Mpc (${(d * 3.262).toFixed(1)} Mly)`);
      armed = false;
      const btn = document.getElementById('ruler-toggle');
      if (btn) btn.textContent = 'Ruler: off';
    }
  }

  function toggle() {
    armed = !armed;
    if (armed) clear();
    const btn = document.getElementById('ruler-toggle');
    if (btn) btn.textContent = `Ruler: ${armed ? 'click two galaxies' : 'off'}`;
  }

  renderer.domElement.addEventListener('click', onClick);
  return { toggle, clear };
}
