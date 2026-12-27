# TaskPilot AI · AI 智能任务领航员

> 第四阶段 · 核心推荐引擎（待人工验收）

面向普通用户的 AI 工具推荐与协同决策平台。描述需要交付的任务，选择预算和必要能力，系统识别任务类型、筛选可用工具、解释推荐依据；任务完成后，用户记录验收质量以及人工返工时间，以实际使用结果改善下一次选择。

第一阶段完成产品与技术设计（v0.1）。第二阶段已建立 React、TypeScript 和 Vite 基础工程，首页使用 Tailwind CSS，Vitest 负责自动化测试。第三阶段交付工作台、实测记录和演示视图。第四阶段通过同一领域适配器接入关键词分类、预算与能力筛选、五维排序和分组统计。个人数据仅保留在当前会话。

## 在 Windows 本机运行

在 PowerShell 中进入项目目录。首次检出或依赖锁文件更新后，使用 `npm ci` 按锁文件安装依赖。平时启动只需在项目目录运行 `npm run dev`。

```powershell
Set-Location -LiteralPath '<项目根目录>'
npm ci
npm run dev
```

打开终端输出的本地网址，默认是 `http://127.0.0.1:5173/`。首页默认打开推荐工作台。在「演示模式」可切换算例或调整权重，对照推荐顺序、分项贡献与实测记录。前台运行时可用 `Ctrl+C` 停止服务。

在项目目录的另一个终端中执行测试和构建。

```powershell
npm run test
npm run build
```

`test` 单次运行领域规则与界面联调测试，`build` 先执行 TypeScript 类型检查，再生成 `dist/` 静态产物。应用入口为 `src/app/main.tsx`，首页组件位于 `src/ui/`。领域实现位于 `src/domain/`，规则词表、权重和合成算例位于 `src/data/`。

## 文档导航

| 文件 | 内容 |
| --- | --- |
| [产品需求](docs/PRD.md) | 用户场景、使用流程、功能边界与验收条件 |
| [系统架构](docs/ARCHITECTURE.md) | 模块划分、数据流和存储设计 |
| [推荐算法](docs/ALGORITHM.md) | 分类、筛选、五维评分、反馈更新与算例 |
| [数据契约](docs/DATA_SCHEMA.md) | 数据字段、版本、示例与导入导出约定 |
| [开发路线](docs/ROADMAP.md) | 分阶段交付与技术风险 |
| [协作规范](AGENTS.md) | 项目作者、Codex 和 Antigravity 的协作方式 |

## 产品设计中的使用示例

输入“分析一组实验数据，制作图表并写出结论”，确认类别为数据分析，选择图表能力与零额外预算。系统列出满足条件的工具，并提供评分依据或待实测提示。用户复制提示词到所选工具，完成后记录验收结果。首次使用可先体验只读合成案例；个人数据需另行采集。

## 开发环境检查

2026-12-26 分别检查了云端 Linux 环境和 Windows 本机环境。Windows 本机检测在 `<项目根目录>` 下的 PowerShell 中执行，系统版本为 26H2（内部版本 26300.10253）。

| 工具 | 云端 Linux | Windows 本机 |
| --- | --- | --- |
| Node.js | v24.24.0 | v26.15.0 |
| npm | 11.21.3 | 11.21.3 |
| Git | 2.56.1 | 2.56.0.windows.4 |

本机的 `npm` 和 `npm.cmd` 均能运行。复查时，在 Windows 项目目录的 PowerShell 中执行以下命令。

```powershell
node --version
npm.cmd --version
git --version
```

第二阶段在上述 Windows 中文目录复测通过。项目选用 Node.js 24 及以上版本。锁定的主要依赖为 React / React DOM 19.3.1、TypeScript 5.9.3、Vite 8.4.6、Tailwind CSS / Vite 集成插件 4.3.5、Vitest 4.1.12。安装通过 npm 的引擎及对等依赖严格检查，完整依赖树见 [package-lock.json](package-lock.json)。

第二阶段本机验收通过首页测试 1 项、类型检查和生产构建。使用 Edge 实际打开开发首页，验证了标题和 Tailwind 计算样式。各阶段功能验收范围见 [开发路线](docs/ROADMAP.md)。

## 开源与简历

项目暂定名称为 TaskPilot AI。仓库名称、开源许可证、公开范围在发布阶段由作者确定。简历仅填写实际完成的功能、测试结果和经本人核验的发布链接。本文档内演示数据全为合成值，不代表真实 AI 产品的性能。
