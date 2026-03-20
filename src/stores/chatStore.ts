import { create } from "zustand";
import type { Conversation, Message, LiveTaskState, ProcessEventEntry, TodoItem } from "../types";

interface ChatState {
  activeConversationId: string | null;
  conversations: Conversation[];
  liveTask: LiveTaskState | null;

  setActiveConversation: (id: string | null) => void;
  addConversation: (conversation: Conversation) => void;
  appendMessage: (conversationId: string, message: Message) => void;
  startLiveTask: (taskId: string, userQuery: string) => void;
  setLiveTaskStatus: (status: LiveTaskState["status"]) => void;
  setProcessDropdownOpen: (open: boolean) => void;
  updateLiveTaskRoutingDecision: (selectedMcps: string[]) => void;
  updateLiveTaskPlan: (todos: TodoItem[]) => void;
  updateLiveTodoStatus: (todoId: string, status: TodoItem["status"], result_preview?: string) => void;
  appendReasoningToken: (token: string) => void;
  appendAnswerToken: (token: string) => void;
  addProcessEvent: (entry: ProcessEventEntry) => void;
  finalizeLiveTask: (finalMessage: Message, conversationId: string) => void;
  clearLiveTask: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  activeConversationId: null,
  conversations: [],
  liveTask: null,

  setActiveConversation: (id) => set({ activeConversationId: id }),

  addConversation: (conversation) =>
    set((s) => ({ conversations: [conversation, ...s.conversations] })),

  appendMessage: (conversationId, message) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === conversationId
          ? { ...c, messages: [...c.messages, message], updated_at: new Date().toISOString() }
          : c
      ),
    })),

  startLiveTask: (taskId, userQuery) =>
    set({
      liveTask: {
        task_id: taskId,
        user_query: userQuery,
        processEvents: [],
        status: "thinking",
        process_dropdown_open: true,
        selected_mcps: [],
        todos: [],
        reasoning_tokens: "",
        answer_tokens: "",
      },
    }),

  setLiveTaskStatus: (status) =>
    set((s) => ({
      liveTask: s.liveTask ? { ...s.liveTask, status } : null,
    })),

  setProcessDropdownOpen: (open) =>
    set((s) => ({
      liveTask: s.liveTask ? { ...s.liveTask, process_dropdown_open: open } : null,
    })),

  updateLiveTaskRoutingDecision: (selectedMcps) =>
    set((s) => ({
      liveTask: s.liveTask
        ? { ...s.liveTask, selected_mcps: selectedMcps, status: "planning" }
        : null,
    })),

  updateLiveTaskPlan: (todos) =>
    set((s) => ({
      liveTask: s.liveTask
        ? { ...s.liveTask, todos, status: "executing" }
        : null,
    })),

  updateLiveTodoStatus: (todoId, status, result_preview) =>
    set((s) => ({
      liveTask: s.liveTask
        ? {
            ...s.liveTask,
            status: "executing",
            todos: s.liveTask.todos.map((t) =>
              t.id === todoId ? { ...t, status, result: result_preview } : t
            ),
          }
        : null,
    })),

  appendReasoningToken: (token) =>
    set((s) => ({
      liveTask: s.liveTask
        ? { ...s.liveTask, reasoning_tokens: s.liveTask.reasoning_tokens + token, status: "synthesizing" }
        : null,
    })),

  appendAnswerToken: (token) =>
    set((s) => ({
      liveTask: s.liveTask
        ? { ...s.liveTask, answer_tokens: s.liveTask.answer_tokens + token, status: "synthesizing" }
        : null,
    })),

  addProcessEvent: (entry) =>
    set((s) => ({
      liveTask: s.liveTask ? { ...s.liveTask, processEvents: [...s.liveTask.processEvents, entry] } : null,
    })),

  finalizeLiveTask: (finalMessage, conversationId) =>
    set((s) => ({
      liveTask: s.liveTask ? { ...s.liveTask, status: "done" } : null,
      conversations: s.conversations.map((c) =>
        c.id === conversationId
          ? { ...c, messages: [...c.messages, finalMessage] }
          : c
      ),
    })),

  clearLiveTask: () => set({ liveTask: null }),
}));
