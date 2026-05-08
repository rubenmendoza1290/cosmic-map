# Cosmic Map (v1) — Implementation Plan

**Goal:** A localhost browser viewer at `http://localhost:5173` that renders the 2MRS + Cosmicflows-4 galaxy catalogs in real Supergalactic Cartesian coordinates, overlaid with Tempel 2014 cosmic-web filaments and a hand-curated set of named superstructures (Laniakea, Quipu, Shapley, Sloan Great Wall, Coma, Hercules, Boötes Void), against a WMAP CMB skybox — controllable via OrbitControls with click-to-inspect, layer toggles, search/fly-to, color-ramp UI, and a ruler tool.

**Architecture:** Two-process repo. (1) `preprocess/` — Python pipeline using `astroquery` + `astropy` that downloads catalogs from Vizier, transforms RA/Dec/redshift → Supergalactic Cartesian comoving Mpc (Planck 2018 ΛCDM, H₀=67.4), and writes packed Float32 binary blobs to `public/data/`. (2) `src/` — Vanilla Three.js + Vite app loading those binaries via `fetch` → `ArrayBuffer` → `BufferAttribute`, rendering with `THREE.Points` + `PointsMaterial`, logarithmic depth buffer, GPU render-to-texture picking, OrbitControls. Vanilla DOM + CSS HUD (no React). Localhost only — Vite dev server on port 5173. Jupyter integrates via `IPython.display.IFrame('http://localhost:5173')`.

**Files Touched (v1 final):**

```
~/projects/cosmic-map/
├── .gitignore
├── LICENSE                                 # MIT
├── README.md
├── PLAN.md                                 # this document
├── package.json
├── package-lock.json
├── vite.config.js
├── index.html
├── src/
│   ├── main.js
│   ├── scene/
│   │   ├── createScene.js
│   │   ├── galaxies.js
│   │   ├── filaments.js
│   │   ├── structures.js
│   │   ├── cmbSkybox.js
│   │   └── ruler.js
│   ├── data/
│   │   ├── loader.js
│   │   └── colorRamp.js
│   ├── interaction/
│   │   ├── picking.js
│   │   ├── flyTo.js
│   │   └── coordReadout.js
│   ├── hud/
│   │   ├── hud.js
│   │   ├── colorRampUi.js
│   │   └── hud.css
│   └── util/
│       └── viridis.js
├── public/
│   ├── data/
│   │   ├── 2mrs.bin
│   │   ├── cf4.bin
│   │   ├── filaments.bin
│   │   └── structures.json
│   └── textures/
│       └── wmap_ilc.png
├── preprocess/
│   ├── .venv/
│   ├── requirements.txt
│   ├── process_2mrs.py
│   ├── process_cf4.py
│   ├── process_filaments.py
│   ├── fetch_cmb.py
│   └── shared/
│       ├── __init__.py
│       └── cosmology.py
├── notebooks/
│   └── viewer.ipynb
└── data/
    └── raw/                                # gitignored
```

**Verification (final v1):**

```bash
cd ~/projects/cosmic-map
npm run dev &
sleep 3
curl -s http://localhost:5173 | grep -q "Cosmic Map" && echo "OK"
```

In browser at `http://localhost:5173`:
- Milky Way at origin, ~100K galaxy points distributed in cosmic web pattern
- Toggle each layer (galaxies / filaments / structures / CMB) on and off
- Type "Virgo" in search box → camera flies to Virgo Cluster
- Click a galaxy → tooltip with metadata appears
- Cursor coordinates read out in HUD
- Drag color ramp UI → galaxy colors update live

**Estimated tasks:** 22 tasks across 6 phases, ~3–5 minutes each.

---

## Phase 0 — Repo Scaffolding (2 tasks)

### Task 0.1: Create repo and initialize git

`mkdir`, `git init`, write `.gitignore`, `LICENSE`, `README.md`. Verify with `ls -la` and `git status`.

### Task 0.2: Vite + Three.js + minimal "Hello, cosmos"

Write `package.json` (three ^0.170, vite ^7), `vite.config.js`, `index.html`, `src/hud/hud.css`, `src/main.js`. Run `npm install` and `npm run dev`. Verify HTTP 200 from localhost:5173.

---

## Phase 1 — Data Preprocessing (5 tasks)

### Task 1.1: Python venv + cosmology helpers

Write `requirements.txt` (astropy, astroquery, numpy, scipy, healpy, requests, tqdm, Pillow) and `shared/cosmology.py` exposing `comoving_mpc(z)`, `cz_to_z(cz)`, `icrs_to_supergalactic_cartesian(ra,dec,dist)`, `supergalactic_lonlat_to_cartesian(sgl,sgb,dist)`. Cosmology: Planck 2018 ΛCDM, H₀=67.4, Ωm=0.315.

### Task 1.2: 2MRS → 2mrs.bin

Vizier J/ApJS/199/26 → quality-cut on cz → ICRS RA/Dec/d_comoving → Supergalactic Cartesian. Write packed Float32 [N|SGX,SGY,SGZ,Kmag,z]×N. Expected ~44k galaxies.

### Task 1.3: Cosmicflows-4 → cf4.bin

