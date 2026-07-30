#!/usr/bin/env python3
"""Programmatically drawn placeholder art: base girl + 20 dressed variants + UI icons.

Outputs raw_assets/base_raw.png and raw_assets/dressed/<cat>_<i>.png so the
normal extract_layer.py pipeline can produce layers/thumbs. Replace these with
AI-generated art (same filenames) when available.
"""

import os
import math
from PIL import Image, ImageDraw

W, H = 1024, 1536
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(OUT, "raw_assets")
SKIN = (255, 224, 196)
SKIN_LINE = (208, 150, 120)
HAIR_BROWN = (150, 100, 70)
LINE = (90, 60, 60)
LW = 7


def draw_base(d: ImageDraw.ImageDraw):
    """Cartoon girl: head, short brown hair, pink tank top + shorts, barefoot."""
    # legs
    d.rounded_rectangle([440, 830, 502, 1240], 30, fill=SKIN, outline=LINE, width=LW)
    d.rounded_rectangle([522, 830, 584, 1240], 30, fill=SKIN, outline=LINE, width=LW)
    # feet
    d.ellipse([424, 1200, 510, 1258], fill=SKIN, outline=LINE, width=LW)
    d.ellipse([514, 1200, 600, 1258], fill=SKIN, outline=LINE, width=LW)
    # arms
    d.rounded_rectangle([330, 520, 392, 850], 30, fill=SKIN, outline=LINE, width=LW)
    d.rounded_rectangle([632, 520, 694, 850], 30, fill=SKIN, outline=LINE, width=LW)
    d.ellipse([324, 820, 396, 892], fill=SKIN, outline=LINE, width=LW)
    d.ellipse([628, 820, 700, 892], fill=SKIN, outline=LINE, width=LW)
    # torso
    d.rounded_rectangle([400, 480, 624, 860], 40, fill=SKIN, outline=LINE, width=LW)
    # tank top
    d.rounded_rectangle([398, 500, 626, 740], 36, fill=(255, 196, 210), outline=LINE, width=LW)
    # shorts
    d.rounded_rectangle([398, 720, 626, 852], 30, fill=(255, 178, 198), outline=LINE, width=LW)
    d.line([512, 780, 512, 852], fill=LINE, width=LW)
    # neck
    d.rectangle([480, 430, 544, 500], fill=SKIN)
    # head
    d.ellipse([352, 150, 672, 470], fill=SKIN, outline=LINE, width=LW)
    # short base hair cap
    d.pieslice([340, 130, 684, 420], 180, 360, fill=HAIR_BROWN, outline=LINE, width=LW)
    d.ellipse([352, 240, 430, 330], fill=SKIN)  # reopen face sides
    d.ellipse([594, 240, 672, 330], fill=SKIN)
    d.pieslice([352, 138, 672, 350], 190, 350, fill=HAIR_BROWN)
    # eyes
    d.ellipse([432, 290, 480, 350], fill=(70, 50, 60))
    d.ellipse([544, 290, 592, 350], fill=(70, 50, 60))
    d.ellipse([444, 300, 462, 320], fill="white")
    d.ellipse([556, 300, 574, 320], fill="white")
    # cheeks + smile
    d.ellipse([396, 360, 444, 396], fill=(255, 182, 193))
    d.ellipse([580, 360, 628, 396], fill=(255, 182, 193))
    d.arc([472, 350, 552, 420], 20, 160, fill=(200, 90, 110), width=8)


def base_image() -> Image.Image:
    img = Image.new("RGB", (W, H), "white")
    draw_base(ImageDraw.Draw(img))
    return img


# ---------------- clothing painters (draw over a copy of base) ----------------

def hair_1(d):  # 双马尾
    for cx in (300, 724):
        d.ellipse([cx - 70, 260, cx + 70, 560], fill=(255, 170, 90), outline=LINE, width=LW)
        d.ellipse([cx - 40, 230, cx + 40, 310], fill=(255, 120, 150), outline=LINE, width=LW)
    d.pieslice([340, 120, 684, 430], 180, 360, fill=(255, 170, 90), outline=LINE, width=LW)


