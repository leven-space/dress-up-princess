# 👑 小公主换装屋（Dress Up Princess）

面向 6 岁儿童的卡通换装游戏：多人物 + 多套服装 + 场景切换 + 相册收藏，并为每个场景角色配了不同音色的 AI 语音对话。

## 功能

- **换装**：发型 / 上衣 / 裙子 / 鞋子 / 配饰 5 类共 23 件，全幅透明图层精准对齐叠加（发型新增至 7 款）。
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

适用于 ARM 架构的绿联 NAS（如 **DH4300 Plus / DHP 系列**，瑞芯微 ARM64）。前后端打包为**单一镜像**，FastAPI 同源托管前端，暴露两个端口：

| 端口 | 协议 | 用途 |
|------|------|------|
| `8100` | HTTP | 换装/相册可玩；受浏览器安全策略限制，**麦克风语音不可用** |
| `8443` | HTTPS（自签证书） | 完整功能含语音对话，首次需在设备上信任证书 |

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
3. 配置：`cp .env.example .env`，填入 `DASHSCOPE_API_KEY`，并把 `CERT_HOSTS` 设为 NAS 的局域网 IP（如 `CERT_HOSTS=192.168.31.100`，写入自签证书，语音必需）。
4. 启动：`docker compose up -d`
5. 换装体验：`http://<NAS-IP>:8100`；含语音完整体验：`https://<NAS-IP>:8443`。

### 让麦克风语音在 iPad/手机上可用（一次性）

浏览器只在安全上下文（HTTPS 或 localhost）开放录音，因此需要访问 8443 并信任自签证书：

- **iPad / iPhone (Safari)**：
  1. Safari 打开 `https://<NAS-IP>:8443/cert` 下载证书，允许下载描述文件；
  2. 设置 → 通用 → VPN与设备管理 → 安装该描述文件；
  3. 设置 → 通用 → 关于本机 → 证书信任设置 → 打开对 `dress-up-princess` 的完全信任；
  4. 重新打开 `https://<NAS-IP>:8443`，首次点麦克风时允许录音。
- **桌面 Chrome/Edge**：访问 8443 时点「高级 → 继续前往」即可；或同样安装信任证书去掉警告。
- 证书持久化在 `cert-data` 卷，重建容器不换证书；修改 `CERT_HOSTS`（如 NAS 换 IP）后需 `docker compose down && docker volume rm <项目>_cert-data` 再起，设备重新信任。

> 换装、场景、相册为纯前端功能，未配 `DASHSCOPE_API_KEY` 也能正常玩；仅语音对话在缺 key 时走降级文案。TTS 音频缓存持久化到命名卷 `tts-data`。

## 玩法

1. 左侧竖列头像切换人物，底部场景条切换背景。
2. 点分类标签选发型/上衣/裙子/鞋子/配饰，给小公主换装；「随机搭配」「重新开始」一键操作。
3. 「拍照保存」把当前造型收进相册，可随时回看、穿上或删除。
4. 按住右下角大话筒说话，松开后当前场景的小公主会用她的专属童声回答；也可打开「自由聊」免手持连续对话。
