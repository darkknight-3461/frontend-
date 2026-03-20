import { Link, useLocation, useParams } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import { LogOut, Sun, Moon, Bot } from "lucide-react";
import { useConversations } from "../../hooks/useConversations";

export function Sidebar() {
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const { conversations, loading } = useConversations();
  const { conversationId } = useParams();
  const location = useLocation();

  const today = conversations.slice(0, 1);
  const older = conversations.slice(1);

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.theme = isDark ? "dark" : "light";
  };

  return (
    <aside className="w-[260px] h-full flex flex-col bg-ash border-r border-zinc shrink-0">
      {/* Logo — clicking navigates to home (new conversation) */}
      <div className="p-4 flex items-center justify-between">
        <Link
          to="/"
          className="text-2xl font-display font-extrabold text-chalk dark:text-white leading-none hover:opacity-80 transition-opacity"
        >
          Kinetic<span className="text-crimson">AI</span>
        </Link>
      </div>

      {/* Conversations list */}
      <div className="flex-1 overflow-y-auto px-2 py-4 space-y-6">
        <div>
          <h3 className="px-3 text-xs font-semibold text-mist uppercase tracking-wider mb-2">Products</h3>
          <div className="space-y-1">
            <Link
              to="/agent-builder"
              className={`flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors ${location.pathname === "/agent-builder"
                  ? "bg-zinc/30 text-chalk border-l-2 border-crimson"
                  : "text-cloud hover:bg-zinc/50 hover:text-chalk"
                }`}
            >
              <Bot className="w-4 h-4 shrink-0" />
              <span>Agent Builder</span>
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="text-center text-sm text-mist py-4">Loading history...</div>
        ) : (
          <>
            {today.length > 0 && (
              <div>
                <h3 className="px-3 text-xs font-semibold text-mist uppercase tracking-wider mb-2">Recent</h3>
                <div className="space-y-1">
                  {today.map((c) => (
                    <Link
                      key={c.id}
                      to={`/c/${c.id}`}
                      className={`flex items-center px-3 py-2 text-sm rounded-md transition-colors ${conversationId === c.id
                          ? "bg-zinc/30 text-chalk border-l-2 border-crimson"
                          : "text-cloud hover:bg-zinc/50 hover:text-chalk"
                        }`}
                    >
                      <div className="truncate">{c.title}</div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {older.length > 0 && (
              <div>
                <h3 className="px-3 text-xs font-semibold text-mist uppercase tracking-wider mb-2">Older</h3>
                <div className="space-y-1">
                  {older.map((c) => (
                    <Link
                      key={c.id}
                      to={`/c/${c.id}`}
                      className={`flex items-center px-3 py-2 text-sm rounded-md transition-colors ${conversationId === c.id
                          ? "bg-zinc/30 text-chalk border-l-2 border-crimson"
                          : "text-cloud hover:bg-zinc/50 hover:text-chalk"
                        }`}
                    >
                      <div className="truncate">{c.title}</div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {conversations.length === 0 && !loading && (
              <div className="text-center text-xs text-smoke py-2">No past conversations</div>
            )}
          </>
        )}
      </div>

      {/* Footer: user info + dark mode + logout */}
      <div className="p-4 mt-auto border-t border-zinc">
        <div className="flex items-center justify-between text-cloud">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate flex items-center justify-center font-medium border border-zinc uppercase text-sm">
              {user?.username?.substring(0, 2) || "U"}
            </div>
            <span className="text-sm font-medium text-chalk truncate max-w-[110px]">
              {user?.full_name || user?.username || "User"}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={toggleTheme}
              className="p-1.5 hover:text-chalk hover:bg-zinc/50 rounded-md transition-colors"
              title="Toggle theme"
            >
              <Sun className="w-4 h-4 hidden dark:block" />
              <Moon className="w-4 h-4 block dark:hidden" />
            </button>
            <button
              onClick={logout}
              className="p-1.5 hover:text-crimson hover:bg-zinc/50 rounded-md transition-colors"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