def hair_2(d):  # 俏短发（黑色波波头）
    d.pieslice([330, 110, 694, 440], 175, 365, fill=(80, 70, 90), outline=LINE, width=LW)
    d.ellipse([330, 300, 420, 470], fill=(80, 70, 90), outline=LINE, width=LW)
    d.ellipse([604, 300, 694, 470], fill=(80, 70, 90), outline=LINE, width=LW)


def hair_3(d):  # 长卷发（金色）
    gold = (250, 200, 100)
    d.pieslice([330, 115, 694, 440], 175, 365, fill=gold, outline=LINE, width=LW)
    for cx, top in ((350, 380), (674, 380)):
        for k in range(4):
            y = top + k * 110
            d.ellipse([cx - 62, y, cx + 62, y + 130], fill=gold, outline=LINE, width=LW)


def hair_4(d):  # 丸子头（棕色 + 双丸子）
    d.ellipse([360, 60, 500, 200], fill=(140, 90, 60), outline=LINE, width=LW)
    d.ellipse([524, 60, 664, 200], fill=(140, 90, 60), outline=LINE, width=LW)
    d.pieslice([340, 125, 684, 425], 180, 360, fill=(140, 90, 60), outline=LINE, width=LW)


def top_1(d):  # 粉红T恤
    d.rounded_rectangle([390, 495, 634, 750], 36, fill=(255, 130, 170), outline=LINE, width=LW)
    d.rounded_rectangle([326, 500, 400, 640], 30, fill=(255, 130, 170), outline=LINE, width=LW)
    d.rounded_rectangle([624, 500, 698, 640], 30, fill=(255, 130, 170), outline=LINE, width=LW)
    d.ellipse([480, 560, 544, 624], fill=(255, 220, 235), outline=LINE, width=6)


def top_2(d):  # 柠檬黄上衣（泡泡袖）
    d.ellipse([310, 490, 420, 620], fill=(255, 224, 110), outline=LINE, width=LW)
    d.ellipse([604, 490, 714, 620], fill=(255, 224, 110), outline=LINE, width=LW)
    d.rounded_rectangle([392, 495, 632, 755], 36, fill=(255, 234, 130), outline=LINE, width=LW)
    for x in (450, 512, 574):
        d.ellipse([x - 10, 690, x + 10, 710], fill=(255, 160, 90), outline=LINE, width=4)


def top_3(d):  # 天蓝卫衣（带帽绳）
    d.rounded_rectangle([384, 490, 640, 760], 40, fill=(140, 195, 255), outline=LINE, width=LW)
    d.rounded_rectangle([322, 500, 398, 700], 30, fill=(140, 195, 255), outline=LINE, width=LW)
    d.rounded_rectangle([626, 500, 702, 700], 30, fill=(140, 195, 255), outline=LINE, width=LW)
    d.arc([440, 470, 584, 560], 0, 180, fill=LINE, width=LW)
    d.line([492, 545, 492, 620], fill="white", width=8)
    d.line([532, 545, 532, 620], fill="white", width=8)
    d.rounded_rectangle([448, 660, 576, 745], 20, outline=LINE, width=6)


def top_4(d):  # 草莓毛衣（红底白点）
    d.rounded_rectangle([386, 492, 638, 758], 36, fill=(235, 90, 100), outline=LINE, width=LW)
    d.rounded_rectangle([320, 502, 398, 690], 30, fill=(235, 90, 100), outline=LINE, width=LW)
    d.rounded_rectangle([626, 502, 704, 690], 30, fill=(235, 90, 100), outline=LINE, width=LW)
    for x, y in ((450, 560), (560, 545), (505, 640), (595, 680), (430, 680)):
        d.ellipse([x - 12, y - 12, x + 12, y + 12], fill="white")


