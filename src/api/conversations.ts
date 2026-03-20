import { useState, useEffect } from "react";
import { apiClient } from "./client";
import type { ConversationSummary, Conversation } from "../types";

export const getConversations = async (): Promise<ConversationSummary[]> => {
  const { data } = await apiClient.get<ConversationSummary[]>("/conversations");
  return data;
};

export const getConversation = async (id: string): Promise<Conversation> => {
  // The backend exposes conversation details under /conversations/{id}
  // (not /chat/{id}), adjust to avoid 404s.
  const { data } = await apiClient.get<Conversation>(`/conversations/${id}`);
  return data;
};
