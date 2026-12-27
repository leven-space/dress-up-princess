"""百炼（DashScope）出图封装：文生图 / 图生图。

行为与 scripts/gen_assets.py 的 t2i / edit 保持一致（同模型、同参数），
额外补上后端场景需要的超时与重试——沿用 tts.py 的三次重试范式，
出图偶发的瞬时失败不至于让孩子在进度页干等。
"""
from __future__ import annotations

import logging
import os
import time
import urllib.request
from pathlib import Path

import dashscope
from dashscope import ImageSynthesis, MultiModalConversation

from config import DASHSCOPE_API_KEY
from utils import run_with_timeout

logger = logging.getLogger(__name__)

# 与 scripts/gen_assets.py 同默认值，可用环境变量覆盖
T2I_MODEL = os.getenv("T2I_MODEL", "wan2.2-t2i-flash")
EDIT_MODEL = os.getenv("EDIT_MODEL", "qwen-image-2.1-turbo")

CALL_TIMEOUT = 120      # 单次出图调用上限
DOWNLOAD_TIMEOUT = 60   # 结果图下载上限
ATTEMPTS = 3
RETRY_DELAY = 1.0


class GenError(RuntimeError):
    """出图失败（已重试耗尽）。"""


def _download(url: str, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(url, timeout=DOWNLOAD_TIMEOUT) as resp:
        data = resp.read()
    if not data:
        raise GenError("下载到空图片")
    path.write_bytes(data)


def _retry(label: str, fn) -> str:
    """执行 fn 取图片 URL，失败重试；全部失败抛 GenError。"""
    last = ""
    for attempt in range(1, ATTEMPTS + 1):
        try:
            return run_with_timeout(fn, CALL_TIMEOUT)
        except Exception as e:  # noqa: BLE001 - SDK 异常类型不稳定，统一兜底
            last = str(e)
            logger.warning("%s 失败（第 %d 次）：%s", label, attempt, e)
            if attempt < ATTEMPTS:
                time.sleep(RETRY_DELAY)
    raise GenError(f"{label} 连续 {ATTEMPTS} 次失败：{last}")


def t2i(prompt: str, out_path: Path, size: str = "1024*1024", negative: str = "") -> None:
    """文生图，落盘到 out_path。"""

    def call() -> str:
        rsp = ImageSynthesis.call(
            model=T2I_MODEL, prompt=prompt, n=1, size=size, negative_prompt=negative,
            api_key=DASHSCOPE_API_KEY,
        )
        if rsp.status_code != 200:
            raise GenError(f"{rsp.code} {rsp.message}")
        return rsp.output.results[0].url

    _download(_retry(f"t2i:{T2I_MODEL}", call), out_path)
    logger.info("t2i 完成 %s", out_path)


def edit(image_path: Path, prompt: str, out_path: Path, negative: str = "") -> None:
    """图生图（在给定底图上按 prompt 改画），落盘到 out_path。
    negative 作为 negative_prompt 透传，用于约束材质/边缘（如避免半透明漏光）。"""

    def call() -> str:
        messages = [{
            "role": "user",
            "content": [{"image": f"file://{image_path}"}, {"text": prompt}],
        }]
        rsp = MultiModalConversation.call(
            model=EDIT_MODEL, messages=messages,
            result_format="message", watermark=False, negative_prompt=negative,
            api_key=DASHSCOPE_API_KEY,
        )
        if rsp.status_code != 200:
            raise GenError(f"{rsp.code} {rsp.message}")
        content = rsp.output.choices[0].message.content
        return next(c["image"] for c in content if "image" in c)

    _download(_retry(f"edit:{EDIT_MODEL}", call), out_path)
    logger.info("edit 完成 %s", out_path)
