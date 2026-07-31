"""集中配置：读取项目根 .env，提供 DashScope 相关配置。"""
import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
# 与 scripts/gen_assets.py 共用项目根目录的 .env
load_dotenv(BASE_DIR.parent / ".env")

# ---- DashScope（百炼）----
DASHSCOPE_API_KEY: str = os.getenv("DASHSCOPE_API_KEY", "")

# LLM：qwen 文本模型
LLM_MODEL: str = os.getenv("LLM_MODEL", "qwen-plus")

# ASR：Paraformer 实时识别模型
ASR_MODEL: str = os.getenv("ASR_MODEL", "paraformer-realtime-v2")
ASR_SAMPLE_RATE: int = 16000

# TTS：CosyVoice 合成（音色按角色配置，见 characters.py）
TTS_MODEL: str = os.getenv("TTS_MODEL", "cosyvoice-v2")

# ---- CORS ----
ALLOWED_ORIGINS: list = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5180,http://127.0.0.1:5180").split(",")
    if o.strip()
]

# ---- 静态资源 ----
STATIC_DIR = BASE_DIR / "static"
TTS_CACHE_DIR = STATIC_DIR / "tts"
TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)


def check_dashscope_key() -> bool:
    """DASHSCOPE_API_KEY 是否已配置。"""
    return bool(DASHSCOPE_API_KEY)