Vizier J/AJ/166/22 → already in SGL/SGB → spherical → SGX/SGY/SGZ Cartesian. Same binary layout as 2MRS. ~50k galaxies.

### Task 1.4: Tempel filaments → filaments.bin

Vizier J/A+A/566/A1 axis-points → ICRS → SG Cartesian → group by filID → emit consecutive line segments. Layout [N_segments|x0,y0,z0,x1,y1,z1]×N.

### Task 1.5: structures.json + WMAP CMB texture

Hand-curated `public/data/structures.json` (Milky Way, Virgo, Great Attractor, Laniakea, Shapley, Perseus-Pisces, Coma, Hercules, Boötes Void, Sloan Great Wall, Quipu, HCB Wall). Download WMAP 9-year ILC equirectangular PNG → `public/textures/wmap_ilc.png`.

---

## Phase 2 — Three.js Foundation (4 tasks)

### Task 2.1: createScene refactor

`src/scene/createScene.js` exports `{ renderer, scene, camera, controls }` with logarithmic depth buffer, OrbitControls, AxesHelper, Milky Way marker, resize handler.

### Task 2.2: Binary catalog loader

`src/data/loader.js` exports `loadCatalogBinary(url, stride)` → `{ count, stride, data: Float32Array }`.

### Task 2.3: Galaxy points renderer

`src/util/viridis.js` (8-stop perceptually-uniform colormap), `src/scene/galaxies.js` exports `createGalaxyPoints(catalog, opts)` → `THREE.Points` with vertexColors, log-stretched redshift coloring, `galaxyId` attribute for picking.

### Task 2.4: Color/size mode toggles

`src/data/colorRamp.js` exports `COLOR_MODES { redshift, structure, none }` and `SIZE_MODES { constant, luminosity }`. `galaxies.js` adds `recolorPoints(points, catalog, mode, opts)` and `resizePoints(points, mode)`.

---

## Phase 3 — Filaments + Named Structures + CMB (3 tasks)

### Task 3.1: Filament line segments

`src/scene/filaments.js` exports `createFilamentMesh({data,count})` → `THREE.LineSegments` with pale-blue transparent material.

### Task 3.2: Named structures group

`src/scene/structures.js` exports `loadStructures(url)` and `createStructuresGroup(spec)` → `THREE.Group` with sphere/ellipsoid/wireframe meshes per structure.

### Task 3.3: WMAP CMB skybox

`src/scene/cmbSkybox.js` exports `createCmbSkybox(textureUrl)` → inverted-sphere `THREE.Mesh` at radius 14000 Mpc with WMAP texture.

---

## Phase 4 — HUD + Interactions (5 tasks)

### Task 4.1: HUD layout

`src/hud/hud.js` exports `buildHud({scene,structureMeshes,recolor,resize,structures,flyTo,ruler})` → injects panel HTML, wires layer toggles, color/size dropdowns, search box with structure name lookup, ruler toggle. Returns `{setCoordReadout, setTooltip, setRulerReadout}`.

### Task 4.2: GPU picking

`src/interaction/picking.js` exports `createPicker({renderer,scene,camera,layers})` → renders ID-encoded points to off-screen RT, reads pixel under click, decodes to `{layer,index}`.

### Task 4.3: Live coordinate readout

`src/interaction/coordReadout.js` exports `attachCoordReadout({renderer,camera,hud})` → raycaster hits SG-plane (z=0), updates HUD readout on mousemove.

### Task 4.4: Search-driven fly-to

`src/interaction/flyTo.js` exports `createFlyTo({camera,controls})` → cubic-eased lerp from current to target over 1500ms; tick() called per frame.

### Task 4.5: Ruler tool

`src/scene/ruler.js` exports `createRuler({scene,renderer,camera,picker,hud,...catalogs})` → arms on toggle, picks two galaxy points, draws yellow line + dots, displays distance in Mpc and Mly.

---

## Phase 5 — Polish + Jupyter (3 tasks)

### Task 5.1: Color ramp panel

`src/hud/colorRampUi.js` exports `buildColorRampPanel({onChange})` → bottom-left panel with log-zMin / log-zMax sliders + viridis preview canvas.

### Task 5.2: Jupyter notebook

`notebooks/viewer.ipynb` with one cell: `IFrame('http://localhost:5173', 1100, 700)`.

### Task 5.3: End-to-end smoke test + first commit

Run full pipeline, verify all `.bin` and `.png` exist, `npm run dev` returns 200, commit everything.

---

## Risks / Mitigations

1. **Vizier column-name drift** — `process_cf4.py` must adapt if SGL/SGB/Dist columns are renamed. Diagnostic: `Vizier.get_catalogs('J/AJ/166/22')[0].colnames`.
2. **WMAP image projection** — press-kit URL serves Mollweide; Three.js wants equirectangular. Fallback: healpy-based conversion from ILC FITS.
3. **THREE.Points perf** — should be fine for ~100k on M4. If <30 FPS, swap to custom ShaderMaterial.
4. **Laniakea/Quipu boundary fidelity** — ellipsoids in `structures.json` are first-pass approximations; Phase 7 (out of scope) imports actual Tully 2014 watershed boundary.
