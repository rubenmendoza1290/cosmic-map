import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

function makeLabel(text, color, onClick) {
  const div = document.createElement('div');
  div.className = 'label label-structure';
  div.textContent = text;
  if (color) div.style.borderColor = color;
  if (onClick) {
    div.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
  }
  return { obj: new CSS2DObject(div), div };
}

export async function loadStructures(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`fetch ${url}: ${r.status}`);
  return r.json();
}

export function createStructuresGroup(spec, onLabelClick = null) {
  const group = new THREE.Group();
  group.name = 'structures';
  const meshes = {};
  const labelDivs = {};

  for (const s of spec.structures) {
    if (s.id === 'milky_way') continue;
    let mesh;
    const color = new THREE.Color(s.color);
    const opacity = s.wireframe ? 0.4 : 0.12;
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      wireframe: !!s.wireframe,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    if (s.shape === 'sphere') {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(s.radius_mpc, 32, 16), mat);
    } else if (s.shape === 'ellipsoid') {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
      mesh.scale.set(...s.semi_axes_mpc);
      if (s.rotation_deg) {
        mesh.rotation.set(
          THREE.MathUtils.degToRad(s.rotation_deg[0]),
          THREE.MathUtils.degToRad(s.rotation_deg[1]),
          THREE.MathUtils.degToRad(s.rotation_deg[2]),
        );
      }
    } else {
      continue;
    }

    mesh.position.set(...s.center_mpc);
    mesh.name = s.id;
    mesh.userData = s;

    const { obj: label, div: labelDiv } = makeLabel(
      s.name,
      s.color,
      onLabelClick ? () => onLabelClick(s) : null,
    );
    label.position.set(0, 0, 0);
    mesh.add(label);
    labelDivs[s.id] = labelDiv;

    group.add(mesh);
    meshes[s.id] = mesh;
  }

  return { group, meshes, labelDivs };
}
