import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const PORT = 8000;

app.use(cors());
app.use(express.json());

// --- Mock Data ---

// In-memory user store: tracks onboarding statuses per user
const mockUsers = new Map();

const MOCK_AGENTS_IDS = ["60affdbbab755e0c14458d87", "60b155ddab755e0c1455df4a", "69b189afab755e0c140383cf"];

const MOCK_USER_BASE = {
  id: "u123",
  username: "demo_user",
  email: "demo@kineticai.com",
  full_name: "Demo User",
  role: "admin",
  mcp_agent_ids: MOCK_AGENTS_IDS,
  project_ids: ["proj_alpha", "proj_beta"],
  onboarding_status: "complete",
};

// Seed the default demo user
mockUsers.set("demo_user", { ...MOCK_USER_BASE });

const MOCK_AGENTS = [
  {
    id: "60affdbbab755e0c14458d87",
    name: "DB",
    short_description: "Generic Database Agent that can perform any task related to databases. Database is mongo db",
    description: "Generic Database Agent that can perform any task related to databases. Database is mongo db",
    icon: "cpu",
    color: "#CB102E",
    category: "data",
    onboarding_schema: [
      { name: "Database Management System", type: "select", options: ["MySQL", "PostgreSQL", "MongoDB", "SQLite", "MariaDB", "Oracle", "SQL Server", "CockroachDB"] },
      { name: "Database Name", type: "text_input" },
      { name: "Database Host", type: "text_input" },
      { name: "Database Username", type: "text_input" },
      { name: "Database Password", type: "password" },
      { name: "Database Port", type: "text_input" },
    ],
  },
  {
    id: "60b155ddab755e0c1455df4a",
    name: "OPS",
    short_description: "Generic Service Management agent that can resolve any production incidents",
    description: "Generic Service Management agent that can resolve any production incidents",
    icon: "cpu",
    color: "#CB102E",
    category: "data",
    onboarding_schema: [
      { name: "Username", type: "text_input" },
      { name: "Password", type: "password" },
    ],
  },
  {
    id: "69b189afab755e0c140383cf",
    name: "SME",
    short_description: "The Project SME Agent will act as a trusted, authoritative, and always-available Project Subject Matter Expert, enabling engineers, analysts, QA, and support teams to understand how the system works, why it was designed that way, and where to look—without depending on a small set of human SMEs.",
    description: "The Project SME Agent will act as a trusted, authoritative, and always-available Project Subject Matter Expert.",
    icon: "cpu",
    color: "#CB102E",
    category: "data",
    onboarding_schema: [],
  },
];

const MOCK_PROJECTS = [
  {
    project_id: "proj_alpha",
    name: "Alpha Project",
    mcp_agent_ids: ["60affdbbab755e0c14458d87", "69b189afab755e0c140383cf"],
  },
  {
    project_id: "proj_beta",
    name: "Beta Project",
    mcp_agent_ids: ["60b155ddab755e0c1455df4a"],
  },
  {
    project_id: "proj_gamma",
    name: "Gamma Project",
    mcp_agent_ids: ["60affdbbab755e0c14458d87", "60b155ddab755e0c1455df4a", "69b189afab755e0c140383cf"],
  },
];

let mockConversations = [
  {
    id: "conv_1",
    user_id: "u123",
    title: "SLA breach report",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    messages: [
      { id: "msg_user_1", role: "user", content: "Show me the SLA breaches from yesterday", timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2.1).toISOString() },
      { id: "msg_ast_1", role: "assistant", content: "There were 3 SLA breaches yesterday...", timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), selected_mcps: ["ops"] }
    ]
  },
  {
    id: "conv_2",
    user_id: "u123",
    title: "People collection metrics",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    messages: []
  }
];

// Persist task-specific selection so the SSE stream can reflect /chat request body.
// This is only for the mock server (in-memory, resets on server restart).
const taskSelections = new Map();


// --- Endpoints ---

// Auth
app.post('/auth/login', (req, res) => {
  const { username } = req.body || {};
  // Return existing user or the seeded demo user, always with complete status (mock)
  const existingUser = mockUsers.get(username) || { ...MOCK_USER_BASE };
  const user = { ...existingUser, username: username || existingUser.username, onboarding_status: 'complete' };
  res.json({
    access_token: "mock_access_token_" + uuidv4(),
    refresh_token: "mock_refresh_token_" + uuidv4(),
    token_type: "bearer",
    user,
  });
});

app.post('/registration', (req, res) => {
  const { email, username, password } = req.body || {};
  if (!username) return res.status(400).json({ error: 'username is required' });

  const newUser = {
    id: "u_" + uuidv4(),
    username,
    email: email || '',
    full_name: username,
    role: "user",
    mcp_agent_ids: [],
    project_ids: [],
    onboarding_status: 'incomplete',
  };
  mockUsers.set(username, newUser);

  res.json({
    access_token: "mock_access_token_" + uuidv4(),
    refresh_token: "mock_refresh_token_" + uuidv4(),
    token_type: "bearer",
    user: newUser,
  });
});

