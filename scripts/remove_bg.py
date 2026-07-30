#!/usr/bin/env python3
"""Remove a (near-)white background via flood fill from the image borders.

Usage: remove_bg.py <in.png> <out.png> [--thresh 235] [--max-size 1024]

Only pixels connected to the border are removed, so white areas inside the
artwork (eyes, highlights) are preserved. Alpha edge is lightly feathered.
"""

import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage


def remove_bg(in_path: str, out_path: str, thresh: int = 235, max_size: int = 0) -> None:
    img = Image.open(in_path).convert("RGB")
    arr = np.asarray(img)
    whiteish = np.all(arr >= thresh, axis=-1)

    # Connected components of white-ish pixels; keep only those touching the border
    labels, n = ndimage.label(whiteish)
    border_labels = set(np.unique(labels[0, :])) | set(np.unique(labels[-1, :])) \
        | set(np.unique(labels[:, 0])) | set(np.unique(labels[:, -1]))
    border_labels.discard(0)
    bg = np.isin(labels, list(border_labels)) if border_labels else np.zeros_like(whiteish)

    alpha_arr = np.where(bg, 0, 255).astype(np.uint8)
    alpha = Image.fromarray(alpha_arr, "L").filter(ImageFilter.GaussianBlur(0.6))

    out = img.convert("RGBA")
    out.putalpha(alpha)
    if max_size:
        out.thumbnail((max_size, max_size), Image.LANCZOS)
    out.save(out_path)
    print(f"ok  {out_path}  size={out.size}")


if __name__ == "__main__":
    argv = sys.argv[1:]
    kw = {}
    if "--thresh" in argv:
        kw["thresh"] = int(argv[argv.index("--thresh") + 1])
    if "--max-size" in argv:
        kw["max_size"] = int(argv[argv.index("--max-size") + 1])
    pos = [a for a in argv if not a.startswith("--")
           and a not in {str(v) for v in kw.values()}]
    remove_bg(pos[0], pos[1], **kw)
