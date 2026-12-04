import { memo } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import type { QuestionItem } from '@/types/api';
import { formatEventTime } from '@/lib/event-normalizer';
import { cn } from '@/lib/cn';

export interface QuestionCardProps {
  questions: QuestionItem[];
  answers: Record<number, string>;
  timestamp: string;
}

export const QuestionCard = memo(function QuestionCard({
  questions,
  answers,
  timestamp,
}: QuestionCardProps) {
  const formattedTime = formatEventTime(timestamp);

  return (
    <section
      aria-label="澄清问题卡片"
      className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900"
    >
      {questions.map((question, qIndex) => {
        const chosenAnswer = answers[qIndex]?.trim() ?? '';
        const chosenSet = new Set(
          chosenAnswer
            .split(',')
            .map((part) => part.trim().toLowerCase())
            .filter(Boolean),
        );

        const matchedPreset = question.options.some((opt) => {
          const lower = opt.label.trim().toLowerCase();
          return (
            lower === chosenAnswer.toLowerCase() || chosenSet.has(lower)
          );
        });

        return (
          <div key={`${question.question}-${qIndex}`} className="space-y-3">
            <div className="space-y-1">
              {question.header && (
                <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                  {question.header}
                </div>
              )}
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {question.question}
              </h3>
            </div>

            <div className="space-y-2">
              {question.options.map((option) => {
                const lower = option.label.trim().toLowerCase();
                const isSelected =
                  Boolean(chosenAnswer) &&
                  (lower === chosenAnswer.toLowerCase() ||
                    chosenSet.has(lower));

                return (
                  <div
                    key={option.label}
                    data-testid={
                      isSelected ? 'question-option-selected' : 'question-option'
                    }
                    className={cn(
                      'flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors',
                      isSelected
                        ? 'border-blue-500 bg-blue-50/80 dark:border-blue-500/80 dark:bg-blue-950/40'
                        : 'border-slate-200/80 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-950/40',
                    )}
                  >
                    {isSelected ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div
                        className={cn(
                          'text-xs font-medium',
                          isSelected
                            ? 'text-blue-900 dark:text-blue-100'
                            : 'text-slate-700 dark:text-slate-300',
                        )}
                      >
                        {option.label}
                      </div>
                      {option.description && (
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                          {option.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {chosenAnswer && !matchedPreset && (
              <div
                data-testid="question-option-selected"
                className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200"
              >
                <span className="font-medium">自定义回答：</span>
                {chosenAnswer}
              </div>
            )}
          </div>
        );
      })}

      {formattedTime && (
        <div className="flex justify-end text-[11px] text-slate-400 dark:text-slate-500">
          {formattedTime}
        </div>
      )}
    </section>
  );
});
