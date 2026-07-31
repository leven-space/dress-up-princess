"""通用工具：给无超时参数的阻塞 SDK 调用加超时兜底。"""
from __future__ import annotations

import concurrent.futures
from typing import Any, Callable

_executor = concurrent.futures.ThreadPoolExecutor(max_workers=16)


class CallTimeout(Exception):
    """阻塞调用超时。"""


def run_with_timeout(fn: Callable[[], Any], timeout: float) -> Any:
    """在线程池中执行 fn，超时抛 CallTimeout（挂起的线程不再被等待）。"""
    future = _executor.submit(fn)
    try:
        return future.result(timeout=timeout)
    except concurrent.futures.TimeoutError:
        future.cancel()
        raise CallTimeout(f"call timed out after {timeout}s") from None
