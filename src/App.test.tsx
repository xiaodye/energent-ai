import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, delay } from 'msw';
import { server } from '@/test/server';
import { renderWithProviders } from '@/test/render';
import { App } from '@/App';

const MOCK_CONVERSATIONS = [
  { id: 'conv_box', title: 'design a 2x2x2m box' },
  { id: 'conv_lego', title: 'rebuild LEGO set #40697 pumpkin' },
  { id: 'conv_dog', title: 'design robotic dog' },
];

const BOX_MESSAGES = {
  events: [
    {
      type: 'user',
      text: 'design a 2x2x2m box',
      timestamp: '2026-11-09T19:23:19.000Z',
      message_id: 'msg_1',
      message_role: 'user',
    },
    {
      type: 'assistant',
      text: 'I will build a 2x2x2m solid cube for you.',
      timestamp: '2026-11-09T19:24:11.000Z',
      message_id: 'msg_2',
      message_role: 'assistant',
    },
  ],
  next_cursor: null,
  newer_cursor: null,
  has_more: false,
  has_more_newer: false,
  anchor_message_id: null,
};

const LEGO_MESSAGES = {
  events: [
    {
      type: 'user',
      text: 'rebuild LEGO pumpkin',
      timestamp: '2026-11-10T10:00:00.000Z',
      message_id: 'msg_lego_1',
      message_role: 'user',
    },
    {
      type: 'assistant',
      text: 'Starting LEGO set #40697 pumpkin assembly.',
      timestamp: '2026-11-10T10:00:05.000Z',
      message_id: 'msg_lego_2',
      message_role: 'assistant',
    },
  ],
  next_cursor: null,
  newer_cursor: null,
  has_more: false,
  has_more_newer: false,
  anchor_message_id: null,
};

function setupDefaultHandlers() {
  server.use(
    http.get('/api/conversations', () => HttpResponse.json(MOCK_CONVERSATIONS)),
    http.get('/api/v1/shared/:conversationId/messages', ({ params }) => {
      if (params.conversationId === 'conv_lego') {
        return HttpResponse.json(LEGO_MESSAGES);
      }
      return HttpResponse.json(BOX_MESSAGES);
    }),
  );
}

describe('Task Workbench (Ticket 01)', () => {
  it('loads conversation list, auto-selects the first conversation, and renders its messages', async () => {
    setupDefaultHandlers();
    renderWithProviders(<App />);

    expect(await screen.findByRole('heading', { name: 'design a 2x2x2m box' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /rebuild LEGO set #40697 pumpkin/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /design robotic dog/i })).toBeInTheDocument();

    expect(await screen.findByText('I will build a 2x2x2m solid cube for you.')).toBeInTheDocument();
  });

  it('filters conversations in real time and shows empty hint when nothing matches', async () => {
    setupDefaultHandlers();
    const user = userEvent.setup();
    renderWithProviders(<App />);

    await screen.findByRole('heading', { name: 'design a 2x2x2m box' });

    const searchInput = screen.getByPlaceholderText('搜索对话...');
    await user.type(searchInput, 'LEGO');

    expect(screen.getByRole('button', { name: /rebuild LEGO set #40697 pumpkin/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /design robotic dog/i })).not.toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, '不存在的任务');
    expect(screen.getByText('未找到匹配的对话')).toBeInTheDocument();
  });

  it('switches conversation when clicked and ignores stale delayed responses from earlier clicks', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/conversations', () => HttpResponse.json(MOCK_CONVERSATIONS)),
      http.get('/api/v1/shared/:conversationId/messages', async ({ params }) => {
        if (params.conversationId === 'conv_box') {
          return HttpResponse.json(BOX_MESSAGES);
        }
        if (params.conversationId === 'conv_dog') {
          await delay(200);
          return HttpResponse.json({
            ...BOX_MESSAGES,
            events: [
              {
                type: 'assistant',
                text: 'Stale robotic dog response',
                timestamp: '2026-11-10T11:00:00.000Z',
                message_id: 'msg_dog_1',
                message_role: 'assistant',
              },
            ],
          });
        }
        return HttpResponse.json(LEGO_MESSAGES);
      }),
    );

    renderWithProviders(<App />);
    await screen.findByText('I will build a 2x2x2m solid cube for you.');

    await user.click(screen.getByRole('button', { name: /design robotic dog/i }));
    await user.click(screen.getByRole('button', { name: /rebuild LEGO set #40697 pumpkin/i }));

    expect(await screen.findByText('Starting LEGO set #40697 pumpkin assembly.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'rebuild LEGO set #40697 pumpkin' })).toBeInTheDocument();

    await waitFor(
      () => {
        expect(screen.queryByText('Stale robotic dog response')).not.toBeInTheDocument();
      },
      { timeout: 500 },
    );
  });

  it('shows Chinese error banner and recovers when clicking retry', async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    server.use(
      http.get('/api/conversations', () => {
        if (shouldFail) {
          return HttpResponse.json({ message: 'Server error' }, { status: 500 });
        }
        return HttpResponse.json(MOCK_CONVERSATIONS);
      }),
      http.get('/api/v1/shared/:conversationId/messages', () => HttpResponse.json(BOX_MESSAGES)),
    );

    renderWithProviders(<App />);

    expect(await screen.findByText('加载对话列表失败')).toBeInTheDocument();

    shouldFail = false;
    await user.click(screen.getByRole('button', { name: '重试' }));

    expect(await screen.findByRole('heading', { name: 'design a 2x2x2m box' })).toBeInTheDocument();
  });

  it('collapses and expands the left sidebar', async () => {
    setupDefaultHandlers();
    const user = userEvent.setup();
    renderWithProviders(<App />);

    await screen.findByRole('heading', { name: 'design a 2x2x2m box' });

    await user.click(screen.getByRole('button', { name: '收起侧边栏' }));
    expect(screen.queryByPlaceholderText('搜索对话...')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '展开侧边栏' }));
    expect(screen.getByPlaceholderText('搜索对话...')).toBeInTheDocument();
  });
});
