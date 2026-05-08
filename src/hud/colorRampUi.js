import { viridis } from '../util/viridis.js';

export function buildColorRampPanel({ onChange }) {
  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.style.cssText = 'top: auto; bottom: 16px; left: 16px;';
  panel.innerHTML = `
    <h1>Color ramp (z)</h1>
    <div class="row">log z<sub>min</sub> <input type="range" id="ramp-zmin" min="-5" max="-1" step="0.05" value="-4"/></div>
    <div class="row">log z<sub>max</sub> <input type="range" id="ramp-zmax" min="-2" max="0" step="0.05" value="-1"/></div>
    <canvas id="ramp-preview" width="240" height="14" style="border:1px solid #2a2a3a;"></canvas>
  `;
  document.getElementById('hud').appendChild(panel);

  const zMinEl = panel.querySelector('#ramp-zmin');
  const zMaxEl = panel.querySelector('#ramp-zmax');
  const canvas = panel.querySelector('#ramp-preview');
  const ctx = canvas.getContext('2d');

  function drawPreview() {
    for (let x = 0; x < canvas.width; x++) {
      const t = x / (canvas.width - 1);
      const [r, g, b] = viridis(t);
      ctx.fillStyle = `rgb(${(r * 255) | 0},${(g * 255) | 0},${(b * 255) | 0})`;
      ctx.fillRect(x, 0, 1, canvas.height);
    }
  }
  drawPreview();

  function emit() {
    const zMin = Math.pow(10, parseFloat(zMinEl.value));
    const zMax = Math.pow(10, parseFloat(zMaxEl.value));
    onChange({ zMin, zMax });
  }

  zMinEl.addEventListener('input', emit);
  zMaxEl.addEventListener('input', emit);
}
