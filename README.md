# 👑 小公主换装屋（Dress Up Princess）

> 面向 6 岁儿童的卡通换装游戏：4 位小公主 × 36 件服饰 × 6 个场景 × 拍照相册 × AI 语音对话；支持在线生成专属场景 / 服饰 / 角色（UGC）、手工挑选音色、每日 AI 限额与 BYOK。
>
> A cartoon dress-up game for 6-year-olds — 4 princesses × 36 outfits × 6 scenes, a photo album, and AI voice chat. Ships with online UGC generation (scenes / outfits / characters), manual voice picking, a daily AI quota and BYOK.

[**English**](./README.en.md) · [MIT License](./LICENSE) · [Changelog](./CHANGELOG.md) · [Contributing](./CONTRIBUTING.md) · [Security](./SECURITY.md)

<p align="center">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-yellow.svg" /></a>
  <img alt="Python 3.13+" src="https://img.shields.io/badge/Python-3.13+-blue?logo=python&logoColor=white" />
  <img alt="Node 20+" src="https://img.shields.io/badge/Node-20+-green?logo=nodedotjs&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black" />
  <img alt="Vite 7" src="https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white" />
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.128-009688?logo=fastapi&logoColor=white" />
  <img alt="Made for kids 6+" src="https://img.shields.io/badge/Made%20for-6%E5%B2%81%2B-ff8fa3" />
  <a href="https://github.com/leven-space/dress-up-princess#-docker-部署绿联-nas--arm64"><img alt="Self-host" src="https://img.shields.io/badge/Self--host-Docker-2496ED?logo=docker&logoColor=white" /></a>
</p>

![小公主换装屋 社交预览 / Social Preview](./social-preview.png)

## 预览

<div align="center">

| 🌌 梦幻天空 | 🌷 花园草地 | 🏖 海边沙滩 |
| :--: | :--: | :--: |
| ![sky](./public/assets/scenes/sky.png) | ![garden](./public/assets/scenes/garden.png) | ![beach](./public/assets/scenes/beach.png) |
| 🏰 城堡大厅 | 🛏 温馨卧室 | ❄ 雪国星空 |
| ![castle](./public/assets/scenes/castle.png) | ![bedroom](./public/assets/scenes/bedroom.png) | ![snow](./public/assets/scenes/snow.png) |

</div>

---

## ✨ 功能一览

### 🎀 换装
- **5 大类共 36 件**：发型 7 / 上衣 7 / 裙子 7 / 鞋子 7 / 配饰 8，全幅透明图层（1024×1536）精准叠加。
- **4 位可切换小公主**：同姿势不同肤色 / 发色，服饰图层跨角色通用。
- **快捷操作**：「随机搭配」「重新开始」一键完成。
- **开发校准**：`?dev=1` 模式可视化微调每件服饰的 `dx / dy / scale` 偏移，方便接入自制素材。

### 🌈 场景与相册
- **6 个内置场景**：梦幻天空、花园草地、海边沙滩、城堡大厅、温馨卧室、雪国星空。
- **相册**：把「人物 + 场景 + 搭配」拍照存入本地（localStorage），随时回看、穿上或删除。

### 🎙 AI 语音对话（可选）
- **按住说话 / 免手持自由聊**：前端直接录制 16k wav（VAD 自动断句），无需转码。
- **每个场景一个专属人设 + 音色**：6 个角色基频 176–348Hz 均匀铺开，切换场景声音变化可感知（不再是"切了跟没切一样"）。
- **流式回复（SSE）**：实时输出文本，TTS 合成时长可控。
- **手工选音色**：每个角色可从音色库试听并独立覆盖，选择存浏览器本地。

### 🧬 在线生成（UGC）
- 描述一句话，在线生成 **自定义场景 / 服饰 / 角色**（基于 DashScope 文生图），预览满意后确认入库，不满意可一键重试。
- 生成内容与内置素材走同一注册表（`src/data/registry.ts`），可随时删除。

### 🛡 体验友好
- **每日 AI 限额**：默认开启（100 次/天，每天 12:00 惰性重置），避免体验环境成本失控；可在 `runtime-data` 卷中写 `ai_limit.json` 临时关闭，无需重启。
- **BYOK**：自带 `DASHSCOPE_API_KEY` 即用自己的账号额度，不再受演示限额约束。

> 换装、场景、相册均为纯前端功能，**未配置 `DASHSCOPE_API_KEY` 也能正常玩**；仅语音对话 / 在线生成在缺 key 时走降级文案。

---

## 🏗 架构

