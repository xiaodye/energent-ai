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
GET /api/conversations

```
[
    {
        "id": "conv_b6abc37e58ca4c53",
        "title": "design a 2x2x2m box"
    },
    {
        "id": "conv_efffc26dd2914838",
        "title": "[Community lego test: pumpkin] lego-assemble-set rebuild LEGO set #40697 follo..."
    },
    {
        "id": "conv_b806854bac3f44e7", // this one has the longest message history
        "title": "[community opus 5.5 design robotic dog] happycad-build-product this robotic dog followi..."
    }
]
```

Fetch conversation messages history
GET /api/v1/shared/:conversation_id/messages?limit=100&cursor= cursor based pagination

````
{ events: Event[], next_cursor, has_more, … }

Event
  { type, text, action?, tool_use_id?, visualization?, message_id, message_role, timestamp }
  type                "user" | "assistant" | "tool_action" | "tool_result" | "thinking" | "compacting" | "context_usage"
	  type=tool_action action could b "agent" | "todo" | "present" | "question" | "read" | "command" | …
	  type=tool_result action could be the same name + "_completed" or "_failed". It pairs with its tool_action by tool_use_id.
  visualization.type  "text" | "plan" | "question" | "file" | "command" | …
  Ignore any type or action that you do not know.

Example of a full response:

