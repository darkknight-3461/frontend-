import { useEffect, useMemo, useRef, useState } from "react";
import { getAgents } from "../../api/agents";
import type { MCPAgent } from "../../types";
import { AgentConveyorBelt } from "./AgentConveyorBelt";
import { AgentSelector } from "./AgentSelector";
import { Send } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";

export function EmptyState({
  input,
  setInput,
  selectedMcps,
  setSelectedMcps,
  onSend,
  isSending,
  isTaskRunning,
}: {
  input: string;
  setInput: (v: string) => void;
  selectedMcps: string[];
  setSelectedMcps: (v: string[]) => void;
  onSend: () => void;
  isSending: boolean;
  isTaskRunning: boolean;
  onStop: () => void;
}) {
  const [agents, setAgents] = useState<MCPAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((s) => s.user);
  const username = user?.username || user?.full_name || "there";
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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
    return () => { mounted = false; };
  }, []);

  const visibleAgents = useMemo(() => agents.filter((a) => a.id !== "auto"), [agents]);

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto">
      {/* Subtle background glow */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 15% 20%, rgba(200,16,46,0.12), transparent 40%), radial-gradient(circle at 85% 75%, rgba(200,16,46,0.07), transparent 45%)",
          }}
        />
      </div>

      {/* 1. Badge + Title + Greeting */}
      <div className="flex flex-col items-center text-center px-6 pt-12 pb-6 gap-6">
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-zinc/50 bg-ash/40 backdrop-blur-sm">
          <img src="/hsbc-icon.svg" alt="HSBC" className="w-6 h-6 object-contain" />
          <span className="text-sm text-cloud font-mono">Agentic Initiative</span>
        </div>

        <div>
          <h1 className="text-5xl sm:text-6xl font-display font-extrabold text-chalk leading-tight">
            Kinetic<span className="text-crimson">AI</span>
          </h1>
          <p className="mt-3 text-lg sm:text-xl text-cloud leading-snug">
            Hi, {username} — how can we{" "}
            <span
              className="font-extrabold tracking-tight text-crimson"
              style={{
                textShadow: "0 0 24px rgba(200,16,46,0.55), 0 0 6px rgba(200,16,46,0.4)",
              }}
            >
              SUPER CHARGE
            </span>{" "}
            you today?
          </p>
        </div>
      </div>

      {/* 2. Inline Chat Input (static, not absolutely positioned) */}
      <div className="px-6 max-w-3xl mx-auto w-full pb-8">
        <div className="border border-zinc bg-slate rounded-2xl shadow-xl shadow-black/50 overflow-hidden transition-all focus-within:ring-1 focus-within:ring-crimson focus-within:border-crimson">
          <div className="px-3 pt-4 pb-2">
            <textarea
              ref={textareaRef}
              className="w-full bg-transparent resize-none px-2 py-0 min-h-[96px] focus:outline-none text-chalk placeholder:text-mist leading-6"
              placeholder="Ask anything about your data..."
              rows={4}
              value={input}
              disabled={isSending || isTaskRunning}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  onSend();
                }
              }}
            />
          </div>
          <div className="flex items-center justify-between px-3 pb-3 gap-3">
            <AgentSelector
              selectedAgentIds={selectedMcps}
              onSelectedAgentIdsChange={setSelectedMcps}
              disabled={isSending || isTaskRunning}
            />
            <button
              onClick={onSend}
              disabled={isSending || isTaskRunning}
              className="w-10 h-10 shrink-0 rounded-xl bg-crimson hover:bg-crimson-dim text-white flex items-center justify-center transition-colors shadow-lg shadow-crimson/25 disabled:opacity-50"
              aria-label="Send message"
            >
              {isSending ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
        <p className="text-center text-xs text-smoke mt-3">
          KineticAI can make mistakes. Verify important information.
        </p>
      </div>

      {/* 3. Agent Conveyor Belt */}
      <div className="w-full pb-6">
        {loading ? (
          <div className="h-[180px] mx-6 rounded-3xl border border-zinc/40 bg-zinc/10 flex items-center justify-center text-cloud text-sm font-mono">
            Loading agents...
          </div>
        ) : (
          <AgentConveyorBelt agents={visibleAgents.length ? visibleAgents : agents} />
        )}
      </div>
    </div>
  );
}
