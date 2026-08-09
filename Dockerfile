# syntax=docker/dockerfile:1

# 构建时镜像/包源（默认国内镜像，网络通畅时可用 --build-arg 覆盖为官方源）
#   基础镜像源：--build-arg MIRROR=docker.io
#   pip 源：   --build-arg PIP_INDEX=https://pypi.org/simple/
#   npm 源：   --build-arg NPM_REGISTRY=https://registry.npmjs.org/
# 这些只影响构建时拉取，产出镜像仍是自包含的标准 OCI 镜像。
ARG MIRROR=docker.1ms.run

# ================= 阶段 1：构建前端（Vite 项目在仓库根目录）=================
FROM ${MIRROR}/library/node:20-slim AS frontend
ARG NPM_REGISTRY=https://registry.npmmirror.com/
WORKDIR /app
# 先装依赖以利用层缓存
COPY package.json package-lock.json ./
RUN npm ci --registry=${NPM_REGISTRY}
# 拷贝前端源码与静态素材（public/assets 内含人物/服装/场景图，会打进 dist）
COPY tsconfig.json vite.config.ts index.html ./
COPY src/ ./src/
COPY public/ ./public/
RUN npm run build

# ================= 阶段 2：后端运行时 =================
# 3.13 与本地素材生产环境同代：M2 在线抠图依赖的 numpy 2.5 / scipy 1.18 要求 >=3.12，
# 且必须与 scripts/extract_layer.py 跑在同一数值栈上才能保证图层逐像素一致。
FROM ${MIRROR}/library/python:3.13-slim AS runtime
ARG PIP_INDEX=https://mirrors.aliyun.com/pypi/simple/
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

# ffmpeg：非 16k 单声道音频的转码兜底（前端默认已录标准 wav，可选但更健壮）
# curl：容器健康检查用；openssl：首次启动生成自签 HTTPS 证书（麦克风需要安全上下文）
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg curl openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 先装 Python 依赖以利用层缓存
COPY backend/requirements.txt ./
RUN pip install -i ${PIP_INDEX} -r requirements.txt

# 拷贝后端源码（.dockerignore 已排除 .venv / __pycache__ / static / runs）
# 其中 backend/gen/bases/ 内的 base_raw.png 与 girl_1_bald.png 是 M2 在线抠图的差分基准图，
# 必须随镜像分发（raw_assets/ 已被 .dockerignore 排除，不能依赖它）。
COPY backend/ ./

# 放入构建好的前端静态资源，由 FastAPI 同源托管（main.py 检测 frontend_dist 目录）
COPY --from=frontend /app/dist ./frontend_dist

RUN chmod +x /app/entrypoint.sh

# 8100=HTTP（健康检查/降级访问），8443=HTTPS（麦克风语音需要）
EXPOSE 8100 8443

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -fsS http://localhost:8100/api/health || exit 1

CMD ["/app/entrypoint.sh"]
