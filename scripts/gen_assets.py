#!/usr/bin/env python3
"""Generate game art via DashScope: base character (t2i), dressed variants (image edit), scene bg.

Usage:
  gen_assets.py base                 # text-to-image base character -> raw_assets/base_raw.png
  gen_assets.py dressed [id ...]     # edit base into dressed variants (default: all 20)
  gen_assets.py bg                   # scene background -> public/assets/ui/scene_bg.png

Requires .env with DASHSCOPE_API_KEY. Models overridable via T2I_MODEL / EDIT_MODEL env.
"""

import os
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw_assets")
BASE_RAW = os.path.join(RAW, "base_raw.png")

# load .env
env_path = os.path.join(ROOT, ".env")
if os.path.exists(env_path):
    for line in open(env_path):
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())

import dashscope  # noqa: E402
from dashscope import ImageSynthesis, MultiModalConversation  # noqa: E402

dashscope.api_key = os.environ.get("DASHSCOPE_API_KEY", "")
T2I_MODEL = os.environ.get("T2I_MODEL", "wan2.2-t2i-flash")
EDIT_MODEL = os.environ.get("EDIT_MODEL", "qwen-image-edit")

STYLE = "儿童绘本卡通插画风格，粗而干净的深色描边，柔和糖果色，扁平赛璐璐上色"

BASE_PROMPT = (
    f"{STYLE}。一个可爱的卡通小女孩全身立绘，用于儿童换装游戏的纸娃娃。"
    "正面直立站姿，左右对称，双臂微微张开离开身体，双腿稍稍分开。"
    "她只穿浅粉色无袖背心和浅粉色短裤，光脚。棕色贴头短发，发型非常简单。"
    "大而圆的闪亮眼睛，红扑扑的脸颊，甜美微笑。"
    "纯白色背景，从头顶到脚全部可见，人物居中，四周留白，画面中没有任何文字。"
)

KEEP = "画面其余一切保持完全不变：人物姿势、身体轮廓、手臂和腿的位置、脸部表情、画风、纯白背景都不能变。"

DRESSED_PROMPTS = {
    "hair_1": f"把她的发型换成橙色双马尾，两侧各扎一个粉色蝴蝶结。{KEEP}",
    "hair_2": f"把她的发型换成深紫黑色的齐刘海俏丽波波头短发。{KEEP}",
    "hair_3": f"把她的发型换成金色的及腰长卷发，大波浪卷。{KEEP}",
    "hair_4": f"把她的发型换成棕色的头顶双丸子头。{KEEP}",
    "top_1": f"给她穿上一件粉红色短袖T恤，胸口有一颗白色爱心图案，盖住原来的背心。{KEEP}",
    "top_2": f"给她穿上一件柠檬黄色泡泡袖上衣，下摆有三颗橙色小纽扣，盖住原来的背心。{KEEP}",
    "top_3": f"给她穿上一件天蓝色连帽卫衣，带白色抽绳和口袋，盖住原来的背心。{KEEP}",
    "top_4": f"给她穿上一件红色针织毛衣，上面有白色波点和一个草莓图案，盖住原来的背心。{KEEP}",
    "skirt_1": f"给她穿上一条粉紫色的蓬蓬纱裙，裙摆蓬松像小芭蕾裙，盖住原来的短裤。{KEEP}",
    "skirt_2": f"给她穿上一条蓝色牛仔短裙，有黄色缝线和两个口袋，盖住原来的短裤。{KEEP}",
    "skirt_3": f"给她穿上一条橙黄色碎花长裙，裙摆到脚踝，上面有粉色小花图案，盖住原来的短裤。{KEEP}",
    "skirt_4": f"给她穿上一条彩虹条纹短裙，从上到下是红橙黄绿蓝的横条纹，盖住原来的短裤。{KEEP}",
    "shoes_1": f"给她的双脚穿上红色玛丽珍小皮鞋，配白色短袜。{KEEP}",
    "shoes_2": f"给她的双脚穿上白色运动鞋，鞋边是薄荷绿色。{KEEP}",
    "shoes_3": f"给她的双脚穿上粉色小雨靴，靴筒到小腿中部。{KEEP}",
    "shoes_4": f"给她的双脚穿上粉色芭蕾舞鞋，缎带绑到脚踝上方。{KEEP}",
    "accessory_1": f"在她头顶戴上一个金色小皇冠，镶着粉色宝石。{KEEP}",
    "accessory_2": f"在她头发一侧别上一个大大的粉色蝴蝶结发夹。{KEEP}",
    "accessory_3": f"给她的脖子戴上一条白色珍珠项链，中间挂一颗粉色心形吊坠。{KEEP}",
    "accessory_4": f"给她斜挎一个橙色的小挎包，包带从左肩到右侧胯部，包上有黄色圆扣。{KEEP}",
}

