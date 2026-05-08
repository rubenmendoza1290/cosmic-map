"""Fetch 2MRS (Huchra+2012) from Vizier, convert to Supergalactic Cartesian, write Float32 binary.

Output layout (little-endian):
  [N : uint32]
  [SGX_0 SGY_0 SGZ_0 K_0 z_0]  <- 5 x float32 per galaxy = 20 bytes
  [SGX_1 SGY_1 SGZ_1 K_1 z_1]
  ...

K is K_s apparent magnitude, z is redshift (heliocentric).
Total: 4 + 20*N bytes. For N~45000 -> ~900 KB.
"""
import struct
import sys
from pathlib import Path
import numpy as np
from astroquery.vizier import Vizier

sys.path.insert(0, str(Path(__file__).parent))
from shared.cosmology import cz_to_z, comoving_mpc, icrs_to_supergalactic_cartesian

OUT = Path(__file__).parent.parent / 'public' / 'data' / '2mrs.bin'

Vizier.ROW_LIMIT = -1
print('Fetching 2MRS from Vizier J/ApJS/199/26 ...')
tables = Vizier.get_catalogs('J/ApJS/199/26')
tab = tables[0]
print(f'  table columns: {tab.colnames}')
print(f'  {len(tab)} galaxies in raw table')

ra_col = 'RAJ2000' if 'RAJ2000' in tab.colnames else 'RA'
dec_col = 'DEJ2000' if 'DEJ2000' in tab.colnames else 'DE'
cz_col = 'cz' if 'cz' in tab.colnames else 'Vcmb'
k_col = next((c for c in ('Ktmag', 'Kmag', 'K_s', 'Ks') if c in tab.colnames), tab.colnames[0])

ra = np.asarray(tab[ra_col], dtype=float)
dec = np.asarray(tab[dec_col], dtype=float)
cz = np.asarray(tab[cz_col], dtype=float)
kmag = np.asarray(tab[k_col], dtype=float)

mask = np.isfinite(cz) & (cz > 500) & (cz < 50000) & np.isfinite(kmag) & np.isfinite(ra) & np.isfinite(dec)
ra, dec, cz, kmag = ra[mask], dec[mask], cz[mask], kmag[mask]
print(f'  {mask.sum()} galaxies after quality cuts (500 < cz < 50000)')

z = cz_to_z(cz)
dist = comoving_mpc(z)
sgx, sgy, sgz = icrs_to_supergalactic_cartesian(ra, dec, dist)

n = len(sgx)
buf = bytearray()
buf += struct.pack('<I', n)
arr = np.empty((n, 5), dtype=np.float32)
arr[:, 0] = sgx
arr[:, 1] = sgy
arr[:, 2] = sgz
arr[:, 3] = kmag
arr[:, 4] = z
buf += arr.tobytes()

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_bytes(buf)
print(f'  wrote {len(buf)} bytes to {OUT}')
print(f'  SGX range: {sgx.min():.1f} to {sgx.max():.1f} Mpc')
print(f'  SGY range: {sgy.min():.1f} to {sgy.max():.1f} Mpc')
print(f'  SGZ range: {sgz.min():.1f} to {sgz.max():.1f} Mpc')
