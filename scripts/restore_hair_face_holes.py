"""Restore hair_1, hair_4, hair_6 from /tmp/layer_backup and regen thumbs.

原因：`fix_layer_holes.py`（2025-08-03）把这 3 个脸洞较大的发型图层用最近邻色彩填了，
结果填进去的主要是头发黑色描边像素，导致搭配后脸变成一块黑斑。

恢复方案：从 /tmp/layer_backup 取回修复前的图层，重新生成 thumb。
这 3 张的脸是「故意」做成大半透明的——这样 bald 角色的脸能直接透出来，不需要填。
"""
from __future__ import annotations
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path("/Users/leven/Library/Mobile Documents/com~apple~CloudDocs/Workspace/dress-up-princess")
LAYERS = ROOT / "public" / "assets" / "layers"
THUMBS = ROOT / "public" / "assets" / "thumbs"
BACKUP = Path("/tmp/layer_backup")

# 这三个脸洞较大、需要让 bald 角色的脸透出来的发型，不应被填脸
TARGETS = ["hair_1", "hair_4", "hair_6"]


def make_thumb(layer: Image.Image, out: Path) -> None:
    a = np.asarray(layer.split()[-1])
    ys, xs = np.where(a > 8)
    if len(xs) == 0:
        return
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
    square.save(out)


def main():
    for name in TARGETS:
        src = BACKUP / f"{name}.png"
        dst_layer = LAYERS / f"{name}.png"
        dst_thumb = THUMBS / f"{name}.png"
        if not src.exists():
            print(f"skip (no backup): {name}")
            continue
        shutil.copy(src, dst_layer)
        # 顺手备份一下「坏掉」的版本，方便对照
        bad = Path("/tmp") / f"bad_{name}.png"
        if dst_layer.exists() and not bad.exists():
            shutil.copy(dst_layer, bad)
        im = Image.open(dst_layer).convert("RGBA")
        make_thumb(im, dst_thumb)
        print(f"restored {name}: layer + thumb from {src}")


if __name__ == "__main__":
    main()
