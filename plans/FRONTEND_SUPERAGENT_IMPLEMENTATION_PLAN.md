# Frontend Implementation Plan — SuperAgent Endpoints

Reference: `docs/FRONTEND_SUPERAGENT_CONTRACT.md`

Note: Backend is already implemented and running. This plan addresses only the frontend deliverables: how to call these endpoints and how to render their responses for the demo. Do NOT modify or think about backend storage (Redis/Mongo) or authentication — use the demo user id and no auth.

Demo user id
- For the demo use the fixed user id: `00000000-0000-0000-0000-000000000001` (from the contract).

Environment / configuration
- Use an environment variable for the SuperAgent API base URL. Add to .env:
  - `REACT_APP_SUPERAGENT_API_URL` (or `VITE_SUPERAGENT_API_URL` for Vite projects)
- Do not hard-code endpoints; construct requests from this base URL.

Examples (env usage):
- In code: `const API = process.env.VITE_SUPERAGENT_API_URL || 'http://localhost:3000';`

Frontend scope (only)
- Implement UI and client code for the following endpoints (read-only except POST /query which the frontend will send):
  - GET /session/{session_id}
  - GET /user/{user_id}
  - GET /users
  - GET /agents
  - GET /agents/{agent_name}
  - POST /query (frontend will send form + optional file; backend handles storage)
- Render responses exactly using the Redis-style activity entries and examples provided in `docs/FRONTEND_SUPERAGENT_CONTRACT.md`.

UI pages / components
1) Global layout
- Header with API base URL display (for demo visibility) and demo user id.
- Left column: Users (from GET /users) or single demo user if /users not implemented.
- Middle column: Sessions list for selected user (GET /user/{user_id}).
- Right column: Session view + active interaction data and query composer.

2) Users list component
- Calls GET ${API}/users (fallback: show demo user id if endpoint missing).
- Display each item with:
  - user_id
  - session_count (if provided)
- Click a user to load their sessions using GET /user/{user_id}.

Example GET /users response (from contract):
```json
[
  { "user_id": "00000000-0000-0000-0000-000000000001", "session_count": 4 },
  { "user_id": "11111111-1111-1111-1111-111111111111", "session_count": 2 }
]

```

3. Sessions list component (GET /user/{user_id})

* Call GET ${API}/user/{user_id}.
* Each result item: { session_id, heading }
* Render sessions with heading and session_id. Clicking loads session view via GET /session/{session_id}.

Example GET /user/{user_id} response:

```json
[
  { "session_id": "550e8400-e29b-41d4-a716-446655440000", "heading": "Check anomalies in user table" },
  { "session_id": "550e8400-e29b-41d4-a716-446655440001", "heading": "How many active users today?" }
]

```

4. Agents picker (GET /agents and GET /agents/{agent_name})

* Call GET ${API}/agents to populate a dropdown.
* Each agent doc has: agent_name, agent_description, agent_endpoint.
* Include an "Auto" option at top.
* On selecting an agent, show its description and endpoint (useful for demo verification).

Example GET /agents response:

```json
[
  { "agent_name": "DQ", "agent_description": "Data quality agent", "agent_endpoint": "[https://dq-agent.example.com/SuperAgent](https://dq-agent.example.com/SuperAgent)" },
  { "agent_name": "SME", "agent_description": "Subject matter expert", "agent_endpoint": "[https://sme-agent.example.com/SuperAgent](https://sme-agent.example.com/SuperAgent)" }
]

```

Example GET /agents/{agent_name} response:

```json
{ "agent_name": "DQ", "agent_description": "Data quality agent", "agent_endpoint": "[https://dq-agent.example.com/SuperAgent](https://dq-agent.example.com/SuperAgent)" }

```

5. Session view (GET /session/{session_id})

* Call GET ${API}/session/{session_id} to retrieve the persisted conversation document.
* The response may include active_interaction_data when there is a live interaction. Render both:
* conversation_history: render as an append-only timeline using the Redis-style ActivityEntry objects (see examples below).
* active_interaction_data: if present, render live activity_history at the top (or highlighted) and show fulfillment_status.



Example GET /session/{session_id} with active interaction (from contract):

```json
{
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "user_id": "00000000-0000-0000-0000-000000000001",
  "current_interaction_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "redis_key_for_current_interaction_id": "ods:ccaas_ai_agent_6ba7b810-9dad-11d1-80b4-00c04fd430c8_status",
  "conversation_history": [ /* persisted activities (Redis-style) */ ],
  "active_interaction_data": {
    "session_id": "...",
    "interaction_id": "...",
    "fulfillment_status": "in_progress",
    "activity_history": [ /* live entries */ ]
  }
}

```

