import { useMemo, useState } from "react";
import { Background, Controls, MiniMap, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import "antd/dist/reset.css";
import {
    Bot,
    Boxes,
    Brain,
    ChevronDown,
    ChevronRight,
    Code2,
    Download,
    GalleryHorizontalEnd,
    Grid3X3,
    History,
    ListCheck,
    MessagesSquare,
    MoreHorizontal,
    PanelLeftClose,
    PlayCircle,
    Rocket,
    Save,
    Settings,
    Sun,
    Trash2,
    Undo2,
    Redo2,
    Users,
    Wrench,
} from "lucide-react";
import { Button, ConfigProvider, Input, Switch } from "antd";

type TeamItem = {
    id: string;
    name: string;
    subtitle: string;
    agents: string;
    time: string;
};

const recents: TeamItem[] = [
    {
        id: "websurfer-1",
        name: "websurfer_team_173465...",
        subtitle: "RoundRobinGroupChat",
        agents: "1 agent",
        time: "20 days ago",
    },
    {
        id: "travel-1",
        name: "travel_approval_team",
        subtitle: "SelectorGroupChat",
        agents: "5 agents",
        time: "22 days ago",
    },
    {
        id: "websurfer-2",
        name: "websurfer_team_173449...",
        subtitle: "RoundRobinGroupChat",
        agents: "1 agent",
        time: "22 days ago",
    },
];

const galleryItems: TeamItem[] = [
    {
        id: "human-loop",
        name: "huma_in_loop_team",
        subtitle: "RoundRobinGroupChat",
        agents: "2 agents",
        time: "",
    },
    {
        id: "gallery-websurfer",
        name: "websurfer_team",
        subtitle: "RoundRobinGroupChat",
        agents: "1 agent",
        time: "",
    },
];

const librarySections = [
    {
        title: "Agents",
        count: 2,
        items: ["assistant_agent", "user_agent"],
    },
    {
        title: "Models",
        count: 1,
        items: [],
    },
    {
        title: "Tools",
        count: 2,
        items: [],
    },
    {
        title: "Terminations",
        count: 3,
        items: [],
    },
];

function nodeBox(title: string, body: string, meta?: string, width = 170) {
    return (
        <div
            style={{ width }}
            className="rounded-lg border border-[#eceef5] bg-white shadow-[0_4px_12px_rgba(15,23,42,0.06)]"
        >
            <div className="flex items-center justify-between border-b border-[#f1f3f9] px-3 py-2">
                <div className="flex items-center gap-2 text-[11px] text-[#3d4a6a]">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#d8deef] bg-[#fafbff]" />
                    <span>{title}</span>
                </div>
                <div className="flex items-center gap-2 text-[#91a0be]">
                    <span className="rounded bg-[#f7f8fc] px-1.5 py-0.5 text-[9px]">{meta ?? title}</span>
                    <span>✎</span>
                    <span>🗑</span>
                </div>
            </div>
            <div className="px-3 py-2">
                <div className="text-[10px] uppercase tracking-wide text-[#9aa6bf]">Configuration</div>
                <div className="mt-2 text-[11px] text-[#55627f]">{body}</div>
                <div className="mt-3 rounded border border-dashed border-[#d8deef] bg-[#fcfdff] px-3 py-2 text-center text-[10px] text-[#a0acc4]">
                    Drop {title === "agent" ? "model" : title === "team" ? "agents here" : title === "termination" ? "termination here" : "tools here"}
                </div>
            </div>
        </div>
    );
}

export function AgentBuilderStudio() {
    const [selectedId, setSelectedId] = useState("websurfer-1");

    const flowNodes = useMemo<Node[]>(
        () => [
            {
                id: "termination",
                position: { x: 50, y: 80 },
                data: { label: nodeBox("termination", "Max Messages: 10", "termination") },
                type: "default",
                draggable: false,
            },
            {
                id: "team",
                position: { x: 310, y: 80 },
                data: { label: nodeBox("team", "websurfer_agent", "team") },
                type: "default",
                draggable: false,
            },
            {
                id: "agent",
                position: { x: 610, y: 80 },
                data: { label: nodeBox("agent", "gpt-4o-2024-08-06", "agent") },
                type: "default",
                draggable: false,
            },
            {
                id: "model",
                position: { x: 310, y: 350 },
                data: { label: nodeBox("gpt-4o-2024-0...", "Model: gpt-4o-2024-08-06", "model", 175) },
                type: "default",
                draggable: false,
            },
        ],
        []
    );

    const flowEdges = useMemo<Edge[]>(
        () => [
            {
                id: "e-termination-team",
                source: "termination",
                target: "team",
                animated: false,
                style: { stroke: "#cfd6e6", strokeWidth: 1.5 },
                type: "smoothstep",
            },
            {
                id: "e-team-agent",
                source: "team",
                target: "agent",
                animated: false,
                style: { stroke: "#cfd6e6", strokeWidth: 1.5 },
                type: "smoothstep",
            },
            {
                id: "e-model-agent",
                source: "model",
                target: "agent",
                animated: false,
                style: { stroke: "#cfd6e6", strokeWidth: 1.5 },
                type: "smoothstep",
            },
        ],
        []
    );

    return (
        <ConfigProvider
            theme={{
                token: {
                    colorPrimary: "#5970f5",
                    borderRadius: 4,
                    colorBgContainer: "#ffffff",
                    colorText: "#334155",
                },
            }}
        >
            <div className="-m-0 h-full min-h-screen bg-white text-[#334155]">
                <div className="flex h-full min-h-screen flex-col bg-white">
                    <div className="flex min-h-0 flex-1">
                        <aside className="flex w-[310px] shrink-0 flex-col border-r border-[#e8ebf3] bg-[#fbfbfd]">
                            <div className="flex items-center gap-3 px-8 py-5">
                                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[linear-gradient(135deg,#7b8dff,#4f46e5)] text-white">
                                    <Boxes className="h-5 w-5" />
                                </div>
                                <div>
                                    <div className="text-[14px] font-semibold text-[#475569]">AutoGen Studio [Beta]</div>
                                    <div className="text-[12px] text-[#7c89a3]">Build Multi-Agent Apps</div>
                                </div>
                            </div>

                            <nav className="px-6 pt-3 text-[15px]">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-3 rounded-lg border-l-[3px] border-[#5c74f7] bg-[#eef2ff] px-4 py-3 font-medium text-[#4c5f84]">
                                        <Bot className="h-5 w-5 text-[#5c74f7]" />
                                        Team Builder
                                    </div>
                                    <div className="flex items-center gap-3 rounded-lg px-4 py-3 text-[#667794] hover:bg-[#f5f7fb]">
                                        <MessagesSquare className="h-5 w-5" />
                                        Playground
                                    </div>
                                    <div className="flex items-center gap-3 rounded-lg px-4 py-3 text-[#667794] hover:bg-[#f5f7fb]">
                                        <GalleryHorizontalEnd className="h-5 w-5" />
                                        Gallery
                                    </div>
                                    <div className="flex items-center gap-3 rounded-lg px-4 py-3 text-[#667794] hover:bg-[#f5f7fb]">
                                        <Rocket className="h-5 w-5" />
                                        Deploy
                                    </div>
                                </div>
                            </nav>

                            <div className="mt-auto flex items-center justify-between border-t border-[#e8ebf3] px-8 py-6">
                                <div className="flex items-center gap-3 text-[#4b5b77]">
                                    <Settings className="h-5 w-5" />
                                    <span className="text-[15px] font-medium">Settings</span>
                                </div>
                                <PanelLeftClose className="h-5 w-5 text-[#8090aa]" />
                            </div>
                        </aside>

                        <div className="flex min-w-0 flex-1 flex-col bg-white">
                            <header className="flex h-16 items-center justify-between border-b border-[#edf0f6] px-6">
                                <div className="text-[15px] font-medium text-[#394863]">Team Builder</div>
                                <div className="flex items-center gap-6 text-[#71819e]">
                                    <Sun className="h-4 w-4" />
                                    <div className="h-6 w-px bg-[#e8ebf3]" />
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#5c74f7] text-sm font-semibold text-white">
                                            G
                                        </div>
                                        <span className="text-[15px] text-[#51617d]">Guest User</span>
                                        <ChevronDown className="h-4 w-4" />
                                    </div>
                                </div>
                            </header>

                            <div className="flex min-h-0 flex-1">
                                <section className="flex w-[265px] shrink-0 flex-col border-r border-[#edf0f6] bg-white">
                                    <div className="flex items-center justify-between px-4 py-5">
                                        <div className="flex items-center gap-2 text-[18px] font-medium text-[#334155]">
                                            <span>Teams</span>
                                            <span className="text-sm text-[#5f74f7]">3</span>
                                        </div>
                                        <button className="text-[#7e8cab]">
                                            <PanelLeftClose className="h-5 w-5" />
                                        </button>
                                    </div>

                                    <div className="px-4 pb-4">
                                        <Button type="primary" block icon={<span className="text-lg leading-none">+</span>}>
                                            New Team
                                        </Button>
                                    </div>

                                    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
                                        <div className="mb-3 text-[13px] text-[#72819f]">Recents</div>
                                        <div className="space-y-1">
                                            {recents.map((item) => {
                                                const active = item.id === selectedId;
                                                return (
                                                    <button
                                                        key={item.id}
                                                        onClick={() => setSelectedId(item.id)}
                                                        className={`w-full border-l-[3px] px-4 py-3 text-left ${active
                                                                ? "border-[#5c74f7] bg-[#f8faff]"
                                                                : "border-transparent hover:bg-[#f8faff]"
                                                            }`}
                                                    >
                                                        <div className="truncate text-[16px] font-medium text-[#41506f]">{item.name}</div>
                                                        <div className="mt-1 flex items-center gap-2 text-[12px] text-[#7f8da8]">
                                                            <span>{item.subtitle}</span>
                                                            <span>◘</span>
                                                            <span>{item.agents}</span>
                                                        </div>
                                                        <div className="mt-1 text-[12px] text-[#7f8da8]">{item.time}</div>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <div className="mb-3 mt-6 text-[13px] text-[#72819f]">From Gallery</div>
                                        <div className="space-y-1">
                                            {galleryItems.map((item) => (
                                                <div key={item.id} className="border-l-[3px] border-transparent px-4 py-3 text-left hover:bg-[#f8faff]">
                                                    <div className="truncate text-[16px] font-medium text-[#41506f]">{item.name}</div>
                                                    <div className="mt-1 flex items-center gap-2 text-[12px] text-[#7f8da8]">
                                                        <span>{item.subtitle}</span>
                                                        <span>◘</span>
                                                        <span>{item.agents}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </section>

                                <section className="flex min-w-0 flex-1 flex-col bg-white">
                                    <div className="flex items-center gap-2 px-6 py-5 text-[14px] text-[#4e5d79]">
                                        <span className="font-medium text-[#334155]">Teams</span>
                                        <ChevronRight className="h-4 w-4 text-[#94a3b8]" />
                                        <span>websurfer_team_1734654039600</span>
                                    </div>

                                    <div className="px-6 pb-3">
                                        <div className="flex items-center justify-between rounded-md border border-dashed border-[#e6eaf3] px-4 py-3">
                                            <div className="flex items-center gap-3 text-[14px] text-[#4e5d79]">
                                                <Switch size="small" checked />
                                                <span>
                                                    Visual builder mode <span className="text-[#f59e0b]">(experimental)</span>
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-4 text-[#667794]">
                                                <Download className="h-4 w-4" />
                                                <Save className="h-4 w-4" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex min-h-0 flex-1 px-6 pb-0">
                                        <div className="flex w-[315px] shrink-0 flex-col border-r border-[#edf0f6] pr-4">
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <div className="text-[28px] font-semibold leading-none text-[#334155]">Component Library</div>
                                                    <div className="mt-3 text-[16px] text-[#74829d]">Drag a component to add it to the team</div>
                                                </div>
                                                <button className="pt-2 text-[#677792]">
                                                    <PanelLeftClose className="h-4 w-4 rotate-180" />
                                                </button>
                                            </div>

                                            <div className="mt-5">
                                                <Input placeholder="Search components..." size="large" />
                                            </div>

                                            <div className="mt-4 overflow-y-auto pr-1">
                                                {librarySections.map((section, idx) => (
                                                    <div key={section.title} className="border-b border-[#edf0f6] py-3 last:border-b-0">
                                                        <div className="mb-3 flex items-center gap-2 text-[16px] font-medium text-[#445470]">
                                                            <ChevronDown className="h-4 w-4" />
                                                            {idx === 0 ? <Bot className="h-4 w-4" /> : idx === 1 ? <Brain className="h-4 w-4" /> : idx === 2 ? <Wrench className="h-4 w-4" /> : <ListCheck className="h-4 w-4" />}
                                                            <span>
                                                                {section.title} <span className="text-[#7c8aa5]">({section.count})</span>
                                                            </span>
                                                        </div>

                                                        {section.items.length > 0 && (
                                                            <div className="space-y-2 pl-6">
                                                                {section.items.map((item) => (
                                                                    <div
                                                                        key={item}
                                                                        className="rounded-md border border-[#eef1f6] bg-white px-4 py-3 text-[15px] text-[#4a5976] shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                                                                    >
                                                                        <div className="flex items-center gap-2">
                                                                            <Bot className="h-4 w-4 text-[#60708b]" />
                                                                            {item}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="min-w-0 flex-1 pl-4">
                                            <div className="relative h-full rounded-md border border-[#edf0f6] bg-[#fbfcff]">
                                                <div className="absolute right-4 top-4 z-10 flex items-center gap-4 text-[#74829d]">
                                                    <Undo2 className="h-4 w-4" />
                                                    <Redo2 className="h-4 w-4" />
                                                    <Grid3X3 className="h-4 w-4" />
                                                    <Save className="h-4 w-4" />
                                                    <Code2 className="h-4 w-4" />
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </div>

                                                <ReactFlow
                                                    nodes={flowNodes}
                                                    edges={flowEdges}
                                                    fitView
                                                    fitViewOptions={{ padding: 0.2 }}
                                                    proOptions={{ hideAttribution: true }}
                                                    elementsSelectable={false}
                                                    nodesConnectable={false}
                                                    nodesDraggable={false}
                                                    zoomOnDoubleClick={false}
                                                >
                                                    <Background color="#e9eef8" gap={18} size={1} />
                                                    <MiniMap
                                                        pannable={false}
                                                        zoomable={false}
                                                        className="!bottom-5 !right-5 !border !border-[#eef1f6] !bg-white"
                                                    />
                                                    <Controls showInteractive={false} className="!hidden" />
                                                </ReactFlow>
                                            </div>
                                        </div>
                                    </div>

                                    <footer className="flex items-center justify-between border-t border-[#edf0f6] px-6 py-3 text-[12px] text-[#6f7e98]">
                                        <div>
                                            Maintained by the AutoGen <span className="underline">Team.</span>
                                        </div>
                                        <div>v0.4.0.dev45</div>
                                    </footer>
                                </section>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </ConfigProvider>
    );
}
