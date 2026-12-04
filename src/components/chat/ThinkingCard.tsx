import { memo, useState } from 'react';
import { Brain, ChevronDown, ChevronRight } from 'lucide-react';

export interface ThinkingCardProps {
  text: string;
}

export const ThinkingCard = memo(function ThinkingCard({
  text,
}: ThinkingCardProps) {
  const [open, setOpen] = useState(false);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-left text-xs text-slate-600 transition-colors hover:bg-slate-100/70 dark:text-slate-300 dark:hover:bg-slate-800/60"
      >
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        )}
        <Brain className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
        <span className="font-medium">思考过程</span>
      </button>
      {open && (
        <div className="border-t border-slate-200/70 px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap text-slate-600 dark:border-slate-800 dark:text-slate-300">
          {text}
        </div>
      )}
    </section>
  );
});
