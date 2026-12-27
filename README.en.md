# 👑 Dress Up Princess

> A cartoon dress-up game for 6-year-olds — 4 princesses × 36 outfits × 6 scenes, a photo album, and AI voice chat. Ships with online UGC generation (scenes / outfits / characters), manual voice picking, a daily AI quota and BYOK.
>
> 面向 6 岁儿童的卡通换装游戏：4 位小公主 × 36 件服饰 × 6 个场景 × 拍照相册 × AI 语音对话；支持在线生成专属场景 / 服饰 / 角色（UGC）、手工挑选音色、每日 AI 限额与 BYOK。

[**中文**](./README.md) · [MIT License](./LICENSE) · [Changelog](./CHANGELOG.md) · [Contributing](./CONTRIBUTING.md) · [Security](./SECURITY.md)

<p align="center">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-yellow.svg" /></a>
  <img alt="Python 3.13+" src="https://img.shields.io/badge/Python-3.13+-blue?logo=python&logoColor=white" />
  <img alt="Node 20+" src="https://img.shields.io/badge/Node-20+-green?logo=nodedotjs&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black" />
  <img alt="Vite 7" src="https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white" />
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.128-009688?logo=fastapi&logoColor=white" />
  <img alt="Made for kids 6+" src="https://img.shields.io/badge/Made%20for-6%2B-ff8fa3" />
  <a href="https://github.com/leven-space/dress-up-princess#-docker-deployment-greenmount-nas--arm64"><img alt="Self-host" src="https://img.shields.io/badge/Self--host-Docker-2496ED?logo=docker&logoColor=white" /></a>
</p>

![小公主换装屋 社交预览 / Social Preview](./social-preview.png)

## Preview

<div align="center">

| 🌌 Sky Castle | 🌷 Garden Meadow | 🏖 Sandy Beach |
| :--: | :--: | :--: |
| ![sky](./public/assets/scenes/sky.png) | ![garden](./public/assets/scenes/garden.png) | ![beach](./public/assets/scenes/beach.png) |
| 🏰 Castle Hall | 🛏 Cozy Bedroom | ❄ Snowy Night |
| ![castle](./public/assets/scenes/castle.png) | ![bedroom](./public/assets/scenes/bedroom.png) | ![snow](./public/assets/scenes/snow.png) |

</div>

---

## ✨ Features

### 🎀 Dress-Up
- **36 items in 5 categories**: 7 hairstyles / 7 tops / 7 skirts / 7 shoes / 8 accessories — full-frame transparent layers (1024×1536) stacked pixel-perfectly.
- **4 switchable princesses**: same pose, different skin / hair color; clothing layers are shared across characters.
- **One-tap actions**: random outfit, reset.
- **Dev calibration**: `?dev=1` mode lets you visually fine-tune `dx / dy / scale` offsets per item — handy when adding your own art.

### 🌈 Scenes & Photo Album
- **6 built-in scenes**: Dreamy Sky, Garden Meadow, Sandy Beach, Castle Hall, Cozy Bedroom, Snowy Night.
- **Photo album**: save any "character + scene + outfit" combo to local storage (localStorage); browse, wear, or delete anytime.

### 🎙 AI Voice Chat (optional)
- **Press-to-talk / hands-free chat**: the front-end records 16k WAV directly (VAD auto sentence-splitting) — no transcoding needed.
- **A dedicated persona & voice per scene**: 6 characters spread evenly across 176–348 Hz fundamental frequencies, so switching scenes is clearly audible (no more "same voice everywhere").
- **Streaming replies (SSE)**: text streams in real time; TTS duration stays controlled.
- **Manual voice picking**: preview and override the voice of each character independently; choices persist in the browser.

### 🧬 Online Generation (UGC)
- Describe what you want in one sentence, and generate **custom scenes / outfits / characters** online (DashScope text-to-image), preview to confirm, or one-tap retry.
- Generated assets flow through the same registry as built-in ones (`src/data/registry.ts`) and can be deleted anytime.

### 🛡 Experience-Friendly
- **Daily AI quota**: enabled by default (100 AI actions/day, lazily reset at noon) to keep demo costs in check; write `ai_limit.json` into the `runtime-data` volume to disable it without a restart.
- **BYOK**: bring your own `DASHSCOPE_API_KEY` to use your own account quota, free from the demo limit.

> Dress-up, scenes and the album are pure front-end features and work fully **without a `DASHSCOPE_API_KEY`**. Only voice chat / UGC generation fall back to placeholder text when the key is missing.

---

## 🏗 Architecture

