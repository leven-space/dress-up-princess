"""小公主换装屋 后端：FastAPI 语音对话接口。"""
from __future__ import annotations

import logging
import os
from pathlib import Path

from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

import asr
import llm
import tts
from characters import CHARACTERS, find_character
from config import ALLOWED_ORIGINS, STATIC_DIR, check_dashscope_key

logging.basicConfig(level=logging.INFO)

app = FastAPI(title="Dress Up Princess Voice")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

# 上传音频限制：15s 录音约 480KB，5MB 足够宽裕
MAX_AUDIO_BYTES = 5 * 1024 * 1024
# 仅允许的音频扩展名（防止 filename 注入临时文件路径）
ALLOWED_AUDIO_EXTS = {"wav", "webm", "ogg", "mp3", "m4a"}


class ChatRequest(BaseModel):
    session_id: str
    text: str
    character_id: str = ""


@app.get("/api/health")
def health():
    return {"ok": True, "dashscope_ready": check_dashscope_key()}


@app.get("/cert")
def download_cert():
    """下载自签 HTTPS 证书（iPad/手机安装信任后，麦克风语音可用）。"""
    cert = Path(os.environ.get("CERT_DIR", "/app/certs")) / "server.crt"
    if not cert.is_file():
        return JSONResponse({"error": "证书不存在（非 Docker HTTPS 部署模式）"}, status_code=404)
    return FileResponse(
        cert,
        media_type="application/x-x509-ca-cert",
        filename="dress-up-princess.crt",
    )


@app.get("/api/characters")
def list_characters():
    """角色列表（供调试/前端核对）。"""
    return {
        "characters": [
            {
                "id": c.id,
                "name": c.name,
                "voice": c.voice,
                "voice_desc": c.voice_desc,
                "greeting": c.greeting,
            }
            for c in CHARACTERS.values()
        ]
    }


@app.post("/api/chat")
def chat(req: ChatRequest):
    """文字对话（调试/验证用）：LLM → TTS。"""
    character = find_character(req.character_id)
    reply_text = llm.chat(req.session_id, req.text, character)
    audio_url = tts.synthesize(reply_text, character.voice)
    return {"reply_text": reply_text, "audio_url": audio_url, "character": character.name}


@app.post("/api/voice-chat")
def voice_chat(
    audio: UploadFile = File(...),
    session_id: str = Form(...),
    character_id: str = Form(""),
):
    """语音对话：ASR → LLM（角色人设）→ TTS（角色音色）一次完成。"""
    character = find_character(character_id)
    audio_bytes = audio.file.read(MAX_AUDIO_BYTES + 1)
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        return {
            "asr_text": "",
            "reply_text": "这段话太长啦，换短一点再试试好吗？",
            "audio_url": None,
            "character": character.name,
        }
    ext = (audio.filename or "").rsplit(".", 1)[-1].lower()
    suffix = "." + ext if ext in ALLOWED_AUDIO_EXTS else ".wav"
    asr_text = asr.recognize(audio_bytes, suffix=suffix)
    if not asr_text:
        return {
            "asr_text": "",
            "reply_text": "我没有听清呢，凑近一点再说一次好吗？",
            "audio_url": None,
            "character": character.name,
        }
    reply_text = llm.chat(session_id, asr_text, character)
    audio_url = tts.synthesize(reply_text, character.voice)
    return {
        "asr_text": asr_text,
        "reply_text": reply_text,
        "audio_url": audio_url,
        "character": character.name,
    }


# ---- 生产部署：托管已构建的前端 SPA（存在 frontend_dist 时，与 API 同源）----
# 必须在所有 /api 与 /static 路由注册之后再挂载根路径，避免抢占接口路由。
_FRONTEND_DIST = Path(__file__).resolve().parent / "frontend_dist"
if _FRONTEND_DIST.is_dir():
    app.mount("/", StaticFiles(directory=_FRONTEND_DIST, html=True), name="spa")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8100)
