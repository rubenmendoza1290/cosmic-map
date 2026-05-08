const TPL = `
<div id="hud-panel" class="panel">
  <h1>Cosmic Map</h1>
  <div class="row"><label><input type="checkbox" data-layer="2mrs" checked /> 2MRS galaxies</label></div>
  <div class="row"><label><input type="checkbox" data-layer="cf4" checked /> Cosmicflows-4</label></div>
  <div class="row"><label><input type="checkbox" data-layer="filaments" checked /> Filaments</label></div>
  <div class="row"><label><input type="checkbox" data-layer="structures" checked /> Named structures</label></div>
  <div class="row"><label><input type="checkbox" data-layer="cmb_skybox" checked /> CMB skybox</label></div>
  <hr/>
  <div class="row"><label>Color
    <select id="color-mode"><option value="redshift">redshift</option><option value="structure">structure</option><option value="none">none</option></select></label></div>
  <div class="row"><label>Size
    <select id="size-mode"><option value="constant">constant</option><option value="luminosity">luminosity</option></select></label></div>
  <hr/>
  <div class="row"><input id="search-input" placeholder="Search: Virgo, Quipu, Coma..." /></div>
  <ul id="search-results"></ul>
  <hr/>
  <div class="row" id="coord-readout">SGX: --  SGY: --  SGZ: --</div>
  <div class="row" id="highlight-readout"></div>
  <div class="row"><button id="ruler-toggle">Ruler: off</button> <span id="ruler-readout"></span></div>
</div>
<div id="tooltip" class="tooltip" hidden></div>
`;

export function buildHud({ scene, recolor, resize, structures, flyTo, ruler }) {
  const root = document.getElementById('hud');
  root.innerHTML = TPL;

  for (const cb of root.querySelectorAll('input[data-layer]')) {
    cb.addEventListener('change', (e) => {
      const id = e.target.dataset.layer;
      const obj = scene.getObjectByName(id);
      if (obj) obj.visible = e.target.checked;
    });
  }

  document.getElementById('color-mode').addEventListener('change', (e) => recolor(e.target.value));
  document.getElementById('size-mode').addEventListener('change', (e) => resize(e.target.value));

  const input = document.getElementById('search-input');
  const results = document.getElementById('search-results');
  const names = structures.structures.map((s) => ({ id: s.id, name: s.name, center: s.center_mpc }));
  input.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim();
    results.innerHTML = '';
    if (!q) return;
    for (const n of names) {
      if (n.name.toLowerCase().includes(q) || n.id.toLowerCase().includes(q)) {
        const li = document.createElement('li');
        li.textContent = n.name;
        li.addEventListener('click', () => flyTo(n.center, 60));
        results.appendChild(li);
      }
    }
  });

  document.getElementById('ruler-toggle').addEventListener('click', () => ruler.toggle());

  return {
    setCoordReadout: (xyz) => {
      const el = document.getElementById('coord-readout');
      el.textContent = xyz
        ? `SGX: ${xyz[0].toFixed(1)}  SGY: ${xyz[1].toFixed(1)}  SGZ: ${xyz[2].toFixed(1)} Mpc`
        : 'SGX: --  SGY: --  SGZ: --';
    },
    setTooltip: (text, x, y) => {
      const t = document.getElementById('tooltip');
      if (!text) { t.hidden = true; return; }
      t.hidden = false;
      t.style.left = `${x + 12}px`;
      t.style.top = `${y + 12}px`;
      t.textContent = text;
    },
    setRulerReadout: (text) => { document.getElementById('ruler-readout').textContent = text; },
    setHighlightReadout: (text) => { document.getElementById('highlight-readout').textContent = text || ''; },
  };
}
