import { AlertCircle, PanelLeftOpen, RefreshCw } from 'lucide-react';
import type { RawEvent } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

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
  const visibleMessages = events.filter(
    (event) =>
      (event.type === 'user' || event.type === 'assistant') &&
      typeof event.text === 'string' &&
      event.text.trim().length > 0,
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
          ) : visibleMessages.length === 0 ? (
            <div className="py-20 text-center text-sm text-slate-400 dark:text-slate-500">
              当前对话暂无消息记录
            </div>
          ) : (
            visibleMessages.map((event, index) =>
              event.type === 'user' ? (
                <div
                  key={`${event.message_id}-${index}`}
                  className="flex justify-end"
                >
                  <div className="max-w-[80%] rounded-2xl rounded-tr-sm border border-blue-100 bg-blue-50/90 px-4 py-2.5 text-sm leading-relaxed text-slate-800 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-slate-100">
                    <p className="whitespace-pre-wrap">{event.text?.trim()}</p>
                  </div>
                </div>
              ) : (
                <article
                  key={`${event.message_id}-${index}`}
                  className="rounded-2xl border border-slate-200/90 bg-white px-5 py-4 text-sm leading-relaxed text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                >
                  <p className="whitespace-pre-wrap">{event.text?.trim()}</p>
                </article>
              ),
            )
          )}
        </div>
      </div>
    </main>
  );
}
