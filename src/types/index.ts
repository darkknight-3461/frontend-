// src/types/index.ts

// ── Auth ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  username: string;
  email?: string;
  full_name: string;
  role: string;
  mcp_agent_ids: string[];
  project_ids: string[];
  onboarding_status: 'incomplete' | 'pending_approval' | 'complete';
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface LoginResponse extends AuthTokens {
  user: User;
}

// ── Agents ────────────────────────────────────────────────────────────────────
export interface OnboardingSchemaField {
  name: string;
  type: 'text_input' | 'password' | 'select';
  options?: string[];
}

export interface MCPAgent {
  id: string;
  name: string;
  short_description: string;
  icon: string;
  color: string;
  category: string;
  onboarding_schema: OnboardingSchemaField[];
}

export interface Project {
  project_id: string;
  name: string;
  mcp_agent_ids: string[];
}

export interface MCPTool {
  tool_name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

// ── Chat ──────────────────────────────────────────────────────────────────────
export type AgentSelectionMode = "auto" | "manual";

export interface TodoItem {
  id: string;
  title: string;
  mcp_id: string;
  tool_name: string;
  parameters: Record<string, unknown>;
  depends_on: string[];
  status: "pending" | "running" | "done" | "failed" | "skipped";
  skip_reason?: string;
  result?: unknown;
  error?: string;
  started_at?: string;
  completed_at?: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  task_id?: string;
  reasoning_content?: string;
  selected_mcps?: string[];
  plan?: TodoItem[];
  tool_results?: Record<string, unknown>;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: Message[];
}

export interface ConversationSummary {
  id: string;
  title: string;
  updated_at: string;
  message_count: number;
}

// ── SSE Events ────────────────────────────────────────────────────────────────
// The server sometimes emits event names as plain lower_snake strings (e.g. "planning_started")
// and sometimes as enum-style names like "SSEEventType.PLANNING_STARTED". Accept both.
export type SSEEventType =
  | "planning_started"
  | "routing"
  | "plan_created"
  | "todo_started"
  | "todo_completed"
  | "todo_failed"
  | "todo_skipped"
  | "reasoning"
  | "final_response"
  | "done"
  | "error"
  // enum-style variants emitted by the server
  | "SSEEventType.PLANNING_STARTED"
  | "SSEEventType.ROUTING"
  | "SSEEventType.PLAN_CREATED"
  | "SSEEventType.TODO_STARTED"
  | "SSEEventType.TODO_COMPLETED"
  | "SSEEventType.TODO_FAILED"
  | "SSEEventType.TODO_SKIPPED"
  | "SSEEventType.REASONING"
  | "SSEEventType.FINAL_RESPONSE"
  | "SSEEventType.DONE"
  | "SSEEventType.ERROR";

export interface RoutingEventData {
  decision: "direct" | "tools";
  selected_mcps: string[];
  rationale: string;
}

export interface PlanCreatedEventData {
  todos: TodoItem[];
}

export interface TodoEventData {
  id: string;
  title?: string;
  tool_name?: string;
  result_preview?: string;
  error?: string;
}

export interface TokenEventData {
  token: string;
}

export interface DoneEventData {
  task_id: string;
  conversation_id: string;
}

export interface ProcessEventEntry {
  seq: number;
  type: SSEEventType;
  payload?: unknown;
}

// ── Live Task State ─────────────────────────
export interface LiveTaskState {
  task_id: string;
  user_query: string;
  processEvents: ProcessEventEntry[];
  status: "idle" | "thinking" | "routing" | "planning" | "executing" | "synthesizing" | "done" | "error";
  process_dropdown_open: boolean;
  selected_mcps: string[];
  todos: TodoItem[];
  reasoning_tokens: string;
  answer_tokens: string;
  error?: string;
}