```
┌─────────────────────────────┐         ┌──────────────────────────────┐
│  Frontend (repo root)       │         │  Backend backend/            │
│  Vite + React 19 + TS       │         │  FastAPI + AgentScope        │
│                             │         │                              │
│  Stage / album / scenes     │  /api/* │  LLM    qwen3.8-flash        │
│  VAD recording (16k wav)    │ ─────▶  │  ASR    paraformer-realtime  │
│  SSE streaming / preview    │  /static│  TTS    cosyvoice-v2         │
│  UGC modals                 │  ◀───── │  personas / voice mapping    │
│                             │         │  UGC queue / quota / cert    │
└─────────────────────────────┘         └──────────────┬───────────────┘
                                                       │ DashScope (Alibaba Cloud Bailian)
                                                       ▼
                                              ┌──────────────────────┐
                                              │ qwen3.8-flash / paraformer │
                                              │  / cosyvoice online API │
                                              └──────────────────────┘
```

- **Frontend**: Vite + React + TS. Production build is static assets served same-origin by the FastAPI backend (single image).
- **Backend** `backend/`: FastAPI + AgentScope backed by Alibaba Cloud Bailian (DashScope).
  - LLM: `qwen3.8-flash` (called via the MultiModalConversation endpoint; multi-turn memory keyed by `session:character`, plus persona — see `backend/characters.py` / `backend/prompts.py`)
  - ASR: `paraformer-realtime-v2` (front-end records 16k WAV directly, no transcoding)
  - TTS: `cosyvoice-v2`, a distinct voice per scene character
  - UGC: `backend/gen/` (text-to-image + layer extraction / compositing pipeline)
  - Quota: `backend/quota.py`, counters persisted to the `runtime-data` volume

### Tech Stack

| Layer | Technology | Notes |
| --- | --- | --- |
| Frontend | Vite 7 · React 19 · TypeScript 5.8 | No UI framework, hand-written CSS |
| Backend | FastAPI · uvicorn · AgentScope 2.0 · dashscope | Python 3.13+ |
| Imaging | Pillow · numpy · scipy | online matting / layer compositing (requires py≥3.12) |
| Deploy | Docker (single image) · self-signed HTTPS | tuned for ARM64 NAS devices |

---

## 🚀 Quick Start (Local Development)

### 1. Backend (port 8100)

```bash
cd backend
python3 -m venv .venv && ./.venv/bin/pip install -r requirements.txt
cp ../.env.example ../.env          # fill in DASHSCOPE_API_KEY
./.venv/bin/uvicorn main:app --port 8100
```

### 2. Frontend (port 5180)

```bash
npm install
npm run dev        # http://localhost:5180 (proxies /api and /static to 8100)
```

### 3. Production build

```bash
npm run build      # tsc --noEmit && vite build → dist/
```

> The key is read from the project-root `.env` (shared with `scripts/gen_assets.py`). Without a key, dress-up / album / scenes work fully; only voice and UGC fall back.

---

## 🐳 Docker Deployment (GreenMount NAS / ARM64)

The front-end and back-end are packaged into a **single image**; FastAPI serves the front-end same-origin. Two ports are exposed:

| Port | Protocol | Purpose |
| --- | --- | --- |
| `8100` | HTTP | Dress-up / album playable; **microphone voice unavailable** due to browser security policy |
| `8443` | HTTPS (self-signed) | Full experience incl. voice chat; trust the cert once on each device |

### Build the ARM64 image on Mac (Apple Silicon)

```bash
# First time only: start the Apple container & builder (requires Rosetta)
container system start
container builder start

# Build the arm64 image (defaults to CN mirrors; add --build-arg MIRROR=docker.io when online is fine)
container build --arch arm64 -t dress-up-princess:latest .

# Export: `container` only exports OCI — use skopeo to convert to a standard docker-archive and compress
container image save --platform linux/arm64 -o dup-oci.tar dress-up-princess:latest
skopeo copy --insecure-policy --override-os linux --override-arch arm64 \
  oci-archive:dup-oci.tar \
  docker-archive:dress-up-princess-docker.tar:dress-up-princess:latest
gzip dress-up-princess-docker.tar   # → dress-up-princess-docker.tar.gz
```

### Deploy on the NAS

1. Upload `dress-up-princess-docker.tar.gz`, `docker-compose.yml` and `.env.example` into the same folder on the NAS.
2. Load the image: `docker load -i dress-up-princess-docker.tar.gz`
3. Configure: `cp .env.example .env`, fill in `DASHSCOPE_API_KEY`, and set `CERT_HOSTS` to the NAS LAN IP (e.g. `CERT_HOSTS=192.168.31.100` — baked into the self-signed cert, required for voice).
4. Start: `docker compose up -d`
5. Dress-up: `http://<NAS-IP>:8100`; full experience with voice: `https://<NAS-IP>:8443`.

### Enable microphone voice on iPad / phones (once)

Browsers only allow recording in a secure context (HTTPS or localhost), so visit 8443 and trust the self-signed cert:

