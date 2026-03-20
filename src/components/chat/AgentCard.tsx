import { BookOpen, Database, Server, ShieldAlert, Sparkles } from "lucide-react";
import type { MCPAgent } from "../../types";

const examplePromptsByAgentId: Record<string, string[]> = {
  dq: [
    "Describe the People collection and flag NULL/invalid fields",
    "Show open incidents caused by data quality regressions",
    "Summarize which columns drive the highest governance risk",
  ],
  sme: [
    "Interpret the domain rules behind this data and explain why records fail",
    "What does 'open' mean in this SLA context, and what changes it?",
    "Create a plain-English breakdown of key business constraints",
  ],
  ops: [
    "How would you operationally validate and monitor this pipeline?",
    "Generate a runbook checklist for safe re-processing and rollback",
    "Which metrics should alert ops within 15 minutes of failure?",
  ],
  risk: [
    "Perform a risk assessment for governance violations and propose mitigations",
    "List compliance gaps and the evidence required for auditability",
    "Draft a remediation plan with measurable controls and owners",
  ],
  auto: [
    "Route this query to the best experts and explain your choices",
    "Summarize what data and tools are needed to answer this safely",
    "Produce an action plan based on likely data quality issues",
  ],
};

function renderAgentIcon(iconName: string) {
  switch (iconName) {
    case "sparkles":
      return <Sparkles className="w-5 h-5" />;
    case "database":
      return <Database className="w-5 h-5" />;
    case "book-open":
      return <BookOpen className="w-5 h-5" />;
    case "server":
      return <Server className="w-5 h-5" />;
    case "shield-alert":
      return <ShieldAlert className="w-5 h-5" />;
    default:
      return <Sparkles className="w-5 h-5" />;
  }
}

export function AgentCard({
  agent,
  onExamplePromptClick,
}: {
  agent: MCPAgent;
  onExamplePromptClick: (agentId: string, prompt: string) => void;
}) {
  const accent = agent.color;
  const examples = examplePromptsByAgentId[agent.id] ?? [
    `Use ${agent.name} to answer: Describe the relevant dataset and key constraints`,
    `Generate a plan using ${agent.name} and list the next best steps`,
  ];

  return (
    <div
      className="agentBeltCard group relative overflow-hidden rounded-2xl border bg-ash/40 p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.03)] backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1"
      style={{
        borderColor: `${accent}55`,
      }}
    >
      <div
        className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 20% 10%, ${accent}33, transparent 45%), radial-gradient(circle at 90% 85%, ${accent}22, transparent 50%)`,
        }}
      />

      <div className="relative flex items-start gap-4">
        <div
          className="shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{
            background: `${accent}18`,
            border: `1px solid ${accent}55`,
            boxShadow: `0 0 0 6px ${accent}10`,
          }}
        >
          <div style={{ color: accent }}>{renderAgentIcon(agent.icon)}</div>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <h3 className="font-display text-chalk text-lg truncate">{agent.name}</h3>
            <span
              className="text-[11px] font-mono px-2 py-0.5 rounded-full border"
              style={{
                borderColor: `${accent}66`,
                color: `${accent}`,
                background: `${accent}10`,
              }}
            >
              {agent.category}
            </span>
          </div>
          <p className="mt-2 text-sm text-cloud leading-relaxed line-clamp-3">
            {agent.short_description ?? ""}
          </p>
        </div>
      </div>

      <div className="relative mt-4">
        <div className="text-[11px] uppercase tracking-wider text-mist font-semibold mb-2">
          Example prompts
        </div>
        <div className="space-y-2">
          {examples.slice(0, 3).map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onExamplePromptClick(agent.id, prompt)}
              className="w-full text-left text-sm text-chalk rounded-xl px-3 py-2 border border-zinc/40 bg-zinc/10 hover:bg-zinc/20 transition-colors cursor-pointer"
              style={{
                borderColor: `${accent}33`,
              }}
            >
              <span className="font-mono text-[12px] text-cloud mr-2">{String(idx + 1).padStart(2, "0")}</span>
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

