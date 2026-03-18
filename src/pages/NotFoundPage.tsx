import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-jet text-chalk">
      <h1 className="text-6xl font-display text-crimson mb-4">404</h1>
      <p className="text-xl mb-8">Page Not Found</p>
      <Link
        to="/"
        className="px-6 py-2 bg-slate hover:bg-ash border border-zinc rounded-md text-sm transition-colors"
      >
        Return Home
      </Link>
    </div>
  );
}
