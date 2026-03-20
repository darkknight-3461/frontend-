import { Cpu, Sparkles } from "lucide-react";
import type { MCPAgent } from "../../types";

function renderAgentIcon(iconName: string) {
  switch (iconName) {
    case "cpu":
      return <Cpu className="w-5 h-5" />;
    case "sparkles":
      return <Sparkles className="w-5 h-5" />;
    default:
      return <Cpu className="w-5 h-5" />;
  }
}

export function AgentCard({
  agent,
}: {
  agent: MCPAgent;
}) {
  const accent = agent.color;

  return (
    <div
      className="agentBeltCard group relative overflow-hidden rounded-2xl border bg-ash/40 p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.03)] backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1 cursor-default select-none"
      style={{ borderColor: `${accent}55` }}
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
    </div>
  );
}
