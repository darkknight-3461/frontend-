import { useChatStore } from "../../stores/chatStore";
import { ChevronDown, ChevronRight, CheckCircle2, Circle, PlayCircle, XCircle } from "lucide-react";

export function ProcessDropdown() {
  const liveTask = useChatStore(s => s.liveTask);
  const setProcessDropdownOpen = useChatStore(s => s.setProcessDropdownOpen);

  if (!liveTask) return null;

  const { status, process_dropdown_open, selected_mcps, todos, reasoning_tokens } = liveTask;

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
          
          {/* Routing Decision */}
          {selected_mcps.length > 0 && (
            <div className="font-mono text-sm">
              <span className="text-cloud">Routing rationale: </span>
              <span className="text-chalk mt-1">Using agents [{selected_mcps.join(", ").toUpperCase()}] for query processing.</span>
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
                <span className="text-mist font-body leading-relaxed">{reasoning_tokens}</span>
             </div>
          )}
        </div>
      )}
    </div>
  );
}
