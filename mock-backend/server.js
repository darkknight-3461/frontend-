import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const PORT = 8000;

app.use(cors());
app.use(express.json());

// --- Mock Data ---

const MOCK_USER = {
  id: "u123",
  username: "demo_user",
  full_name: "Demo User",
  role: "admin",
  mcp_agent_ids: ["dq", "sme", "ops", "risk"],
};

const MOCK_AGENTS = [
  {
    id: "dq",
    name: "DQ",
    short_description: "Data quality checks: nulls, constraints, and governance controls",
    description: "Data quality checks: nulls, constraints, and governance controls",
    icon: "database",
    color: "#2563EB",
    category: "data",
  },
  {
    id: "sme",
    name: "SME",
    short_description: "Subject matter expert: interprets domain rules and meaning",
    description: "Subject matter expert: interprets domain rules and meaning",
    icon: "book-open",
    color: "#10B981",
    category: "domain",
  },
  {
    id: "ops",
    name: "OPS",
    short_description: "Operations & execution support: run plans safely and reliably",
    description: "Operations & execution support: run plans safely and reliably",
    icon: "server",
    color: "#F59E0B",
    category: "infrastructure",
  },
  {
    id: "risk",
    name: "RISK",
    short_description: "Risk & compliance guardrails: policies, safety, and auditability",
    description: "Risk & compliance guardrails: policies, safety, and auditability",
    icon: "shield-alert",
    color: "#EF4444",
    category: "compliance",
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
  // Accept anything
  res.json({
    access_token: "mock_access_token_" + uuidv4(),
    refresh_token: "mock_refresh_token_" + uuidv4(),
    token_type: "bearer",
    user: MOCK_USER
  });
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
  setTimeout(() => res.json(MOCK_AGENTS), 500); // Simulate network delay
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
