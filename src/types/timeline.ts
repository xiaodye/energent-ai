import type {
  ContextUsageData,
  EventVisualization,
  PlanStep,
  QuestionItem,
} from '@/types/api';

export type ToolExecutionStatus = 'running' | 'completed' | 'failed';

export interface OutputFileItem {
  toolUseId: string;
  description: string;
  originalPath: string;
  fileName: string;
  url: string;
  status: ToolExecutionStatus;
  timestamp: string;
}

export type TimelineItem =
  | {
      kind: 'user_message';
      id: string;
      text: string;
      timestamp: string;
    }
  | {
      kind: 'assistant_message';
      id: string;
      text: string;
      timestamp: string;
    }
  | {
      kind: 'question_card';
      id: string;
      toolUseId: string;
      status: ToolExecutionStatus;
      questions: QuestionItem[];
      answers: Record<number, string>;
      timestamp: string;
    }
  | {
      kind: 'plan_card';
      id: string;
      toolUseId: string;
      steps: PlanStep[];
      allCompleted: boolean;
      timestamp: string;
    }
  | {
      kind: 'subagent_card';
      id: string;
      callId: string;
      name: string;
      status: ToolExecutionStatus;
      resultText: string | null;
      timestamp: string;
    }
  | {
      kind: 'file_group';
      id: string;
      files: OutputFileItem[];
      timestamp: string;
    }
  | {
      kind: 'tool_card';
      id: string;
      toolUseId: string;
      action: string;
      label: string;
      summary: string;
      status: ToolExecutionStatus;
      visualization: EventVisualization | null;
      timestamp: string;
    }
  | {
      kind: 'thinking_card';
      id: string;
      text: string;
      timestamp: string;
    };

export interface NormalizedTimeline {
  items: TimelineItem[];
  latestContextUsage: ContextUsageData | null;
}
