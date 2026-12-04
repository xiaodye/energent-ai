Energent.ai 是一个人工智能代理平台。用户下达任务后，该代理会制定计划，使用各种工具（如 bash、浏览器、Python 以及文件写入功能）来完成任务，然后将执行结果以数据流的形式反馈回来。主界面用于显示任务状态，其中包含展示数据流的聊天窗口，以及显示详细信息的侧边面板。此外，该代理还能创建 3D 模型，这些模型也会在侧边面板中显示出来。

创建一个使用严格类型检查的 TypeScript、具备持续集成与测试功能的 React 网页应用。候选人可自行选择其他工具，例如构建工具、状态管理库以及组件库。

我们将为您提供 API 合同以及模拟后端脚本。

Build the task page 构建任务页面

Conversation list: when the user click on a conversation, load its chat history
对话列表：当用户点击某次对话时，加载该对话的聊天记录
Chat history: show the user and agent messages, question cards, plan cards, subagent cards and output files. See https://app.dev.energent.ai/shared/526ac726-4628-49f2-b7ac-555168fa5710
聊天记录：显示用户与智能体的消息、问题卡片、计划卡片、子智能体卡片以及输出文件。详情请见 https://app.dev.energent.ai/shared/526ac726-4628-49f2-b7ac-555168fa5710
Subagent card: show its name and status. When the user opens the card, load its steps.
子代理卡片：显示其名称与状态。当用户打开该卡片时，加载其相关步骤。

API Contract API 合同
List conversations 列出对话记录
Fetch conversation messages history
获取对话消息历史记录
Fetch subagent steps 获取子代理步骤

Mock backend 模拟后端
Note: Candidate must run their React APP on port 3000 and add [msw](https://github.com/mswjs/msw) as depedency, otherwise the mock backend won’t work.
注意：候选人必须将他们的 React 应用程序运行在 3000 端口上，并将 msw 添加为依赖项，否则模拟后端将无法正常工作。
The script starts a service worker to intercept the api request mentioned in the API Contract.
该脚本会启动一个服务工人，用于拦截 API 访问协议中规定的 API 请求。

````import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

// @ts-ignore
import { startMock } from './mock-backend'

startMock()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)


// Then you can just do something like
fetch('api/conversations')```
````

https://energent.notion.site/image/attachment%3A01d8b16b-0e19-46ea-b50f-61f9ad0bc690%3AScreenshot_2026-12-03_at_1.31.38_PM.png?table=block&id=42b613d0-ce73-80ba-9f28-f265f5d35ba3&spaceId=d52613d0-ce73-81da-bfc8-0003d6f39cd6&width=1410&userId=&cache=v2&imgBuildSrc=requestProxiedImageUrl

The log indicates that the mock backend is ready.
日志显示，模拟后端已准备就绪。

代码提交，不要直接在 main 上进行开发

PR：请勿直接将代码提交到主分支中。应将你的修改内容放入 PR 中。每个 PR 都应视为对同事的审查请求，需说明做了哪些更改、为何要这么做以及是如何进行测试的。在作业期间我们不会进行审查，因此你需要自行合并这些 PR。截止时间是你收到评估任务后 3 小时内所合并的最后一个 PR 的时间点；我们会审查到那个时间点之前的 PR，之后提交的 PR 则不会再被审查。
