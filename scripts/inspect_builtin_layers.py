"""内置全部图层（hair/top/skirt/shoes/accessory）巡检：内部透明孔洞 + 半透明边缘。

内部透明孔洞 = 被不透明像素包围、不接触图像边界的透明连通域（>=50px）。
半透明像素 = 1 <= alpha < 128（羽化/残留，叠加时仍会轻微透底色）。
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

LAYERS_DIR = Path("/Users/leven/Library/Mobile Documents/com~apple~CloudDocs/Workspace/dress-up-princess/public/assets/layers")

NAMES = {
    "hair": {1:"双马尾",2:"俏短发",3:"长卷发",4:"丸子头",5:"粉色麻花辫",6:"水蓝侧马尾",7:"糖果半扎丸子"},
    "top": {1:"粉红T恤",2:"柠檬黄上衣",3:"天蓝卫衣",4:"草莓毛衣",5:"酷洛米卫衣",6:"小猫上衣",7:"彩虹云朵衫"},
    "skirt": {1:"蓬蓬纱裙",2:"牛仔短裙",3:"花朵长裙",4:"彩虹短裙",5:"酷洛米蓬蓬裙",6:"星空蓬蓬裙",7:"云朵雨滴裙"},
    "shoes": {1:"红色小皮鞋",2:"小白运动鞋",3:"粉色雨靴",4:"芭蕾舞鞋",5:"酷洛米厚底鞋",6:"兔兔拖鞋",7:"太阳小雨靴"},
    "accessory": {1:"小皇冠",2:"蝴蝶结发夹",3:"珍珠项链",4:"小挎包",5:"酷洛米帽",6:"小熊耳朵",7:"云朵彩虹夹",8:"星星发夹"},
}
ALPHA_THR = 128


def inspect(path: Path) -> dict:
    im = Image.open(path).convert("RGBA")
    W, H = im.size
    a = np.asarray(im.split()[-1])
    opaque = a >= ALPHA_THR
    semi = (a > 0) & (a < ALPHA_THR)
    trans = a == 0

    labels, n = ndimage.label(trans)
    sizes = ndimage.sum(np.ones_like(trans), labels, range(1, n + 1))
    touch_border = np.zeros(n + 1, dtype=bool)
    for y in (0, H - 1):
        touch_border[labels[y, :]] = True
    for x in (0, W - 1):
        touch_border[labels[:, x]] = True
    hole_areas = [int(sizes[lab - 1]) for lab in range(1, n + 1)
                  if (not touch_border[lab]) and int(sizes[lab - 1]) >= 50]

    opaque_area = int(opaque.sum())
    total_hole = int(sum(hole_areas))
    max_hole = max(hole_areas) if hole_areas else 0
    hole_ratio = (total_hole / opaque_area) if opaque_area else 0.0
    semi_count = int(semi.sum())
    semi_ratio = (semi_count / (W * H)) if (W * H) else 0.0

    defective = (hole_ratio > 0.003) or (max_hole > 2000) or (semi_ratio > 0.02)
    return {
        "file": path.name, "size": [W, H],
        "opaque_area": opaque_area, "num_holes": len(hole_areas),
        "total_hole_area": total_hole, "max_hole_area": max_hole,
        "hole_ratio_pct": round(hole_ratio * 100, 3),
        "semi_transparent_px": semi_count, "semi_ratio_pct": round(semi_ratio * 100, 3),
        "defective": defective,
    }


def main():
    results = []
    for cat in ("hair", "top", "skirt", "shoes", "accessory"):
        n = 8 if cat == "accessory" else 7
        for i in range(1, n + 1):
            p = LAYERS_DIR / f"{cat}_{i}.png"
            if not p.exists():
                continue
            r = inspect(p)
            r["category"], r["index"], r["name"] = cat, i, NAMES[cat].get(i, "")
            results.append(r)
    print(f"{'file':16}{'size':11}{'#holes':>6}{'totHole':>8}{'maxHole':>8}{'hole%':>7}{'semi%':>7} defective")
    for r in results:
        print(f"{r['file']:16}{str(r['size']):11}{r['num_holes']:6d}{r['total_hole_area']:8d}"
              f"{r['max_hole_area']:8d}{r['hole_ratio_pct']:7.2f}{r['semi_ratio_pct']:7.2f}"
              f"{'  <== DEFECT' if r['defective'] else ''}")
    defective = [f"{r['category']}_{r['index']}({r['name']})" for r in results if r["defective"]]
    print(f"\n缺陷图层 ({len(defective)}): " + ", ".join(defective))
    Path("/tmp/layer_inspect.json").write_text(
        json.dumps({"results": results, "defective": defective}, ensure_ascii=False, indent=2))
    print("report -> /tmp/layer_inspect.json")


if __name__ == "__main__":
    main()
