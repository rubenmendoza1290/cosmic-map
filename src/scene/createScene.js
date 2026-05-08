import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

function makeLabel(text, className = 'label') {
  const div = document.createElement('div');
  div.className = className;
  div.textContent = text;
  return new CSS2DObject(div);
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.domElement.style.position = 'absolute';
  labelRenderer.domElement.style.inset = '0';
  labelRenderer.domElement.style.pointerEvents = 'none';
  labelRenderer.domElement.style.zIndex = '0';
  document.body.insertBefore(labelRenderer.domElement, document.getElementById('hud'));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000004);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.01, 1e9);
  camera.position.set(150, 150, 150);
  camera.lookAt(0, 0, 0);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 0.5;
  controls.maxDistance = 1e8;
  controls.target.set(0, 0, 0);

  const axes = new THREE.AxesHelper(50);
  scene.add(axes);

  const sgxLabel = makeLabel('SGX', 'label label-axis label-sgx');
  sgxLabel.position.set(52, 0, 0);
  scene.add(sgxLabel);
  const sgyLabel = makeLabel('SGY', 'label label-axis label-sgy');
  sgyLabel.position.set(0, 52, 0);
  scene.add(sgyLabel);
  const sgzLabel = makeLabel('SGZ', 'label label-axis label-sgz');
  sgzLabel.position.set(0, 0, 52);
  scene.add(sgzLabel);

  const milkyWay = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  milkyWay.name = 'milky_way';
  scene.add(milkyWay);

  const mwLabel = makeLabel('Milky Way', 'label label-mw');
  mwLabel.position.set(0, 1.5, 0);
  milkyWay.add(mwLabel);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { renderer, labelRenderer, scene, camera, controls };
}
