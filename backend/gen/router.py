"""/api/gen 路由：模板选项、生成任务、UGC 清单增删。

注意：本路由必须在 main.py 挂载前端 SPA（app.mount("/")）之前 include，
否则所有请求会被 SPA 的通配路由吞掉，接口全部 404。
"""
from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from config import check_dashscope_key
from gen import queue, store, templates

router = APIRouter(prefix="/api/gen", tags=["gen"])


class JobRequest(BaseModel):
    kind: str = "scene"
    params: dict = Field(default_factory=dict)


class CommitRequest(BaseModel):
    name: str = ""


def _err(msg: str, code: int = 400) -> JSONResponse:
    return JSONResponse({"error": msg}, status_code=code)


@router.get("/options")
def get_options():
    """创建向导的选项树。ready=False 时前端应隐藏创建入口。"""
    return {
        "ready": check_dashscope_key(),
        "scene": templates.scene_options(),
        "item": templates.item_options(),
        "model": templates.model_options(),
    }


@router.post("/jobs")
def create_job(req: JobRequest):
    if not check_dashscope_key():
        return _err("还没有配置画图用的密钥，请先在 .env 里填 DASHSCOPE_API_KEY", 503)
    try:
        job = queue.submit(req.kind, req.params)
    except ValueError as e:
        return _err(str(e))
    return job.to_json()


@router.get("/jobs/{job_id}")
def get_job(job_id: str):
    job = queue.get(job_id)
    if job is None:
        return _err("任务不存在或已过期", 404)
    return job.to_json()


@router.post("/jobs/{job_id}/commit")
def commit_job(job_id: str, req: CommitRequest):
    try:
        record = queue.commit(job_id, req.name)
    except KeyError as e:
        return _err(str(e), 404)
    except ValueError as e:
        return _err(str(e))
    return {"asset": record}


@router.post("/jobs/{job_id}/retry")
def retry_job(job_id: str):
    """用同样的选项再画一张：丢掉旧预览，另起一个任务。"""
    job = queue.get(job_id)
    if job is None:
        return _err("任务不存在或已过期", 404)
    queue.discard(job_id)
    return queue.submit(job.kind, job.params).to_json()


@router.delete("/jobs/{job_id}")
def drop_job(job_id: str):
    return {"ok": queue.discard(job_id)}


@router.get("/assets")
def list_assets():
    """全量 UGC 清单，前端启动时读一次。"""
    return store.load()


@router.delete("/assets/{kind}/{asset_id}")
def delete_asset(kind: str, asset_id: str):
    if kind not in store.KINDS:
        return _err(f"未知资产类型：{kind}")
    removed = store.remove(kind, asset_id)
    if removed is None:
        return _err("素材不存在", 404)
    return {"removed": removed["id"]}
