"""M2 真实出图验证（分析版，不重复调用 API）：skirt / accessory。

直接分析 /tmp/verify_m2/{skirt,accessory}/ 下已生成的 dressed/layer/thumb：
  1. layer 必须为 960x1440 RGBA（与 base_raw 同尺寸，前端叠加坐标对齐）
  2. thumb 256x256 RGBA
  3. coverage 落在健康区间 [0.01, 0.55]（不触发 low_quality）
  4. mask 主体落在该类目预期的纵向 ROI 带内
  5. faithful：layer 叠回 base_raw 的重建图 ≈ register(dressed) 到 base 空间的图
     （验证差分抠图把模型改动画 faithfully 搬到了 base 坐标系，服饰叠加逻辑可直接复用）
  6. 产出对照图 base | 重建(穿上的样子) | layer(透明) | thumb
"""
from __future__ import annotations

import sys
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "backend"))

from gen.extract import register  # noqa: E402

BASE_RAW = ROOT / "backend" / "gen" / "bases" / "base_raw.png"
SRC = Path("/tmp/verify_m2")

CASES = {
    "skirt": {"expect_roi": (0.38, 0.92), "note": "彩虹条纹短裙 + 彩虹色"},
    "accessory": {"expect_roi": (0.0, 0.30), "note": "金色小皇冠 + 粉色宝石（ROI=None）"},
}


def overlay(layer: Image.Image, base: Image.Image) -> Image.Image:
    out = base.convert("RGBA").copy()
    out.alpha_composite(layer)
    return out


def analyze(name: str, spec: dict) -> dict:
    print(f"\n===== [{name}] {spec['note']} =====")
    d = SRC / name / "dressed.png"
    L = SRC / name / "layer.png"
    T = SRC / name / "thumb.png"
    rep = {"name": name, "checks": {}}

    layer = Image.open(L)
    thumb = Image.open(T)
    rep["checks"]["layer_mode"] = layer.mode
    rep["checks"]["layer_size"] = list(layer.size)
    rep["checks"]["thumb_mode"] = thumb.mode
    rep["checks"]["thumb_size"] = list(thumb.size)
    rep["checks"]["layer_ok"] = (layer.mode == "RGBA" and layer.size == (960, 1440))
    rep["checks"]["thumb_ok"] = (thumb.mode == "RGBA" and thumb.size == (256, 256))

    # register dressed 到 base 空间 + 重算 coverage（与 extract_layer 同口径）
    base = Image.open(BASE_RAW).convert("RGB")
    dressed_reg = register(base, Image.open(d))  # 960x1440 RGB，模型改动画落在 base 坐标
    b = np.asarray(base).astype(np.int16)
    dr = np.asarray(dressed_reg).astype(np.int16)
    dist = np.abs(b - dr).max(axis=-1)
    mask = dist > 45
    roi = spec.get("expect_roi")
    if name == "accessory":
        # accessory ROI=None，不裁带；但仍限制到人物主体（顶部皇冠区域为主）
        pass
    else:
        h = mask.shape[0]
        y0, y1 = int(roi[0] * h), int(roi[1] * h)
        band = np.zeros_like(mask)
        band[y0:y1, :] = True
        mask &= band
    from scipy import ndimage
    mask = ndimage.binary_opening(mask, structure=np.ones((3, 3)), iterations=2)
    mask = ndimage.binary_closing(mask, structure=np.ones((5, 5)), iterations=3)
    mask = ndimage.binary_fill_holes(mask)
    cov = float(mask.mean())
    rep["checks"]["coverage"] = round(cov, 4)
    rep["checks"]["coverage_ok"] = (0.01 <= cov <= 0.55)

    # mask 落点
    h, w = mask.shape
    ys, xs = np.where(mask)
    if len(ys) > 0:
        y_frac = ys.mean() / h
        if name == "accessory":
            in_band = 1.0 if y_frac < 0.35 else 0.0  # 皇冠应在头部
            band_label = "头部(<0.35)"
        else:
            in_band = float(((ys / h >= roi[0]) & (ys / h <= roi[1])).mean())
            band_label = f"{roi}"
        rep["checks"]["mask_center_y_frac"] = round(float(y_frac), 3)
        rep["checks"]["mask_in_band({})".format(band_label)] = round(in_band, 3)
        rep["checks"]["roi_ok"] = bool(in_band >= 0.80)
    else:
        rep["checks"]["roi_ok"] = False

    # faithful：layer 叠回 base 的重建图 ≈ dressed_reg（同坐标空间）
    recon = overlay(layer, base).convert("RGB")
    rr = np.asarray(recon).astype(np.float64)
    dd = np.asarray(dressed_reg).astype(np.float64)
    mse = float(((rr - dd) ** 2).mean())
    rep["checks"]["recon_vs_registered_mse"] = round(mse, 3)
    # 仅在完全不透明核心（alpha>0.95，排除羽化融合边缘）评估
    alpha = np.asarray(layer.split()[-1]).astype(np.float64) / 255.0
    core = alpha > 0.95
    if core.sum() > 0:
        mse_core = float(((rr[core] - dd[core]) ** 2).mean())
        rep["checks"]["recon_mse_in_core"] = round(mse_core, 3)
    else:
        mse_core = 1e9
        rep["checks"]["recon_mse_in_core"] = None
    # 剪影 IoU：layer 的 alpha 掩码 vs 注册差分掩码（阈值 45）
    diff_mask = (np.abs(b - dr).max(axis=-1) > 45)
    if name != "accessory":
        h = diff_mask.shape[0]
        y0, y1 = int(roi[0] * h), int(roi[1] * h)
        band = np.zeros_like(diff_mask)
        band[y0:y1, :] = True
        diff_mask &= band
    am = alpha > 0.5
    inter = np.logical_and(am, diff_mask).sum()
    union = np.logical_or(am, diff_mask).sum()
    iou = float(inter / union) if union > 0 else 0.0
    rep["checks"]["silhouette_iou"] = round(iou, 3)
    rep["checks"]["recon_ok"] = bool(mse_core < 8.0 and iou > 0.80)

    # 对照图：base | 重建 | layer | thumb
    mont = Image.new("RGBA", (960 + 960 + 960 + 256, 1440), (240, 240, 240, 255))
    mont.paste(base.convert("RGBA"), (0, 0))
    mont.paste(recon.convert("RGBA"), (960, 0))
    mont.paste(layer, (1920, 0))
    mont.paste(thumb.convert("RGBA"), (1920 + 960, (1440 - 256) // 2))
    out = SRC / f"{name}_montage.png"
    mont.convert("RGB").save(out)
    rep["montage"] = str(out)
    return rep


def main():
    results = []
    for name, spec in CASES.items():
        if not (SRC / name / "layer.png").exists():
            results.append({"name": name, "error": "缺少已生成产物，请先跑真实出图"})
            continue
        results.append(analyze(name, spec))
    report = {
        "results": results,
        "all_ok": all(
            r.get("checks", {}).get("layer_ok") and r.get("checks", {}).get("thumb_ok")
            and r.get("checks", {}).get("coverage_ok") and r.get("checks", {}).get("roi_ok")
            and r.get("checks", {}).get("recon_ok")
            for r in results if "checks" in r
        ),
    }
    (SRC / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), "utf-8")
    print("\n\n===== 汇总 =====")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return report["all_ok"]


if __name__ == "__main__":
    sys.exit(0 if main() else 1)
