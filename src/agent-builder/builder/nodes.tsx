import { memo } from "react";
import { Handle, Position, type EdgeProps, type NodeProps, BaseEdge, getBezierPath } from "@xyflow/react";
import { useDroppable } from "@dnd-kit/core";
import { Bot, Brain, Edit3, Package, Timer, Trash2, Users, Wrench } from "lucide-react";
import { useTeamBuilderStore } from "./store";
import type { BuilderDropFeedback, BuilderEdge, BuilderNode } from "./types";
import type { AgentConfig, Component, TeamConfig } from "../types/autogen";
import { componentDisplayName, hasAgentModelClient, isSelectorTeam, isSwarmTeam } from "./utils";

function DroppableZone({ id, accepts, label, dropFeedback }: { id: string; accepts: string[]; label: string; dropFeedback?: BuilderDropFeedback | null }) {
    const { isOver, setNodeRef, active } = useDroppable({ id, data: { accepts } });
    const activeType = active?.data?.current && "type" in active.data.current ? String(active.data.current.type) : "";
    const canAccept = accepts.includes(activeType);
    const isActiveTarget = dropFeedback?.targetId === id;
    const canDrop = isOver && canAccept;
    const isInvalid = isActiveTarget && dropFeedback && !dropFeedback.isValid;
    const isValid = isActiveTarget && dropFeedback?.isValid;

    return (
        <div
            ref={setNodeRef}
            className={`rounded-[14px] border border-dashed px-3 py-2.5 text-center text-[11px] font-medium transition-colors ${isValid || canDrop ? "border-[#2563eb] bg-[#eff6ff] text-[#2563eb]" : isInvalid ? "border-[#ef4444] bg-[#fef2f2] text-[#b91c1c]" : "border-[#d1d5db] bg-white text-[#6b7280]"}`}
        >
            {label}
        </div>
    );
}

