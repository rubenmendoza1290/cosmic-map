"""Tempel-style cosmic-web filament catalog -> public/data/filaments.bin.

DEFERRED in v1: J/A+A/566/A1 turned out to be the Tempel galaxy GROUPS catalog,
not filaments. The filament catalog is in a different Vizier publication that has
not been confirmed working from this environment as of v1. Candidate IDs to try
when revisiting:
  - J/A+A/580/A132 (Tempel+ 2015, cosmic-web filaments)
  - J/A+A/588/A14 (Tempel+ 2016)
The viewer's main.js handles a missing filaments.bin gracefully via tryLoad().

When implementing v1.1: keep the current axis-points -> per-filament SVD ordering
-> consecutive line segments approach. Output layout (when produced):

  [N_segments : uint32]
  [x0 y0 z0 x1 y1 z1]_i  <- 6 x float32 per segment

Run with `python process_filaments.py` once the correct Vizier ID is wired in.
"""
import struct
import sys
from pathlib import Path
import numpy as np
from astroquery.vizier import Vizier
from astropy.coordinates import SkyCoord
import astropy.units as u

sys.path.insert(0, str(Path(__file__).parent))
from shared.cosmology import comoving_mpc

OUT = Path(__file__).parent.parent / 'public' / 'data' / 'filaments.bin'

Vizier.ROW_LIMIT = -1
print('Fetching Tempel+2014 filaments from Vizier J/A+A/566/A1 ...')
tables = Vizier.get_catalogs('J/A+A/566/A1')
print(f'  found {len(tables)} table(s)')
for i, t in enumerate(tables):
    print(f'    [{i}] {len(t)} rows: {t.colnames[:8]}...')

points_table = next(
    (t for t in tables if any(c in t.colnames for c in ('filID', 'FilID', 'Fil', 'fil'))),
    max(tables, key=lambda t: len(t)),
)
print(f'  using table with {len(points_table)} rows')
print(f'  columns: {points_table.colnames}')

filid_col = next((c for c in ('filID', 'FilID', 'Fil', 'fil', 'FID') if c in points_table.colnames), None)
ra_col = next((c for c in ('RAJ2000', 'RA', '_RA', 'RAdeg') if c in points_table.colnames), None)
dec_col = next((c for c in ('DEJ2000', 'DE', '_DE', 'DEdeg', 'Dec') if c in points_table.colnames), None)
z_col = next((c for c in ('z', 'zsp', 'Z', 'zspec') if c in points_table.colnames), None)

print(f'  using filID={filid_col} RA={ra_col} Dec={dec_col} z={z_col}')

if filid_col is None or ra_col is None or dec_col is None or z_col is None:
    print('  ERROR: could not find required columns.')
    print(f'  Available: {points_table.colnames}')
    sys.exit(1)

filid = np.asarray(points_table[filid_col])
ra = np.asarray(points_table[ra_col], dtype=float)
dec = np.asarray(points_table[dec_col], dtype=float)
zred = np.asarray(points_table[z_col], dtype=float)

mask = np.isfinite(ra) & np.isfinite(dec) & np.isfinite(zred) & (zred > 0) & (zred < 0.2)
filid, ra, dec, zred = filid[mask], ra[mask], dec[mask], zred[mask]
print(f'  {mask.sum()} axis points after quality cuts')

dist = comoving_mpc(zred)
sc = SkyCoord(ra=ra * u.deg, dec=dec * u.deg, distance=dist * u.Mpc, frame='icrs').supergalactic
sc.representation_type = 'cartesian'
sgx = sc.sgx.to(u.Mpc).value.astype(np.float32)
sgy = sc.sgy.to(u.Mpc).value.astype(np.float32)
sgz = sc.sgz.to(u.Mpc).value.astype(np.float32)

segments = []
unique_fils = np.unique(filid)
print(f'  {len(unique_fils)} unique filaments')
for f in unique_fils:
    sel = np.where(filid == f)[0]
    if sel.size < 2:
        continue
    pts = np.stack([sgx[sel], sgy[sel], sgz[sel]], axis=1)
    centered = pts - pts.mean(axis=0)
    if centered.shape[0] >= 2:
        try:
            _, _, vh = np.linalg.svd(centered, full_matrices=False)
            axis = vh[0]
            proj = centered @ axis
            order = np.argsort(proj)
            pts = pts[order]
        except np.linalg.LinAlgError:
            order = np.argsort(np.linalg.norm(centered, axis=1))
            pts = pts[order]
    for i in range(len(pts) - 1):
        segments.append((pts[i, 0], pts[i, 1], pts[i, 2], pts[i+1, 0], pts[i+1, 1], pts[i+1, 2]))

print(f'  {len(segments)} line segments')

n = len(segments)
buf = bytearray()
buf += struct.pack('<I', n)
arr = np.asarray(segments, dtype=np.float32)
buf += arr.tobytes()

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_bytes(buf)
print(f'  wrote {len(buf)} bytes to {OUT}')
