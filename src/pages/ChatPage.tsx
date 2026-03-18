import { useState, useRef, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useActiveConversation } from "../hooks/useActiveConversation";
import { useChatStore } from "../stores/chatStore";
import { useChat } from "../hooks/useChat";
import { ProcessDropdown } from "../components/chat/ProcessDropdown";
import { MarkdownRenderer } from "../components/shared/MarkdownRenderer";

export function ChatPage() {
  const { conversationId } = useParams();
  const [input, setInput] = useState("");
  const { activeConversation, loading } = useActiveConversation(conversationId);
  const liveTask = useChatStore(s => s.liveTask);
  const { sendMessage, isSending } = useChat();
  
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages, liveTask?.answer_tokens, liveTask?.reasoning_tokens, liveTask?.todos]);

  if (loading) {
    return <div className="flex items-center justify-center h-full text-mist">Loading conversation...</div>;
  }
  
  const messages = activeConversation?.messages || [];

  const handleSend = () => {
    if (input.trim()) {
      sendMessage(input.trim());
      setInput("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex-1 overflow-y-auto w-full p-4 lg:p-8 space-y-8 pb-32 scroll-smooth">
        {messages.length === 0 && !liveTask && (
           <div className="flex flex-col items-center justify-center h-[50vh] text-cloud">
               <div className="w-16 h-16 rounded-full bg-slate flex items-center justify-center font-logo font-bold text-crimson text-2xl mb-4 border border-zinc shadow-xl">K</div>
               <h2 className="text-xl font-display text-chalk mb-2">How can KineticAI assist you?</h2>
               <p className="text-sm">Enter a query below to start a new analysis.</p>
           </div>
        )}

        <div className="flex flex-col max-w-3xl mx-auto w-full space-y-8 mt-4">
          {messages.map((msg, i) => (
             <div key={msg.id || i} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'user' ? (
                  <div className="bg-slate p-4 rounded-xl rounded-tr-sm max-w-[80%] text-chalk border border-zinc shadow-md text-[15px] leading-relaxed break-words whitespace-pre-wrap">
                    {msg.content}
                  </div>
                ) : (
                    <div className="flex flex-col w-full">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 rounded-full bg-crimson flex items-center justify-center font-logo font-bold text-white shadow-lg shadow-crimson/20 shrink-0">
                        K
                      </div>
                      <span className="font-semibold tracking-wide text-chalk">Kinetic<span className="text-cloud">AI</span></span>
                    </div>
                    
                    {msg.content && (
                      <div className="ml-11 bg-transparent">
                        <MarkdownRenderer content={msg.content} />
                      </div>
                    )}
                  </div>
                )}
             </div>
          ))}

          {/* Render the live SSE ingestion panel if we are waiting for a response */}
          <ProcessDropdown />

          {/* If the live task is currently synthesizing its final answer, stream it directly at bottom */}
          {liveTask && liveTask.answer_tokens && (
             <div className="flex flex-col w-full">
                <div className="flex items-center gap-3 mb-4">
                   <div className="w-8 h-8 rounded-full bg-crimson flex items-center justify-center font-logo font-bold text-white shadow-lg shadow-crimson/20 shrink-0">K</div>
                   <span className="font-semibold tracking-wide text-chalk">Kinetic<span className="text-cloud">AI</span></span>
                </div>
                
                <div className="ml-11 bg-transparent">
                  <MarkdownRenderer content={liveTask.answer_tokens} />
                </div>
             </div>
          )}
          
          <div ref={bottomRef} />
        </div>
      </div>
      
      {/* Input area fixed at bottom */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-jet via-jet to-transparent pt-10">
        <div className="max-w-3xl mx-auto relative border border-zinc bg-slate rounded-2xl shadow-xl shadow-black/50 overflow-hidden transition-all focus-within:ring-1 focus-within:ring-crimson focus-within:border-crimson">
          <textarea
            className="w-full bg-transparent resize-none p-4 pr-32 min-h-[56px] max-h-[200px] overflow-y-auto focus:outline-none text-chalk placeholder:text-mist"
            placeholder="Ask anything about your data..."
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending || !!liveTask}
          />
          <div className="absolute right-3 bottom-0 top-0 flex items-center gap-2">
             <button className="text-xs font-medium text-cloud hover:text-chalk px-3 py-1.5 rounded-md hover:bg-zinc transition-colors mr-2">
               Auto ▾
             </button>
             <button 
               onClick={handleSend}
               disabled={!input.trim() || isSending || !!liveTask}
               className="w-10 h-10 rounded-xl bg-crimson hover:bg-crimson-dim text-white flex items-center justify-center transition-colors shadow-lg shadow-crimson/25 disabled:opacity-50" 
             >
               {isSending || !!liveTask ? (
                 <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
               ) : "▶"}
             </button>
          </div>
        </div>
        <p className="text-center text-xs text-smoke mt-3">
           KineticAI can make mistakes. Verify important information.
        </p>
      </div>
    </div>
  );
}
