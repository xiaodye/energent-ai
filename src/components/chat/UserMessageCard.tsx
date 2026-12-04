import { memo } from 'react';
import { formatEventTime } from '@/lib/event-normalizer';
import { CopyButton } from './CopyButton';

export interface UserMessageCardProps {
  text: string;
  timestamp: string;
}

export const UserMessageCard = memo(function UserMessageCard({
  text,
  timestamp,
}: UserMessageCardProps) {
  const formattedTime = formatEventTime(timestamp);

  return (
    <div className="group flex flex-col items-end gap-1">
      <div className="flex max-w-[82%] items-start gap-1.5">
        <CopyButton
          text={text}
          label="复制消息"
          className="mt-1 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
        />
        <div className="rounded-2xl rounded-tr-sm border border-blue-100 bg-blue-50/90 px-4 py-2.5 text-sm leading-relaxed text-slate-800 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-slate-100">
          <p className="whitespace-pre-wrap">{text}</p>
        </div>
      </div>
      {formattedTime && (
        <span className="pr-1 text-[11px] text-slate-400 dark:text-slate-500">
          {formattedTime}
        </span>
      )}
    </div>
  );
});