* Render conversation_history items directly as they are (do not convert to OpenAI messages). Provide UI components for common activity types: user_activity, llm_activity, error activities, plannedActions, actionExecution, SummaryOutput.

6. Activity entry rendering (Redis-style entries)

* Each activity entry contains: type, activity_id, interaction_id, activity_type, agent_name, body, timestamp.
* Render a compact card for each entry showing:
* timestamp (human-friendly)
* activity_type and type
* agent_name (if present)
* body content: if body contains user_query, show it; for llm entries, show body.reasoning_content or other relevant fields.



Examples from contract (include verbatim so frontend rendering matches):

A) user_activity

```json
{
  "type": "user_activity",
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "interaction_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "activity_type": "userQuery",
  "agent_name": null,
  "body": { "user_query": "Check anomalies in user table", "content": "Check anomalies in user table" },
  "timestamp": "2026-03-10T12:00:00.000Z"
}

```

B) superAgentSelection

```json
{
  "type": "llm_activity",
  "activity_id": "22222222-2222-2222-2222-222222222222",
  "interaction_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "activity_type": "superAgentSelection",
  "agent_name": "SUPER_AGENT",
  "body": { "agent": "DQ", "reasoning": "Based on keywords: anomalies, database, use DQ" },
  "timestamp": "2026-03-10T12:00:01.000Z"
}

```

C) reasoningContent

```json
{
  "type": "llm_activity",
  "activity_id": "33333333-3333-3333-3333-333333333333",
  "interaction_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "activity_type": "reasoningContent",
  "agent_name": "DQ",
  "body": { "reasoning_content": "I will check the users table for NULLs and extreme values..." },
  "timestamp": "2026-03-10T12:00:02.000Z"
}

```

* The frontend should render these entries directly and preserve the structure in any persisted UI state.

7. Polling vs. session view

* For live interactions, the frontend may also poll GET /poll/{interaction_id}, but since /session includes active_interaction_data, the session view can call GET /session/{session_id} periodically (or poll /poll/{interaction_id}) and update the active interaction portion.
* Poll interval recommendation: 1s-2s for active interaction; increase to 5-10s when idle.

POST /query (sending data)

* The frontend must send session_id, interaction_id, user_id (use demo id), user_query, agent (or "Auto"), optional file via multipart/form-data to ${API}/query.
* The frontend should generate UUIDs for session_id and interaction_id when creating a new session or new interaction. Use a library (uuid) or simple helper.
* Immediately after receiving HTTP 200 { interaction_id, session_id } from the backend, navigate to the session view and show the active interaction data (start polling /poll or refresh /session).

Example POST payload (form fields):

* session_id=550e8400-e29b-41d4-a716-446655440000
* interaction_id=6ba7b810-9dad-11d1-80b4-00c04fd430c8
* user_id=00000000-0000-0000-0000-000000000001
* user_query=Check anomalies in user table
* agent=Auto
* file=(optional) binary file

Frontend behavior after POST:

* Show a new user_activity entry locally immediately while awaiting backend live entries (optimistic UI). The backend will write the initial user_activity into the live interaction.
* Start polling /poll/{interaction_id} or refresh /session/{session_id} to receive live activity_history updates.

Implementation details / client helpers

* API client wrapper:
* Centralize fetch calls with the base URL from env.
* Provide helpers: getUsers(), getUserSessions(userId), getSession(sessionId), getAgents(), getAgent(agentName), postQuery(formData).


* Components:
* UsersList -> calls getUsers()
* SessionsList -> calls getUserSessions(userId)
* SessionView -> calls getSession(sessionId) and renders conversation_history + active_interaction_data
* QueryComposer -> builds form data and calls postQuery()
* AgentsPicker -> calls getAgents() and provides selection
* ActivityTimeline -> renders activity_history array


* Error handling: show error activity cards when network requests fail. For demo, surface raw error messages.
* Time formatting: convert ISO timestamps to local human-readable format.

Testing and demo verification (frontend only)

* Manual test flow:
1. Configure .env with REACT_APP_SUPERAGENT_API_URL or VITE_SUPERAGENT_API_URL.
2. Load app; confirm GET /agents, GET /users succeed and populate UI.
3. Select demo user or the user from /users list.
4. Click a session from sessions list (GET /session/{session_id}); verify conversation_history and active_interaction_data render.
5. Compose a new query in QueryComposer and send. Confirm HTTP 200 response contains interaction_id and session_id. Confirm the session view shows the new active interaction and live activity entries stream in.


