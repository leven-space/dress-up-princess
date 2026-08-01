#!/usr/bin/env python3
"""Extract hair layers against the BALD base (not the brown-haired base).

Why: the original pipeline (build_assets.py) diffs each dressed hair image
against base_raw.png, which already has brown short hair. For hairstyles whose
silhouette is *smaller* or otherwise differs from that brown hair (e.g. 俏短发
short bob, 丸子头 buns), the diff only captures the *changed* pixels, leaving
the rest of the head bald when the layer is overlaid on the in-game bald base
-> "覆盖不全" (incomplete coverage).

Fix: diff against the bald base (girl_1_bald.png). The bald base has no hair, so
the diff is exactly the full hair silhouette, which then fully covers the head
in-game. This also keeps all four characters working, since the hair layer is
character-agnostic (same pose/outline).

Self-contained: numpy + Pillow only (no scipy, which is unavailable here).
"""

import os
import sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw_assets")
PUB = os.path.join(ROOT, "public", "assets")
BALD_REF = os.path.join(RAW, "chars", "girl_1_bald.png")


def sobel_edges(gray: np.ndarray) -> np.ndarray:
    """3x3 Sobel magnitude, valid region only, normalized to [0,1]."""
    g = gray.astype(np.float64)
    # valid region slices (avoid wrap artefacts)
    gx = (
        (g[2:, 2:] - g[:-2, 2:])
        + 2 * (g[2:, 1:-1] - g[:-2, 1:-1])
        + (g[2:, :-2] - g[:-2, :-2])
    )
    gy = (
        (g[2:, 2:] - g[2:, :-2])
        + 2 * (g[1:-1, 2:] - g[1:-1, :-2])
        + (g[:-2, 2:] - g[:-2, :-2])
    )
    e = np.hypot(gx, gy)
    m = e.max()
    return e / m if m > 0 else e


def register(base: Image.Image, dressed: Image.Image) -> Image.Image:
    """Translation-only alignment of `dressed` onto `base` via FFT cross-corr.

    Scale drift from the edit model is tiny for hair edits, so we search a small
    integer translation window (±24px) at 1/4 resolution.
    """
    bw, bh = base.size
    if dressed.size != (bw, bh):
        dressed = dressed.resize((bw, bh), Image.LANCZOS)
    DOWN = 4
    b_small = np.asarray(base.convert("L").resize((bw // DOWN, bh // DOWN))).astype(np.float64)
    d_small = np.asarray(dressed.convert("L").resize((bw // DOWN, bh // DOWN))).astype(np.float64)
    b_edge = sobel_edges(b_small)
    d_edge = sobel_edges(d_small)

    # search window
    W = 24 // DOWN
    best = (0, 0, 0.0)
    for dy in range(-W, W + 1):
        for dx in range(-W, W + 1):
            # shift d_edge by (dx,dy) and compute overlap sum
            if dy == 0 and dx == 0:
                score = np.sum(b_edge * d_edge)
            else:
                sy1, sy2 = max(0, dy), min(b_edge.shape[0], b_edge.shape[0] + dy)
                sx1, sx2 = max(0, dx), min(b_edge.shape[1], b_edge.shape[1] + dx)
                b_sub = b_edge[sy1:sy2, sx1:sx2]
                d_sub = np.roll(np.roll(d_edge, dy, axis=0), dx, axis=1)
                d_sub = d_sub[sy1:sy2, sx1:sx2]
                score = np.sum(b_sub * d_sub)
            if score > best[2]:
                best = (dx, dy, score)
    dx, dy, _ = best
    # convert small-res shift back to full-res
    fx = dx * DOWN
    fy = dy * DOWN
    canvas = Image.new("RGB", (bw, bh), (255, 255, 255))
    canvas.paste(dressed, (fx, fy))
    return canvas


def bfs_largest_component(mask: np.ndarray) -> np.ndarray:
    """Keep only the largest 4-connected component (drops stray noise)."""
    h, w = mask.shape
    out = np.zeros_like(mask)
    visited = np.zeros_like(mask)
    # iterate over all True pixels as seeds
    ys, xs = np.where(mask)
    comp_id = 0
    best_mask = None
    best_size = 0
    # process via stack
    stack = []
    for idx in range(len(xs)):
        y0, x0 = int(ys[idx]), int(xs[idx])
        if visited[y0, x0]:
            continue
        # BFS
        comp = np.zeros_like(mask)
        size = 0
        stack.append((y0, x0))
        visited[y0, x0] = True
        while stack:
            y, x = stack.pop()
            comp[y, x] = True
            size += 1
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not visited[ny, nx]:
                    visited[ny, nx] = True
                    stack.append((ny, nx))
        if size > best_size:
            best_size = size
            best_mask = comp
    return best_mask if best_mask is not None else out


def extract_hair(dressed_path: str, layer_path: str, thumb_path: str,
                 thresh: int = 45, roi=(0.0, 0.62), drop_white: bool = True) -> None:
    base = Image.open(BALD_REF).convert("RGB")
    dressed = register(base, Image.open(dressed_path).convert("RGB"))

    b = np.asarray(base).astype(np.int16)
    d = np.asarray(dressed).astype(np.int16)
    dist = np.abs(b - d).max(axis=-1)
    mask = dist > thresh

    if drop_white:
        near_white = np.asarray(dressed).min(axis=-1) > 232
        mask &= ~near_white

    if roi is not None:
        h = mask.shape[0]
        y0, y1 = int(roi[0] * h), int(roi[1] * h)
        band = np.zeros_like(mask)
        band[y0:y1, :] = True
        mask &= band

    # morphology via Pillow min/max filters (binary = 0/255)
    ml = Image.fromarray((mask * 255).astype(np.uint8))
    # opening: erode(3) then dilate(3), 2 iters
    for _ in range(2):
        ml = ml.filter(ImageFilter.MinFilter(3))
        ml = ml.filter(ImageFilter.MaxFilter(3))
    # closing: dilate(5) then erode(5), 3 iters
    for _ in range(3):
        ml = ml.filter(ImageFilter.MaxFilter(5))
        ml = ml.filter(ImageFilter.MinFilter(5))
    mask = np.asarray(ml).astype(bool)

    # keep largest connected component
    mask = bfs_largest_component(mask)

    # alpha: slight erosion then feather
    al = Image.fromarray((mask * 255).astype(np.uint8))
    al = al.filter(ImageFilter.MinFilter(3))
    al = al.filter(ImageFilter.GaussianBlur(0.8))

    layer = dressed.convert("RGBA")
    layer.putalpha(al)
    layer.save(layer_path)

    # thumbnail
    a = np.asarray(al)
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


def main():
    dressed_dir = os.path.join(RAW, "dressed")
    ids = sys.argv[1:] or [f[:-4] for f in os.listdir(dressed_dir) if f.startswith("hair_") and f.endswith(".png")]
    for item_id in ids:
        dp = os.path.join(dressed_dir, f"{item_id}.png")
        if not os.path.exists(dp):
            print("skip (missing dressed):", item_id)
            continue
        extract_hair(
            dp,
            os.path.join(PUB, "layers", f"{item_id}.png"),
            os.path.join(PUB, "thumbs", f"{item_id}.png"),
        )


if __name__ == "__main__":
    main()
