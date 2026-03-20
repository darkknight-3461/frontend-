import { apiClient } from "./client";
import type { MCPAgent } from "../types";

export async function getAgents(): Promise<MCPAgent[]> {
  const { data } = await apiClient.get<MCPAgent[]>("/agents");
  return data;
}

