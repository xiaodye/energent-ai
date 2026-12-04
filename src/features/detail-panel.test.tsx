import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/server';
import { renderWithProviders } from '@/test/render';
import { App } from '@/App';

const FILES_AND_TOOLS_RESPONSE = {
  events: [
    {
      type: 'thinking',
      text: 'I should verify dimensions in millimetres first.',
      timestamp: '2026-11-09T19:24:09Z',
      message_id: 'msg_t0',
    },
    {
      type: 'tool_action',
      action: 'skill',
      text: 'Loading skill: happycad-build-product',
      tool_use_id: 'call_skill_1',
      timestamp: '2026-11-09T19:24:10Z',
      message_id: 'msg_t1',
    },
    {
      type: 'tool_result',
      action: 'skill_completed',
      text: 'Skill completed',
      tool_use_id: 'call_skill_1',
      timestamp: '2026-11-09T19:24:11Z',
      message_id: 'msg_t2',
      visualization: {
        type: 'text',
        text: 'happycad-build-product: Build a product in CAD from a request to a checked deliverable.',
      },
    },
    {
      type: 'tool_action',
      action: 'present',
      text: 'Isometric preview of the cube',
      tool_use_id: 'call_f1',
      timestamp: '2026-11-09T19:33:08Z',
      message_id: 'msg_f',
    },
    {
      type: 'tool_action',
      action: 'present',
      text: 'STEP CAD model',
      tool_use_id: 'call_f2',
      timestamp: '2026-11-09T19:33:08Z',
      message_id: 'msg_f',
    },
    {
      type: 'tool_action',
      action: 'present',
      text: 'Complete cube package',
      tool_use_id: 'call_f3',
      timestamp: '2026-11-09T19:33:08Z',
      message_id: 'msg_f',
    },
    {
      type: 'tool_result',
      action: 'present_completed',
      text: 'Present completed',
      tool_use_id: 'call_f1',
      timestamp: '2026-11-09T19:33:09Z',
      message_id: 'msg_f1',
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
      message_id: 'msg_f2',
      visualization: {
        type: 'file',
        original_path: '/home/user/cube_2000.step',
        url: 'https://cdn.dev.energent.ai/cube_2000.step',
      },
    },
    {
      type: 'tool_result',
      action: 'present_completed',
      text: 'Present completed',
      tool_use_id: 'call_f3',
      timestamp: '2026-11-09T19:33:09Z',
      message_id: 'msg_f3',
      visualization: {
        type: 'file',
        original_path: '/home/user/cube_2000_delivery.zip',
        url: 'https://cdn.dev.energent.ai/cube_2000_delivery.zip',
      },
    },
  ],
  next_cursor: null,
  newer_cursor: null,
  has_more: false,
  has_more_newer: false,
  anchor_message_id: null,
};

describe('Output Files, Tool/Thinking Cards & Multi-Tab Detail Panel (Ticket 03)', () => {
  it('opens multi-tab detail panel for images, 3D models, zip fallback, and tool results, deduplicates tabs, and closes panel when last tab closes', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/conversations', () =>
        HttpResponse.json([{ id: 'conv_box', title: 'design a 2x2x2m box' }]),
      ),
      http.get('/api/v1/shared/:conversationId/messages', () =>
        HttpResponse.json(FILES_AND_TOOLS_RESPONSE),
      ),
      http.get('https://cdn.dev.energent.ai/cube_2000.step', () =>
        new HttpResponse(null, { status: 500 }),
      ),
    );

    renderWithProviders(<App />);

    // Right panel starts closed
    expect(screen.queryByRole('complementary', { name: '详情预览面板' })).not.toBeInTheDocument();

    // Turn off compact view via settings to inspect thinking and tool call cards
    await user.click(screen.getByRole('button', { name: '设置' }));
    await user.click(screen.getByRole('switch', { name: /紧凑视图/ }));

    // Thinking card toggles open
    const thinkingBtn = await screen.findByRole('button', { name: /思考过程/ });
    expect(screen.queryByText(/verify dimensions in millimetres/)).not.toBeInTheDocument();
    await user.click(thinkingBtn);
    expect(screen.getByText(/verify dimensions in millimetres/)).toBeInTheDocument();

    // Click tool call card -> opens panel with real tool result text
    await user.click(screen.getByRole('button', { name: /Loading skill: happycad-build-product/ }));
    expect(screen.getByRole('complementary', { name: '详情预览面板' })).toBeInTheDocument();
    expect(
      screen.getByText(/Build a product in CAD from a request to a checked deliverable/),
    ).toBeInTheDocument();

    // Click PNG output file -> adds image tab
    await user.click(screen.getByRole('button', { name: '预览文件 cube_2000_isometric.png' }));
    const img = screen.getByRole('img', { name: 'cube_2000_isometric.png' });
    expect(img).toHaveAttribute('src', 'https://cdn.dev.energent.ai/cube_2000_isometric.png');

    // Click same PNG again -> deduplicates tabs (still 2 tabs, not 3)
    await user.click(screen.getByRole('button', { name: '预览文件 cube_2000_isometric.png' }));
    expect(screen.getAllByRole('tab')).toHaveLength(2);

    // Click ZIP output file -> unsupported preview placeholder + download link
    await user.click(screen.getByRole('button', { name: '预览文件 cube_2000_delivery.zip' }));
    expect(screen.getByText('暂不支持预览此文件格式')).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(3);

    // Click STEP output file -> 3D tab shell
    await user.click(screen.getByRole('button', { name: '预览文件 cube_2000.step' }));
    expect(screen.getByText('3D CAD')).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(4);

    // Close individual tab -> count decreases
    await user.click(screen.getByRole('button', { name: '关闭标签 cube_2000_delivery.zip' }));
    expect(screen.getAllByRole('tab')).toHaveLength(3);

    // Maximize and restore
    await user.click(screen.getByRole('button', { name: '最大化面板' }));
    expect(screen.getByRole('button', { name: '还原面板' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '还原面板' }));

    // Close remaining tabs -> panel auto-closes
    await user.click(screen.getByRole('button', { name: '关闭标签 cube_2000.step' }));
    await user.click(screen.getByRole('button', { name: '关闭标签 cube_2000_isometric.png' }));
    await user.click(screen.getByRole('button', { name: '关闭标签 Skill' }));
    expect(screen.queryByRole('complementary', { name: '详情预览面板' })).not.toBeInTheDocument();
  });
});
