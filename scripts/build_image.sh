#!/bin/bash
# 构建 dress-up-princess 镜像，并导出可被 Docker 直接 load 的归档。
#
# 环境前提：
#   - macOS / Apple Silicon，本机无 Docker Desktop
#   - Apple 官方容器 CLI：/opt/homebrew/bin/container
#   - 格式转换依赖 skopeo：brew install skopeo
#
# ⚠️ 必须在【普通 Terminal.app】中执行。
#    Apple container CLI 需要向 launchd 注册守护进程，在沙箱进程（WorkBuddy 等）
#    里会直接报 "Cannot run while sandboxed"，且无法通过 osascript 绕开。
#
# 用法（仓库根目录）：
#   bash scripts/build_image.sh                    # 构建 + 导出 tar.gz
#   bash scripts/build_image.sh --no-cache         # 不用层缓存重建
#   SKIP_EXPORT=1 bash scripts/build_image.sh      # 只构建本地镜像，不导出
#
# 产出：
#   ./dress-up-princess-docker.tar.gz  （docker-archive 格式，可 docker load）
#
# NAS 上导入：
#   gunzip -c dress-up-princess-docker.tar.gz | docker load
#   docker compose up -d
set -euo pipefail

IMG="dress-up-princess"
TAG_DATE="$(date +%Y-%m-%d-%H)"       # 例如 2026-08-01-17
ARCH="arm64"                           # Apple Silicon 上跑 linux/arm64
CT="container"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="/tmp/dup-export"                 # 中间产物放本地盘，不要放 iCloud 目录
OCI_TAR="${WORK}/${IMG}-oci.tar"
DOCKER_TAR="${WORK}/${IMG}-docker.tar"
FINAL="${REPO_ROOT}/${IMG}-docker.tar.gz"

# 收集可选的 container build 额外参数（如 --no-cache）
EXTRA_FLAGS=""
for a in "$@"; do
  EXTRA_FLAGS="${EXTRA_FLAGS} ${a}"
done

need() {
  command -v "$1" >/dev/null 2>&1 || { echo "错误：未找到 $1。$2" >&2; exit 1; }
}
need "$CT" "请先安装：brew install container"

# ---------- 守护进程 ----------
if ! "$CT" system status >/dev/null 2>&1; then
  echo "[1/6] 启动 container 系统服务 ..."
  "$CT" system start
  if ! "$CT" system status >/dev/null 2>&1; then
    echo "错误：container 守护进程启动失败。" >&2
    echo "若日志显示 'Cannot run while sandboxed'，说明当前不是普通 Terminal 环境。" >&2
    exit 1
  fi
else
  echo "[1/6] container 系统服务已在运行。"
fi

echo "[2/6] 启动 buildkit 构建器 ..."
"$CT" builder start >/dev/null 2>&1 || true

# ---------- 构建 ----------
echo "[3/6] 构建 ${IMG}:latest （linux/${ARCH}）..."
# shellcheck disable=SC2086
"$CT" build --arch "$ARCH" -t "${IMG}:latest" -f Dockerfile $EXTRA_FLAGS "$REPO_ROOT"

echo "      打日期标签 ${IMG}:${TAG_DATE}"
"$CT" image tag "${IMG}:latest" "${IMG}:${TAG_DATE}" 2>/dev/null || true

if [ "${SKIP_EXPORT:-0}" = "1" ]; then
  echo "[done] SKIP_EXPORT=1，跳过导出。本地镜像："
  "$CT" image list | grep -E "^${IMG}|NAME" || true
  exit 0
fi

# ---------- 导出并转成 Docker 格式 ----------
need skopeo "请先安装：brew install skopeo"
mkdir -p "$WORK"
rm -f "$OCI_TAR" "$DOCKER_TAR" "${DOCKER_TAR}.gz"

echo "[4/6] 导出 OCI 归档 ..."
"$CT" image save --platform "linux/${ARCH}" -o "$OCI_TAR" "${IMG}:latest"

# container 导出的是 OCI archive，docker load 不认，必须转 docker-archive。
# 冒号后的 repo:tag 不能省，否则 load 进去是 <none>:<none>。
echo "[5/6] 转换为 docker-archive ..."
TMPDIR="$WORK" skopeo copy --insecure-policy \
  --override-os linux --override-arch "$ARCH" \
  "oci-archive:${OCI_TAR}" \
  "docker-archive:${DOCKER_TAR}:${IMG}:latest"

echo "      校验归档元数据 ..."
skopeo inspect --insecure-policy "docker-archive:${DOCKER_TAR}" \
  | grep -E '"(RepoTags|Architecture|Os|Created)"' -A 2 | head -12

echo "[6/6] 压缩并落地 ..."
gzip -f -6 "$DOCKER_TAR"
gzip -t "${DOCKER_TAR}.gz"
mv -f "${DOCKER_TAR}.gz" "$FINAL"
rm -f "$OCI_TAR"

echo
echo "[done] 产物：$FINAL"
ls -lh "$FINAL"
echo
echo "NAS 上导入："
echo "  gunzip -c $(basename "$FINAL") | docker load"
echo "  docker compose up -d"
