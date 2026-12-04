import { useMemo } from 'react';
import { AlertCircle, Cpu, PanelLeftOpen, RefreshCw } from 'lucide-react';
import type { RawEvent } from '@/types/api';
import { formatTokenCount, normalizeEvents } from '@/lib/event-normalizer';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { UserMessageCard } from './UserMessageCard';
import { AssistantMessageCard } from './AssistantMessageCard';
import { QuestionCard } from './QuestionCard';
import { PlanCard } from './PlanCard';
import { ThinkingCard } from './ThinkingCard';
import { ToolCallCard } from './ToolCallCard';
import { OutputFileGrid } from './OutputFileGrid';

export interface ChatStreamProps {
  title: string | null;
  events: RawEvent[];
  isLoading: boolean;
  isError: boolean;
  sidebarCollapsed: boolean;
  onExpandSidebar: () => void;
  onRetry: () => void;
}

export function ChatStream({
  title,
  events,
  isLoading,
  isError,
  sidebarCollapsed,
  onExpandSidebar,
  onRetry,
}: ChatStreamProps) {
  const { items, latestContextUsage } = useMemo(
    () => normalizeEvents(events),
    [events],
  );

  const renderableItems = items.filter(
    (item) =>
      item.kind === 'user_message' ||
      item.kind === 'assistant_message' ||
      item.kind === 'question_card' ||
      item.kind === 'plan_card' ||
      item.kind === 'thinking_card' ||
      item.kind === 'tool_card' ||
      item.kind === 'file_group',
  );

  return (
    <main className="chat-dot-bg flex min-w-0 flex-1 flex-col bg-slate-50/40 dark:bg-slate-950">
      <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-950/90">
        <div className="flex min-w-0 items-center gap-2.5">
          {sidebarCollapsed && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="展开侧边栏"
              title="展开侧边栏"
              onClick={onExpandSidebar}
            >
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
          )}
          <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {title ?? 'Energent.ai 任务工作台'}
          </h1>
        </div>

        {latestContextUsage && (
          <div
            title={`上下文用量：${latestContextUsage.total_context_tokens.toLocaleString()} / ${latestContextUsage.max_context_tokens.toLocaleString()} tokens`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <Cpu className="h-3 w-3 text-slate-400" />
            <span>
              {formatTokenCount(latestContextUsage.total_context_tokens)} /{' '}
              {formatTokenCount(latestContextUsage.max_context_tokens)}
            </span>
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-4">
          {isLoading ? (
            <div className="space-y-4" aria-label="正在加载聊天记录">
              <div className="flex justify-end">
                <Skeleton className="h-12 w-56 rounded-2xl" />
              </div>
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
            </div>
          ) : isError ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xs dark:border-red-900/60 dark:bg-slate-900"
            >
              <AlertCircle className="mx-auto mb-2 h-6 w-6 text-red-500" />
              <p className="mb-3 text-sm font-medium text-slate-800 dark:text-slate-100">
                加载聊天记录失败
              </p>
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw className="h-3.5 w-3.5" />
                重试
              </Button>
            </div>
          ) : !title ? (
            <div className="py-20 text-center text-sm text-slate-400 dark:text-slate-500">
              请从左侧选择一个任务对话
            </div>
          ) : renderableItems.length === 0 ? (
            <div className="py-20 text-center text-sm text-slate-400 dark:text-slate-500">
              当前对话暂无消息记录
            </div>
          ) : (
            renderableItems.map((item) => {
              switch (item.kind) {
                case 'user_message':
                  return (
                    <UserMessageCard
                      key={item.id}
                      text={item.text}
                      timestamp={item.timestamp}
                    />
                  );
                case 'assistant_message':
                  return (
                    <AssistantMessageCard
                      key={item.id}
                      text={item.text}
                      timestamp={item.timestamp}
                    />
                  );
                case 'question_card':
                  return (
                    <QuestionCard
                      key={item.id}
                      questions={item.questions}
                      answers={item.answers}
                      timestamp={item.timestamp}
                    />
                  );
                case 'plan_card':
                  return (
                    <PlanCard
                      key={item.id}
                      steps={item.steps}
                      allCompleted={item.allCompleted}
                    />
                  );
                case 'thinking_card':
                  return <ThinkingCard key={item.id} text={item.text} />;
                case 'tool_card':
                  return (
                    <ToolCallCard
                      key={item.id}
                      toolUseId={item.toolUseId}
                      label={item.label}
                      summary={item.summary}
                      status={item.status}
                      visualization={item.visualization}
                    />
                  );
                case 'file_group':
                  return <OutputFileGrid key={item.id} files={item.files} />;
              }
            })
          )}
        </div>
      </div>
    </main>
  );
}
