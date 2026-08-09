# 小公主换装屋 · PPT 设计稿

## 1. 画布与全局母版

- **画布尺寸**：1280 × 720 px。
- **页面 padding**：上 20px、下 20px、左 70px、右 70px。
- **默认母版（A/B/C 三区）**：
  - **A · 标题块**：0–120px，高 120px（含上 padding 20）。主标题 36px bold，颜色 text。
  - **B · 内容区**：120–660px，高 540px，所有正文/图表/配图仅限此区。
  - **C · 页脚条**：660–720px，高 60px（含下 padding 20）。左侧固定文案「小公主换装屋 · AI Coding 大赛作品」，右侧页码「NN / 10」，统一 14px #6B7280。
- **封面 / 结束页**：可省略 C 区，采用全屏视觉+大标题版式。

## 2. 颜色系统

| 色彩角色 | HEX | 面积占比 | 使用场景 |
| :--- | :--- | :--- | :--- |
| 主色 Primary | `#EC4899` | ≤ 55% | 标题栏底色、大色块、核心强调线、按钮 |
| 辅色 Secondary | `#8B5CF6` | ≤ 25% | 卡片背景、图标、第二层级强调、渐变终点 |
| 强调色 Accent | `#F59E0B` | ≤ 8% | 关键数据标注、CTA、小徽章 |
| 中性色 Text | `#1F2937` | 剩余 | 正文、页脚、细线 |
| 背景 Background | `#FFFFFF` | 主背景 | 页面底色 |

- **浅色半透明策略**：
  - 卡片背景：`rgba(236, 72, 153, 0.08)`（主色 8% 透明度）。
  - 紫色卡片：`rgba(139, 92, 246, 0.10)`。
  - 封面/结尾底图叠加：`linear-gradient(90deg, rgba(236,72,153,0.75) 0%, rgba(139,92,246,0.45) 100%)` 或纯黑 40% 蒙版，确保白字可读。
- **渐变方案**：
  - 标题栏/大色块：`linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)`。
  - 封面蒙版：`linear-gradient(90deg, rgba(31,41,55,0.65) 0%, rgba(31,41,55,0.20) 60%)`。

## 3. 字体系统

| 层级 | 字号 | 字重 | 行高 | 字体 |
| :--- | :--- | :--- | :--- | :--- |
| 封面主标题 | 72px | bold | 1.15 | 'PingFang SC', 'Microsoft YaHei', sans-serif |
| 章节大字 | 56px | bold | 1.1 | 'PingFang SC', 'Microsoft YaHei', sans-serif |
| 巨型数字/锚点 | 80px | bold | 1.0 | 'Poppins', 'PingFang SC', sans-serif |
| 页面主标题 | 36px | bold | 1.3 | 'PingFang SC', 'Microsoft YaHei', sans-serif |
| 副标题/卡片小标题 | 26px | 600 | 1.35 | 'PingFang SC', 'Microsoft YaHei', sans-serif |
| 正文 | 22px | regular | 1.55 | 'PingFang SC', 'Microsoft YaHei', sans-serif |
| 引文/标注 | 18px | regular | 1.5 | 'PingFang SC', 'Microsoft YaHei', sans-serif |
| 页脚 | 14px | regular | 1.4 | 'PingFang SC', 'Microsoft YaHei', sans-serif |

## 4. 配图系统

| 页面 | 图片 | 等级 | 尺寸/占比 | 角色 |
| :--- | :--- | :--- | :--- | :--- |
| 01 封面 | tmp_verify_scenes.png | L1 | 全幅底图，B 区 100% | atmosphere |
| 04 换装 | fix_after_demo.png | L1 | 占左 55%，B 区高度 80% | evidence |
| 05 场景 | tmp_verify_scenes.png | L1 | 占上 55%，B 区宽度 100% | anchor |
| 07 语音 | SVG 语音波形+麦克风 | L1 | 占右 50%，B 区高度 70% | anchor |
| 10 结尾 | tmp_verify_scenes.png | L1 | 全幅底图，B 区 100% | atmosphere |

- **图片命名**：所有图片已复制到 `resources/images/`，保留英文短名：`fix_after_demo.png`、`tmp_verify_scenes.png`。
- **图片风格**：真实产品截图，卡通插画风格统一。

## 5. 页面映射表

| # | 文件 | 类型 | 角色 | 版式 | L1 文件 | 字数估算 | 留白% | 色彩分配 | 关键约束 |
| :- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 01 | slide_01_cover.jsx | cover | hero | 全屏视觉+大标题 | tmp_verify_scenes.png | 30 | 35% | 主色15%+辅色10%+中性色60% | 全幅底图+左侧大标题+渐变蒙版 |
| 02 | slide_02_problem.jsx | content | supporting | 非对称双栏 | — | 200 | 25% | 主色45%+辅色20%+中性色35% | 左侧 38% 标题块，右侧 62% 痛点卡片 |
| 03 | slide_03_solution.jsx | content | supporting | 左标题+右内容 | — | 180 | 28% | 主色40%+辅色25%+中性色35% | 左侧 32% 色块标题，右侧 68% 内容 |
| 04 | slide_04_dressing.jsx | content | supporting | 左大图+右侧文字 | fix_after_demo.png | 220 | 22% | 主色35%+辅色20%+中性色45% | 图占左 55%，右侧文字卡片 45% |
| 05 | slide_05_scenes.jsx | content | supporting/peak | 上大图+下方卡片 | tmp_verify_scenes.png | 200 | 25% | 主色30%+辅色25%+中性色45% | 图上 55%，下三张不等宽卡片 |
| 06 | slide_06_album.jsx | content | supporting | 非对称双栏 | — | 180 | 28% | 主色40%+辅色20%+中性色40% | 左侧标题+说明，右侧流程卡片 |
| 07 | slide_07_voice.jsx | content | hero | 全幅图+骑线文字 | SVG 语音图形 | 160 | 30% | 主色20%+辅色35%+强调色8% | 右侧 50% 大图形，左侧骑线文字 |
| 08 | slide_08_architecture.jsx | content | supporting | 左标题+右内容 | SVG 架构图 | 200 | 25% | 主色35%+辅色25%+中性色40% | 左侧标题，右侧架构图+说明 |
| 09 | slide_09_value.jsx | content | supporting | 巨型数字+洞察 | 大数字 | 120 | 30% | 主色25%+辅色15%+强调色8% | 4 组大数字+洞察环绕 |
| 10 | slide_10_ending.jsx | ending | hero | 全屏视觉+大标题 | tmp_verify_scenes.png | 25 | 40% | 主色15%+辅色10%+中性色65% | 全幅底图+居中/左侧金句 |

## 6. 版式与节奏约束

- **Hero 页**：1、7、10，共 3 页，占比 30%。
- **非对称版式**：2、3、4、5、6、7、8、9，共 8 页，占比 80%。
- **对称版式**：1、10，共 2 页。
- **相邻页面版式不重复**。
- **禁止 `N卡片横排` 超过 2 页**；本方案仅在第 5 页下方使用 3 个不等宽卡片，不计入对称等宽卡片。
- **视觉锚点**：每页至少一个 ≥ 44px 元素或 ≥ 40% B 区面积的主视觉。