```
┌─────────────────────────────┐         ┌──────────────────────────────┐
│  前端（仓库根目录）             │         │  后端 backend/                │
│  Vite + React 19 + TS        │         │  FastAPI + AgentScope        │
│                              │         │                              │
│  换装舞台 / 相册 / 场景切换      │  /api/* │  LLM    qwen3.8-flash        │
│  VAD 录音 (16k wav)           │ ─────▶  │  ASR    paraformer-realtime  │
│  SSE 流式对话 / 试听           │  /static│  TTS    cosyvoice-v2         │
│  UGC 生成模态框                │  ◀───── │  语音角色人设 / 音色映射       │
│                              │         │  UGC 生成队列 / 限额 / 证书    │
└─────────────────────────────┘         └──────────────┬───────────────┘
                                                       │ DashScope（阿里云百炼）
                                                       ▼
                                              ┌──────────────────────┐
                                              │ qwen3.8-flash / paraformer │
                                              │  / cosyvoice 在线服务   │
                                              └──────────────────────┘
```

- **前端**：Vite + React + TS，生产构建为静态资源，由后端 FastAPI 同源托管（单镜像）。
- **后端** `backend/`：FastAPI + AgentScope 对接阿里云百炼（DashScope）。
  - LLM：`qwen3.8-flash`（经 MultiModalConversation 端点调用，按 `session:character` 独立多轮记忆 + 角色人设，见 `backend/characters.py` / `backend/prompts.py`）
  - ASR：`paraformer-realtime-v2`（前端直接录 16k wav，免转码）
  - TTS：`cosyvoice-v2`，6 个场景角色各配不同音色
  - UGC 生成：`backend/gen/`（DashScope 文生图 + 图层抠图 / 合成流水线）
  - 每日限额：`backend/quota.py`，计数器持久化到 `runtime-data` 卷

### 技术栈

| 层 | 技术 | 说明 |
| --- | --- | --- |
| 前端 | Vite 7 · React 19 · TypeScript 5.8 | 无 UI 框架依赖，纯 CSS 手写 |
| 后端 | FastAPI · uvicorn · AgentScope 2.0 · dashscope | Python 3.13+ |
| 图片处理 | Pillow · numpy · scipy | 在线抠图 / 图层合成（需 py≥3.12） |
| 部署 | Docker（单镜像） · 自签 HTTPS | 适配绿联 NAS 等 arm64 设备 |

---

## 🚀 快速开始（本地开发）

### 1. 后端（端口 8100）

```bash
cd backend
python3 -m venv .venv && ./.venv/bin/pip install -r requirements.txt
cp ../.env.example ../.env          # 填入 DASHSCOPE_API_KEY
./.venv/bin/uvicorn main:app --port 8100
```

### 2. 前端（端口 5180）

```bash
npm install
npm run dev        # http://localhost:5180（已代理 /api 与 /static 到 8100）
```

### 3. 生产构建

```bash
npm run build      # tsc --noEmit && vite build，产物在 dist/
```

> 密钥读取项目根 `.env`（与 `scripts/gen_assets.py` 共用）。缺 key 时换装 / 相册 / 场景完全可用，仅语音与在线生成走降级。

---

## 🐳 Docker 部署（绿联 NAS / arm64）

前后端打包为**单一镜像**，FastAPI 同源托管前端，暴露两个端口：

| 端口 | 协议 | 用途 |
| --- | --- | --- |
| `8100` | HTTP | 换装 / 相册可玩；受浏览器安全策略限制，**麦克风语音不可用** |
| `8443` | HTTPS（自签证书） | 完整功能含语音对话，首次需在设备上信任证书 |

### 在 Mac（Apple Silicon）上构建 arm64 镜像

```bash
# 首次需要：启动 Apple container 与构建器（需已装 Rosetta）
container system start
container builder start

# 构建 arm64 镜像（默认国内镜像源；网络通畅可加 --build-arg MIRROR=docker.io）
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

### 让麦克风语音在 iPad / 手机上可用（一次性）

浏览器只在安全上下文（HTTPS 或 localhost）开放录音，因此需访问 8443 并信任自签证书：

- **iPad / iPhone（Safari）**：
  1. Safari 打开 `https://<NAS-IP>:8443/cert` 下载证书，允许下载描述文件；
  2. 设置 → 通用 → VPN 与设备管理 → 安装该描述文件；
  3. 设置 → 通用 → 关于本机 → 证书信任设置 → 打开对 `dress-up-princess` 的完全信任；
  4. 重新打开 `https://<NAS-IP>:8443`，首次点麦克风时允许录音。
- **桌面 Chrome / Edge**：访问 8443 时点「高级 → 继续前往」即可；也可安装信任证书去掉警告。
- 证书持久化在 `cert-data` 卷，重建容器不换证书；修改 `CERT_HOSTS`（如 NAS 换 IP）后需 `docker compose down && docker volume rm <项目>_cert-data` 再起，设备重新信任。

