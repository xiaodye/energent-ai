# 作者：蓝森

# Energent.ai 任务工作台

[English](./README.md) | 简体中文

一个采用严格 TypeScript 构建的 Energent.ai 前端任务工作台应用，用于浏览和排查智能体任务执行过程。支持可搜索的对话列表、结构化聊天流（Markdown 回复、带已选答案回填的问题卡片、可折叠计划卡片与进度条、行内懒加载子智能体步骤、输出文件网格及向后游标分页）、可拖拽调宽的多 Tab 详情侧边栏，以及基于 Three.js 的交互式 3D CAD 查看器（支持 `.step` / `.3mf` 及常见网格格式）。

---

## 技术栈与选型理由

| 分层                   | 选型                                                                                        | 为什么这么选                                                                                                                                                                                                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **构建与核心框架**     | **Vite 6 + React 19 + TypeScript（严格模式）**                                              | 本项目是纯前端交互工作台，需在 `3000` 端口接入基于浏览器的 ESM Service Worker 模拟后端（`msw/browser`）。相比 SSR 框架，Vite 与 MSW、WebGL 零水合冲突、启动极快且与 Vitest 共享配置；开启 `strict`、`noUncheckedIndexedAccess`、`noUnusedLocals` 可在编译期拦截契约边界问题。                                                                  |
| **样式与组件**         | **Tailwind CSS v4 + shadcn/ui（`@radix-ui/react-switch`）+ Lucide Icons**                   | 与 Energent.ai 极简细边框的工程工作台视觉风格高度契合，无冗余运行时样式包袱，兼顾无障碍交互、深浅色主题切换及 React 19 兼容性。                                                                                                                                                                                                                |
| **服务端状态**         | **TanStack Query v5**                                                                       | `useInfiniteQuery` 原生契合游标向后分页（`limit=100&cursor=`），并在快速切换对话时自动取消过期请求防竞态；`useQuery({ enabled: open, staleTime: Infinity })` 实现子智能体步骤展开懒加载且二次展开直接命中缓存。                                                                                                                                |
| **客户端 UI 状态**     | **Zustand**                                                                                 | 轻量管理选中对话、右侧多 Tab 状态、面板宽度与最大化、紧凑视图开关及深色模式持久化；细粒度订阅确保拖拽面板调宽时不会触发长聊天列表重渲染。                                                                                                                                                                                                      |
| **3D CAD 查看器**      | **Three.js + React Three Fiber v9 + Drei + `occt-import-js`（Web Worker）**                 | 真实任务产出包含 `.step` CAD 模型与 `.3mf` 装配体，Three.js 原生无法直接解析 `.step`。通过独立 Web Worker 运行 `occt-import-js`（OpenCASCADE WASM）在后台将 STEP 离散化为三维网格，避免复杂装配体阻塞主线程；R3F + Drei 提供轨道旋转/平移/缩放、包围盒自动居中、网格/坐标轴与线框切换。3D 渲染器与加载器均做动态导入代码分割，不影响首屏加载。 |
| **内容渲染与数据清洗** | **`react-markdown` + `remark-gfm` + 纯函数事件归并器**                                      | 安全渲染富文本 Markdown（标题、列表、代码块、GFM 表格）避免 XSS；纯函数事件归并器负责跨分页按 `tool_use_id` 配对 `tool_action`/`tool_result`、剥离 `<system_instruction>`、解析 `<question_answers>` 回填问题卡片、聚合连续输出文件，并按契约静默忽略未知事件类型或动作。                                                                      |
| **模拟后端**           | **MSW v2（`src/mock-backend.mjs`）**                                                        | 通过 `public/mockServiceWorker.js` 在浏览器层拦截全部 API 合同请求；应用入口 `src/main.tsx` 先 `await startMock()` 就绪再挂载 React，彻底消除首屏请求竞态。                                                                                                                                                                                    |
| **测试与持续集成**     | **Vitest + React Testing Library + MSW（`msw/node`）+ Happy DOM + ESLint + GitHub Actions** | 在 HTTP 边界通过 MSW 进行高层次集成测试（贯穿 React、Query、Zustand 与归并器），配合事件归并器与 3D 归一化纯单测以及 3D 视口适配接缝测试；GitHub Actions 对每个 PR 自动执行类型检查、Lint、测试与构建门禁。                                                                                                                                    |

