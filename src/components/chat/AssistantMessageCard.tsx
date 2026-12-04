import { memo } from 'react';
import { formatEventTime } from '@/lib/event-normalizer';
import { CopyButton } from './CopyButton';
import { MarkdownContent } from './MarkdownContent';

export interface AssistantMessageCardProps {
  text: string;
  timestamp: string;
}

export const AssistantMessageCard = memo(function AssistantMessageCard({
  text,
  timestamp,
}: AssistantMessageCardProps) {
  const formattedTime = formatEventTime(timestamp);

  return (
    <article className="group rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900">
      <MarkdownContent content={text} />
      <div className="mt-2.5 flex items-center justify-between border-t border-slate-100/90 pt-2 dark:border-slate-800/80">
        <CopyButton text={text} label="复制回复" />
        {formattedTime && (
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            {formattedTime}
          </span>
        )}
      </div>
    </article>
  );
});
