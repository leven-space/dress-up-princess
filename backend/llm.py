"""AgentScope 2.x 公主角色 Agent：qwen3.8-flash + 按 session+角色 多轮记忆。"""
from __future__ import annotations

import asyncio
import logging
import re
import threading
from collections import OrderedDict

from agentscope.agent import Agent
from agentscope.credential import DashScopeCredential
from agentscope.message import Msg, TextBlock
from agentscope.model import DashScopeChatModel

from characters import Character
from config import DASHSCOPE_API_KEY, LLM_MODEL, check_dashscope_key
from prompts import build_system_prompt
from utils import CallTimeout, run_with_timeout

logger = logging.getLogger(__name__)

# 会话表用短临界区全局锁保护；LLM 网络调用按会话键加锁（同会话串行、跨会话并行）
_agents: "OrderedDict[str, Agent]" = OrderedDict()
_session_locks: "dict[str, threading.Lock]" = {}
_registry_lock = threading.Lock()

MAX_SESSIONS = 200
LLM_TIMEOUT = 60
# 单会话记忆上限（条），超过后裁剪只保留最近一半
MAX_MEMORY_MSGS = 40


def _build_model() -> DashScopeChatModel:
    """构造 qwen3.8-flash 对话模型（AgentScope 2.x 走 OpenAI 兼容端点）。

    每次 LLM 调用都在独立的 asyncio 事件循环里新建 model：其内部
    openai.AsyncClient 会绑定首次使用的事件循环，跨 asyncio.run 复用会报错。
    """
    return DashScopeChatModel(
        credential=DashScopeCredential(api_key=DASHSCOPE_API_KEY),
        model=LLM_MODEL,
        parameters=DashScopeChatModel.Parameters(
            temperature=0.7,
            # 儿童短回复无需深度思考，降低首句延迟与 token 成本
            thinking_enable=False,
        ),
        stream=False,
    )


def _get_session(session_id: str, character: Character) -> "tuple[Agent, threading.Lock]":
    """获取/创建「会话+角色」的 Agent 与专属锁（LRU 淘汰最久未用会话）。

    键包含角色 id：同一 session 里每个角色有独立人设与记忆。
    """
    key = f"{session_id}:{character.id}"
    with _registry_lock:
        agent = _agents.get(key)
        if agent is None:
            while len(_agents) >= MAX_SESSIONS:
                evicted, _ = _agents.popitem(last=False)
                _session_locks.pop(evicted, None)
            agent = Agent(
                name=character.name,
                system_prompt=build_system_prompt(character),
                model=_build_model(),
            )
            _agents[key] = agent
        else:
            _agents.move_to_end(key)
        lock = _session_locks.setdefault(key, threading.Lock())
        return agent, lock


def _trim_memory(agent: Agent) -> None:
    """限制单会话记忆长度，防止 token 成本与内存无限增长。

    AgentScope 2.x 的对话历史保存在 ``agent.state.context``（user/assistant
    消息由 Agent 自动追加）；超限时原地保留最近一半即可。
    """
    try:
        ctx = agent.state.context
        if len(ctx) > MAX_MEMORY_MSGS:
            agent.state.context = ctx[-MAX_MEMORY_MSGS // 2:]
    except Exception as e:
        logger.warning("裁剪会话记忆失败: %s", e)


async def _agent_reply(agent: Agent, text: str) -> str:
    """在当前事件循环内绑定新模型客户端并驱动 Agent 完成一轮回复。"""
    agent.model = _build_model()
    reply = await agent.reply(
        Msg(name="小朋友", content=[TextBlock(text=text)], role="user"),
    )
    return reply.get_text_content()


# 句末切分：保留标点，用于流式逐句合成与代码级硬截断
_SENT_BOUNDARY = re.compile(r"(?<=[。！？!?….\n])")


def split_sentences(text: str) -> list[str]:
    """按句末标点切分成句（保留标点），去掉首尾空白与空片段。"""
    return [p.strip() for p in _SENT_BOUNDARY.split(text or "") if p.strip()]


def truncate_reply(text: str, max_sentences: int = 3, max_chars: int = 90) -> str:
    """代码级硬截断：切在句末标点，限制句数与字数。

    模型不一定可靠遵守长度提示词（旧 qwen-plus 实测会产出 300+ 字），仅靠
    prompts.py 的软约束无法保证短回复；而 TTS 是端到端延迟的主瓶颈（~88%），
    回复越长合成越慢。故在此兜底截断，把回答压到 1–3 句、<=90 字，显著降低
    「说完→听到」的等待。
    """
    text = (text or "").strip()
    if not text:
        return text
    sentences = split_sentences(text)
    out: list[str] = []
    total = 0
    for s in sentences:
        if len(out) >= max_sentences:
            break
        if total + len(s) > max_chars:
            if out:
                # 已有一句以上：切在句末，不再续加（保留完整句子）
                break
            # 单句即超长：硬截断到上限（尽量保留已有句末标点）
            s = s[:max_chars]
        out.append(s)
        total += len(s)
    return "".join(out).strip()


def chat(session_id: str, text: str, character: Character) -> str:
    """一轮对话：以指定角色人设回答，返回回复文本。"""
    if not check_dashscope_key():
        return "我还没有连接好魔法哦，请让爸爸妈妈先配置 DASHSCOPE_API_KEY。"
    if not text.strip():
        return "我没有听清呢，再说一次好吗？"

    try:
        agent, lock = _get_session(session_id, character)
        with lock:
            _trim_memory(agent)
            # AgentScope 2.x 为 async API；chat() 对上层保持同步，
            # 在线程池工作线程内用 asyncio.run 桥接，外层沿用 60s 硬超时。
            reply_text = run_with_timeout(
                lambda: asyncio.run(_agent_reply(agent, text)),
                LLM_TIMEOUT,
            )
        answer = (reply_text or "").strip()
        # 代码级硬截断：保证短回复，约束 TTS 合成时长（性能优化 P0）
        answer = truncate_reply(answer)
        return answer
    except CallTimeout:
        logger.error("LLM 调用超时 session=%s character=%s", session_id, character.id)
        return "哎呀，我想得太久啦，我们再说一次吧！"
    except Exception as e:
        logger.error("LLM 对话异常: %s", e)
        return "哎呀，魔法信号不太好，我们再试一次吧！"
