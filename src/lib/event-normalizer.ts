import type {
  ContextUsageData,
  EventVisualization,
  PlanStep,
  QuestionItem,
  RawEvent,
} from '@/types/api';
import type {
  NormalizedTimeline,
  OutputFileItem,
  TimelineItem,
  ToolExecutionStatus,
} from '@/types/timeline';

const SYSTEM_INSTRUCTION_RE =
  /<system_instruction\b[^>]*>[\s\S]*?<\/system_instruction>/gi;
const QUESTION_ANSWERS_BLOCK_RE =
  /<question_answers\b[^>]*tool_use_id="([^"]+)"[^>]*>([\s\S]*?)<\/question_answers>/gi;
const QUESTION_ANSWERS_ANY_RE =
  /<question_answers\b[^>]*>[\s\S]*?<\/question_answers>/gi;
const QA_ITEM_RE =
  /<qa\b(?:[^>]*index="(\d+)")?[^>]*>[\s\S]*?<answer>([\s\S]*?)<\/answer>[\s\S]*?<\/qa>/gi;

const KNOWN_TOOL_LABELS: Record<string, string> = {
  skill: 'Skill',
  command: 'Code',
  bash: 'Bash',
  python: 'Python',
  read: 'Read',
  write: 'Write',
  edit: 'Edit',
  grep: 'Grep',
  glob: 'Glob',
  browser: 'Browser',
  search: 'Search',
  web_search: 'Web Search',
  fetch: 'Fetch',
  file: 'File',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isContextUsageData(value: unknown): value is ContextUsageData {
  return (
    isRecord(value) &&
    typeof value.total_context_tokens === 'number' &&
    typeof value.max_context_tokens === 'number'
  );
}

function isQuestionVisualization(
  viz: EventVisualization | null | undefined,
): viz is { type: 'question'; questions: QuestionItem[] } {
  return (
    isRecord(viz) && viz.type === 'question' && Array.isArray(viz.questions)
  );
}

function isPlanVisualization(
  viz: EventVisualization | null | undefined,
): viz is { type: 'plan'; plan: PlanStep[]; all_completed?: boolean } {
  return isRecord(viz) && viz.type === 'plan' && Array.isArray(viz.plan);
}

function isFileVisualization(
  viz: EventVisualization | null | undefined,
): viz is { type: 'file'; original_path: string; url: string } {
  return (
    isRecord(viz) &&
    viz.type === 'file' &&
    typeof viz.url === 'string' &&
    typeof viz.original_path === 'string'
  );
}

function isTextVisualization(
  viz: EventVisualization | null | undefined,
): viz is { type: 'text'; text: string } {
  return isRecord(viz) && viz.type === 'text' && typeof viz.text === 'string';
}

function isKnownVisualization(
  viz: EventVisualization | null | undefined,
): boolean {
  if (!isRecord(viz) || typeof viz.type !== 'string') return false;
  return (
    viz.type === 'text' ||
    viz.type === 'plan' ||
    viz.type === 'question' ||
    viz.type === 'file' ||
    viz.type === 'command'
  );
}

export function extractFileName(originalPath: string, url: string): string {
  const fromPath = originalPath.split('/').filter(Boolean).pop();
  if (fromPath) return fromPath;
  const cleanUrl = url.split('?')[0] ?? url;
  return cleanUrl.split('/').filter(Boolean).pop() ?? 'untitled';
}

export function parseSubagentName(text: string | null | undefined): string {
  if (!text) return '子智能体';
  const match = text.match(/agent:\s*(.+)$/i);
  if (match?.[1]) {
    return match[1].trim();
  }
  return text.trim() || '子智能体';
}

function extractQuestionAnswers(
  text: string,
  target: Map<string, Record<number, string>>,
): void {
  QUESTION_ANSWERS_BLOCK_RE.lastIndex = 0;
  let blockMatch: RegExpExecArray | null;
  while ((blockMatch = QUESTION_ANSWERS_BLOCK_RE.exec(text)) !== null) {
    const toolUseId = blockMatch[1];
    const body = blockMatch[2] ?? '';
    if (!toolUseId) continue;

    const answers: Record<number, string> = { ...(target.get(toolUseId) ?? {}) };
    QA_ITEM_RE.lastIndex = 0;
    let qaMatch: RegExpExecArray | null;
    let fallbackIndex = 0;
    while ((qaMatch = QA_ITEM_RE.exec(body)) !== null) {
      const idx = qaMatch[1] ? Number(qaMatch[1]) : fallbackIndex;
      const answer = (qaMatch[2] ?? '').trim();
      if (answer) {
        answers[idx] = answer;
      }
      fallbackIndex += 1;
    }
    target.set(toolUseId, answers);
  }
}

function cleanUserText(raw: string): string {
  return raw
    .replace(QUESTION_ANSWERS_ANY_RE, '')
    .replace(SYSTEM_INSTRUCTION_RE, '')
    .trim();
}

function deriveToolStatus(
  toolResult: RawEvent | undefined,
): ToolExecutionStatus {
  if (!toolResult) return 'running';
  if (toolResult.action?.endsWith('_failed')) return 'failed';
  return 'completed';
}

function pushFileToTimeline(
  items: TimelineItem[],
  fileItem: OutputFileItem,
  id: string,
): void {
  const previous = items[items.length - 1];
  if (previous && previous.kind === 'file_group') {
    previous.files.push(fileItem);
    return;
  }
  items.push({
    kind: 'file_group',
    id,
    files: [fileItem],
    timestamp: fileItem.timestamp,
  });
}

export function normalizeEvents(events: RawEvent[]): NormalizedTimeline {
  const resultByToolUseId = new Map<string, RawEvent>();
  const answersByToolUseId = new Map<string, Record<number, string>>();
  let latestContextUsage: ContextUsageData | null = null;

  for (const event of events) {
    if (event.type === 'tool_result' && event.tool_use_id) {
      resultByToolUseId.set(event.tool_use_id, event);
    } else if (event.type === 'user' && typeof event.text === 'string') {
      extractQuestionAnswers(event.text, answersByToolUseId);
    } else if (event.type === 'context_usage' && isContextUsageData(event.data)) {
      latestContextUsage = event.data;
    }
  }

  const items: TimelineItem[] = [];
  const consumedToolUseIds = new Set<string>();

  events.forEach((event, index) => {
    const itemId = `${event.message_id || 'evt'}-${index}`;

    if (event.type === 'user') {
      if (typeof event.text !== 'string') return;
      const cleaned = cleanUserText(event.text);
      if (!cleaned) return;
      items.push({
        kind: 'user_message',
        id: itemId,
        text: cleaned,
        timestamp: event.message_created_at ?? event.timestamp,
      });
      return;
    }

    if (event.type === 'assistant') {
      const text = event.text?.trim() ?? '';
      if (!text) return;
      items.push({
        kind: 'assistant_message',
        id: itemId,
        text,
        timestamp: event.message_created_at ?? event.timestamp,
      });
      return;
    }

    if (event.type === 'thinking') {
      const text = event.text?.trim() ?? '';
      if (!text) return;
      items.push({
        kind: 'thinking_card',
        id: itemId,
        text,
        timestamp: event.message_created_at ?? event.timestamp,
      });
      return;
    }

    if (event.type === 'tool_action') {
      const action = event.action ?? '';
      const toolUseId = event.tool_use_id ?? itemId;
      const pairedResult = event.tool_use_id
        ? resultByToolUseId.get(event.tool_use_id)
        : undefined;
      if (event.tool_use_id) {
        consumedToolUseIds.add(event.tool_use_id);
      }
      const status = deriveToolStatus(pairedResult);
      const timestamp = event.timestamp;

      if (action === 'question') {
        if (isQuestionVisualization(pairedResult?.visualization)) {
          items.push({
            kind: 'question_card',
            id: itemId,
            toolUseId,
            status,
            questions: pairedResult.visualization.questions,
            answers: answersByToolUseId.get(toolUseId) ?? {},
            timestamp,
          });
        }
        return;
      }

      if (action === 'todo') {
        if (isPlanVisualization(pairedResult?.visualization)) {
          const steps = pairedResult.visualization.plan;
          const allCompleted =
            pairedResult.visualization.all_completed ??
            (steps.length > 0 && steps.every((s) => s.status === 'completed'));
          items.push({
            kind: 'plan_card',
            id: itemId,
            toolUseId,
            steps,
            allCompleted,
            timestamp,
          });
        }
        return;
      }

      if (action === 'agent') {
        const resultText = isTextVisualization(pairedResult?.visualization)
          ? pairedResult.visualization.text
          : null;
        items.push({
          kind: 'subagent_card',
          id: itemId,
          callId: toolUseId,
          name: parseSubagentName(event.text),
          status,
          resultText,
          timestamp,
        });
        return;
      }

      if (action === 'present') {
        if (isFileVisualization(pairedResult?.visualization)) {
          const { original_path: originalPath, url } = pairedResult.visualization;
          pushFileToTimeline(
            items,
            {
              toolUseId,
              description: event.text?.trim() ?? '',
              originalPath,
              fileName: extractFileName(originalPath, url),
              url,
              status,
              timestamp,
            },
            itemId,
          );
        }
        return;
      }

      const knownLabel = KNOWN_TOOL_LABELS[action];
      if (knownLabel || isKnownVisualization(pairedResult?.visualization)) {
        items.push({
          kind: 'tool_card',
          id: itemId,
          toolUseId,
          action,
          label: knownLabel ?? action,
          summary: event.text?.trim() ?? action,
          status,
          visualization: pairedResult?.visualization ?? null,
          timestamp,
        });
      }
      return;
    }

    if (event.type === 'tool_result') {
      if (event.tool_use_id && consumedToolUseIds.has(event.tool_use_id)) {
        return;
      }
      const toolUseId = event.tool_use_id ?? itemId;
      const status = deriveToolStatus(event);
      if (isQuestionVisualization(event.visualization)) {
        items.push({
          kind: 'question_card',
          id: itemId,
          toolUseId,
          status,
          questions: event.visualization.questions,
          answers: answersByToolUseId.get(toolUseId) ?? {},
          timestamp: event.timestamp,
        });
      } else if (isPlanVisualization(event.visualization)) {
        const steps = event.visualization.plan;
        const allCompleted =
          event.visualization.all_completed ??
          (steps.length > 0 && steps.every((s) => s.status === 'completed'));
        items.push({
          kind: 'plan_card',
          id: itemId,
          toolUseId,
          steps,
          allCompleted,
          timestamp: event.timestamp,
        });
      } else if (isFileVisualization(event.visualization)) {
        const { original_path: originalPath, url } = event.visualization;
        pushFileToTimeline(
          items,
          {
            toolUseId,
            description: event.text?.trim() ?? '',
            originalPath,
            fileName: extractFileName(originalPath, url),
            url,
            status,
            timestamp: event.timestamp,
          },
          itemId,
        );
      }
    }
  });

  return {
    items,
    latestContextUsage,
  };
}

export function formatTokenCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1)}M`;
  }
  if (count >= 100_000) {
    return `${Math.round(count / 1_000)}k`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1)}k`;
  }
  return String(count);
}

export function formatEventTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}