> TTS 音频缓存持久化到命名卷 `tts-data`；每日 AI 限额计数器持久化到 `runtime-data` 卷。

---

## 🎮 玩法

1. 左上角竖列头像切换人物，右侧竖排按钮切换场景。
2. 点分类标签选发型 / 上衣 / 裙子 / 鞋子 / 配饰，给小公主换装；「随机搭配」「重新开始」一键操作。
3. 「拍照保存」把当前造型收进相册，可随时回看、穿上或删除。
4. 拖动右下角悬浮麦克风球，按住说话，松开后当前场景的小公主会用她的专属童声回答；也可打开「自由聊」免手持连续对话。
5. 点「生成」按钮，描述一句想要的东西，在线生成专属场景 / 服饰 / 角色，预览满意后确认入库。

---

## ⚙️ 环境变量

| 变量 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- |
| `DASHSCOPE_API_KEY` | 语音/UGC 必填 | — | 阿里云百炼 API Key；缺省时换装 / 相册正常，语音与生成走降级文案 |
| `CERT_HOSTS` | Docker 语音必填 | — | NAS 局域网 IP，写入自签证书 SAN |
| `LLM_MODEL` | 否 | `qwen3.8-flash` | 对话模型（qwen3.8 系列需走 MMC 端点，见 `backend/llm.py`） |
| `ASR_MODEL` | 否 | `paraformer-realtime-v2` | 语音识别模型 |
| `TTS_MODEL` | 否 | `cosyvoice-v2` | 语音合成模型 |
| `ALLOWED_ORIGINS` | 否 | `http://localhost:8100` | 前端单独域名访问时的允许来源（逗号分隔） |
| `AI_LIMIT_ENABLED` | 否 | `1` | 每日 AI 限额开关 |
| `AI_LIMIT_DAILY_QUOTA` | 否 | `100` | 每日 AI 动作上限 |
| `RUNTIME_DIR` | 否 | `/app/runtime` | 限额计数器与运行时配置目录（需持久卷） |

---

## 📁 项目结构

```
├── backend/                 # FastAPI 后端
│   ├── main.py              # 应用入口 / 语音对话 / SSE 流式接口
│   ├── characters.py        # 场景角色人设 + 默认音色（实测基频挑选）
│   ├── prompts.py           # 面向 6 岁儿童的系统提示词
│   ├── voices.py            # 可选音色全集（每款标注实测基频）
│   ├── llm.py / asr.py / tts.py   # DashScope 封装
│   ├── quota.py             # 每日 AI 限额（惰性重置）
│   └── gen/                 # UGC 在线生成（文生图 / 抠图 / 合成 / 队列）
├── src/                     # 前端（Vite + React + TS）
│   ├── components/          # 换装舞台 / 场景切换 / 语音聊天 / 生成模态框 …
│   ├── hooks/               # 相册 / 语音聊天 / 音色设置 …
│   ├── data/                # 服饰 / 场景 / 角色清单 + UGC 注册表
│   └── recorder.ts / vadRecorder.ts   # 16k wav 录制 + VAD 断句
├── public/assets/           # 全幅透明图层 / 场景 / 角色 / UI 图标
├── scripts/                 # 素材生产管线（抠图 / 建层 / 修复 / 校验）
├── raw_assets/              # 原始素材（gitignore，不入库）
├── docker-compose.yml       # 绿联 NAS 部署编排
├── Dockerfile               # 前端构建 + 后端运行 单镜像
└── .env.example             # 环境变量模板
```

---

## 🧩 素材是如何炼成的

`public/assets/` 下所有透明图层均由 `scripts/` 管线从 `raw_assets/` 原始图片自动生成（背景移除 → 分层 → 挖洞修复 → 逐像素校验），保证与运行时「同姿势换肤色 / 换发色」逻辑严格对齐。想新增一件服饰或一名角色，可以顺着 `scripts/build_assets.py` + `src/data/items.ts` 摸索流程。

---

## 🤝 贡献

欢迎任何形式的贡献 —— Bug 报告、功能建议、服饰 / 场景素材、代码。详见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 🔐 安全

发现安全漏洞请参照 [SECURITY.md](./SECURITY.md) 报告，请勿公开披露。

## 📜 更新日志

版本历史见 [CHANGELOG.md](./CHANGELOG.md)。

## 📄 许可

[MIT](./LICENSE) © 2026 小公主换装屋。素材与代码均可自由使用、修改与再分发，详见 LICENSE 全文。

---

*Made with 💖 for little princesses everywhere.*
