import * as THREE from 'three';

const PICK_VERT = `
attribute float galaxyId;
varying float vId;
void main() {
  vId = galaxyId;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = max(2.0, 8.0 / -mv.z * 50.0);
  gl_Position = projectionMatrix * mv;
}`;

const PICK_FRAG = `
precision highp float;
varying float vId;
uniform float catalogBase;
void main() {
  float id = vId + catalogBase + 1.0;
  float r = mod(id, 256.0);
  float g = mod(floor(id / 256.0), 256.0);
  float b = mod(floor(id / 65536.0), 256.0);
  gl_FragColor = vec4(r/255.0, g/255.0, b/255.0, 1.0);
}`;

export function createPicker({ renderer, camera, layers }) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType });
  const pickScene = new THREE.Scene();
  pickScene.background = new THREE.Color(0x000000);

  const layerInfo = {};
  for (const [name, { points, base, count }] of Object.entries(layers)) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: PICK_VERT,
      fragmentShader: PICK_FRAG,
      uniforms: { catalogBase: { value: base } },
    });
    const p = new THREE.Points(points.geometry, mat);
    p.userData.layer = name;
    p.userData.base = base;
    pickScene.add(p);
    layerInfo[name] = { base, count };
  }

  const pixel = new Uint8Array(4);

  function pick(ndcX, ndcY) {
    const w = renderer.domElement.width;
    const h = renderer.domElement.height;
    target.setSize(w, h);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(pickScene, camera);

    const px = Math.floor((ndcX + 1) * 0.5 * w);
    const py = Math.floor((ndcY + 1) * 0.5 * h);
    renderer.readRenderTargetPixels(target, px, py, 1, 1, pixel);
    renderer.setRenderTarget(null);

    const id = pixel[0] + pixel[1] * 256 + pixel[2] * 65536 - 1;
    if (id < 0) return null;

    for (const [name, { base, count }] of Object.entries(layerInfo)) {
      if (id >= base && id < base + count) {
        return { layer: name, index: id - base };
      }
    }
    return null;
  }

  return { pick, pickScene };
}
