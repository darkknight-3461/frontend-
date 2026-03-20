import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { pollMe } from "../api/auth";

export function PendingApprovalPage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    // Poll every 2 seconds to detect admin approval
    const interval = setInterval(async () => {
      try {
        const updatedUser = await pollMe(user.username);
        if (updatedUser.onboarding_status === "complete") {
          setUser(updatedUser);
          clearInterval(interval);
          navigate("/");
        }
      } catch {
        // keep polling silently
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [user, navigate, setUser]);

  return (
    <div className="flex h-screen w-full bg-jet text-chalk items-center justify-center overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-crimson/10 rounded-full blur-[140px]" />
      </div>

      <div className="relative z-10 text-center max-w-md px-8">
        {/* Animated icon */}
        <div className="mx-auto mb-8 relative w-20 h-20">
          <div className="absolute inset-0 rounded-full border-2 border-crimson/30 animate-ping" />
          <div className="absolute inset-2 rounded-full border-2 border-crimson/60 animate-ping [animation-delay:0.3s]" />
          <div className="w-20 h-20 rounded-full bg-crimson/20 border border-crimson/40 flex items-center justify-center">
            <svg className="w-8 h-8 text-crimson" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
            </svg>
          </div>
        </div>

        <h1 className="text-4xl font-display font-extrabold text-chalk mb-4">
          Kinetic<span className="text-crimson">AI</span>
        </h1>

        <h2 className="text-xl font-semibold text-chalk mb-3">Awaiting Approval</h2>

        <p className="text-cloud text-sm leading-relaxed mb-8">
          Your account request has been submitted and is pending admin approval. 
          You'll be automatically redirected once access is granted.
        </p>

        {/* Pulsing status indicator */}
        <div className="flex items-center justify-center gap-2 text-sm text-mist">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-crimson opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-crimson" />
          </span>
          Checking for approval every 2 seconds…
        </div>

        <div className="mt-12 pt-8 border-t border-zinc">
          <p className="text-xs text-mist font-mono">HSBC INTERNAL ONLY</p>
        </div>
      </div>
    </div>
  );
}
