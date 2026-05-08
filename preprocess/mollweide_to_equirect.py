"""Convert a Mollweide-projected sky map to equirectangular for Three.js sphere texturing.

The WMAP press-kit PNG is Mollweide; THREE.SphereGeometry expects equirectangular
UVs (longitude-by-latitude on a 2:1 aspect). This script reads the existing Mollweide
PNG, inverse-warps it to a 2:1 equirectangular grid, and overwrites the file.

Inverse Mollweide:
  given (lat, lon), find aux angle theta from 2*theta + sin(2*theta) = pi*sin(lat)
  then x = (2*sqrt(2)/pi) * lon * cos(theta), y = sqrt(2) * sin(theta)
"""
from pathlib import Path
import numpy as np
from PIL import Image

PNG = Path(__file__).parent.parent / 'public' / 'textures' / 'wmap_ilc.png'
W_EQ, H_EQ = 2048, 1024

print(f'Loading Mollweide source {PNG}')
src = np.array(Image.open(PNG).convert('RGB'))
H_SRC, W_SRC = src.shape[:2]
print(f'  source size {W_SRC}x{H_SRC}')

j = np.arange(H_EQ).reshape(-1, 1)
i = np.arange(W_EQ).reshape(1, -1)

lat = (np.pi / 2) - np.pi * j / (H_EQ - 1)
lon = 2 * np.pi * i / (W_EQ - 1) - np.pi

target_val = np.pi * np.sin(lat)
theta = lat.astype(np.float64).copy()
for _ in range(8):
    f = 2 * theta + np.sin(2 * theta) - target_val
    df = 2 + 2 * np.cos(2 * theta)
    theta = theta - f / df

cos_t = np.cos(theta)
sin_t = np.sin(theta)

x_moll = (2 * np.sqrt(2) / np.pi) * (lon * cos_t)
y_moll = np.sqrt(2) * sin_t * np.ones_like(lon)

inside = (x_moll / (2 * np.sqrt(2))) ** 2 + (y_moll / np.sqrt(2)) ** 2 <= 1.0001

i_src = ((x_moll / (2 * np.sqrt(2)) + 1) * 0.5 * (W_SRC - 1)).astype(np.int64)
j_src = ((1 - y_moll / np.sqrt(2)) * 0.5 * (H_SRC - 1)).astype(np.int64)
i_src = np.clip(i_src, 0, W_SRC - 1)
j_src = np.clip(j_src, 0, H_SRC - 1)

target = src[j_src, i_src]
target[~inside] = [10, 10, 25]

out = Image.fromarray(target.astype(np.uint8))
out.save(PNG)
print(f'  wrote equirectangular {W_EQ}x{H_EQ} -> {PNG} ({PNG.stat().st_size} bytes)')
