# Cosmic Map

Interactive 3D viewer of the local-to-near universe: 2MRS + Cosmicflows-4 galaxies, Tempel 2014 cosmic-web filaments, named superstructures (Laniakea, Quipu, Shapley, Sloan Great Wall, Coma, Hercules, Boötes Void), and a WMAP CMB skybox.

Built with Three.js + Vite. Coordinates are Supergalactic Cartesian, Planck 2018 ΛCDM (H₀=67.4 km/s/Mpc), comoving Mpc.

## Quick start

```
cd preprocess && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python process_2mrs.py && python process_cf4.py && python fetch_cmb.py
deactivate && cd ..
npm install && npm run dev
```

Open http://localhost:5173.

## Data sources

- 2MRS: Huchra et al. 2012, Vizier J/ApJS/199/26 (~43k galaxies)
- Cosmicflows-4: Tully et al. 2023, Vizier J/ApJ/944/94 (~56k galaxies)
- WMAP ILC: NASA WMAP 9-year release (Mollweide CMB skybox)
- Named structures: hand-curated `public/data/structures.json`
  (Laniakea: Tully+2014, Quipu: Böhringer+2025, Shapley/Coma/Hercules/Boötes Void/Sloan Great Wall/HCB Wall)

## Known gaps (v1)

- **Filaments layer** is wired in the viewer (graceful no-op if `filaments.bin` is absent)
  but `process_filaments.py` is deferred — `J/A+A/566/A1` is the Tempel groups catalog,
  not filaments. See script header for v1.1 candidate Vizier IDs.

See `PLAN.md` for full architecture.
