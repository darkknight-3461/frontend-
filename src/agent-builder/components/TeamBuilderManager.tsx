import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Modal, Spin, Tag, message } from "antd";
import { ChevronRight, Download, FolderKanban, Save } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import { teamBuilderApi } from "../api/teamBuilder";
import { defaultGallery } from "../data/defaultGallery";
import { clearTeamLayoutStorage } from "../builder/layoutStorage";
import { TeamBuilderCanvas } from "../builder/TeamBuilderCanvas";
import { TeamBuilderSidebar } from "./TeamBuilderSidebar";
import type { Gallery, Team } from "../types/autogen";

const TEAM_SIDEBAR_STORAGE_KEY = "agent-builder-team-sidebar";

function deepCloneTeam(team: Team): Team {
    return JSON.parse(JSON.stringify(team)) as Team;
}

function teamSignature(team: Team | null) {
    return team ? JSON.stringify(team.component) : "";
}

function formatTeamJson(team: Team | null) {
    return JSON.stringify(team?.component ?? {}, null, 2);
}

export function TeamBuilderManager() {
    const user = useAuthStore((state) => state.user);
    const [searchParams, setSearchParams] = useSearchParams();
    const [messageApi, contextHolder] = message.useMessage();

    const [teams, setTeams] = useState<Team[]>([]);
    const [currentTeam, setCurrentTeam] = useState<Team | null>(null);
    const [draftJson, setDraftJson] = useState("{}");
    const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
        if (typeof window === "undefined") {
            return true;
        }

        try {
            const stored = window.localStorage.getItem(TEAM_SIDEBAR_STORAGE_KEY);
            return stored !== null ? JSON.parse(stored) : true;
        } catch {
            return true;
        }
    });
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedGallery, setSelectedGallery] = useState<Gallery | null>(defaultGallery);
    const [builderDirty, setBuilderDirty] = useState(false);
    const [validationState, setValidationState] = useState({ hasRunValidation: false, isValid: null as boolean | null, errors: 0, warnings: 0 });

    const persistedSignature = useMemo(() => teamSignature(currentTeam), [currentTeam]);
    const isDirty = currentTeam ? draftJson !== formatTeamJson(currentTeam) || builderDirty : false;

    useEffect(() => {
        if (typeof window === "undefined") {
            return;
        }

        window.localStorage.setItem(TEAM_SIDEBAR_STORAGE_KEY, JSON.stringify(isSidebarOpen));
    }, [isSidebarOpen]);

    const loadTeams = useCallback(async () => {
        if (!user?.id) {
            return;
        }

        setIsLoading(true);
        try {
            const loadedTeams = await teamBuilderApi.listTeams(user.id);
            setTeams(loadedTeams);

            const teamIdParam = searchParams.get("teamId");
            const parsedTeamId = teamIdParam ? Number(teamIdParam) : undefined;
            const selected = (parsedTeamId ? loadedTeams.find((team) => team.id === parsedTeamId) : null) ?? loadedTeams[0] ?? null;

            if (selected) {
                const cloned = deepCloneTeam(selected);
                setCurrentTeam(cloned);
                setDraftJson(formatTeamJson(cloned));
                setBuilderDirty(false);
                if (selected.id) {
                    setSearchParams({ teamId: String(selected.id) }, { replace: true });
                }
            }
        } catch (error) {
            messageApi.error(error instanceof Error ? error.message : "Failed to load teams");
        } finally {
            setIsLoading(false);
        }
    }, [messageApi, searchParams, setSearchParams, user?.id]);

    useEffect(() => {
        loadTeams();
    }, [loadTeams]);

    const switchToTeam = useCallback(
        async (team: Team) => {
            if (team.id && user?.id) {
                setIsLoading(true);
                try {
                    const loaded = await teamBuilderApi.getTeam(team.id, user.id);
                    const cloned = deepCloneTeam(loaded);
                    setCurrentTeam(cloned);
                    setDraftJson(formatTeamJson(cloned));
                    setBuilderDirty(false);
                    setSearchParams({ teamId: String(team.id) }, { replace: true });
                } catch (error) {
                    messageApi.error(error instanceof Error ? error.message : "Failed to load team");
                } finally {
                    setIsLoading(false);
                }
                return;
            }

            const cloned = deepCloneTeam(team);
            setCurrentTeam(cloned);
            setDraftJson(formatTeamJson(cloned));
            setBuilderDirty(false);
        },
        [messageApi, setSearchParams, user?.id]
    );

    const handleSelectTeam = useCallback(
        (team: Team) => {
            if (!isDirty) {
                void switchToTeam(team);
                return;
            }

            Modal.confirm({
                title: "Unsaved Changes",
                content: "You have unsaved changes. Do you want to discard them?",
                okText: "Discard",
                cancelText: "Go Back",
                onOk: () => void switchToTeam(team),
            });
        },
        [isDirty, switchToTeam]
    );

    const handleCreateTeam = useCallback((team: Team) => {
        const cloned = deepCloneTeam(team);
        setCurrentTeam(cloned);
        setDraftJson(formatTeamJson(cloned));
        setBuilderDirty(false);
        setTeams((existing) => [cloned, ...existing]);
    }, []);

    const handleDeleteTeam = useCallback(
        async (teamId: number) => {
            if (!user?.id) {
                return;
            }

            try {
                await teamBuilderApi.deleteTeam(teamId, user.id);
                clearTeamLayoutStorage(String(teamId));
                const nextTeams = teams.filter((team) => team.id !== teamId);
                setTeams(nextTeams);
                if (currentTeam?.id === teamId) {
                    const nextCurrent = nextTeams[0] ?? null;
                    setCurrentTeam(nextCurrent ? deepCloneTeam(nextCurrent) : null);
                    setDraftJson(formatTeamJson(nextCurrent));
                    setBuilderDirty(false);
                }
                messageApi.success("Team deleted");
            } catch (error) {
                messageApi.error(error instanceof Error ? error.message : "Failed to delete team");
            }
        },
        [currentTeam?.id, messageApi, teams, user?.id]
    );

    const handleSave = useCallback(async () => {
        if (!currentTeam || !user?.id) {
            return;
        }

        try {
            setIsSaving(true);
            const component = JSON.parse(draftJson);
            const savedTeam = await teamBuilderApi.saveTeam(
                {
                    ...currentTeam,
                    component,
                    created_at: undefined,
                    updated_at: undefined,
                },
                user.id
            );

            const cloned = deepCloneTeam(savedTeam);
            setCurrentTeam(cloned);
            setDraftJson(formatTeamJson(cloned));
            setBuilderDirty(false);
            setTeams((existing) => {
                const matchIndex = existing.findIndex((team) => team.id === cloned.id || team.component.label === currentTeam.component.label);
                if (matchIndex === -1) {
                    return [cloned, ...existing];
                }
                const next = [...existing];
                next[matchIndex] = cloned;
                return next;
            });
            if (cloned.id) {
                setSearchParams({ teamId: String(cloned.id) }, { replace: true });
            }
            messageApi.success(`Team ${currentTeam.id ? "updated" : "created"} successfully`);
        } catch (error) {
            messageApi.error(error instanceof Error ? error.message : "Failed to save team");
        } finally {
            setIsSaving(false);
        }
    }, [currentTeam, draftJson, messageApi, setSearchParams, user?.id]);

    const handleDownload = useCallback(() => {
        if (!currentTeam) {
            return;
        }
        const blob = new Blob([draftJson], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `${currentTeam.component.label ?? "team"}.json`;
        anchor.click();
        URL.revokeObjectURL(url);
    }, [currentTeam, draftJson]);

    return (
        <div className="relative flex h-[calc(100vh-16px)] w-full overflow-hidden rounded-[24px] border border-[#d9e1ec] bg-[#f3f6fb] shadow-[0_16px_48px_rgba(15,23,42,0.08)]">
            {contextHolder}

            <div className={`border-r border-[#d9e1ec] bg-white/92 transition-all duration-200 ${isSidebarOpen ? "w-[320px]" : "w-[68px]"}`}>
                <TeamBuilderSidebar
                    isOpen={isSidebarOpen}
                    isLoading={isLoading}
                    teams={teams}
                    currentTeam={currentTeam}
                    galleries={[defaultGallery]}
                    selectedGallery={selectedGallery}
                    onToggle={() => setIsSidebarOpen((value: boolean) => !value)}
                    onSelectTeam={handleSelectTeam}
                    onCreateTeam={handleCreateTeam}
                    onDeleteTeam={handleDeleteTeam}
                    onSelectGallery={setSelectedGallery}
                />
            </div>

            <div className="flex min-w-0 flex-1 flex-col bg-[#f6f8fc]">
                <div className="border-b border-[#d9e1ec] bg-white/88 px-7 py-5 backdrop-blur">
                    <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                            <div className="mb-3 flex items-center gap-2 text-[13px] font-medium text-[#64748b]">
                                <span className="rounded-full border border-[#d9e1ec] bg-[#f8fafc] px-3 py-1 text-[#0f172a]">Teams</span>
                                {currentTeam ? <ChevronRight className="h-4 w-4 text-[#94a3b8]" /> : null}
                                {currentTeam ? <span className="truncate text-[#475569]">{currentTeam.component.label}</span> : null}
                                {currentTeam && !currentTeam.id ? <Tag color="gold" className="!mr-0">Draft</Tag> : null}
                                {isDirty ? <Tag color="blue" className="!mr-0">Unsaved</Tag> : null}
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#dbe6f4] bg-[#eff6ff] text-[#2563eb] shadow-sm">
                                    <FolderKanban className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="truncate text-xl font-semibold tracking-[-0.02em] text-[#0f172a]">
                                        {currentTeam?.component.label ?? "Team Builder"}
                                    </div>
                                    <div className="mt-1 text-sm text-[#64748b]">
                                        Builder manager and sidebar shell refined toward the AutoGen Team Builder proportions and framing.
                                    </div>
                                </div>
                            </div>
                            {currentTeam ? (
                                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                                    <span className="rounded-full border border-[#d9e1ec] bg-[#f8fafc] px-3 py-1">{currentTeam.component.component_type}</span>
                                    <span className="rounded-full border border-[#d9e1ec] bg-[#f8fafc] px-3 py-1">
                                        Validation {validationState.hasRunValidation ? `${validationState.errors} errors • ${validationState.warnings} warnings` : "not run yet"}
                                    </span>
                                    <span className="rounded-full border border-[#d9e1ec] bg-[#f8fafc] px-3 py-1">
                                        {currentTeam.component.config.participants?.length ?? 0} participants
                                    </span>
                                </div>
                            ) : null}
                        </div>
                        <div className="flex items-center gap-2 self-center">
                            <Button icon={<Download className="h-4 w-4" />} onClick={handleDownload} disabled={!currentTeam} className="!h-10 !rounded-xl !border-[#d9e1ec] !px-4 !text-[#0f172a]">
                                Export
                            </Button>
                            <Button type="primary" icon={<Save className="h-4 w-4" />} onClick={() => void handleSave()} loading={isSaving} disabled={!currentTeam || !isDirty} className="!h-10 !rounded-xl !border-0 !bg-[#2563eb] !px-5 !shadow-[0_10px_20px_rgba(37,99,235,0.22)]">
                                Save
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-auto bg-[linear-gradient(180deg,#f7f9fc_0%,#eef3f9_100%)] p-6">
                    {isLoading ? (
                        <div className="flex h-full items-center justify-center">
                            <Spin size="large" />
                        </div>
                    ) : currentTeam ? (
                        <div className="space-y-4">
                            <div className="h-[calc(100vh-220px)] min-h-[640px]">
                                <TeamBuilderCanvas
                                    teamComponent={currentTeam.component}
                                    selectedGalleryLabel={selectedGallery?.config.name}
                                    onDirtyStateChange={setBuilderDirty}
                                    onValidationStateChange={setValidationState}
                                    onChange={(component) => {
                                        setCurrentTeam((existing) => (existing ? { ...existing, component } : existing));
                                        setDraftJson(JSON.stringify(component, null, 2));
                                        setBuilderDirty(true);
                                    }}
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="flex h-full items-center justify-center rounded-[20px] border border-dashed border-[#cbd5e1] bg-white/85 text-[#64748b] shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
                            Select a team from the sidebar or create one from the gallery template.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
