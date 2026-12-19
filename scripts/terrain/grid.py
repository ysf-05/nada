"""Aggregate Copernicus elevation and ESA WorldCover classes in the map extent.

Run with uv run --python 3.13 --with rasterio scripts/terrain/grid.py CACHE
after downloading the tiles listed in docs/map.md to CACHE. Uses ~150 MB RAM.
"""
import sys
from pathlib import Path
import numpy as np
import rasterio as rio
from rasterio.windows import Window

root = Path(sys.argv[1])
scale = 400
width, height = 1160, 900
x0, y0 = round(51.35 * scale), round(24.90 * scale)
grid = np.zeros((height, width, 4), dtype='<f4')
for band, size, samples in [(0, 1, 3), (1, 3, 30)]:
    for lat in range(22 // size * size, 25, size):
        for lon in range(51, 55, size):
            file = f'Copernicus_DSM_COG_30_N{lat}_00_E{lon:03d}_00_DEM' if not band else f'N{lat}E{lon:03d}'
            west, north = lon * scale - x0, y0 - (lat + size) * scale
            left, right = max(0, west), min(width, west + size * scale)
            with rio.open(root / (file + '.tif')) as src:
                assert src.width == src.height == size * scale * samples
                for top in range(max(0, north), min(height, north + size * scale), 12):
                    bottom = min(height, top + 12, north + size * scale)
                    region = Window((left-west)*samples, (top-north)*samples, (right-left)*samples, (bottom-top)*samples)
                    block = src.read(1, window=region).reshape(bottom-top, samples, right-left, samples)
                    target = grid[top:bottom, left:right]
                    if not band:
                        target[:,:,0] = block.mean(axis=(1,3))
                    else:
                        # Trees, cropland, mangrove. Exclude bare/sparse vegetation and water.
                        target[:,:,1] = ((block == 10) | (block == 40) | (block == 95)).mean(axis=(1,3))
                        target[:,:,2] = ((block == 80) | (block == 0)).mean(axis=(1,3))
                        target[:,:,3] = (block == 50).mean(axis=(1,3))
grid.tofile(root / 'grid.bin')
print(grid.min(axis=(0,1)), grid.max(axis=(0,1)), grid.mean(axis=(0,1)))
