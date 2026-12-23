"""
Draws the stamp on the contact page: pink woven cloth with the logo stitched on, holes along the edge.
Needs numpy, scipy and Pillow, and the logo as a black on white picture (assets/logo/mark.svg, 1000 px).
Run:  python3 tools/stamp.py mark.png assets/img/stamp.webp
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d

W, H, SS = 500, 600, 2          # size of the picture, drawn SS times larger
THREADS = 50                    # across the width
HOLES = 11                      # along the width
PINK, CREAM = np.array([232, 84, 154.]), np.array([253, 246, 238.])

w, h = W * SS, H * SS
rng = np.random.default_rng(4)
y, x = np.mgrid[0:h, 0:w].astype(np.float32)

# threads are never quite straight
wobble = lambda n, axis: gaussian_filter1d(rng.normal(size=(h, w)), 60, axis=axis) * n
t = w / THREADS
u, v = (x + wobble(12, 0)) / t, (y + wobble(12, 1)) / t
i, j = np.floor(u).astype(int), np.floor(v).astype(int)
fu, fv = u - i - .5, v - j - .5                  # -.5 to .5 inside a thread

# plain weave: warp and weft take turns on top; a thread is round across and dips at both ends
warp = (i + j) % 2 == 0
across, along = np.where(warp, fu, fv), np.where(warp, fv, fu)
height = np.sqrt(np.clip(1 - (across * 2) ** 2, 0, 1)) * (1 - (along * 2) ** 2 * .45)
tone = np.where(warp, rng.normal(0, .045, 400)[i % 400], rng.normal(0, .045, 400)[j % 400])
fibre = np.where(warp, gaussian_filter1d(rng.normal(size=(h, w)), 7, axis=0), gaussian_filter1d(rng.normal(size=(h, w)), 7, axis=1))
light = .56 + .5 * height + tone + fibre * .16 + np.where(warp, .03, -.03)
cloth = PINK * light[..., None]

# the logo in satin stitch: raised, with fine diagonal threads
size = int(w * .7)
mark = Image.open(sys.argv[1]).convert("L").resize((size, size), Image.LANCZOS)
mask = np.zeros((h, w)); top, left = (h - size) // 2, (w - size) // 2
mask[top:top + size, left:left + size] = 1 - np.asarray(mark) / 255
ragged = gaussian_filter(rng.normal(size=(h, w)), 2.5) * 1.1
inside = gaussian_filter(mask, 2) + ragged * .5 > .42
depth = np.minimum(distance_transform_edt(inside), 9) / 9
gy, gx = np.gradient(gaussian_filter(depth, 2))
stitch = np.sin((x + y * .55) / 7.5 * 2 * np.pi)
thread = CREAM * (.9 + .13 * stitch * (.6 + .4 * depth) + .04 * depth + np.clip(-(gx + gy) * -1.1, -.14, .1))[..., None]
shadow = gaussian_filter(np.roll(inside.astype(float), (7, 5), (0, 1)), 5)
edge = gaussian_filter(inside.astype(float), .9)[..., None]
rgb = cloth * (1 - .5 * shadow)[..., None] * (1 - edge) + thread * edge

# perforated edge
step = w / HOLES
rows = round(h / step)
near = lambda p, s: np.abs((p / s + .5) % 1 - .5) * s   # distance to the next hole
sides = np.minimum(np.hypot(near(x, step), np.minimum(y, h - y)), np.hypot(near(y, h / rows), np.minimum(x, w - x)))
alpha = np.clip((sides - step * .3 + ragged * 2) / 2 + .5, 0, 1)
rgb *= (.82 + .18 * np.clip((sides - step * .3) / 12, 0, 1))[..., None]   # the cloth bends down at the edge

out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
Image.fromarray(out, "RGBA").resize((W, H), Image.LANCZOS).save(sys.argv[2], quality=82, method=6)
