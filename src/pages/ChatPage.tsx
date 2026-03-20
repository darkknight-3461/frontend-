import { useState, useRef, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useActiveConversation } from "../hooks/useActiveConversation";
import { useChatStore } from "../stores/chatStore";
import { useChat } from "../hooks/useChat";
import { ProcessDropdown } from "../components/chat/ProcessDropdown";
import { EmptyState } from "../components/chat/EmptyState";
import { ChatInput } from "../components/chat/ChatInput";
import { TopBar } from "../components/layout/TopBar";
import { MarkdownRenderer } from "../components/shared/MarkdownRenderer";
import { useFakeGeneration } from "../hooks/useFakeGeneration";

export function ChatPage() {
  const { conversationId } = useParams();
  const [input, setInput] = useState("");
  const [selectedMcps, setSelectedMcps] = useState<string[]>([]);
  const { activeConversation, loading } = useActiveConversation(conversationId);
  const liveTask = useChatStore((s) => s.liveTask);
  const { sendMessage, isSending, cancelTask } = useChat();

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages, liveTask?.answer_tokens, liveTask?.reasoning_tokens, liveTask?.todos]);

  const animatedAnswer = useFakeGeneration(liveTask?.answer_tokens ?? "", {
    enabled: !!liveTask,
  });

  if (loading) {
    return <div className="flex items-center justify-center h-full text-mist">Loading conversation...</div>;
  }

  const messages = activeConversation?.messages || [];
  const isEmpty = messages.length === 0 && !liveTask;

  const hasUserMessage =
    !!liveTask?.user_query &&
    messages.some((m) => m.role === "user" && m.content === liveTask.user_query);

  const isTaskRunning =
    !!liveTask && liveTask.status !== "done" && liveTask.status !== "error";

  const handleSend = () => {
    if (input.trim()) {
      sendMessage(input.trim(), selectedMcps);
      setInput("");
    }
  };

  return (
    <div className="flex flex-col h-full relative">
      {/* TopBar only visible once a conversation is active */}
      {!isEmpty && <TopBar />}

      <div
        className={`flex-1 overflow-y-auto w-full scroll-smooth ${
          isEmpty ? "px-0 py-0" : "p-4 lg:p-8 space-y-8"
        }`}
      >
        {/* Empty state — contains its own chat input */}
        {isEmpty && (
          <EmptyState
            input={input}
            setInput={setInput}
            selectedMcps={selectedMcps}
            setSelectedMcps={setSelectedMcps}
            onSend={handleSend}
            onStop={cancelTask}
            isSending={isSending}
            isTaskRunning={isTaskRunning}
          />
        )}

        {/* Conversation messages */}
        {!isEmpty && (
          <div className="flex gap-8 justify-center mt-4">
            <div className="flex flex-col max-w-3xl w-full space-y-8 px-4 lg:px-0">
              {messages.map((msg, i) => (
                <div
                  key={msg.id || i}
                  className={`flex w-full ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.role === "user" ? (
                    <div className="bg-slate p-4 rounded-xl rounded-tr-sm max-w-[80%] text-chalk border border-zinc shadow-md text-[15px] leading-relaxed break-words whitespace-pre-wrap">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="flex flex-col w-full">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-8 h-8 rounded-full bg-crimson flex items-center justify-center font-display font-extrabold text-white shadow-lg shadow-crimson/20 shrink-0">
                          K
                        </div>
                        <span className="font-semibold tracking-wide text-chalk">
                          Kinetic<span className="text-cloud">AI</span>
                        </span>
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

              {liveTask?.user_query && !hasUserMessage && (
                <div className="flex w-full justify-end">
                  <div className="bg-slate p-4 rounded-xl rounded-tr-sm max-w-[80%] text-chalk border border-zinc shadow-md text-[15px] leading-relaxed break-words whitespace-pre-wrap">
                    {liveTask.user_query}
                  </div>
                </div>
              )}

              <ProcessDropdown />

              {liveTask && liveTask.answer_tokens && (
                <div className="flex flex-col w-full">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 rounded-full bg-crimson flex items-center justify-center font-display font-extrabold text-white shadow-lg shadow-crimson/20 shrink-0">
                      K
                    </div>
                    <span className="font-semibold tracking-wide text-chalk">
                      Kinetic<span className="text-cloud">AI</span>
                    </span>
                  </div>
                  <div className="ml-11 bg-transparent">
                    <MarkdownRenderer content={animatedAnswer} />
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          </div>
        )}
      </div>

      {/* Bottom chat input only rendered when there IS a conversation */}
      {!isEmpty && (
        <ChatInput
          input={input}
          setInput={setInput}
          selectedMcps={selectedMcps}
          setSelectedMcps={setSelectedMcps}
          onSend={handleSend}
          onStop={cancelTask}
          isSending={isSending}
          isTaskRunning={isTaskRunning}
        />
      )}
    </div>
  );
}
