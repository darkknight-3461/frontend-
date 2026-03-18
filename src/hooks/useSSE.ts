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
      onmessage(ev) {
        const type = ev.event as SSEEventType;
        const data = JSON.parse(ev.data);

        switch (type) {
          case "planning_started":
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
