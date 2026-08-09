"""生成任务的串行队列与状态机。

为什么串行（max_workers=1）：出图按次计费，且 NAS 是低功耗 ARM 机器，
并发跑几个任务只会同时变慢、还容易把额度烧光。孩子一次也只等一个结果。

状态机：
    queued → generating → preview → committed / discarded
                       ↘ failed
预览产物只落在 static/ugc/tmp/<job_id>/，确认入库才搬进正式目录，
因此任何中途失败都不会污染 manifest。
"""
from __future__ import annotations

import logging
import threading
import time
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field

from gen import scene, store, items, characters

logger = logging.getLogger(__name__)

# kind → 管线模块，需实现 run(tmp, params, progress) 与 commit(tmp, params, name, extra)
# M2 增加 "item"、M3 增加 "model" 时在此登记即可，队列本身无需改动。
PIPELINES = {"scene": scene, "items": items, "models": characters}

MAX_JOBS = 40  # 内存中保留的历史任务上限，超出后回收最旧的终态任务
# 预览产物的最长存活时间：孩子看了预览既不入库也不关弹窗（或直接关了浏览器）时，
# 这些 tmp 图不会有人来回收，靠这个 TTL 兜底扫掉。
PREVIEW_TTL = 30 * 60

_executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="gen")
_jobs: "OrderedDict[str, Job]" = OrderedDict()
_lock = threading.Lock()

ACTIVE = {"queued", "generating"}
TERMINAL = {"committed", "discarded", "failed"}


@dataclass
class Job:
    id: str
    kind: str
    params: dict
    status: str = "queued"
    progress: int = 0
    message: str = "排队中…"
    preview: dict = field(default_factory=dict)
    extra: dict = field(default_factory=dict)
    error: str = ""
    asset: dict | None = None
    created_at: float = field(default_factory=time.time)

    def to_json(self) -> dict:
        return {
            "job_id": self.id,
            "kind": self.kind,
            "status": self.status,
            "progress": self.progress,
            "message": self.message,
            "preview": self.preview,
            "suggested_name": self.extra.get("suggested_name", ""),
            "error": self.error,
            # 抠图覆盖率异常时前端提示「再画一张」，但预览仍照给
            "low_quality": self.extra.get("low_quality", False),
            "coverage": self.extra.get("coverage", 0),
            "asset": self.asset,
        }


def _sweep_stale_previews() -> None:
    """清掉没人认领的过期预览：只删 tmp 产物，任务本身转 discarded 留个痕。

    前端正常关弹窗会调 DELETE /jobs/<id>，但孩子直接关标签页 / 断网时不会，
    没有这个兜底，NAS 上的 static/ugc/tmp 会越堆越多。
    """
    now = time.time()
    for jid, job in list(_jobs.items()):
        if job.status == "preview" and now - job.created_at > PREVIEW_TTL:
            store.drop_tmp(jid)
            job.status, job.message = "discarded", "预览过期已清理"


def _evict() -> None:
    """回收最旧的历史任务，避免长期运行后 job 字典无限增长。

    优先回收终态任务；若全被未认领的 preview 占满，则连最旧的 preview 一起回收
    （preview 既不在 ACTIVE 也不在 TERMINAL，只认终态会导致这里永远回收不动）。
    """
    while len(_jobs) > MAX_JOBS:
        for jid, job in list(_jobs.items()):
            if job.status in TERMINAL:
                _jobs.pop(jid, None)
                store.drop_tmp(jid)
                break
        else:
            # 没有终态可回收，退而求其次：丢掉最旧的未认领预览
            for jid, job in list(_jobs.items()):
                if job.status == "preview":
                    _jobs.pop(jid, None)
                    store.drop_tmp(jid)
                    break
            else:
                return  # 剩下的都在排队/生成中（或已丢弃但 worker 未收尾），不动


def submit(kind: str, params: dict) -> Job:
    """建任务并入队；返回的 Job 可立刻给前端轮询。"""
    if kind not in PIPELINES:
        raise ValueError(f"不支持的生成类型：{kind}")
    job = Job(id=store.new_id(f"job_{kind}"), kind=kind, params=dict(params or {}))
    with _lock:
        _sweep_stale_previews()
        _jobs[job.id] = job
        _evict()
        waiting = sum(1 for j in _jobs.values() if j.status in ACTIVE) - 1
    job.message = "排队中…" if waiting > 0 else "马上开始…"
    _executor.submit(_run, job)
    return job


def _run(job: Job) -> None:
    # 排队期间就被丢弃（孩子还没等到出图就关了弹窗）：白花的钱能省一次是一次
    if job.status == "discarded":
        store.drop_tmp(job.id)
        return

    pipeline = PIPELINES[job.kind]
    tmp = store.job_tmp(job.id)

    def progress(pct: int, msg: str) -> None:
        job.progress, job.message = pct, msg

    job.status, job.progress, job.message = "generating", 5, "小仙女拿起画笔啦…"
    try:
        preview, extra = pipeline.run(tmp, job.params, progress)
    except Exception as e:  # noqa: BLE001 - 出图链路异常类型不稳定，统一转成失败态
        logger.exception("生成任务失败 %s", job.id)
        store.drop_tmp(job.id)
        if job.status != "discarded":
            job.status, job.progress = "failed", 100
            job.message = "这次没画成功，再试一次好吗？"
            job.error = str(e)
        return

    # 出图途中被丢弃：产物这时才安全删除（discard 不敢动正在写的目录）
    if job.status == "discarded":
        store.drop_tmp(job.id)
        return

    job.preview, job.extra = preview, extra
    job.status, job.progress, job.message = "preview", 100, "画好啦！"


def get(job_id: str) -> Job | None:
    with _lock:
        return _jobs.get(job_id)


def commit(job_id: str, name: str = "") -> dict:
    """确认入库：搬运产物 + 写 manifest。返回资产记录。"""
    job = get(job_id)
    if job is None:
        raise KeyError("任务不存在或已过期")
    if job.status != "preview":
        raise ValueError(f"当前状态不可入库：{job.status}")

    pipeline = PIPELINES[job.kind]
    tmp = store.job_tmp(job.id)
    record = pipeline.commit(tmp, job.params, name, job.extra)
    store.add(pipeline.KIND, record)

    store.drop_tmp(job.id)
    job.status, job.asset, job.message = "committed", record, "收进衣柜啦！"
    return record


def discard(job_id: str) -> bool:
    """丢弃预览产物（用户点了「再画一张」或直接关掉）。"""
    job = get(job_id)
    if job is None:
        return False
    if job.status in ACTIVE:
        # 还在排队/生成：只打标记，产物交给 _run 收尾时清理。
        # 这里直接 rmtree 会把 worker 正在写的文件删掉，抛一串 FileNotFoundError。
        job.status, job.message = "discarded", "已丢掉"
        return True
    store.drop_tmp(job_id)
    if job.status not in TERMINAL:
        job.status, job.message = "discarded", "已丢掉"
    return True