---

## 环境要求

- **Node.js** >= 20（已在 Node 22 / 24 验证）
- **pnpm** >= 10（已在 `package.json` 的 `packageManager` 中声明）
- **本地 `3000` 端口可用**（官方 MSW 模拟后端的远端接口仅放行 `http://localhost:3000` 跨域来源）。

---

## 快速启动

```bash
# 1. 安装依赖（postinstall 会自动将 occt-import-js 的 WASM 资源同步到 public/occt/）
pnpm install

# 2. 在 http://localhost:3000 启动开发服务器
pnpm dev
```

启动后打开浏览器访问 `http://localhost:3000`，待控制台输出 `Energent mock backend is ready now.` 后会自动加载全部任务对话。

---

## 常用命令说明

| 命令              | 说明                                                                          |
| ----------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`        | 自动同步 OCCT WASM 资源（`predev`）并固定在 `3000` 端口启动 Vite 开发服务器。 |
| `pnpm test`       | 运行全量 Vitest 单元测试与 MSW 集成测试（单次执行 `vitest run`）。            |
| `pnpm test:watch` | 以监听模式运行 Vitest，适用于本地 TDD 开发。                                  |
| `pnpm typecheck`  | 执行严格 TypeScript 全量类型检查（`tsc -b --noEmit`）。                       |
| `pnpm lint`       | 对所有 TypeScript / TSX 源码执行 ESLint 检查。                                |
| `pnpm build`      | 同步 OCCT WASM 资源、执行 TypeScript 工程校验并打包生产产物至 `dist/`。       |
| `pnpm preview`    | 在 `3000` 端口本地预览 `dist/` 生产构建产物。                                 |
| `pnpm copy:occt`  | 手动将 `occt-import-js.js` 和 `occt-import-js.wasm` 复制到 `public/occt/`。   |

---

## 完整验证与 CI

本地一键运行与 GitHub Actions（`.github/workflows/ci.yml`）完全一致的全套校验流程：

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

---

## 产品评价

从前端视角来看，智能代理（AI Agent）产品区别于传统 CRUD 应用的核心特征在于：**长周期异步任务编排、高频流式状态更新、超长嵌套历史记录以及重型产物预览（图片、Markdown、3D CAD 模型）**。以下 3 项指标用于持续衡量并治理本产品的前端体验与工程质量。

### 核心前端指标表

| 指标 | 该指标是什么 | 为何重要 | 如何进行测量（工具 / 设备 / 网络限速 / 缓存状态 / 测试次数） | 初始值（Baseline） | 目标值（Target） |
| --- | --- | --- | --- | --- | --- |
| **1. 首次有效反馈延迟（TTFT / 感知响应速度）** | 从用户触发操作（首次打开页面、切换对话、点击展开子智能体卡片）到屏幕上绘制出首个有效状态/内容（首屏消息卡、计划卡或子智能体步骤在 `requestAnimationFrame` 后落屏）的耗时。 | Agent 执行常持续数分钟，若界面长时间空白或无反馈，用户会误判系统卡死；快速给出首屏/首步反馈是建立掌控感与流畅体验的关键。 | **工具：** Chrome DevTools Performance + User Timing API（`performance.mark`/`measure`）+ Lighthouse。<br>**设备：** 桌面端 1440×900（MacBook Pro M 系列，受限场景叠加 4× CPU 降速）。<br>**网络限速：** Fast 4G（下行 `10 Mbps` / 上行 `1.5 Mbps`，`40 ms` RTT）与 Slow 4G（`1.6 Mbps`，`150 ms` RTT）。<br>**浏览器缓存状态：** 冷启动场景勾选 `Disable cache` 并清空站点数据（保留 MSW 注册）；热启动场景开启缓存测量二次切换与已缓存子智能体展开。<br>**测试次数：** 每个场景连续测 **5 次**，取中位数与 P95。 | **待采集实验基线（TBD）** *(需在左列标准环境下采集 5 次中位数填入)*。<br>当前构建基线：首屏主包 `274.7 kB` gzip（Three.js 与 OCCT 加载器已懒加载拆分出首屏）。 | 冷启动 P75 `< 1.2 s`（Fast 4G）；<br>已缓存会话切换 / 子智能体二次展开 `< 150 ms`；<br>首次懒加载子智能体步骤 P95 `< 600 ms`。 |
| **2. 高频与长会话交互流畅度（INP、长任务与 3D/滚动帧率）** | 用户交互到下一次绘制的延迟（**INP**）、主线程阻塞长任务（`longtask > 50 ms` 次数与耗时），以及超长历史滚动、面板拖拽调宽、流式更新与 `.step` 3D 解析/轨道旋转时的帧率（FPS）。 | 高频流式渲染、数百条嵌套卡片（如机器狗超长对话）以及浏览器端 WASM 离散化 3D 模型极易阻塞主线程，导致滚动掉帧、按钮无响应甚至标签页崩溃。 | **工具：** `web-vitals`（`onINP`）、Chrome DevTools Performance（`PerformanceObserver` 监控 `longtask`、FPS 面板与内存堆快照）。<br>**设备：** 桌面端 1440×900（4× CPU 降速）+ 移动端模拟 390×844（验证抽屉交互）。<br>**网络限速：** Fast 4G（数据加载完成后，在最长对话与 `.step` 模型上做 CPU 交互压测）。<br>**浏览器缓存状态：** 热缓存（聚焦运行时渲染、解析与交互开销）。<br>**测试次数：** 连续执行 **5 轮脚本化交互**（滚动完整历史、切换紧凑视图、拖拽预览面板宽度、加载并旋转 `.step` 模型、切换深浅色主题）。 | **待采集实验基线（TBD）** *(需在左列标准环境下采集 5 轮 P75/中位数填入)*。<br>当前已落地的架构防护：`.step` WASM 解析位于独立 Web Worker；Zustand 隔离面板状态；卡片使用 `React.memo`。 | INP P75 `< 200 ms`（Core Web Vitals 良好线）；<br>滚动与 `.step` 解析期间 `> 200 ms` 主线程长任务为 `0`；<br>滚动与 3D 旋转帧率 `≥ 55 fps`（掉帧率 `< 2%`）；<br>连续开关 10 次 3D Tab 后无持续内存/显存泄漏。 |
| **3. 事件流一致性与产物渲染成功率（前端韧性）** | 事件归并准确性（`tool_action` ↔ `tool_result` 配对、跨游标分页一致性、`<question_answers>` 答案回填、未知事件静默容错）以及多类产物（图片、Markdown、3D 模型）的无崩溃渲染成功率。 | 相比可见报错，静默错乱（丢消息、卡片永久转圈、快速切会话串数据、3D WebGL 异常导致整页白屏）会更彻底地摧毁用户对智能体平台的信任。 | **工具：** Vitest + React Testing Library + MSW（`msw/node` 故障注入：500 错误、延迟竞态响应、跨页配对、未知字段）+ RUM 异常监控（`ErrorBoundary` / `window.onerror`）。<br>**设备：** GitHub Actions Linux CI 环境 + 桌面端 Chrome（3 条官方会话实测）。<br>**网络限速：** 通过 MSW 模拟正常、慢响应竞态（`200 ms+` 延迟）与接口异常（HTTP `500` / 断网）。<br>**浏览器缓存状态：** 每次测试重置独立 QueryClient 与 Zustand 状态（冷态隔离）。<br>**测试次数：** **每次 PR 自动执行**全量 8 组 / 21 项测试 + **≥ 20 次故障注入回归**与全部 3 条官方会话人工走查。 | CI 自动化测试 **21/21（100%）** 全部通过（0 未捕获异常）；<br>线上 RUM 异常率与 3D 解析成功率：**待上线后采集基线（TBD）**。 | 未捕获 JS 异常与白屏率为 `0`；<br>快速切会话竞态隔离与跨页 `tool_use_id` 配对准确率 `100%`；<br>图片/Markdown 预览成功率 `≥ 99.5%`；<br>3D `.step`/`.3mf` 解析成功率 `≥ 98%`，失败时 `100%` 降级提供重试与原文件下载。 |

### 工程实施与持续衡量方式

- **可观测埋点**：在会话切换、子智能体展开与 3D 模型解析起止点埋入 `performance.mark` / `performance.measure`，配合 `web-vitals`（`onINP`）与 `PerformanceObserver`（`longtask`）按 P50/P75/P95 分位上报至 RUM 监控。
- **主线程保护与资源释放**：通过 `public/occt-step-worker.js` 在后台线程完成 OpenCASCADE `.step` 解析；用 Zustand 隔离高频 UI 状态并配合 `React.memo` 减少无效重渲染；在 3D Tab 切换或卸载时显式调用 `geometry.dispose()` 与 `material.dispose()` 释放 WebGL 资源。
- **契约韧性与 CI 门禁**：以严格 TypeScript + 纯函数事件归并器吸收后端结构演进，用独立 `ErrorBoundary` 隔离 3D 视口故障，并在 GitHub Actions 中强制执行 `typecheck`、`lint`、`test`、`build` 四项门禁。

---

## 产品扩展思考

结合 Energent.ai 面向**长周期、多子智能体、强工程交付**（CAD 零件建模、LEGO 装配体、机器人机构设计等）的真实产品定位，后续最具价值的扩展方向可分为 4 个维度：

### 1. 3D 视口与智能体的“空间双向联动”（核心护城河）
- **指哪改哪（3D Pin-to-Prompt）**：允许用户在右侧 3D 模型上直接点选零件或表面打空间标注点，自动将零件 ID、局部坐标和尺寸上下文注入对话，用户只需自然表达“把这里倒角改成 R5 / 壁厚增加到 3mm”。
- **工程级验收工具**：在基础查看器上增加**零件树显隐/孤立**、**点对点距离测量**、**剖切面（Section Plane）检查内部空腔**，以及**版本几何 Diff**（叠加对比 v1/v2 并高亮差异区域）。
- **BOM 与 3D 联动**：点击 `BOM.csv` 物料清单中的某一行零件时，右侧 3D 视口自动聚焦并高亮对应装配部件。

### 2. 长链路任务的“可控性”与“时间旅行”（Human-in-the-Loop）
- **检查点分叉重跑（Checkpoint & Branch）**：支持回到历史中的任意问题卡片或计划节点（例如把 `Solid cube` 改选为 `Open-top box`），直接从该节点分叉出新分支继续执行，避免耗时任务推倒重来。
- **可干预计划与运行中纠偏（Steerable Plan）**：在启动耗时子智能体前允许微调计划步骤与质检级别（`quick / measured / reviewed`），或在子任务跑偏时实时暂停并补充约束。

### 3. 超长任务的“可观测性与快速导航”
- **里程碑大纲 / 迷你导航（Run Outline & Minimap）**：针对机器狗这类包含数百条事件的超长会话，在聊天流侧边提炼“用户提问 → 关键问答 → 计划里程碑 → 子智能体（耗时与 PASS/FAIL）→ 最终交付物”目录，支持一键跳转定位。
- **分阶段耗时与 Token 分布**：将顶栏单一的 `context_usage` 徽标扩展为按子智能体/阶段拆分的耗时与 Token 成本视图，快速发现重试循环与性能瓶颈。
- **交付物汇总中心（Deliverables Hub）**：将分散在长对话各处的所有产出（`.step`、`.3mf`、渲染图、`VERIFICATION.md`、`.zip`）汇总为统一可筛选抽屉，支持一键全量打包下载。

### 4. 从“单次任务”走向“团队协作与资产沉淀”
- **带 3D 视角快照的评审批注**：扩展 `/shared/:id` 分享页，支持协作者在验证报告、BOM 行或固定 3D 相机视角上留批注，发起人一键驱动 Agent 按评审意见生成 v2。
- **成功任务沉淀为参数化模板**：将跑通的工程闭环（建模 → 质检 → 等轴测渲染 → 打包交付）一键沉淀为可复用模板，下次仅需替换尺寸或约束即可复跑。

### 推荐落地优先级（按投入产出比）
1. **里程碑大纲 + 交付物汇总中心**（纯前端高感知收益，立刻解决超长对话阅读与定位痛点）；
2. **3D 零件树 + 测量 + 点选标注回填对话（Pin-to-Prompt）**（将只读预览升级为真正的 AI CAD 协同工作台）；
3. **检查点分叉重跑（Checkpoint & Branch）**（需后端配合，对长任务用户留存提升最大）。

---

## 我是如何构建这个项目的

本项目采用 **Antigravity（Gemini 4 Neon）** 结合 [mattpocock/skills](https://github.com/mattpocock/skills) 的 **Grill Me** 工程化编程工作流完成，核心思路是将 AI 编程纳入严谨的软件工程闭环，而非一次性“抽卡式”生成：

1. **仓库规则初始化（`/setup-matt-pocock-skills`）**：在 `AGENTS.md` 与 `docs/agents/` 中配置本地 Markdown 任务追踪与领域文档规范，让后续所有工程 Skill 共享一致上下文。
2. **编码前深度需求对齐（`/grill-me`）**：在写第一行代码前，以决策树访谈逐项拷问并确认每个关键技术决策：
   - 实地查看参考分享页与官方 `mock-backend.mjs`，以真实事实驱动架构，避免拍脑袋假设；
   - 评估并优化了初始技术栈（将 Next.js + HeroUI 调整为 Vite + React 19 + Tailwind v4 + shadcn/ui，消除 MSW 与 WebGL 的 SSR 摩擦；并在发现真实产出为 `.step` CAD 模型后引入 `occt-import-js` Web Worker 后台解析，同时补齐 `.3mf` 支持）；
   - 提前验证出游标分页为向后拉取更早历史（`next_cursor`），避免了分页顺序颠倒和跨页配对断裂。
3. **规格化与垂直切片拆解（`/to-spec` → `/to-tickets`）**：先对齐最小化、高层次的测试接缝（HTTP MSW 主接缝 + 3D 视口窄接缝），输出完整 Spec，再按“曳光弹”原则拆分为 6 个端到端可独立验证的垂直切片。
4. **TDD 实现、双轴代码审查与 PR 纪律（`/implement` + `/tdd` + `/code-review`）**：
   - 每个切片都在独立 Feature 分支上按“先红后绿”的 TDD 节奏实现，提 PR 并附带改动说明、设计原因与测试验证，全部通过 GitHub Actions CI（`typecheck`、`lint`、`test`、`build`）绿灯后才合并，全程不在 `main` 直接开发；
   - 合并前并行运行 **Standards（代码规范与坏味道）** 与 **Spec（需求契合度）** 双轴审查，精准揪出并修复了桌面端拖拽条定位偏移、浅色模式下 3D 视口配色、3D 相机按模型高度动态居中、远端 `.md` Markdown 渲染以及未知 `tool_action` 严格过滤等真实问题。



