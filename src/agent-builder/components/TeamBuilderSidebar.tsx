import { useMemo, useState } from "react";
import { Button, Empty, Select, Tooltip, message } from "antd";
import { Bot, Copy, GalleryHorizontalEnd, History, PanelLeftClose, PanelLeftOpen, Plus, Sparkles, Trash2 } from "lucide-react";
import type { Gallery, Team } from "../types/autogen";

interface TeamBuilderSidebarProps {
    isOpen: boolean;
    isLoading: boolean;
    teams: Team[];
    currentTeam: Team | null;
    galleries: Gallery[];
    selectedGallery: Gallery | null;
    onToggle: () => void;
    onSelectTeam: (team: Team) => void;
    onCreateTeam: (team: Team) => void;
    onDeleteTeam: (teamId: number) => void;
    onSelectGallery: (gallery: Gallery | null) => void;
}

export function TeamBuilderSidebar({
    isOpen,
    isLoading,
    teams,
    currentTeam,
    galleries,
    selectedGallery,
    onToggle,
    onSelectTeam,
    onCreateTeam,
    onDeleteTeam,
    onSelectGallery,
}: TeamBuilderSidebarProps) {
    const [tab, setTab] = useState<"recent" | "gallery">("recent");
    const [messageApi, contextHolder] = message.useMessage();

    const recentTeams = useMemo(
        () => [...teams].sort((left, right) => new Date(right.updated_at ?? 0).getTime() - new Date(left.updated_at ?? 0).getTime()),
        [teams]
    );

    const galleryOptions = useMemo(
        () => galleries.map((gallery) => ({ value: gallery.id, label: gallery.config.name })),
        [galleries]
    );

    const createFromPrimaryTemplate = () => {
        const template = selectedGallery?.config.components.teams[0];
        if (!template) {
            return;
        }

        const team: Team = {
            component: {
                ...structuredClone(template),
                label: `${template.label ?? "team"}_${Date.now().toString().slice(-5)}`,
            },
        };

        onCreateTeam(team);
        setTab("recent");
        messageApi.success(`\"${team.component.label}\" added to Recents`);
    };

    if (!isOpen) {
        return (
            <div className="h-full bg-white/90">
                {contextHolder}
                <div className="flex h-full flex-col items-center gap-3 px-2 py-3">
                    <Tooltip title={`Teams (${teams.length})`} placement="right">
                        <button onClick={onToggle} className="rounded-xl border border-[#e2e8f0] bg-white p-2 text-[#64748b] shadow-sm transition hover:border-[#bfdbfe] hover:bg-[#f8fbff] hover:text-[#2563eb]">
                            <PanelLeftOpen className="h-5 w-5" />
                        </button>
                    </Tooltip>
                    <Tooltip title="Create new team" placement="right">
                        <Button type="text" className="!flex !h-10 !w-10 !items-center !justify-center !rounded-xl !border !border-[#e2e8f0] !bg-white !p-0 !text-[#2563eb] !shadow-sm" icon={<Plus className="h-4 w-4" />} onClick={createFromPrimaryTemplate} />
                    </Tooltip>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col bg-white/92 backdrop-blur">
            {contextHolder}
            <div className="border-b border-[#dbe3ef] px-4 py-5">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-base font-semibold tracking-[-0.02em] text-[#0f172a]">Teams</span>
                            <span className="rounded-full border border-[#dbe3ef] bg-[#eef4ff] px-2.5 py-0.5 text-xs font-medium text-[#2563eb]">{teams.length}</span>
                        </div>
                        <div className="mt-1 text-xs leading-5 text-[#64748b]">Recent teams and gallery templates with AutoGen-style stacked panel spacing.</div>
                    </div>
                    <button onClick={onToggle} className="rounded-xl border border-transparent p-2 text-[#64748b] transition hover:border-[#e2e8f0] hover:bg-[#f8fafc] hover:text-[#2563eb]">
                        <PanelLeftClose className="h-5 w-5" />
                    </button>
                </div>
            </div>

            <div className="px-4 pb-4 pt-4">
                <Button type="primary" block icon={<Plus className="h-4 w-4" />} onClick={createFromPrimaryTemplate} disabled={!selectedGallery?.config.components.teams.length} className="!h-11 !rounded-xl !border-0 !bg-[#2563eb] !shadow-[0_10px_24px_rgba(37,99,235,0.2)]">
                    New Team
                </Button>
            </div>

            <div className="px-4 pb-4">
                <div className="grid grid-cols-2 rounded-2xl bg-[#f8fafc] p-1">
                    <button
                        onClick={() => setTab("recent")}
                        className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${tab === "recent" ? "bg-white text-[#2563eb] shadow-sm" : "text-[#64748b]"}`}
                    >
                        <History className="h-4 w-4" />
                        Recents <span className="text-xs">({recentTeams.length})</span>
                    </button>
                    <button
                        onClick={() => setTab("gallery")}
                        className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${tab === "gallery" ? "bg-white text-[#2563eb] shadow-sm" : "text-[#64748b]"}`}
                    >
                        <GalleryHorizontalEnd className="h-4 w-4" />
                        From Gallery
                    </button>
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                {tab === "recent" ? (
                    recentTeams.length === 0 && !isLoading ? (
                        <div className="rounded-[18px] border border-dashed border-[#dbe3ef] bg-[#f8fafc] p-4">
                            <Empty description="No recent teams found" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {recentTeams.map((team) => {
                                const active = currentTeam?.id === team.id;
                                const participantCount = team.component.config.participants?.length ?? 0;

                                return (
                                    <div key={team.id ?? team.component.label} className="relative">
                                        <div className={`absolute left-1 top-2 h-[calc(100%-16px)] w-1 rounded-full ${active ? "bg-[#2563eb]" : "bg-transparent"}`} />
                                        <button
                                            onClick={() => onSelectTeam(team)}
                                            className={`group ml-2 flex w-[calc(100%-8px)] flex-col rounded-[18px] border px-4 py-3.5 text-left transition ${active ? "border-[#cfe0ff] bg-[#f5f9ff] shadow-[0_8px_24px_rgba(37,99,235,0.08)]" : "border-transparent bg-white hover:border-[#e2e8f0] hover:bg-[#fbfdff]"}`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <span className="block truncate text-sm font-semibold text-[#0f172a]">{team.component.label}</span>
                                                    {!team.id ? <span className="mt-1 inline-flex rounded-full bg-[#fff7ed] px-2 py-0.5 text-[11px] font-medium text-[#c2410c]">Draft team</span> : null}
                                                </div>
                                                {team.id ? (
                                                    <button
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                            onDeleteTeam(team.id!);
                                                        }}
                                                        className="rounded-lg p-1 opacity-0 transition-opacity hover:bg-[#fef2f2] group-hover:opacity-100"
                                                    >
                                                        <Trash2 className="h-4 w-4 text-[#ef4444]" />
                                                    </button>
                                                ) : null}
                                            </div>
                                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                                                <span className="rounded-full bg-[#f8fafc] px-2.5 py-1 text-[#475569]">{team.component.component_type}</span>
                                                <span>•</span>
                                                <div className="flex items-center gap-1">
                                                    <Bot className="h-3 w-3" />
                                                    <span>{participantCount} agents</span>
                                                </div>
                                            </div>
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )
                ) : (
                    <div className="space-y-3 p-1">
                        <div className="rounded-[18px] border border-[#dbe3ef] bg-[#f8fafc] px-3 py-3 text-xs leading-5 text-[#64748b]">
                            <div className="mb-2 flex items-center gap-2 font-medium text-[#0f172a]"><Sparkles className="h-4 w-4 text-[#2563eb]" />Gallery Templates</div>
                            Choose a gallery and duplicate a template into Recents.
                        </div>
                        <Select
                            className="w-full"
                            placeholder="Select gallery"
                            value={selectedGallery?.id}
                            onChange={(value) => onSelectGallery(galleries.find((gallery) => gallery.id === value) ?? null)}
                            options={galleryOptions}
                        />

                        {selectedGallery?.config.components.teams.map((teamTemplate) => {
                            const participantCount = teamTemplate.config.participants?.length ?? 0;
                            return (
                                <div key={`${teamTemplate.label}-${teamTemplate.component_type}`} className="group rounded-[18px] border border-[#dbe3ef] bg-white px-4 py-3.5 transition hover:border-[#cfe0ff] hover:bg-[#f8fbff] hover:shadow-[0_8px_24px_rgba(37,99,235,0.06)]">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <div className="text-sm font-semibold text-[#0f172a]">{teamTemplate.label}</div>
                                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                                                <span className="rounded-full bg-[#f8fafc] px-2.5 py-1">{teamTemplate.component_type}</span>
                                                <span>•</span>
                                                <span>{participantCount} agents</span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => {
                                                const team: Team = {
                                                    component: {
                                                        ...structuredClone(teamTemplate),
                                                        label: `${teamTemplate.label}_${Date.now().toString().slice(-5)}`,
                                                    },
                                                };
                                                onCreateTeam(team);
                                                setTab("recent");
                                                messageApi.success(`\"${team.component.label}\" added to Recents`);
                                            }}
                                            className="rounded-lg p-1 transition hover:bg-[#eef4ff]"
                                        >
                                            <Copy className="h-4 w-4 text-[#6b7280] group-hover:text-[#2563eb]" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
