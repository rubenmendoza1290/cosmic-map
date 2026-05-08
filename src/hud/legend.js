import { viridis } from '../util/viridis.js';

function viridisCss(stops = 8) {
  const pts = [];
  for (let i = 0; i < stops; i++) {
    const t = i / (stops - 1);
    const [r, g, b] = viridis(t);
    pts.push(`rgb(${(r * 255) | 0},${(g * 255) | 0},${(b * 255) | 0}) ${(t * 100).toFixed(0)}%`);
  }
  return `linear-gradient(90deg, ${pts.join(', ')})`;
}

const STORAGE_KEY = 'cosmic-map.legend.collapsed';

const TPL = (ramp) => `
<div id="legend-panel" class="panel legend">
  <h1 id="legend-toggle"><span class="legend-caret">▾</span> Legend</h1>
  <div class="legend-body">
    <div class="legend-row"><span class="sw sw-2mrs"></span><span>2MRS galaxy <em>(43k)</em></span></div>
    <div class="legend-row"><span class="sw sw-cf4"></span><span>Cosmicflows-4 galaxy <em>(56k)</em></span></div>
    <div class="legend-row legend-ramp">
      <div class="ramp" style="background:${ramp}"></div>
      <div class="ramp-axis"><span>nearer</span><span>z (log)</span><span>farther</span></div>
    </div>
    <div class="legend-row"><span class="sw sw-highlight"></span><span>Structure member (click a label)</span></div>
    <div class="legend-row"><span class="sw sw-mw"></span><span>Milky Way (origin)</span></div>
    <div class="legend-row"><span class="sw sw-shell"></span><span>Named structure shell</span></div>
    <div class="legend-row"><span class="sw sw-cmb"></span><span>WMAP CMB skybox</span></div>
    <div class="legend-row legend-axes">
      <span class="sw-axis sw-axis-x"></span>SGX
      <span class="sw-axis sw-axis-y"></span>SGY
      <span class="sw-axis sw-axis-z"></span>SGZ
    </div>
  </div>
</div>
`;

export function buildLegend() {
  const wrap = document.createElement('div');
  wrap.innerHTML = TPL(viridisCss());
  const panel = wrap.firstElementChild;
  document.getElementById('hud').appendChild(panel);

  const collapsed = localStorage.getItem(STORAGE_KEY) === '1';
  if (collapsed) panel.classList.add('collapsed');

  const toggle = panel.querySelector('#legend-toggle');
  toggle.addEventListener('click', () => {
    const isCollapsed = panel.classList.toggle('collapsed');
    localStorage.setItem(STORAGE_KEY, isCollapsed ? '1' : '0');
  });
}
