import { useEffect, useMemo, useState } from "react";
import { BookOpen, ChevronDown, Database, Server, ShieldAlert, Sparkles, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { getAgents } from "../../api/agents";
import type { MCPAgent } from "../../types";

function getSelectedAgents(agents: MCPAgent[], selectedIds: string[]) {
  const set = new Set(selectedIds);
  return agents.filter((a) => set.has(a.id));
}

function renderAgentIcon(agent: MCPAgent) {
  switch (agent.icon) {
    case "sparkles":
      return <Sparkles className="w-4 h-4" />;
    case "database":
      return <Database className="w-4 h-4" />;
    case "book-open":
      return <BookOpen className="w-4 h-4" />;
    case "server":
      return <Server className="w-4 h-4" />;
    case "shield-alert":
      return <ShieldAlert className="w-4 h-4" />;
    default:
      return <Sparkles className="w-4 h-4" />;
  }
}

export function AgentSelector({
  selectedAgentIds,
  onSelectedAgentIdsChange,
  disabled,
}: {
  selectedAgentIds: string[];
  onSelectedAgentIdsChange: (ids: string[]) => void;
  disabled?: boolean;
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

  const selectedAgents = useMemo(
    () => getSelectedAgents(agents, selectedAgentIds),
    [agents, selectedAgentIds],
  );
  const addableAgents = useMemo(
    () => agents.filter((a) => a.id !== "auto" && !selectedAgentIds.includes(a.id)),
    [agents, selectedAgentIds],
  );

  const removeAgent = (agentId: string) => {
    const next = selectedAgentIds.filter((id) => id !== agentId);
    onSelectedAgentIdsChange(next);
  };

  const pickAuto = () => {
    onSelectedAgentIdsChange([]);
  };

  const addAgent = (agentId: string) => {
    if (selectedAgentIds.includes(agentId)) return;
    onSelectedAgentIdsChange([...selectedAgentIds, agentId]);
  };

  return (
    <div className="flex items-center gap-2 min-w-0 w-full overflow-hidden flex-nowrap whitespace-nowrap">
      {selectedAgentIds.length === 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              disabled={disabled || loading}
              className="text-xs font-medium text-cloud hover:text-chalk px-3 py-1.5 rounded-md hover:bg-zinc transition-colors flex items-center gap-2 shrink-0 whitespace-nowrap"
            >
              Auto <ChevronDown className="w-3 h-3" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {loading ? (
              <div className="px-2 py-2 text-sm text-cloud">Loading agents...</div>
            ) : (
              addableAgents.map((agent) => (
                <DropdownMenuItem
                  key={agent.id}
                  onSelect={() => onSelectedAgentIdsChange([agent.id])}
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center border"
                      style={{ borderColor: `${agent.color}66`, background: `${agent.color}14`, color: agent.color }}
                    >
                      {renderAgentIcon(agent)}
                    </span>
                    <span className="truncate">{agent.name}</span>
                  </span>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <>
          <div className="flex items-center gap-2 min-w-0 overflow-hidden flex-1">
            {selectedAgents.slice(0, 3).map((agent) => (
              <div
                key={agent.id}
                className="flex items-center gap-2 px-2 py-1 rounded-md border border-zinc/60 bg-zinc/20 min-w-0 max-w-[140px] shrink-0"
                style={{
                  borderColor: `${agent.color}55`,
                  background: `${agent.color}10`,
                }}
              >
                <span
                  className="w-5 h-5 rounded flex items-center justify-center border"
                  style={{ borderColor: `${agent.color}66`, background: `${agent.color}14`, color: agent.color }}
                >
                  {renderAgentIcon(agent)}
                </span>
                <span className="text-xs font-medium text-chalk truncate min-w-0 leading-none">
                  {agent.name}
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => removeAgent(agent.id)}
                  className="p-0.5 rounded hover:bg-zinc/50 transition-colors shrink-0"
                  aria-label={`Remove ${agent.name}`}
                >
                  <X className="w-3 h-3 text-smoke" />
                </button>
              </div>
            ))}
            {selectedAgents.length > 3 && (
              <span className="text-xs text-smoke font-mono shrink-0 leading-none">
                +{selectedAgents.length - 3}
              </span>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                disabled={disabled || loading || addableAgents.length === 0}
                className="text-xs font-medium text-cloud hover:text-chalk px-2 py-1.5 rounded-md hover:bg-zinc transition-colors flex items-center gap-2 shrink-0 whitespace-nowrap overflow-hidden text-ellipsis"
              >
                <span className="truncate hidden sm:inline">+ Add agent</span>
                <span className="truncate sm:hidden">+ Add</span>
                <ChevronDown className="w-3 h-3 shrink-0" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 max-h-64 overflow-y-auto">
              {addableAgents.length === 0 ? (
                <div className="px-2 py-2 text-sm text-smoke">No more agents</div>
              ) : (
                addableAgents.map((agent) => (
                  <DropdownMenuItem
                    key={agent.id}
                    onSelect={() => addAgent(agent.id)}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="w-6 h-6 rounded-lg flex items-center justify-center border"
                        style={{ borderColor: `${agent.color}66`, background: `${agent.color}14`, color: agent.color }}
                      >
                      {renderAgentIcon(agent)}
                      </span>
                      <span className="truncate">{agent.name}</span>
                    </span>
                  </DropdownMenuItem>
                ))
              )}
              <DropdownMenuItem
                onSelect={pickAuto}
              >
                <span className="text-cloud">Return to Auto</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}
    </div>
  );
}

