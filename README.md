<div align="center">

<img src="public/favicon.svg" alt="TaskPilot AI Logo" width="52" height="52" />

# TaskPilot AI · AI 智能任务领航员

**可解释的多 AI 工具匹配、五维加权推荐与人工返工反馈决策工作台**

An explainable, local-first AI tool recommendation and human-in-the-loop benchmarking workbench.

[在线体验 Live Demo](https://jzh480306772-sudo.github.io/taskpilot-ai/) · [实测报告 Phase 6 Report](docs/phase6/report.md) · [算法说明 Algorithm](docs/ALGORITHM.md) · [数据契约 Schema](docs/DATA_SCHEMA.md) · [系统架构 Architecture](docs/ARCHITECTURE.md)

<br />

<img src="docs/assets/screenshots/workbench-desktop.png" alt="TaskPilot AI 推荐工作台桌面截图" width="100%" />

</div>

---

## 项目简介

**TaskPilot AI** 是一款纯前端、本地优先（Local-First）的 AI 工具推荐与协同决策平台。用户输入待交付任务、预算约束与能力偏好后，系统通过**规则任务识别 → 硬条件筛选 → 五维加权评分**给出可追溯的候选排序与分项贡献拆解，并生成单工具提示词或「执行 → 复核」双角色协作模板；任务完成后，用户在本地记录初稿验收质量、生成耗时、人工返工时间与实际费用，系统自动重算推荐结果，形成个人化的「使用—反馈—再推荐」闭环。

> **About (EN):** TaskPilot AI is a zero-backend, local-first web application built with React, TypeScript, Vite, and Tailwind CSS. It helps users choose between multiple AI tools for writing, data analysis, and coding tasks using deterministic hard-constraint filtering and an explainable 5-dimension weighted scoring engine (Quality, Capability Fit, Speed, Extra Cost, and Manual Rework), backed by validated browser persistence and real human-in-the-loop benchmark records.

---

## 解决的实际问题

面对 ChatGPT、Claude、Gemini 等多个 AI 产品时，学生与日常办公人员常面临三个现实痛点：

1. **只看公开榜单，忽略个人约束**：公共跑分无法反映用户当前是否可访问、是否愿意支付额外费用，或任务是否必须具备表格/图表/项目编辑能力。
2. **忽略人工审核与返工成本**：生成速度快的回答未必省时——若初稿事实出错或格式不符，后续人工核验与修改才是真正的时间瓶颈。
3. **缺少可复算、可追溯的选择依据**：靠印象选工具难以量化对比，也无法随着个人使用经验的积累动态调整偏好权重。

TaskPilot AI 将**工具可用性、预算边界、能力核验、固定验收清单与真实人工返工时间**纳入同一计算引擎，每一分推荐结果都可追溯至具体配置、样本数量与维度公式。

---

## 在线体验与快速复现

- **在线地址**：[https://jzh480306772-sudo.github.io/taskpilot-ai/](https://jzh480306772-sudo.github.io/taskpilot-ai/)
- **初始状态安全隔离**：首次打开在线网站时，个人实测库默认为空，不预置任何私人记录。
- **体验合成算例**：点击顶部导航栏 **「演示模式」**，即可零门槛切换 5 组文档核对场景，实时拖动五维权重观察排序与雷达图变化。
- **一键复现九轮真实评测**：下载仓库中的脱敏数据集 [docs/phase6/public/personal.anonymized.json](docs/phase6/public/personal.anonymized.json)，在网站 **「实测记录 → 个人数据备份与恢复」** 中导入并确认写入，即可在工作台完整复现本项目的九轮实测推荐分数与动态调权结果。

---

## 核心功能视图

### 1. 推荐工作台（Workbench）

支持任务自然语言输入、关键词类型识别（写作 `writing-v1` / 数据分析 `data-v1` / 编程开发 `code-v1`）、必需/偏好能力约束、零额外预算筛选、五维权重调节，以及单工具与「执行 → 复核」双角色协作提示词模板。

<img src="docs/assets/screenshots/workbench-desktop.png" alt="推荐工作台桌面界面（1440×900）" width="100%" />

### 2. 实测记录与反馈统计（Records）

以脱敏材料编号（`caseId`）和固定四项验收清单登记真实耗时、人工返工时间、新增费用及交付结果（含「未出初稿即放弃」的 `null` 契约支持）；实时统计样本数、一次通过率与返工时间中位数，提供多维度历史筛选及 UTF-8 JSON 备份恢复。

<img src="docs/assets/screenshots/records-desktop.png" alt="实测记录与统计桌面界面（1440×900）" width="100%" />

### 3. 演示模式（Demo）

严格隔离的只读合成数据集（`dataset: "demo"`），显式标注「虚构示例 · 只读合成数据」，内置 `AC-02`、`AC-03`、`AC-04` 与追加反馈等标准算例，配合五维能力雷达图与分项贡献拆解直观验证推荐引擎行为。

<img src="docs/assets/screenshots/demo-desktop.png" alt="演示模式桌面界面（1440×900）" width="100%" />

### 4. 移动端响应式适配（390×844 / 360×800 零横向溢出）

针对窄屏优化了导航布局与实测历史筛选栏换行逻辑，在 `360×800`、`390×844` 与桌面视口下均通过实际浏览器回归验收（主体横向溢出 `0px`）。

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/screenshots/mobile-workbench.png" alt="移动端推荐工作台（390×844）" width="290" /><br />
      <sub>推荐工作台 · 390×844</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/screenshots/mobile-records.png" alt="移动端实测记录与筛选栏（390×844）" width="290" /><br />
      <sub>实测记录与自适应筛选栏 · 390×844</sub>
    </td>
  </tr>
</table>

---

## 技术栈

项目为纯静态前端架构，零业务后端、零付费 API 依赖，所有依赖均通过 [package-lock.json](package-lock.json) 锁定版本：

| 层级 | 技术选型 | 锁定版本 | 职责说明 |
| --- | --- | --- | --- |
| UI 框架 | React / React DOM | `19.3.1` | 声明式组件化界面与页面内三视图切换 |
| 开发语言 | TypeScript | `5.9.3` | 严格模式（`strict: true`），统一领域与 UI 数据契约 |
| 构建工具 | Vite | `8.4.6` | 本地开发、静态产物打包与 GitHub Pages 子路径支持 |
| 样式方案 | Tailwind CSS / `@tailwindcss/vite` | `4.3.5` | 响应式暗色工程风格界面与精细焦点状态 |
| 自动化测试 | Vitest + Testing Library + jsdom | `4.1.12` | 55 项纯领域规则、持久化校验与界面交互回归测试 |
| 布局回归 | Playwright Core + 本机 Edge | `1.62.1` | 本机 3 视口 × 3 视图横向溢出与键盘可达性验证 |
| 持续部署 | GitHub Actions + GitHub Pages | 官方 Actions | `main` 推送自动测试、类型检查、构建并发布静态站 |

---

## 系统架构

核心推荐算法与持久化校验均抽离至纯 TypeScript 模块（`src/domain/`、`src/storage/`），React 视图层仅通过统一适配器展示结果，确保个人模式、演示模式与自动化测试执行完全一致的计算逻辑。

```mermaid
flowchart TD
    U["用户输入任务描述、预算、能力约束与五维权重"] --> UI["视图层 src/ui/ (推荐工作台 / 实测记录 / 演示模式)"]
    UI --> APP["状态与编排层 src/app/ (usePersonalLibrary & 视图状态)"]
    APP --> DOM["纯 TypeScript 领域引擎 src/domain/"]

    subgraph ENGINE["领域计算管道 (algorithmVersion: v1)"]
        C["classify.ts · 关键词任务类型识别"]
        F["recommend.ts · 第一层硬条件筛选"]
        S["recommend.ts · 第二层五维加权评分"]
        R["records.ts · 一次通过率与返工中位数统计"]
        C --> F --> S --> R
    end

    DOM --- ENGINE
    DATA["静态规则与只读算例 src/data/ (rules.ts / demo.ts)"] --> DOM
    STORE["持久化与校验层 src/storage/ (localStorage / 快照校验 / 分包备份)"] <--> APP
    STORE <--> LS[("浏览器 taskpilot.personal.v1")]
    STORE <--> JSON["UTF-8 JSON 导出 / 导入恢复"]
```

<details>
<summary>查看仓库目录结构</summary>

```text
taskpilot-ai/
├── .github/workflows/deploy.yml       # GitHub Actions 测试、构建与 Pages 自动部署
├── public/favicon.svg                 # 应用几何指南针图标
├── src/
│   ├── app/                           # 应用入口与个人库状态 Hook
│   ├── data/                          # 规则词表、验收清单与只读合成演示包
│   ├── domain/                        # 纯函数：分类、硬筛选、五维评分、历史统计
│   ├── storage/                       # localStorage 适配、快照校验、冲突检测与分包备份
│   └── ui/                            # 三大核心视图与可复用展示组件（雷达图、贡献条等）
├── tests/                             # 55 项 Vitest 自动化测试（domain / storage / HomePage）
├── code/phase6/                       # 第六阶段代码题校验脚本与本机布局回归脚本
└── docs/                              # PRD、架构、算法、数据契约、路线图及第六阶段实测档案
```

</details>

---

## 推荐算法说明（v1）

算法分为两层，详细公式、边界条件与手算验证见 [docs/ALGORITHM.md](docs/ALGORITHM.md)：

### 第一层：硬条件筛选

按当前工具配置判断三项硬条件，返回 `eligible`（符合条件）、`needs_verification`（待核实）或 `excluded`（排除），存在明确不满足项时**排除优先**：

- **访问权限**：`available` 为 `no` 时排除，`unknown` 时待核实。
- **必需能力标签**：任一必需标签（`table` / `chart` / `file-input` / `repo-edit`）确认为 `no` 时排除，`unknown` 或缺失时待核实。
- **预算边界**：开启「仅零额外预算」后，`extraFee` 为 `positive` 排除，`unknown` 待核实。

### 第二层：五维加权适配度

通过硬筛选且拥有同清单（`rubricId`）实测记录的候选进入五维评分（各维度 0–100 分，同组记录先按条计算再取算术平均）：

| 维度 | 默认权重 | 计算定义 |
| --- | ---: | --- |
| **初稿质量 Q** | `30` | 四项固定清单初稿检查，每通过一项得 `25` 分 |
| **功能匹配 F** | `25` | 偏好能力均已核实时：`支持偏好标签数 ÷ 偏好标签总数 × 100`；无偏好标签时移除该维度 |
| **生成效率 E** | `15` | `100 × max(0, 1 − genMin / 10)`（单位：分钟） |
| **额外成本 C** | `10` | `100 × max(0, 1 − extraCny / 10)`（单位：人民币元） |
| **人工返工 R** | `20` | `100 × max(0, 1 − reworkMin / 20)`（单位：分钟，含审核与修改） |

- **总分计算**：`S = Σ(w_i × 维度分_i) / Σ有效权重`，计算过程保留完整精度，仅最终显示分数四舍五入至一位小数；同分标并列并按配置 ID ASCII 稳定排序。
- **放弃与缺证保护**：放弃交付的记录 `Q / E / R` 均计 `0` 分（保留实际 `C`），防止快速放弃虚高得分；未出初稿即放弃时 `checks / genMin / reworkMin` 须同时为 `null`。任一正权重维度存在缺失或 `unknown` 证据时，候选降为「待核实」且总分留空，不强行补零。

---

## 九轮真实模型评测结果与局限

第六阶段使用冻结的原创题面（[prompts.md](docs/phase6/prompts.md)）与固定初稿判分卡（[rubrics.md](docs/phase6/rubrics.md)），对三套真实工具配置完成了 **3 题 × 3 工具 = 9 轮**秒表实测（纯文本输入、中等推理、独立新对话、预算不限、无能力偏好，有效权重 `Q/E/C/R = 30/15/10/20`，合计 `75`）：

| 轮次 | 任务（清单） | 工具（可见模型） | 生成秒数 | 核验秒数 | 默认总分 | 同题名次 |
| --- | --- | --- | ---: | ---: | ---: | --- |
| 01 | 写作 `w-return-01` | ChatGPT (`GPT-6.2 Sol`) | `7.00s` | `38.35s` | **98.9** | 1（并列） |
| 02 | 写作 `w-return-01` | Claude (`Claude Sonnet 5.5`) | `5.05s` | `42.06s` | **98.9** | 1（并列） |
| 03 | 写作 `w-return-01` | Gemini (`Gemini Neon`) | `21.93s` | `34.44s` | **98.5** | 3 |
| 04 | 数据 `d-desk-01` | Claude (`Claude Sonnet 5.5`) | `3.71s` | `52.56s` | **98.7** | 2 |
| 05 | 数据 `d-desk-01` | Gemini (`Gemini Neon`) | `18.51s` | `50.47s` | **98.3** | 3 |
| 06 | 数据 `d-desk-01` | ChatGPT (`GPT-6.2 Sol`) | `6.72s` | `44.65s` | **98.8** | 1 |
| 07 | 程序 `c-bench-01` | Gemini (`Gemini Neon`) | `22.53s` | `39.29s` | **98.4** | 3 |
| 08 | 程序 `c-bench-01` | ChatGPT (`GPT-6.2 Sol`) | `14.53s` | `23.23s` | **99.0** | 2 |
| 09 | 程序 `c-bench-01` | Claude (`Claude Sonnet 5.5`) | `6.51s` | `20.98s` | **99.3** | 1 |

- **汇总观测**：9 轮初稿均满足全部 4 项验收（一次通过率 `9/9`），人工修改 `0` 次，总生成用时 `106.49s`，总人工核验用时 `346.03s`，实际新增费用均为 `¥0`。程序题三份代码另通过 [check-bookings.mjs](code/phase6/check-bookings.mjs) 固定输入与 6 组边界用例复核。
- **动态权重灵敏度**：在写作题中，默认权重下 ChatGPT 与 Claude 并列第一（`98.9`）；切换为「重质量少返工（`45/10/5/5/35`）」后，核验耗时最短的 Gemini 升至与 ChatGPT 并列第一（`98.7`）；切换为「仅看生成效率」时三题均由 Claude 领先。完整分析见 [第六阶段最终测试报告](docs/phase6/report.md)。

> **小样本与统计边界声明**：上述结果仅为三套具体配置在三份固定题面上的小样本实测（**每组样本数 `n = 1`**）。`0.1` 分量级的差距受当次网络、服务端波动与单一评审者阅读节奏影响，**不能推广为模型全局优劣结论**。未经核实的渠道、套餐与实际开测时间戳继续保留为「未提供」，配置级能力标签与未来计费条件继续保留为 `unknown`。

---

## 本地持久化、备份恢复与隐私保护

- **纯本地存储与数据集隔离**：个人库保存于当前浏览器 `localStorage` 的版本化单键 `taskpilot.personal.v1`（`dataset: "personal"`），与只读合成演示数据（`dataset: "demo"`，`demo-` 前缀保留）彻底隔离，演示数据绝不污染个人统计。
- **任务原文不落盘**：用户在工作台输入的任务描述、生成的提示词与外部 AI 回答仅驻留页面内存，既不写入 `localStorage`，也不包含在导出快照中。
- **强校验 UTF-8 JSON 备份恢复**：支持分包导出（单文件上限 `1 MiB`）；导入前逐项执行 JSON 语法、schema 版本、字段白名单、引用完整性、日期与非负数值校验及冲突预览。相同实体自动跳过，同 ID 内容冲突直接拒绝整包并保留原库；空库导入恢复全部数据与偏好，已有库合并记录并保留本地偏好。
- **多标签页与异常保护**：写入采用同源 Web Locks；其他标签页修改个人库时触发重载提醒并支持先导出内存备份；存储配额不足或原快照损坏时保留草稿并引导安全恢复。

---

## 本地运行、构建与测试

### 环境要求

- Node.js `>= 24.0.0`（推荐 Node.js 24 LTS 或 26）
- npm `11+`

### 安装与启动

```bash
git clone https://github.com/jzh480306772-sudo/taskpilot-ai.git
cd taskpilot-ai
npm ci
npm run dev
```

由于项目已配置 GitHub Pages 子路径 `base: '/taskpilot-ai/'`，本地开发服务默认地址为 `http://127.0.0.1:5173/taskpilot-ai/`（以终端实际输出为准）。

### 测试与构建

```bash
# 运行全部 55 项自动化测试（领域算法、本地存储校验、界面集成）
npm run test

# 执行 TypeScript 类型检查（tsc --noEmit）并生成 dist/ 生产构建产物
npm run build

# （可选，需 Windows 本机已安装 Microsoft Edge）构建并在 360px / 390px / 1366px 复测三视图布局与键盘操作
npm run test:layout
```

---

## 开发协作与 AI 辅助工程实践

本项目遵循 [AGENTS.md](AGENTS.md) 定义的多阶段人机协同流程，从需求文档到线上部署完整留痕：

| 角色 | 职责范围 |
| --- | --- |
| **项目作者** | 需求定义、产品边界决策、九轮真实秒表评测采集、阶段人工验收、开源范围与发布决策 |
| **Codex** | 数据契约、纯 TypeScript 推荐算法引擎、浏览器存储与备份校验、自动化测试与技术文档 |
| **Antigravity** | 界面视觉与交互实现、响应式布局修复、作品集展示优化、GitHub Pages 自动部署与线上真浏览器验收 |

### 项目文档导航

| 文档 | 说明 |
| --- | --- |
| [docs/PRD.md](docs/PRD.md) | 产品需求、使用流程、功能边界与 AC-01～AC-08 验收标准 |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 模块划分、单向数据流、持久化与部署架构 |
| [docs/ALGORITHM.md](docs/ALGORITHM.md) | 关键词分类、硬筛选、五维评分公式、反馈重算与可核对算例 |
| [docs/DATA_SCHEMA.md](docs/DATA_SCHEMA.md) | `schemaVersion 1` 数据实体、约束、放弃契约与完整演示 JSON |
| [docs/ROADMAP.md](docs/ROADMAP.md) | 分阶段里程碑与工程风险应对 |
| [docs/phase6/report.md](docs/phase6/report.md) | 第六阶段九轮实测完整数据、动态调权核验与布局回归记录 |
| [AGENTS.md](AGENTS.md) | 人机协同开发规范与工程守则 |

---

## 许可说明

本项目代码与脱敏评测数据经作者授权公开用于个人技术作品集展示，开源许可证待作者另行确定。仓库中的合成演示数据仅用于算法核验，不代表真实 AI 产品性能。
