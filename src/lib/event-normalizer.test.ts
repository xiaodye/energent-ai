import { describe, expect, it } from 'vitest';
import { formatTokenCount, normalizeEvents } from '@/lib/event-normalizer';
import type { RawEvent } from '@/types/api';

describe('normalizeEvents', () => {
  it('strips <system_instruction> tags from user messages', () => {
    const events: RawEvent[] = [
      {
        type: 'user',
        text: 'design a 2x2x2m box\n\n<system_instruction type="check_level">Use --check quick.</system_instruction>',
        timestamp: '2026-11-09T19:23:19Z',
        message_id: 'msg_1',
        message_role: 'user',
      },
    ];

    const result = normalizeEvents(events);
    expect(result.items).toEqual([
      {
        kind: 'user_message',
        id: 'msg_1-0',
        text: 'design a 2x2x2m box',
        timestamp: '2026-11-09T19:23:19Z',
      },
    ]);
  });

  it('pairs question tool_action/tool_result with follow-up <question_answers> and suppresses raw XML user bubble', () => {
    const events: RawEvent[] = [
      {
        type: 'tool_action',
        action: 'question',
        text: 'Asking about: Box Type',
        tool_use_id: 'call_q1',
        timestamp: '2026-11-09T19:24:15Z',
        message_id: 'msg_2',
      },
      {
        type: 'tool_result',
        action: 'question_completed',
        text: 'Question completed',
        tool_use_id: 'call_q1',
        timestamp: '2026-11-09T19:24:16Z',
        message_id: 'msg_3',
        visualization: {
          type: 'question',
          questions: [
            {
              header: 'Box Type',
              question: 'What kind of 2 × 2 × 2 m box should I model?',
              multi_select: false,
              options: [
                { label: 'Solid cube', description: 'A solid block.' },
                { label: 'Open-top box', description: 'Hollow open top.' },
              ],
            },
          ],
        },
      },
      {
        type: 'user',
        text: `<question_answers tool_use_id="call_q1">
  <qa index="0">
    <question>What kind of 2 × 2 × 2 m box should I model?</question>
    <answer>Solid cube</answer>
  </qa>
</question_answers>

<system_instruction type="check_level">quick</system_instruction>`,
        timestamp: '2026-11-09T19:24:23Z',
        message_id: 'msg_4',
      },
    ];

    const result = normalizeEvents(events);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      kind: 'question_card',
      toolUseId: 'call_q1',
      status: 'completed',
      answers: { 0: 'Solid cube' },
    });
  });

  it('normalizes plan cards and preserves completion flag', () => {
    const events: RawEvent[] = [
      {
        type: 'tool_action',
        action: 'todo',
        text: 'Updating task list',
        tool_use_id: 'call_plan_1',
        timestamp: '2026-11-09T19:25:26Z',
        message_id: 'msg_5',
      },
      {
        type: 'tool_result',
        action: 'todo_completed',
        text: 'Todo completed',
        tool_use_id: 'call_plan_1',
        timestamp: '2026-11-09T19:25:27Z',
        message_id: 'msg_6',
        visualization: {
          type: 'plan',
          plan: [
            { id: '1', content: 'Create CAD model', status: 'completed' },
            { id: '2', content: 'Render preview', status: 'in_progress' },
            { id: '3', content: 'Package files', status: 'pending' },
          ],
          all_completed: false,
        },
      },
    ];

    const result = normalizeEvents(events);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      kind: 'plan_card',
      toolUseId: 'call_plan_1',
      allCompleted: false,
    });
  });

  it('groups consecutive present file results into one file_group and parses subagent status', () => {
    const events: RawEvent[] = [
      {
        type: 'tool_action',
        action: 'agent',
        text: 'Launching general_purpose agent: Build solid cube CAD',
        tool_use_id: 'call_agent_1',
        timestamp: '2026-11-09T19:25:36Z',
        message_id: 'msg_7',
      },
      {
        type: 'tool_result',
        action: 'agent_failed',
        text: 'Agent failed',
        tool_use_id: 'call_agent_1',
        timestamp: '2026-11-09T19:26:00Z',
        message_id: 'msg_8',
        visualization: { type: 'text', text: 'Timeout occurred' },
      },
      {
        type: 'tool_action',
        action: 'present',
        text: 'Isometric preview',
        tool_use_id: 'call_f1',
        timestamp: '2026-11-09T19:33:08Z',
        message_id: 'msg_9',
      },
      {
        type: 'tool_action',
        action: 'present',
        text: 'STEP CAD model',
        tool_use_id: 'call_f2',
        timestamp: '2026-11-09T19:33:08Z',
        message_id: 'msg_9',
      },
      {
        type: 'tool_result',
        action: 'present_completed',
        text: 'Present completed',
        tool_use_id: 'call_f1',
        timestamp: '2026-11-09T19:33:09Z',
        message_id: 'msg_10',
        visualization: {
          type: 'file',
          original_path: '/home/user/cube_2000_isometric.png',
          url: 'https://cdn.dev.energent.ai/cube_2000_isometric.png',
        },
      },
      {
        type: 'tool_result',
        action: 'present_completed',
        text: 'Present completed',
        tool_use_id: 'call_f2',
        timestamp: '2026-11-09T19:33:09Z',
        message_id: 'msg_11',
        visualization: {
          type: 'file',
          original_path: '/home/user/cube_2000.step',
          url: 'https://cdn.dev.energent.ai/cube_2000.step',
        },
      },
    ];

    const result = normalizeEvents(events);
    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toMatchObject({
      kind: 'subagent_card',
      callId: 'call_agent_1',
      name: 'Build solid cube CAD',
      status: 'failed',
      resultText: 'Timeout occurred',
    });
    expect(result.items[1]).toMatchObject({
      kind: 'file_group',
    });
    if (result.items[1]?.kind === 'file_group') {
      expect(result.items[1].files.map((f) => f.fileName)).toEqual([
        'cube_2000_isometric.png',
        'cube_2000.step',
      ]);
    }
  });

  it('silently ignores unknown types/actions and extracts the latest context_usage', () => {
    const events: RawEvent[] = [
      {
        type: 'compacting',
        text: 'Compacting context...',
        timestamp: '2026-11-09T19:00:00Z',
        message_id: 'm1',
      },
      {
        type: 'brand_new_event_type',
        text: 'Should be ignored',
        timestamp: '2026-11-09T19:00:01Z',
        message_id: 'm2',
      },
      {
        type: 'tool_action',
        action: 'mystery_action_v99',
        text: 'Unknown tool',
        tool_use_id: 'call_unknown',
        timestamp: '2026-11-09T19:00:02Z',
        message_id: 'm3',
      },
      {
        type: 'tool_result',
        action: 'mystery_action_v99_completed',
        text: 'Unknown completed',
        tool_use_id: 'call_unknown',
        visualization: { type: 'text', text: 'Should also be ignored' },
        timestamp: '2026-11-09T19:00:02Z',
        message_id: 'm3b',
      },
      {
        type: 'context_usage',
        data: { total_context_tokens: 12000, max_context_tokens: 500000 },
        timestamp: '2026-11-09T19:00:03Z',
        message_id: 'm4',
      },
      {
        type: 'context_usage',
        data: { total_context_tokens: 29010, max_context_tokens: 500000 },
        timestamp: '2026-11-09T19:00:04Z',
        message_id: 'm5',
      },
    ];

    const result = normalizeEvents(events);
    expect(result.items).toEqual([]);
    expect(result.latestContextUsage).toEqual({
      total_context_tokens: 29010,
      max_context_tokens: 500000,
    });
    expect(formatTokenCount(29010)).toBe('29.0k');
    expect(formatTokenCount(500000)).toBe('500k');
  });
});
