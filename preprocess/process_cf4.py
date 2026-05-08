"""Fetch Cosmicflows-4 (Tully+2023) from Vizier, convert SGL/SGB/distance -> SG Cartesian.

CF4 publishes positions in supergalactic coordinates (SGL, SGB) with a distance in Mpc,
so no frame transform is needed - just spherical -> Cartesian.

Output layout matches 2mrs.bin format:
  [N : uint32]
  [SGX SGY SGZ M_K z]_i  <- 5 x float32 per galaxy
"""
import struct
import sys
from pathlib import Path
import numpy as np
from astroquery.vizier import Vizier

sys.path.insert(0, str(Path(__file__).parent))
from shared.cosmology import supergalactic_lonlat_to_cartesian

OUT = Path(__file__).parent.parent / 'public' / 'data' / 'cf4.bin'

Vizier.ROW_LIMIT = -1
print('Fetching Cosmicflows-4 from Vizier J/ApJ/944/94 ...')
tables = Vizier.get_catalogs('J/ApJ/944/94')
print(f'  found {len(tables)} table(s)')
for i, t in enumerate(tables):
    print(f'    [{i}] {len(t)} rows: {t.colnames[:8]}...')

tab = max(tables, key=lambda t: len(t))
print(f'  using largest table with {len(tab)} rows')
print(f'  columns: {tab.colnames}')

sgl_col = next((c for c in ('SGL', 'SGLON', 'sgl') if c in tab.colnames), None)
sgb_col = next((c for c in ('SGB', 'SGLAT', 'sgb') if c in tab.colnames), None)
dm_col = next((c for c in ('DM', 'DMav', 'distmod') if c in tab.colnames), None)
dist_col = next((c for c in ('Dist', 'd', 'D', 'Distance') if c in tab.colnames), None)
v_col = next((c for c in ('Vcmb', 'cz', 'V', 'Vh', 'Vls') if c in tab.colnames), None)
mag_col = next((c for c in ('Mag', 'M_K', 'K', 'Kmag', 'logL') if c in tab.colnames), None)

print(f'  using SGL={sgl_col} SGB={sgb_col} DM={dm_col} dist={dist_col} v={v_col} mag={mag_col}')

if sgl_col is None or sgb_col is None or (dm_col is None and dist_col is None and v_col is None):
    print('  ERROR: could not find SGL/SGB and a distance/DM/velocity column in CF4 table.')
    print(f'  Available columns: {tab.colnames}')
    sys.exit(1)

sgl = np.asarray(tab[sgl_col], dtype=float)
sgb = np.asarray(tab[sgb_col], dtype=float)

if dm_col is not None:
    dm = np.asarray(tab[dm_col], dtype=float)
    dist = 10.0 ** ((dm - 25.0) / 5.0)
elif dist_col is not None:
    dist = np.asarray(tab[dist_col], dtype=float)
else:
    vcmb_tmp = np.asarray(tab[v_col], dtype=float)
    dist = vcmb_tmp / 67.4

vcmb = np.asarray(tab[v_col], dtype=float) if v_col else np.zeros_like(dist)
absmag = np.asarray(tab[mag_col], dtype=float) if mag_col else np.zeros_like(dist)

mask = np.isfinite(sgl) & np.isfinite(sgb) & np.isfinite(dist) & (dist > 0) & (dist < 800)
sgl, sgb, dist, vcmb, absmag = sgl[mask], sgb[mask], dist[mask], vcmb[mask], absmag[mask]
print(f'  {mask.sum()} galaxies after quality cuts (0 < dist < 800 Mpc)')

x, y, z_sg = supergalactic_lonlat_to_cartesian(sgl, sgb, dist)
zred = vcmb / 299792.458

n = len(x)
buf = bytearray()
buf += struct.pack('<I', n)
arr = np.empty((n, 5), dtype=np.float32)
arr[:, 0] = x
arr[:, 1] = y
arr[:, 2] = z_sg
arr[:, 3] = absmag
arr[:, 4] = zred
buf += arr.tobytes()

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_bytes(buf)
print(f'  wrote {len(buf)} bytes to {OUT}')
print(f'  SGX range: {x.min():.1f} to {x.max():.1f} Mpc')
print(f'  SGY range: {y.min():.1f} to {y.max():.1f} Mpc')
print(f'  SGZ range: {z_sg.min():.1f} to {z_sg.max():.1f} Mpc')
