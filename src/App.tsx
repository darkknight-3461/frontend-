import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { useAuthStore } from "./stores/authStore";
import { LoginPage } from "./pages/LoginPage";
import { SignupPage } from "./pages/SignupPage";
import { ChatPage } from "./pages/ChatPage";
import { AgentBuilderPage } from "./pages/AgentBuilderPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { PendingApprovalPage } from "./pages/PendingApprovalPage";
import { AppShell } from "./components/layout/AppShell";

/** Guards the main app: authenticated AND fully onboarded */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const status = user?.onboarding_status;
  if (status === "incomplete") return <Navigate to="/onboarding" replace />;
  if (status === "pending_approval") return <Navigate to="/pending-approval" replace />;

  return <>{children}</>;
}

/** Guards onboarding pages: must be authenticated but NOT yet complete */
function OnboardingRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.onboarding_status === "complete") return <Navigate to="/" replace />;

  return <>{children}</>;
}

const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  {
    path: "/onboarding",
    element: (
      <OnboardingRoute>
        <OnboardingPage />
      </OnboardingRoute>
    ),
  },
  {
    path: "/pending-approval",
    element: (
      <OnboardingRoute>
        <PendingApprovalPage />
      </OnboardingRoute>
    ),
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <ChatPage /> },
      { path: "agent-builder/*", element: <AgentBuilderPage /> },
      { path: "c/:conversationId", element: <ChatPage /> },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
