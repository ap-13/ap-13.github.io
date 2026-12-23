"""Rebuild the homepage sky images from public Pan-STARRS1 stack images.

    pip install numpy astropy opencv-python-headless
    python make-sky.py --download fits/     # fetches 12 files, about 800 MB
    python make-sky.py fits/ out/

Field: NGC 2170 and Mon R2. Filters g, i and y. North up, east left.
The site only needs the WebP files this writes. Nothing here runs during a build.
"""
import subprocess
import sys
import warnings
from pathlib import Path

import cv2
import numpy as np
from astropy.io import fits

warnings.filterwarnings("ignore")

CELLS, BANDS, BIN = ("037", "038", "047", "048"), "giy", 4
NAME = "rings.v3.skycell.1166.{cell}.stk.{band}.unconv.fits"
URL = "https://ps1images.stsci.edu/rings.v3.skycell/1166/{cell}/" + NAME

# Crop of the binned mosaic, counted from its top-left corner, and the output frame.
X0, Y0, W, H = 60, 560, 2720, 1530
FRAME = (2400, 1350)
SKY_NOISE = {"g": 0.0277, "i": 0.053, "y": 0.239}  # per binned pixel, counts per second


def blur(a, sigma):
    return cv2.GaussianBlur(a, (0, 0), sigma)


def load(path):
    """Undo the archive's asinh scaling, convert to a rate, and bin 4 by 4."""
    hdu = next(h for h in fits.open(path) if h.data is not None)
    head, data = hdu.header, hdu.data.astype("f4")
    data = head["BOFFSET"] + head["BSOFTEN"] * 2 * np.sinh(data * 0.4 * np.log(10))
    data /= head["EXPTIME"]
    rows, cols = (n // BIN for n in data.shape)
    data = data[: rows * BIN, : cols * BIN].reshape(rows, BIN, cols, BIN)
    good = np.isfinite(data).sum((1, 3))
    mean = np.nansum(data, axis=(1, 3)) / np.maximum(good, 1)
    return np.where(good >= 6, mean, np.nan).astype("f4"), head["CRPIX1"], head["CRPIX2"]


def mosaic(folder, band):
    """The four sky cells share one tangent projection, so they only need shifting."""
    tiles = [load(folder / NAME.format(cell=c, band=band)) for c in CELLS]
    left, low = max(t[1] for t in tiles), max(t[2] for t in tiles)
    spots = [(round((low - y) / BIN), round((left - x) / BIN)) for _, x, y in tiles]
    shape = tuple(max(s[k] + t[0].shape[k] for s, t in zip(spots, tiles)) for k in (0, 1))
    total, count = np.zeros(shape), np.zeros(shape)
    for (row, col), (tile, _, _) in zip(spots, tiles):
        area = np.s_[row : row + tile.shape[0], col : col + tile.shape[1]]
        both = (count[area] > 0) & np.isfinite(tile)
        if both.sum() > 500:  # match the background where cells overlap
            tile = tile + np.median((total[area] / np.maximum(count[area], 1))[both] - tile[both])
        ok = np.isfinite(tile)
        total[area][ok] += tile[ok]
        count[area][ok] += 1
    out = np.where(count > 0, total / np.maximum(count, 1), np.nan).astype("f4")
    out = out[::-1][Y0 : Y0 + H, X0 : X0 + W]
    return out - np.nanmedian(out)


def filled(a):
    """Give masked, saturated cores the brightness of their surroundings."""
    bad = ~np.isfinite(a)
    low = np.where(bad, -1e9, a).astype("f4")
    near = cv2.dilate(low, np.ones((13, 13)))
    return np.where(bad, np.where(near > -1e8, near, 0), a).astype("f4")


def quiet(a, noise):
    """Smooth empty sky, and leave stars and nebulae sharp."""
    base = np.clip(a, -4 * noise, 40 * noise)
    base = blur(cv2.medianBlur(cv2.medianBlur(base, 5), 5), 2.4)
    keep = blur(np.clip((blur(a, 0.8) - base) / noise / 1.6 - 0.45, 0, 1), 0.6)
    return base * (1 - keep) + blur(a, 0.6) * keep


def colour(raw):
    smooth = {b: quiet(filled(raw[b]), SKY_NOISE[b]) for b in BANDS}
    weights = {"y": 0.52, "i": 0.95, "g": 2.5}

    def stretch(a, soft=0.10, top=9.0):
        return np.clip(np.arcsinh(np.maximum(a + 0.012, 0) / soft) / np.arcsinh(top / soft), 0, 1)

    # OpenCV order: blue, green, red come from g, i, y.
    image = np.dstack([stretch(smooth[b] * weights[b]) for b in "giy"]) ** 1.2
    light = image.mean(2, keepdims=True)
    image = np.clip(light + (image - light) * 1.25, 0, 1)
    # Nothing in this field is green. Green here is leftover background error.
    b, g, r = image[..., 0], image[..., 1], image[..., 2]
    image[..., 1] = np.minimum(g, np.maximum(b, r) * 0.55 + np.minimum(b, r) * 0.5 + 0.01)
    core = np.any([~np.isfinite(raw[k]) for k in BANDS], axis=0).astype("f4")
    core = np.clip(blur(core, 1.8) * 2.2, 0, 1) * np.clip((blur(light[..., 0].astype("f4"), 3) - 0.5) / 0.25, 0, 1)
    image = image * (1 - core[..., None]) + core[..., None]
    floor = np.array([22, 14, 10]) / 255
    return floor + image * (1 - floor)


COOL = [(0, (3, 10, 24)), (0.35, (12, 66, 140)), (0.65, (52, 150, 226)), (0.88, (168, 224, 255)), (1, (250, 254, 255))]
HEAT = [(0, (20, 6, 4)), (0.35, (150, 28, 8)), (0.65, (246, 120, 20)), (0.88, (255, 214, 110)), (1, (255, 252, 236))]


def single(raw, band, stops):
    """One filter from -1 to 14 times the sky noise. Masked pixels stay dark."""
    value = np.nan_to_num(np.clip((raw[band] / SKY_NOISE[band] + 1) / 15, 0, 1)) ** 0.75
    at = [s[0] for s in stops]
    return np.dstack([np.interp(value, at, [s[1][k] for s in stops]) for k in (2, 1, 0)]) / 255


def save(folder, name, image, quality):
    full = cv2.resize((np.clip(image, 0, 1) * 255).astype("u1"), FRAME, interpolation=cv2.INTER_AREA)
    for width in (2400, 1400):
        size = (width, round(width * FRAME[1] / FRAME[0]))
        path = folder / f"{name}-{width}.webp"
        cv2.imwrite(str(path), cv2.resize(full, size, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, quality])
        print(path, f"{path.stat().st_size / 1000:.0f} kB")


if __name__ == "__main__":
    if sys.argv[1] == "--download":
        target = Path(sys.argv[2])
        target.mkdir(parents=True, exist_ok=True)
        for cell in CELLS:
            for band in BANDS:
                url = URL.format(cell=cell, band=band)
                subprocess.run(["curl", "-fsS", "--retry", "5", "-C", "-", "-o", target / Path(url).name, url], check=True)
        sys.exit()
    source, target = map(Path, sys.argv[1:3])
    target.mkdir(parents=True, exist_ok=True)
    raw = {b: mosaic(source, b) for b in BANDS}
    save(target, "sky", colour(raw), 80)
    save(target, "blue", single(raw, "g", COOL), 62)
    save(target, "infrared", single(raw, "y", HEAT), 62)
