"""模板化 prompt 构造器：所有句式的单一真源。

设计原则：
1. 前端只负责渲染 label / emoji，一句 prompt 文本都不硬编码，全部由
   ``GET /api/gen/options`` 下发选项树、由本模块拼装，避免两处维护漂移。
2. STYLE / SCENE_KEEP / SCENE_NEGATIVE 与 ``scripts/gen_assets.py`` 逐字一致，
   保证在线生成的画风与内置素材同源。改动时两处必须同步。
3. 选项文案里不得出现人物或动物（SCENE_NEGATIVE 会把它们判为负向），
   否则模型容易在空景里画出小动物，与换装主体抢视觉。
"""
from __future__ import annotations

from dataclasses import dataclass

from characters import CHARACTERS, DEFAULT_CHARACTER_ID

# ---- 以下三个常量与 scripts/gen_assets.py 逐字一致，修改需两处同步 ----
STYLE = "儿童绘本卡通插画风格，粗而干净的深色描边，柔和糖果色，扁平赛璐璐上色"
SCENE_KEEP = (
    "重要：画面中绝对不能出现任何人物、娃娃、脸、头部、五官或动物，"
    "没有任何文字，构图留出中间下方空间供放置主体。"
)
SCENE_NEGATIVE = "人物,娃娃,人脸,头部,眼睛,五官,小女孩,男孩,动物,文字"

# 场景出图尺寸（与内置场景一致），缩略图边长
SCENE_SIZE = "1024*1024"
SCENE_THUMB = 512


@dataclass(frozen=True)
class Option:
    """一个可选项：key 入库，label/emoji 给孩子看，text 进 prompt。"""

    key: str
    label: str
    emoji: str
    text: str
    short: str = ""  # 用于自动命名的短前缀，空则不参与命名


SCENE_PLACES: tuple[Option, ...] = (
    Option("forest", "花朵森林", "🌳",
           "高高的大树和垂下的藤蔓，地上铺满蘑菇和小花，树叶缝隙洒下光斑"),
    Option("candy", "糖果王国", "🍭",
           "棒棒糖做的树和饼干小屋，流淌的巧克力河，棉花糖堆成的云"),
    Option("ocean", "海底世界", "🐚",
           "五彩的珊瑚和摇曳的海草，成串上升的小气泡，水面透下来的光柱"),
    Option("space", "太空星球", "🪐",
           "紫粉色的星云和带光环的行星，漂浮的小陨石，满天繁星"),
    Option("park", "游乐园", "🎡",
           "旋转木马和摩天轮，彩色的气球和小三角旗，铺着石板的小路"),
    Option("cloud", "云朵天空", "☁️",
           "层层叠叠的蓬松云朵，漂浮的小岛和一座彩虹桥"),
    Option("lake", "樱花湖畔", "🌸",
           "平静的湖面倒映着天空，岸边成排的樱花树，空中飘落的花瓣"),
    Option("ice", "冰雪宫殿", "❄️",
           "晶莹剔透的冰晶宫殿，闪着蓝光的冰柱，厚厚的积雪"),
)

SCENE_TIMES: tuple[Option, ...] = (
    Option("day", "白天", "☀️", "阳光明媚的白天"),
    Option("dusk", "黄昏", "🌇", "金色的黄昏，天边染着橘粉色的晚霞", short="黄昏"),
    Option("night", "夜晚", "🌙", "宁静的夜晚，深蓝色的天空", short="夜晚"),
)

SCENE_MOODS: tuple[Option, ...] = (
    Option("cloudy", "白云", "⛅", "天上飘着蓬松的白云"),
    Option("rainbow", "彩虹", "🌈", "天边挂着一道彩虹"),
    Option("snow", "雪花", "🌨️", "空中飘着细细的雪花"),
    Option("star", "小星星", "✨", "空中飘着闪亮的小星星"),
    Option("heart", "小爱心", "💗", "空中飘着粉色的小爱心和泡泡"),
)

