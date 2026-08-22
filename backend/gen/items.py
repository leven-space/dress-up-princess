"""自定义服饰管线：edit(base_raw) → 差分抠图 → 透明图层 + 缩略图。

与本地 scripts/build_assets.py 的着装分支像素级一致：
- 非发型类：edit(base_raw) → extract(base=base_raw)
- 发型类：edit(base_raw) → extract(base=girl_1_bald, drop_white=True)
（发型必须用无发 scalp 底图做差分，否则原底图发色会从新发型缝隙透出。）
"""
from __future__ import annotations

import shutil
import time
from pathlib import Path

from gen import store, templates
from gen.dashscope_gen import edit
from gen.extract import extract_layer

KIND = "items"

BASES_DIR = Path(__file__).parent / "bases"
BASE_RAW = BASES_DIR / "base_raw.png"
BALD_REF = BASES_DIR / "girl_1_bald.png"


def run(tmp: Path, params: dict, progress=lambda pct, msg: None) -> tuple[dict, dict]:
    """生成预览产物到 tmp 目录，返回 (预览 URL, 附加信息)。"""
    category = params.get("category")
    if category not in templates.ITEM_CATEGORIES:
        raise ValueError(f"不支持的服饰类目：{category}")

    prompt = templates.build_item_prompt(category, params)
    dressed = tmp / "dressed.png"

    progress(20, "正在给小公主穿上新衣服…")
    edit(BASE_RAW, prompt, dressed, negative=templates.ITEM_NEGATIVE)

    cfg = templates.ITEM_DIFF.get(category, {"use_bald": False, "drop_white": False})
    base = BALD_REF if cfg["use_bald"] else BASE_RAW
    roi = templates.ITEM_ROI.get(category)
    layer, thumb = tmp / "layer.png", tmp / "thumb.png"

    progress(70, "把衣服从图上轻轻揭下来…")
    coverage = extract_layer(
        str(base), str(dressed), str(layer), str(thumb),
        roi=roi, drop_white=cfg["drop_white"],
    )

    # 质量兜底：覆盖率异常（几乎没改动 / 把整身当成了衣服）时给前端一个提示，
    # 但仍把预览交出去，由孩子决定要不要「再画一张」。
    low_quality = not (0.01 <= coverage <= 0.55)

    rel = f"tmp/{tmp.name}"
    preview = {"thumb": store.url_for(rel, "thumb.png")}
    return preview, {
        "prompt": prompt,
        "suggested_name": templates.item_auto_name(category, params),
        "category": category,
        "coverage": round(coverage, 4),
        "low_quality": low_quality,
    }


def commit(tmp: Path, params: dict, name: str, extra: dict) -> dict:
    """把预览产物搬进正式目录，返回写入 manifest 的记录。"""
    category = extra.get("category") or params.get("category") or "item"
    iid = store.new_id("item")
    shutil.move(str(tmp / "layer.png"), store.DIRS["item_layers"] / f"{iid}.png")
    shutil.move(str(tmp / "thumb.png"), store.DIRS["item_thumbs"] / f"{iid}.png")
    return {
        "id": iid,
        "name": (name or extra.get("suggested_name") or "我的新衣服").strip()[:12],
        "category": category,
        "layer": store.url_for("items", "layers", f"{iid}.png"),
        "thumb": store.url_for("items", "thumbs", f"{iid}.png"),
        # UGC 图层已与底图对齐，无需偏移
        "offset": {"dx": 0, "dy": 0, "scale": 1},
        "params": templates.normalize_item_params(category, params),
        "prompt": extra.get("prompt", ""),
        "created_at": int(time.time()),
    }
