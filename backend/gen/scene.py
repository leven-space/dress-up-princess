"""自定义场景管线：文生图 → 方形缩略图。

三类可创建资产里最简单的一条：场景是纯空景背景图，不参与人物图层叠加，
因此不需要差分抠图，也就没有对齐与残块问题。
"""
from __future__ import annotations

import shutil
import time
from pathlib import Path

from PIL import Image

from gen import store, templates
from gen.dashscope_gen import t2i

KIND = "scenes"


def _square_thumb(src: Path, dst: Path, side_px: int) -> None:
    """与 build_assets.py 的 build_scene_thumbs() 同逻辑：取最小边裁方后缩放。

    场景恒为 1024×1024，裁剪实际是空操作，保留是为了对齐本地实现。
    """
    im = Image.open(src).convert("RGB")
    side = min(im.size)
    im.crop((0, 0, side, side)).resize((side_px, side_px), Image.LANCZOS).save(dst)


def run(tmp: Path, params: dict, progress=lambda pct, msg: None) -> tuple[dict, dict]:
    """生成预览产物到 tmp 目录，返回 (预览 URL, 附加信息)。"""
    prompt, negative = templates.build_scene_prompt(params)
    bg, thumb = tmp / "bg.png", tmp / "thumb.png"

    progress(20, "正在画背景…")
    t2i(prompt, bg, size=templates.SCENE_SIZE, negative=negative)
    progress(85, "裁一张小图…")
    _square_thumb(bg, thumb, templates.SCENE_THUMB)

    rel = f"tmp/{tmp.name}"
    preview = {"bg": store.url_for(rel, "bg.png"), "thumb": store.url_for(rel, "thumb.png")}
    return preview, {"prompt": prompt, "suggested_name": templates.scene_auto_name(params)}


def commit(tmp: Path, params: dict, name: str, extra: dict) -> dict:
    """把预览产物搬进正式目录，返回写入 manifest 的记录。"""
    sid = store.new_id("scene")
    shutil.move(str(tmp / "bg.png"), store.DIRS["scenes"] / f"{sid}.png")
    shutil.move(str(tmp / "thumb.png"), store.DIRS["scene_thumbs"] / f"{sid}.png")
    return {
        "id": sid,
        "name": (name or extra.get("suggested_name") or "我的场景").strip()[:12],
        "bg": store.url_for("scenes", f"{sid}.png"),
        "thumb": store.url_for("scenes", "thumbs", f"{sid}.png"),
        # 显式绑定语音角色，否则 find_character 会静默回退成默认的云朵小公主
        "character_id": templates.resolve_character(params),
        "params": templates.normalize_scene_params(params),
        "prompt": extra.get("prompt", ""),
        "created_at": int(time.time()),
    }