_SCENE_STEPS = (
    ("place", "想去哪里玩？", SCENE_PLACES),
    ("time", "什么时候呢？", SCENE_TIMES),
    ("mood", "天上飘着什么？", SCENE_MOODS),
)

# 场景与语音角色的绑定：内置场景靠「场景 id == 角色 id」隐式绑定，
# 自定义场景的 id 是 u_scene_xxx，不显式指定就会被 find_character
# 静默回退成云朵小公主。所以创建向导里必须让孩子选一个小伙伴。
CHARACTER_EMOJI = {
    "sky": "☁️", "garden": "🌷", "beach": "🏖️",
    "castle": "🏰", "bedroom": "🛏️", "snow": "⛄",
}


def _as_json(options: tuple[Option, ...]) -> list[dict]:
    """只下发前端渲染需要的字段，prompt 文本不出网。"""
    return [{"key": o.key, "label": o.label, "emoji": o.emoji} for o in options]


def _character_options() -> list[dict]:
    """从 characters.py 现取，避免角色名在前后端各存一份。"""
    return [
        {"key": c.id, "label": c.name, "emoji": CHARACTER_EMOJI.get(c.id, "👑")}
        for c in CHARACTERS.values()
    ]


def resolve_character(params: dict) -> str:
    cid = params.get("buddy")
    return cid if cid in CHARACTERS else DEFAULT_CHARACTER_ID


def scene_options() -> dict:
    """场景创建向导的选项树（供 GET /api/gen/options）。"""
    steps = [
        {"key": key, "title": title, "options": _as_json(opts)}
        for key, title, opts in _SCENE_STEPS
    ]
    steps.append({"key": "buddy", "title": "谁住在这里？", "options": _character_options()})
    return {"kind": "scene", "steps": steps}


def _pick(options: tuple[Option, ...], key: str | None) -> Option:
    """按 key 取选项，非法或缺省时回退到第一项（永远不因参数问题失败）。"""
    for o in options:
        if o.key == key:
            return o
    return options[0]


def resolve_scene(params: dict) -> tuple[Option, Option, Option]:
    return (
        _pick(SCENE_PLACES, params.get("place")),
        _pick(SCENE_TIMES, params.get("time")),
        _pick(SCENE_MOODS, params.get("mood")),
    )


def build_scene_prompt(params: dict) -> tuple[str, str]:
    """拼装场景 prompt，返回 (prompt, negative_prompt)。

    句式对齐 scripts/gen_assets.py 的 SCENES 写法：
    ``{STYLE}。一张纯风景的{场所}背景：{细节}，{时间}，{点缀}。色彩明亮柔和。{SCENE_KEEP}``
    """
    place, time_, mood = resolve_scene(params)
    prompt = (
        f"{STYLE}。一张纯风景的{place.label}背景："
        f"{place.text}，{time_.text}，{mood.text}。色彩明亮柔和。{SCENE_KEEP}"
    )
    return prompt, SCENE_NEGATIVE


def scene_auto_name(params: dict) -> str:
    """自动命名，例如「夜晚糖果王国」。用户可在入库时覆盖。"""
    place, time_, _ = resolve_scene(params)
    return f"{time_.short}{place.label}"


def normalize_scene_params(params: dict) -> dict:
    """回写为合法 key，存入 manifest 作为「再做一个类似的」的快照。"""
    place, time_, mood = resolve_scene(params)
    return {
        "place": place.key,
        "time": time_.key,
        "mood": mood.key,
        "buddy": resolve_character(params),
    }


# ============================================================================
# 服饰（items）：M2。句式与 scripts/gen_assets.py 的 DRESSED_PROMPTS 逐字对齐，
# 改动时两处必须同步。item 是在 base_raw 上 edit 后差分抠图得到透明图层，
# 发型类（hair）改用无发 scalp 底图 girl_1_bald 做差分 + drop_white。
# ============================================================================

