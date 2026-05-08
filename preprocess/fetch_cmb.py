"""Download a WMAP 9-year CMB temperature map -> public/textures/wmap_ilc.png.

Tries a series of public URLs (press-kit equirectangular, Mollweide, fallback to
WMAP ILC FITS via healpy). The first one that succeeds wins.
"""
import os
import sys
from pathlib import Path
import requests
from tqdm import tqdm

OUT = Path(__file__).parent.parent / 'public' / 'textures' / 'wmap_ilc.png'

CANDIDATE_URLS = [
    'https://wmap.gsfc.nasa.gov/media/121238/ilc_9yr_moll4096.png',
    'https://wmap.gsfc.nasa.gov/media/121238/ilc_9yr_moll1024.png',
    'https://wmap.gsfc.nasa.gov/media/121238/ilc_9yr_mollweide.png',
    'https://map.gsfc.nasa.gov/media/121238/ilc_9yr_moll4096.png',
]


def download(url, out):
    print(f'  trying {url}')
    r = requests.get(url, stream=True, timeout=60, headers={'User-Agent': 'cosmic-map/0.1'})
    if r.status_code != 200:
        print(f'    HTTP {r.status_code}')
        return False
    total = int(r.headers.get('content-length', 0))
    with open(out, 'wb') as f, tqdm(total=total, unit='B', unit_scale=True, leave=False) as pbar:
        for chunk in r.iter_content(chunk_size=8192):
            f.write(chunk)
            pbar.update(len(chunk))
    if out.stat().st_size < 1024:
        print('    file too small, treating as failure')
        out.unlink()
        return False
    print(f'    ok, {out.stat().st_size} bytes')
    return True


def fallback_healpy(out):
    """If no PNG is available, fetch the ILC FITS and rasterize via healpy mollview."""
    try:
        import healpy as hp
        import numpy as np
        from PIL import Image
    except ImportError as e:
        print(f'  healpy fallback unavailable: {e}')
        return False

    fits_url = 'https://lambda.gsfc.nasa.gov/data/map/dr5/ilc_map/wmap_ilc_9yr_v5.fits'
    fits_path = out.with_suffix('.fits')
    print(f'  fetching ILC FITS {fits_url}')
    r = requests.get(fits_url, stream=True, timeout=120, headers={'User-Agent': 'cosmic-map/0.1'})
    if r.status_code != 200:
        print(f'    HTTP {r.status_code}')
        return False
    with open(fits_path, 'wb') as f:
        for chunk in r.iter_content(chunk_size=8192):
            f.write(chunk)
    print(f'    {fits_path.stat().st_size} bytes')

    print('  rasterizing HEALPix to equirectangular ...')
    m = hp.read_map(str(fits_path), field=0)
    nside = hp.get_nside(m)
    width, height = 2048, 1024
    theta = np.linspace(np.pi, 0, height)
    phi = np.linspace(-np.pi, np.pi, width)
    phi_grid, theta_grid = np.meshgrid(phi, theta)
    pix = hp.ang2pix(nside, theta_grid, phi_grid)
    img = m[pix]
    lo, hi = np.percentile(img, [2, 98])
    img = np.clip((img - lo) / (hi - lo), 0, 1)
    rgb = (img[..., None] * np.array([0.1, 0.0, 0.5]) +
           (1 - img[..., None]) * np.array([1.0, 0.7, 0.0]))
    rgb = (np.clip(rgb, 0, 1) * 255).astype(np.uint8)
    Image.fromarray(rgb).save(out)
    fits_path.unlink()
    print(f'  wrote {out.stat().st_size} bytes')
    return True


OUT.parent.mkdir(parents=True, exist_ok=True)

success = False
for url in CANDIDATE_URLS:
    try:
        if download(url, OUT):
            success = True
            break
    except Exception as e:
        print(f'    {type(e).__name__}: {e}')

if not success:
    print('  press-kit URLs all failed, trying healpy fallback')
    success = fallback_healpy(OUT)

if not success:
    print('  ERROR: could not obtain a CMB texture. Skybox will be missing.')
    sys.exit(1)

print(f'  CMB texture saved to {OUT} ({OUT.stat().st_size} bytes)')
