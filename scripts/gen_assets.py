#!/usr/bin/env python3
"""Generate game art via DashScope: base character (t2i), dressed variants (image edit), scene bg.

Usage:
  gen_assets.py base                 # text-to-image base character -> raw_assets/base_raw.png
  gen_assets.py dressed [id ...]     # edit base into dressed variants (default: all 20)
  gen_assets.py bg                   # scene background -> public/assets/ui/scene_bg.png
  gen_assets.py chars [id ...]       # edit base into extra characters -> raw_assets/chars/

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
EDIT_MODEL = os.environ.get("EDIT_MODEL", "qwen-image-2.1-turbo")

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
    "hair_5": f"把她的发型换成两条可爱的粉色麻花辫，垂在肩膀前面。{KEEP}",
    "hair_6": f"把她的发型换成水蓝色侧马尾，长发拢到左侧扎一个大大的马尾，头上别一个海星发饰。{KEEP}",
    "hair_7": f"把她的发型换成糖果色半扎丸子头，头顶一个蓬松小丸子，其余头发是粉色渐变的长卷发。{KEEP}",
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
    # ---- 主题系列扩展 ----
    # 酷洛米风（黑紫配色 + 白色骷髅蝴蝶结，卡通动画片风格，非还原商标形象）
    "top_5": f"给她穿上一件酷洛米风格的黑色短袖卫衣，胸口有一个白色骷髅蝴蝶结图案，袖口和下摆是粉紫色，盖住原来的背心。{KEEP}",
    "skirt_5": f"给她穿上一条黑紫色的蓬蓬短裙，裙摆点缀粉色骷髅和爱心图案，盖住原来的短裤。{KEEP}",
    "shoes_5": f"给她的双脚穿上黑色厚底玛丽珍皮鞋，带银色搭扣和小小的白色骷髅装饰，配黑色短袜。{KEEP}",
    "accessory_5": f"在她头上戴一个酷洛米风格的黑色兜帽小丑帽，帽子两侧有小恶魔尖角，正面有一个粉色骷髅蝴蝶结。{KEEP}",
    # 动物系列
    "top_6": f"给她穿上一件薄荷绿色短袖上衣，胸口印着一只可爱的卡通小猫和粉色猫爪图案，盖住原来的背心。{KEEP}",
    "shoes_6": f"给她的双脚穿上白色兔子造型的毛绒拖鞋，鞋头有兔子脸和两只立起的长耳朵。{KEEP}",
    "accessory_6": f"在她头顶戴一个棕色小熊耳朵发箍，两只圆圆的小熊耳朵。{KEEP}",
    # 天气系列
    "top_7": f"给她穿上一件白色短袖上衣，胸口印着一道彩虹和两朵蓬松白云图案，盖住原来的背心。{KEEP}",
    "skirt_7": f"给她穿上一条浅蓝色的雨滴主题纱裙，缀有蓝色小雨滴和白色小云朵，盖住原来的短裤。{KEEP}",
    "shoes_7": f"给她的双脚穿上黄色小雨靴，靴身有橙色太阳笑脸图案，靴筒到小腿中部。{KEEP}",
    "accessory_7": f"在她头发一侧别上一个白色小云朵发饰，云朵旁挂着一道迷你彩虹。{KEEP}",
    # 星空系列
    "skirt_6": f"给她穿上一条深蓝到紫色渐变的星空蓬蓬裙，布满黄色小星星和月亮，盖住原来的短裤。{KEEP}",
    "accessory_8": f"在她头发一侧别上一个大大的黄色星星发夹。{KEEP}",
}

# 额外人物：在底图上只改肤色/发色/五官，姿势轮廓与浅粉背心短裤完全不变，
# 这样现有全幅服装图层可直接通用（发型保持贴头短发，可被发型图层完整覆盖）。
CHAR_KEEP = (
    "重要：人物姿势、身体轮廓、手臂和腿的位置、浅粉色无袖背心和短裤、"
    "贴头短发的发型轮廓、画风、纯白背景都保持完全不变，只改要求的部分。"
)

CHAR_PROMPTS = {
    "girl_2": f"把她的皮肤换成健康的小麦棕色，头发换成黑色的贴头短发，眼睛换成深棕色。{CHAR_KEEP}",
    "girl_3": f"把她的头发换成金黄色的贴头短发，眼睛换成蓝色，脸颊上加几颗浅浅的小雀斑。{CHAR_KEEP}",
    "girl_4": f"把她的头发换成淡薰衣草紫色的贴头短发，眼睛换成紫色，皮肤白皙。{CHAR_KEEP}",
}

# 无发 scalp 底图：用于角色装备发型时替换带发色的基础底图，避免底层发色透出。
BALD_KEEP = (
    "重要：人物姿势、身体轮廓、手臂和腿的位置、浅粉色无袖背心和短裤、"
    "五官表情、皮肤颜色、画风、纯白背景都保持完全不变，只把头发改为与肤色一致的光滑头皮。"
)

BALD_PROMPT = f"把她的头发全部去掉，露出与肤色一致的干净头皮，头顶只有紧贴头皮的极短发茬，看不出明显发色。{BALD_KEEP}"

BALD_IDS = ["girl_1", "girl_2", "girl_3", "girl_4"]

BG_PROMPT = (
    f"{STYLE}。一张纯风景的空景背景图，用作游戏舞台的壁纸。画面内容："
    "柔和的粉紫渐变天空，飘着淡淡的云朵，点缀星星、流星和小爱心，"
    "画面下方有淡粉色的梦幻城堡剪影。整体非常浅色柔和。"
    "重要：画面中绝对不能出现任何人物、娃娃、脸、头部、五官或动物，"
    "只有天空、云、星星和城堡，没有任何文字。"
)

# 场景背景（纯空景，无人物）。每个描述均与 STYLE 拼接，共用 SCENE_NEGATIVE。
SCENE_KEEP = "重要：画面中绝对不能出现任何人物、娃娃、脸、头部、五官或动物，没有任何文字，构图留出中间下方空间供放置主体。"
SCENE_NEGATIVE = "人物,娃娃,人脸,头部,眼睛,五官,小女孩,男孩,动物,文字"

SCENES = {
    "sky": BG_PROMPT,
    "garden": (
        f"{STYLE}。一张纯风景的花园草地背景：阳光明媚的绿色草地，"
        "盛开的粉色、黄色、白色小花，几棵圆润的小树，飞舞的蝶蝶，"
        f"晴朗的蓝天和蓬松白云。色彩明亮柔和。{SCENE_KEEP}"
    ),
    "beach": (
        f"{STYLE}。一张纯风景的海边沙滩背景：金色沙滩和温柔的海浪，"
        "蓝色大海和地平线，几棵椰子树，暖暖的太阳，沙滩上有小贝壳和海星，"
        f"天空有海鸥剔影和白云。色彩明亮清新。{SCENE_KEEP}"
    ),
    "castle": (
        f"{STYLE}。一张纯内景的公主城堡大厅背景：粉色華丽的大厅，"
        "高大的拱形窗户透入柔光，铺着红色地毯的台阶，头顶水晶吊灯，"
        f"两侧精美的立柱和帷幔。华丽梦幻。{SCENE_KEEP}"
    ),
    "bedroom": (
        f"{STYLE}。一张纯内景的可爱小女孩卧室背景：粉色的房间，一张带帷幔的小床，"
        "阳光透过的窗户，架子上的玩具和绘本，墙上的挂画和小星星装饰，"
        f"地上有柔软的地毯。温馨可爱。{SCENE_KEEP}"
    ),
    "snow": (
        f"{STYLE}。一张纯风景的雪国星空背景：夜晚的白色雪地，天空有紫绿色极光和满天星星，"
        "飘着雪花，远处有挂雪的松树剔影，冷色调的蓝紫色。"
        f"宁静梦幻。{SCENE_KEEP}"
    ),
}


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

    if cmd in ("chars", "all"):
        char_dir = os.path.join(RAW, "chars")
        os.makedirs(char_dir, exist_ok=True)
        if not os.path.exists(BASE_RAW):
            sys.exit("请先生成底图: gen_assets.py base")
        ids = sys.argv[2:] if cmd == "chars" and len(sys.argv) > 2 else list(CHAR_PROMPTS)
        failed = []
        for cid in ids:
            out = os.path.join(char_dir, f"{cid}.png")
            try:
                edit(BASE_RAW, CHAR_PROMPTS[cid], out)
            except Exception as e:  # noqa: BLE001
                print("FAILED", cid, e)
                failed.append(cid)
            time.sleep(1)
        if failed:
            print("failed ids:", " ".join(failed))

    if cmd in ("bald", "all"):
        char_dir = os.path.join(RAW, "chars")
        os.makedirs(char_dir, exist_ok=True)
        ids = sys.argv[2:] if cmd == "bald" and len(sys.argv) > 2 else BALD_IDS
        failed = []
        for cid in ids:
            src = BASE_RAW if cid == "girl_1" else os.path.join(char_dir, f"{cid}.png")
            out = os.path.join(char_dir, f"{cid}_bald.png")
            try:
                edit(src, BALD_PROMPT, out)
            except Exception as e:  # noqa: BLE001
                print("FAILED", cid, e)
                failed.append(cid)
            time.sleep(1)
        if failed:
            print("failed ids:", " ".join(failed))

    if cmd in ("bg", "all"):
        scene_dir = os.path.join(ROOT, "public", "assets", "scenes")
        os.makedirs(scene_dir, exist_ok=True)
        ids = sys.argv[2:] if cmd == "bg" and len(sys.argv) > 2 else list(SCENES)
        failed = []
        for sid in ids:
            out = os.path.join(scene_dir, f"{sid}.png")
            try:
                t2i(SCENES[sid], out, size="1024*1024", negative=SCENE_NEGATIVE)
            except Exception as e:  # noqa: BLE001
                print("FAILED", sid, e)
                failed.append(sid)
            time.sleep(1)
        if failed:
            print("failed ids:", " ".join(failed))


if __name__ == "__main__":
    main()