# 与 gen_assets.py 的 KEEP 逐字一致：其余一切（姿势/身体/表情/画风/纯白背景）不变
ITEM_KEEP = (
    "画面其余一切保持完全不变：人物姿势、身体轮廓、手臂和腿的位置、"
    "脸部表情、画风、纯白背景都不能变。"
)

# 边缘/材质约束（独立于 ITEM_KEEP，不破坏与 gen_assets.py 的逐字同源契约）：
# 避免 AI 生成的图层出现半透明边缘漏光——这正是 UGC 物品「漏光」的主因之一
ITEM_EDGE = (
    "衣物必须是实心不透明的材质，完全遮盖住底下原来的衣服；"
    "不要半透明、透视、薄纱或朦胧效果；"
    "边缘用清晰闭合的深色描边勾出，不要柔和渐隐、发光、模糊或投影。"
)

# 反向约束，作为 negative_prompt 透传给图像模型，与 ITEM_EDGE 同向加固
ITEM_NEGATIVE = "半透明,透视,薄纱,发光,柔和渐变边缘,阴影,投影,模糊"

# 各类别的纵向 ROI 分带（画布高度占比），用于过滤差分噪声。
# 与 scripts/build_assets.py 的 ROI 表逐字一致。
ITEM_ROI = {
    "hair": (0.0, 0.62),
    "top": (0.28, 0.72),
    "skirt": (0.38, 0.92),
    "shoes": (0.62, 1.0),
    "accessory": None,
}

# 发型以无发底图做差分+丢弃白光晕，其他类目用 base_raw。
ITEM_DIFF = {
    "hair": {"use_bald": True, "drop_white": True},
    "top": {"use_bald": False, "drop_white": False},
    "skirt": {"use_bald": False, "drop_white": False},
    "shoes": {"use_bald": False, "drop_white": False},
    "accessory": {"use_bald": False, "drop_white": False},
}

ITEM_CATEGORIES = ("hair", "top", "skirt", "shoes", "accessory")

# ---- 发型（3 步：款式 / 发色 / 发饰）----
HAIR_STYLE: tuple[Option, ...] = (
    Option("twin", "双马尾", "🎀", "双马尾", short="双马尾"),
    Option("bob", "波波头", "💇", "齐刘海俏丽波波头短发", short="波波头"),
    Option("buns", "丸子头", "🍡", "头顶双丸子头", short="丸子头"),
    Option("braid", "麻花辫", "🧵", "两条麻花辫垂在肩膀前面", short="麻花辫"),
    Option("side", "侧马尾", "🌊", "长发拢到一侧的大大侧马尾", short="侧马尾"),
    Option("long", "长卷发", "💛", "及腰长卷发大波浪", short="长卷发"),
    Option("half", "半扎丸子", "🍭", "头顶蓬松小丸子、其余粉色渐变长卷发的半扎丸子头", short="半扎丸子"),
)
HAIR_COLOR: tuple[Option, ...] = (
    Option("orange", "橙色", "🧡", "橙色"),
    Option("purple", "深紫黑", "🟣", "深紫黑色"),
    Option("blonde", "金色", "💛", "金黄色"),
    Option("brown", "棕色", "🤎", "棕色"),
    Option("pink", "粉色", "🌸", "粉色"),
    Option("blue", "水蓝色", "💙", "水蓝色"),
    Option("candy", "糖果渐变", "🍬", "糖果色渐变"),
)
HAIR_DECO: tuple[Option, ...] = (
    Option("bow", "蝴蝶结", "🎀", "两侧各扎一个粉色蝴蝶结"),
    Option("star", "星星", "⭐", "别一个星星发饰"),
    Option("starfish", "海星", "⭐", "别一个海星发饰"),
    Option("none", "不要", "🚫", ""),
)

