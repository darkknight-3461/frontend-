import { useState, useEffect } from "react";
import { getConversations } from "../api/conversations";
import type { ConversationSummary } from "../types";

export function useConversations() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchConvos = async () => {
      try {
        setLoading(true);
        const data = await getConversations();
        if (mounted) {
          setConversations(data);
        }
      } catch (err: any) {
        if (mounted) {
          console.error("Failed to fetch conversations", err);
          setError(err.message || "Failed to load history");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchConvos();
    return () => { mounted = false; };
  }, []);

  return { conversations, loading, error };
}