def skirt_1(d):  # 蓬蓬纱裙（粉紫）
    d.polygon([(430, 720), (594, 720), (700, 1010), (324, 1010)], fill=(230, 170, 255), outline=LINE)
    for cx in range(360, 700, 66):
        d.ellipse([cx - 36, 975, cx + 36, 1046], fill=(230, 170, 255), outline=LINE, width=6)
    d.rounded_rectangle([424, 700, 600, 760], 20, fill=(190, 120, 240), outline=LINE, width=LW)


def skirt_2(d):  # 牛仔短裙
    d.polygon([(428, 715), (596, 715), (650, 940), (374, 940)], fill=(110, 150, 220), outline=LINE)
    d.rounded_rectangle([420, 700, 604, 752], 16, fill=(90, 125, 195), outline=LINE, width=LW)
    d.line([512, 760, 512, 930], fill=(70, 100, 170), width=8)
    d.ellipse([460, 790, 486, 816], outline=(240, 220, 140), width=6)
    d.ellipse([538, 790, 564, 816], outline=(240, 220, 140), width=6)


def skirt_3(d):  # 花朵长裙
    d.polygon([(432, 715), (592, 715), (720, 1180), (304, 1180)], fill=(255, 200, 120), outline=LINE)
    for cx, cy in ((430, 900), (560, 980), (480, 1090), (610, 1120), (380, 1050)):
        for a in range(5):
            ang = a * 72
            fx = cx + 22 * math.cos(math.radians(ang))
            fy = cy + 22 * math.sin(math.radians(ang))
            d.ellipse([fx - 13, fy - 13, fx + 13, fy + 13], fill=(255, 120, 150))
        d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=(255, 240, 150))
    d.rounded_rectangle([426, 700, 598, 756], 18, fill=(255, 170, 100), outline=LINE, width=LW)


def skirt_4(d):  # 彩虹短裙
    colors = [(255, 120, 130), (255, 190, 110), (255, 240, 140), (150, 220, 150), (140, 190, 250)]
    top_y, bot_y = 715, 990
    for i, c in enumerate(colors):
        t0 = top_y + (bot_y - top_y) * i / 5
        t1 = top_y + (bot_y - top_y) * (i + 1) / 5
        w0 = 84 + 100 * i / 5
        w1 = 84 + 100 * (i + 1) / 5
        d.polygon([(512 - w0, t0), (512 + w0, t0), (512 + w1, t1), (512 - w1, t1)], fill=c)
    d.polygon([(428, top_y), (596, top_y), (696, bot_y), (328, bot_y)], outline=LINE, width=LW)
    d.rounded_rectangle([422, 700, 602, 752], 16, fill=(255, 150, 170), outline=LINE, width=LW)


def shoes_1(d):  # 红色小皮鞋
    for x0 in (416, 508):
        d.ellipse([x0, 1188, x0 + 100, 1262], fill=(220, 60, 70), outline=LINE, width=LW)
        d.rectangle([x0 + 8, 1180, x0 + 92, 1210], fill=(220, 60, 70), outline=LINE, width=5)
        d.ellipse([x0 + 38, 1186, x0 + 62, 1208], fill=(255, 220, 120), outline=LINE, width=4)


def shoes_2(d):  # 小白运动鞋
    for x0 in (412, 506):
        d.rounded_rectangle([x0, 1160, x0 + 106, 1262], 34, fill="white", outline=LINE, width=LW)
        d.rounded_rectangle([x0, 1226, x0 + 106, 1262], 16, fill=(150, 220, 170), outline=LINE, width=5)
        d.line([x0 + 24, 1180, x0 + 78, 1196], fill=(150, 160, 180), width=7)
        d.line([x0 + 24, 1204, x0 + 78, 1218], fill=(150, 160, 180), width=7)


