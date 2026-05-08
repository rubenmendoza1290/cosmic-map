"""Build an equirectangular CMB skybox texture for THREE.SphereGeometry.

Tries to download a real WMAP/Planck FITS first; if remote sources are down
(LAMBDA URLs returned 404 on 2026-05-08), falls back to synthesizing a
Gaussian random field with a CMB-like angular power spectrum. The synthetic
version is honest filler with the right *visual* statistics for the skybox;
swap to real data when a working URL is identified.

Output: public/textures/wmap_ilc.png, 2048 x 1024, equirectangular.
"""
import sys
from pathlib import Path
import numpy as np
import requests
from PIL import Image

PNG = Path(__file__).parent.parent / 'public' / 'textures' / 'wmap_ilc.png'
FITS_PATH = PNG.with_suffix('.fits')
FITS_URLS = [
    'https://lambda.gsfc.nasa.gov/data/map/dr5/ilc_map/wmap_ilc_9yr_v5.fits',
    'https://lambda.gsfc.nasa.gov/data/map/dr5/skymaps/9yr/raw/wmap_ilc_9yr_v5.fits',
]
W_EQ, H_EQ = 2048, 1024

PNG.parent.mkdir(parents=True, exist_ok=True)

CMB_RAMP_POSITIONS = np.linspace(0, 1, 5)
CMB_RAMP_RGB = np.array([
    [0.05, 0.05, 0.30],
    [0.30, 0.10, 0.55],
    [0.85, 0.30, 0.20],
    [1.00, 0.85, 0.45],
    [1.00, 1.00, 0.95],
])


def colorize(norm):
    r = np.interp(norm, CMB_RAMP_POSITIONS, CMB_RAMP_RGB[:, 0])
    g = np.interp(norm, CMB_RAMP_POSITIONS, CMB_RAMP_RGB[:, 1])
    b = np.interp(norm, CMB_RAMP_POSITIONS, CMB_RAMP_RGB[:, 2])
    return (np.clip(np.stack([r, g, b], axis=-1), 0, 1) * 255).astype(np.uint8)


def try_real_fits():
    for url in FITS_URLS:
        print(f'  fetching {url}')
        try:
            r = requests.get(url, stream=True, timeout=60, headers={'User-Agent': 'cosmic-map/0.1'})
        except requests.RequestException as e:
            print(f'    {type(e).__name__}: {e}')
            continue
        if r.status_code != 200 or 'text/html' in r.headers.get('content-type', ''):
            print(f'    HTTP {r.status_code} content-type={r.headers.get("content-type")}')
            continue
        with open(FITS_PATH, 'wb') as f:
            for chunk in r.iter_content(chunk_size=65536):
                f.write(chunk)
        if FITS_PATH.stat().st_size < 100_000:
            print('    file too small')
            FITS_PATH.unlink()
            continue
        print(f'    ok, {FITS_PATH.stat().st_size} bytes')
        try:
            import healpy as hp
            m = hp.read_map(str(FITS_PATH), field=0)
            nside = hp.get_nside(m)
            print(f'  HEALPix Nside={nside}')
            j = np.arange(H_EQ).reshape(-1, 1)
            i = np.arange(W_EQ).reshape(1, -1)
            theta = np.pi * j / (H_EQ - 1)
            phi = 2 * np.pi * i / (W_EQ - 1) - np.pi
            phi_grid, theta_grid = np.broadcast_arrays(phi, theta)
            pix = hp.ang2pix(nside, theta_grid.ravel(), phi_grid.ravel())
            img = m[pix].reshape(H_EQ, W_EQ)
            FITS_PATH.unlink()
            return img
        except Exception as e:
            print(f'    healpy rasterize failed: {e}')
            FITS_PATH.unlink(missing_ok=True)
            continue
    return None


def synth_cmb_grf(seed=2026):
    """Synthesize a CMB-like Gaussian random field via 2D power-spectrum filtering.

    Real CMB has angular power peaking near l~200 (acoustic peak ~1deg). A 2D
    grid analogue with peak at ~3-5 cycles per radian gives visually correct
    speckle without claiming to be real data.
    """
    print('  synthesizing CMB-like Gaussian random field')
    rng = np.random.default_rng(seed)
    noise = rng.standard_normal((H_EQ, W_EQ))
    F = np.fft.fft2(noise)
    fy = np.fft.fftfreq(H_EQ).reshape(-1, 1)
    fx = np.fft.fftfreq(W_EQ).reshape(1, -1)
    freq = np.sqrt(fx ** 2 + fy ** 2) * H_EQ
    power = (
        1.0 * np.exp(-((freq - 5) / 4) ** 2)
        + 0.45 * np.exp(-((freq - 14) / 8) ** 2)
        + 0.15 * np.exp(-((freq - 30) / 18) ** 2)
    )
    power[0, 0] = 0
    F *= np.sqrt(power)
    img = np.real(np.fft.ifft2(F))
    return img


real = try_real_fits()
if real is not None:
    print('  using real ILC HEALPix data')
    img = real
else:
    print('  remote fetch failed; falling back to synthetic CMB-like field')
    img = synth_cmb_grf()

lo, hi = np.percentile(img, [2, 98])
norm = np.clip((img - lo) / (hi - lo), 0, 1)
arr = colorize(norm)
Image.fromarray(arr).save(PNG)
print(f'wrote {PNG} ({PNG.stat().st_size} bytes, {W_EQ}x{H_EQ})')
