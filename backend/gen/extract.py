"""服饰图层差分抠图：把「穿好衣服的整身图」与底图做差，提出透明服装图层。

逐字移植自 scripts/extract_layer.py，保证在线生成的图层与本地 build_assets.py
产出的内置图层像素级一致（同一套配准 + 差分 + 形态学参数）。

流水线：
  1. register：在小图上用边缘图 FFT 互相关做 25 档 scale(0.88~1.12) 全局配准，
     修正图生图模型重绘带来的轻微缩放/位移漂移。
  2. 逐像素色彩距离 -> 二值掩码（阈值）。
  3. 可选 ROI 纵向分带（只保留该服饰类目可能出现的区域，过滤噪声）。
  4. 形态学开/闭 + 填洞 + 丢弃过小连通域。
  5. 轻微腐蚀 + 高斯羽化 alpha，输出整幅 RGBA 图层与方形透明缩略图。
"""
from __future__ import annotations

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage, signal

DOWN = 4  # 配准在 1/4 分辨率上进行


def edge_map(gray: np.ndarray) -> np.ndarray:
    gx = ndimage.sobel(gray, axis=1)
    gy = ndimage.sobel(gray, axis=0)
    e = np.hypot(gx, gy)
    m = e.max()
    return e / m if m > 0 else e


def register(base: Image.Image, dressed: Image.Image) -> Image.Image:
    """找到 dressed 相对 base 的最佳 scale+平移并 warp 回 base 画布。"""
    bw, bh = base.size
    b_small = np.asarray(base.convert("L").resize((bw // DOWN, bh // DOWN))).astype(np.float64)
    b_edge = edge_map(b_small)

    best = (0.0, 1.0, 0, 0)  # score, scale, dx, dy（小图坐标）
    for scale in np.linspace(0.88, 1.12, 25):
        sw, sh = int(bw // DOWN * scale), int(bh // DOWN * scale)
        d_small = np.asarray(dressed.convert("L").resize((sw, sh))).astype(np.float64)
        d_edge = edge_map(d_small)
        corr = signal.fftconvolve(b_edge, d_edge[::-1, ::-1], mode="full")
        peak = np.unravel_index(np.argmax(corr), corr.shape)
        score = corr[peak]
        dy = peak[0] - (sh - 1)
        dx = peak[1] - (sw - 1)
        if score > best[0]:
            best = (score, scale, dx, dy)

    _, scale, dx, dy = best
    tw, th = int(bw * scale), int(bh * scale)
    warped = dressed.convert("RGB").resize((tw, th), Image.LANCZOS)
    canvas = Image.new("RGB", (bw, bh), (255, 255, 255))
    canvas.paste(warped, (dx * DOWN, dy * DOWN))
    return canvas


def extract_layer(
    base_path: str,
    dressed_path: str,
    layer_path: str,
    thumb_path: str,
    thresh: int = 45,
    min_area: int = 1200,
    roi=None,
    drop_white: bool = False,
) -> float:
    """提出透明服饰图层；返回 mask 覆盖率（0~1），供上游判断抠图质量。"""
    base = Image.open(base_path).convert("RGB")
    dressed = register(base, Image.open(dressed_path))

    b = np.asarray(base).astype(np.int16)
    d = np.asarray(dressed).astype(np.int16)
    dist = np.abs(b - d).max(axis=-1)
    mask = dist > thresh

    # 丢弃 dressed 中接近纯白的像素：用于不含白色元素的图层（如换小发型），
    # 这些像素只是原底图头发被换成背景露白处，会形成白色光晕。
    if drop_white:
        near_white = np.asarray(dressed).min(axis=-1) > 232
        mask &= ~near_white

    if roi is not None:
        h = mask.shape[0]
        y0, y1 = int(roi[0] * h), int(roi[1] * h)
        band = np.zeros_like(mask)
        band[y0:y1, :] = True
        mask &= band

    # 形态学开（去噪）后闭（填孔）
    mask = ndimage.binary_opening(mask, structure=np.ones((3, 3)), iterations=2)
    mask = ndimage.binary_closing(mask, structure=np.ones((5, 5)), iterations=3)
    mask = ndimage.binary_fill_holes(mask)

    # 丢弃过小残块
    labels, n = ndimage.label(mask)
    if n > 0:
        sizes = ndimage.sum(mask, labels, range(1, n + 1))
        keep = np.zeros(n + 1, dtype=bool)
        keep[1:] = sizes >= min_area
        mask = keep[labels]

    # 收边：用膨胀（而非腐蚀）吃掉底图残留边，避免腐蚀削掉衣服描边导致漏光；
    # 高斯羽化后做 alpha 阈值化（>=96→255, <=24→0），消灭半透明漏光带，只保留极窄过渡防锯齿
    alpha_mask = ndimage.binary_dilation(mask, structure=np.ones((3, 3)))
    alpha = Image.fromarray((alpha_mask * 255).astype(np.uint8))
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.8))
    a = np.asarray(alpha).astype(np.int16)
    a = np.where(a >= 96, 255, np.where(a <= 24, 0, a))
    alpha = Image.fromarray(a.astype(np.uint8))

    layer = dressed.convert("RGBA")
    layer.putalpha(alpha)
    layer.save(layer_path)

    # 缩略图：带内边距裁出内容，贴到透明正方形画布并缩到 256
    a = np.asarray(alpha)
    ys, xs = np.where(a > 8)
    if len(xs) > 0:
        pad = 30
        x0 = max(int(xs.min()) - pad, 0)
        y0 = max(int(ys.min()) - pad, 0)
        x1 = min(int(xs.max()) + pad, layer.width)
        y1 = min(int(ys.max()) + pad, layer.height)
        crop = layer.crop((x0, y0, x1, y1))
        side = max(crop.width, crop.height)
        square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        square.paste(crop, ((side - crop.width) // 2, (side - crop.height) // 2))
        square.thumbnail((256, 256), Image.LANCZOS)
        square.save(thumb_path)
    return float(mask.mean())
