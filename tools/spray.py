"""
The pink spray behind the statement: spray paint over sheets of paper that were taken away again,
so every trace has one soft side and one cut edge.
Run:  pip install numpy scipy pillow   then   python3 tools/spray.py assets/img
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

PINK = (232, 84, 154)
GRAIN = .5   # how much of the paint sits in single droplets

# Positions in shares of width and height. A stroke is a line of points with a radius (share of the width) and a density;
# a sheet is a centre, a size and a turn in degrees. Each sheet covers all strokes sprayed with it.
WIDE = dict(size=(1800, 1060), layers=[
    dict(strokes=[([(.02, .30), (.20, .17), (.44, .10), (.68, .09)], .030, 1.9), ([(.66, .08), (.75, .30), (.80, .58)], .034, 2.0)],
         sheets=[(.42, .47, .58, .60, -7)]),
    dict(strokes=[([(.16, .80), (.40, .74), (.64, .62), (.84, .50)], .026, 1.7), ([(.60, .66), (.74, .82), (.97, .93)], .040, 1.3)],
         sheets=[(.40, .98, .62, .36, -12), (1.0, .60, .26, .46, 22)]),
])
TALL = dict(size=(900, 1900), layers=[
    dict(strokes=[([(.0, .16), (.40, .09), (.86, .055)], .060, 1.8), ([(.86, .06), (.90, .22), (.80, .42)], .070, 1.9)],
         sheets=[(.36, .27, .92, .32, -9)]),
    dict(strokes=[([(.04, .66), (.45, .56), (.86, .43)], .055, 1.6), ([(.40, .60), (.66, .74), (.98, .84)], .080, 1.2)],
         sheets=[(.14, .80, .90, .24, -16)]),
])


def distance_to_line(points, shape):
    h, w = shape
    line = np.ones(shape, bool)
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        t = np.linspace(0, 1, 4000)
        x, y = (x0 + (x1 - x0) * t) * w, (y0 + (y1 - y0) * t) * h
        ok = (x >= 0) & (x < w) & (y >= 0) & (y < h)
        line[y[ok].astype(int), x[ok].astype(int)] = False
    return distance_transform_edt(line)


def sheet_mask(sheet, shape):
    """1 where the paper lies, with a hair of paint creeping under its edge"""
    h, w = shape
    cx, cy, sw, sh, turn = sheet
    y, x = np.mgrid[:h, :w]
    a = np.radians(turn)
    x, y = x - cx * w, y - cy * h
    u, v = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a)
    inside = np.minimum(sw * w / 2 - abs(u), sh * h / 2 - abs(v))
    return np.clip(inside / 5 + .5, 0, 1)


def spray(layout, rng):
    w, h = layout["size"]
    paint = np.zeros((h, w))
    uneven = gaussian_filter(rng.normal(size=(h, w)), 60)
    uneven = 1 + .35 * uneven / uneven.std()
    for layer in layout["layers"]:
        fresh = np.zeros((h, w))
        for points, radius, density in layer["strokes"]:
            d = distance_to_line(points, (h, w)) / (radius * w)
            fresh += density * (np.exp(-d ** 2 / 1.6) + .16 * np.exp(-d / 1.7))   # the jet and the mist around it
        for sheet in layer["sheets"]:
            fresh *= 1 - sheet_mask(sheet, (h, w)) * .985
        paint += fresh * np.clip(uneven, .3, 2)
    cover = 1 - np.exp(-paint)
    # nothing may be cut off at the border of the picture
    y, x = np.mgrid[:h, :w]
    border = np.clip(np.minimum(y, h - y) / (h * .1), 0, 1)
    cover *= border
    droplets = gaussian_filter(rng.random((h, w)), .6)
    droplets = (droplets - droplets.mean()) / droplets.std() * .29 + .5
    alpha = cover * (1 - GRAIN) + np.clip((cover - droplets) * 4 + .5, 0, 1) * GRAIN
    alpha *= border
    # few steps make the file small; the noise before rounding keeps them invisible
    return np.clip(np.round(alpha * 24 + (rng.random((h, w)) - .5) * (cover > .004)), 0, 24) / 24


rng = np.random.default_rng(5)
for name, layout in (("spray", WIDE), ("spray-tall", TALL)):
    alpha = spray(layout, rng)
    picture = np.zeros((*alpha.shape, 4), np.uint8)
    picture[..., :3] = PINK
    picture[..., 3] = alpha * 255
    Image.fromarray(picture, "RGBA").save(f"{sys.argv[1]}/{name}.webp", quality=60, alpha_quality=60, method=4)
