import { memo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
} from 'lucide-react';
import type { PlanStep } from '@/types/api';
import { cn } from '@/lib/cn';

export interface PlanCardProps {
  steps: PlanStep[];
  allCompleted: boolean;
  defaultOpen?: boolean;
}

export const PlanCard = memo(function PlanCard({
  steps,
  allCompleted,
  defaultOpen = true,
}: PlanCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const completedCount = steps.filter(
    (step) => step.status === 'completed',
  ).length;
  const totalCount = steps.length;
  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-2">
      <section
        aria-label="计划更新"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.02)] dark:border-slate-800 dark:bg-slate-900"
      >
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/60"
        >
          <div className="flex items-center gap-2">
            {open ? (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronRight className="h-4 w-4 text-slate-400" />
            )}
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              计划更新
            </span>
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                allCompleted ? 'bg-emerald-500' : 'bg-blue-500',
              )}
            />
          </div>
          <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
            {completedCount}/{totalCount}
          </span>
        </button>

        {open && (
          <ol className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800/80 dark:border-slate-800">
            {steps.map((step, idx) => {
              const isDone = step.status === 'completed';
              const isRunning = step.status === 'in_progress';
              return (
                <li
                  key={step.id || idx}
                  className="flex items-start gap-2.5 px-4 py-2.5 text-xs"
                >
                  {isDone ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  ) : isRunning ? (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                  )}
                  <span
                    className={cn(
                      'flex-1 leading-relaxed',
                      isDone
                        ? 'text-slate-400 line-through dark:text-slate-500'
                        : 'text-slate-700 dark:text-slate-200',
                    )}
                  >
                    {step.content}
                  </span>
                  {step.priority && (
                    <span
                      className={cn(
                        'shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium',
                        step.priority === 'high'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                          : step.priority === 'medium'
                            ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            : 'bg-slate-50 text-slate-400 dark:bg-slate-900 dark:text-slate-500',
                      )}
                    >
                      {step.priority === 'high'
                        ? '高'
                        : step.priority === 'medium'
                          ? '中'
                          : step.priority === 'low'
                            ? '低'
                            : step.priority}
                    </span>
                  )}
                  <span className="shrink-0 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                    {idx + 1}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {allCompleted && totalCount > 0 && (
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-4 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-emerald-800 dark:text-emerald-300">
              计划执行进度
            </span>
            <span className="font-mono font-medium text-emerald-700 dark:text-emerald-400">
              {completedCount}/{totalCount}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-emerald-950">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
});
