import { useState, useEffect } from "react";
import { getConversation } from "../api/conversations";
import { useChatStore } from "../stores/chatStore";

export function useActiveConversation(conversationId: string | undefined) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const setActiveConversation = useChatStore(s => s.setActiveConversation);
  const addConversation = useChatStore(s => s.addConversation);
  const conversations = useChatStore(s => s.conversations);
  
  const activeConversation = conversations.find(c => c.id === conversationId);

  useEffect(() => {
    let mounted = true;
    
    if (!conversationId) {
      setActiveConversation(null);
      return;
    }

    const fetchConvo = async () => {
      // Avoid re-fetching if we already have it fully loaded with messages
      if (activeConversation?.messages) {
        setActiveConversation(conversationId);
        return;
      }

      try {
        setLoading(true);
        const data = await getConversation(conversationId);
        if (mounted) {
          addConversation(data);
          setActiveConversation(conversationId);
        }
      } catch (err: any) {
        if (mounted) {
          console.error("Failed to fetch conversation details", err);
          setError(err.message || "Failed to load conversation");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    
    fetchConvo();
    return () => { mounted = false; };
  }, [conversationId, activeConversation?.messages, setActiveConversation, addConversation]);

  return { activeConversation, loading, error };
}
