"""可选音色目录。

清单中每个音色都对 DashScope cosyvoice-v2 实测过：能成功合成，且记录了实测
中位基频（Hz）。基频用于分组与排序，也方便一眼看出两个音色是否真的有差别
——单看名字很容易挑到一堆听感雷同的声音。
"""
from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Voice:
    id: str      # CosyVoice v2 音色 id
    name: str    # 官方音色名
    desc: str    # 听感描述
    group: str   # 分组（前端按此分栏）
    pitch: int   # 实测中位基频 Hz，越大越尖


# 分组展示顺序：童声在前，符合这个应用的主要使用者
GROUP_ORDER = ("女童音", "少女音", "男童音", "成熟女声", "男声", "特色音")

VOICES: tuple[Voice, ...] = (
    # ---- 女童音 ----
    Voice("longpaopao", "龙泡泡", "飞天泡泡音", "女童音", 348),
    Voice("longhuhu", "龙呼呼", "天真烂漫", "女童音", 327),
    Voice("longling_v2", "龙铃", "稚气呆板", "女童音", 314),
    Voice("longke_v2", "龙可", "懵懂乖乖", "女童音", 296),
    Voice("longxian_v2", "龙仙", "豪放可爱", "女童音", 294),
    Voice("longhua_v2", "龙华", "活泼女童", "女童音", 276),
    Voice("longshanshan", "龙闪闪", "戏剧化童声", "女童音", 269),
    # ---- 少女音 ----
    Voice("longfeifei_v2", "龙菲菲", "甜美娇气", "少女音", 276),
    Voice("longanrou", "龙安柔", "温柔闺蜜", "少女音", 271),
    Voice("longanpei", "龙安培", "青少年教师", "少女音", 248),
    Voice("longxing_v2", "龙星", "温婉邻家", "少女音", 246),
    Voice("longyumi_v2", "YUMI", "活力童趣", "少女音", 237),
    # ---- 男童音 ----
    Voice("longwangwang", "龙汪汪", "台湾少年", "男童音", 291),
    Voice("longjielidou_v2", "龙杰力豆", "阳光顽皮", "男童音", 276),
    Voice("longniuniu", "龙牛牛", "阳光男童", "男童音", 258),
    # ---- 成熟女声 ----
    Voice("longmiao_v2", "龙妙", "抑扬顿挫", "成熟女声", 242),
    Voice("longwan_v2", "龙婉", "端庄轻柔", "成熟女声", 232),
    Voice("longbaizhi", "龙白芷", "睿气旁白", "成熟女声", 229),
    Voice("longyan_v2", "龙颜", "温暖春风", "成熟女声", 227),
    Voice("longyue_v2", "龙悦", "温暖磁性", "成熟女声", 221),
    Voice("longxiaochun_v2", "龙小淳", "知性积极", "成熟女声", 219),
    Voice("longxiaoxia_v2", "龙小夏", "温柔沉稳", "成熟女声", 188),
    Voice("longyuan_v2", "龙媛", "温暖治愈", "成熟女声", 176),
    # ---- 男声 ----
    Voice("longnan_v2", "龙楠", "睿智青年", "男声", 150),
    Voice("longcheng_v2", "龙橙", "阳光男声", "男声", 129),
    # ---- 特色音 ----
    Voice("longdaiyu", "龙黛玉", "娇率才女", "特色音", 356),
    Voice("longjiayi_v2", "龙嘉怡", "知性粤语", "特色音", 242),
    Voice("longlaotie_v2", "龙老铁", "东北直率", "特色音", 126),
)

VOICE_BY_ID: dict[str, Voice] = {v.id: v for v in VOICES}

# 试听用短句：够短所以合成快，也足以听出音色差别
PREVIEW_TEXT = "你好呀，我是小公主，我们一起玩换装游戏吧！"


def is_valid(voice_id: str) -> bool:
    """是否为目录内的音色（用于校验前端传来的覆盖值）。"""
    return voice_id in VOICE_BY_ID


def grouped() -> list[dict]:
    """按分组返回音色，组内按基频从高到低排列，供前端分栏展示。"""
    return [
        {
            "group": g,
            "voices": [
                {"id": v.id, "name": v.name, "desc": v.desc, "pitch": v.pitch}
                for v in sorted(
                    (v for v in VOICES if v.group == g), key=lambda v: -v.pitch
                )
            ],
        }
        for g in GROUP_ORDER
    ]
