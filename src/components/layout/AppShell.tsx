import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import { useAppStore } from "../../stores/appStore";
import { AppBootSplash } from "./AppBootSplash";
import { Sidebar } from "./Sidebar";

export function AppShell() {
  const { setAppReady } = useAppStore();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [booting, setBooting] = useState(true);
  const location = useLocation();
  const isAgentBuilderRoute = location.pathname.startsWith("/agent-builder");

  useEffect(() => {
    if (isAuthenticated) {
      setAppReady(true);
    }
  }, [isAuthenticated, setAppReady]);

  if (booting) {
    return <AppBootSplash onComplete={() => setBooting(false)} />;
  }

  if (isAgentBuilderRoute) {
    return <Outlet />;
  }

  return (
    <div className="flex h-screen w-full bg-jet text-chalk overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 h-full min-w-0">
        <main className="flex-1 w-full mx-auto relative overflow-hidden bg-grid">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
