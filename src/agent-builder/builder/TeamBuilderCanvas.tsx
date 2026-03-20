import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragOverEvent, type DragStartEvent } from "@dnd-kit/core";
import { Background, MiniMap, ReactFlow, useEdgesState, useNodesState, type ReactFlowInstance } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Alert, Button, Tooltip } from "antd";
import { Download, Save } from "lucide-react";
import { teamBuilderValidationApi, type TeamBuilderValidationResult } from "../api/teamBuilderValidation";
import type { Component, Gallery, TeamConfig } from "../types/autogen";
import { ComponentEditorDrawer } from "./component-editor";
import { ComponentLibrary } from "./library";
import { edgeTypes, nodeTypes } from "./nodes";
import { useTeamBuilderStore } from "./store";
import { TeamBuilderTestDrawer } from "./test-drawer";
import { TeamBuilderToolbar } from "./toolbar";
import { ValidationPanel } from "./validation-panel";
import type { BuilderDragItem, BuilderDropFeedback, BuilderEdge, BuilderNode, TeamBuilderCanvasProps } from "./types";
import { applyAutoLayout, cloneTeamComponent, graphToTeamComponent, isDropZoneCompatible, parseDropTarget, teamComponentToGraph } from "./utils";

function cloneGraph<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

function inferTeamLayoutKey(component: Component<TeamConfig>) {
    return component.label || component.config.participants.map((participant) => participant.config.name).join("-") || "team-builder";
}

