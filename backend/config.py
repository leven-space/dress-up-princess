"""集中配置：读取项目根 .env，提供 DashScope 相关配置。"""
import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
# 与 scripts/gen_assets.py 共用项目根目录的 .env
load_dotenv(BASE_DIR.parent / ".env")

# ---- DashScope（百炼）----
DASHSCOPE_API_KEY: str = os.getenv("DASHSCOPE_API_KEY", "")

# LLM：qwen 对话模型（qwen3.8-flash 需走 MultiModalConversation，见 llm.py）
LLM_MODEL: str = os.getenv("LLM_MODEL", "qwen3.8-flash")

# ---- AI 调用每日限额（体验环境成本控制）----
# 全局开关（默认开启）。运营可在 RUNTIME_DIR/ai_limit.json 写 {"enabled":false}
# 临时关闭，无需重启；env 仅作默认值。
AI_LIMIT_ENABLED: bool = os.getenv("AI_LIMIT_ENABLED", "1") == "1"
# 每日 AI 动作上限（生成/对话/语音预览各算 1 次），每天 12:00 惰性重置。
AI_LIMIT_DAILY_QUOTA: int = int(os.getenv("AI_LIMIT_DAILY_QUOTA", "100"))

# 运行时状态目录：存放每日计数器与限额运行时配置（跨进程落文件，需持久卷）。
RUNTIME_DIR = Path(os.getenv("RUNTIME_DIR", str(BASE_DIR.parent / "runtime")))

# ASR：Paraformer 实时识别模型
ASR_MODEL: str = os.getenv("ASR_MODEL", "paraformer-realtime-v2")
ASR_SAMPLE_RATE: int = 16000

# TTS：CosyVoice 合成（音色按角色配置，见 characters.py）
TTS_MODEL: str = os.getenv("TTS_MODEL", "cosyvoice-v2")

# ---- CORS ----
# 开发时前后端分离（vite 5180）；Docker 同源部署时前端由 FastAPI 托管（无需跨域）。
# 若前端单独域名访问，通过 ALLOWED_ORIGINS 环境变量（逗号分隔）覆盖。
ALLOWED_ORIGINS: list = [
    o.strip()
    for o in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5180,http://127.0.0.1:5180,http://localhost:8100",
    ).split(",")
    if o.strip()
]

# ---- 静态资源 ----
STATIC_DIR = BASE_DIR / "static"
TTS_CACHE_DIR = STATIC_DIR / "tts"
TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)


def check_dashscope_key() -> bool:
    """DASHSCOPE_API_KEY 是否已配置。"""
    return bool(DASHSCOPE_API_KEY)
