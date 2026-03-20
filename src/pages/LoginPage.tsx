import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { login as apiLogin } from "../api/auth";

export function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const loginStore = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = await apiLogin(username, password);
      loginStore(data.user, { access_token: data.access_token, refresh_token: data.refresh_token, token_type: data.token_type });

      const status = data.user.onboarding_status;
      if (status === "incomplete") {
        navigate("/onboarding");
      } else if (status === "pending_approval") {
        navigate("/pending-approval");
      } else {
        navigate("/");
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-jet text-chalk overflow-hidden">
      {/* Left panel - 60% with red mesh */}
      <div className="hidden lg:flex w-[60%] relative items-center justify-center overflow-hidden bg-black">
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-crimson/20 via-jet to-jet animate-pulse" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-crimson/30 rounded-full blur-[120px]" />
        <div className="relative z-10 text-center max-w-lg p-8">
          <h1 className="text-5xl font-display font-extrabold text-white mb-6 leading-tight">
            Superpower your<br />work with AI
          </h1>
          <p className="text-cloud text-lg">
            KineticAI provides instant context, precise routing, and automated insights.
          </p>
        </div>
      </div>

      {/* Right panel - 40% */}
      <div className="flex flex-1 flex-col justify-center px-8 sm:px-16 lg:px-24 bg-ash border-l border-zinc">
        <div className="w-full max-w-sm mx-auto">
          <div className="mb-10 text-center lg:text-left">
            <h2 className="mt-6 text-5xl sm:text-6xl font-display font-extrabold text-chalk dark:text-white leading-tight">
              Kinetic<span className="text-crimson">AI</span>
            </h2>
            <p className="text-cloud font-body">Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-cloud mb-1.5" htmlFor="login-username">
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  className="w-full bg-slate border border-zinc rounded-lg px-4 py-3 text-chalk focus:outline-none focus:border-crimson focus:ring-1 focus:ring-crimson transition-colors"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-cloud mb-1.5" htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  className="w-full bg-slate border border-zinc rounded-lg px-4 py-3 text-chalk focus:outline-none focus:border-crimson focus:ring-1 focus:ring-crimson transition-colors"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {error && (
              <p className="text-sm border-l-2 border-error text-error pl-3 py-1 bg-error/10 rounded-r-md">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-crimson hover:bg-crimson-dim text-white font-medium rounded-lg px-4 py-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center font-display"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                "Sign In"
              )}
            </button>

            <p className="text-center text-sm text-cloud">
              Don't have an account?{" "}
              <Link to="/signup" className="text-crimson hover:underline font-medium">
                Sign up
              </Link>
            </p>

            <div className="pt-8 mt-8 border-t border-zinc text-center">
              <p className="text-xs text-mist font-mono">HSBC INTERNAL ONLY</p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
