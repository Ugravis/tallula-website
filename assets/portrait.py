"""Turns a photograph into stained glass: cells that follow its shapes, one colour each, paper between them.

Usage: python assets/portrait.py <photograph> <out.png>
The result lives in the database, never in the repository (see scripts/seed.ts).
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom

SMALL, BIG, CELLS = 270, 1080, 11
# Light becomes one of the glasses of the site, from the dark of the cave to its brightest stone
GLASS = np.array([[int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)] for h in ("150f33", "2a1a5e", "5a2fa8", "a13cc4", "e04fbe", "ff86bd", "ffc3c9")])
src = Image.open(sys.argv[1]).convert("RGB")
rgb = np.asarray(src.resize((SMALL, SMALL), Image.LANCZOS), float) / 255
soft = np.stack([gaussian_filter(rgb[..., c], 1.6) for c in range(3)], -1)
rng = np.random.default_rng(4)

# Cells: k-means on place and colour, so that borders settle on the edges of the picture
step = SMALL / CELLS
gy, gx = np.mgrid[0:CELLS, 0:CELLS]
cy = ((gy + 0.5) * step + rng.uniform(-0.3, 0.3, gy.shape) * step).ravel()
cx = ((gx + 0.5 + (gy % 2) * 0.4 - 0.2) * step + rng.uniform(-0.3, 0.3, gx.shape) * step).ravel()
yy, xx = np.mgrid[0:SMALL, 0:SMALL].astype(float)
feat = np.stack([yy.ravel(), xx.ravel(), *(soft[..., c].ravel() * step * 2.1 for c in range(3))], 1)
mid = np.stack([cy, cx, *(soft[np.clip(cy, 0, SMALL - 1).astype(int), np.clip(cx, 0, SMALL - 1).astype(int), c] * step * 2.1 for c in range(3))], 1)
for _ in range(14):
    d = ((feat[:, None, :] - mid[None]) ** 2).sum(-1)
    lab = d.argmin(1)
    for k in range(len(mid)):
        m = lab == k
        if m.any(): mid[k] = feat[m].mean(0)
lab = lab.reshape(SMALL, SMALL)

# Smooth outlines at full size: each cell is a soft bump, the highest one wins
f = BIG / SMALL
best = np.full((BIG, BIG), -1.0)
second = best.copy()
win = np.zeros((BIG, BIG), int)
for k in range(len(mid)):
    s = zoom(gaussian_filter((lab == k).astype(float), 2.9), f, order=1)
    up = s > best
    second = np.where(up, best, np.maximum(second, s))
    win = np.where(up, k, win)
    best = np.where(up, s, best)
edge = np.zeros((BIG, BIG), bool)
edge[1:] |= win[1:] != win[:-1]
edge[:, 1:] |= win[:, 1:] != win[:, :-1]
yy, xx = np.mgrid[0:BIG, 0:BIG]
radius = np.hypot(yy - BIG / 2 + 0.5, xx - BIG / 2 + 0.5)
rim = BIG / 2 - 26 - radius
dist = np.minimum(distance_transform_edt(~edge), rim)

out = np.zeros((BIG, BIG, 3))
grain = gaussian_filter(rng.normal(size=(BIG, BIG)), (3, 26))
grain /= grain.std()
glow = np.asarray(src.resize((BIG, BIG), Image.LANCZOS), float) / 255
glow = np.stack([gaussian_filter(glow[..., c], 9) for c in range(3)], -1)
rank = rgb.reshape(-1, 3) @ (0.45, 0.15, 0.4)
for k in range(len(mid)):
    m = lab == k
    if not m.any(): continue
    c = rgb[m].mean(0)
    at = (rank < c @ (0.45, 0.15, 0.4)).mean() * (len(GLASS) - 1) + rng.uniform(-0.35, 0.35)
    at = np.clip(at, 0, len(GLASS) - 1.001)
    pane = GLASS[int(at)] * (1 - at % 1) + GLASS[int(at) + 1] * (at % 1)
    c = pane * 0.86 + c * 0.14
    out[win == k] = c
out = out * (0.86 + 0.28 * glow.max(-1, keepdims=True))
bevel = np.clip(dist / 26, 0, 1)
out *= (0.72 + 0.36 * bevel + 0.035 * grain)[..., None]
out += (np.exp(-((dist - 6.5) ** 2) / 5) * 0.16 * (xx + yy < BIG * 1.02))[..., None]
alpha = np.clip(dist - 4.5, 0, 1)
ring = np.clip(np.minimum(BIG / 2 - 2 - radius, radius - (BIG / 2 - 16)), 0, 1)
out = np.where(ring[..., None] > 0, np.array([0.88, 0.36, 0.78]), out)
alpha = np.maximum(alpha * (rim > 0), ring)
Image.fromarray((np.clip(np.dstack([out, alpha]), 0, 1) * 255).astype("uint8"), "RGBA").save(sys.argv[2])