# ---- 上衣（3 步：款式 / 颜色 / 图案）----
TOP_STYLE: tuple[Option, ...] = (
    Option("tee", "T恤", "👕", "短袖T恤", short="T恤"),
    Option("hoodie", "卫衣", "🧥", "连帽卫衣，带白色抽绳和口袋", short="卫衣"),
    Option("sweater", "毛衣", "🧶", "针织毛衣", short="毛衣"),
    Option("shirt", "衬衫", "👔", "小翻领衬衫", short="衬衫"),
)
TOP_COLOR: tuple[Option, ...] = (
    Option("pink", "粉红", "🌸", "粉红色"),
    Option("yellow", "柠檬黄", "🍋", "柠檬黄色"),
    Option("blue", "天蓝", "💙", "天蓝色"),
    Option("red", "红色", "❤️", "红色"),
    Option("white", "白色", "🤍", "白色"),
    Option("rainbow", "彩虹", "🌈", "彩虹色"),
)
TOP_PATTERN: tuple[Option, ...] = (
    Option("heart", "爱心", "💗", "胸口有一颗白色爱心图案"),
    Option("dot", "波点", "⚪", "上面有白色波点"),
    Option("straw", "草莓", "🍓", "上面有一个草莓图案"),
    Option("cat", "小猫", "🐱", "胸口印着一只可爱的卡通小猫和粉色猫爪图案"),
    Option("cloud", "彩虹云", "🌈", "胸口印着一道彩虹和两朵蓬松白云图案"),
    Option("none", "纯色", "⚪", ""),
)

# ---- 裙子（2 步：款式 / 颜色）----
SKIRT_STYLE: tuple[Option, ...] = (
    Option("tutu", "蓬蓬纱裙", "🩰", "蓬蓬裙，裙摆蓬松像小芭蕾裙，布料不透明", short="蓬蓬裙"),
    Option("jean", "牛仔短裙", "👖", "牛仔短裙，有黄色缝线和两个口袋", short="牛仔裙"),
    Option("floral", "碎花长裙", "🌸", "橙黄色碎花长裙，裙摆到脚踝，上面有粉色小花图案", short="碎花裙"),
    Option("rainbow", "彩虹短裙", "🌈", "彩虹条纹短裙，从上到下是红橙黄绿蓝的横条纹", short="彩虹裙"),
    Option("star", "星空裙", "✨", "深蓝到紫色渐变的星空蓬蓬裙，布满黄色小星星和月亮", short="星空裙"),
)
SKIRT_COLOR: tuple[Option, ...] = (
    Option("pinkpurple", "粉紫", "💜", "粉紫色"),
    Option("blue", "蓝色", "💙", "蓝色"),
    Option("orange", "橙黄", "🧡", "橙黄色"),
    Option("rainbow", "彩虹", "🌈", "彩虹色"),
    Option("starry", "深蓝紫", "🔮", "深蓝到紫色渐变"),
)

# ---- 鞋子（2 步：款式 / 颜色）----
SHOES_STYLE: tuple[Option, ...] = (
    Option("maryjane", "小皮鞋", "👞", "玛丽珍小皮鞋，配白色短袜", short="小皮鞋"),
    Option("sneaker", "运动鞋", "👟", "白色运动鞋，鞋边是薄荷绿色", short="运动鞋"),
    Option("rainboot", "雨靴", "🥾", "小雨靴，靴筒到小腿中部", short="雨靴"),
    Option("ballet", "芭蕾鞋", "🩰", "芭蕾舞鞋，缎带绑到脚踝上方", short="芭蕾鞋"),
)
SHOES_COLOR: tuple[Option, ...] = (
    Option("red", "红色", "❤️", "红色"),
    Option("white", "白色", "🤍", "白色"),
    Option("pink", "粉色", "🌸", "粉色"),
    Option("yellow", "黄色", "💛", "黄色"),
    Option("mint", "薄荷绿", "💚", "薄荷绿色"),
)

