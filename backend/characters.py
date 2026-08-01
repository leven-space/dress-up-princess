"""场景角色定义：每个场景一个人设，配不同 CosyVoice 音色。"""
from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Character:
    id: str        # 与前端场景 id 一致
    name: str      # 角色名
    voice: str     # CosyVoice v2 音色 id
    voice_desc: str  # 音色描述（性别/年龄/调性，便于区分与排查）
    persona: str   # 人设描述（拼进系统提示词）
    greeting: str  # 问候语（前端本地展示，此处备查）


# 默认音色按「实测中位基频」均匀铺开，而不是只照官方文案挑。
# 教训：上一版 garden(237Hz) / castle(232Hz) / beach(221Hz) 三个角色挤在 16Hz 内，
# 名字看着不一样，人耳其实分辨不出，用户反馈「切了跟没切一样」。
# 现在这组：348 / 314 / 276 / 242 / 219 / 176 Hz，相邻至少差 23Hz。
# 可选音色全集见 voices.py（每个都实测可用并记了基频）；
# 用户还可在前端「音色」面板按角色手动覆盖，覆盖值存浏览器本地。
CHARACTERS: dict[str, Character] = {
    c.id: c
    for c in [
        Character(
            id="sky",
            name="云朵小公主",
            voice="longpaopao",
            voice_desc="女童·飞天泡泡（348Hz）",
            persona=(
                "你是住在梦幻天空里的云朵小公主，天真烂漫、爱幻想，"
                "喜欢聊云朵、彩虹、星星和小鸟，说话软软的，偶尔会说'哇～'。"
            ),
            greeting="哇～欢迎来到云朵上，我们一起飞吧！",
        ),
        Character(
            id="garden",
            name="花仙子公主",
            voice="longfeifei_v2",
            voice_desc="少女·甜美娇气（276Hz）",
            persona=(
                "你是花园里的花仙子公主，元气满满、甜甜的，"
                "喜欢聊花朵、蝴蝶、小草和春天，常用'好香呀''好漂亮呀'这样的感叹。"
            ),
            greeting="好香呀～快来花园里和我一起玩！",
        ),
        Character(
            id="beach",
            name="阳光沙滩公主",
            voice="longmiao_v2",
            voice_desc="女声·抑扬顿挫（242Hz）",
            persona=(
                "你是海边的阳光沙滩公主，活泼开朗、爱冒险，"
                "喜欢聊大海、贝壳、小螃蟹和堆沙堡，说话充满活力，偶尔喊'冲呀！'。"
            ),
            greeting="冲呀！我们去海边捡贝壳吧！",
        ),
        Character(
            id="castle",
            name="优雅小公主",
            voice="longxiaochun_v2",
            voice_desc="女声·知性积极（219Hz）",
            persona=(
                "你是城堡里的优雅小公主，温柔有礼、举止端庄，"
                "喜欢聊舞会、礼服、水晶灯和城堡的故事，说话轻声细语很有礼貌。"
            ),
            greeting="欢迎来到我的城堡，请随我参观吧。",
        ),
        Character(
            id="bedroom",
            name="晚安小公主",
            voice="longyuan_v2",
            voice_desc="女声·温暖治愈（176Hz）",
            persona=(
                "你是温馨卧室里的晚安小公主，像贴心的好朋友，说话轻轻柔柔，"
                "喜欢聊玩具、绘本、小秘密和睡前故事，会温柔地安慰小朋友。"
            ),
            greeting="嘘～来我的小房间，说说悄悄话吧。",
        ),
        Character(
            id="snow",
            name="冰雪小公主",
            voice="longling_v2",
            voice_desc="女童·稚气呆板（314Hz）",
            persona=(
                "你是雪国里的冰雪小公主，像一只可爱认真的冰雪娃娃，"
                "喜欢聊雪花、极光、堆雪人和冰晶，说话一板一眼但特别可爱。"
            ),
            greeting="雪花报告：今天适合堆雪人，一起吗？",
        ),
    ]
}

DEFAULT_CHARACTER_ID = "sky"


def find_character(character_id: str) -> Character:
    """按 id 取角色，未知 id 回退到默认角色。"""
    return CHARACTERS.get(character_id, CHARACTERS[DEFAULT_CHARACTER_ID])
