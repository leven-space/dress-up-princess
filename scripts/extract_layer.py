#!/usr/bin/env python3
"""Extract a clothing layer by diffing a dressed character image against the base image.

Usage:
  extract_layer.py <base.png> <dressed.png> <out_layer.png> <out_thumb.png>
                   [--thresh N] [--min-area N] [--roi ymin,ymax]

Pipeline:
  1. Register the dressed image onto the base: grid-search scale + FFT
     cross-correlation on edge maps for the best translation (the image-edit
     model redraws the figure with slight global scale/position drift).
  2. Per-pixel color distance -> binary mask (threshold).
  3. Optional ROI band (fractions of canvas height) to keep only the region
     where this clothing category can appear.
  4. Morphological open/close, keep components >= min area.
  5. Output a full-canvas RGBA layer (same size as base) and a thumbnail.
"""

import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage, signal

DOWN = 4  # registration works on 1/4 resolution


def edge_map(gray: np.ndarray) -> np.ndarray:
    gx = ndimage.sobel(gray, axis=1)
    gy = ndimage.sobel(gray, axis=0)
    e = np.hypot(gx, gy)
    m = e.max()
    return e / m if m > 0 else e


def register(base: Image.Image, dressed: Image.Image) -> Image.Image:
    """Find scale + translation of dressed that best matches base; return warped dressed."""
    bw, bh = base.size
    b_small = np.asarray(base.convert("L").resize((bw // DOWN, bh // DOWN))).astype(np.float64)
    b_edge = edge_map(b_small)

    best = (0.0, 1.0, 0, 0)  # score, scale, dx, dy (small coords)
    for scale in np.linspace(0.88, 1.12, 25):
        sw, sh = int(bw // DOWN * scale), int(bh // DOWN * scale)
        d_small = np.asarray(dressed.convert("L").resize((sw, sh))).astype(np.float64)
        d_edge = edge_map(d_small)
        corr = signal.fftconvolve(b_edge, d_edge[::-1, ::-1], mode="full")
        peak = np.unravel_index(np.argmax(corr), corr.shape)
        score = corr[peak]
        dy = peak[0] - (sh - 1)
        dx = peak[1] - (sw - 1)
        if score > best[0]:
            best = (score, scale, dx, dy)

    _, scale, dx, dy = best
    tw, th = int(bw * scale), int(bh * scale)
    warped = dressed.convert("RGB").resize((tw, th), Image.LANCZOS)
    canvas = Image.new("RGB", (bw, bh), (255, 255, 255))
    canvas.paste(warped, (dx * DOWN, dy * DOWN))
    return canvas


def extract(base_path: str, dressed_path: str, layer_path: str, thumb_path: str,
            thresh: int = 45, min_area: int = 1200, roi=None, drop_white: bool = False) -> None:
    base = Image.open(base_path).convert("RGB")
    dressed = register(base, Image.open(dressed_path))

    b = np.asarray(base).astype(np.int16)
    d = np.asarray(dressed).astype(np.int16)
    dist = np.abs(b - d).max(axis=-1)
    mask = dist > thresh

    # Drop pixels that are near-white in the dressed image: for garments that
    # contain no white (e.g. hair swapped to a smaller style), such pixels are
    # just background exposed where the base used to have hair -> a white halo.
    if drop_white:
        near_white = np.asarray(dressed).min(axis=-1) > 232
        mask &= ~near_white

    if roi is not None:
        h = mask.shape[0]
        y0, y1 = int(roi[0] * h), int(roi[1] * h)
        band = np.zeros_like(mask)
        band[y0:y1, :] = True
        mask &= band

    # Morphological open (denoise) then close (fill pinholes)
    mask = ndimage.binary_opening(mask, structure=np.ones((3, 3)), iterations=2)
    mask = ndimage.binary_closing(mask, structure=np.ones((5, 5)), iterations=3)
    mask = ndimage.binary_fill_holes(mask)

    # Drop tiny stray components
    labels, n = ndimage.label(mask)
    if n > 0:
        sizes = ndimage.sum(mask, labels, range(1, n + 1))
        keep = np.zeros(n + 1, dtype=bool)
        keep[1:] = sizes >= min_area
        mask = keep[labels]

    # Slightly erode then feather the alpha so layer edges sit cleanly on the base
    alpha_mask = ndimage.binary_erosion(mask, structure=np.ones((2, 2)))
    alpha = Image.fromarray((alpha_mask * 255).astype(np.uint8))
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.8))

    layer = dressed.convert("RGBA")
    layer.putalpha(alpha)
    layer.save(layer_path)

    # Thumbnail: crop layer content with padding, on transparent square canvas
    a = np.asarray(alpha)
    ys, xs = np.where(a > 8)
    if len(xs) > 0:
        pad = 30
        x0 = max(int(xs.min()) - pad, 0)
        y0 = max(int(ys.min()) - pad, 0)
        x1 = min(int(xs.max()) + pad, layer.width)
        y1 = min(int(ys.max()) + pad, layer.height)
        crop = layer.crop((x0, y0, x1, y1))
        side = max(crop.width, crop.height)
        square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        square.paste(crop, ((side - crop.width) // 2, (side - crop.height) // 2))
        square.thumbnail((256, 256), Image.LANCZOS)
        square.save(thumb_path)
    print(f"ok  layer={layer_path}  coverage={mask.mean():.3%}")


def parse_args(argv):
    kw = {}
    pos = []
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == "--thresh":
            kw["thresh"] = int(argv[i + 1]); i += 2
        elif a == "--min-area":
            kw["min_area"] = int(argv[i + 1]); i += 2
        elif a == "--roi":
            y0, y1 = argv[i + 1].split(",")
            kw["roi"] = (float(y0), float(y1)); i += 2
        elif a == "--drop-white":
            kw["drop_white"] = True; i += 1
        else:
            pos.append(a); i += 1
    return pos, kw


if __name__ == "__main__":
    pos, kw = parse_args(sys.argv[1:])
    extract(*pos[:4], **kw)