function NodeCard({ id, selected, icon, title, subtitle, children, allowDelete = true }: { id: string; selected: boolean; icon: React.ReactNode; title: string; subtitle: string; children: React.ReactNode; allowDelete?: boolean }) {
    const removeNode = useTeamBuilderStore((state) => state.removeNode);
    const selectNode = useTeamBuilderStore((state) => state.selectNode);
    return (
        <div className={`w-[296px] rounded-[22px] border bg-white shadow-[0_14px_36px_rgba(15,23,42,0.08)] transition-all ${selected ? "border-[#2563eb] ring-2 ring-[#bfdbfe]" : "border-[#dbe3ef]"}`}>
            <div className="flex items-start justify-between border-b border-[#e5e7eb] bg-[#f8fafc] px-4 py-3.5">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold tracking-[-0.01em] text-[#111827]">{icon}<span className="truncate">{title}</span></div>
                    <div className="mt-1 text-xs leading-5 text-[#6b7280]">{subtitle}</div>
                </div>
                <div className="flex items-center gap-1">
                    <button type="button" onClick={() => selectNode(id)} className="rounded-lg p-1.5 text-[#6b7280] transition hover:bg-white"><Edit3 className="h-4 w-4" /></button>
                    {allowDelete ? <button type="button" onClick={() => removeNode(id)} className="rounded-lg p-1.5 text-[#ef4444] transition hover:bg-[#fef2f2]"><Trash2 className="h-4 w-4" /></button> : null}
                </div>
            </div>
            <div className="space-y-3 px-4 py-4">{children}</div>
        </div>
    );
}

export const TeamNode = memo((props: NodeProps<BuilderNode>) => {
    const component = props.data.component as Component<TeamConfig>;
    const teamKind = isSwarmTeam(component) ? "Swarm" : isSelectorTeam(component) ? "Selector" : "Round Robin";
    const dropFeedback = (props.data.dropFeedback as BuilderDropFeedback | null | undefined) ?? null;
    return (
        <NodeCard id={props.id} selected={props.selected} icon={<Users className="h-4 w-4 text-[#2563eb]" />} title={componentDisplayName(component)} subtitle={`${teamKind} team`} allowDelete={false}>
            <div className="rounded-[16px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-xs leading-5 text-[#6b7280]">{component.description || "Configure the orchestration team and connect participants from the library."}</div>
            {isSelectorTeam(component) ? (
                <div className="space-y-2">
                    <div className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">Model</div>
                    <div className="rounded-[14px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-sm text-[#111827]">{component.config.model_client ? componentDisplayName(component.config.model_client) : "No model attached"}</div>
                    <DroppableZone id={`${props.id}@@@model-zone`} accepts={["model"]} label="Drop selector model here" dropFeedback={dropFeedback} />
                </div>
            ) : null}
            <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-[#6b7280]">
                    <span>Agents</span>
                    <span>{component.config.participants.length}</span>
                </div>
                <Handle type="source" position={Position.Right} id="team-agents-out" className="!h-3 !w-3 !border-2 !border-white !bg-[#2563eb] !shadow" />
                <div className="space-y-2">
                    {component.config.participants.map((participant, index) => <div key={`${participant.label}-${index}`} className="flex items-center gap-2 rounded-[14px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-sm text-[#111827]"><Bot className="h-4 w-4 text-[#6b7280]" /><span className="truncate">{componentDisplayName(participant)}</span></div>)}
                    <DroppableZone id={`${props.id}@@@agent-zone`} accepts={["agent"]} label="Drop agents here" dropFeedback={dropFeedback} />
                </div>
            </div>
            <div className="space-y-2">
                <div className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">Termination</div>
                <div className="rounded-[14px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-sm text-[#111827]">{component.config.termination_condition ? componentDisplayName(component.config.termination_condition) : "No termination attached"}</div>
                <DroppableZone id={`${props.id}@@@termination-zone`} accepts={["termination"]} label="Drop termination here" dropFeedback={dropFeedback} />
            </div>
        </NodeCard>
    );
});

export const AgentNode = memo((props: NodeProps<BuilderNode>) => {
    const component = props.data.component as Component<AgentConfig>;
    const modelLabel = hasAgentModelClient(component) && component.config.model_client ? componentDisplayName(component.config.model_client) : "No model attached";
    const workbenches = "workbench" in component.config && component.config.workbench ? (Array.isArray(component.config.workbench) ? component.config.workbench : [component.config.workbench]) : [];
    const dropFeedback = (props.data.dropFeedback as BuilderDropFeedback | null | undefined) ?? null;
    return (
        <NodeCard id={props.id} selected={props.selected} icon={<Bot className="h-4 w-4 text-[#7c3aed]" />} title={componentDisplayName(component)} subtitle={component.description || component.provider}>
            <Handle type="target" position={Position.Left} id={`${props.id}-agent-in`} className="!h-3 !w-3 !border-2 !border-white !bg-[#7c3aed] !shadow" />
            <div className="space-y-2">
                <div className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">Model</div>
                <div className="flex items-center gap-2 rounded-[14px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-sm text-[#111827]"><Brain className="h-4 w-4 text-[#6b7280]" /><span className="truncate">{modelLabel}</span></div>
                <DroppableZone id={`${props.id}@@@model-zone`} accepts={["model"]} label="Drop model here" dropFeedback={dropFeedback} />
            </div>
            <div className="space-y-2">
                <div className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">Workbenches</div>
                <div className="space-y-2">
                    {workbenches.map((workbench, index) => <div key={`${workbench.label}-${index}`} className="flex items-center gap-2 rounded-[14px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-sm text-[#111827]"><Package className="h-4 w-4 text-[#6b7280]" /><span className="truncate">{componentDisplayName(workbench)}</span></div>)}
                    <DroppableZone id={`${props.id}@@@workbench-zone`} accepts={["workbench", "tool"]} label="Drop workbench or tool here" dropFeedback={dropFeedback} />
                </div>
            </div>
            <div className="space-y-2">
                <div className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">Tools</div>
                <DroppableZone id={`${props.id}@@@tool-zone`} accepts={["tool"]} label="Drop tool into agent toolchain" dropFeedback={dropFeedback} />
            </div>
        </NodeCard>
    );
});

export const nodeTypes = {
    team: TeamNode,
    agent: AgentNode,
};

export function AgentConnectionEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition }: EdgeProps<BuilderEdge>) {
    const [path] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
    return <BaseEdge id={id} path={path} style={{ stroke: "#94a3b8", strokeWidth: 2 }} />;
}

export const edgeTypes = {
    "agent-connection": AgentConnectionEdge,
};