# ---- 配饰（1 步：类型，颜色已内嵌在文案里）----
ACC_TYPE: tuple[Option, ...] = (
    Option("crown", "小皇冠", "👑", "头顶戴上一个金色小皇冠，镶着粉色宝石"),
    Option("bowclip", "蝴蝶结发夹", "🎀", "头发一侧别上一个大大的粉色蝴蝶结发夹"),
    Option("necklace", "珍珠项链", "📿", "脖子上戴上一条白色珍珠项链，中间挂一颗粉色心形吊坠"),
    Option("bag", "小挎包", "👜", "斜挎一个橙色的小挎包，包带从左肩到右侧胯部，包上有黄色圆扣"),
    Option("hood", "兜帽帽", "🎩", "头上戴一个黑色兜帽小丑帽，帽子两侧有小恶魔尖角，正面有一个粉色骷髅蝴蝶结"),
    Option("bear", "小熊耳朵", "🐻", "头顶戴一个棕色小熊耳朵发箍，两只圆圆的小熊耳朵"),
    Option("cloud", "云朵彩虹夹", "☁️", "头发一侧别上一个白色小云朵发饰，云朵旁挂着一道迷你彩虹"),
    Option("star", "星星发夹", "⭐", "头发一侧别上一个大大的黄色星星发夹"),
)

# 每个类目的步骤定义（key/title + 选项），前端按类目取用
_ITEM_STEPS = {
    "hair": (
        ("style", "想要什么发型？", HAIR_STYLE),
        ("color", "头发什么颜色？", HAIR_COLOR),
        ("deco", "加个小装饰？", HAIR_DECO),
    ),
    "top": (
        ("style", "想要什么上衣？", TOP_STYLE),
        ("color", "什么颜色？", TOP_COLOR),
        ("pattern", "上面印点什么？", TOP_PATTERN),
    ),
    "skirt": (
        ("style", "想要什么裙子？", SKIRT_STYLE),
        ("color", "什么颜色？", SKIRT_COLOR),
    ),
    "shoes": (
        ("style", "想要什么鞋子？", SHOES_STYLE),
        ("color", "什么颜色？", SHOES_COLOR),
    ),
    "accessory": (
        ("type", "想要什么配饰？", ACC_TYPE),
    ),
}


def item_options() -> dict:
    """服饰创建向导的选项树（按类目分组）。前端按当前类目取 steps。"""
    categories = {}
    for cat in ITEM_CATEGORIES:
        steps = [
            {"key": key, "title": title, "options": _as_json(opts)}
            for key, title, opts in _ITEM_STEPS[cat]
        ]
        categories[cat] = steps
    return {"kind": "items", "categories": categories}


def _pick_item(options: tuple[Option, ...], key: str | None) -> Option:
    for o in options:
        if o.key == key:
            return o
    return options[0]


def build_item_prompt(category: str, params: dict) -> str:
    """拼装服饰 edit prompt，句式对齐 gen_assets.py 的 DRESSED_PROMPTS。

    返回完整 prompt（不含 STYLE：底图本身已是该画风，KEEP 负责锁定）。
    """
    if category == "hair":
        style = _pick_item(HAIR_STYLE, params.get("style"))
        color = _pick_item(HAIR_COLOR, params.get("color"))
        deco = _pick_item(HAIR_DECO, params.get("deco"))
        prompt = f"把她的发型换成{color.text}{style.text}"
        if deco.text:
            prompt += f"，{deco.text}"
        return f"{prompt}。{ITEM_KEEP}{ITEM_EDGE}"

    if category == "top":
        style = _pick_item(TOP_STYLE, params.get("style"))
        color = _pick_item(TOP_COLOR, params.get("color"))
        pattern = _pick_item(TOP_PATTERN, params.get("pattern"))
        prompt = f"给她穿上一件{color.text}{style.text}"
        if pattern.text:
            prompt += f"，{pattern.text}"
        return f"{prompt}，盖住原来的背心。{ITEM_KEEP}{ITEM_EDGE}"

    if category == "skirt":
        style = _pick_item(SKIRT_STYLE, params.get("style"))
        color = _pick_item(SKIRT_COLOR, params.get("color"))
        return f"给她穿上一条{color.text}{style.text}，盖住原来的短裤。{ITEM_KEEP}{ITEM_EDGE}"

    if category == "shoes":
        style = _pick_item(SHOES_STYLE, params.get("style"))
        color = _pick_item(SHOES_COLOR, params.get("color"))
        return f"给她的双脚穿上{color.text}{style.text}。{ITEM_KEEP}{ITEM_EDGE}"

    if category == "accessory":
        acc = _pick_item(ACC_TYPE, params.get("type"))
        return f"给她{acc.text}。{ITEM_KEEP}{ITEM_EDGE}"

    raise ValueError(f"不支持的服饰类目：{category}")


