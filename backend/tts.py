"""DashScope CosyVoice TTS 封装：文字 + 角色音色 → mp3 文件。"""
from __future__ import annotations

import hashlib
import logging
import time

import dashscope
from dashscope.audio.tts_v2 import SpeechSynthesizer

from config import DASHSCOPE_API_KEY, TTS_CACHE_DIR, TTS_MODEL
from utils import run_with_timeout

# TTS v2 的 SpeechSynthesizer 在构造时把全局 dashscope.api_key 快照进实例，
# 不读 per-call 参数，故在此统一设置全局 key（仅服务端默认 key，无 BYOK）。
dashscope.api_key = DASHSCOPE_API_KEY

logger = logging.getLogger(__name__)

TTS_TIMEOUT = 30
# DashScope 走 WebSocket，实测偶发 "connection is not established"，
# 属瞬时故障，重建连接重试即可成功。不重试的话孩子那边就是一声不吭。
TTS_ATTEMPTS = 3
TTS_RETRY_DELAY = 0.8


def synthesize(text: str, voice: str) -> str | None:
    """用指定音色合成语音并写入静态目录，返回可访问的 URL；失败返回 None。"""
    if not text or not voice:
        return None
    name = hashlib.md5(f"{voice}:{text}".encode()).hexdigest()[:16] + ".mp3"
    file_path = TTS_CACHE_DIR / name
    if file_path.exists():
        return f"/static/tts/{name}"

    for attempt in range(1, TTS_ATTEMPTS + 1):
        try:
            # 每次重试都新建 synthesizer：复用已断开的连接必然再次失败。
            # TTS v2 的 SpeechSynthesizer 只在构造时把全局 dashscope.api_key
            # 快照进实例，故全局 key 已在本模块顶部设好。
            synthesizer = SpeechSynthesizer(model=TTS_MODEL, voice=voice)
            audio = run_with_timeout(lambda: synthesizer.call(text), TTS_TIMEOUT)
            if audio:
                file_path.write_bytes(audio)
                return f"/static/tts/{name}"
            logger.warning("TTS 返回空音频 voice=%s（第 %d 次）", voice, attempt)
        except Exception as e:
            logger.warning("TTS 异常 voice=%s（第 %d 次）: %s", voice, attempt, e)
        if attempt < TTS_ATTEMPTS:
            time.sleep(TTS_RETRY_DELAY)

    logger.error("TTS 连续 %d 次失败 voice=%s", TTS_ATTEMPTS, voice)
    return None
