# 贡献指南

感谢你愿意为**小公主换装屋**做贡献！无论是修 Bug、加功能、补素材还是改文档，都欢迎。

## 行为准则

- 对事不对人，保持友善与尊重。
- 本项目面向 6 岁儿童：任何提交的文案、素材、语音内容都应**简单、可爱、健康**，不含恐怖 / 暴力 / 成人内容。

## 快速开始

```bash
# 克隆并进入仓库
git clone <your-fork-url>
cd dress-up-princess

# 前端依赖（Vite + React + TS）
npm install

# 后端依赖（Python 3.13+）
cd backend
python3 -m venv .venv && ./.venv/bin/pip install -r requirements.txt
cp ../.env.example ../.env   # 填入 DASHSCOPE_API_KEY（可选，仅语音/UGC 需要）
```

开发环境：后端 `./.venv/bin/uvicorn main:app --port 8100`，前端 `npm run dev`（http://localhost:5180）。

## 提交流程

1. **Fork** 本仓库并创建功能分支：`git checkout -b feat/xxx`。
2. 提交信息使用约定式提交，中文或英文均可，例如：
   - `feat: 新增 XX 服饰`
   - `fix: 修复发型图层覆盖不全`
   - `docs: 更新 README`
   - `refactor: 重构注册表加载逻辑`
3. 提交前请确保：
   - 前端改动过 `npm run build`（含 `tsc --noEmit` 类型检查）；
   - 后端改动过 `python -m compileall backend` 或直接启动自测。
4. 发起 Pull Request，描述改动内容、动机与自测结果。

## 新增服饰 / 角色素材

`public/assets/` 下的透明图层由 `scripts/` 管线从 `raw_assets/` 自动生成，**请勿手工丢 PNG 到 layers 目录**。正确路径：

1. 把原始素材放入 `raw_assets/`（参考现有文件的命名与尺寸约定）；
2. 用 `scripts/build_assets.py` 跑通管线（背景移除 → 分层 → 修复 → 校验）；
3. 在 `src/data/items.ts` / `src/data/characters.ts` 注册新条目；
4. 用 `?dev=1` 校准模式微调新素材的 `dx / dy / scale`（如需）。

素材尺寸约定：全幅图层与角色底图同为 **1024×1536**，默认无需定位参数。

## 代码规范

- 前端：TypeScript strict 模式；组件用函数组件 + hooks；避免引入多余 UI 框架。
- 后端：Python 3.13+；新模块放 `backend/` 对应目录（llm / asr / tts / gen）。
- 不做大规模重构；改动尽量小且聚焦于当前需求。

## 问题与讨论

- Bug / 功能建议：提 [Issue]。
- 行为问题或安全漏洞：见 [SECURITY.md](./SECURITY.md)，**不要**公开披露。

再次感谢你的贡献！🎀
