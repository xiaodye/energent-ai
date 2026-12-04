import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/server';
import { renderWithProviders } from '@/test/render';
import { App } from '@/App';

const PAGE_1_NEWEST = {
  events: [
    {
      type: 'tool_result',
      action: 'question_completed',
      text: 'Question completed',
      tool_use_id: 'call_cross_page_q',
      timestamp: '2026-11-10T10:01:00Z',
      message_id: 'msg_p1_1',
      visualization: {
        type: 'question',
        questions: [
          {
            header: 'Material',
            question: 'Which material should I use?',
            options: [
              { label: 'ABS', description: 'Durable plastic' },
              { label: 'Aluminum', description: 'Lightweight metal' },
            ],
          },
        ],
      },
    },
    {
      type: 'user',
      text: '<question_answers tool_use_id="call_cross_page_q"><qa index="0"><question>Which material should I use?</question><answer>Aluminum</answer></qa></question_answers>',
      timestamp: '2026-11-10T10:01:05Z',
      message_id: 'msg_p1_2',
    },
    {
      type: 'tool_action',
      action: 'agent',
      text: 'Launching general_purpose agent: Build solid cube CAD',
      tool_use_id: 'call_agent_cube',
      timestamp: '2026-11-10T10:02:00Z',
      message_id: 'msg_p1_3',
    },
    {
      type: 'tool_result',
      action: 'agent_completed',
      text: 'Agent completed',
      tool_use_id: 'call_agent_cube',
      timestamp: '2026-11-10T10:03:00Z',
      message_id: 'msg_p1_4',
      visualization: {
        type: 'text',
        text: '### Handover\nBuilt the solid 2000mm cube successfully.',
      },
    },
    {
      type: 'assistant',
      text: 'Latest summary message on page 1.',
      timestamp: '2026-11-10T10:04:00Z',
      message_id: 'msg_p1_5',
    },
  ],
  next_cursor: 'cursor_older_page',
  newer_cursor: null,
  has_more: true,
  has_more_newer: false,
  anchor_message_id: null,
};

const PAGE_2_OLDER = {
  events: [
    {
      type: 'user',
      text: 'Earliest user prompt on older page',
      timestamp: '2026-11-10T10:00:00Z',
      message_id: 'msg_p2_1',
    },
    {
      type: 'tool_action',
      action: 'question',
      text: 'Asking about: Material',
      tool_use_id: 'call_cross_page_q',
      timestamp: '2026-11-10T10:00:55Z',
      message_id: 'msg_p2_2',
    },
  ],
  next_cursor: null,
  newer_cursor: null,
  has_more: false,
  has_more_newer: false,
  anchor_message_id: null,
};

const SUBAGENT_STEPS = [
  {
    type: 'assistant',
    text: 'Inspecting workspace before creating CAD part.',
    timestamp: '2026-11-10T10:02:05Z',
    message_id: 'sub_1',
  },
  {
    type: 'tool_action',
    action: 'command',
    text: 'Executing command: ls -la /workspace',
    tool_use_id: 'sub_cmd_1',
    timestamp: '2026-11-10T10:02:10Z',
    message_id: 'sub_2',
  },
  {
    type: 'tool_result',
    action: 'command_completed',
    text: 'Command completed',
    tool_use_id: 'sub_cmd_1',
    timestamp: '2026-11-10T10:02:11Z',
    message_id: 'sub_3',
    visualization: {
      type: 'command',
      command: 'ls -la /workspace',
      output: 'cube_2000.step',
    },
  },
];

describe('Subagent Lazy Steps & Cursor Pagination (Ticket 04)', () => {
  it('lazily fetches and caches subagent steps inline, and opens full result in the right detail panel', async () => {
    const user = userEvent.setup();
    let subagentFetchCount = 0;

    server.use(
      http.get('/api/conversations', () =>
        HttpResponse.json([{ id: 'conv_dog', title: 'design robotic dog' }]),
      ),
      http.get('/api/v1/shared/:conversationId/messages', () =>
        HttpResponse.json({ ...PAGE_1_NEWEST, has_more: false, next_cursor: null }),
      ),
      http.get('/api/v1/shared/:conversationId/subagents/:callId/messages', ({ params }) => {
        expect(params.callId).toBe('call_agent_cube');
        subagentFetchCount += 1;
        return HttpResponse.json(SUBAGENT_STEPS);
      }),
    );

    renderWithProviders(<App />);

    const subagentTrigger = await screen.findByRole('button', {
      name: /Build solid cube CAD/,
    });
    expect(subagentTrigger).toHaveTextContent('完成');
    expect(subagentFetchCount).toBe(0);

    // First expand fetches steps; turn off compact view to verify nested tool call too
    await user.click(screen.getByRole('button', { name: '设置' }));
    await user.click(screen.getByRole('switch', { name: /紧凑视图/ }));

    await user.click(subagentTrigger);
    expect(
      await screen.findByText('Inspecting workspace before creating CAD part.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/ls -la \/workspace/)).toBeInTheDocument();
    expect(subagentFetchCount).toBe(1);

    // Collapse and re-expand -> served from cache without refetching
    await user.click(subagentTrigger);
    expect(
      screen.queryByText('Inspecting workspace before creating CAD part.'),
    ).not.toBeInTheDocument();
    await user.click(subagentTrigger);
    expect(
      await screen.findByText('Inspecting workspace before creating CAD part.'),
    ).toBeInTheDocument();
    expect(subagentFetchCount).toBe(1);

    // Open full result in side panel
    await user.click(screen.getByRole('button', { name: /在侧边栏打开完整结果/ }));
    const panel = screen.getByRole('complementary', { name: '详情预览面板' });
    expect(panel).toBeInTheDocument();
    expect(
      within(panel).getByText('Built the solid 2000mm cube successfully.'),
    ).toBeInTheDocument();
  });

  it('loads older pages via cursor pagination in chronological order and pairs cross-page tool_use_id events', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('/api/conversations', () =>
        HttpResponse.json([{ id: 'conv_dog', title: 'design robotic dog' }]),
      ),
      http.get('/api/v1/shared/:conversationId/messages', ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor');
        if (cursor === 'cursor_older_page') {
          return HttpResponse.json(PAGE_2_OLDER);
        }
        return HttpResponse.json(PAGE_1_NEWEST);
      }),
    );

    renderWithProviders(<App />);

    expect(await screen.findByText('Latest summary message on page 1.')).toBeInTheDocument();
    const loadMoreBtn = screen.getByRole('button', { name: /加载更早记录/ });

    await user.click(loadMoreBtn);

    const earliest = await screen.findByText('Earliest user prompt on older page');
    const latest = screen.getByText('Latest summary message on page 1.');

    // Chronological order: older page appears BEFORE newer page
    expect(
      earliest.compareDocumentPosition(latest) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Cross-page question action + result + answer paired cleanly
    expect(screen.getByTestId('question-option-selected')).toHaveTextContent('Aluminum');

    // Scroll controls present
    expect(screen.getByRole('button', { name: '滚动到顶部' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '滚动到底部' })).toBeInTheDocument();
  });
});
