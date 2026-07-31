"""DashScope CosyVoice TTS 封装：文字 + 角色音色 → mp3 文件。"""
from __future__ import annotations

import hashlib
import logging

import dashscope
from dashscope.audio.tts_v2 import SpeechSynthesizer

from config import DASHSCOPE_API_KEY, TTS_CACHE_DIR, TTS_MODEL
from utils import run_with_timeout

logger = logging.getLogger(__name__)
dashscope.api_key = DASHSCOPE_API_KEY

TTS_TIMEOUT = 30


def synthesize(text: str, voice: str) -> str | None:
    """用指定音色合成语音并写入静态目录，返回可访问的 URL；失败返回 None。"""
    if not text or not voice:
        return None
    name = hashlib.md5(f"{voice}:{text}".encode()).hexdigest()[:16] + ".mp3"
    file_path = TTS_CACHE_DIR / name
    if file_path.exists():
        return f"/static/tts/{name}"
    try:
        synthesizer = SpeechSynthesizer(model=TTS_MODEL, voice=voice)
        audio = run_with_timeout(lambda: synthesizer.call(text), TTS_TIMEOUT)
        if not audio:
            logger.warning("TTS 返回空音频 voice=%s", voice)
            return None
        file_path.write_bytes(audio)
        return f"/static/tts/{name}"
    except Exception as e:
        logger.error("TTS 异常 voice=%s: %s", voice, e)
        return None
