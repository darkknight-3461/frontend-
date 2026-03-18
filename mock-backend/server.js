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
  { id: "auto", name: "Auto", short_description: "Automatically selects the best agents", icon: "sparkles", color: "#6B7280", category: "System" },
  { id: "dq", name: "DQ", short_description: "Data Quality and Governance expert", icon: "database", color: "#3B82F6", category: "Data" },
  { id: "sme", name: "SME", short_description: "Subject matter expert on core domain", icon: "book-open", color: "#10B981", category: "Domain" },
  { id: "ops", name: "OPS", short_description: "Operations and infrastructure specialist", icon: "server", color: "#F59E0B", category: "Infrastructure" },
  { id: "risk", name: "RISK", short_description: "Risk assessment and compliance", icon: "shield-alert", color: "#EF4444", category: "Compliance" },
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

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
    // res.flush(); // Only needed with compressions
  };

  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const runSimulation = async () => {
    try {
      // 1. Planning Started
      sendEvent('planning_started', {});
      await delay(1500); // Simulate LLM thinking time
      
      // 2. Routing Decision
      const selectedMcps = ["dq", "sme"];
      sendEvent('routing', { 
        decision: "tools", 
        selected_mcps: selectedMcps, 
        rationale: "Query involves referencing specific data quality metrics on the core people domain." 
      });
      await delay(500);

      // 3. Plan Created
      const t1 = uuidv4();
      const t2 = uuidv4();
      const todos = [
        { id: t1, title: "Query Data Quality metrics for People", tool_name: "query_db", mcp_id: "dq", status: "pending", depends_on: [] },
        { id: t2, title: "Summarize domain rules matching violations", tool_name: "lookup_rules", mcp_id: "sme", status: "pending", depends_on: [t1] }
      ];
      sendEvent('plan_created', { todos });
      await delay(800);

      // 4. Execute Todo 1
      sendEvent('todo_started', { id: t1 });
      await delay(2000); // Running
      sendEvent('todo_completed', { id: t1, result_preview: "Returned 1,204 rows." });
      await delay(500);

      // 5. Execute Todo 2
      sendEvent('todo_started', { id: t2 });
      await delay(1500);
      sendEvent('todo_completed', { id: t2, result_preview: "Matched 3 active business rules." });
      await delay(1000);

      // 6. Reasoning Stream
      const reasoningTokens = "Based on the retrieved rules and data quality results, it's clear the primary issue lies in null values on the middle_name column. Formatting final response now.".split(' ');
      for (const token of reasoningTokens) {
        sendEvent('reasoning', { token: token + " " });
        await delay(50);
      }
      await delay(500);

      // 7. Final Response Stream
      const finalMarkdown = `### People Domain Quality Analysis\n\nThe data quality query returned **1,204** rows with violations.\n\n| Issue Type | Count | Severity |\n|---|---|---|\n| Null \`middle_name\` | 1,032 | Low |\n| Invalid \`dob\` | 172 | High |\n\nAll issues point to the recent **March 15th batch import**.`.split(/(\s+)/);
      
      for (const token of finalMarkdown) {
        if (token) {
           sendEvent('final_response', { token });
           await delay(30);
        }
      }
      await delay(500);

      // 8. Done
      sendEvent('done', { task_id: req.params.taskId, conversation_id: "conv_fake" });
      res.end();

    } catch (e) {
      console.error(e);
      sendEvent('error', { detail: "Internal mock server error." });
      res.end();
    }
  };

  runSimulation();
});


app.listen(PORT, () => {
  console.log(`Mock Backend running on http://localhost:${PORT}`);
});
