const rawApiBase =
  // Vite-style env first, then fallback to Node-style for flexibility
  (typeof import.meta !== "undefined" &&
    (import.meta as any).env?.VITE_SUPERAGENT_API_URL) ||
  (typeof process !== "undefined" &&
    (process as any).env?.VITE_SUPERAGENT_API_URL) ||
  (typeof process !== "undefined" &&
    (process as any).env?.REACT_APP_SUPERAGENT_API_URL) ||
  "http://localhost:8000";

const API_BASE = String(rawApiBase).replace(/\/+$/, "");
// Debug: log the resolved API base so we can verify frontend is talking to the
// same host/port as the backend.
console.log("[SuperAgent API] Using base URL:", API_BASE);

export const DEMO_USER_ID =
  "00000000-0000-0000-0000-000000000001" as const;

export type UserSummary = {
  user_id: string;
  session_count?: number;
};

export type UserSession = {
  session_id: string;
  heading: string;
};

export type ActivityEntry = {
  type: string;
  activity_id: string;
  interaction_id: string;
  activity_type: string;
  agent_name: string | null;
  body: Record<string, unknown>;
  timestamp: string;
};

export type ActiveInteractionData = {
  session_id: string;
  interaction_id: string;
  fulfillment_status: "in_progress" | "complete" | string;
  activity_history: ActivityEntry[];
};

export type SessionDocument = {
  session_id: string;
  user_id: string;
  current_interaction_id?: string;
  redis_key_for_current_interaction_id?: string;
  conversation_history: ActivityEntry[];
  active_interaction_data?: ActiveInteractionData | null;
};

export type AgentsResponseItem = {
  agent_name: string;
  agent_description?: string;
  agent_endpoint?: string;
};

export async function getUsers(): Promise<UserSummary[]> {
  const url = `${API_BASE}/users`;
  console.log("[SuperAgent API] GET /users ->", url);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET /users failed with ${response.status}`);
  }
  return (await response.json()) as UserSummary[];
}

export async function getUserSessions(
  userId: string,
): Promise<UserSession[]> {
  const url = `${API_BASE}/user/${encodeURIComponent(userId)}`;
  console.log("[SuperAgent API] GET /user/{user_id} ->", url);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET /user/${userId} failed with ${response.status}`);
  }
  return (await response.json()) as UserSession[];
}

export async function getSession(
  sessionId: string,
): Promise<SessionDocument> {
  const url = `${API_BASE}/session/${encodeURIComponent(sessionId)}`;
  console.log("[SuperAgent API] GET /session/{session_id} ->", url);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `GET /session/${sessionId} failed with ${response.status}`,
    );
  }
  return (await response.json()) as SessionDocument;
}

export async function getAgents(): Promise<AgentsResponseItem[]> {
  const url = `${API_BASE}/agents`;
  console.log("[SuperAgent API] GET /agents ->", url);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET /agents failed with ${response.status}`);
  }
  return (await response.json()) as AgentsResponseItem[];
}

export async function getAgent(
  agentName: string,
): Promise<AgentsResponseItem> {
  const url = `${API_BASE}/agents/${encodeURIComponent(agentName)}`;
  console.log("[SuperAgent API] GET /agents/{agent_name} ->", url);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `GET /agents/${agentName} failed with ${response.status}`,
    );
  }
  return (await response.json()) as AgentsResponseItem;
}

export async function postQuery(formData: FormData): Promise<{
  interaction_id: string;
  session_id: string;
}> {
  const url = `${API_BASE}/query`;
  console.log("[SuperAgent API] POST /query ->", url);
  const response = await fetch(url, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) {
    throw new Error(`POST /query failed with ${response.status}`);
  }
  return (await response.json()) as {
    interaction_id: string;
    session_id: string;
  };
}

export async function pollInteraction(
  interactionId: string,
): Promise<ActiveInteractionData> {
  const url = `${API_BASE}/poll/${encodeURIComponent(interactionId)}`;
  console.log("[SuperAgent API] GET /poll/{interaction_id} ->", url);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `GET /poll/${interactionId} failed with ${response.status}`,
    );
  }
  return (await response.json()) as ActiveInteractionData;
}

