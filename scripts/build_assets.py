#!/usr/bin/env python3
"""Full asset pipeline: base bg removal + all layer extraction + UI assets.

Inputs:
  raw_assets/base_raw.png            (white-bg base character)
  raw_assets/dressed/<id>.png        (white-bg dressed variants, id = e.g. hair_1)
Outputs:
  public/assets/base.png             (transparent base)
  public/assets/layers/<id>.png      (full-canvas transparent layers)
  public/assets/thumbs/<id>.png      (square thumbnails)
  public/assets/ui/icon_*.png, scene_bg.png
"""

import os
import math
import random
from PIL import Image, ImageDraw
from remove_bg import remove_bg
from extract_layer import extract

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw_assets")
PUB = os.path.join(ROOT, "public", "assets")

ICON_FROM_THUMB = {
    "icon_hair": "hair_1",
    "icon_top": "top_1",
    "icon_skirt": "skirt_1",
    "icon_shoes": "shoes_1",
    "icon_accessory": "accessory_1",
}

# 各类别可能出现的纵向区域（画布高度占比），用于过滤差分噪声
ROI = {
    "hair": (0.0, 0.62),
    "top": (0.28, 0.72),
    "skirt": (0.38, 0.92),
    "shoes": (0.62, 1.0),
    "accessory": None,
}

# 个别图层的提取参数覆盖（修复模型重绘带来的残块）
OVERRIDES = {
    # 卫衣下方模型把短裤重绘成白色，残块 <4000px，卫衣主体 16 万px
    "top_3": {"min_area": 8000},
    # 项链差分同时捕获了脚部涂改，用 ROI 限定到颈胸区域
    "accessory_3": {"roi": (0.30, 0.62)},
}


def draw_random_icon(path: str):
    """Dice-style icon for the randomize button."""
    img = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([28, 28, 228, 228], 48, fill="white", outline=(120, 80, 140), width=12)
    for x, y in ((84, 84), (172, 84), (128, 128), (84, 172), (172, 172)):
        d.ellipse([x - 20, y - 20, x + 20, y + 20], fill=(255, 111, 165))
    img.save(path)


def draw_reset_icon(path: str):
    """Circular arrow icon for the reset button."""
    img = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.arc([40, 40, 216, 216], 30, 300, fill="white", width=26)
    ang = math.radians(30)
    cx, cy, r = 128, 128, 88
    tip = (cx + r * math.cos(ang), cy + r * math.sin(ang))
    d.polygon([
        (tip[0] + 34, tip[1] - 6), (tip[0] - 24, tip[1] - 34), (tip[0] - 10, tip[1] + 34),
    ], fill="white")
    img.save(path)


def draw_scene_bg(path: str):
    """Dreamy pastel backdrop with soft stars and hearts."""
    w, h = 1200, 1600
    img = Image.new("RGB", (w, h), (255, 240, 250))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        d.line([(0, y), (w, y)], fill=(
            int(255 - 20 * t), int(238 - 30 * t), int(250 - 10 * t)))
    rnd = random.Random(7)
    for _ in range(40):
        x, y = rnd.randint(0, w), rnd.randint(0, h)
        r = rnd.randint(4, 14)
        c = rnd.choice([(255, 214, 232), (214, 228, 255), (255, 246, 205)])
        d.ellipse([x - r, y - r, x + r, y + r], fill=c)
    for _ in range(14):
        x, y = rnd.randint(30, w - 30), rnd.randint(30, h - 30)
        s = rnd.randint(10, 22)
        c = rnd.choice([(255, 190, 215), (196, 214, 255)])
        d.polygon([(x, y - s), (x + s * 0.35, y - s * 0.3), (x + s, y - s * 0.3),
                   (x + s * 0.5, y + s * 0.15), (x + s * 0.7, y + s),
                   (x, y + s * 0.5), (x - s * 0.7, y + s),
                   (x - s * 0.5, y + s * 0.15), (x - s, y - s * 0.3),
                   (x - s * 0.35, y - s * 0.3)], fill=c)
    img.save(path)


def main():
    for sub in ("layers", "thumbs", "ui"):
        os.makedirs(os.path.join(PUB, sub), exist_ok=True)

    remove_bg(os.path.join(RAW, "base_raw.png"), os.path.join(PUB, "base.png"))

    dressed_dir = os.path.join(RAW, "dressed")
    for f in sorted(os.listdir(dressed_dir)):
        if not f.endswith(".png"):
            continue
        item_id = f[:-4]
        kw = {"roi": ROI.get(item_id.rsplit("_", 1)[0])}
        if item_id.startswith("hair_"):
            kw["drop_white"] = True  # 发型本身无白色，丢弃变短发型露出的白色背景光晕
        kw.update(OVERRIDES.get(item_id, {}))
        extract(
            os.path.join(RAW, "base_raw.png"),
            os.path.join(dressed_dir, f),
            os.path.join(PUB, "layers", f"{item_id}.png"),
            os.path.join(PUB, "thumbs", f"{item_id}.png"),
            **kw,
        )

    for icon, thumb in ICON_FROM_THUMB.items():
        src = os.path.join(PUB, "thumbs", f"{thumb}.png")
        if os.path.exists(src):
            Image.open(src).save(os.path.join(PUB, "ui", f"{icon}.png"))

    draw_random_icon(os.path.join(PUB, "ui", "icon_random.png"))
    draw_reset_icon(os.path.join(PUB, "ui", "icon_reset.png"))
    scene = os.path.join(PUB, "ui", "scene_bg.png")
    if not os.path.exists(scene):
        draw_scene_bg(scene)
    print("pipeline done")


if __name__ == "__main__":
    main()
