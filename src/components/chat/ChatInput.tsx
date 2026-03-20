import { useRef } from "react";
import { Send, StopCircle } from "lucide-react";
import { AgentSelector } from "./AgentSelector";

export function ChatInput({
  input,
  setInput,
  selectedMcps,
  setSelectedMcps,
  onSend,
  onStop,
  isSending,
  isTaskRunning,
}: {
  input: string;
  setInput: (v: string) => void;
  selectedMcps: string[];
  setSelectedMcps: (ids: string[]) => void;
  onSend: () => void;
  onStop: () => void;
  isSending: boolean;
  isTaskRunning: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  return (
    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-jet via-jet to-transparent pt-10">
      <div className="max-w-3xl mx-auto border border-zinc bg-slate rounded-2xl shadow-xl shadow-black/50 overflow-hidden transition-all focus-within:ring-1 focus-within:ring-crimson focus-within:border-crimson">
        <div className="flex items-center gap-3 px-3 py-2 min-h-[56px] overflow-hidden">
          {/* Region 1: input (must be allowed to shrink without affecting other regions) */}
          <div className="min-w-0 flex-1">
            <textarea
              ref={textareaRef}
              className="w-full bg-transparent resize-none px-2 py-2 h-[40px] max-h-[40px] overflow-hidden focus:outline-none text-chalk placeholder:text-mist leading-6 min-w-0"
            placeholder="Ask anything about your data..."
            rows={1}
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

          {/* Region 2: agent selector (shrinkable, with min-w guards) */}
          <div className="min-w-0 flex-[0_1_auto] overflow-hidden">
            <AgentSelector
              selectedAgentIds={selectedMcps}
              onSelectedAgentIdsChange={setSelectedMcps}
              disabled={isSending || isTaskRunning}
            />
          </div>

          {/* Region 3: send/stop button (fixed width so chips never render underneath) */}
          <button
            onClick={isTaskRunning ? onStop : onSend}
            disabled={isSending || false}
            className={
              isTaskRunning
                ? "w-10 h-10 shrink-0 rounded-xl bg-error hover:bg-error/80 text-white flex items-center justify-center transition-colors shadow-lg shadow-error/25 disabled:opacity-50"
                : "w-10 h-10 shrink-0 rounded-xl bg-crimson hover:bg-crimson-dim text-white flex items-center justify-center transition-colors shadow-lg shadow-crimson/25 disabled:opacity-50"
            }
            aria-label={isTaskRunning ? "Stop task" : "Send message"}
            title={isTaskRunning ? "Stop task" : "Send"}
          >
            {isTaskRunning ? (
              <StopCircle className="w-5 h-5" />
            ) : isSending || isTaskRunning ? (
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
  );
}

