import { createScene } from './scene/createScene.js';
import { loadCatalogBinary } from './data/loader.js';
import { createGalaxyPoints, recolorPoints, resizePoints } from './scene/galaxies.js';
import { createFilamentMesh } from './scene/filaments.js';
import { loadStructures, createStructuresGroup } from './scene/structures.js';
import { createStructureLabelScaler } from './scene/structureLabelScale.js';
import { createCmbSkybox } from './scene/cmbSkybox.js';
import { createPicker } from './interaction/picking.js';
import { attachCoordReadout } from './interaction/coordReadout.js';
import { createFlyTo } from './interaction/flyTo.js';
import { createRuler } from './scene/ruler.js';
import { createHighlighter } from './interaction/highlight.js';
import { buildHud } from './hud/hud.js';
import { buildColorRampPanel } from './hud/colorRampUi.js';
import { buildLegend } from './hud/legend.js';

const canvas = document.getElementById('scene');
const { renderer, labelRenderer, scene, camera, controls } = createScene(canvas);

async function tryLoad(url, stride) {
  try {
    return await loadCatalogBinary(url, stride);
  } catch (err) {
    console.warn(`skip ${url}: ${err.message}`);
    return { count: 0, stride, data: new Float32Array(0) };
  }
}

(async () => {
  const [twomrs, cf4, filaments, spec] = await Promise.all([
    tryLoad('/data/2mrs.bin', 5),
    tryLoad('/data/cf4.bin', 5),
    tryLoad('/data/filaments.bin', 6),
    fetch('/data/structures.json').then((r) => (r.ok ? r.json() : { structures: [] })),
  ]);

  if (twomrs.count) scene.add(createGalaxyPoints(twomrs, { name: '2mrs', size: 2.5 }));
  if (cf4.count) scene.add(createGalaxyPoints(cf4, { name: 'cf4', size: 3.5, opacity: 0.85 }));
  if (filaments.count) scene.add(createFilamentMesh(filaments));

  const highlighter = createHighlighter({ scene, twomrs, cf4 });

  function onLabelClick(structure) {
    const count = highlighter.setStructure(structure);
    Object.entries(labelDivs).forEach(([id, div]) => {
      div.classList.toggle('active', id === highlighter.currentId());
    });
    if (count === null) {
      hud.setHighlightReadout('');
    } else {
      hud.setHighlightReadout(`${structure.name}: ${count} galaxies highlighted`);
    }
  }

  const { group: structureGroup, labelDivs } = createStructuresGroup(spec, onLabelClick);
  scene.add(structureGroup);
  const updateStructureLabels = createStructureLabelScaler(spec, labelDivs);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      highlighter.clear();
      Object.values(labelDivs).forEach((div) => div.classList.remove('active'));
      hud.setHighlightReadout('');
    }
  });

  scene.add(createCmbSkybox('/textures/wmap_ilc.png'));

  const layers = {};
  if (twomrs.count) layers['2mrs'] = { points: scene.getObjectByName('2mrs'), base: 0, count: twomrs.count };
  if (cf4.count) layers['cf4'] = { points: scene.getObjectByName('cf4'), base: twomrs.count, count: cf4.count };
  const picker = Object.keys(layers).length ? createPicker({ renderer, camera, layers }) : null;

  const flyTo = createFlyTo({ camera, controls });

  const hud = buildHud({
    scene,
    recolor: (mode) => {
      if (twomrs.count) recolorPoints(scene.getObjectByName('2mrs'), twomrs, mode);
      if (cf4.count) recolorPoints(scene.getObjectByName('cf4'), cf4, mode);
    },
    resize: (mode) => {
      if (twomrs.count) resizePoints(scene.getObjectByName('2mrs'), mode);
      if (cf4.count) resizePoints(scene.getObjectByName('cf4'), mode);
    },
    structures: spec,
    flyTo: (xyz, dist) => flyTo.fly(xyz, dist),
    ruler: { toggle: () => ruler && ruler.toggle() },
  });

  const ruler = picker
    ? createRuler({ scene, renderer, picker, hud, twomrs, cf4 })
    : { toggle: () => {} };

  attachCoordReadout({ renderer, camera, hud });

  buildLegend();

  buildColorRampPanel({
    onChange: ({ zMin, zMax }) => {
      const mode = document.getElementById('color-mode').value;
      if (twomrs.count) recolorPoints(scene.getObjectByName('2mrs'), twomrs, mode, { zMin, zMax });
      if (cf4.count) recolorPoints(scene.getObjectByName('cf4'), cf4, mode, { zMin, zMax });
    },
  });

  if (picker) {
    renderer.domElement.addEventListener('click', (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      const hit = picker.pick(ndcX, ndcY);
      if (hit) {
        const cat = hit.layer === '2mrs' ? twomrs : cf4;
        const o = hit.index * 5;
        const meta = `${hit.layer}#${hit.index}\nSGX ${cat.data[o].toFixed(1)} SGY ${cat.data[o + 1].toFixed(1)} SGZ ${cat.data[o + 2].toFixed(1)}\nz=${cat.data[o + 4].toFixed(4)}`;
        hud.setTooltip(meta, e.clientX, e.clientY);
        setTimeout(() => hud.setTooltip(null), 4000);
      }
    });
  }

  renderer.setAnimationLoop(() => {
    flyTo.tick();
    controls.update();
    updateStructureLabels(camera, renderer);
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
  });

  console.log(`loaded 2MRS=${twomrs.count} CF4=${cf4.count} filaments=${filaments.count}`);
  window.__app = { scene, camera, controls, twomrs, cf4, filaments, spec };
})();