export function TeamBuilderCanvas({ teamComponent, onChange, onDirtyStateChange, onValidationStateChange, selectedGalleryLabel }: TeamBuilderCanvasProps) {
    const [nodes, setNodes, onNodesChange] = useNodesState<BuilderNode>([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState<BuilderEdge>([]);
    const [isJsonMode, setIsJsonMode] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showGrid, setShowGrid] = useState(true);
    const [showMiniMap, setShowMiniMap] = useState(true);
    const [jsonDraft, setJsonDraft] = useState(JSON.stringify(teamComponent, null, 2));
    const [activeDragItem, setActiveDragItem] = useState<BuilderDragItem | null>(null);
    const [baselineJson, setBaselineJson] = useState(JSON.stringify(teamComponent, null, 2));
    const [selectedGallery] = useState<Gallery | null>(null);
    const [validation, setValidation] = useState<TeamBuilderValidationResult | null>(null);
    const [isValidating, setIsValidating] = useState(false);
    const [isValidationOpen, setIsValidationOpen] = useState(false);
    const [isRunDrawerOpen, setIsRunDrawerOpen] = useState(false);
    const flowRef = useRef<ReactFlowInstance<BuilderNode, BuilderEdge> | null>(null);

    const { loadTeam, setGraph, history, historyIndex, undo, redo, resetHistory, addComponentToNode, autoLayout, updateNodePosition, selectedNodeId, selectNode, updateNodeComponent } = useTeamBuilderStore();

    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

    const syncFromStore = useCallback(() => {
        const state = useTeamBuilderStore.getState();
        setNodes(state.nodes);
        setEdges(state.edges);
    }, [setEdges, setNodes]);

    useEffect(() => {
        const graph = loadTeam(cloneTeamComponent(teamComponent), { teamId: inferTeamLayoutKey(teamComponent) });
        setNodes(graph.nodes);
        setEdges(graph.edges);
        const nextJson = JSON.stringify(teamComponent, null, 2);
        setJsonDraft(nextJson);
        setBaselineJson(nextJson);
        setValidation(null);
    }, [loadTeam, setEdges, setNodes, teamComponent]);

    const currentComponent = useMemo(() => graphToTeamComponent(nodes, edges) ?? cloneTeamComponent(teamComponent), [edges, nodes, teamComponent]);
    const currentJson = useMemo(() => JSON.stringify(currentComponent, null, 2), [currentComponent]);
    const isDirty = currentJson !== baselineJson;
    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < history.length - 1;
    const selectedNode = useMemo(() => nodes.find((node) => node.id === selectedNodeId) ?? null, [nodes, selectedNodeId]);

    useEffect(() => {
        if (!isJsonMode) {
            setJsonDraft(currentJson);
        }
        onDirtyStateChange?.(isDirty);
    }, [currentJson, isDirty, isJsonMode, onDirtyStateChange]);

    useEffect(() => {
        onValidationStateChange?.({
            hasRunValidation: Boolean(validation),
            isValid: validation?.is_valid ?? null,
            errors: validation?.errors.length ?? 0,
            warnings: validation?.warnings.length ?? 0,
        });
    }, [onValidationStateChange, validation]);

    const commitGraph = useCallback((graphNodes: BuilderNode[], graphEdges: BuilderEdge[]) => {
        const graph = { nodes: cloneGraph(graphNodes), edges: cloneGraph(graphEdges) };
        setGraph(graph);
        setNodes(graph.nodes);
        setEdges(graph.edges);
    }, [setEdges, setGraph, setNodes]);

    const handleDragStart = useCallback((event: DragStartEvent) => {
        const item = event.active.data.current;
        if (item && typeof item === "object" && "type" in item) {
            setActiveDragItem(item as BuilderDragItem);
        }
    }, []);

    const decorateNodesWithFeedback = useCallback((graphNodes: BuilderNode[], feedback: BuilderDropFeedback | null) => {
        return graphNodes.map((node) => ({
            ...node,
            data: {
                ...node.data,
                dropFeedback: feedback && feedback.target.nodeId === node.id ? feedback : null,
            },
        }));
    }, []);

    const handleDragOver = useCallback((event: DragOverEvent) => {
        const item = event.active.data.current;
        const overId = event.over?.id ? String(event.over.id) : null;

        if (!item || typeof item !== "object" || !("type" in item) || !overId) {
            setNodes((currentNodes) => decorateNodesWithFeedback(currentNodes, null));
            return;
        }

        const target = parseDropTarget(overId, nodes);
        if (!target) {
            setNodes((currentNodes) => decorateNodesWithFeedback(currentNodes, null));
            return;
        }

        const feedback: BuilderDropFeedback = {
            targetId: overId,
            target,
            accepts: [],
            draggedType: item.type,
            isValid: isDropZoneCompatible(target, item.type),
        };

        setNodes((currentNodes) => decorateNodesWithFeedback(currentNodes, feedback));
    }, [decorateNodesWithFeedback, nodes, setNodes]);

    const handleDragEnd = useCallback((event: DragEndEvent) => {
        setActiveDragItem(null);
        setNodes((currentNodes) => decorateNodesWithFeedback(currentNodes, null));
        const item = event.active.data.current;
        if (!event.over || !item || typeof item !== "object" || !("type" in item)) {
            return;
        }

        const dragItem = item as BuilderDragItem;
        const target = parseDropTarget(String(event.over.id), nodes);
        if (!target || !isDropZoneCompatible(target, dragItem.type)) {
            return;
        }

        const { nodeId, zone } = target;
        const nextNodes = cloneGraph(nodes);
        const nextEdges = cloneGraph(edges);

        if (nodeId === "team-root" && zone === "agent-zone" && dragItem.type === "agent") {
            const newNodeId = `agent-${Date.now()}`;
            nextNodes.push({
                id: newNodeId,
                position: { x: 520, y: 120 + nextNodes.filter((node) => node.type === "agent").length * 220 },
                type: "agent",
                data: {
                    component: cloneGraph(dragItem.component),
                    type: "agent",
                    label: dragItem.label,
                    metadata: {
                        isUserPositioned: false,
                        lastAutoLayoutAt: null,
                        lastManualPositionAt: null,
                    },
                },
            });
            nextEdges.push({ id: `edge-team-${newNodeId}`, source: "team-root", target: newNodeId, sourceHandle: "team-agents-out", targetHandle: `${newNodeId}-agent-in`, type: "agent-connection" });
            const graph = applyAutoLayout({ nodes: nextNodes, edges: nextEdges }, { teamId: useTeamBuilderStore.getState().teamId, preserveUserPositions: true });
            commitGraph(graph.nodes, graph.edges);
            return;
        }

        const node = nextNodes.find((entry) => entry.id === nodeId);
        if (!node) {
            return;
        }

        if (
            (node.type === "team" && zone === "termination-zone" && dragItem.type === "termination") ||
            (node.type === "team" && zone === "model-zone" && dragItem.type === "model") ||
            (node.type === "agent" && zone === "model-zone" && dragItem.type === "model") ||
            (node.type === "agent" && (zone === "workbench-zone" || zone === "tool-zone") && (dragItem.type === "workbench" || dragItem.type === "tool"))
        ) {
            addComponentToNode(node.id, dragItem.component);
            syncFromStore();
        }
    }, [addComponentToNode, commitGraph, decorateNodesWithFeedback, edges, nodes, setNodes, syncFromStore]);

    const handleSave = useCallback(() => {
        const parsed = isJsonMode ? (JSON.parse(jsonDraft) as Component<TeamConfig>) : currentComponent;
        onChange(parsed);
        setBaselineJson(JSON.stringify(parsed, null, 2));
        resetHistory();
    }, [currentComponent, isJsonMode, jsonDraft, onChange, resetHistory]);

    const handleJsonApply = useCallback(() => {
        const parsed = JSON.parse(jsonDraft) as Component<TeamConfig>;
        const graph = teamComponentToGraph(parsed, { teamId: useTeamBuilderStore.getState().teamId });
        setGraph(graph);
        setNodes(graph.nodes);
        setEdges(graph.edges);
    }, [jsonDraft, setEdges, setGraph, setNodes]);

    const handleDownload = useCallback(() => {
        const blob = new Blob([isJsonMode ? jsonDraft : currentJson], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `${teamComponent.label || "team"}.json`;
        anchor.click();
        URL.revokeObjectURL(url);
    }, [currentJson, isJsonMode, jsonDraft, teamComponent.label]);

    const handleValidate = useCallback(async () => {
        const component = isJsonMode ? (JSON.parse(jsonDraft) as Component<TeamConfig>) : currentComponent;
        setIsValidating(true);
        try {
            const result = await teamBuilderValidationApi.validateComponent(component);
            setValidation(result);
            setIsValidationOpen(true);
        } finally {
            setIsValidating(false);
        }
    }, [currentComponent, isJsonMode, jsonDraft]);

    const validationSummary = validation
        ? `${validation.errors.length} errors • ${validation.warnings.length} warnings`
        : "Run validation to inspect configuration issues.";

    return (
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd}>
            <div className={`${isFullscreen ? "fixed inset-4 z-50" : "relative h-full"} flex overflow-hidden rounded-[22px] border border-[#dbe3ef] bg-white shadow-[0_14px_40px_rgba(15,23,42,0.08)]`}>
                <ComponentLibrary gallery={selectedGallery} />
                <div className="relative min-w-0 flex-1 bg-[linear-gradient(180deg,#f8fbff_0%,#f1f5fb_100%)]">
                    <TeamBuilderToolbar
                        isJsonMode={isJsonMode}
                        isFullscreen={isFullscreen}
                        canUndo={canUndo}
                        canRedo={canRedo}
                        showGrid={showGrid}
                        showMiniMap={showMiniMap}
                        isValidating={isValidating}
                        validationStatus={{
                            hasRunValidation: Boolean(validation),
                            isValid: validation?.is_valid ?? null,
                            errors: validation?.errors.length ?? 0,
                            warnings: validation?.warnings.length ?? 0,
                        }}
                        onToggleView={() => setIsJsonMode((value) => !value)}
                        onUndo={() => {
                            undo();
                            syncFromStore();
                        }}
                        onRedo={() => {
                            redo();
                            syncFromStore();
                        }}
                        onToggleFullscreen={() => setIsFullscreen((value) => !value)}
                        onAutoLayout={() => {
                            autoLayout(false);
                            syncFromStore();
                        }}
                        onToggleGrid={() => setShowGrid((value) => !value)}
                        onToggleMiniMap={() => setShowMiniMap((value) => !value)}
                        onFitView={() => flowRef.current?.fitView({ padding: 0.12, duration: 250 })}
                        onValidate={() => void handleValidate()}
                        onOpenValidation={() => setIsValidationOpen(true)}
                        onRun={() => setIsRunDrawerOpen(true)}
                    />

                    <div className="flex items-center justify-between border-b border-[#dbe3ef] bg-white/88 px-5 py-4 backdrop-blur">
                        <div className="min-w-0">
                            <div className="text-[15px] font-semibold tracking-[-0.02em] text-[#0f172a]">Visual Team Builder</div>
                            <div className="mt-1 text-xs leading-5 text-[#64748b]">AutoGen-style graph canvas for the active team.{selectedGalleryLabel ? ` Gallery: ${selectedGalleryLabel}` : ""}</div>
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                                <span className="rounded-full border border-[#dbe3ef] bg-[#f8fafc] px-2.5 py-1">Validation: {validationSummary}</span>
                                <span className="rounded-full border border-[#dbe3ef] bg-[#f8fafc] px-2.5 py-1">{nodes.filter((node) => node.type === "agent").length} agent nodes</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Tooltip title="Export current team JSON"><Button className="!h-10 !rounded-xl !border-[#dbe3ef] !px-4" icon={<Download className="h-4 w-4" />} onClick={handleDownload}>Export</Button></Tooltip>
                            <Tooltip title="Save current builder state"><Button type="primary" className="!h-10 !rounded-xl !border-0 !bg-[#2563eb] !px-5 !shadow-[0_10px_24px_rgba(37,99,235,0.2)]" icon={<Save className="h-4 w-4" />} onClick={handleSave} disabled={!isDirty}>Save</Button></Tooltip>
                        </div>
                    </div>

                    {validation ? (
                        <div className="border-b border-[#dbe3ef] bg-white/92 px-4 py-3">
                            <Alert
                                type={validation.is_valid ? "success" : "warning"}
                                showIcon
                                message={validation.is_valid ? "Validation ready for run preview" : "Validation found issues"}
                                description={validationSummary}
                                action={<Button size="small" onClick={() => setIsValidationOpen(true)}>View issues</Button>}
                            />
                        </div>
                    ) : null}

                    {isJsonMode ? (
                        <div className="flex h-full flex-col gap-3 p-5">
                            <textarea value={jsonDraft} onChange={(event) => setJsonDraft(event.target.value)} spellCheck={false} className="min-h-0 flex-1 rounded-[18px] border border-[#1e293b] bg-[#0f172a] p-5 font-mono text-sm text-[#e2e8f0] outline-none shadow-inner" />
                            <div className="flex items-center justify-end gap-2">
                                <Button onClick={() => setJsonDraft(currentJson)}>Reset</Button>
                                <Button type="primary" onClick={handleJsonApply}>Apply JSON to Canvas</Button>
                            </div>
                        </div>
                    ) : (
                        <div className="h-[calc(100%-77px)] p-4 pt-3">
                            <ReactFlow
                                nodes={nodes}
                                edges={edges}
                                onInit={(instance) => {
                                    flowRef.current = instance;
                                }}
                                onNodesChange={onNodesChange}
                                onEdgesChange={onEdgesChange}
                                onNodeClick={(_, node) => selectNode(node.id)}
                                onPaneClick={() => selectNode(null)}
                                onNodeDragStop={(_, node) => {
                                    updateNodePosition(node.id, node.position, true);
                                    syncFromStore();
                                }}
                                nodeTypes={nodeTypes}
                                edgeTypes={edgeTypes}
                                fitView
                                fitViewOptions={{ padding: 0.12 }}
                                className="overflow-hidden rounded-[18px] border border-[#dbe3ef] bg-[#f8fbff]"
                            >
                                {showGrid ? <Background gap={20} color="#dbe4ef" /> : null}
                                {showMiniMap ? <MiniMap pannable zoomable nodeColor="#cbd5e1" maskColor="rgba(248,250,252,0.78)" className="!rounded-2xl !border !border-[#dbe3ef] !bg-white/95 !shadow-lg" /> : null}
                            </ReactFlow>
                        </div>
                    )}
                </div>
                <ComponentEditorDrawer
                    open={Boolean(selectedNode)}
                    component={selectedNode?.data.component ?? null}
                    onClose={() => selectNode(null)}
                    onChange={(component) => {
                        if (!selectedNode) {
                            return;
                        }
                        updateNodeComponent(selectedNode.id, component);
                        syncFromStore();
                    }}
                />
                <ValidationPanel open={isValidationOpen} validation={validation} onClose={() => setIsValidationOpen(false)} />
                <TeamBuilderTestDrawer
                    open={isRunDrawerOpen}
                    teamComponent={isJsonMode ? (JSON.parse(jsonDraft) as Component<TeamConfig>) : currentComponent}
                    teamName={currentComponent.label || "Team"}
                    latestValidation={validation}
                    onClose={() => setIsRunDrawerOpen(false)}
                />
                <DragOverlay>{activeDragItem ? <div className="rounded-xl border border-[#bfdbfe] bg-white px-3 py-2 text-sm font-medium text-[#111827] shadow-[0_12px_32px_rgba(15,23,42,0.14)]">{activeDragItem.label}</div> : null}</DragOverlay>
            </div>
        </DndContext>
    );
}