* Automated tests (suggested):
* Component tests for ActivityTimeline rendering with the example entries provided in `docs/FRONTEND_SUPERAGENT_CONTRACT.md`.
* Integration test that mocks API responses for /agents, /user, /session, and verifies UI updates.



Developer notes (frontend)

* Do not attempt to convert Redis-style activity entries into OpenAI messages - render them as-is.
* Use optimistic UI for user_activity immediately after POST /query to improve perceived latency.
* Keep poll frequency configurable and back off when fulfillment_status == "complete".

Appendix: verbatim examples (copied from contract)

* user_activity example

```json
{
  "type": "user_activity",
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "interaction_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "activity_type": "userQuery",
  "agent_name": null,
  "body": { "user_query": "Check anomalies in user table", "content": "Check anomalies in user table" },
  "timestamp": "2026-03-10T12:00:00.000Z"
}

```

* superAgentSelection example

```json
{
  "type": "llm_activity",
  "activity_id": "22222222-2222-2222-2222-222222222222",
  "interaction_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "activity_type": "superAgentSelection",
  "agent_name": "SUPER_AGENT",
  "body": { "agent": "DQ", "reasoning": "Based on keywords: anomalies, database, use DQ" },
  "timestamp": "2026-03-10T12:00:01.000Z"
}

```

* reasoningContent example

```json
{
  "type": "llm_activity",
  "activity_id": "33333333-3333-3333-3333-333333333333",
  "interaction_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "activity_type": "reasoningContent",
  "agent_name": "DQ",
  "body": { "reasoning_content": "I will check the users table for NULLs and extreme values..." },
  "timestamp": "2026-03-10T12:00:02.000Z"
}

```

* GET /user example

```json
[
  { "session_id": "550e8400-e29b-41d4-a716-446655440000", "heading": "Check anomalies in user table" },
  { "session_id": "550e8400-e29b-41d4-a716-446655440001", "heading": "How many active users today?" }
]

```

* GET /users example

```json
[
  { "user_id": "00000000-0000-0000-0000-000000000001", "session_count": 4 },
  { "user_id": "11111111-1111-1111-1111-111111111111", "session_count": 2 }
]

```

* GET /agents example

```json
[
  { "agent_name": "DQ", "agent_description": "Data quality agent", "agent_endpoint": "[https://dq-agent.example.com/SuperAgent](https://dq-agent.example.com/SuperAgent)" },
  { "agent_name": "SME", "agent_description": "Subject matter expert", "agent_endpoint": "[https://sme-agent.example.com/SuperAgent](https://sme-agent.example.com/SuperAgent)" }
]

```

* GET /agents/{agent_name} example

```json
{ "agent_name": "DQ", "agent_description": "Data quality agent", "agent_endpoint": "[https://dq-agent.example.com/SuperAgent](https://dq-agent.example.com/SuperAgent)" }

```

# Frontend Implementation Plan — SuperAgent Endpoints (Updated: Agents Lazyload)

Reference: `docs/FRONTEND_SUPERAGENT_CONTRACT.md`

Note: Backend is already implemented and running. This plan covers only frontend deliverables and specifically updates the Agents picker behavior in `src/App.tsx`: drop hard-coded agent options, lazy-load `/agents` after initial page render, and keep the page interactive while agents load. Use the demo user id and no auth.

Key change requested

* Remove hard-coded agent options in the UI and pull the agent list from GET /agents.
* Do not block initial page load for the network call - perform a lazyload after first paint (use requestIdleCallback fallback to setTimeout).
* Keep the union type used in the code as:
* `AgentMode = "AUTO" | "SME" | "OPS" | "DQ";`
and map fetched agent names to this enum where possible (use uppercase names). If backend returns agent names outside this set, fall back to "AUTO" for selection and log a warning.


* Display the "Auto" option as "AUTO" in the dropdown, but when POSTing to the backend send "Auto" (capital A, rest lowercase) because the backend expects that exact value for automatic selection.

Environment / configuration reminder

* Use env var: VITE_SUPERAGENT_API_URL (or REACT_APP_SUPERAGENT_API_URL) and never hard-code endpoints in components. Example usage in code: `const API = process.env.VITE_SUPERAGENT_API_URL || 'http://localhost:3000';`

Implementation details for `src/App.tsx` (exact changes)

1. Add API helper for agents

* Create a small API helper (can colocate in `src/App.tsx` or extract to `src/lib/api.ts`):
* `getAgents(): fetch(`${API}/agents`).then(res => res.json())`



