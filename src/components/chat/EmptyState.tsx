import { useEffect, useMemo, useState } from "react";
import { getAgents } from "../../api/agents";
import type { MCPAgent } from "../../types";
import { AgentConveyorBelt } from "./AgentConveyorBelt";

export function EmptyState({
  onExamplePromptClick,
}: {
  onExamplePromptClick: (agentId: string, prompt: string) => void;
}) {
  const [agents, setAgents] = useState<MCPAgent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        const data = await getAgents();
        if (!mounted) return;
        setAgents(data);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    run();
    return () => {
      mounted = false;
    };
  }, []);

  const visibleAgents = useMemo(() => agents.filter((a) => a.id !== "auto"), [agents]);

  return (
    <div className="w-full min-h-[60vh] flex items-center justify-center overflow-hidden overflow-x-hidden">
      <div className="relative w-full max-w-none px-0">
        <div className="absolute -inset-6 -z-10">
          <div className="absolute inset-0 bg-grid opacity-60" />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 10% 10%, rgba(200,16,46,0.18), transparent 40%), radial-gradient(circle at 90% 70%, rgba(200,16,46,0.10), transparent 45%)",
              filter: "saturate(1.1)",
            }}
          />
          <div className="absolute inset-0 animate-pulse-crimson opacity-15" />
        </div>

        <div className="relative flex flex-col items-center text-center px-0">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full border border-zinc/50 bg-ash/30 backdrop-blur-sm">
            <div className="w-8 h-8 rounded-full bg-crimson/20 border border-crimson/40 flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-crimson" />
            </div>
            <div className="text-sm text-cloud font-mono">Agent-first analysis</div>
          </div>

          <h2 className="mt-6 text-5xl sm:text-6xl font-display font-extrabold text-chalk dark:text-white leading-tight">
            Kinetic<span className="text-crimson">AI</span>
          </h2>
          <p className="mt-4 max-w-2xl text-cloud text-sm sm:text-base leading-relaxed">
            Pick an expert agent and launch an analysis in seconds. Each card below includes example prompts tailored
            to that agent.
          </p>

          <div className="mt-8 w-full">
            {loading ? (
              <div className="h-[280px] rounded-3xl border border-zinc/40 bg-zinc/10 flex items-center justify-center text-cloud text-sm font-mono">
                Loading agents...
              </div>
            ) : (
              <AgentConveyorBelt agents={visibleAgents.length ? visibleAgents : agents} onExamplePromptClick={onExamplePromptClick} />
            )}
          </div>

          <div className="mt-6 text-xs text-smoke font-mono">
            Tip: click an example prompt to prefill your question (and select the agent).
          </div>
        </div>
      </div>
    </div>
  );
}

