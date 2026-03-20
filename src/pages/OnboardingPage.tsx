import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { getAllProjects } from "../api/projects";
import { apiClient } from "../api/client";
import { submitOnboarding } from "../api/auth";
import type { MCPAgent, Project, OnboardingSchemaField } from "../types";

// ─── Onboarding Schema Field Renderer ────────────────────────────────────────
function SchemaFieldInput({
  field,
  value,
  onChange,
}: {
  field: OnboardingSchemaField;
  value: string;
  onChange: (val: string) => void;
}) {
  const baseInput =
    "w-full bg-slate border border-zinc rounded-lg px-3 py-2 text-chalk text-sm focus:outline-none focus:border-crimson focus:ring-1 focus:ring-crimson transition-colors";

  if (field.type === "select" && field.options) {
    return (
      <select
        className={baseInput}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Select…</option>
        {field.options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }

  return (
    <input
      type={field.type === "password" ? "password" : "text"}
      className={baseInput}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.name}
    />
  );
}

// ─── Agent Config Card ────────────────────────────────────────────────────────
function AgentConfigCard({
  agent,
  selected,
  onToggle,
  formValues,
  onFieldChange,
}: {
  agent: MCPAgent;
  selected: boolean;
  onToggle: () => void;
  formValues: Record<string, string>;
  onFieldChange: (fieldName: string, val: string) => void;
}) {
  return (
    <div
      className={`rounded-xl border transition-all duration-200 ${
        selected
          ? "border-crimson bg-crimson/5"
          : "border-zinc bg-ash hover:border-zinc/80"
      }`}
    >
      {/* Agent Header */}
      <div
        className="flex items-start gap-3 p-4 cursor-pointer select-none"
        onClick={onToggle}
      >
        <div
          className={`mt-0.5 w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
            selected ? "border-crimson bg-crimson" : "border-zinc bg-slate"
          }`}
        >
          {selected && (
            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-chalk text-sm">{agent.name}</span>
            <span className="text-xs text-mist font-mono bg-slate px-2 py-0.5 rounded">
              {agent.category}
            </span>
          </div>
          <p className="text-xs text-cloud mt-1 leading-relaxed line-clamp-2">
            {agent.short_description}
          </p>
        </div>
      </div>

      {/* Onboarding Schema Fields */}
      {selected && agent.onboarding_schema.length > 0 && (
        <div className="px-4 pb-4 pt-1 border-t border-zinc/50 space-y-3">
          <p className="text-xs text-mist font-medium uppercase tracking-wide">
            Configuration
          </p>
          {agent.onboarding_schema.map((field) => (
            <div key={field.name}>
              <label className="block text-xs text-cloud mb-1">{field.name}</label>
              <SchemaFieldInput
                field={field}
                value={formValues[field.name] || ""}
                onChange={(val) => onFieldChange(field.name, val)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Project Card (Join Existing) ─────────────────────────────────────────────
function ProjectCard({
  project,
  agents,
  onJoin,
  joining,
}: {
  project: Project;
  agents: MCPAgent[];
  onJoin: () => void;
  joining: boolean;
}) {
  const projectAgents = agents.filter((a) => project.mcp_agent_ids.includes(a.id));

  return (
    <div className="flex items-center gap-4 p-4 rounded-xl border border-zinc bg-ash hover:border-crimson/40 hover:bg-crimson/5 transition-all">
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-chalk text-sm">{project.name}</p>
        <p className="text-xs text-cloud mt-0.5">
          Agents:{" "}
          <span className="text-mist">
            {projectAgents.length ? projectAgents.map((a) => a.name).join(", ") : "None"}
          </span>
        </p>
      </div>
      <button
        onClick={onJoin}
        disabled={joining}
        className="flex-shrink-0 px-4 py-2 text-sm rounded-lg bg-crimson hover:bg-crimson-dim text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
      >
        {joining && <div className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
        Join
      </button>
    </div>
  );
}

// ─── Main Onboarding Page ─────────────────────────────────────────────────────
export function OnboardingPage() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const [tab, setTab] = useState<"join" | "create">("join");
  const [projects, setProjects] = useState<Project[]>([]);
  const [agents, setAgents] = useState<MCPAgent[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Create new project state
  const [projectName, setProjectName] = useState("");
  const [selectedAgents, setSelectedAgents] = useState<Set<string>>(new Set());
  const [agentFormValues, setAgentFormValues] = useState<Record<string, Record<string, string>>>({});

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    const fetchData = async () => {
      setLoading(true);
      try {
        const [projRes, agentRes] = await Promise.all([
          getAllProjects(),
          apiClient.get<MCPAgent[]>("/agents"),
        ]);
        setProjects(projRes);
        setAgents(agentRes.data);
      } catch {
        setError("Failed to load data. Please refresh.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, navigate]);

  const handleJoinProject = async (projectId: string) => {
    if (!user) return;
    setJoiningId(projectId);
    try {
      await submitOnboarding(user.username, projectId);
      navigate("/pending-approval");
    } catch {
      setError("Failed to join project. Please try again.");
      setJoiningId(null);
    }
  };

  const toggleAgent = (agentId: string) => {
    setSelectedAgents((prev) => {
      const next = new Set(prev);
      next.has(agentId) ? next.delete(agentId) : next.add(agentId);
      return next;
    });
  };

  const handleFieldChange = (agentId: string, fieldName: string, val: string) => {
    setAgentFormValues((prev) => ({
      ...prev,
      [agentId]: { ...(prev[agentId] || {}), [fieldName]: val },
    }));
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!projectName.trim()) { setError("Please enter a project name."); return; }
    if (selectedAgents.size === 0) { setError("Please select at least one agent."); return; }
    setSubmitting(true);
    setError("");
    try {
      // In mock: just submit onboarding with a generated project id
      const newProjectId = "proj_" + Date.now();
      await submitOnboarding(user.username, newProjectId);
      navigate("/pending-approval");
    } catch {
      setError("Failed to create project. Please try again.");
      setSubmitting(false);
    }
  };

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-jet text-chalk">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-zinc bg-jet/80 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <span className="text-xl font-display font-extrabold">
            Kinetic<span className="text-crimson">AI</span>
          </span>
          <button
            onClick={() => { logout(); navigate("/login"); }}
            className="text-xs text-mist hover:text-cloud transition-colors font-medium"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-12">
        {/* Hero */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-display font-extrabold text-chalk mb-2">
            Welcome to KineticAI
          </h1>
          <p className="text-cloud text-sm">
            Let's get you set up. Join an existing project or create a new one.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex rounded-xl overflow-hidden border border-zinc mb-8 bg-slate">
          <button
            id="tab-join"
            onClick={() => setTab("join")}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              tab === "join"
                ? "bg-crimson text-white"
                : "text-cloud hover:text-chalk"
            }`}
          >
            Join Existing Project
          </button>
          <button
            id="tab-create"
            onClick={() => setTab("create")}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              tab === "create"
                ? "bg-crimson text-white"
                : "text-cloud hover:text-chalk"
            }`}
          >
            Create New Project
          </button>
        </div>

        {error && (
          <p className="mb-6 text-sm border-l-2 border-error text-error pl-3 py-2 bg-error/10 rounded-r-md">
            {error}
          </p>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-zinc border-t-crimson rounded-full animate-spin" />
          </div>
        ) : tab === "join" ? (
          // ── JOIN EXISTING ──────────────────────────────────────────────────
          <div className="space-y-4">
            <div>
              <input
                type="text"
                id="project-search"
                className="w-full bg-slate border border-zinc rounded-lg px-4 py-3 text-chalk text-sm focus:outline-none focus:border-crimson focus:ring-1 focus:ring-crimson transition-colors"
                placeholder="Search projects…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {filteredProjects.length === 0 ? (
              <p className="text-center text-cloud text-sm py-10">No projects found.</p>
            ) : (
              filteredProjects.map((proj) => (
                <ProjectCard
                  key={proj.project_id}
                  project={proj}
                  agents={agents}
                  onJoin={() => handleJoinProject(proj.project_id)}
                  joining={joiningId === proj.project_id}
                />
              ))
            )}
          </div>
        ) : (
          // ── CREATE NEW ─────────────────────────────────────────────────────
          <form onSubmit={handleCreateProject} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-cloud mb-1.5" htmlFor="project-name">
                Project Name
              </label>
              <input
                id="project-name"
                type="text"
                className="w-full bg-slate border border-zinc rounded-lg px-4 py-3 text-chalk focus:outline-none focus:border-crimson focus:ring-1 focus:ring-crimson transition-colors"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Data Quality Initiative"
                required
              />
            </div>

            <div>
              <p className="text-sm font-medium text-cloud mb-3">
                Select Agents for your project
              </p>
              <div className="space-y-3">
                {agents.map((agent) => (
                  <AgentConfigCard
                    key={agent.id}
                    agent={agent}
                    selected={selectedAgents.has(agent.id)}
                    onToggle={() => toggleAgent(agent.id)}
                    formValues={agentFormValues[agent.id] || {}}
                    onFieldChange={(field, val) => handleFieldChange(agent.id, field, val)}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-crimson hover:bg-crimson-dim text-white font-semibold rounded-xl px-4 py-3.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-display"
            >
              {submitting && (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              )}
              Create Project
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
