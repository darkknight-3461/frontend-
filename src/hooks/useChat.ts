import { useState } from "react";
import { useChatStore } from "../stores/chatStore";
import { apiClient } from "../api/client";
import { useSSE } from "./useSSE";
import { useParams, useNavigate } from "react-router-dom";

export function useChat() {
  const [isSending, setIsSending] = useState(false);
  const store = useChatStore();
  const sse = useSSE();
  const { conversationId } = useParams();
  const navigate = useNavigate();

  const sendMessage = async (content: string, selectedMcps: string[] = []) => {
    if (!content.trim() || isSending) return;

    try {
      setIsSending(true);
      
      // Assume "auto" logic handled by backend if no MCP selected
      const { data } = await apiClient.post<{ task_id: string; conversation_id: string }>("/chat", {
        query: content,
        mcp_ids: selectedMcps,
        conversation_id: conversationId // pass active if exists
      });

      // If this was a new conversation, we need to immediately pivot to that URL
      if (!conversationId && data.conversation_id) {
         navigate(`/c/${data.conversation_id}`);
      }
      
      // Update local store to show user message instantly in view (mocking real ID for now)
      store.appendMessage(data.conversation_id || conversationId!, {
        id: `msg_temp_${Date.now()}`,
        role: "user",
        content,
        timestamp: new Date().toISOString(),
      });

      // Prepare empty live task container and subscribe to SSE
      store.startLiveTask(data.task_id, content);
      sse.subscribe(data.task_id);

    } catch (error) {
      console.error("Failed to start chat task:", error);
      // Optional: Handle error UI state
    } finally {
      setIsSending(false);
    }
  };

  const cancelTask = () => {
    sse.unsubscribe();
    store.clearLiveTask();
  };

  return {
    sendMessage,
    cancelTask,
    isSending
  };
}
