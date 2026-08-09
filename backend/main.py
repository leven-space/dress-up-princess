"""小公主换装屋 后端：FastAPI 语音对话接口。"""
from __future__ import annotations

import json
import logging
import os
from pathlib import Path

from fastapi import FastAPI, File, Form, Header, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

import asr
import llm
import quota
import tts
import voices
from characters import CHARACTERS, Character, find_character
from config import ALLOWED_ORIGINS, STATIC_DIR, check_dashscope_key
from gen import store as gen_store
from gen.router import router as gen_router

logging.basicConfig(level=logging.INFO)

app = FastAPI(title="Dress Up Princess Voice")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---- AI 调用每日限额中间件 ----
# 在 CORS 之后、SPA 兜底挂载之前注册。对「消耗 AI 额度」的接口做计数/拦截：
# 达上限且未重置时返回 429，前端据 429 提示今日次数已用完。
def _is_limited(method: str, path: str) -> bool:
    if method != "POST":
        return False
    if path in (
        "/api/chat",
        "/api/voice-chat",
        "/api/voice-chat-stream",
        "/api/voice-preview",
        "/api/gen/jobs",
    ):
        return True
    # 生成「重试」：/api/gen/jobs/{id}/retry
    if path.startswith("/api/gen/jobs/") and path.endswith("/retry"):
        return True
    return False


class AILimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        if not _is_limited(request.method, request.url.path):
            return await call_next(request)
        status = quota.check_and_increment()
        if not status.get("allowed"):
            return JSONResponse(
                {"error": "今日 AI 体验次数已用完（每天 12:00 重置）。"},
                status_code=429,
            )
        return await call_next(request)


app.add_middleware(AILimitMiddleware)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

# 上传音频限制：15s 录音约 480KB，5MB 足够宽裕
MAX_AUDIO_BYTES = 5 * 1024 * 1024
# 仅允许的音频扩展名（防止 filename 注入临时文件路径）
ALLOWED_AUDIO_EXTS = {"wav", "webm", "ogg", "mp3", "m4a"}


class ChatRequest(BaseModel):
    session_id: str
    text: str
    character_id: str = ""
    voice: str = ""  # 手动指定的音色，留空则用角色默认


def resolve_voice(character: Character, voice: str) -> str:
    """确定本次合成用哪个音色：前端手选优先，非法值回退到角色默认。"""
    return voice if voices.is_valid(voice) else character.voice


@app.get("/api/health")
def health():
    return {"ok": True, "dashscope_ready": check_dashscope_key()}


@app.get("/api/ai-limit-status")
def ai_limit_status():
    """前端展示「今日剩余 N 次 / 12:00 重置」的指标。"""
    return quota.get_status()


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


@app.get("/api/voices")
def list_voices():
    """可选音色目录 + 各角色默认音色，供前端「手动设置音色」面板使用。"""
    return {
        "groups": voices.grouped(),
        "defaults": {c.id: c.voice for c in CHARACTERS.values()},
    }


@app.post("/api/voice-preview")
def voice_preview(voice: str = Form(...)):
    """试听：用固定短句合成指定音色。命中缓存时不消耗额度（中间件已跳过计数）。"""
    if not voices.is_valid(voice):
        return JSONResponse({"error": "未知音色"}, status_code=400)
    audio_url = tts.synthesize(voices.PREVIEW_TEXT, voice)
    if not audio_url:
        return JSONResponse({"error": "合成失败，请稍后重试"}, status_code=502)
    return {"voice": voice, "audio_url": audio_url}


@app.post("/api/chat")
def chat(req: ChatRequest):
    """文字对话（调试/验证用）：LLM → TTS。"""
    character = find_character(req.character_id)
    reply_text = llm.chat(req.session_id, req.text, character)
    audio_url = tts.synthesize(reply_text, resolve_voice(character, req.voice))
    return {"reply_text": reply_text, "audio_url": audio_url, "character": character.name}


@app.post("/api/voice-chat")
def voice_chat(
    audio: UploadFile = File(...),
    session_id: str = Form(...),
    character_id: str = Form(""),
    voice: str = Form(""),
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
    audio_url = tts.synthesize(reply_text, resolve_voice(character, voice))
    return {
        "asr_text": asr_text,
        "reply_text": reply_text,
        "audio_url": audio_url,
        "character": character.name,
    }


def _sse(event: str, data: dict) -> str:
    """把事件格式化为一行 SSE 报文（event + JSON data + 空行分隔）。"""
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


def _voice_chat_stream(
    audio_bytes: bytes,
    suffix: str,
    session_id: str,
    character,
    voice: str,
):
    """SSE 生成器：ASR → LLM(截断) → 逐句 TTS → 推送句子事件。

    逐句合成并即时推送，使前端能在第一句合成完就开播、后续句子在播放间隙
    并行合成，TTS 与播放重叠，显著降低「孩子说完→听到第一句」的等待（P2）。
    CosyVoice 空闲连接会被服务端关闭，故每次 synthesize 内部新建连接（不缓存）。
    """
    asr_text = asr.recognize(audio_bytes, suffix=suffix)
    if not asr_text:
        yield _sse("error", {"message": "我没有听清呢，凑近一点再说一次好吗？"})
        return
    yield _sse("asr", {"text": asr_text})

    reply_text = llm.chat(session_id, asr_text, character)
    resolved_voice = resolve_voice(character, voice)
    for i, sent in enumerate(llm.split_sentences(reply_text)):
        audio_url = tts.synthesize(sent, resolved_voice)
        if not audio_url:
            yield _sse("error", {"message": "合成失败，请稍后重试"})
            return
        yield _sse("sentence", {"index": i, "text": sent, "audio_url": audio_url})
    yield _sse("done", {"reply_text": reply_text, "character": character.name})


@app.post("/api/voice-chat-stream")
def voice_chat_stream(
    audio: UploadFile = File(...),
    session_id: str = Form(...),
    character_id: str = Form(""),
    voice: str = Form(""),
):
    """语音对话（流式 / SSE）：ASR→LLM→逐句 TTS，边合成边推送到前端顺序播放。

    相比非流式 /api/voice-chat，首句音频更早到达、且 TTS 与播放重叠，显著降低
    孩子「说完→听到第一句」的等待感。事件类型：asr / sentence / done / error。
    """
    character = find_character(character_id)
    audio_bytes = audio.file.read(MAX_AUDIO_BYTES + 1)
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        def _too_long():
            yield _sse("error", {"message": "这段话太长啦，换短一点再试试好吗？"})
        return StreamingResponse(_too_long(), media_type="text/event-stream")

    ext = (audio.filename or "").rsplit(".", 1)[-1].lower()
    suffix = "." + ext if ext in ALLOWED_AUDIO_EXTS else ".wav"
    return StreamingResponse(
        _voice_chat_stream(audio_bytes, suffix, session_id, character, voice),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# ---- 在线组件生成（/api/gen/*）----
# 必须在下面的 SPA 根路径挂载之前 include，否则会被通配路由吞掉。
app.include_router(gen_router)
gen_store.sweep_tmp()  # 清理上次运行遗留的未确认预览


# ---- 生产部署：托管已构建的前端 SPA（存在 frontend_dist 时，与 API 同源）----
# 必须在所有 /api 与 /static 路由注册之后再挂载根路径，避免抢占接口路由。
_FRONTEND_DIST = Path(__file__).resolve().parent / "frontend_dist"
if _FRONTEND_DIST.is_dir():
    app.mount("/", StaticFiles(directory=_FRONTEND_DIST, html=True), name="spa")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8100)
