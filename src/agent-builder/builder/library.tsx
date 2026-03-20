import { useMemo, useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Bot, Brain, ChevronDown, GripVertical, Package, Timer, Wrench } from "lucide-react";
import { Collapse, Input } from "antd";
import type { Gallery } from "../types/autogen";
import type { BuilderDragItem } from "./types";

function getComponentLabel(component: { label?: string; provider: string; config: unknown }, fallback: string) {
    const config = typeof component.config === "object" && component.config ? (component.config as Record<string, unknown>) : {};

    if (typeof component.label === "string" && component.label.trim().length > 0) {
        return component.label;
    }

    if (typeof config.name === "string" && config.name.trim().length > 0) {
        return config.name;
    }

    if (typeof config.model === "string" && config.model.trim().length > 0) {
        return config.model;
    }

    return fallback || component.provider;
}

function LibraryItem({ id, item, icon }: { id: string; item: BuilderDragItem; icon: React.ReactNode }) {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id,
        data: {
            current: item,
        },
    });

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), opacity: isDragging ? 0.6 : 1 }}
            {...attributes}
            {...listeners}
            className="flex cursor-grab items-center gap-2 rounded-[14px] border border-[#dbe3ef] bg-white px-3 py-2.5 text-sm text-[#111827] shadow-sm transition hover:border-[#bfdbfe] hover:bg-[#f8fbff] hover:shadow-[0_10px_24px_rgba(15,23,42,0.08)] active:cursor-grabbing"
        >
            <GripVertical className="h-4 w-4 text-[#9ca3af]" />
            {icon}
            <span className="truncate">{item.label}</span>
        </div>
    );
}

export function ComponentLibrary({ gallery }: { gallery: Gallery | null }) {
    const [search, setSearch] = useState("");

    const sections = useMemo(() => {
        if (!gallery) return [];
        return [
            {
                key: "agents",
                title: "Agents",
                icon: <Bot className="h-4 w-4" />,
                items: gallery.config.components.agents.map((component, index) => ({
                    id: `agent-${index}`,
                    label: getComponentLabel(component, "agent"),
                    type: "agent" as const,
                    component,
                })),
            },
            {
                key: "models",
                title: "Models",
                icon: <Brain className="h-4 w-4" />,
                items: gallery.config.components.models.map((component, index) => ({
                    id: `model-${index}`,
                    label: getComponentLabel(component, "model"),
                    type: "model" as const,
                    component,
                })),
            },
            { key: "terminations", title: "Terminations", icon: <Timer className="h-4 w-4" />, items: gallery.config.components.terminations.map((component, index) => ({ id: `termination-${index}`, label: getComponentLabel(component, "termination"), type: "termination" as const, component })) },
            { key: "workbenches", title: "Workbenches", icon: <Package className="h-4 w-4" />, items: gallery.config.components.workbenches.map((component, index) => ({ id: `workbench-${index}`, label: getComponentLabel(component, "workbench"), type: "workbench" as const, component })) },
            { key: "tools", title: "Tools", icon: <Wrench className="h-4 w-4" />, items: gallery.config.components.tools.map((component, index) => ({ id: `tool-${index}`, label: getComponentLabel(component, "tool"), type: "tool" as const, component })) },
        ] satisfies Array<{ key: string; title: string; icon: React.ReactNode; items: BuilderDragItem[] }>;
    }, [gallery]);

    return (
        <div className="flex h-full w-[294px] flex-col border-r border-[#dbe3ef] bg-[#fbfcfe]">
            <div className="border-b border-[#dbe3ef] px-4 py-4">
                <div className="text-[15px] font-semibold tracking-[-0.02em] text-[#0f172a]">Component Library</div>
                <div className="mt-1 text-xs leading-5 text-[#64748b]">Drag components onto highlighted targets to grow the team graph with AutoGen-style placement rules.</div>
                <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search components" className="mt-3" />
            </div>
            <div className="min-h-0 flex-1 overflow-auto p-3">
                <Collapse
                    ghost
                    defaultActiveKey={["agents", "models", "terminations"]}
                    expandIcon={({ isActive }) => <ChevronDown className={`h-4 w-4 transition-transform ${isActive ? "rotate-180" : ""}`} />}
                    items={sections.map((section) => ({
                        key: section.key,
                        label: <div className="flex items-center gap-2 text-sm font-medium text-[#0f172a]">{section.icon}<span>{section.title}</span></div>,
                        children: (
                            <div className="space-y-2">
                                {section.items
                                    .filter((item) => item.label.toLowerCase().includes(search.toLowerCase()))
                                    .map((item) => (
                                        <LibraryItem key={item.id} id={item.id} item={item} icon={section.icon} />
                                    ))}
                            </div>
                        ),
                    }))}
                />
            </div>
        </div>
    );
}
