"""UGC 资产落盘与清单（manifest.json）管理。

存储位于 STATIC_DIR/ugc 下，而 STATIC_DIR 在 Docker 中挂了 tts-data 命名卷，
因此用户创建的素材天然随卷持久化，重建容器不丢失；同时 /static 已由
main.py 挂载，图片无需新增任何静态路由即可直接被前端引用。

清单写入采用「全局锁 + 写临时文件 + os.replace 原子替换」，
避免并发写入把 manifest.json 截断成半个 JSON（这个文件一旦坏掉，
孩子做过的所有东西就都不见了）。
"""
from __future__ import annotations

import json
import logging
import os
import shutil
import threading
import time
import uuid
from pathlib import Path

from config import STATIC_DIR

logger = logging.getLogger(__name__)

UGC_DIR = STATIC_DIR / "ugc"
TMP_DIR = UGC_DIR / "tmp"
MANIFEST = UGC_DIR / "manifest.json"
URL_PREFIX = "/static/ugc"

KINDS = ("items", "scenes", "models")

# 各类资产的正式落盘目录
DIRS = {
    "items": UGC_DIR / "items",
    "item_layers": UGC_DIR / "items" / "layers",
    "item_thumbs": UGC_DIR / "items" / "thumbs",
    "scenes": UGC_DIR / "scenes",
    "scene_thumbs": UGC_DIR / "scenes" / "thumbs",
    "models": UGC_DIR / "models",
    "model_thumbs": UGC_DIR / "models" / "thumbs",
}

_lock = threading.Lock()


def init_dirs() -> None:
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    for d in DIRS.values():
        d.mkdir(parents=True, exist_ok=True)


def _empty() -> dict:
    return {"version": 1, "items": [], "scenes": [], "models": []}


def _read_unlocked() -> dict:
    if not MANIFEST.exists():
        return _empty()
    try:
        data = json.loads(MANIFEST.read_text("utf-8"))
    except (json.JSONDecodeError, OSError) as e:
        # 清单损坏时不要把整个游戏拖垮：备份现场，从空清单继续
        logger.error("manifest 解析失败，已备份并重置：%s", e)
        try:
            MANIFEST.rename(MANIFEST.with_suffix(f".broken.{int(time.time())}.json"))
        except OSError:
            pass
        return _empty()
    for k in KINDS:
        data.setdefault(k, [])
    data.setdefault("version", 1)
    return data


def _write_unlocked(data: dict) -> None:
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    tmp = MANIFEST.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), "utf-8")
    os.replace(tmp, MANIFEST)


def load() -> dict:
    """读取全量 UGC 清单。"""
    with _lock:
        return _read_unlocked()


def add(kind: str, record: dict) -> dict:
    """追加一条资产记录。"""
    if kind not in KINDS:
        raise ValueError(f"未知资产类型：{kind}")
    with _lock:
        data = _read_unlocked()
        data[kind].append(record)
        _write_unlocked(data)
    return record


def remove(kind: str, asset_id: str) -> dict | None:
    """摘除一条记录并删除其磁盘文件；返回被删记录，不存在返回 None。

    先改清单再删文件：即使删文件失败，游戏里也已经看不到它了，
    残留文件只是占点空间，不会变成前端的 404 破图。
    """
    if kind not in KINDS:
        raise ValueError(f"未知资产类型：{kind}")
    with _lock:
        data = _read_unlocked()
        hit = next((r for r in data[kind] if r.get("id") == asset_id), None)
        if hit is None:
            return None
        data[kind] = [r for r in data[kind] if r.get("id") != asset_id]
        _write_unlocked(data)

    for field in ("layer", "thumb", "bg", "base", "base_bald"):
        url = hit.get(field)
        if url:
            _unlink_url(url)
    return hit


def _unlink_url(url: str) -> None:
    """把 /static/ugc/... 映射回磁盘路径并删除，越界路径一律忽略。"""
    if not url.startswith(URL_PREFIX + "/"):
        return
    path = (UGC_DIR / url[len(URL_PREFIX) + 1:]).resolve()
    try:
        path.relative_to(UGC_DIR.resolve())
    except ValueError:
        logger.warning("拒绝删除 UGC 目录外的路径：%s", path)
        return
    try:
        path.unlink(missing_ok=True)
    except OSError as e:
        logger.warning("删除文件失败 %s：%s", path, e)


def new_id(category: str) -> str:
    """生成 UGC id，例如 u_scene_a1b2c3。

    ``u_`` 前缀保证与内置的 hair_1 / girl_1 / sky 永不冲突，
    前端也据此判断某个素材是否可删除。
    """
    return f"u_{category}_{uuid.uuid4().hex[:6]}"


def job_tmp(job_id: str) -> Path:
    """任务的临时产物目录（预览用，确认后才搬进正式目录）。"""
    d = TMP_DIR / job_id
    d.mkdir(parents=True, exist_ok=True)
    return d


def drop_tmp(job_id: str) -> None:
    shutil.rmtree(TMP_DIR / job_id, ignore_errors=True)


def sweep_tmp(max_age: float = 24 * 3600) -> int:
    """清理超期未确认的预览产物，返回清理数量。启动时调用一次。"""
    if not TMP_DIR.exists():
        return 0
    now, removed = time.time(), 0
    for d in TMP_DIR.iterdir():
        try:
            if d.is_dir() and now - d.stat().st_mtime > max_age:
                shutil.rmtree(d, ignore_errors=True)
                removed += 1
        except OSError:
            continue
    if removed:
        logger.info("清理过期预览目录 %d 个", removed)
    return removed


def url_for(*parts: str) -> str:
    """拼出 /static/ugc/<...> 形式的可访问 URL。"""
    return "/".join((URL_PREFIX, *parts))


init_dirs()
