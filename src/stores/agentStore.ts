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