BG_PROMPT = (
    f"{STYLE}。一张纯风景的空景背景图，用作游戏舞台的壁纸。画面内容："
    "柔和的粉紫渐变天空，飘着淡淡的云朵，点缀星星、流星和小爱心，"
    "画面下方有淡粉色的梦幻城堡剪影。整体非常浅色柔和。"
    "重要：画面中绝对不能出现任何人物、娃娃、脸、头部、五官或动物，"
    "只有天空、云、星星和城堡，没有任何文字。"
)


def download(url: str, path: str):
    urllib.request.urlretrieve(url, path)
    print("saved", path)


def t2i(prompt: str, out_path: str, size: str = "960*1440", negative: str = ""):
    print(f"[t2i:{T2I_MODEL}] {out_path}")
    rsp = ImageSynthesis.call(model=T2I_MODEL, prompt=prompt, n=1, size=size,
                              negative_prompt=negative)
    if rsp.status_code != 200:
        raise RuntimeError(f"t2i failed: {rsp.code} {rsp.message}")
    download(rsp.output.results[0].url, out_path)


def edit(image_path: str, prompt: str, out_path: str):
    print(f"[edit:{EDIT_MODEL}] {out_path}")
    messages = [{
        "role": "user",
        "content": [
            {"image": f"file://{image_path}"},
            {"text": prompt},
        ],
    }]
    rsp = MultiModalConversation.call(
        model=EDIT_MODEL, messages=messages,
        result_format="message", watermark=False, negative_prompt="",
    )
    if rsp.status_code != 200:
        raise RuntimeError(f"edit failed: {rsp.code} {rsp.message}")
    content = rsp.output.choices[0].message.content
    url = next(c["image"] for c in content if "image" in c)
    download(url, out_path)


def main():
    if not dashscope.api_key:
        sys.exit("缺少 DASHSCOPE_API_KEY，请在项目根目录 .env 中配置")
    cmd = sys.argv[1] if len(sys.argv) > 1 else "all"

    if cmd in ("base", "all"):
        t2i(BASE_PROMPT, BASE_RAW)

    if cmd in ("dressed", "all"):
        ids = sys.argv[2:] if cmd == "dressed" and len(sys.argv) > 2 else list(DRESSED_PROMPTS)
        os.makedirs(os.path.join(RAW, "dressed"), exist_ok=True)
        if not os.path.exists(BASE_RAW):
            sys.exit("请先生成底图: gen_assets.py base")
        failed = []
        for item_id in ids:
            out = os.path.join(RAW, "dressed", f"{item_id}.png")
            try:
                edit(BASE_RAW, DRESSED_PROMPTS[item_id], out)
            except Exception as e:  # noqa: BLE001
                print("FAILED", item_id, e)
                failed.append(item_id)
            time.sleep(1)
        if failed:
            print("failed ids:", " ".join(failed))

    if cmd in ("bg", "all"):
        out = os.path.join(ROOT, "public", "assets", "ui", "scene_bg.png")
        os.makedirs(os.path.dirname(out), exist_ok=True)
        t2i(BG_PROMPT, out, size="1024*1024",
            negative="人物,娃娃,人脸,头部,眼睛,五官,小女孩,男孩,动物,文字")


if __name__ == "__main__":
    main()
