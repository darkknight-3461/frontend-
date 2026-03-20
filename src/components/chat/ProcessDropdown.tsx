import { useChatStore } from "../../stores/chatStore";
import { ChevronDown, ChevronRight, CheckCircle2, Circle, PlayCircle, XCircle } from "lucide-react";
import { useFakeGeneration } from "../../hooks/useFakeGeneration";

export function ProcessDropdown() {
  const liveTask = useChatStore(s => s.liveTask);
  const setProcessDropdownOpen = useChatStore(s => s.setProcessDropdownOpen);
  // Hooks must be called unconditionally; keep order stable even while liveTask is null.
  const animatedReasoning = useFakeGeneration(liveTask?.reasoning_tokens ?? "", {
    enabled: !!liveTask,
  });

  if (!liveTask) return null;

  const { status, process_dropdown_open, selected_mcps, todos, reasoning_tokens, processEvents } = liveTask;

  const getTodoTitle = (todoId: string | undefined) => {
    if (!todoId) return "";
    return todos.find((t) => t.id === todoId)?.title ?? todoId;
  };

  const planningMessage = (() => {
    const planningEvent = [...processEvents].reverse().find((e) => e.type === "planning_started");
    const payload = planningEvent?.payload as any;
    return typeof payload?.message === "string" ? payload.message : null;
  })();

  const routingRationale = (() => {
    const routingEvent = [...processEvents].reverse().find((e) => e.type === "routing");
    const payload = routingEvent?.payload as any;
    return typeof payload?.rationale === "string" ? payload.rationale : null;
  })();

  const getStatusIcon = (todoStatus: string) => {
    switch (todoStatus) {
      case "done": return <CheckCircle2 className="w-4 h-4 text-success" />;
      case "running": return <PlayCircle className="w-4 h-4 text-warning animate-pulse" />;
      case "failed": return <XCircle className="w-4 h-4 text-error" />;
      case "skipped": return <Circle className="w-4 h-4 text-smoke" />;
      default: return <Circle className="w-4 h-4 text-smoke" />;
    }
  };

  return (
    <div className="ml-11 mb-6 border border-zinc bg-ash rounded-xl p-0 overflow-hidden shadow-lg shadow-black/40 transition-all">
      <div 
        onClick={() => setProcessDropdownOpen(!process_dropdown_open)}
        className="p-3 bg-zinc/30 border-b border-zinc flex justify-between items-center cursor-pointer hover:bg-zinc/50 transition-colors"
      >
        <span className="font-medium text-sm flex items-center gap-2 text-chalk">
          {process_dropdown_open ? <ChevronDown className="w-4 h-4 text-mist" /> : <ChevronRight className="w-4 h-4 text-mist" />}
          Process
          <span className={`ml-2 text-xs font-mono px-2 py-0.5 rounded ${status === 'done' ? 'bg-success/10 text-success' : status === 'error' ? 'bg-error/10 text-error' : 'bg-warning/10 text-warning'}`}>
            {status}
          </span>
        </span>
      </div>

      {process_dropdown_open && (
        <div className="p-4 space-y-4">
          <div className="border border-zinc bg-slate/50 p-3 rounded-lg">
            <h4 className="text-xs uppercase font-semibold text-mist mb-3 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-crimson animate-pulse" />
              Stream trace
            </h4>
            <div className="space-y-2 text-sm font-mono">
              {processEvents.length === 0 ? (
                <div className="text-smoke">Waiting for events...</div>
              ) : (
                processEvents.map((ev) => {
                  const payload = ev.payload as any;
                  switch (ev.type) {
                    case "planning_started":
                      return (
                        <div key={ev.seq} className="flex gap-2 items-start text-cloud">
                          <span className="text-xs text-crimson font-semibold">•</span>
                          <span>{planningMessage ?? "Analysing your query..."}</span>
                        </div>
                      );
                    case "routing":
                      return (
                        <div key={ev.seq} className="flex gap-2 items-start text-cloud">
                          <span className="text-xs text-crimson font-semibold">→</span>
                          <span>
                            Routing to{" "}
                            <span className="text-chalk">
                              {(payload?.selected_mcps ?? selected_mcps).join(", ").toUpperCase()}
                            </span>
                            {typeof payload?.rationale === "string" ? (
                              <span className="block mt-1 text-sm text-smoke whitespace-pre-wrap">
                                {payload.rationale}
                              </span>
                            ) : null}
                          </span>
                        </div>
                      );
                    case "plan_created":
                      return (
                        <div key={ev.seq} className="flex gap-2 items-start text-cloud">
                          <span className="text-xs text-crimson font-semibold">✓</span>
                          <span>
                            Plan created{" "}
                            <span className="text-smoke">
                              ({typeof payload?.todos?.length === "number" ? payload.todos.length : todos.length} todos)
                            </span>
                          </span>
                        </div>
                      );
                    case "todo_started":
                      return (
                        <div key={ev.seq} className="flex gap-2 items-start text-cloud">
                          <span className="text-xs text-warning font-semibold">◌</span>
                          <span>{getTodoTitle(payload?.id)} started</span>
                        </div>
                      );
                    case "todo_completed":
                      return (
                        <div key={ev.seq} className="flex gap-2 items-start text-cloud">
                          <span className="text-xs text-success font-semibold">✓</span>
                          <span>
                            {getTodoTitle(payload?.id)} completed
                            {typeof payload?.result_preview === "string" ? (
                              <span className="block mt-1 text-sm text-smoke whitespace-pre-wrap">
                                {payload.result_preview}
                              </span>
                            ) : null}
                          </span>
                        </div>
                      );
                    case "todo_failed":
                      return (
                        <div key={ev.seq} className="flex gap-2 items-start text-cloud">
                          <span className="text-xs text-error font-semibold">✗</span>
                          <span>
                            {getTodoTitle(payload?.id)} failed
                            {typeof payload?.error === "string" ? (
                              <span className="block mt-1 text-sm text-smoke whitespace-pre-wrap">
                                {payload.error}
                              </span>
                            ) : null}
                          </span>
                        </div>
                      );
                    case "todo_skipped":
                      return (
                        <div key={ev.seq} className="flex gap-2 items-start text-cloud">
                          <span className="text-xs text-smoke font-semibold">—</span>
                          <span>
                            {getTodoTitle(payload?.id)} skipped
                            {typeof payload?.skip_reason === "string" ? (
                              <span className="block mt-1 text-sm text-smoke whitespace-pre-wrap">
                                {payload.skip_reason}
                              </span>
                            ) : null}
                          </span>
                        </div>
                      );
                    case "reasoning":
                      return (
                        <div key={ev.seq} className="flex gap-2 items-start text-cloud">
                          <span className="text-xs text-crimson font-semibold">…</span>
                          <span>Reasoning generated</span>
                        </div>
                      );
                    case "done":
                      return (
                        <div key={ev.seq} className="flex gap-2 items-start text-cloud">
                          <span className="text-xs text-success font-semibold">✓</span>
                          <span>Done</span>
                        </div>
                      );
                    case "error":
                      return (
                        <div key={ev.seq} className="flex gap-2 items-start text-cloud">
                          <span className="text-xs text-error font-semibold">!</span>
                          <span>
                            Error
                            {typeof payload?.detail === "string" ? (
                              <span className="block mt-1 text-sm text-smoke whitespace-pre-wrap">
                                {payload.detail}
                              </span>
                            ) : null}
                          </span>
                        </div>
                      );
                    default:
                      return null;
                  }
                })
              )}
            </div>
          </div>
          
          {/* Routing Decision */}
          {selected_mcps.length > 0 && (
            <div className="font-mono text-sm">
              <span className="text-cloud">Routing rationale: </span>
              <span className="text-chalk mt-1">
                Using agents [{selected_mcps.join(", ").toUpperCase()}] for query processing.
                {routingRationale ? (
                  <span className="block mt-2 text-sm text-smoke whitespace-pre-wrap">
                    {routingRationale}
                  </span>
                ) : null}
              </span>
            </div>
          )}

          {/* Plan & Todos */}
          {todos.length > 0 && (
            <div className="border border-zinc bg-slate/50 p-3 rounded-lg">
              <h4 className="text-xs uppercase font-semibold text-mist mb-3 flex items-center gap-2">
                {status !== 'done' && <span className="w-1.5 h-1.5 rounded-full bg-crimson animate-pulse"></span>}
                Executing Plan
              </h4>
              <ul className="space-y-3 text-sm font-mono">
                {todos.map(todo => (
                  <li key={todo.id} className={`flex flex-col gap-1 ${todo.status === 'pending' || todo.status === 'skipped' ? 'opacity-50' : ''}`}>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2 text-chalk">
                         {getStatusIcon(todo.status)} {todo.title}
                      </span>
                      <span className={`text-xs ${todo.status === 'running' ? 'text-warning animate-pulse' : 'text-smoke'}`}>
                        {todo.status === 'running' ? 'running...' : todo.status}
                      </span>
                    </div>
                    {todo.result !== undefined && todo.result !== null && (
                      <div className="ml-6 text-xs text-cloud pl-2 border-l border-zinc/50">
                        {String(todo.result)}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Reasoning Stream */}
          {reasoning_tokens && (
             <div className="text-sm border-l-2 border-crimson/50 pl-3 py-1 mt-4">
                <span className="text-cloud text-xs uppercase font-semibold block mb-1">Reasoning</span>
                <span className="text-mist font-body leading-relaxed">{animatedReasoning}</span>
             </div>
          )}
        </div>
      )}
    </div>
  );
}
