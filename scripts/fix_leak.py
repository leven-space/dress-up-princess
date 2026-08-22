"""一次性修补现有图层 PNG 的「漏光」缺陷。

漏光两类：
1. 外轮廓白色光晕：半透明边缘像素 RGB 近白（上游抠图未去白边）。
2. 内部半透明破洞：被不透明像素包围、alpha 在 1~254 的连通域（上游 fix 脚本只补 alpha==0 的洞，漏掉半透明洞）。

处理步骤（与原图同尺寸原地覆盖）：
  - 去白边：半透明且近白(min>232)的像素 alpha → 0
  - 补内部半透明破洞：binary_fill_holes 找被不透明包围的洞，将洞内半透明像素 alpha 拉满 255
  - 边缘收边：alpha >=96→255, <=24→0，保留 24~96 窄过渡（去锯齿、契合绘本画风）

默认处理库洛米帽子(accessory_5)与糖果半扎丸子头(hair_7)，及对应缩略图。
可传参覆盖：python fix_leak.py <id1> <id2> ...
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path("/Users/leven/Library/Mobile Documents/com~apple~CloudDocs/Workspace/dress-up-princess")
LAYERS = ROOT / "public/assets/layers"
THUMBS = ROOT / "public/assets/thumbs"
TARGETS = ["accessory_5", "hair_7"]
ALPHA_THR = 128  # 与 inspect_builtin_layers.py 一致：semi = 1..127


def semi_ratio(a: np.ndarray) -> float:
    semi = (a > 0) & (a < ALPHA_THR)
    return int(semi.sum()) / a.size


def fix(im: Image.Image) -> Image.Image:
    arr = np.asarray(im.convert("RGBA")).copy()
    r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]

    # 1) 去白边：半透明且近白(min>232) -> 透明
    near_white = np.minimum(np.minimum(r, g), b) > 232
    a[near_white & (a > 0)] = 0

    # 2) 补内部半透明破洞：被不透明包围的连通域里的半透明像素拉满
    opaque = a >= ALPHA_THR
    filled = ndimage.binary_fill_holes(opaque)
    holes = filled & ~opaque
    a[holes & (a > 0) & (a < 255)] = 255

    # 3) 边缘收边：阈值化，消灭窄半透明漏光带，保留极窄过渡防锯齿
    a = np.where(a >= 96, 255, np.where(a <= 24, 0, a)).astype(np.uint8)

    arr[..., 3] = a
    return Image.fromarray(arr, "RGBA")


def process(base: str) -> None:
    for d in (LAYERS, THUMBS):
        p = d / f"{base}.png"
        if not p.exists():
            print(f"  skip (not found): {p}")
            continue
        im = Image.open(p).convert("RGBA")
        before = semi_ratio(np.asarray(im.split()[-1]))
        fixed = fix(im)
        after = semi_ratio(np.asarray(fixed.split()[-1]))
        fixed.save(p)
        flag = "  <== 仍有漏光" if after > 0.02 else "  OK"
        print(f"  {p.name:22} semi_ratio {before*100:6.3f}% -> {after*100:6.3f}%{flag}")


def main() -> None:
    targets = sys.argv[1:] or TARGETS
    for base in targets:
        print(f"[{base}]")
        process(base)


if __name__ == "__main__":
    main()
