"""DashScope Paraformer ASR 封装：音频文件 → 文字。"""
from __future__ import annotations

import logging
import shutil
import struct
import subprocess
import tempfile
from pathlib import Path

import dashscope
from dashscope.audio.asr import Recognition

from config import ASR_MODEL, ASR_SAMPLE_RATE, DASHSCOPE_API_KEY
from utils import run_with_timeout

# ASR v1 的 Recognition 只认全局 dashscope.api_key，不读 per-call 参数，
# 故在此统一设置全局 key（仅服务端默认 key，无 BYOK）。
dashscope.api_key = DASHSCOPE_API_KEY

logger = logging.getLogger(__name__)

ASR_TIMEOUT = 30
FFMPEG_TIMEOUT = 30


def _make_temp(suffix: str, data: bytes | None = None) -> str:
    """安全创建临时文件（替代已废弃的 mktemp），可选写入内容。"""
    fd, path = tempfile.mkstemp(suffix=suffix)
    with open(fd, "wb") as f:
        if data:
            f.write(data)
    return path


def _is_target_wav(data: bytes) -> bool:
    """校验是否为 16k 单声道 16bit PCM wav（前端标准输出），不符则需转码。"""
    if len(data) < 36 or data[:4] != b"RIFF" or data[8:12] != b"WAVE":
        return False
    try:
        fmt, channels, rate = struct.unpack_from("<HHI", data, 20)
    except struct.error:
        return False
    return fmt == 1 and channels == 1 and rate == ASR_SAMPLE_RATE


def _to_wav(src_path: str) -> str:
    """用 ffmpeg 把任意格式音频转成 16k 单声道 wav。"""
    dst = _make_temp(".wav")
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", src_path,
            "-ar", str(ASR_SAMPLE_RATE), "-ac", "1", "-f", "wav", dst,
        ],
        check=True,
        capture_output=True,
        timeout=FFMPEG_TIMEOUT,
    )
    return dst


def recognize(audio_bytes: bytes, suffix: str = ".wav") -> str:
    """识别一段音频，返回文本；失败返回空串。

    前端默认直接录制 16k 单声道 wav（按 wav 头校验），无需转码；
    其他格式/采样率则依赖本机 ffmpeg 转码。
    """
    src = _make_temp(suffix, audio_bytes)
    wav = None
    try:
        if suffix == ".wav" and _is_target_wav(audio_bytes):
            wav_path = src
        elif shutil.which("ffmpeg"):
            wav = _to_wav(src)
            wav_path = wav
        else:
            logger.error("音频非 16k 单声道 wav 且未安装 ffmpeg，无法识别")
            return ""
        # ASR v1 的 Recognition 只认全局 dashscope.api_key，故全局 key 已在本模块顶部设好。
        recognition = Recognition(
            model=ASR_MODEL,
            format="wav",
            sample_rate=ASR_SAMPLE_RATE,
            callback=None,
        )
        result = run_with_timeout(lambda: recognition.call(wav_path), ASR_TIMEOUT)
        if result.status_code != 200:
            logger.warning("ASR 失败: %s %s", result.status_code, result.message)
            return ""
        sentences = result.get_sentence() or []
        if isinstance(sentences, dict):
            sentences = [sentences]
        return "".join(s.get("text", "") for s in sentences).strip()
    except subprocess.CalledProcessError as e:
        logger.error("ffmpeg 转码失败: %s", e.stderr.decode(errors="ignore")[-300:])
        return ""
    except Exception as e:
        logger.error("ASR 异常: %s", e)
        return ""
    finally:
        for p in (src, wav):
            if p:
                Path(p).unlink(missing_ok=True)
