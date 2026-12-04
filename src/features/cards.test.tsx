import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/server';
import { renderWithProviders } from '@/test/render';
import { App } from '@/App';

const RICH_CONVERSATION_RESPONSE = {
  events: [
    {
      type: 'user',
      text: 'design a 2x2x2m box\n\n<system_instruction type="check_level">Use --check quick.</system_instruction>',
      timestamp: '2026-11-09T19:23:19Z',
      message_id: 'msg_u1',
      message_role: 'user',
    },
    {
      type: 'assistant',
      text: '## Cube Summary\n\n- Built `cube_2000.step`\n- **Quick checks passed**\n\n| Axis | Size |\n| --- | --- |\n| X | 2000 mm |',
      timestamp: '2026-11-09T19:24:11Z',
      message_id: 'msg_a1',
      message_role: 'assistant',
    },
    {
      type: 'tool_action',
      action: 'question',
      text: 'Asking about: Box Type',
      tool_use_id: 'call_q1',
      timestamp: '2026-11-09T19:24:15Z',
      message_id: 'msg_q1',
    },
    {
      type: 'tool_result',
      action: 'question_completed',
      text: 'Question completed',
      tool_use_id: 'call_q1',
      timestamp: '2026-11-09T19:24:16Z',
      message_id: 'msg_q2',
      visualization: {
        type: 'question',
        questions: [
          {
            header: 'Box Type',
            question: 'What kind of 2 × 2 × 2 m box should I model?',
            multi_select: false,
            options: [
              { label: 'Solid cube', description: 'A solid block, with no internal cavity.' },
              { label: 'Open-top box', description: 'A hollow box with four walls.' },
            ],
          },
        ],
      },
    },
    {
      type: 'user',
      text: '<question_answers tool_use_id="call_q1"><qa index="0"><question>What kind of 2 × 2 × 2 m box should I model?</question><answer>Solid cube</answer></qa></question_answers>',
      timestamp: '2026-11-09T19:24:23Z',
      message_id: 'msg_u2',
    },
    {
      type: 'tool_action',
      action: 'todo',
      text: 'Updating task list',
      tool_use_id: 'call_plan_done',
      timestamp: '2026-11-09T19:33:11Z',
      message_id: 'msg_p1',
    },
    {
      type: 'tool_result',
      action: 'todo_completed',
      text: 'Todo completed',
      tool_use_id: 'call_plan_done',
      timestamp: '2026-11-09T19:33:12Z',
      message_id: 'msg_p2',
      visualization: {
        type: 'plan',
        plan: [
          { id: '1', content: 'Record cube requirements', status: 'completed' },
          { id: '2', content: 'Create preview', status: 'completed' },
          { id: '3', content: 'Package deliverables', status: 'completed' },
        ],
        all_completed: true,
      },
    },
    {
      type: 'context_usage',
      data: { total_context_tokens: 29010, max_context_tokens: 500000 },
      timestamp: '2026-11-09T19:33:17Z',
      message_id: 'msg_ctx',
    },
  ],
  next_cursor: null,
  newer_cursor: null,
  has_more: false,
  has_more_newer: false,
  anchor_message_id: null,
};

describe('Rich Messages, Question Cards, Plan Cards & Context Usage (Ticket 02)', () => {
  it('renders cleaned user message, rich Markdown, highlighted question card, collapsible plan card, and token badge', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/conversations', () =>
        HttpResponse.json([{ id: 'conv_box', title: 'design a 2x2x2m box' }]),
      ),
      http.get('/api/v1/shared/:conversationId/messages', () =>
        HttpResponse.json(RICH_CONVERSATION_RESPONSE),
      ),
    );

    renderWithProviders(<App />);

    // Clean user message without <system_instruction> or <question_answers>
    expect(await screen.findByText('Cube Summary')).toBeInTheDocument();
    expect(screen.queryByText(/system_instruction/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/question_answers/i)).not.toBeInTheDocument();

    // Rich Markdown GFM table & code rendered
    expect(screen.getByText('cube_2000.step')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('2000 mm')).toBeInTheDocument();

    // Question card with highlighted selected answer
    expect(screen.getByText('Box Type')).toBeInTheDocument();
    expect(
      screen.getByText('What kind of 2 × 2 × 2 m box should I model?'),
    ).toBeInTheDocument();
    const selectedOption = screen.getByTestId('question-option-selected');
    expect(selectedOption).toHaveTextContent('Solid cube');

    // Plan card & completion progress bar + collapse toggle
    expect(screen.getByText('计划更新')).toBeInTheDocument();
    expect(screen.getAllByText('3/3')).toHaveLength(2);
    expect(screen.getByText('计划执行进度')).toBeInTheDocument();
    expect(screen.getByText('Record cube requirements')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /计划更新/ }));
    expect(screen.queryByText('Record cube requirements')).not.toBeInTheDocument();

    // Top-bar context usage badge
    expect(screen.getByText(/29\.0k \/ 500k/)).toBeInTheDocument();
  });
});
