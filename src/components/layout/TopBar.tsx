import { Sun, Moon } from "lucide-react";
import { useParams } from "react-router-dom";
import { useChatStore } from "../../stores/chatStore";

export function TopBar() {
  const { conversationId } = useParams();
  const conversations = useChatStore((s) => s.conversations);

  const heading =
    (conversationId
      ? conversations.find((c) => c.id === conversationId)?.title
      : null) ?? (conversationId ? "Loading..." : "New Chat");

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.theme = isDark ? 'dark' : 'light';
  };

  return (
    <header className="h-[60px] shrink-0 border-b border-zinc bg-jet flex items-center justify-between px-6 z-10 sticky top-0">
      <div className="flex items-center gap-3">
        {/* Active conversation title here */}
        <h2 className="text-chalk font-medium truncate max-w-lg hidden sm:block">{heading}</h2>
      </div>

      <div className="flex items-center gap-4">
        <button onClick={toggleTheme} className="text-cloud hover:text-chalk p-2 rounded-md hover:bg-zinc/50 transition-colors">
          <Sun className="w-5 h-5 hidden dark:block" />
          <Moon className="w-5 h-5 block dark:hidden" />
        </button>
      </div>
    </header>
  );
}
