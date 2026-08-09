"""自定义人物管线：图生图（edit）→ 全幅角色底图 + 无发头皮底图 + 缩略图。

与本地 gen_assets.py chars / bald 命令完全同构：
  - 在 base_raw（girl_1）上 edit，只改肤色/发色/眼睛/小标记，其余构图锁定
    （MODEL_KEEP 约束，与脚本 CHAR_KEEP 逐字一致），因此现有全幅服饰/发型
    图层可直接通用——这是 M3 与内置 girl_2/3/4 同构、换装不错位的根本保证。
  - 再基于生成的 base 做 edit 去发（MODEL_BALD_PROMPT，与脚本 BALD_PROMPT 一致），
    得到无发 scalp 底图，装备发型时替换，避免底层发色从发型图层缝隙透出。

尺寸对齐基准（与内置资源逐像素一致）：
  - base       960×1440  （与 base_raw 同尺寸，服饰图层全幅叠加）
  - base_bald  832×1248  （与 girl_1_bald 同尺寸，发型图层差分基准）
  - thumb      200×300   （全身等比缩略，儿童更易认人）
"""
from __future__ import annotations

import shutil
import time
from pathlib import Path

from PIL import Image, ImageOps, ImageFilter
import numpy as np
from scipy import ndimage

from gen import dashscope_gen, store, templates

KIND = "models"
BASES_DIR = Path(__file__).parent / "bases"
BASE_RAW = BASES_DIR / "base_raw.png"


def _fit(src: Path, size: tuple[int, int]) -> None:
    """把生成的图强制对齐到目标尺寸（edit 模型有时输出非标准尺寸）。
    用 LANCZOS 高质量缩放，并转 RGBA 与前端内置角色图一致。"""
    im = Image.open(src).convert("RGBA")
    if im.size != size:
        im = im.resize(size, Image.LANCZOS)
    im.save(src)


def _thumb(src: Path, dst: Path, size: tuple[int, int]) -> None:
    """全身等比缩略：保持宽高比缩到 size（contain），居中铺白底，避免拉伸变形。"""
    im = Image.open(src).convert("RGBA")
    im.thumbnail(size, Image.LANCZOS)
    canvas = Image.new("RGBA", size, (255, 255, 255, 255))
    canvas.paste(im, ((size[0] - im.width) // 2, (size[1] - im.height) // 2))
    canvas.save(dst)


# BASE_RAW 的前景形状掩码（构图锁定下所有生成角色与之同形），模块级缓存复用
_REF_MASK: "Image.Image | None" = None


def _fg_mask(ref: Image.Image) -> Image.Image:
    """从参考图提取角色前景掩码：接近白色的像素判为背景(0)，其余为前景(255)。

    判据取「低饱和 + 高亮度」= 背景（浅暖白，与 BASE_RAW 角落 (253,251,243) 一致）。
    随后闭运算 + 填洞，能把「白裙子」这类被前景包围的角色内部纯白区域填回前景，
    避免透明背景里人物的白衣服被抠穿。"""
    rgb = np.asarray(ref.convert("RGB")).astype(np.int16)
    mx, mn = rgb.max(axis=-1), rgb.min(axis=-1)
    mean = rgb.mean(axis=-1)
    fg = ~((mx - mn <= 22) & (mean >= 233))
    # 注意：scipy 形态学运算会输出 0/1，需最后再 ×255 还原成 0/255 掩码，
    # 否则 putalpha 时前景 alpha=1，整张图会被抠成全透明。
    fg = ndimage.binary_closing(fg, structure=np.ones((3, 3)), iterations=2)
    fg = ndimage.binary_fill_holes(fg)
    return Image.fromarray(fg.astype(np.uint8) * 255, "L")


def _ref_mask() -> Image.Image:
    global _REF_MASK
    if _REF_MASK is None:
        _REF_MASK = _fg_mask(Image.open(BASE_RAW))
    return _REF_MASK


def _make_transparent(src: Path, mask: Image.Image) -> None:
    """把 src 图像的非掩码区域变透明（mask=255 保留，0=透明），原地保存。

    mask 先轻微高斯羽化，让角色边缘自然过渡，避免生硬白边。"""
    im = Image.open(src).convert("RGBA")
    if im.size != mask.size:
        mask = mask.resize(im.size, Image.BILINEAR)
    mask = mask.filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(mask)
    im.save(src)


def run(tmp: Path, params: dict, progress=lambda pct, msg: None) -> tuple[dict, dict]:
    """生成预览产物到 tmp 目录，返回 (预览 URL, 附加信息)。"""
    prompt = templates.build_model_prompt(params)
    base, base_bald, thumb = tmp / "base.png", tmp / "base_bald.png", tmp / "thumb.png"

    progress(15, "正在画新朋友…")
    dashscope_gen.edit(BASE_RAW, prompt, base)
    _fit(base, (960, 1440))

    progress(60, "再画一张没头发的底图…")
    dashscope_gen.edit(base, templates.MODEL_BALD_PROMPT, base_bald)
    _fit(base_bald, templates.MODEL_BALD_SIZE)

    progress(85, "裁一张小图…")
    _thumb(base, thumb, templates.MODEL_THUMB)

    # 去背景：edit 输出是白底不透明图，直接叠在场景上会盖住场景。
    # 构图锁定下 base 与 BASE_RAW 全身形状一致，用参考掩码把背景抠成透明；
    # base_bald 是 base 的无发同形状版，复用 base 的 alpha 掩码缩放套用即可。
    _make_transparent(base, _ref_mask())
    base_alpha = Image.open(base).split()[-1]
    _make_transparent(base_bald, base_alpha)

    rel = f"tmp/{tmp.name}"
    preview = {
        "base": store.url_for(rel, "base.png"),
        "base_bald": store.url_for(rel, "base_bald.png"),
        "thumb": store.url_for(rel, "thumb.png"),
    }
    return preview, {
        "prompt": prompt,
        "suggested_name": templates.model_auto_name(params),
    }


def commit(tmp: Path, params: dict, name: str, extra: dict) -> dict:
    """把预览产物搬进正式目录，返回写入 manifest 的记录。"""
    mid = store.new_id("model")
    shutil.move(str(tmp / "base.png"), store.DIRS["models"] / f"{mid}.png")
    shutil.move(str(tmp / "base_bald.png"), store.DIRS["models"] / f"{mid}_bald.png")
    shutil.move(str(tmp / "thumb.png"), store.DIRS["model_thumbs"] / f"{mid}.png")
    return {
        "id": mid,
        "name": (name or extra.get("suggested_name") or "我的新朋友").strip()[:12],
        "base": store.url_for("models", f"{mid}.png"),
        "base_bald": store.url_for("models", f"{mid}_bald.png"),
        "thumb": store.url_for("models", "thumbs", f"{mid}.png"),
        "params": templates.normalize_model_params(params),
        "prompt": extra.get("prompt", ""),
        "created_at": int(time.time()),
    }
