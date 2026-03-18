# KineticAI Frontend — Comprehensive Implementation Plan

> **Repo:** `kineticai-frontend`
> **Stack:** Vite + React 18, TypeScript, Tailwind CSS v4, shadcn/ui, Zustand, React Router v6
> **Design Language:** Crimson / Jet / Chalk — enterprise power tool aesthetic. Bold, fast, no fluff.

---

## Table of Contents

1. [Design System & Visual Identity](#1-design-system--visual-identity)
2. [Folder Structure](#2-folder-structure)
3. [Environment Configuration](#3-environment-configuration)
4. [TypeScript Types](#4-typescript-types)
5. [State Management — Zustand Stores](#5-state-management--zustand-stores)
6. [API Client Layer](#6-api-client-layer)
7. [SSE Hook — useSSE (with reconnect + Last-Event-ID)](#7-sse-hook--usesse-with-reconnect--last-event-id)
8. [Pages](#8-pages)
9. [Component Breakdown](#9-component-breakdown)
10. [UI/UX Flow — Full User Journeys](#10-uiux-flow--full-user-journeys)
11. [Routing](#11-routing)
12. [Project Bootstrap & Dependencies](#12-project-bootstrap--dependencies)
13. [shadcn Component Config](#13-shadcn-component-config)

---

## 1. Design System & Visual Identity

### Philosophy

KineticAI should feel like a **professional power tool**, not a generic chatbot. It is fast, dark, precise. Every interaction should make the user feel like they have an unfair advantage. Red is used sparingly as an energy colour — it marks action, status, and emphasis. Black is the dominant surface. White is for content.

### Colour Palette

```css
/* globals.css — CSS custom properties */
:root {
  --crimson:        #C8102E;   /* Primary accent — CTAs, active states, live indicators */
  --crimson-dim:    #8B0000;   /* Hover states, secondary accents */
  --crimson-glow:   rgba(200, 16, 46, 0.15);  /* Glow effects, focus rings */

  --jet:            #080808;   /* Page background */
  --ash:            #141414;   /* Card/panel backgrounds */
  --slate:          #1E1E1E;   /* Input backgrounds, borders */
  --zinc:           #2A2A2A;   /* Dividers, subtle borders */
  --mist:           #6B6B6B;   /* Placeholder text, captions */

  --chalk:          #F5F5F5;   /* Primary text */
  --cloud:          #B0B0B0;   /* Secondary text */
  --smoke:          #707070;   /* Tertiary text */

  --success:        #22C55E;
  --warning:        #F59E0B;
  --error:          #EF4444;

  --radius:         8px;
  --radius-lg:      12px;
  --radius-xl:      16px;
}
```

### Typography

Import from Google Fonts in `index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Leckerli+One&family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">
```

| Use | Font | Weight |
|---|---|---|
| App name / hero headline | Syne | 800 |
| KineticAI logo wordmark | Leckerli One | 400 |
| Section headings | Syne | 600–700 |
| Body / messages | DM Sans | 400 |
| Metadata / captions | DM Sans | 300 |
| Tool names / IDs / code | DM Mono | 400–500 |

### Tailwind Config Extension

```ts
// tailwind.config.ts
export default {
  theme: {
    extend: {
      colors: {
        crimson: { DEFAULT: "#C8102E", dim: "#8B0000" },
        jet: "#080808",
        ash: "#141414",
        slate: "#1E1E1E",
        chalk: "#F5F5F5",
        cloud: "#B0B0B0",
        mist: "#6B6B6B",
      },
      fontFamily: {
        display: ["Syne", "sans-serif"],
        body:    ["DM Sans", "sans-serif"],
        mono:    ["DM Mono", "monospace"],
        logo:    ["Leckerli One", "cursive"],
      },
      animation: {
        "pulse-crimson": "pulse-crimson 2s ease-in-out infinite",
        "fade-in":       "fade-in 0.3s ease-out",
        "slide-up":      "slide-up 0.25s ease-out",
      },
    },
  },
}
```

---

## 1.1 Theme (Dark/Light) — Default Dark

KineticAI ships with **dark mode by default** and a user-toggleable light mode.

- **Default**: dark (first load)
- **Persistence**: `localStorage` (preferred) + optional server persistence later
- **Implementation**: use `next-themes` with shadcn, or a tiny custom class toggler on `<html>`

Add dependency:

```bash
npm install next-themes
```

Theme wiring (high-level):
- Wrap app in `ThemeProvider` (defaultTheme = `"dark"`)
- In `TopBar.tsx`, add a theme toggle button (sun/moon icon)
- Define both `.dark` and `.light` CSS variable sets in `globals.css`

---

## 1.2 App Boot Splash (uses `load-animation.html`)

Whenever KineticAI loads (fresh visit or hard refresh), show the **exact** animation from `load-animation.html` as a boot splash until the app is ready.

**Definition of “ready”:**
- Auth state hydrated from storage
- If authenticated: `GET /agents` and `GET /conversations` finished (or timed out with a friendly banner)

**Implementation plan:**
- Create `components/layout/AppBootSplash.tsx` that ports the HTML/CSS from `load-animation.html` into React (no iframe).
- Use the **Leckerli One** font for the “KineticAI” logo wordmark within the splash.
- In `App.tsx` (or `AppShell.tsx`), render `AppBootSplash` until `appReady === true`.

Add these to folder structure:
- `src/components/layout/AppBootSplash.tsx`
- `src/stores/appStore.ts` (optional): `appReady`, `setAppReady`, `bootStartedAt`

---

## 2. Folder Structure

```
kineticai-frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx                          # React entry point
│   ├── App.tsx                           # Router + global providers
│   │
│   ├── components/
│   │   ├── ui/                           # shadcn generated components (do not edit)
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── tooltip.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── separator.tsx
│   │   │   └── skeleton.tsx
│   │   │
│   │   ├── layout/
│   │   │   ├── AppShell.tsx              # Root layout: sidebar + main content area
│   │   │   ├── AppBootSplash.tsx         # Boot splash (ported from load-animation.html)
│   │   │   ├── Sidebar.tsx               # Left nav: branding, conversation list, new chat
│   │   │   └── TopBar.tsx                # Right section: theme toggle + user menu
│   │   │
│   │   ├── chat/
│   │   │   ├── ChatInput.tsx             # Bottom input bar with AgentSelector + Send button layout (per screenshots)
│   │   │   ├── MessageList.tsx           # Scrollable message feed
│   │   │   ├── UserMessage.tsx           # User bubble
│   │   │   ├── AssistantMessage.tsx      # Assistant response with plan + markdown
│   │   │   ├── ProcessDropdown.tsx       # Dropdown: prompt + plan + todos + reasoning (collapsible)
│   │   │   ├── FakeGenerationText.tsx    # Cool type-on effect for block text in ProcessDropdown
│   │   │   ├── TodoProgress.tsx          # Live todo checklist (shown during execution)
│   │   │   ├── AgentSelector.tsx         # Auto vs manual agent multi-select (no “specific mode”)
│   │   │   └── EmptyState.tsx            # Landing hero shown before first message
│   │   │
│   │   ├── auth/
│   │   │   └── LoginForm.tsx
│   │   │
│   │   └── shared/
│   │       ├── AgentBadge.tsx            # Coloured pill for an MCP agent
│   │       ├── StatusDot.tsx             # Live/done/failed animated dot
│   │       └── MarkdownRenderer.tsx      # React-markdown with table + code support
│   │
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── ChatPage.tsx                  # Main app — loads conversation or shows empty state
│   │   └── NotFoundPage.tsx
│   │
│   ├── hooks/
│   │   ├── useSSE.ts                     # SSE with Last-Event-ID replay + auto-reconnect
│   │   ├── useChat.ts                    # Orchestrates sending message, SSE subscription
│   │   ├── useAgents.ts                  # Fetch + cache user's accessible agents
│   │   └── useConversations.ts           # Fetch + manage conversation list
│   │
│   ├── stores/
│   │   ├── authStore.ts                  # Zustand: current user, tokens, login/logout
│   │   ├── appStore.ts                   # Zustand: appReady + boot state for splash
│   │   ├── chatStore.ts                  # Zustand: active conversation, messages, live task state
│   │   └── agentStore.ts                 # Zustand: available agents list
│   │
│   ├── api/
│   │   ├── client.ts                     # Axios instance + JWT interceptor + refresh logic
│   │   ├── auth.ts                       # login(), refreshToken()
│   │   ├── chat.ts                       # sendMessage(), getTaskResult(), getTaskStatus()
│   │   ├── agents.ts                     # getAgents(), getAgentTools()
│   │   └── conversations.ts              # getConversations(), getConversation(), deleteConversation(), renameConversation()
│   │
│   ├── types/
│   │   └── index.ts                      # All shared TypeScript interfaces
│   │
│   └── styles/
│       └── globals.css                   # CSS variables + Tailwind base + custom utilities
│
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── components.json                       # shadcn config
├── .env.example
└── package.json
```

---

## 3. Environment Configuration

```dotenv
# .env.example
VITE_API_BASE_URL=http://localhost:8000
VITE_APP_NAME=KineticAI
```

```ts
// src/config.ts
export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL as string,
  appName: import.meta.env.VITE_APP_NAME as string ?? "KineticAI",
};
```

---

## 4. TypeScript Types

```ts
// src/types/index.ts

// ── Auth ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  username: string;
  full_name: string;
  role: string;
  mcp_agent_ids: string[];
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
export interface MCPAgent {
  id: string;
  name: string;
  short_description: string;
  icon: string;
  color: string;
  category: string;
}

export interface MCPTool {
  tool_name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

// ── Chat ──────────────────────────────────────────────────────────────────────
// Agent selection:
// - auto: backend chooses best MCP agents
// - manual: user selects one or more agents from GET /agents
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
export type SSEEventType =
  | "planning_started"    // Fires before LLM call — shows instant activity indicator
  | "routing"
  | "plan_created"
  | "todo_started"
  | "todo_completed"
  | "todo_failed"
  | "todo_skipped"        // Emitted when a todo is skipped because a prerequisite failed
  | "reasoning"
  | "final_response"
  | "done"
  | "error";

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

// ── Live Task State (what's tracked during streaming) ─────────────────────────
export interface LiveTaskState {
  task_id: string;
  status: "idle" | "thinking" | "routing" | "planning" | "executing" | "synthesizing" | "done" | "error";
  // "thinking" = planning_started received; user sees instant feedback while LLM call is in-flight
  process_dropdown_open: boolean;  // true while task runs; auto-closes on first final_response token
  selected_mcps: string[];
  todos: TodoItem[];
  reasoning_tokens: string;         // Accumulated reasoning_content
  answer_tokens: string;            // Accumulated final answer tokens
  error?: string;
}
```

---

## 5. State Management — Zustand Stores

### `stores/authStore.ts`

```ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User, AuthTokens } from "../types";

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  login: (user: User, tokens: AuthTokens) => void;
  logout: () => void;
  updateTokens: (tokens: AuthTokens) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      tokens: null,
      isAuthenticated: false,
      login: (user, tokens) => set({ user, tokens, isAuthenticated: true }),
      logout: () => set({ user: null, tokens: null, isAuthenticated: false }),
      updateTokens: (tokens) => set({ tokens }),
    }),
    { name: "kineticai-auth" }  // localStorage key
  )
);
```

### `stores/chatStore.ts`

```ts
import { create } from "zustand";
import type { Conversation, Message, LiveTaskState, TodoItem } from "../types";

interface ChatState {
  // Active conversation
  activeConversationId: string | null;
  conversations: Conversation[];

  // Live streaming state for current task
  liveTask: LiveTaskState | null;

  // Actions
  setActiveConversation: (id: string | null) => void;
  addConversation: (conversation: Conversation) => void;
  appendMessage: (conversationId: string, message: Message) => void;
  startLiveTask: (taskId: string) => void;
  setLiveTaskStatus: (status: LiveTaskState["status"]) => void;
  setProcessDropdownOpen: (open: boolean) => void;
  updateLiveTaskRoutingDecision: (selectedMcps: string[]) => void;
  updateLiveTaskPlan: (todos: TodoItem[]) => void;
  updateLiveTodoStatus: (todoId: string, status: TodoItem["status"], result_preview?: string) => void;
  appendReasoningToken: (token: string) => void;
  appendAnswerToken: (token: string) => void;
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

  startLiveTask: (taskId) =>
    set({
      liveTask: {
        task_id: taskId,
        status: "thinking",   // transitions to "routing" on planning_started event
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
```

### `stores/agentStore.ts`

```ts
import { create } from "zustand";
import type { MCPAgent } from "../types";

interface AgentState {
  agents: MCPAgent[];
  setAgents: (agents: MCPAgent[]) => void;
  getAgentById: (id: string) => MCPAgent | undefined;
}

export const useAgentStore = create<AgentState>((set, get) => ({
  agents: [],
  setAgents: (agents) => set({ agents }),
  getAgentById: (id) => get().agents.find((a) => a.id === id),
}));
```

---

## 6. API Client Layer

### `api/client.ts`

```ts
import axios from "axios";
import { config } from "../config";
import { useAuthStore } from "../stores/authStore";

export const apiClient = axios.create({
  baseURL: config.apiBaseUrl,
  headers: { "Content-Type": "application/json" },
});

// Attach access token to every request
apiClient.interceptors.request.use((req) => {
  const token = useAuthStore.getState().tokens?.access_token;
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

// Auto-refresh on 401
apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh_token = useAuthStore.getState().tokens?.refresh_token;
      if (!refresh_token) {
        useAuthStore.getState().logout();
        window.location.href = "/login";
        return Promise.reject(error);
      }
      const { data } = await axios.post(`${config.apiBaseUrl}/auth/refresh`, { refresh_token });
      useAuthStore.getState().updateTokens({ ...useAuthStore.getState().tokens!, access_token: data.access_token });
      original.headers.Authorization = `Bearer ${data.access_token}`;
      return apiClient(original);
    }
    return Promise.reject(error);
  }
);
```

---

## 7. SSE Hook — useSSE (with reconnect + Last-Event-ID)

This is the most critical frontend hook. The browser's native `EventSource` automatically sends `Last-Event-ID` on reconnect (when the server sets `id:` on each event). This means page refresh recovery is handled by the browser — we just need to supply the URL with credentials.

Since `EventSource` doesn't support custom headers (for the Bearer token), we use a `fetch`-based SSE implementation via `@microsoft/fetch-event-source`.

```ts
// hooks/useSSE.ts
import { fetchEventSource } from "@microsoft/fetch-event-source";
import { useRef, useCallback } from "react";
import { config } from "../config";
import { useAuthStore } from "../stores/authStore";
import { useChatStore } from "../stores/chatStore";
import type {
  SSEEventType, RoutingEventData, PlanCreatedEventData,
  TodoEventData, TokenEventData, DoneEventData,
} from "../types";

export function useSSE() {
  const abortRef = useRef<AbortController | null>(null);
  const store = useChatStore();
  const auth = useAuthStore();

  const subscribe = useCallback((taskId: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    fetchEventSource(`${config.apiBaseUrl}/chat/${taskId}/stream`, {
      headers: {
        Authorization: `Bearer ${auth.tokens?.access_token ?? ""}`,
      },
      signal: controller.signal,
      // fetchEventSource auto-sends Last-Event-ID on reconnect
      onmessage(ev) {
        const type = ev.event as SSEEventType;
        const data = JSON.parse(ev.data);

        switch (type) {
          case "planning_started":
            // Backend fired immediately before LLM call — transition from "thinking" to "routing"
            store.setLiveTaskStatus("routing");
            break;
          case "routing":
            store.updateLiveTaskRoutingDecision((data as RoutingEventData).selected_mcps);
            break;
          case "plan_created":
            store.updateLiveTaskPlan((data as PlanCreatedEventData).todos);
            break;
          case "todo_started":
            store.updateLiveTodoStatus((data as TodoEventData).id, "running");
            break;
          case "todo_completed":
            store.updateLiveTodoStatus((data as TodoEventData).id, "done", (data as TodoEventData).result_preview);
            break;
          case "todo_failed":
            store.updateLiveTodoStatus((data as TodoEventData).id, "failed");
            break;
          case "todo_skipped":
            store.updateLiveTodoStatus((data as TodoEventData).id, "skipped");
            break;
          case "reasoning":
            store.appendReasoningToken((data as TokenEventData).token);
            break;
          case "final_response":
            // First answer token: collapse ProcessDropdown so final answer takes focus
            if (store.liveTask?.process_dropdown_open) {
              store.setProcessDropdownOpen(false);
            }
            store.appendAnswerToken((data as TokenEventData).token);
            break;
          case "done":
            controller.abort();
            break;
          case "error":
            controller.abort();
            break;
        }
      },
      onerror(err) {
        // fetchEventSource retries automatically; on repeated failure it throws
        console.error("SSE error", err);
      },
    });
  }, [auth.tokens?.access_token, store]);

  const unsubscribe = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  return { subscribe, unsubscribe };
}
```

---

## 8. Pages

### `pages/LoginPage.tsx`

**Visual:** Full-screen dark background with an animated red gradient mesh on the left half. Right half has the login form card.

**Layout:**
```
┌────────────────────────────────────────────────────────┐
│  [Left Panel - 60%]          [Right Panel - 40%]       │
│                                                        │
│  Animated gradient mesh      ┌──────────────────┐      │
│  in crimson/jet              │  K  KineticAI    │      │
│                              │                  │      │
│  "Superpower your            │  Username ____   │      │
│   work with AI"              │  Password ____   │      │
│                              │                  │      │
│  Subtle animated             │  [Sign In]       │      │
│  particle or grid            │                  │      │
│                              │  HSBC internal   │      │
│                              └──────────────────┘      │
└────────────────────────────────────────────────────────┘
```

**Behaviour:**
- On submit: `POST /auth/login` → store tokens + user → redirect to `/`
- Error state: shake animation on card, red error message inline
- Loading state: button spinner, inputs disabled

---

### `pages/ChatPage.tsx`

**Goal (updated UX):** Everything except the **detailed final response** is tucked under a dropdown (“Process”). The dropdown is **open by default while the task is running**. Once the **final response begins streaming**, it becomes **closed by default** and the UI focuses the user on the final answer. Users can expand the dropdown anytime to inspect the whole chain (routing, plan, todos, reasoning, errors).\n+\n+**Important rule:** The **user prompt is never collapsed**. It remains as a normal right-aligned `UserMessage` bubble outside of the Process dropdown.

**Layout:**
```
┌──────────────────────────────────────────────────────────────────┐
│ [Sidebar 260px]    │  [TopBar - fixed height]                     │
│                    │  ← Conversation title  [Mode] [User]         │
│ K KineticAI        ├─────────────────────────────────────────────│
│                    │                                              │
│ [+ New Chat]       │  [MessageList - scrollable flex-1]           │
│                    │                                              │
│ ─────────────      │  [UserMessage] (right aligned, always visible)│
│ Today              │  [AssistantMessage]                           │
│ · People col...    │    ┌─ [ProcessDropdown] (OPEN while running)  │
│ · SLA breach...    │    │    - Routing decision                    │
│ Yesterday          │    │    - Plan/Todos (live)                   │
│ · Data quality...  │    │    - Tool execution updates              │
│                    │    │    - Reasoning/errors (fake generation)  │
│                    │    └─────────────────────────────────────────│
│                    │    [FinalAnswerPanel]  (dominant)            │
│                    │      - Streams final markdown tokens          │
│                    │                                              │
│                    ├─────────────────────────────────────────────│
│                    │  [ChatInput - fixed bottom]                  │
└──────────────────────────────────────────────────────────────────┘
```

### Chat turn rendering model

Each assistant “turn” is rendered as two stacked regions:

- **UserMessage**: always outside the dropdown (never collapsible).
- **ProcessDropdown (collapsible)**: the operational trace (routing + plan + tool progress + reasoning/errors). This is what power-users expand.
- **FinalAnswerPanel (always visible)**: the final, detailed answer. This is what most users should read.

### Dropdown open/close behaviour

- **Default state while running**: `open = true`
- **On first `final_response` token**: auto-set `open = false` (final answer takes focus)
- **User overrides persist**: if the user manually opens/closes during a task, we respect it until the next task starts.

### Fake generation effect (for block-based content)

Some parts of the “process” panel are block data (not token-streamed), e.g.:
- routing rationale
- todo titles
- error messages
- reasoning summary (if we choose not to stream reasoning token-by-token)

To make this feel alive, we render block strings via a “fake generation” reveal:

```ts
// hooks/useFakeGeneration.ts
// Input: array of blocks (strings). Output: gradually revealed text per block.
export function useFakeGeneration(blocks: string[], cps = 60) {
  // cps = characters per second
  // Implementation idea:
  // - Maintain per-block cursor index
  // - setInterval every ~16ms; advance by cps/60 chars
  // - Expose `visibleBlocks: string[]` and `isDone`
}
```

Rules:
- **Only apply fake generation in ProcessDropdown** (never to the real final answer stream)
- If the backend *does* stream reasoning tokens, we still present them inside ProcessDropdown using a smoothed renderer (append tokens but render with a slight delay) to avoid jitter.

**Logic:**
- On mount: fetch conversation list → populate sidebar
- If `conversationId` in URL: fetch full conversation → render messages
- If no `conversationId`: show `EmptyState` landing hero
- On new message sent:
  - append optimistic user message
  - `POST /chat` → `{ task_id, conversation_id }`
  - start `liveTask` and set `processDropdownOpen = true`
  - `useSSE.subscribe(task_id)`
- As SSE events arrive:
  - `planning_started` → show “Analysing…” in ProcessDropdown
  - `routing` → add routing block (render via fake generation)
  - `plan_created` → set todos, animate them in (staggered)
  - `todo_*` → update checklist
  - `reasoning` → append to reasoning buffer (display inside dropdown)
  - `final_response` (first token) → auto-collapse ProcessDropdown and stream the final answer in FinalAnswerPanel
- On `done`: finalize message, persist to conversation, keep dropdown collapsed by default for that completed turn

---

## 9. Component Breakdown

### `components/chat/EmptyState.tsx`

Shown when no conversation is active. This is the landing experience.

```
┌──────────────────────────────────────────────────────────┐
│                                                          │
│                    KineticAI                             │
│              ─────────────────────                       │
│         Your intelligent enterprise co-pilot            │
│                                                          │
│   [AgentConveyorBelt]                                    │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│   │  ⬡ DQ    │  │  ⬡ SME   │  │  ⬡ OPS   │  │  ⬡ RISK  │ │  ← repeats seamlessly
│   └──────────┘  └──────────┘  └──────────┘  └──────────┘ │
│                                                          │
│    Suggested prompts:                                    │
│    ┌──────────────────────────────────────────────┐      │
│    │ "Describe the People collection"             │      │
│    ├──────────────────────────────────────────────┤      │
│    │ "Show open P1 incidents from last 7 days"    │      │
│    ├──────────────────────────────────────────────┤      │
│    │ "What is the SLA status for trade ops?"      │      │
│    └──────────────────────────────────────────────┘      │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

- **Agent conveyor belt**: agent cards float and move left→right in a continuous loop (marquee). This must support an arbitrary number of MCP agents.\n+  - Data comes from `GET /agents`.\n+  - Implementation: duplicate the array (`agents.concat(agents)`) and animate translateX over time.\n+  - Add slight vertical bob + parallax (different speeds per card) so it feels “alive”, not like a basic marquee.\n+  - Pause on hover (users can read) and allow click → sets AgentSelector to that agent (manual selection).\n+- Suggested prompts are clickable — they populate the input field\n+- Agent cards show description + number of available tools\n+- Subtle animated background (slow-moving gradient mesh)

---

### `components/chat/AgentSelector.tsx`

Sits inside `ChatInput`. Controls agent selection for the request.

```
[Auto ▾]  (default)

Dropdown options:
  - Auto
  - DQ
  - SME
  - OPS
  - ... (future MCP agents)

If Manual:
  [DQ ×]  [OPS ×]  [+ Add Agent ▾]   (multi-select chips)
```

- **No “specific mode” toggle**. The user either keeps **Auto** or manually selects one/many agents.
- **Data source**: `GET /agents` (backend returns only agents user can access).
- **Manual selection**: multi-select chips with a searchable dropdown; chips use the agent’s `color` and `icon`.
- **Payload**:
  - Auto: omit `mcp_ids`
  - Manual: send `mcp_ids: string[]`

---

### `components/chat/ChatInput.tsx`

```
┌──────────────────────────────────────────────────────────┐
│ ┌─────────────────────────────────────────────────────┐ │
│ │  Ask anything about your data...                    │ │
│ └─────────────────────────────────────────────────────┘ │
│                                 [AgentSelector] [▶ Send] │
└──────────────────────────────────────────────────────────┘
```

- `Textarea` with auto-resize (max 6 lines)
- `Enter` to send, `Shift+Enter` for newline
- **Send button**: right aligned, icon-only (paper plane) to match the reference screenshots; crimson accent, disabled if empty or task running
- Subtle border glow on focus (`var(--crimson-glow)`)
- Shows a "Stop" button while a task is running (aborts SSE + task)

#### Exact positioning (matches provided screenshots)

- **AgentSelector**: appears immediately to the left of the Send button, vertically centered with it.
- **Send button**: floats inside the input container (bottom-right) so the message field feels like a single continuous surface.
- **Plus button (optional)**: a left-side icon button for future attachments/tools, aligned with the input (as seen in screenshot).

---

### `components/chat/TodoProgress.tsx`

Rendered **live** while a task is executing. This is the main feedback mechanism showing the user what the agent is doing.

> **UI Jitter fix:** Because `route_and_plan` is a single LLM call, the `plan_created` event fires only after the full JSON is parsed — the user may wait 5–10 seconds seeing "KineticAI is thinking..." before todos appear. Two mitigations:
> 1. `planning_started` fires immediately before the LLM call → user sees an animated "Analysing your query..." state with pulsing agent icons instantly on send.
> 2. When `plan_created` arrives and todos are set, `TodoProgress` renders them with a **staggered entrance animation** (50ms delay per item via `animation-delay: calc(N * 50ms)`) so they appear to stream in one-by-one rather than all at once — giving a sense of progressive disclosure even though they arrived simultaneously.

```
┌─────────────────────────────────────────────────────┐
│  Executing plan  ●  [DQ]  [OPS]                     │
│  ─────────────────────────────────────────────────  │
│  ✓  Describe People collection          0.8s        │
│  ◌  Fetch incidents for People          running...  │  ← pulsing crimson dot
│  ○  Summarise severity breakdown        pending     │
│                                                     │
└─────────────────────────────────────────────────────┘
```

- Each todo item shows icon (✓ done / ◌ pulsing running / ○ pending / ✗ failed / — skipped)
- Completed items show duration in muted text
- Running item has a subtle crimson pulse animation
- Failed item: red `✗`, error message shown in smaller text below the title
- Skipped item: grey `—`, "Skipped: prerequisite failed" shown in smaller muted text
- Font: DM Mono for tool names; DM Sans for titles
- Agent badges next to "Executing plan" header
- If any todos failed/skipped: a subtle amber warning banner appears below the checklist: "Some tools could not complete — see answer for details"

---

### `components/chat/ThinkingPanel.tsx`

Replaced by `ProcessDropdown.tsx` (updated UX). The “thinking / process” content is no longer shown as a separate panel above the answer; it lives inside a dropdown that contains **everything except the detailed final answer**.

```
▼ Process  (open while running, collapses on answer)

When expanded:
┌─────────────────────────────────────────────────────┐
│  Routing                                              │
│  Using: DQ                                            │
│  Rationale: ... (fake-generated)                      │
│                                                      │
│  Plan & Execution                                     │
│  ✓ Describe People collection                          │
│  ◌ Fetch incidents for People  (running...)           │
│  — Summarise severity breakdown (skipped)             │
│                                                      │
│  Reasoning (optional)                                 │
│  ... (fake-generated blocks OR smoothed stream)       │
└─────────────────────────────────────────────────────┘
```

Rules:
- **Open by default while task is running** (user sees progress immediately)
- **Auto-collapse when the first `final_response` token arrives**, so the final answer is front-and-centre
- **User can re-open anytime** to inspect how the answer was produced
- **Fake generation effect**: any block-based process text is revealed with a cool “type-on” effect

New components:
- `components/chat/ProcessDropdown.tsx`: the dropdown shell (uses shadcn `Collapsible` or `Accordion`)
- `components/chat/FakeGenerationText.tsx`: renders block strings with a smooth type-on reveal (cps configurable)

---

### `components/chat/AssistantMessage.tsx`

Updated structure of an assistant turn:

```
[K] KineticAI

  ▼ Process                                  ← ProcessDropdown
    (open while running, closes when answer begins)

  ── Answer ──────────────────────────────────────

  ## People Collection

  The People collection contains **4.2M records**...

  | Field | Type   | Nullable |
  |-------|--------|----------|
  | id    | string | no       |
  ...

  ## Open Incidents

  | ID       | Severity | Description |
  ...

  [DQ]  ← agent badges used
```

- Markdown rendered via `MarkdownRenderer` (supports tables, code blocks, headers)
- **ProcessDropdown** contains: routing + todo checklist + reasoning/errors (never the user prompt)
- Final answer is always visible outside the dropdown (dominant)
- Agent badges shown inline below the answer

---

### `components/chat/UserMessage.tsx`

Right-aligned, clean:

```
                                         You
  ┌────────────────────────────────────────────────┐
  │  Describe People collection and fetch          │
  │  incidents related to it                       │
  └────────────────────────────────────────────────┘
```

---

### `components/layout/Sidebar.tsx`

```
┌──────────────────────────────┐
│  K  KineticAI                │  ← Logo: Syne 800, crimson K
│                              │
│  ┌────────────────────────┐  │
│  │  + New Chat            │  │  ← Crimson button
│  └────────────────────────┘  │
│                              │
│  Today                       │
│  · People col...      ···    │  ← hover shows rename/delete
│  · SLA breach report  ···    │
│                              │
│  Yesterday                   │
│  · Data quality run   ···    │
│                              │
│  ──────────────────────────  │
│  [avatar] John Doe   ⚙       │  ← user initials, settings link
└──────────────────────────────┘
```

- Conversations grouped by date (Today / Yesterday / Last 7 Days / Older)
- Active conversation highlighted with crimson left border
- Hover → show `...` menu (rename, delete)
- Sidebar is collapsible on small screens

---

### `components/shared/MarkdownRenderer.tsx`

```ts
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        table: ({ children }) => (
          <div className="overflow-x-auto my-3">
            <table className="w-full text-sm border-collapse">{children}</table>
          </div>
        ),
        th: ({ children }) => (
          <th className="text-left px-3 py-2 border-b border-zinc text-cloud font-mono text-xs uppercase">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="px-3 py-2 border-b border-zinc/50 text-chalk">{children}</td>
        ),
        code: ({ inline, children }) =>
          inline ? (
            <code className="font-mono text-xs bg-slate px-1.5 py-0.5 rounded text-crimson">
              {children}
            </code>
          ) : (
            <pre className="bg-slate rounded-lg p-4 overflow-x-auto font-mono text-sm text-chalk my-3">
              <code>{children}</code>
            </pre>
          ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
```

---

## 10. UI/UX Flow — Full User Journeys

### Journey 1: New user, first query (Auto agent selection)

```
1. User visits /
2. Redirected to /login (not authenticated)
3. Enters credentials → POST /auth/login
4. Tokens stored, user info in authStore
5. Redirect to /
6. AppShell loads: GET /agents → agentStore populated
7. GET /conversations → sidebar populated
8. EmptyState shown (no active conversation)

9. User types query, AgentSelector = "Auto"
10. Hits Send
    → Optimistic user message appended to UI
    → POST /chat { query }   (auto selection: omit mcp_ids)
    ← { task_id: "task_xyz", conversation_id: "conv_abc" }
11. URL updated to /?c=conv_abc (no full reload)
12. useSSE.subscribe("task_xyz")

13. SSE events arrive:
    event: planning_started → fires BEFORE LLM call; user sees "KineticAI is analysing..."
                              with pulsing agent icons — instant feedback, no blank wait
    event: routing     → emitted after LLM response parsed (same call as plan_created)
                         "Using DQ agent" shown, status: "planning"
    event: plan_created → todos populate with staggered 50ms entrance animation
                         (feels like streaming even though all arrive at once)
    event: todo_started (t1) → "Describe People collection" shows pulsing dot
    event: todo_completed (t1) → checkmark, 0.8s shown
    event: todo_started (t2) → "Fetch incidents" pulsing
    event: todo_completed (t2) → checkmark, 1.2s
    event: reasoning → shown inside ProcessDropdown (fake-generated blocks or smoothed stream)
    event: final_response → first token auto-collapses ProcessDropdown; answer streams token-by-token into FinalAnswerPanel
    event: done → SSE closed, liveTask.status = "done"

14. Full AssistantMessage rendered with:
    - ProcessDropdown (auto-collapsed when final answer begins; user can re-open anytime)
    - Completed TodoProgress (read-only checklist) inside ProcessDropdown
    - Streamed markdown final answer (dominant, outside dropdown)
    - [DQ] agent badge

15. Sidebar title auto-set from first user message
```

### Journey 2: Follow-up question (no tools needed)

```
1. User asks: "Which of those incidents are P1?"
2. POST /chat { query, conversation_id: "conv_abc" }
3. SSE:
   event: routing → decision=direct (no tools)
   event: reasoning → brief chain-of-thought
   event: final_response → answer streamed
   event: done

4. No TodoProgress shown — just streaming answer
5. ProcessDropdown still exists but is minimal (prompt + routing decision=direct + optional reasoning)
```

### Journey 3: Page refresh mid-task

```
1. User has sent a query, task is executing
2. Page refreshed
3. App loads: auth from localStorage, conversation list loaded
4. URL has /?c=conv_abc → fetch conversation → render previous messages
5. Check: is there a live task? → Check last assistant message or URL param
6. If task_id in URL/state: useSSE.subscribe(task_id)
7. fetchEventSource reconnects:
   - Browser sends Last-Event-ID header automatically
   - Backend replays all events from Redis after that index
   - If task still running: live tail resumes seamlessly
   - If task already done: replay delivers all events + done, SSE closes
8. User sees the full execution as if they never refreshed
```

### Journey 4: Manual agent selection (one or many agents)

```
1. User opens AgentSelector dropdown
2. Switches from Auto → Manual
3. Selects [DQ] and [OPS] chips (multi-select)
4. User submits query
5. POST /chat { mcp_ids: ["dq", "ops_resiliency"], query, conversation_id? }
6. Backend honours forced agent list and plans within those tools only
7. Execution proceeds normally
```

---

## 11. Routing

```ts
// App.tsx
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { useAuthStore } from "./stores/authStore";
import { LoginPage } from "./pages/LoginPage";
import { ChatPage } from "./pages/ChatPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { AppShell } from "./components/layout/AppShell";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <ChatPage /> },
      { path: "c/:conversationId", element: <ChatPage /> },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
```

**URL scheme:**
- `/login` — login page
- `/` — home, no active conversation (EmptyState)
- `/c/:conversationId` — active conversation

---

## 12. Project Bootstrap & Dependencies

```json
// package.json (key deps)
{
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-router-dom": "^6.23.0",
    "zustand": "^4.5.0",
    "axios": "^1.7.0",
    "@microsoft/fetch-event-source": "^2.0.1",
    "react-markdown": "^9.0.0",
    "remark-gfm": "^4.0.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.3.0",
    "lucide-react": "^0.395.0",
    "date-fns": "^3.6.0"
  },
  "devDependencies": {
    "vite": "^5.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.4.0",
    "tailwindcss": "^4.0.0",
    "@tailwindcss/vite": "^4.0.0"
  }
}
```

### Bootstrap Commands

```bash
# Create project
npm create vite@latest kineticai-frontend -- --template react-ts
cd kineticai-frontend

# Tailwind v4 (Vite plugin)
npm install tailwindcss @tailwindcss/vite

# shadcn/ui
npx shadcn@latest init

# Dependencies
npm install zustand axios react-router-dom @microsoft/fetch-event-source \
  react-markdown remark-gfm lucide-react date-fns clsx tailwind-merge

# shadcn components needed
npx shadcn@latest add button input badge tooltip scroll-area separator skeleton
```

---

## 13. shadcn Component Config

```json
// components.json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "src/styles/globals.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui"
  }
}
```

### CSS Variable Overrides for shadcn dark theme

```css
/* globals.css */
@import "tailwindcss";

@layer base {
  :root {
    --background: 0 0% 3%;           /* jet */
    --foreground: 0 0% 96%;          /* chalk */
    --card: 0 0% 8%;                 /* ash */
    --card-foreground: 0 0% 96%;
    --popover: 0 0% 8%;
    --popover-foreground: 0 0% 96%;
    --primary: 350 85% 42%;          /* crimson */
    --primary-foreground: 0 0% 98%;
    --secondary: 0 0% 12%;           /* slate */
    --secondary-foreground: 0 0% 96%;
    --muted: 0 0% 16%;
    --muted-foreground: 0 0% 42%;
    --accent: 350 85% 42%;
    --accent-foreground: 0 0% 98%;
    --destructive: 0 72% 51%;
    --border: 0 0% 17%;              /* zinc */
    --input: 0 0% 12%;
    --ring: 350 85% 42%;
    --radius: 0.5rem;
  }
}

/* Live indicator pulse */
@keyframes pulse-crimson {
  0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(200, 16, 46, 0.4); }
  50% { opacity: 0.8; box-shadow: 0 0 0 6px rgba(200, 16, 46, 0); }
}

/* Message entrance */
@keyframes slide-up {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}

.message-enter { animation: slide-up 0.25s ease-out; }

/* Staggered todo reveal — applied via inline style animation-delay: calc(index * 50ms) */
@keyframes todo-enter {
  from { opacity: 0; transform: translateX(-6px); }
  to   { opacity: 1; transform: translateX(0); }
}

.todo-item-enter {
  animation: todo-enter 0.2s ease-out both;
  /* usage in JSX: style={{ animationDelay: `${index * 50}ms` }} */
}
```