def shoes_3(d):  # 粉色雨靴
    for x0 in (420, 512):
        d.rounded_rectangle([x0, 1070, x0 + 88, 1256], 26, fill=(255, 150, 190), outline=LINE, width=LW)
        d.ellipse([x0 - 4, 1206, x0 + 100, 1262], fill=(255, 150, 190), outline=LINE, width=LW)
        d.rectangle([x0 + 4, 1070, x0 + 84, 1102], fill=(255, 200, 220), outline=LINE, width=5)


def shoes_4(d):  # 芭蕾舞鞋（缎带）
    for x0 in (418, 510):
        d.ellipse([x0, 1196, x0 + 96, 1260], fill=(255, 190, 210), outline=LINE, width=LW)
        d.line([x0 + 20, 1200, x0 + 4, 1120], fill=(255, 150, 180), width=8)
        d.line([x0 + 76, 1200, x0 + 92, 1120], fill=(255, 150, 180), width=8)
        d.ellipse([x0 + 34, 1192, x0 + 62, 1214], fill=(255, 120, 160), outline=LINE, width=4)


def acc_1(d):  # 小皇冠
    d.polygon([(430, 170), (462, 90), (494, 150), (512, 70), (530, 150), (562, 90), (594, 170)],
              fill=(255, 214, 90), outline=LINE)
    d.rectangle([430, 160, 594, 190], fill=(255, 214, 90), outline=LINE, width=5)
    for x in (462, 512, 562):
        d.ellipse([x - 12, 158, x + 12, 182], fill=(255, 110, 150), outline=LINE, width=4)


def acc_2(d):  # 蝴蝶结发夹
    cx, cy = 400, 170
    d.polygon([(cx, cy), (cx - 85, cy - 55), (cx - 85, cy + 55)], fill=(255, 120, 160), outline=LINE)
    d.polygon([(cx, cy), (cx + 85, cy - 55), (cx + 85, cy + 55)], fill=(255, 120, 160), outline=LINE)
    d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], fill=(255, 200, 90), outline=LINE, width=5)


def acc_3(d):  # 珍珠项链
    cx, cy, r = 512, 470, 92
    for ang in range(200, 341, 14):
        px = cx + r * math.cos(math.radians(ang - 270))
        py = cy + r * math.sin(math.radians(ang - 270))
        d.ellipse([px - 14, py - 14, px + 14, py + 14], fill=(245, 240, 255), outline=LINE, width=4)
    d.ellipse([cx - 18, cy + r - 16, cx + 18, cy + r + 20], fill=(255, 160, 190), outline=LINE, width=4)


def acc_4(d):  # 小挎包
    d.line([420, 560, 700, 900], fill=(200, 120, 80), width=12)
    d.rounded_rectangle([636, 860, 780, 980], 28, fill=(255, 170, 110), outline=LINE, width=LW)
    d.pieslice([636, 830, 780, 950], 180, 360, fill=(240, 140, 90), outline=LINE, width=6)
    d.ellipse([694, 890, 722, 918], fill=(255, 230, 150), outline=LINE, width=4)


PAINTERS = {
    "hair_1": hair_1, "hair_2": hair_2, "hair_3": hair_3, "hair_4": hair_4,
    "top_1": top_1, "top_2": top_2, "top_3": top_3, "top_4": top_4,
    "skirt_1": skirt_1, "skirt_2": skirt_2, "skirt_3": skirt_3, "skirt_4": skirt_4,
    "shoes_1": shoes_1, "shoes_2": shoes_2, "shoes_3": shoes_3, "shoes_4": shoes_4,
    "accessory_1": acc_1, "accessory_2": acc_2, "accessory_3": acc_3, "accessory_4": acc_4,
}


def main():
    os.makedirs(os.path.join(RAW, "dressed"), exist_ok=True)
    base = base_image()
    base.save(os.path.join(RAW, "base_raw.png"))
    for name, painter in PAINTERS.items():
        img = base.copy()
        painter(ImageDraw.Draw(img))
        img.save(os.path.join(RAW, "dressed", f"{name}.png"))
        print("drawn", name)


if __name__ == "__main__":
    main()
