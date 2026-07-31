# 👑 小公主换装屋（Dress Up Princess）

面向 6 岁儿童的卡通换装游戏：多人物 + 多套服装 + 场景切换 + 相册收藏，并为每个场景角色配了不同音色的 AI 语音对话。

## 功能

- **换装**：发型 / 上衣 / 裙子 / 鞋子 / 配饰 5 类共 20 件，全幅透明图层精准对齐叠加。
- **多人物**：4 个可切换人物（同姿势换肤色/发色，服装图层通用）。
- **场景切换**：6 个卡通背景（天空、花园、沙滩、城堡、卧室、雪国）。
- **相册**：拍照保存「人物 + 场景 + 搭配」到本地（localStorage），可回看、穿上、删除。
- **语音对话**：按住说话 + 免手持自由聊（VAD 自动断句），每个场景角色有独立人设与音色。

## 架构

- **前端**（仓库根目录）：Vite + React + TS。生产环境构建为静态资源，由后端 FastAPI 同源托管。
- **后端** `backend/`：FastAPI + AgentScope，对接阿里云百炼（DashScope）：
  - LLM：`qwen-plus`（按 `session:character` 独立多轮记忆 + 角色人设）
  - ASR：`paraformer-realtime-v2`（前端直接录 16k wav，免转码）
  - TTS：`cosyvoice-v2`，6 个场景角色各配不同音色（见 `backend/characters.py`）

## 本地开发

### 1. 后端

```bash
cd backend
# 复用/新建 venv 均可（示例复用共享 venv）
python3 -m venv .venv && ./.venv/bin/pip install -r requirements.txt
./.venv/bin/uvicorn main:app --port 8100
```

密钥读取项目根 `.env`（与 `scripts/gen_assets.py` 共用）：`cp .env.example .env` 后填入 `DASHSCOPE_API_KEY`。

### 2. 前端

```bash
npm install
npm run dev   # http://localhost:5180（已代理 /api 与 /static 到 8100）
```

## Docker 部署（绿联 NAS / arm64）

适用于 ARM 架构的绿联 NAS（如 **DH4300 Plus**，瑞芯微 8 核 ARM64）。前后端打包为**单一镜像**，FastAPI 同源托管前端，只需暴露一个端口 `8100`。

### 在 Mac（Apple Silicon）上构建镜像

```bash
# 首次需要：启动 Apple container 与构建器（需已装 Rosetta）
container system start
container builder start

# 构建 arm64 镜像（默认用国内镜像源；网络通畅可加 --build-arg MIRROR=docker.io）
container build --arch arm64 -t dress-up-princess:latest .

# 导出：container 只能导 OCI 格式，用 skopeo 转为标准 docker-archive 并压缩
container image save --platform linux/arm64 -o dup-oci.tar dress-up-princess:latest
skopeo copy --insecure-policy --override-os linux --override-arch arm64 \
  oci-archive:dup-oci.tar \
  docker-archive:dress-up-princess-docker.tar:dress-up-princess:latest
gzip dress-up-princess-docker.tar   # 得到 dress-up-princess-docker.tar.gz
```

### 在绿联 NAS 上部署

1. 把 `dress-up-princess-docker.tar.gz`、`docker-compose.yml`、`.env.example` 上传到 NAS 同一目录。
2. 加载镜像：`docker load -i dress-up-princess-docker.tar.gz`
3. 配置密钥：`cp .env.example .env`，编辑填入 `DASHSCOPE_API_KEY`。
4. 启动：`docker compose up -d`
5. 浏览器访问 `http://<NAS-IP>:8100`。

> 换装、场景、相册为纯前端功能，未配 `DASHSCOPE_API_KEY` 也能正常玩；仅语音对话在缺 key 时走降级文案。TTS 音频缓存持久化到命名卷 `tts-data`。
> 麦克风采集需浏览器授权，且非 `localhost` 的 HTTP 访问可能被浏览器限制麦克风权限——如需在 NAS IP 上使用语音，建议配置 HTTPS 反向代理。

## 玩法

1. 左侧竖列头像切换人物，底部场景条切换背景。
2. 点分类标签选发型/上衣/裙子/鞋子/配饰，给小公主换装；「随机搭配」「重新开始」一键操作。
3. 「拍照保存」把当前造型收进相册，可随时回看、穿上或删除。
4. 按住右下角大话筒说话，松开后当前场景的小公主会用她的专属童声回答；也可打开「自由聊」免手持连续对话。
