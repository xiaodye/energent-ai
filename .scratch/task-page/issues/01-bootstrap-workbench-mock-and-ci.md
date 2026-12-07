# 01: 初始化任务工作台骨架、MSW 模拟后端接入、会话列表与 CI 流水线

**What to build:** 搭建可运行在本地 3000 端口的 React + 严格 TypeScript + Tailwind CSS v4 + shadcn/ui 中文三栏任务工作台，接入官方 `mock-backend.mjs`（MSW v2）使应用在启动时等待模拟后端就绪后拉取真实会话列表并加载选中会话的基础聊天记录；同时建立 Vitest + React Testing Library + MSW 测试底座与 GitHub Actions CI 流水线。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] 应用运行在本地 3000 端口，启动时异步等待官方 `mock-backend.mjs` 的 `startMock()` 就绪后再挂载页面，控制台可正常拦截请求且无首屏竞态 404
- [x] TypeScript 启用严格模式（`strict`、`noUncheckedIndexedAccess`、`noUnusedLocals`），`tsc --noEmit`、ESLint 与生产构建全部通过
- [x] 左侧可折叠侧边栏展示 Energent.ai 标识并从 `GET /api/conversations` 加载会话列表，默认自动选中第一条会话，支持输入关键词实时过滤会话
- [x] 点击任意会话可从 `GET /api/v1/shared/:conversation_id/messages` 加载并在中间聊天区展示该会话的标题与基础用户/智能体消息，且快速切换会话不会出现旧请求覆盖新会话
- [x] 加载中展示清晰骨架/加载态，接口失败时展示中文错误提示与“重试”按钮
- [x] 配置完成 Vitest + Testing Library + MSW（HTTP 接缝）测试底座与 GitHub Actions CI（PR 自动运行类型检查、Lint、测试与构建），且集成测试覆盖会话加载、搜索过滤、切换会话与错误重试
