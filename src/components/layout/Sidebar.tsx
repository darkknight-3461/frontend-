import { Link, useParams } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import { LogOut, MessageSquarePlus } from "lucide-react";
import { useConversations } from "../../hooks/useConversations";

export function Sidebar() {
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const { conversations, loading } = useConversations();
  const { conversationId } = useParams();

  // Group conversations arbitrarily for mockup (e.g. first half "Today", rest "Yesterday")
  const today = conversations.slice(0, 1);
  const older = conversations.slice(1);

  return (
    <aside className="w-[260px] h-full flex flex-col bg-ash border-r border-zinc shrink-0 transition-all duration-300">
      <div className="p-4 flex items-center justify-between">
        <div className="mt-2 w-full whitespace-nowrap overflow-hidden text-[clamp(1.75rem,2.35vw,2.65rem)] font-display font-extrabold text-chalk dark:text-white leading-[0.9]">
          Kinetic<span className="text-crimson">AI</span>
        </div>
      </div>

      <div className="px-4 mb-4">
        <Link
          to="/"
          className="w-full flex items-center justify-center gap-2 bg-crimson hover:bg-crimson-dim text-white rounded-lg py-2 transition-colors font-medium shadow-sm shadow-crimson/20"
        >
          <MessageSquarePlus className="w-4 h-4" />
          New Chat
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-4 space-y-6">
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
                      className={`flex items-center px-3 py-2 text-sm rounded-md transition-colors ${
                        conversationId === c.id 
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
                      className={`flex items-center px-3 py-2 text-sm rounded-md transition-colors ${
                        conversationId === c.id 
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

      <div className="p-4 mt-auto border-t border-zinc">
        <div className="flex items-center justify-between text-cloud hover:text-chalk transition-colors cursor-pointer">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 rounded-full bg-slate flex items-center justify-center font-medium border border-zinc uppercase">
                {user?.username?.substring(0,2) || "U"}
             </div>
             <span className="text-sm font-medium">{user?.full_name || "User"}</span>
          </div>
          <button onClick={logout} className="p-1 hover:text-crimson transition-colors" title="Log out">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
