# Nano-vLLM 学习手册 · 架构与视觉设计文档（V1.0）

## 1. 定位与双子星关系

`nanovllm-site` 是与 `minimind-site`（训练全链路）配对的 **“训练 × 推理”开源双子星姊妹站**，基于上游 `GeeeekExplorer/nano-vllm @ bb823b3`（MIT，21 个 Python 文件 / 1,450 行源码）扩展，上游 Python 源码保持只读零改动。

| 维度 | MiniMind 学习手册（训练侧） | Nano-vLLM 学习手册（推理侧） |
| --- | --- | --- |
| 在线地址 | https://carljings.top/minimind/ | https://carljings.top/nanovllm/ |
| 开源协议 | Apache-2.0 | MIT |
| 视觉色板 | 暖纸青铜（`#f7f5f0` / `#155e63`） | 钴蓝蓝图（`#f7f8fb` / `#1d4ed8`） |
| 章节规模 | 7 篇 · 37 章（~303k 字） | 6 篇 · 16 章（逐行源码精讲） |
| 交互仪器 | 23 台铜版 SVG（`L01–L23`） | 9 台钴蓝 SVG（`L01–L09`） |
| 源码覆盖 | MiniMind-3 真实训练源码 | 全部 21 个 Python 文件（1,450 行） |

## 2. 栅格与对称约束

- 首页全链路导览 `.pipeline-ribbon`：6 列单行（`repeat(6, minmax(0, 1fr))`）
- 首页课程矩阵 `.course-grid`：6 篇 = **3 × 2** 满格（0 孤儿卡）
- 首页实验精选：3 张 Spotlight（`block-prefix` / `cuda-graph` / `kv-budget`）+ 6 张紧凑卡 = **3 × 2** 满格
- `#/labs` 目录：3 阶段 × 3 台 = **3 × 3** 满格（9 台）

## 3. 内容编译与安全约束

- `scripts/content.mjs` 在 `npm run build` 之前自动编译 `chapters/01-overview..06-production/*.md` 到 `src/content.json`，并将根目录全部 21 个 Python 文件复制到 `public/source/`。
- 所有字体（DM Sans / Noto Serif SC / Noto Sans SC）离线打包于 `public/fonts/`；零 Google Fonts、零 CDN、零内联事件或 `<style>`，严格兼容 Nginx CSP `script-src 'self'`。
- Markdown 中统一使用 Unicode 数学符号与等宽公式块（0 裸 `$`），支持 `:::lab <id> | <caption>` 正文懒加载直嵌交互仪器、`.mermaid-plate` 铜版流程图与 `<details class="drill-solution">` 折叠手撕题解析。