// Submit onboarding (creates/joins project) — 5-second mock admin approval timer
app.post('/auth/submit-onboarding', (req, res) => {
  const { username, project_id } = req.body || {};
  const user = mockUsers.get(username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.onboarding_status = 'pending_approval';
  if (project_id) user.project_ids = [project_id];
  mockUsers.set(username, user);

  console.log(`[Mock] ${username} submitted onboarding. Starting 5s approval timer...`);

  // Simulate admin approval after 5 seconds
  setTimeout(() => {
    const u = mockUsers.get(username);
    if (u) {
      u.onboarding_status = 'complete';
      u.mcp_agent_ids = MOCK_AGENTS_IDS;
      mockUsers.set(username, u);
      console.log(`[Mock] ${username} approved! onboarding_status -> complete`);
    }
  }, 5000);

  res.json({ ...user });
});

// Poll current user status (used by PendingApprovalPage polling)
app.get('/auth/me', (req, res) => {
  // Extract username from Bearer token (mock: token contains username via basic lookup)
  // For simplicity, accept ?username= query param
  const { username } = req.query;
  if (!username) return res.status(400).json({ error: 'username query param required' });
  const user = mockUsers.get(username);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

app.post('/auth/refresh', (req, res) => {
  res.json({
    access_token: "new_mock_access_token_" + uuidv4(),
    refresh_token: "new_mock_refresh_token_" + uuidv4(),
    token_type: "bearer"
  });
});

// Agents
app.get('/agents', (req, res) => {
  setTimeout(() => res.json(MOCK_AGENTS), 500);
});

// Projects
app.get('/projects/all', (req, res) => {
  setTimeout(() => res.json(MOCK_PROJECTS), 300);
});

// Conversations
app.get('/conversations', (req, res) => {
  const summaries = mockConversations.map(c => ({
    id: c.id,
    title: c.title,
    updated_at: c.updated_at,
    message_count: c.messages?.length || 0
  }));
  setTimeout(() => res.json(summaries), 300);
});

app.post('/conversations', (req, res) => {
  const newConv = req.body;
  if (!newConv || !newConv.id) {
    return res.status(400).json({ error: "Invalid conversation data" });
  }

  const existingIndex = mockConversations.findIndex(c => c.id === newConv.id);
  if (existingIndex >= 0) {
    mockConversations[existingIndex] = { ...mockConversations[existingIndex], ...newConv };
  } else {
    mockConversations.unshift(newConv);
  }

  res.json(newConv);
});

// Fetch single conversation details
app.get('/conversations/:id', (req, res) => {
  const conv = mockConversations.find(c => c.id === req.params.id);
  if (conv) {
    setTimeout(() => res.json(conv), 400);
  } else {
    res.status(404).json({ error: "Conversation not found" });
  }
});

app.get('/chat/:id', (req, res) => {
  const conv = mockConversations.find(c => c.id === req.params.id);
  if (conv) {
    setTimeout(() => res.json(conv), 400);
  } else {
    res.status(404).json({ error: "Conversation not found" });
  }
});

app.post('/chat', (req, res) => {
  const { query, mcp_ids, conversation_id } = req.body;
  const taskId = "task_" + uuidv4();
  const convId = conversation_id || "conv_" + uuidv4();
  const selectedMcps = Array.isArray(mcp_ids) ? mcp_ids : [];
  taskSelections.set(taskId, { selectedMcps, conversationId: convId });
  
  if (!conversation_id) {
     mockConversations.unshift({
       id: convId,
       user_id: MOCK_USER.id,
       title: query.substring(0, 30) + "...",
       created_at: new Date().toISOString(),
       updated_at: new Date().toISOString(),
       messages: [{ id: "msg_" + uuidv4(), role: "user", content: query, timestamp: new Date().toISOString() }]
     });
  } else {
     const conv = mockConversations.find(c => c.id === convId);
     if (conv) {
        conv.messages.push({ id: "msg_" + uuidv4(), role: "user", content: query, timestamp: new Date().toISOString() });
        conv.updated_at = new Date().toISOString();
     }
  }

  // The frontend will now connect to /chat/:taskId/stream
  res.json({ task_id: taskId, conversation_id: convId });
});

// SSE Stream
app.get('/chat/:taskId/stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  const selection = taskSelections.get(req.params.taskId)?.selectedMcps ?? [];
  const selectedMcps = selection.length ? selection : ["dq", "sme"];

  // Match the screenshot output format:
  // - each line is prefixed with `data:`
  // - embedded payload includes `id:`, `event:`, and `data:` lines
  // - event name uses `SSEEventType.<UPPER_SNAKE>`
  let eventId = 0;
  const sendEvent = (event, data) => {
    const sseEventType = `SSEEventType.${String(event).toUpperCase()}`;
    res.write(`data: id: ${eventId}\n`);
    res.write(`data: event: ${sseEventType}\n`);
    res.write(`data: data: ${JSON.stringify(data)}\n\n`);
    eventId += 1;
    // res.flush(); // Only needed with compressions
  };

  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const runSimulation = async () => {
    try {
      // 1. Planning Started
      sendEvent('planning_started', { message: "KineticAI is analysing your query..." });
      await delay(1500); // Simulate LLM thinking time
      
      // 2. Routing Decision
      const primaryAgent = selectedMcps[0] ?? "dq";
      const rationaleByAgent = {
        dq: "Query requires data-quality validation and governance checks on the core people domain.",
        sme: "Query depends on domain rules to interpret meaning and ensure correct business-context reasoning.",
        ops: "Query needs operational validation and a safe execution/runbook plan.",
        risk: "Query requires risk & compliance guardrails with evidence for auditability.",
      };
      const rationale =
        rationaleByAgent[primaryAgent] ??
        "Query requires expert routing to the most relevant agents to answer accurately.";
      sendEvent('routing', { 
        decision: "tools", 
        selected_mcps: selectedMcps, 
        rationale: rationale
      });
      await delay(500);

      // 3. Plan Created
      const plannedAgents = selectedMcps.length ? selectedMcps : ["dq", "sme"];
      const todoAgents = plannedAgents.slice(0, 3);
      while (todoAgents.length < 2) todoAgents.push(plannedAgents[0]);

      const todoIds = todoAgents.map(() => uuidv4());

      const metaByAgent = {
        dq: {
          title: "Query Data Quality metrics for People",
          tool_name: "query_db",
          result_preview: "Returned 1,204 rows.",
        },
        sme: {
          title: "Summarize domain rules matching violations",
          tool_name: "lookup_rules",
          result_preview: "Matched 3 active business rules.",
        },
        ops: {
          title: "Operationally validate pipeline health and remediation readiness",
          tool_name: "ops_validation",
          result_preview: "Validated 27 operational checks and readiness signals.",
        },
        risk: {
          title: "Assess governance risk and propose mitigations",
          tool_name: "risk_assessment",
          result_preview: "Identified 4 high-impact governance risks with recommended controls.",
        },
      };

      const todos = todoAgents.map((agentId, idx) => {
        const meta = metaByAgent[agentId] ?? metaByAgent["dq"];
        const depends_on = idx === 0 ? [] : [todoIds[idx - 1]];
        return {
          id: todoIds[idx],
          title: meta.title,
          tool_name: meta.tool_name,
          mcp_id: agentId,
          parameters: {},
          depends_on,
          status: "pending",
        };
      });
      sendEvent('plan_created', { todos });
      await delay(800);

      // 4. Execute Todos
      for (let i = 0; i < todos.length; i++) {
        const todo = todos[i];
        sendEvent('todo_started', { id: todo.id });
        await delay(i === 0 ? 2000 : 1500); // Running

        const meta = metaByAgent[todo.mcp_id] ?? metaByAgent["dq"];
        sendEvent('todo_completed', { id: todo.id, result_preview: meta.result_preview });

        await delay(i === 0 ? 500 : 1000);
      }

      // 6. Reasoning Stream
      const reasoningBlock =
        "Based on the retrieved rules and data quality results, it's clear the primary issue lies in null values on the middle_name column. Formatting final response now.";
      sendEvent('reasoning', { token: reasoningBlock });
      await delay(500);

      // 7. Final Response Stream
      const finalMarkdown =
        `### People Domain Quality Analysis\n\nThe data quality query returned **1,204** rows with violations.\n\n| Issue Type | Count | Severity |\n|---|---|---|\n| Null \`middle_name\` | 1,032 | Low |\n| Invalid \`dob\` | 172 | High |\n\nAll issues point to the recent **March 15th batch import**.`;
      sendEvent('final_response', { token: finalMarkdown });
      await delay(500);

      // 8. Done
      const doneConversationId = taskSelections.get(req.params.taskId)?.conversationId ?? "conv_fake";
      sendEvent('done', { task_id: req.params.taskId, conversation_id: doneConversationId });
      
      const conv = mockConversations.find(c => c.id === doneConversationId);
      if (conv) {
        conv.messages.push({
          id: "msg_ast_" + uuidv4(),
          role: "assistant",
          content: finalMarkdown,
          timestamp: new Date().toISOString(),
          selected_mcps: selectedMcps
        });
        conv.updated_at = new Date().toISOString();
      }

      taskSelections.delete(req.params.taskId);
      res.end();

    } catch (e) {
      console.error(e);
      sendEvent('error', { detail: "Internal mock server error." });
      taskSelections.delete(req.params.taskId);
      res.end();
    }
  };

  runSimulation();
});


app.listen(PORT, () => {
  console.log(`Mock Backend running on http://localhost:${PORT}`);
});
