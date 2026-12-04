import { memo } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import type { EventVisualization } from '@/types/api';
import type { ToolExecutionStatus } from '@/types/timeline';
import { buildToolDetailTab } from '@/lib/file-utils';
import { useWorkbenchStore } from '@/store/workbench-store';

export interface ToolCallCardProps {
  toolUseId: string;
  label: string;
  summary: string;
  status: ToolExecutionStatus;
  visualization: EventVisualization | null;
}

export const ToolCallCard = memo(function ToolCallCard({
  toolUseId,
  label,
  summary,
  status,
  visualization,
}: ToolCallCardProps) {
  const openTab = useWorkbenchStore((state) => state.openTab);

  return (
    <button
      type="button"
      onClick={() =>
        openTab(
          buildToolDetailTab({
            toolUseId,
            label,
            summary,
            visualization,
          }),
        )
      }
      className="group block w-full cursor-pointer rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/20 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700/70 dark:hover:bg-slate-800/70"
    >
      <div className="flex items-center gap-2">
        {status === 'completed' ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
        ) : status === 'failed' ? (
          <XCircle className="h-4 w-4 shrink-0 text-red-500" />
        ) : (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-500" />
        )}
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
          {label}
        </span>
        <span className="ml-auto text-[11px] text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 dark:text-slate-500">
          查看详情 →
        </span>
      </div>
      {summary && (
        <p className="mt-1.5 line-clamp-2 border-l-2 border-slate-200 pl-2.5 font-mono text-[11.5px] leading-relaxed text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {summary}
        </p>
      )}
    </button>
  );
});