{
    "events": [
        {
            "type": "user",
            "text": "design a 2x2x2m box\n\n<system_instruction type=\"check_level\">The user set the check level in the app: --check quick. Use it for every step of a HappyCAD project, unless this message names another check level.</system_instruction>",
            "timestamp": "2026-12-03T03:30:23.429123",
            "message_id": "msg_25bcd0fdf1a4",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:23:19.029644"
        },
        {
            "type": "assistant",
            "text": "I’ll use the CAD workflow with quick checks, starting by clarifying what kind of box you need.\n",
            "timestamp": "2026-12-03T03:30:23.429147+00:00",
            "message_id": "msg_20261109_192411204151_8390a495",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:24:11.205422"
        },
        {
            "action": "skill",
            "text": "Loading skill: happycad-build-product",
            "timestamp": "2026-11-09T19:24:10.817516",
            "tool_use_id": "call_kQow9s77svRivK226HDZcl4x",
            "type": "tool_action",
            "message_id": "msg_20261109_192411204151_8390a495",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:24:11.205422"
        },
        {
            "action": "skill_completed",
            "text": "Skill completed",
            "timestamp": "2026-11-09T19:24:11.162106",
            "tool_use_id": "call_kQow9s77svRivK226HDZcl4x",
            "type": "tool_result",
            "visualization": {
                "type": "text",
                "text": "happycad-build-product: Build a product in CAD from a request to a checked deliverable - agree the brief, then work through the references, parts, assembly, mechanisms, media and delivery steps, and check each step at the check level the user chose (quick, measured or reviewed). Works for any product and any CAD tool. Use when the user wants something designed, modelled, rebuilt or reverse-engineered in CAD from start to finish, or asks to start, continue or deliver a CAD project. For a LEGO set, use lego-assemble-set or lego-rebuild-set."
            },
            "message_id": "msg_20261109_192411262384_0fd8e1bf",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:24:11.263741"
        },
        {
            "type": "assistant",
            "text": "I’ll treat 2 × 2 × 2 m as the outside dimensions; the main detail to confirm is whether the box is solid or hollow.\n",
            "timestamp": "2026-12-03T03:30:23.429220+00:00",
            "message_id": "msg_20261109_192416211314_e521966d",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:24:16.212439"
        },
        {
            "action": "question",
            "text": "Asking about: Box Type",
            "timestamp": "2026-11-09T19:24:15.795819",
            "tool_use_id": "call_XtSpqNKzWhA7cCeg0IfJZM7x",
            "type": "tool_action",
            "message_id": "msg_20261109_192416211314_e521966d",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:24:16.212439"
        },
        {
            "action": "question_completed",
            "text": "Question completed",
            "timestamp": "2026-11-09T19:24:15.797385",
            "tool_use_id": "call_XtSpqNKzWhA7cCeg0IfJZM7x",
            "type": "tool_result",
            "visualization": {
                "type": "question",
                "questions": [
                    {
                        "header": "Box Type",
                        "multi_select": false,
                        "options": [
                            {
                                "description": "A solid block, with no internal cavity.",
                                "label": "Solid cube"
                            },
                            {
                                "description": "A hollow box with four walls and a base; specify wall thickness or let me choose a concept thickness.",
                                "label": "Open-top box"
                            },
                            {
                                "description": "A hollow enclosure with all six sides; specify wall thickness or let me choose a concept thickness.",
                                "label": "Closed hollow box"
                            }
                        ],
                        "question": "What kind of 2 × 2 × 2 m box should I model?"
                    }
                ]
            },
            "message_id": "msg_20261109_192416256790_0621a18f",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:24:16.258003"
        },
        {
            "type": "user",
            "text": "<question_answers tool_use_id=\"call_XtSpqNKzWhA7cCeg0IfJZM7x\">\n  <qa index=\"0\">\n    <question>What kind of 2 × 2 × 2 m box should I model?</question>\n    <answer>Solid cube</answer>\n  </qa>\n</question_answers>\n\n<system_instruction type=\"check_level\">The user set the check level in the app: --check quick. Use it for every step of a HappyCAD project, unless this message names another check level.</system_instruction>",
            "timestamp": "2026-12-03T03:30:23.429288",
            "message_id": "msg_f13f685200ce",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:24:23.688597"
        },
        {
            "type": "assistant",
            "text": "I’ll model a solid cube measuring 2000 × 2000 × 2000 mm, with sharp edges and no assigned material, then save it with a preview and quick checks.\n",
            "timestamp": "2026-12-03T03:30:23.429302+00:00",
            "message_id": "msg_20261109_192526961706_1df69196",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:25:26.962948"
        },
        {
            "action": "todo",
            "text": "Updating task list",
            "timestamp": "2026-11-09T19:25:26.687771",
            "tool_use_id": "call_e5ThcE4GHRL8q5YB8Hl5v60K",
            "type": "tool_action",
            "message_id": "msg_20261109_192526961706_1df69196",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:25:26.962948"
        },
        {
            "action": "todo_completed",
            "text": "Todo completed",
            "timestamp": "2026-11-09T19:25:26.688188",
            "tool_use_id": "call_e5ThcE4GHRL8q5YB8Hl5v60K",
            "type": "tool_result",
            "visualization": {
                "type": "plan",
                "plan": [
                    {
                        "content": "Record cube requirements and create the CAD model.",
                        "id": "1",
                        "priority": "high",
                        "status": "in_progress"
                    },
                    {
                        "content": "Quick-check saved files and create a preview.",
                        "id": "2",
                        "priority": "high",
                        "status": "pending"
                    },
                    {
                        "content": "Package and deliver the cube files.",
                        "id": "3",
                        "priority": "medium",
                        "status": "pending"
                    }
                ],
                "all_completed": false
            },
            "message_id": "msg_20261109_192527025878_ff146923",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:25:27.027264"
        },
        {
            "type": "assistant",
            "text": "I’ll create the cube as a single CAD part, using millimetres so its size is unambiguous.\n",
            "timestamp": "2026-12-03T03:30:23.429348+00:00",
            "message_id": "msg_20261109_192537160072_75836e83",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:25:37.161326"
        },
        {
            "action": "agent",
            "text": "Launching general_purpose agent: Build solid cube CAD",
            "timestamp": "2026-11-09T19:25:36.271847",
            "tool_use_id": "call_LOKEvK0q2kKvxgss5Uxc7zhr",
            "type": "tool_action",
            "message_id": "msg_20261109_192537160072_75836e83",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:25:37.161326"
        },
        {
            "action": "agent_completed",
            "text": "Agent completed",
            "timestamp": "2026-11-09T19:28:30.829083",
            "tool_use_id": "call_LOKEvK0q2kKvxgss5Uxc7zhr",
            "type": "tool_result",
            "visualization": {
                "type": "text",
                "text": "Built the **solid 2000 × 2000 × 2000 mm cube** in SolidCraft 0.26.1: one part, sharp edges, no holes, no material assignment, corner at `(0,0,0)`.\n\n### Exact paths\n- **Project:** `/home/user/Desktop/data/tmp/cube_2000/`\n- **Native CAD:** `/home/user/Desktop/data/generated_files/cube_2000/parts/cube_2000.sc`\n- **STEP:** `/home/user/Desktop/data/generated_files/cube_2000/parts/cube_2000.step`\n- **QUICK-check evidence:** `/home/user/Desktop/data/tmp/cube_2000/quick_check.json`\n- **Status/handover:** `/home/user/Desktop/data/tmp/cube_2000/status.json`\n\n### QUICK checks: passed\nBoth saved files reopened successfully. Native history confirms 2000 mm on all axes, corner origin, and one BoxFeature with no errors or warnings. STEP contains one closed manifold solid. No sketches require constraints.\n\nAssembly/mechanisms: not applicable. No measured checks, reviews, rendering or packaging performed.\n\n### Session handover\nAll isolated CLI sessions exited; the owned lock was released and private token removed. Before continuing, atomically acquire:\n`/home/user/.cambio/happycad/solidcraft-connect-app/state/solidcraft-app.lock`\n\nThen check app version and unsaved-document state. Native format is `solidcraft/43`, written by version `0.26.1`.\n\n**Blockers: none.**"
            },
            "message_id": "msg_20261109_192831156397_b7a0643b",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:28:31.157632"
        },
        {
            "type": "assistant",
            "text": "The native CAD and STEP files are saved and passed quick checks; I’ll now create the preview and delivery package.\n",
            "timestamp": "2026-12-03T03:30:23.429380+00:00",
            "message_id": "msg_20261109_192837249648_928e769e",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:28:37.251076"
        },
        {
            "action": "todo",
            "text": "Updating task list",
            "timestamp": "2026-11-09T19:28:36.512371",
            "tool_use_id": "call_sKtuEOUOdVc1I0nOXAMJlp9n",
            "type": "tool_action",
            "message_id": "msg_20261109_192837249648_928e769e",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:28:37.251076"
        },
        {
            "action": "todo_completed",
            "text": "Todo completed",
            "timestamp": "2026-11-09T19:28:36.512402",
            "tool_use_id": "call_sKtuEOUOdVc1I0nOXAMJlp9n",
            "type": "tool_result",
            "visualization": {
                "type": "plan",
                "plan": [
                    {
                        "content": "Record cube requirements and create the CAD model.",
                        "id": "1",
                        "priority": "high",
                        "status": "completed"
                    },
                    {
                        "content": "Quick-check saved files and create a preview.",
                        "id": "2",
                        "priority": "high",
                        "status": "in_progress"
                    },
                    {
                        "content": "Package and deliver the cube files.",
                        "id": "3",
                        "priority": "medium",
                        "status": "pending"
                    }
                ],
                "all_completed": false
            },
            "message_id": "msg_20261109_192837292321_5302f44c",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:28:37.293643"
        },
        {
            "type": "assistant",
            "text": "I’ll render an isometric view of the saved cube and recheck the files after any display changes.\n",
            "timestamp": "2026-12-03T03:30:23.429411+00:00",
            "message_id": "msg_20261109_192843429662_56317736",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:28:43.430938"
        },
        {
            "action": "agent",
            "text": "Launching general_purpose agent: Render cube CAD preview",
            "timestamp": "2026-11-09T19:28:42.890197",
            "tool_use_id": "call_XKkJcL0WYBYushVrAy1exxPy",
            "type": "tool_action",
            "message_id": "msg_20261109_192843429662_56317736",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:28:43.430938"
        },
        {
            "action": "agent_completed",
            "text": "Agent completed",
            "timestamp": "2026-11-09T19:30:45.791194",
            "tool_use_id": "call_XKkJcL0WYBYushVrAy1exxPy",
            "type": "tool_result",
            "visualization": {
                "type": "text",
                "text": "**Media step complete — quick check PASS.**\n\nPreview: `/home/user/Desktop/data/generated_files/cube_2000/media/cube_2000_isometric.png`\n\n- Inspected 1200 × 1000 PNG: entire cube visible in isometric view, with no grid, axes, glyphs, or messages.\n- Saved camera/view settings only; geometry and STEP unchanged. Post-save native reopen passed.\n- Used SolidCraft’s CPU snapshot fallback after the standard render export returned a permission error.\n- Evidence: `/home/user/Desktop/data/tmp/cube_2000/media_check.json`; status and quick-check records updated.\n- Shared app lock released; desktop work untouched.\n- No measured checks, independent review, or packaging performed."
            },
            "message_id": "msg_20261109_193047138689_43f1d261",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:30:47.139910"
        },
        {
            "type": "assistant",
            "text": "The preview passed its quick visual check; I’ll package it with the CAD files and a short verification note.\n",
            "timestamp": "2026-12-03T03:30:23.429441+00:00",
            "message_id": "msg_20261109_193052195836_ebe59a42",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:30:52.197031"
        },
        {
            "action": "todo",
            "text": "Updating task list",
            "timestamp": "2026-11-09T19:30:51.311724",
            "tool_use_id": "call_oh3KaLWMQeuCnGR9is1gN6ky",
            "type": "tool_action",
            "message_id": "msg_20261109_193052195836_ebe59a42",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:30:52.197031"
        },
        {
            "action": "todo_completed",
            "text": "Todo completed",
            "timestamp": "2026-11-09T19:30:51.311752",
            "tool_use_id": "call_oh3KaLWMQeuCnGR9is1gN6ky",
            "type": "tool_result",
            "visualization": {
                "type": "plan",
                "plan": [
                    {
                        "content": "Record cube requirements and create the CAD model.",
                        "id": "1",
                        "priority": "high",
                        "status": "completed"
                    },
                    {
                        "content": "Quick-check saved files and create a preview.",
                        "id": "2",
                        "priority": "high",
                        "status": "completed"
                    },
                    {
                        "content": "Package and deliver the cube files.",
                        "id": "3",
                        "priority": "medium",
                        "status": "in_progress"
                    }
                ],
                "all_completed": false
            },
            "message_id": "msg_20261109_193052241542_d2bd5635",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:30:52.242770"
        },
        {
            "type": "assistant",
            "text": "I’ll include both the editable native model and STEP exchange file, with internal working files excluded.\n",
            "timestamp": "2026-12-03T03:30:23.429471+00:00",
            "message_id": "msg_20261109_193059205630_62153f31",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:30:59.206821"
        },
        {
            "action": "agent",
            "text": "Launching general_purpose agent: Package cube CAD deliverables",
            "timestamp": "2026-11-09T19:30:58.839006",
            "tool_use_id": "call_9JK6hOBTVaAbyiLw9sNoc1JJ",
            "type": "tool_action",
            "message_id": "msg_20261109_193059205630_62153f31",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:30:59.206821"
        },
        {
            "action": "agent_completed",
            "text": "Agent completed",
            "timestamp": "2026-11-09T19:33:03.299946",
            "tool_use_id": "call_9JK6hOBTVaAbyiLw9sNoc1JJ",
            "type": "tool_result",
            "visualization": {
                "type": "text",
                "text": "**Packaging result: PASS — ready for delivery at quick level.**\n\n- Created the five required delivery documents and reconciled the BOM, manifest, records, and files.\n- Verified all eight ZIP entries, CRC integrity, and byte-for-byte contents.\n- CAD and preview files unchanged; backup preserved internally and excluded.\n- No measured checks or independent review ran.\n- Updated project status to complete.\n- Invoked `happycad-improve-skills`: no substantive uncovered lesson; no skill modifications or PR created.\n\n**Archive**\n```text\n/home/user/Desktop/data/generated_files/cube_2000_delivery.zip\n```\n\n**Individual deliverables**\n```text\n/home/user/Desktop/data/generated_files/cube_2000/README.md\n/home/user/Desktop/data/generated_files/cube_2000/VERIFICATION.md\n/home/user/Desktop/data/generated_files/cube_2000/BOM.csv\n/home/user/Desktop/data/generated_files/cube_2000/CREDITS.md\n/home/user/Desktop/data/generated_files/cube_2000/OUTPUT-FILES.txt\n/home/user/Desktop/data/generated_files/cube_2000/parts/cube_2000.sc\n/home/user/Desktop/data/generated_files/cube_2000/parts/cube_2000.step\n/home/user/Desktop/data/generated_files/cube_2000/media/cube_2000_isometric.png\n```\n\n**Updated internal status**\n```text\n/home/user/Desktop/data/tmp/cube_2000/status.json\n```"
            },
            "message_id": "msg_20261109_193303397616_0e760dfc",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:33:03.398930"
        },
        {
            "type": "assistant",
            "text": "Your cube is ready; here are the preview, STEP file, and complete package.\n",
            "timestamp": "2026-12-03T03:30:23.429500+00:00",
            "message_id": "msg_20261109_193309481983_8c26514f",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:33:09.483325"
        },
        {
            "action": "present",
            "text": "Isometric preview of the 2 m solid cube",
            "timestamp": "2026-11-09T19:33:08.974171",
            "tool_use_id": "call_61xQqLp5lblVlv40XULmPXkM",
            "type": "tool_action",
            "message_id": "msg_20261109_193309481983_8c26514f",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:33:09.483325"
        },
        {
            "action": "present",
            "text": "Solid cube STEP CAD model, dimensions in millimetres",
            "timestamp": "2026-11-09T19:33:08.974195",
            "tool_use_id": "call_m2pPWbcwqog3znCCJNTvfYWW",
            "type": "tool_action",
            "message_id": "msg_20261109_193309481983_8c26514f",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:33:09.483325"
        },
        {
            "action": "present",
            "text": "Complete cube package: native CAD, STEP, preview and verification",
            "timestamp": "2026-11-09T19:33:08.974213",
            "tool_use_id": "call_ZeVnwim1JirbmVIG7maQRiyw",
            "type": "tool_action",
            "message_id": "msg_20261109_193309481983_8c26514f",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:33:09.483325"
        },
        {
            "action": "present_completed",
            "text": "Present completed",
            "timestamp": "2026-11-09T19:33:08.997549",
            "tool_use_id": "call_61xQqLp5lblVlv40XULmPXkM",
            "type": "tool_result",
            "visualization": {
                "type": "file",
                "original_path": "/home/user/Desktop/data/generated_files/cube_2000/media/cube_2000_isometric.png",
                "url": "https://cdn.dev.energent.ai/public/shared/526ac726-4628-49f2-b7ac-555168fa5710/20261109_193309_file_db13a112.png"
            },
            "message_id": "msg_20261109_193309524594_22bde53e",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:33:09.745956"
        },
        {
            "action": "present_completed",
            "text": "Present completed",
            "timestamp": "2026-11-09T19:33:09.020963",
            "tool_use_id": "call_m2pPWbcwqog3znCCJNTvfYWW",
            "type": "tool_result",
            "visualization": {
                "type": "file",
                "original_path": "/home/user/Desktop/data/generated_files/cube_2000/parts/cube_2000.step",
                "url": "https://cdn.dev.energent.ai/public/shared/526ac726-4628-49f2-b7ac-555168fa5710/20261109_193309_file_6938d02b.step"
            },
            "message_id": "msg_20261109_193309767170_674ba016",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:33:09.903414"
        },
        {
            "action": "present_completed",
            "text": "Present completed",
            "timestamp": "2026-11-09T19:33:09.046546",
            "tool_use_id": "call_ZeVnwim1JirbmVIG7maQRiyw",
            "type": "tool_result",
            "visualization": {
                "type": "file",
                "original_path": "/home/user/Desktop/data/generated_files/cube_2000_delivery.zip",
                "url": "https://cdn.dev.energent.ai/public/shared/526ac726-4628-49f2-b7ac-555168fa5710/20261109_193310_file_f0622c44.zip"
            },
            "message_id": "msg_20261109_193309925909_0c0021a4",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:33:10.066634"
        },
        {
            "type": "assistant",
            "text": "The delivery package is complete and its archive integrity checks passed.\n",
            "timestamp": "2026-12-03T03:30:23.429568+00:00",
            "message_id": "msg_20261109_193312364541_f362b3df",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:33:12.365833"
        },
        {
            "action": "todo",
            "text": "Updating task list",
            "timestamp": "2026-11-09T19:33:11.860128",
            "tool_use_id": "call_IaOMLTLpqihXzlDj0bDNK941",
            "type": "tool_action",
            "message_id": "msg_20261109_193312364541_f362b3df",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:33:12.365833"
        },
        {
            "action": "todo_completed",
            "text": "Todo completed",
            "timestamp": "2026-11-09T19:33:11.860159",
            "tool_use_id": "call_IaOMLTLpqihXzlDj0bDNK941",
            "type": "tool_result",
            "visualization": {
                "type": "plan",
                "plan": [
                    {
                        "content": "Record cube requirements and create the CAD model.",
                        "id": "1",
                        "priority": "high",
                        "status": "completed"
                    },
                    {
                        "content": "Quick-check saved files and create a preview.",
                        "id": "2",
                        "priority": "high",
                        "status": "completed"
                    },
                    {
                        "content": "Package and deliver the cube files.",
                        "id": "3",
                        "priority": "medium",
                        "status": "completed"
                    }
                ],
                "all_completed": true
            },
            "message_id": "msg_20261109_193312410990_9d78198c",
            "message_role": "user",
            "message_created_at": "2026-11-09T19:33:12.412333"
        },
        {
            "type": "assistant",
            "text": "Created a **2 × 2 × 2 m solid cube** with sharp edges and no assigned material.\n\n- `cube_2000.step`: CAD exchange model.\n- `cube_2000_delivery.zip`: native CAD, STEP, preview, and verification notes.\n\n**Quick checks passed.** No measured checks or independent review were performed.",
            "timestamp": "2026-12-03T03:30:23.429596+00:00",
            "message_id": "msg_20261109_193317373324_77067941",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:33:17.374589"
        },
        {
            "type": "context_usage",
            "data": {
                "total_context_tokens": 29010,
                "output_tokens": 73,
                "input_tokens": 3,
                "cache_read_input_tokens": 28877,
                "cache_creation_input_tokens": 130,
                "max_context_tokens": 500000,
                "compaction_threshold": 500000
            },
            "timestamp": "2026-11-09T19:33:17.374589",
            "message_id": "msg_20261109_193317373324_77067941",
            "message_role": "assistant",
            "message_created_at": "2026-11-09T19:33:17.374589"
        }
    ],
    "next_cursor": null,
    "newer_cursor": null,
    "has_more": false,
    "has_more_newer": false,
    "anchor_message_id": null
}
​
````

获取对话消息历史记录
Fetch subagent steps 获取子代理步骤
Fetch subagent steps
GET /api/v1/shared/:conversation_id/subagents/:call_id/messages call_id is the tool_use_id of an "agent" tool_action in the main events, and it responds an array of Events, no pagination.

```
[
    {
        "type": "assistant",
        "message_id": "msg_20261109_192539756125_f6bbd3a7",
        "message_role": "assistant",
        "message_created_at": "2026-11-09T19:25:39.757327",
        "text": "I’ll inspect the workspace first, then follow the required CAD skills to build and save the cube with QUICK checks only.\n",
        "action": null,
        "tool_use_id": null,
        "visualization": null,
        "timestamp": "2026-12-03T05:11:20.464720+00:00"
    }
    ....
]
```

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
