"""AgentScope 公主角色 Agent：qwen LLM + 按 session+角色 多轮记忆。"""
from __future__ import annotations

import logging
import threading
from collections import OrderedDict

import agentscope
from agentscope.agents import DialogAgent
from agentscope.message import Msg

from characters import Character
from config import DASHSCOPE_API_KEY, LLM_MODEL, check_dashscope_key
from prompts import build_system_prompt
from utils import CallTimeout, run_with_timeout

logger = logging.getLogger(__name__)

_initialized = False
_init_lock = threading.Lock()

# 会话表用短临界区全局锁保护；LLM 网络调用按会话键加锁（同会话串行、跨会话并行）
_agents: "OrderedDict[str, DialogAgent]" = OrderedDict()
_session_locks: "dict[str, threading.Lock]" = {}
_registry_lock = threading.Lock()

MAX_SESSIONS = 200
LLM_TIMEOUT = 60
# 单会话记忆上限（条），超过后裁剪只保留最近一半
MAX_MEMORY_MSGS = 40


def _ensure_init() -> None:
    global _initialized
    if _initialized:
        return
    with _init_lock:
        if _initialized:
            return
        agentscope.init(
            model_configs=[
                {
                    "config_name": "qwen_chat",
                    "model_type": "dashscope_chat",
                    "model_name": LLM_MODEL,
                    "api_key": DASHSCOPE_API_KEY,
                    "generate_args": {"temperature": 0.7},
                }
            ],
            save_log=False,
            save_code=False,
            save_api_invoke=False,
            use_monitor=False,
        )
        _initialized = True


def _get_session(session_id: str, character: Character) -> "tuple[DialogAgent, threading.Lock]":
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
            agent = DialogAgent(
                name=character.name,
                sys_prompt=build_system_prompt(character),
                model_config_name="qwen_chat",
            )
            _agents[key] = agent
        else:
            _agents.move_to_end(key)
        lock = _session_locks.setdefault(key, threading.Lock())
        return agent, lock


def _trim_memory(agent: DialogAgent) -> None:
    """限制单会话记忆长度，防止 token 成本与内存无限增长。"""
    try:
        if agent.memory.size() > MAX_MEMORY_MSGS:
            recent = agent.memory.get_memory(recent_n=MAX_MEMORY_MSGS // 2)
            agent.memory.clear()
            agent.memory.add(recent)
    except Exception as e:
        logger.warning("裁剪会话记忆失败: %s", e)


def chat(session_id: str, text: str, character: Character) -> str:
    """一轮对话：以指定角色人设回答，返回回复文本。"""
    if not check_dashscope_key():
        return "我还没有连接好魔法哦，请让爸爸妈妈先配置 DASHSCOPE_API_KEY。"
    if not text.strip():
        return "我没有听清呢，再说一次好吗？"

    try:
        _ensure_init()
        agent, lock = _get_session(session_id, character)
        with lock:
            _trim_memory(agent)
            reply = run_with_timeout(
                lambda: agent(Msg(name="小朋友", content=text, role="user")),
                LLM_TIMEOUT,
            )
        answer = reply.content if isinstance(reply.content, str) else str(reply.content)
        return answer.strip()
    except CallTimeout:
        logger.error("LLM 调用超时 session=%s character=%s", session_id, character.id)
        return "哎呀，我想得太久啦，我们再说一次吧！"
    except Exception as e:
        logger.error("LLM 对话异常: %s", e)
        return "哎呀，魔法信号不太好，我们再试一次吧！"