- **iPad / iPhone (Safari)**:
  1. Open `https://<NAS-IP>:8443/cert` in Safari and allow the profile download;
  2. Settings → General → VPN & Device Management → install the profile;
  3. Settings → General → About → Certificate Trust Settings → enable full trust for `dress-up-princess`;
  4. Reopen `https://<NAS-IP>:8443` and allow microphone access on first use.
- **Desktop Chrome / Edge**: click "Advanced → Proceed" when visiting 8443; or install and trust the cert to silence the warning.
- The cert persists in the `cert-data` volume; rebuilding the container keeps it. After changing `CERT_HOSTS` (e.g. a new NAS IP), run `docker compose down && docker volume rm <project>_cert-data`, then re-trust on devices.

> TTS audio cache persists to the `tts-data` volume; the daily AI-quota counter persists to `runtime-data`.

---

## 🎮 How to Play

1. Switch characters with the avatar rail on the top-left; switch scenes with the vertical rail on the right.
2. Pick hairstyle / top / skirt / shoes / accessory from the category tabs to dress the princess; use "Random" / "Reset" for one-tap actions.
3. Tap "Save photo" to store the current look in the album — browse, wear, or delete anytime.
4. Drag the floating mic ball, press and hold to talk — release and the princess of the current scene answers in her own voice; enable "free chat" for hands-free conversation.
5. Tap "Generate" and describe what you want to create a custom scene / outfit / character online; confirm once the preview looks right.

---

## ⚙️ Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DASHSCOPE_API_KEY` | for voice/UGC | — | Alibaba Cloud Bailian API key; without it dress-up / album still work, voice & UGC fall back |
| `CERT_HOSTS` | Docker voice | — | NAS LAN IP, baked into the self-signed cert SAN |
| `LLM_MODEL` | no | `qwen3.8-flash` | chat model (qwen3.8 series requires the MMC endpoint — see `backend/llm.py`) |
| `ASR_MODEL` | no | `paraformer-realtime-v2` | speech recognition model |
| `TTS_MODEL` | no | `cosyvoice-v2` | speech synthesis model |
| `ALLOWED_ORIGINS` | no | `http://localhost:8100` | allowed origins (comma-separated) when the front-end is served from a separate domain |
| `AI_LIMIT_ENABLED` | no | `1` | daily AI quota on/off |
| `AI_LIMIT_DAILY_QUOTA` | no | `100` | daily AI action cap |
| `RUNTIME_DIR` | no | `/app/runtime` | quota counter & runtime config dir (needs a persistent volume) |

---

## 📁 Project Structure

```
├── backend/                 # FastAPI backend
│   ├── main.py              # app entry / voice chat / SSE streaming
│   ├── characters.py        # personas + default voices (chosen by measured pitch)
│   ├── prompts.py           # system prompts tuned for 6-year-olds
│   ├── voices.py            # full selectable voice catalog (each with measured pitch)
│   ├── llm.py / asr.py / tts.py   # DashScope wrappers
│   ├── quota.py             # daily AI quota (lazy reset)
│   └── gen/                 # UGC online generation (text-to-image / matting / compose / queue)
├── src/                     # frontend (Vite + React + TS)
│   ├── components/          # stage / scene switcher / voice chat / generation modals …
│   ├── hooks/               # album / voice chat / voice settings …
│   ├── data/                # items / scenes / characters + UGC registry
│   └── recorder.ts / vadRecorder.ts   # 16k WAV recording + VAD sentence-splitting
├── public/assets/           # full-frame transparent layers / scenes / characters / UI icons
├── scripts/                 # asset pipeline (matting / layer build / hole fix / verify)
├── raw_assets/              # raw source art (gitignored)
├── docker-compose.yml       # NAS deployment orchestration
├── Dockerfile               # single image: frontend build + backend runtime
└── .env.example             # environment variable template
```

---

## 🧩 How the Art Is Made

Every transparent layer under `public/assets/` is generated by the `scripts/` pipeline from raw source images in `raw_assets/` (background removal → layering → hole repair → pixel-level verification), guaranteeing pixel-identical alignment with the runtime "same pose, switch skin/hair color" logic. To add a new outfit or character, follow the flow in `scripts/build_assets.py` + `src/data/items.ts`.

---

## 🤝 Contributing

All contributions are welcome — bug reports, feature ideas, outfit / scene art, code. See [CONTRIBUTING.md](./CONTRIBUTING.md).

## 🔐 Security

Please report security vulnerabilities following [SECURITY.md](./SECURITY.md). Do not disclose publicly.

## 📜 Changelog

Release history in [CHANGELOG.md](./CHANGELOG.md).

## 📄 License

[MIT](./LICENSE) © 2026 Dress Up Princess. Both code and assets are free to use, modify and redistribute — see the full LICENSE text.

---

*Made with 💖 for little princesses everywhere.*
