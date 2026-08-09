"""修复内置图层内部透明孔洞：填洞 + 重生成 thumb。

针对巡检出的缺陷图层（7 个发型 + skirt_7），对「被不透明像素包围、不接触图像
边界的透明连通域(>=50px)」做最近邻色彩填充（用孔周围最近不透明像素的颜色补上），
并将 alpha 置为不透明，从而消除「搭配后透出下层底色」。

孔外本就透明的背景（连接边界的外部透明）保持不动 —— 发型发丝间靠边界连通的
缝隙不会被误填。

修复后按 extract_layer 同款缩略逻辑重生成对应 thumb（裁不透明包围盒 + 贴透明
正方形 + thumbnail 256），保证选择网格里的预览也一致。

用法：python scripts/fix_layer_holes.py
"""
from __future__ import annotations

import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = Path("/Users/leven/Library/Mobile Documents/com~apple~CloudDocs/Workspace/dress-up-princess")
LAYERS = ROOT / "public" / "assets" / "layers"
THUMBS = ROOT / "public" / "assets" / "thumbs"
BACKUP = Path("/tmp/layer_backup")
ALPHA_THR = 128
MIN_HOLE = 50  # 忽略比这更小的噪点洞


def interior_holes(alpha: np.ndarray) -> np.ndarray:
    H, W = alpha.shape
    trans = alpha == 0
    labels, n = ndimage.label(trans)
    touch = np.zeros(n + 1, dtype=bool)
    for y in (0, H - 1):
        touch[labels[y, :]] = True
    for x in (0, W - 1):
        touch[labels[:, x]] = True
    mask = np.zeros_like(trans)
    for lab in range(1, n + 1):
        if (not touch[lab]) and int((labels == lab).sum()) >= MIN_HOLE:
            mask |= (labels == lab)
    return mask


def fill_holes(im: Image.Image) -> tuple[Image.Image, int]:
    arr = np.asarray(im)
    rgb = arr[..., :3].astype(np.int32)
    a = arr[..., 3]
    opaque = a >= ALPHA_THR
    holes = interior_holes(a)
    if not holes.any():
        return im, 0
    # 最近不透明像素坐标（用于色彩填充）
    _, (iy, ix) = ndimage.distance_transform_edt(~opaque, return_indices=True)
    ys, xs = np.where(holes)
    new_rgb = rgb.copy()
    new_a = a.copy()
    new_rgb[ys, xs] = rgb[iy[ys, xs], ix[ys, xs]]
    new_a[ys, xs] = 255
    out = np.dstack([new_rgb.astype(np.uint8), new_a.astype(np.uint8)])
    return Image.fromarray(out, "RGBA"), int(holes.sum())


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
    targets = (
        [(f"hair_{i}", True) for i in range(1, 8)]
        + [("skirt_7", True)]
    )
    # 这 3 个脸洞天然很大（刘海分散在两侧、露出整张脸），被「最近邻填洞」后会
    # 拿黑色描边去填脸，搭配后变成一团黑斑——必须让 bald 角色的脸直接透出来。
    # 重新提取的脸部已经在 raw 抠图里画了一部分，剩下的透明区是有意保留的。
    SKIP_FILL = {"hair_1", "hair_4", "hair_6"}
    BACKUP.mkdir(parents=True, exist_ok=True)
    report = []
    for name, fix in targets:
        if name in SKIP_FILL:
            print(f"{name:10} 跳过（保留透明脸洞）")
            continue
        src = LAYERS / f"{name}.png"
        if not src.exists():
            continue
        im = Image.open(src).convert("RGBA")
        # 备份原图
        shutil.copy(src, BACKUP / f"{name}.png")
        before = int(interior_holes(np.asarray(im.split()[-1])).sum())
        fixed, filled = fill_holes(im)
        fixed.save(src)
        # 重生成 thumb
        make_thumb(fixed, THUMBS / f"{name}.png")
        after = int(interior_holes(np.asarray(fixed.split()[-1])).sum())
        report.append({"name": name, "hole_before": before, "hole_filled": filled, "hole_after": after})
        print(f"{name:10} 孔洞(px) before={before:7d} filled={filled:7d} after={after:5d}  thumb=重生成")

    print("\n备份于:", BACKUP)
    print("修复文件:", ", ".join(r["name"] for r in report))


if __name__ == "__main__":
    main()
