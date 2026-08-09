"""AI 调用每日限额：文件计数 + 每天 12:00 惰性重置 + 状态查询。

为什么落文件 + flock：
    容器起两个独立 uvicorn 进程（8100/8443），内存互不共享，纯内存计数器会
    各算各的、额度翻倍。计数器写 JSON 文件，read-modify-write 用 fcntl.flock
    跨进程互斥（Starlette 是单进程内多线程，flock 在 Unix 上对同进程多 fd 也安全）。

为什么惰性重置、不引调度器：
    requirements 里没有 apscheduler/celery，且「每天 12:00」只需在请求时比对最近一次
    12:00 边界即可，无需常驻定时器。

计数粒度：按「用户动作」——一次生成 / 一次对话 / 一次语音预览 = 1 次；用户点
「重试」算新动作（前端各自发起新请求）。
"""
from __future__ import annotations

import json
import time
from contextlib import contextmanager
from datetime import datetime, timedelta
from pathlib import Path

import fcntl

from config import AI_LIMIT_DAILY_QUOTA, AI_LIMIT_ENABLED, RUNTIME_DIR

QUOTA_FILE = RUNTIME_DIR / "quota.json"
CONFIG_FILE = RUNTIME_DIR / "ai_limit.json"
LOCK_FILE = RUNTIME_DIR / "quota.lock"

RESET_HOUR = 12  # 每天 12:00 重置


@contextmanager
def _locked():
    """跨进程互斥：锁文件随开随用，不需要预创建。"""
    RUNTIME_DIR.mkdir(parents=True, exist_ok=True)
    with open(LOCK_FILE, "a+") as f:
        fcntl.flock(f.fileno(), fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(f.fileno(), fcntl.LOCK_UN)


def _now() -> datetime:
    return datetime.now()


def _window_start(now: datetime) -> datetime:
    """最近一次 <= now 的 12:00 边界（本地时间）。"""
    start = now.replace(hour=RESET_HOUR, minute=0, second=0, microsecond=0)
    if now < start:
        start -= timedelta(days=1)
    return start


def _resets_at(now: datetime) -> datetime:
    """下一次重置时间 = 当前窗口起点 + 24h。"""
    return _window_start(now) + timedelta(days=1)


def load_config() -> tuple[bool, int]:
    """返回 (enabled, daily_quota)。优先 ai_limit.json 运行时覆盖，否则回退 env 默认。"""
    enabled, quota = AI_LIMIT_ENABLED, AI_LIMIT_DAILY_QUOTA
    if CONFIG_FILE.is_file():
        try:
            data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            if isinstance(data.get("enabled"), bool):
                enabled = data["enabled"]
            if isinstance(data.get("daily_quota"), int):
                quota = data["daily_quota"]
        except Exception:
            pass
    return enabled, quota


def _read_quota() -> dict:
    if QUOTA_FILE.is_file():
        try:
            data = json.loads(QUOTA_FILE.read_text(encoding="utf-8"))
            if isinstance(data, dict) and "count" in data:
                return data
        except Exception:
            pass
    return {"count": 0, "last_reset_ts": 0.0}


def _write_quota(data: dict) -> None:
    tmp = QUOTA_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    tmp.replace(QUOTA_FILE)  # 原子替换，避免并发读到半截 JSON


def _reset_if_needed(now: datetime, data: dict) -> None:
    """窗口已越过 12:00 边界则清零计数，并把 last_reset 推到本次请求时刻。"""
    if data.get("last_reset_ts", 0.0) < _window_start(now).timestamp():
        data["count"] = 0
        data["last_reset_ts"] = now.timestamp()


def check_and_increment() -> dict:
    """检查额度并（在启用时）计数 +1。返回状态字典，含 allowed 字段。

    - 开关关闭：直接放行（allowed=True，remaining=None）。
    - 共享额度用尽：allowed=False，前端据 429 提示今日次数已用完。
    """
    enabled, quota = load_config()
    now = _now()
    if not enabled:
        return _status(enabled, quota, _peek_count(now), now, allowed=True)
    with _locked():
        data = _read_quota()
        _reset_if_needed(now, data)
        if data["count"] >= quota:
            return _status(enabled, quota, data["count"], now, allowed=False)
        data["count"] += 1
        _write_quota(data)
        return _status(enabled, quota, data["count"], now, allowed=True)


def _peek_count(now: datetime) -> int:
    """只读当前计数（顺带惰性重置），用于展示，不增加额度。"""
    with _locked():
        data = _read_quota()
        _reset_if_needed(now, data)
        _write_quota(data)
        return data["count"]


def get_status() -> dict:
    """给前端的轻量指标：剩余次数 / 重置时间。"""
    enabled, quota = load_config()
    now = _now()
    with _locked():
        data = _read_quota()
        _reset_if_needed(now, data)
        _write_quota(data)
        count = data["count"]
    return _status(enabled, quota, count, now)


def _status(
    enabled: bool, quota: int, used: int, now: datetime, allowed: bool = True
) -> dict:
    return {
        "enabled": enabled,
        "daily_quota": quota,
        "used": used,
        "remaining": max(quota - used, 0) if enabled else None,
        "resets_at": _resets_at(now).isoformat(),
        "now": now.isoformat(),
        "allowed": allowed,
    }