2. Lazyload agents after initial mount

* In `src/App.tsx`:
* Keep the page render immediate. Do NOT await agents before rendering.
* Add state: `const [remoteAgents, setRemoteAgents] = useState<string[]>([]); const [agentsLoading, setAgentsLoading] = useState(false);`
* On mount schedule lazy fetch:
* Use requestIdleCallback when available to avoid janking the main thread:





```ts
// language.declaration()
useEffect(() => {
  const load = () => {
    setAgentsLoading(true);
    getAgents()
      .then((items) => {
        // items: Array<{agent_name: string, ...}>
        const names = (items || []).map((a: any) => String(a.agent_name).toUpperCase());
        setRemoteAgents(names);
      })
      .catch((err) => {
        console.error('Failed to load agents', err);
        setRemoteAgents([]);
      })
      .finally(() => setAgentsLoading(false));
  };

  if ('requestIdleCallback' in window) {
    // @ts-ignore - DOM types may not have this in some setups
    const id = (window as any).requestIdleCallback(load, { timeout: 2000 });
    return () => (window as any).cancelIdleCallback(id);
  }

  const timer = window.setTimeout(load, 500);
  return () => clearTimeout(timer);
}, []);

```

* This ensures the network call runs after paint and will not stall initial rendering.

3. Derive MODE_OPTIONS dynamically

* Replace the static `MODE_OPTIONS` constant with a derived value in the component based on `remoteAgents`:
* `const derivedModes: AgentMode[] = ['AUTO', ...remoteAgents.filter(name => ['AUTO', 'SME', 'OPS', 'DQ'].includes(name)) as AgentMode[]];`


* Use `derivedModes` for rendering the DropdownMenu.

4. Normalizing agent values for display vs backend

* Display mode strings as uppercase ("AUTO", "DQ", ...).
* On POST /query convert selected mode to backend value:
* If selected === 'AUTO' -> send 'Auto'
* Else send capitalized as returned by backend (e.g., 'DQ' -> 'DQ')


* Example helper:

```ts
// language.declaration()
function toBackendAgent(selected: AgentMode | string) {
  if (String(selected).toUpperCase() === 'AUTO') return 'Auto';
  return String(selected);
}

```

5. UX considerations

* While agents are loading, show a lightweight spinner or "Agents: loading..." text in the dropdown trigger. Do not block user interactions.
* If agent list fetch fails, fall back to the built-in `['AUTO', 'SME', 'OPS', 'DQ']` so the user can continue.
* If a fetched agent name is not in the known AgentMode union, still show it in the dropdown but mark it as "EXPERIMENTAL" or append `(unknown)`; on selection, default to sending 'Auto' to backend and warn in console.

6. Update QueryComposer send path

* When building form data for POST /query, convert selected agent via toBackendAgent(selected) before appending to form fields.

7. Testing guidance

* Unit-test the normalization helper `toBackendAgent`.
* Integration: mock GET /agents returning the example list from the contract and verify dropdown populates with `['AUTO', 'DQ', 'SME']` (order: AUTO first, then sorted or returned order).

8. Example GET /agents response (from contract) — include verbatim in plan so implementer has perfect examples to work with:

```json
[
  { "agent_name": "DQ", "agent_description": "Data quality agent", "agent_endpoint": "[https://dq-agent.example.com/SuperAgent](https://dq-agent.example.com/SuperAgent)" },
  { "agent_name": "SME", "agent_description": "Subject matter expert", "agent_endpoint": "[https://sme-agent.example.com/SuperAgent](https://sme-agent.example.com/SuperAgent)" }
]

```

9. Concrete code pointers in this repo

* Update: `src/App.tsx`
* Remove `const MODE_OPTIONS: AgentMode[] = ['AUTO', 'SME', 'OPS', 'DQ'];` and replace with dynamic derivedModes state as described.
* Add the lazy-loading useEffect and getAgents helper.
* Use derivedModes when rendering the dropdown menu items and maintain `mode` state as before.


* Optional helper file: `src/lib/api.ts` with exported `getAgents()` and other API helpers.

Appendix: Implementation checklist (frontend-only)

* [ ] Add VITE_SUPERAGENT_API_URL to .env
* [ ] Implement `getAgents()` client helper
* [ ] Add lazy load useEffect in `src/App.tsx` to fetch agents after first paint
* [ ] Derive dropdown options from fetched agents with `AUTO` at top
* [ ] Display loading state but do not block page load
* [ ] Convert selected mode to backend value with `toBackendAgent` when POSTing
* [ ] Add tests for normalization and dropdown population

---

