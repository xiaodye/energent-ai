export interface ConversationSummary {
  id: string;
  title: string;
}

export interface QuestionOption {
  label: string;
  description?: string;
}

export interface QuestionItem {
  header?: string;
  question: string;
  multi_select?: boolean;
  options: QuestionOption[];
}

export type PlanStepStatus = 'pending' | 'in_progress' | 'completed';

export interface PlanStep {
  id: string;
  content: string;
  priority?: string;
  status: PlanStepStatus;
}

export interface ContextUsageData {
  total_context_tokens: number;
  output_tokens?: number;
  input_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
  max_context_tokens: number;
  compaction_threshold?: number;
}

export type EventVisualization =
  | {
      type: 'text';
      text: string;
    }
  | {
      type: 'plan';
      plan: PlanStep[];
      all_completed?: boolean;
    }
  | {
      type: 'question';
      questions: QuestionItem[];
    }
  | {
      type: 'file';
      original_path: string;
      url: string;
    }
  | {
      type: 'command';
      command?: string;
      output?: string;
      text?: string;
      exit_code?: number;
    }
  | {
      type: string;
      [key: string]: unknown;
    };

export interface RawEvent {
  type: string;
  text?: string | null;
  action?: string | null;
  tool_use_id?: string | null;
  visualization?: EventVisualization | null;
  data?: unknown;
  message_id: string;
  message_role?: string;
  timestamp: string;
  message_created_at?: string;
}

export interface MessagesPageResponse {
  events: RawEvent[];
  next_cursor: string | null;
  newer_cursor: string | null;
  has_more: boolean;
  has_more_newer: boolean;
  anchor_message_id: string | null;
}
