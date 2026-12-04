蓝森

# Energent.ai 任务工作台

[English](./README.md) | 简体中文

一个采用严格 TypeScript 构建的 Energent.ai 前端任务工作台应用，用于浏览和排查智能体任务执行过程。支持可搜索的对话列表、结构化聊天流（Markdown 回复、带已选答案回填的问题卡片、可折叠计划卡片与进度条、行内懒加载子智能体步骤、输出文件网格及向后游标分页）、可拖拽调宽的多 Tab 详情侧边栏，以及基于 Three.js 的交互式 3D CAD 查看器（支持 `.step` / `.3mf` 及常见网格格式）。

---

## 技术栈与选型理由

| 分层 | 选型 | 为什么这么选 |
| --- | --- | --- |
| **构建与核心框架** | **Vite 6 + React 19 + TypeScript（严格模式）** | 本项目是纯前端交互工作台，需在 `3000` 端口接入基于浏览器的 ESM Service Worker 模拟后端（`msw/browser`）。相比 SSR 框架，Vite 与 MSW、WebGL 零水合冲突、启动极快且与 Vitest 共享配置；开启 `strict`、`noUncheckedIndexedAccess`、`noUnusedLocals` 可在编译期拦截契约边界问题。 |
| **样式与组件** | **Tailwind CSS v4 + shadcn/ui（`@radix-ui/react-switch`）+ Lucide Icons** | 与 Energent.ai 极简细边框的工程工作台视觉风格高度契合，无冗余运行时样式包袱，兼顾无障碍交互、深浅色主题切换及 React 19 兼容性。 |
| **服务端状态** | **TanStack Query v5** | `useInfiniteQuery` 原生契合游标向后分页（`limit=100&cursor=`），并在快速切换对话时自动取消过期请求防竞态；`useQuery({ enabled: open, staleTime: Infinity })` 实现子智能体步骤展开懒加载且二次展开直接命中缓存。 |
| **客户端 UI 状态** | **Zustand** | 轻量管理选中对话、右侧多 Tab 状态、面板宽度与最大化、紧凑视图开关及深色模式持久化；细粒度订阅确保拖拽面板调宽时不会触发长聊天列表重渲染。 |
| **3D CAD 查看器** | **Three.js + React Three Fiber v9 + Drei + `occt-import-js`（Web Worker）** | 真实任务产出包含 `.step` CAD 模型与 `.3mf` 装配体，Three.js 原生无法直接解析 `.step`。通过独立 Web Worker 运行 `occt-import-js`（OpenCASCADE WASM）在后台将 STEP 离散化为三维网格，避免复杂装配体阻塞主线程；R3F + Drei 提供轨道旋转/平移/缩放、包围盒自动居中、网格/坐标轴与线框切换。3D 渲染器与加载器均做动态导入代码分割，不影响首屏加载。 |
| **内容渲染与数据清洗** | **`react-markdown` + `remark-gfm` + 纯函数事件归并器** | 安全渲染富文本 Markdown（标题、列表、代码块、GFM 表格）避免 XSS；纯函数事件归并器负责跨分页按 `tool_use_id` 配对 `tool_action`/`tool_result`、剥离 `<system_instruction>`、解析 `<question_answers>` 回填问题卡片、聚合连续输出文件，并按契约静默忽略未知事件类型或动作。 |
| **模拟后端** | **MSW v2（`src/mock-backend.mjs`）** | 通过 `public/mockServiceWorker.js` 在浏览器层拦截全部 API 合同请求；应用入口 `src/main.tsx` 先 `await startMock()` 就绪再挂载 React，彻底消除首屏请求竞态。 |
| **测试与持续集成** | **Vitest + React Testing Library + MSW（`msw/node`）+ Happy DOM + ESLint + GitHub Actions** | 在 HTTP 边界通过 MSW 进行高层次集成测试（贯穿 React、Query、Zustand 与归并器），配合事件归并器与 3D 归一化纯单测以及 3D 视口适配接缝测试；GitHub Actions 对每个 PR 自动执行类型检查、Lint、测试与构建门禁。 |

---

## 环境要求

- **Node.js** >= 20（已在 Node 22 / 24 验证）
- **npm** >= 10
- **本地 `3000` 端口可用**（官方 MSW 模拟后端的远端接口仅放行 `http://localhost:3000` 跨域来源）。

---

## 快速启动

```bash
# 1. 安装依赖（postinstall 会自动将 occt-import-js 的 WASM 资源同步到 public/occt/）
npm install

# 2. 在 http://localhost:3000 启动开发服务器
npm run dev
```

启动后打开浏览器访问 `http://localhost:3000`，待控制台输出 `Energent mock backend is ready now.` 后会自动加载全部任务对话。

---

## 常用命令说明

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 自动同步 OCCT WASM 资源（`predev`）并固定在 `3000` 端口启动 Vite 开发服务器。 |
| `npm run test` | 运行全量 Vitest 单元测试与 MSW 集成测试（单次执行 `vitest run`）。 |
| `npm run test:watch` | 以监听模式运行 Vitest，适用于本地 TDD 开发。 |
| `npm run typecheck` | 执行严格 TypeScript 全量类型检查（`tsc -b --noEmit`）。 |
| `npm run lint` | 对所有 TypeScript / TSX 源码执行 ESLint 检查。 |
| `npm run build` | 同步 OCCT WASM 资源、执行 TypeScript 工程校验并打包生产产物至 `dist/`。 |
| `npm run preview` | 在 `3000` 端口本地预览 `dist/` 生产构建产物。 |
| `npm run copy:occt` | 手动将 `occt-import-js.js` 和 `occt-import-js.wasm` 复制到 `public/occt/`。 |

---

## 完整验证与 CI

本地一键运行与 GitHub Actions（`.github/workflows/ci.yml`）完全一致的全套校验流程：

```bash
npm run typecheck && npm run lint && npm run test && npm run build
```
