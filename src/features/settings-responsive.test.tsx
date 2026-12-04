import { beforeEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/server';
import { renderWithProviders } from '@/test/render';
import { App } from '@/App';

const CONVERSATION_WITH_TOOLS_AND_SUBAGENT = {
  events: [
    {
      type: 'thinking',
      text: 'Main stream reasoning trace',
      timestamp: '2026-11-09T19:24:09Z',
      message_id: 'm_think',
    },
    {
      type: 'tool_action',
      action: 'skill',
      text: 'Loading skill: happycad',
      tool_use_id: 'call_skill_main',
      timestamp: '2026-11-09T19:24:10Z',
      message_id: 'm_tool',
    },
    {
      type: 'tool_result',
      action: 'skill_completed',
      text: 'Skill completed',
      tool_use_id: 'call_skill_main',
      timestamp: '2026-11-09T19:24:11Z',
      message_id: 'm_tool_res',
      visualization: { type: 'text', text: 'Skill loaded' },
    },
    {
      type: 'tool_action',
      action: 'agent',
      text: 'Launching general_purpose agent: Build cube',
      tool_use_id: 'call_agent_1',
      timestamp: '2026-11-09T19:25:00Z',
      message_id: 'm_agent',
    },
    {
      type: 'tool_result',
      action: 'agent_completed',
      text: 'Agent completed',
      tool_use_id: 'call_agent_1',
      timestamp: '2026-11-09T19:26:00Z',
      message_id: 'm_agent_res',
      visualization: { type: 'text', text: 'Cube done' },
    },
  ],
  next_cursor: null,
  newer_cursor: null,
  has_more: false,
  has_more_newer: false,
  anchor_message_id: null,
};

const SUBAGENT_STEPS_WITH_TOOL = [
  {
    type: 'assistant',
    text: 'Subagent visible thought',
    timestamp: '2026-11-09T19:25:05Z',
    message_id: 's_1',
  },
  {
    type: 'tool_action',
    action: 'command',
    text: 'Executing command: python build.py',
    tool_use_id: 's_cmd',
    timestamp: '2026-11-09T19:25:10Z',
    message_id: 's_2',
  },
  {
    type: 'tool_result',
    action: 'command_completed',
    text: 'Command completed',
    tool_use_id: 's_cmd',
    timestamp: '2026-11-09T19:25:11Z',
    message_id: 's_3',
    visualization: { type: 'text', text: 'OK' },
  },
];

describe('Settings: Compact View & Dark Mode (Ticket 06)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('hides tool and thinking cards across main stream and expanded subagents when compact view is ON, and reveals them when toggled OFF', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/conversations', () =>
        HttpResponse.json([{ id: 'conv_box', title: 'design a 2x2x2m box' }]),
      ),
      http.get('/api/v1/shared/:conversationId/messages', () =>
        HttpResponse.json(CONVERSATION_WITH_TOOLS_AND_SUBAGENT),
      ),
      http.get('/api/v1/shared/:conversationId/subagents/:callId/messages', () =>
        HttpResponse.json(SUBAGENT_STEPS_WITH_TOOL),
      ),
    );

    renderWithProviders(<App />);

    // Compact view is ON by default: subagent card visible, tool & thinking hidden
    const subagentBtn = await screen.findByRole('button', { name: /Build cube/ });
    expect(screen.queryByRole('button', { name: /思考过程/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Loading skill: happycad/)).not.toBeInTheDocument();

    // Expand subagent: assistant step visible, nested tool hidden while compact view is ON
    await user.click(subagentBtn);
    expect(await screen.findByText('Subagent visible thought')).toBeInTheDocument();
    expect(screen.queryByText(/python build\.py/)).not.toBeInTheDocument();

    // Open settings and toggle compact view OFF
    await user.click(screen.getByRole('button', { name: '设置' }));
    const compactSwitch = screen.getByRole('switch', { name: /紧凑视图/ });
    expect(compactSwitch).toHaveAttribute('aria-checked', 'true');
    await user.click(compactSwitch);
    expect(compactSwitch).toHaveAttribute('aria-checked', 'false');

    // Both main stream and expanded subagent tools/thinking appear
    expect(screen.getByRole('button', { name: /思考过程/ })).toBeInTheDocument();
    expect(screen.getByText(/Loading skill: happycad/)).toBeInTheDocument();
    expect(screen.getByText(/python build\.py/)).toBeInTheDocument();
  });

  it('toggles dark mode, applies dark class to documentElement, and persists preference in localStorage', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/conversations', () =>
        HttpResponse.json([{ id: 'conv_box', title: 'design a 2x2x2m box' }]),
      ),
      http.get('/api/v1/shared/:conversationId/messages', () =>
        HttpResponse.json(CONVERSATION_WITH_TOOLS_AND_SUBAGENT),
      ),
    );

    renderWithProviders(<App />);
    await screen.findByRole('heading', { name: 'design a 2x2x2m box' });

    expect(document.documentElement.classList.contains('dark')).toBe(false);

    await user.click(screen.getByRole('button', { name: '设置' }));
    const darkSwitch = screen.getByRole('switch', { name: /深色模式/ });
    expect(darkSwitch).toHaveAttribute('aria-checked', 'false');

    await user.click(darkSwitch);
    expect(darkSwitch).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('energent_theme')).toBe('dark');
  });
});
