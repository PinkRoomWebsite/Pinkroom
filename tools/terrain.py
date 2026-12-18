"""
Makes assets/game/salzburg-height.png, the terrain of the bike ride.

Downloads the open Terrarium elevation tiles (Mapzen / AWS Open Data, free to use)
for the area in assets/game/salzburg.js and samples them into a GRID x GRID map of
heights in whole metres, stored in a PNG: height = red * 256 + green
(north at the top, like a map).

    pip install numpy pillow
    python3 tools/terrain.py
"""
import io, urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

WEST, EAST, SOUTH, NORTH = 12.93, 13.19, 47.672, 47.847  # keep in sync with AREA in salzburg.js
GRID = 385
ZOOM = 13
TILES = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
OUT = Path(__file__).resolve().parent.parent / "assets/game/salzburg-height.png"


def tile_xy(lon, lat):
    n = 2 ** ZOOM
    return (lon + 180) / 360 * n, (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * n


def fetch(x, y):
    with urllib.request.urlopen(TILES.format(z=ZOOM, x=x, y=y)) as r:
        rgb = np.asarray(Image.open(io.BytesIO(r.read())).convert("RGB"), dtype=np.float64)
    return rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768  # Terrarium encoding


def main():
    x0, y0 = map(int, tile_xy(WEST, NORTH))
    x1, y1 = map(int, tile_xy(EAST, SOUTH))
    mosaic = np.vstack([np.hstack([fetch(x, y) for x in range(x0, x1 + 1)]) for y in range(y0, y1 + 1)])

    lon = np.linspace(WEST, EAST, GRID)
    lat = np.linspace(NORTH, SOUTH, GRID)
    tx, ty = np.broadcast_arrays(*tile_xy(lon[None, :], lat[:, None]))
    px, py = (tx - x0) * 256 - 0.5, (ty - y0) * 256 - 0.5  # pixel centres
    ix, iy = px.astype(int), py.astype(int)
    fx, fy = px - ix, py - iy
    h = (mosaic[iy, ix] * (1 - fx) * (1 - fy) + mosaic[iy, ix + 1] * fx * (1 - fy)
         + mosaic[iy + 1, ix] * (1 - fx) * fy + mosaic[iy + 1, ix + 1] * fx * fy)

    h16 = np.clip(np.round(h), 0, 65535).astype(np.uint16)
    rgb = np.stack([h16 >> 8, h16 & 255, np.zeros_like(h16)], axis=-1).astype(np.uint8)
    Image.fromarray(rgb, "RGB").save(OUT)
    print(f"{OUT.name}: {GRID}x{GRID}, {h.min():.0f}–{h.max():.0f} m")


if __name__ == "__main__":
    main()