def item_auto_name(category: str, params: dict) -> str:
    """自动命名，例如「粉色双马尾」「天蓝卫衣」。用户可在入库时覆盖。"""
    if category == "hair":
        return f"{_pick_item(HAIR_COLOR, params.get('color')).short}{_pick_item(HAIR_STYLE, params.get('style')).short}"
    if category == "top":
        return f"{_pick_item(TOP_COLOR, params.get('color')).short}{_pick_item(TOP_STYLE, params.get('style')).short}"
    if category == "skirt":
        return f"{_pick_item(SKIRT_COLOR, params.get('color')).short}{_pick_item(SKIRT_STYLE, params.get('style')).short}"
    if category == "shoes":
        return f"{_pick_item(SHOES_COLOR, params.get('color')).short}{_pick_item(SHOES_STYLE, params.get('style')).short}"
    if category == "accessory":
        return _pick_item(ACC_TYPE, params.get("type")).short or _pick_item(ACC_TYPE, params.get("type")).label
    return "我的新衣服"


def normalize_item_params(category: str, params: dict) -> dict:
    """回写为合法 key，存入 manifest 作为「再做一个类似的」快照。"""
    out = {"category": category}
    for k, _, opts in _ITEM_STEPS.get(category, ()):
        chosen = _pick_item(opts, params.get(k))
        out[k] = chosen.key
    return out


# ============================================================================
# 人物（models）：M3。句式与 scripts/gen_assets.py 的 CHAR_PROMPTS / CHAR_KEEP
# 逐字对齐——这是「自定义人物与内置 girl_2/3/4 完全同构、现有全幅服饰图层可直接通用」
# 的根本保证。改动时两处必须同步。
#
# 关键约束：只在 base_raw（girl_1）上改肤色 / 发色 / 眼睛 / 小标记，
# 姿势、身体轮廓、浅粉背心短裤、贴头短发的发型轮廓、画风、纯白背景一律不动，
# 这样发型图层（对 girl_1_bald 差分）与服饰图层（对 base_raw 差分）才能继续对齐。
# ============================================================================

# 与 gen_assets.py 的 CHAR_KEEP 逐字一致：只改要求部分，其余构图完全锁定
MODEL_KEEP = (
    "重要：人物姿势、身体轮廓、手臂和腿的位置、浅粉色无袖背心和短裤、"
    "贴头短发的发型轮廓、画风、纯白背景都保持完全不变，只改要求的部分。"
)

# 与 gen_assets.py 的 BALD_PROMPT 逐字一致：基于已生成的 base（含新肤色/发色）
# 去掉头发，露出与肤色一致的头皮，供装备发型时替换底图，避免底层发色透出。
MODEL_BALD_PROMPT = (
    "把她的头发全部去掉，露出与肤色一致的干净头皮，"
    "头顶只有紧贴头皮的极短发茬，看不出明显发色。"
)

# 角色底图尺寸：base 与 base_raw 同尺寸（服饰图层全幅叠加对齐），
# base_bald 与 girl_1_bald 同尺寸（发型图层差分对齐）。thumb 给角色切换 chip 用。
MODEL_SIZE = "960*1440"
MODEL_BALD_SIZE = (832, 1248)
MODEL_THUMB = (200, 300)  # 全身等比缩略，比裁方头像更利于孩子认人

