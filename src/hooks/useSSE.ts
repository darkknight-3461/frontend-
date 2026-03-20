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
    let processSeq = 0;
    let reasoningLogged = false;

    fetchEventSource(`${config.apiBaseUrl}/chat/${taskId}/stream`, {
      headers: {
        Authorization: `Bearer ${auth.tokens?.access_token ?? ""}`,
      },
      signal: controller.signal,
      onmessage(ev) {
        try {
          // Extract inner 'event:' and 'data:' lines when server embeds them inside ev.data
          const raw = String(ev.data || "");
          let extractedEvent: string | null = null;
          let dataText = "";
          const lines = raw.split(/\r?\n/);
          for (const line of lines) {
            if (line.startsWith("event:")) {
              // e.g. "event: SSEEventType.ROUTING" or "event: routing"
              extractedEvent = line.replace(/event:\s?/, "").trim();
            }
            if (line.startsWith("data:")) {
              dataText += line.replace(/data:\s?/, "") + "\n";
            }
          }

          // Determine event type: prefer ev.event, otherwise use extractedEvent
          const rawType = String(ev.event || extractedEvent || "");
          const normalized = rawType.replace(/SSEEventType\./, "").toLowerCase();
          const type = (normalized || "") as SSEEventType;

          let parsed: any;
          try {
            // Prefer parsing the extracted data text if present
            if (dataText.trim()) {
              parsed = JSON.parse(dataText.trim());
            } else {
              parsed = JSON.parse(ev.data);
            }
          } catch (err) {
            // Fallback: try to extract only JSON-like substrings from dataText
            const candidate = dataText.trim() || raw;
            try {
              const maybeJson = candidate
                .replace(/id:\s?\d+\s*/i, "")
                .replace(/event:\s?[A-Za-z0-9_.]+\s*/i, "")
                .trim();
              parsed = JSON.parse(maybeJson);
            } catch (err2) {
              console.error("SSE JSON parse failed completely", { err: err2 });
              throw err2;
            }
          }

          switch (type) {
            case "planning_started":
              store.addProcessEvent({ seq: processSeq++, type, payload: parsed });
              store.setLiveTaskStatus("routing");
              break;
            case "routing":
              store.addProcessEvent({ seq: processSeq++, type, payload: parsed });
              store.updateLiveTaskRoutingDecision((parsed as RoutingEventData).selected_mcps);
              break;
            case "plan_created":
              store.addProcessEvent({ seq: processSeq++, type, payload: parsed });
              store.updateLiveTaskPlan((parsed as PlanCreatedEventData).todos);
              break;
            case "todo_started":
              store.addProcessEvent({ seq: processSeq++, type, payload: parsed });
              store.updateLiveTodoStatus((parsed as TodoEventData).id, "running");
              break;
            case "todo_completed":
              store.addProcessEvent({ seq: processSeq++, type, payload: parsed });
              store.updateLiveTodoStatus(
                (parsed as TodoEventData).id,
                "done",
                (parsed as TodoEventData).result_preview,
              );
              break;
            case "todo_failed":
              store.addProcessEvent({ seq: processSeq++, type, payload: parsed });
              store.updateLiveTodoStatus((parsed as TodoEventData).id, "failed");
              break;
            case "todo_skipped":
              store.addProcessEvent({ seq: processSeq++, type, payload: parsed });
              store.updateLiveTodoStatus((parsed as TodoEventData).id, "skipped");
              break;
            case "reasoning":
              if (!reasoningLogged) {
                store.addProcessEvent({ seq: processSeq++, type, payload: parsed });
                reasoningLogged = true;
              }
              store.appendReasoningToken((parsed as TokenEventData).token);
              break;
            case "final_response":
              if ((store.liveTask?.answer_tokens ?? "").length === 0) {
                store.setProcessDropdownOpen(false);
              }
              store.appendAnswerToken((parsed as TokenEventData).token);
              break;
            case "done":
              store.addProcessEvent({ seq: processSeq++, type, payload: parsed });
              store.setLiveTaskStatus("done");
              controller.abort();
              break;
            case "error":
              store.addProcessEvent({ seq: processSeq++, type, payload: parsed });
              store.setLiveTaskStatus("error");
              controller.abort();
              break;
            default:
              // Unknown event type; ignore
              break;
          }
        } catch (err) {
          console.error("SSE handling error", err);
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
