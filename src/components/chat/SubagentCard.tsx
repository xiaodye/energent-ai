import { memo, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type { ToolExecutionStatus } from '@/types/timeline';
import { fetchSubagentSteps } from '@/api/client';
import { normalizeEvents } from '@/lib/event-normalizer';
import { buildSubagentResultTab } from '@/lib/file-utils';
import { useWorkbenchStore } from '@/store/workbench-store';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';
import { MarkdownContent } from './MarkdownContent';
import { PlanCard } from './PlanCard';
import { ThinkingCard } from './ThinkingCard';
import { ToolCallCard } from './ToolCallCard';
import { OutputFileGrid } from './OutputFileGrid';

export interface SubagentCardProps {
  conversationId: string;
  callId: string;
  name: string;
  status: ToolExecutionStatus;
  resultText: string | null;
}

function StatusBadge({ status }: { status: ToolExecutionStatus }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
        <CheckCircle2 className="h-3 w-3" />
        完成
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-950/60 dark:text-red-400">
        <XCircle className="h-3 w-3" />
        失败
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
      <Loader2 className="h-3 w-3 animate-spin" />
      运行中
    </span>
  );
}

export const SubagentCard = memo(function SubagentCard({
  conversationId,
  callId,
  name,
  status,
  resultText,
}: SubagentCardProps) {
  const [open, setOpen] = useState(false);
  const openTab = useWorkbenchStore((state) => state.openTab);
  const compactView = useWorkbenchStore((state) => state.compactView);

  const stepsQuery = useQuery({
    queryKey: ['subagent-steps', conversationId, callId],
    queryFn: ({ signal }) => fetchSubagentSteps(conversationId, callId, signal),
    enabled: open && Boolean(conversationId) && Boolean(callId),
    staleTime: Infinity,
  });

  const normalizedSteps = useMemo(() => {
    const steps = normalizeEvents(stepsQuery.data ?? []).items;
    return compactView
      ? steps.filter(
          (step) => step.kind !== 'tool_card' && step.kind !== 'thinking_card',
        )
      : steps;
  }, [stepsQuery.data, compactView]);

  const dotColor =
    status === 'completed'
      ? 'bg-emerald-500'
      : status === 'failed'
        ? 'bg-red-500'
        : 'bg-blue-500 animate-pulse';

  const fullResultContent =
    resultText ??
    normalizedSteps
      .filter((item) => item.kind === 'assistant_message')
      .map((item) => item.text)
      .join('\n\n');

  return (
    <section
      aria-label={`子智能体 ${name}`}
      className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900"
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/60"
      >
        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
          <Bot className="h-4 w-4" />
          <span
            className={cn(
              'absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900',
              dotColor,
            )}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
            {name}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              智能体
            </span>
            <StatusBadge status={status} />
          </div>
        </div>

        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        )}
      </button>

      {open && (
        <div className="space-y-3 border-t border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          {stepsQuery.isLoading ? (
            <div className="space-y-2.5" aria-label="正在加载子智能体步骤">
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-10 w-5/6 rounded-xl" />
            </div>
          ) : stepsQuery.isError ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              <div className="flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>加载子智能体步骤失败</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void stepsQuery.refetch();
                }}
              >
                <RefreshCw className="h-3 w-3" />
                重试
              </Button>
            </div>
          ) : normalizedSteps.length === 0 ? (
            <p className="py-2 text-center text-xs text-slate-400 dark:text-slate-500">
              暂无详细执行步骤
            </p>
          ) : (
            <div className="space-y-2.5">
              {normalizedSteps.map((step) => {
                switch (step.kind) {
                  case 'assistant_message':
                    return (
                      <div
                        key={step.id}
                        className="rounded-xl border border-slate-200/80 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <MarkdownContent content={step.text} />
                      </div>
                    );
                  case 'plan_card':
                    return (
                      <PlanCard
                        key={step.id}
                        steps={step.steps}
                        allCompleted={step.allCompleted}
                        defaultOpen={false}
                      />
                    );
                  case 'tool_card':
                    return (
                      <ToolCallCard
                        key={step.id}
                        toolUseId={step.toolUseId}
                        label={step.label}
                        summary={step.summary}
                        status={step.status}
                        visualization={step.visualization}
                      />
                    );
                  case 'thinking_card':
                    return <ThinkingCard key={step.id} text={step.text} />;
                  case 'file_group':
                    return <OutputFileGrid key={step.id} files={step.files} />;
                  default:
                    return null;
                }
              })}
            </div>
          )}

          {resultText && (
            <div className="rounded-xl border border-emerald-200/70 bg-white px-4 py-3 dark:border-emerald-900/50 dark:bg-slate-900">
              <div className="mb-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                执行总结
              </div>
              <MarkdownContent content={resultText} />
            </div>
          )}

          {fullResultContent && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() =>
                  openTab(
                    buildSubagentResultTab({
                      callId,
                      name,
                      resultText: fullResultContent,
                    }),
                  )
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60"
              >
                <span>在侧边栏打开完整结果</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
});