# ---- 肤色（1 步）----
MODEL_SKIN: tuple[Option, ...] = (
    Option("fair", "白白嫩嫩", "🤍", "白皙的皮肤"),
    Option("tan", "小麦色", "🤎", "健康的小麦棕色皮肤"),
    Option("pink", "粉粉嫩嫩", "🌸", "粉嫩的皮肤"),
)
# ---- 发色（1 步，仅改颜色不改轮廓，轮廓仍保持贴头短发）----
MODEL_HAIR: tuple[Option, ...] = (
    Option("black", "乌黑", "⚫", "黑色"),
    Option("brown", "棕色", "🤎", "棕色"),
    Option("blonde", "金黄", "💛", "金黄色"),
    Option("pink", "粉色", "🌸", "粉色"),
    Option("purple", "薰衣草紫", "🟣", "淡薰衣草紫色"),
    Option("blue", "水蓝色", "💙", "水蓝色"),
    Option("orange", "橙色", "🧡", "橙色"),
)
# ---- 眼睛颜色（1 步）----
MODEL_EYE: tuple[Option, ...] = (
    Option("brown", "棕色", "🤎", "深棕色"),
    Option("blue", "蓝色", "💙", "蓝色"),
    Option("purple", "紫色", "🟣", "紫色"),
    Option("green", "绿色", "💚", "绿色"),
)
# ---- 小标记（1 步，默认无）----
MODEL_MARK: tuple[Option, ...] = (
    Option("none", "干干净净", "✨", ""),
    Option("freckle", "小雀斑", "⭐", "脸颊上加几颗浅浅的小雀斑"),
    Option("blush", "红脸蛋", "🌷", "脸颊上加重红扑扑的腮红"),
    Option("star", "星星贴纸", "🌟", "额头边贴一个小星星贴纸"),
)

_MODEL_STEPS = (
    ("skin", "皮肤是什么颜色？", MODEL_SKIN),
    ("hair", "头发是什么颜色？", MODEL_HAIR),
    ("eye", "眼睛是什么颜色？", MODEL_EYE),
    ("mark", "脸上有小标记吗？", MODEL_MARK),
)


def model_options() -> dict:
    """人物创建向导的选项树（供 GET /api/gen/options）。"""
    steps = [
        {"key": key, "title": title, "options": _as_json(opts)}
        for key, title, opts in _MODEL_STEPS
    ]
    return {"kind": "models", "steps": steps}


def build_model_prompt(params: dict) -> str:
    """拼装人物 edit prompt，句式对齐 gen_assets.py 的 CHAR_PROMPTS。

    返回完整 prompt（不含 STYLE：底图本身已是该画风，MODEL_KEEP 负责锁定其余构图）。
    """
    skin = _pick(MODEL_SKIN, params.get("skin"))
    hair = _pick(MODEL_HAIR, params.get("hair"))
    eye = _pick(MODEL_EYE, params.get("eye"))
    mark = _pick(MODEL_MARK, params.get("mark"))
    prompt = (
        f"把她的皮肤换成{skin.text}，"
        f"头发换成{hair.text}的贴头短发，"
        f"眼睛换成{eye.text}的眼睛"
    )
    if mark.text:
        prompt += f"，{mark.text}"
    return f"{prompt}。{MODEL_KEEP}"


def model_auto_name(params: dict) -> str:
    """自动命名，例如「金黄发小麦宝宝」。用户可在入库时覆盖。"""
    hair = _pick(MODEL_HAIR, params.get("hair"))
    skin = _pick(MODEL_SKIN, params.get("skin"))
    return f"{hair.short or hair.label}发{skin.short or skin.label}宝宝"


def normalize_model_params(params: dict) -> dict:
    """回写为合法 key，存入 manifest 作为「再做一个类似的」快照。"""
    return {k: _pick(opts, params.get(k)).key for k, _, opts in _MODEL_STEPS}
