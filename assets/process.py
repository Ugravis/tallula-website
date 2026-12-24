"""Turns the source pictures and the Blender renders into what the site serves: public/media/*.webp.

Run: python assets/process.py [name ...]   (pillow, numpy, scipy)
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, REN, OUT = os.path.join(ROOT, "source"), os.path.join(ROOT, "renders"), os.path.join(ROOT, "..", "public", "media")
WIDTHS = (640, 1100, 1600)


def load(path):
    return np.asarray(Image.open(path).convert("RGB")).astype(np.float32) / 255


def lum(a):
    return a @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def save(name, a, widths=WIDTHS, q=82):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA" if a.shape[2] == 4 else "RGB")
    for w in widths:
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        if w > im.width: r = r.filter(ImageFilter.UnsharpMask(1.6, 60, 2))
        r.save(os.path.join(OUT, f"{name}-{w}.webp"), quality=q, method=6, alpha_quality=90)
    print(name, *(f"{w}:{os.path.getsize(os.path.join(OUT, f'{name}-{w}.webp')) // 1024}k" for w in widths))


def cut(a, floor=0.035, size=4, soft=2.6, hair=(0.16, 0.5), shrink=0):
    """Cuts a dark subject lit from behind out of its black background: the rim light draws a closed line, we fill it."""
    l = lum(a) ** 0.5
    edge = nd.gaussian_filter(l, 2.0) > floor ** 0.5
    pad = 40
    solid = nd.binary_closing(np.pad(edge, pad, mode="edge"), nd.generate_binary_structure(2, 2), iterations=size)[pad:-pad, pad:-pad]
    solid = nd.binary_fill_holes(np.pad(solid, ((0, 1), (0, 0)), constant_values=True))[:-1]
    disc = np.hypot(*np.mgrid[-6:7, -6:7]) <= 6
    solid = nd.binary_opening(np.pad(solid, pad, mode="edge"), disc)[pad:-pad, pad:-pad]
    lab, n = nd.label(solid)
    if n: solid = lab == 1 + np.argmax(nd.sum(solid, lab, range(1, n + 1)))
    if shrink: solid = nd.binary_erosion(np.pad(solid, pad, mode="edge"), iterations=shrink)[pad:-pad, pad:-pad]
    body = smooth(nd.gaussian_filter(solid.astype(np.float32), soft, mode="nearest"), 0.25, 0.95)
    return np.dstack([a, np.maximum(body, smooth(l, *hair))])  # whiskers and stray fur are kept by their own light


def cat():
    save("chat", cut(load(f"{SRC}/cat.png"), 0.02, 4, 3.4, (0.13, 0.42), 9), (800, 1280, 1600), 86)


def barrette():
    a = load(f"{SRC}/barrette.png")
    save("barrette-nuit", a)
    save("barrette-aube", on_dawn(a))


def on_dawn(a):
    """Puts a picture taken on black velvet on the pale morning table."""
    h, w = a.shape[:2]
    c = cut(a, 0.055, 7, 1.6, (0.42, 0.62), 1)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    base = np.array([0.925, 0.892, 0.937]) * (1 - 0.10 * smooth(y / h, 0.55, 1))[..., None]
    base = base + np.array([0.05, 0.03, 0.0]) * np.exp(-(((x / w - 0.75) / 0.5) ** 2 + ((y / h - 0.1) / 0.6) ** 2))[..., None]
    al = c[..., 3]
    shade = nd.gaussian_filter(nd.shift(al, (h * 0.05, w * 0.012)), h * 0.03) * 0.42
    base = base * (1 - shade[..., None] * np.array([0.9, 0.95, 0.75]))
    rgb = np.clip(a * 1.25 + 0.05, 0, 1) ** 0.72
    return np.clip(base * (1 - al[..., None]) + rgb * al[..., None], 0, 1)


def gate():
    a = load(f"{SRC}/gate.png")
    save("grille-nuit", a)
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y = x / w, y / h
    l = lum(a)[..., None]
    up = np.clip(a * 1.9, 0, 1) ** 0.52
    grey = lum(up)[..., None]
    up = np.clip(grey + (up - grey) * 1.25, 0, 1)
    # Morning mist: thick far down the street, thin on the gate
    r = np.random.default_rng(4)
    n = sum(nd.zoom(r.random((3 * 2**k, 5 * 2**k)), (h / (3 * 2**k), w / (5 * 2**k)), order=3)[:h, :w] / 2**k for k in range(4))
    n = (n - n.min()) / (n.max() - n.min())
    far = np.exp(-(((x - 0.12) / 0.34) ** 2 + ((y - 0.36) / 0.40) ** 2))
    # The sky is the smooth, bluish part that touches the top edge
    s = nd.gaussian_filter(a, (1.2, 1.2, 0))
    blue = (s[..., 2] - s[..., 0] > 0.034) & (s[..., 2] < 0.24) & (y < 0.34) & (x < 0.62)
    lab, _ = nd.label(nd.binary_opening(blue, iterations=1))
    top = np.unique(lab[:3]); sky = np.isin(lab, top[top > 0])
    sky = nd.gaussian_filter(nd.binary_closing(sky, iterations=2).astype(np.float32), 1.3)
    sky[:4] = sky[4]
    m = np.clip(0.16 + 0.60 * far + 0.22 * (n - 0.5), 0, 0.93)
    m = (m + (1 - m) * sky * 0.97)[..., None]
    mist = np.stack([0.93 - 0.10 * y, 0.87 - 0.07 * y, 0.93 - 0.03 * y], -1) + np.array([0.06, 0.02, -0.05]) * np.exp(-((x - 0.2) / 0.35) ** 2 - ((y - 0.25) / 0.3) ** 2)[..., None]
    save("grille-aube", up * (1 - m) + mist * m)


def renders():
    for f in sorted(os.listdir(REN)):
        name, mood = f[:-4].rsplit("-", 1)
        if mood not in ("night", "dawn"): continue
        fr = {"night": "nuit", "dawn": "aube"}[mood]
        im = Image.open(f"{REN}/{f}")
        a = np.asarray(im.convert("RGBA" if name == "roofs" else "RGB")).astype(np.float32) / 255
        if mood == "dawn" and name != "roofs":
            # The grey of the render becomes the paper of the dawn theme
            a[..., :3] = np.clip(a[..., :3] / np.median(a[: a.shape[0] // 8, ..., :3], (0, 1)), 0, 1.06) ** 1.35 * np.array([0.945, 0.915, 0.965])
            if name.startswith("note"): a[..., :3] = np.clip(a[..., :3] / 0.88, 0, 1)
        if name.startswith("note"):
            h, w = a.shape[:2]
            c = a[int(h * 0.20) : int(h * 0.20) + int(w * 0.72 * 9 / 7), int(w * 0.14) : int(w * 0.86), :3]
            if mood == "dawn": c = np.clip(c / np.maximum(0.5 * (c[:, :3].mean(1, keepdims=True) + c[:, -3:].mean(1, keepdims=True)), 0.3), 0, 1)
            y, x = np.mgrid[0 : c.shape[0], 0 : c.shape[1]]
            e = smooth(np.minimum(np.minimum(x, c.shape[1] - 1 - x) / c.shape[1], (c.shape[0] - 1 - y) / c.shape[0] * 0.8), 0, 0.07)[..., None]
            save(f"{name}-{fr}", c * e + (1 - e if mood == "dawn" else 0), (210,), 84)
        elif name == "roofs": save(f"toits-{fr}", a, (1100, 2200), 82)
        else: save(f"{NAMES.get(name, name)}-{fr}", a)


NAMES = {"locket": "medaillon", "mirror": "miroir", "perfume": "parfum", "keys": "cles", "bowl": "bol"}
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for f in sys.argv[1:] or ["cat", "barrette", "gate", "renders"]: globals()[f]()
