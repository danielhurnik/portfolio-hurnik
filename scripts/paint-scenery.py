"""Paints the scenery behind and under the 3D ironworks.

Everything here is generated, so there are no photo licences to track.
Run: python scripts/paint-scenery.py   (needs numpy, scipy and Pillow)

  panorama-day.webp, panorama-night.webp   180 degrees of sky, Beskydy mountains and Ostrava
  trees.webp                               four trees for the billboards
  grass.webp, yard.webp                    repeating ground textures
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

OUT = Path(__file__).parent.parent / "src" / "scene" / "scenery"
W, H = 4096, 768
PX = W / 180  # pixels per degree
LOW = -1.5  # elevation of the bottom edge, in degrees
rng = np.random.default_rng(1828)  # the year the Vitkovice ironworks was founded


def rgb(code):
    return np.array([int(code[i : i + 2], 16) for i in (1, 3, 5)], float) / 255


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(h, w, size, seed, rough=1.9, stretch=1.0):
    """Repeating fractal noise in 0..1. `size` is the largest feature in pixels."""
    r = np.random.default_rng(seed)
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]
    f = np.sqrt((fy * stretch) ** 2 + fx**2)
    amp = 1 / np.maximum(f, 1 / size) ** rough
    amp[f < 0.35 / size] *= 0.2
    field = np.fft.irfft2(np.fft.rfft2(r.standard_normal((h, w))) * amp, s=(h, w))
    lo, hi = np.percentile(field, [1, 99])
    return np.clip((field - lo) / (hi - lo), 0, 1)


def over(base, colour, alpha):
    return base + (colour - base) * alpha[..., None]


yy, xx = np.mgrid[0:H, 0:W].astype(float)
elev = LOW + (H - yy) / PX


def puffs(shape, blobs, seed, warp=0.4, soft=1.3):
    """Overlapping lit spheres with ragged edges. Returns coverage and normals."""
    h, w = shape
    n1, n2 = noise(h, w, 90, seed, 1.7) - 0.5, noise(h, w, 90, seed + 1, 1.7) - 0.5
    top, cover = np.full(shape, -1e4), np.zeros(shape)
    for cx, cy, cz, r in blobs:
        x0, x1 = int(max(0, cx - r * 1.6)), int(min(w, cx + r * 1.6))
        y0, y1 = int(max(0, cy - r * 1.6)), int(min(h, cy + r * 1.6))
        if x1 <= x0 or y1 <= y0:
            continue
        gy, gx = np.mgrid[y0:y1, x0:x1].astype(float)
        dx = gx - cx + n1[y0:y1, x0:x1] * r * warp * 2
        dy = gy - cy + n2[y0:y1, x0:x1] * r * warp * 2
        d2 = (dx * dx + dy * dy) / (r * r)
        z = cz + r * np.sqrt(np.clip(1 - d2, 0, 1))
        inside = d2 < 1
        t = top[y0:y1, x0:x1]
        t[inside] = np.maximum(t[inside], z[inside])
        c = cover[y0:y1, x0:x1]
        np.maximum(c, step(1.0, 0.72, np.sqrt(d2)), out=c)
    top = np.where(cover > 0, top, np.nan)
    filled = np.where(np.isnan(top), np.nanmin(top) if np.isfinite(np.nanmin(top)) else 0, top)
    gy, gx = np.gradient(gaussian_filter(filled, soft))
    length = np.sqrt(gx**2 + gy**2 + 1)
    return cover, -gx / length, gy / length, 1 / length


def cloud_layer():
    blobs = []
    banks = [(330, 7, 300, 120), (980, 11.5, 240, 105), (1500, 5.2, 330, 80), (2060, 9.5, 300, 135), (2700, 5.5, 380, 95), (3230, 12.5, 220, 90), (3720, 7.5, 330, 130)]
    for bx, e, half, tall in banks:
        base = H - (e - LOW) * PX
        for _ in range(int(half / 1.7)):
            u = np.clip(rng.normal(0, 0.42), -1, 1)
            room = tall * (1 - abs(u) ** 1.5) * (0.65 + 0.35 * np.sin(u * 7 + bx))
            up = rng.random() ** 1.25 * room
            r = (13 + rng.random() * 24) * (1.15 - 0.55 * up / tall) * (1.1 - 0.5 * abs(u))
            blobs.append((bx + u * half, base - up - r * 0.35, rng.normal(0, 14), r))
    return puffs((H, W), blobs, 7, 0.24, 2.6)


def ridge(seed, height, vary, size):
    r = np.random.default_rng(seed)
    f = np.fft.rfftfreq(W)
    line = np.fft.irfft(np.fft.rfft(r.standard_normal(W)) / np.maximum(f, 1 / size) ** 1.5, W)
    line = (line - line.min()) / np.ptp(line)
    return height + vary * line


CLOUDS = cloud_layer()
MOUNTAINS = [  # seed, height, variation, feature size, haze
    (3, 4.6, 3.6, 900, 0.8),
    (9, 3.4, 2.6, 640, 0.58),
    (14, 2.2, 1.9, 420, 0.36),
]


TALL = 1.45


def city():
    """Skyline mask and lit windows, drawn at double size."""
    k = 2
    body = Image.new("L", (W * k, H * k), 0)
    lights = Image.new("L", (W * k, H * k), 0)
    d, l = ImageDraw.Draw(body), ImageDraw.Draw(lights)
    r = np.random.default_rng(5)
    ground = H - (0.2 - LOW) * PX

    def box(x0, x1, top, tone):
        top = top * TALL
        d.rectangle([x0 * k, (ground - top) * k, x1 * k, H * k], fill=int(tone))

    def windows(x0, x1, top, sx, sy, share):
        top = top * TALL
        for wx in np.arange(x0 + 2, x1 - 2, sx):
            for wy in np.arange(ground - top + 3, ground - 6, sy):
                if r.random() < share:
                    l.rectangle([wx * k, wy * k, wx * k + 2, wy * k + 2], fill=int(120 + r.random() * 135))

    x = 0.0
    while x < W:  # blocks of flats in groups, lower houses between them
        if r.random() < 0.3:
            for _ in range(r.integers(2, 6)):
                w, h = 16 + r.random() * 34, 26 + r.random() * 34
                box(x, x + w, h, 150 + r.random() * 60)
                windows(x, x + w, h, 5, 6, 0.42)
                x += w + 5 + r.random() * 14
        else:
            w, h = 14 + r.random() * 30, 8 + r.random() * 14
            box(x, x + w, h, 170 + r.random() * 60)
            d.polygon([(x * k, (ground - h * TALL) * k), ((x + w / 2) * k, (ground - h * TALL - 9) * k), ((x + w) * k, (ground - h * TALL) * k)], fill=200)
            windows(x, x + w, h, 7, 7, 0.35)
            x += w * 0.8 + r.random() * 16
    for cx, h, w in [(420, 92, 7), (456, 78, 6), (1290, 104, 7), (2480, 86, 7), (2530, 98, 7), (3560, 90, 6)]:
        d.polygon([((cx - w) * k, ground * k), ((cx - w * 0.55) * k, (ground - h) * k), ((cx + w * 0.55) * k, (ground - h) * k), ((cx + w) * k, ground * k)], fill=215)
        l.ellipse([cx * k - 3, (ground - h) * k - 3, cx * k + 3, (ground - h) * k + 3], fill=254)
    # New City Hall with its viewing tower, and the cathedral's twin spires.
    box(1720, 1810, 34, 205); windows(1720, 1810, 34, 6, 6, 0.6)
    box(1757, 1773, 112, 220); box(1751, 1779, 82, 220); windows(1751, 1779, 82, 5, 6, 0.7)
    d.line([(1765 * k, (ground - 112 * TALL) * k), (1765 * k, (ground - 134 * TALL) * k)], fill=220, width=3)
    for sx in (2960, 2992):
        box(sx, sx + 15, 58, 215)
        d.polygon([(sx * k, (ground - 58 * TALL) * k), ((sx + 7.5) * k, (ground - 92 * TALL) * k), ((sx + 15) * k, (ground - 58 * TALL) * k)], fill=215)
    box(2966, 3002, 34, 215)
    small = lambda im: np.asarray(im.resize((W, H), Image.LANCZOS), float) / 255
    return small(body), small(lights)


CITY, WINDOWS = city()


def forest():
    blobs = []
    r = np.random.default_rng(21)
    line = ridge(33, 0.55, 1.35, 260)
    for row in range(5):
        for x in np.arange(-10, W + 10, 9):
            top = line[int(np.clip(x, 0, W - 1))] - row * 0.42 + r.normal(0, 0.13)
            blobs.append((x + r.normal(0, 5), H - (top - LOW) * PX, row * 14 + r.normal(0, 3), 9 + r.random() * 9))
    cover, nx, ny, nz = puffs((H, W), blobs, 40, 0.55)
    under = elev < np.minimum(line - 1.2, 0.4)[None]
    return np.maximum(cover, under), nx, ny, nz


FOREST = forest()


def panorama(night):
    if night:
        top, mid, low, haze = map(rgb, ("#050d22", "#102a4d", "#3b5a78", "#2c4a62"))
        lit, shade, rock, wood_l, wood_d = map(rgb, ("#7690b4", "#1e3353", "#16304a", "#24474c", "#0a1c25"))
    else:
        top, mid, low, haze = map(rgb, ("#3f97cf", "#8fcbe6", "#f6ead0", "#cfe0e2"))
        lit, shade, rock, wood_l, wood_d = map(rgb, ("#fffaf0", "#92b3d3", "#3f7486", "#86a94e", "#2c5744"))
    img = over(np.broadcast_to(low, (H, W, 3)).copy(), mid, step(0.5, 11, elev))
    img = over(img, top, step(9, 32, elev))
    if night:
        # Stars, a faint Milky Way, the moon and the glow of the city.
        r = np.random.default_rng(77)
        band = np.exp(-(((elev - 17 - (xx - 1500) * 0.006) / 5.5) ** 2)) * noise(H, W, 300, 71, 1.6)
        img = over(img, rgb("#8fa6d8"), band * 0.28)
        stars = np.zeros((H, W))
        n = 3600
        ys, xs = (r.random(n) ** 1.2 * H * 0.86).astype(int), r.integers(0, W, n)
        stars[ys, xs] = r.random(n) ** 5
        spread = stars + gaussian_filter(stars, 0.8) * 3.2
        img += (np.clip(spread, 0, 1) * step(4, 11, elev))[..., None] * rgb("#fff4dd")
        mx, my, mr = 2900, 205, 27
        d = np.hypot(xx - mx, yy - my)
        img += (np.exp(-d / 85) * 0.3)[..., None] * rgb("#cfe0ff")
        craters = 0.82 + 0.18 * noise(H, W, 40, 72, 1.5)
        img = over(img, rgb("#fdf3d6") * craters[..., None], step(mr + 1, mr - 1, d))
        img += (np.exp(-np.maximum(elev, 0) / 2.6) * 0.16)[..., None] * rgb("#ff9d52")
    else:
        img = over(img, rgb("#ffffff"), step(0.52, 1.0, noise(H, W, 900, 61, 1.8, 0.16)) * step(8, 20, elev) * 0.45)

    cover, nx, ny, nz = CLOUDS
    light = np.clip(-0.5 * nx + 0.72 * ny + 0.42 * nz, 0, 1)
    light = np.clip(light * 1.15 + (noise(H, W, 70, 62, 1.7) - 0.5) * 0.16, 0, 1)
    body = shade + (lit - shade) * step(0.2, 0.92, light)[..., None]
    body = over(body, low, step(12, 3, elev) * 0.42)
    img = over(img, body, cover * (0.85 if night else 0.96))

    for i, (seed, height, vary, size, hazy) in enumerate(MOUNTAINS):
        line = ridge(seed, height, vary, size) + (noise(1, W, 40, seed + 5)[0] - 0.5) * 0.16
        folds = noise(H, W, 210 - i * 40, seed + 50, 1.75, 0.65)
        gy, gx = np.gradient(gaussian_filter(folds, 1.5) * 46)
        lightness = np.clip(0.5 - gx * 0.75 + gy * 0.35, 0, 1)
        woods = noise(H, W, 16, seed + 60, 1.1)
        colour = rock * (0.62 + 0.62 * lightness + 0.2 * (woods - 0.5))[..., None]
        if i and not night:
            meadow = step(0.6, 0.72, noise(H, W, 120, seed + 70, 1.8, 0.5))
            colour = over(colour, rgb("#a3b56a") * (0.75 + 0.4 * lightness)[..., None], meadow * 0.55)
        down = np.clip((line[None] - elev) / np.maximum(line[None], 0.1), 0, 1)
        colour = over(colour, haze, np.clip(hazy + down**1.6 * 0.42, 0, 0.94))
        img = over(img, colour, step(-0.03, 0.03, line[None] - elev))
        if i == 0:  # the transmitter on Lysa hora
            px = int(np.argmax(line[1200:3000]) + 1200)
            base = H - (line[px] - LOW) * PX
            for hw, h in ((3, 15), (1, 31)):
                m = (abs(xx - px) <= hw) & (yy < base + 2) & (yy > base - h)
                img = over(img, over(rock[None], haze, np.array([0.5])), m * 0.9)
            if night:
                img += (np.exp(-np.hypot(xx - px, yy - base + 31) / 2.2))[..., None] * rgb("#ff5a3c")

    # Ema, the slag heap that still smokes.
    ex, eh = 1010, 3.5
    cone = eh - np.abs(xx - ex) / PX * 0.52 + (noise(H, W, 60, 81) - 0.5) * 0.35
    side = step(-60, 60, xx - ex)
    ema = over(rgb("#8a8266" if not night else "#28404c") * np.ones((H, W, 1)), rgb("#5b6656" if not night else "#122a38"), side * 0.8)
    ema = ema * (0.8 + 0.4 * noise(H, W, 26, 82, 1.3))[..., None]
    img = over(img, over(ema, haze, 0.3 + 0.3 * step(2, 0, elev)), step(-0.03, 0.03, cone - elev))
    steam = noise(H, W, 60, 83, 1.6) * np.exp(-(((xx - ex - (elev - eh) * 26) / (7 + np.maximum(elev - eh, 0) * 13)) ** 2)) * step(eh - 0.4, eh + 0.2, elev) * step(eh + 3.6, eh + 0.5, elev)
    img = over(img, lit, steam * 0.75)

    tone = rgb("#e4d2b4" if not night else "#1b3247")
    walls = np.where(CITY[..., None] > 0, tone * (0.62 + 0.42 * CITY[..., None]), tone)
    if not night:
        walls = over(walls, rgb("#b5674f"), step(0.74, 0.76, noise(1, W, 260, 92, 1.2)) * np.ones((H, W)) * 0.45)
        walls = over(walls, rgb("#4d6672"), np.clip(WINDOWS, 0, 1) * 0.5)
    img = over(img, over(walls, haze, np.full((H, W), 0.4)), step(0.35, 0.6, CITY))
    if night:
        img += (WINDOWS * 0.95)[..., None] * rgb("#ffcf7d") + (gaussian_filter(WINDOWS, 3) * 1.1)[..., None] * rgb("#ff9a3d")

    cover, nx, ny, nz = FOREST
    light = np.clip(-0.45 * nx + 0.7 * ny + 0.35 * nz + (noise(H, W, 7, 95, 0.8) - 0.5) * 0.5, 0, 1)
    leaves = wood_d + (wood_l - wood_d) * step(0.1, 0.9, light)[..., None]
    leaves = over(leaves, haze, 0.1 + 0.2 * step(0.9, -0.3, elev))
    img = over(img, leaves, cover)
    grain = np.random.default_rng(3).normal(0, 0.006, (H, W, 1))
    return np.clip(img + grain, 0, 1)


def trees():
    """Four trees: painted leaf by leaf over lit clumps."""
    size, k = 512, 2
    sheet = Image.new("RGBA", (size * 4 * k, size * k))
    for t in range(4):
        r = np.random.default_rng(100 + t)
        tall = [1.0, 1.12, 0.86, 1.22][t]
        wide = [1.0, 0.8, 1.18, 0.6][t]
        im = Image.new("RGBA", (size * k, size * k))
        d = ImageDraw.Draw(im)
        cx, foot = size * k / 2, size * k * 0.985
        crown_y = foot - size * k * 0.37 * tall ** 0.6
        for side in (-1, 0, 1, 0.5, -0.5):  # trunk and boughs
            end = (cx + side * 150 * wide, crown_y - 60 + abs(side) * 60)
            for i in range(40):
                s = i / 39
                x = cx + (end[0] - cx) * s**1.7 + np.sin(s * 5 + t) * 7
                y = foot + (end[1] - foot) * s
                w = (30 if side == 0 else 22) * (1 - s * 0.75) + 14 * max(0, 0.12 - s) * 8
                d.ellipse([x - w, y - w, x + w, y + w], fill=(86, 62, 50, 255))
                d.ellipse([x - w, y - w, x - w * 0.1, y + w * 0.6], fill=(122, 92, 70, 255))
        clumps = []
        for _ in range(58):
            a, q = r.random() * 6.28, r.random() ** 0.55
            clumps.append((cx + np.cos(a) * q * 290 * wide, crown_y - 110 + np.sin(a) * q * 262 * tall ** 0.5, 48 + r.random() * 52, r.normal(0, 1)))
        clumps.sort(key=lambda c: c[3])
        hue = [(0.46, 0.57, 0.28), (0.4, 0.53, 0.29), (0.52, 0.57, 0.29), (0.33, 0.48, 0.3)][t]
        for x, y, rad, _ in clumps:
            for ring in range(3):  # dark leaves first, sunlit ones last
                for _ in range(int(rad * (3.4 - ring * 0.9))):
                    a, q = r.random() * 6.28, r.random() ** 0.5
                    ox, oy = np.cos(a) * q, np.sin(a) * q
                    sun = np.clip(-0.5 * ox - 0.75 * oy + 0.3, -0.4, 1)
                    if sun < [-1, 0.05, 0.5][ring]:
                        continue
                    b = [0.42, 0.72, 1.06][ring] + sun * 0.16 + r.normal(0, 0.05) - 0.16 * (y - crown_y + 90) / 300
                    c = tuple(int(np.clip(v * b + e, 0, 1) * 255) for v, e in zip(hue, (0.05 * ring, 0.05 * ring, 0.035 * (2 - ring))))
                    lx, ly, s = x + ox * rad, y + oy * rad * 0.86, 5 + r.random() * 7
                    d.ellipse([lx - s * 1.3, ly - s * 0.8, lx + s * 1.3, ly + s * 0.8], fill=(*c, 255))
        sheet.paste(im, (t * size * k, 0))
    small = sheet.resize((size * 4, size), Image.LANCZOS)
    a = np.asarray(small, float) / 255
    # Bleed the leaf colour outwards, so the edges have no dark fringe.
    alpha = a[..., 3:]
    soft = gaussian_filter(a[..., :3] * alpha, (6, 6, 0)) / np.maximum(gaussian_filter(alpha, (6, 6, 0)), 1e-3)
    colour = np.where(alpha > 0.9, a[..., :3], soft)
    return np.concatenate([np.clip(colour, 0, 1), alpha], -1)


def grass():
    n = 1024
    a, b, c = noise(n, n, 420, 201), noise(n, n, 90, 202, 1.5), noise(n, n, 10, 203, 0.7)
    img = over(np.broadcast_to(rgb("#6f9440"), (n, n, 3)).copy(), rgb("#a3b257"), step(0.35, 0.8, a) * 0.75)
    img = over(img, rgb("#4e7a3c"), step(0.55, 0.9, b) * 0.6)
    img = over(img, rgb("#c0ad6c"), step(0.74, 0.95, noise(n, n, 260, 204)) * 0.6)
    im = Image.fromarray((np.clip(img * (0.86 + 0.28 * c)[..., None], 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(im, "RGBA")
    r = np.random.default_rng(205)
    for _ in range(15000):  # brush strokes
        x, y, s = r.integers(0, n), r.integers(0, n), 4 + r.random() * 10
        g = r.random()
        tone = (150 + int(60 * g), 178 + int(40 * g), 84, 70) if g > 0.45 else (52, 88, 44, 80)
        for ox in (0, -n):
            for oy in (0, n):
                d.line([(x + ox, y + oy), (x + ox + r.normal(0, 3), y + oy - s)], fill=tone, width=2)
    return np.asarray(im, float) / 255


def yard():
    n = 1024
    img = over(np.broadcast_to(rgb("#b7a98c"), (n, n, 3)).copy(), rgb("#8f8674"), step(0.4, 0.85, noise(n, n, 400, 301)) * 0.7)
    img = over(img, rgb("#a0613f"), step(0.66, 0.95, noise(n, n, 210, 302)) * 0.4)
    img = over(img, rgb("#6f8a4a"), step(0.76, 0.92, noise(n, n, 150, 303, 1.5)) * 0.7)
    cracks = np.abs(noise(n, n, 230, 304, 1.5) - 0.5)
    img = over(img, rgb("#5d5649"), step(0.012, 0.002, cracks) * 0.65)
    img = img * (0.84 + 0.32 * noise(n, n, 7, 305, 0.6))[..., None]
    for i in range(0, n, 256):  # concrete slabs
        img[i : i + 2] *= 0.8
        img[:, i : i + 2] *= 0.8
    return np.clip(img, 0, 1)


def save(name, data, quality):
    path = OUT / name
    Image.fromarray((data * 255 + 0.5).astype(np.uint8)).save(path, quality=quality, method=6)
    print(f"{name}: {path.stat().st_size / 1024:.0f} kB")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    save("panorama-day.webp", panorama(False), 80)
    save("panorama-night.webp", panorama(True), 80)
    save("trees.webp", trees(), 80)
    save("grass.webp", grass(), 62)
    save("yard.webp", yard(), 62)
