import type { XYPosition } from "@xyflow/react";
import { create } from "zustand";
import type { AgentConfig, BuilderComponentConfig, Component, TeamConfig } from "../types/autogen";
import type { BuilderEdge, BuilderGraphState, BuilderNode } from "./types";
import {
    applyAutoLayout,
    assignAgentModel,
    assignTeamModel,
    assignTermination,
    assignToolToAgent,
    assignWorkbench,
    cloneComponent,
    graphToTeamComponent,
    relabelNode,
    teamComponentToGraph,
    updateNodePosition,
} from "./utils";
import { saveNodePosition } from "./layoutStorage";

interface TeamBuilderStoreState extends BuilderGraphState {
    teamId: string | null;
    selectedNodeId: string | null;
    history: BuilderGraphState[];
    historyIndex: number;
    loadTeam: (component: Component<TeamConfig>, options?: { teamId?: string | null }) => BuilderGraphState;
    setGraph: (graph: BuilderGraphState, pushHistory?: boolean) => void;
    selectNode: (nodeId: string | null) => void;
    updateNode: (nodeId: string, updater: (node: BuilderNode) => BuilderNode, pushHistory?: boolean) => void;
    updateNodeComponent: (nodeId: string, component: Component<BuilderComponentConfig>, pushHistory?: boolean) => void;
    updateNodePosition: (nodeId: string, position: XYPosition, isUserPositioned?: boolean) => void;
    addComponentToNode: (nodeId: string, component: Component<BuilderComponentConfig>) => void;
    removeNode: (nodeId: string) => void;
    autoLayout: (preserveUserPositions?: boolean) => void;
    undo: () => void;
    redo: () => void;
    syncToComponent: () => Component<TeamConfig> | null;
    resetHistory: () => void;
}

const MAX_HISTORY = 100;

function cloneGraph(graph: BuilderGraphState): BuilderGraphState {
    return JSON.parse(JSON.stringify(graph)) as BuilderGraphState;
}

function pushGraphHistory(state: TeamBuilderStoreState, graph: BuilderGraphState) {
    const nextGraph = cloneGraph(graph);
    const baseHistory = state.history.slice(0, state.historyIndex + 1);
    return {
        ...nextGraph,
        history: [...baseHistory, nextGraph].slice(-MAX_HISTORY),
        historyIndex: Math.min(baseHistory.length, MAX_HISTORY - 1),
    };
}

export const useTeamBuilderStore = create<TeamBuilderStoreState>((set, get) => ({
    nodes: [],
    edges: [],
    teamId: null,
    selectedNodeId: null,
    history: [],
    historyIndex: -1,
    loadTeam: (component, options) => {
        const graph = applyAutoLayout(teamComponentToGraph(component, { teamId: options?.teamId ?? null }), {
            teamId: options?.teamId ?? null,
            preserveUserPositions: true,
        });
        set({
            ...graph,
            teamId: options?.teamId ?? null,
            selectedNodeId: null,
            history: [cloneGraph(graph)],
            historyIndex: 0,
        });
        return graph;
    },
    setGraph: (graph, pushHistory = true) => {
        const state = get();
        if (!pushHistory) {
            set({ ...cloneGraph(graph) });
            return;
        }
        set(pushGraphHistory(state, graph));
    },
    selectNode: (nodeId) => set({ selectedNodeId: nodeId }),
    updateNode: (nodeId, updater, pushHistory = true) => {
        const state = get();
        const graph = {
            nodes: state.nodes.map((node) => (node.id === nodeId ? relabelNode(updater(node)) : node)),
            edges: state.edges,
        };
        state.setGraph(graph, pushHistory);
    },
    updateNodeComponent: (nodeId, component, pushHistory = true) => {
        const state = get();
        const graph = {
            nodes: state.nodes.map((node) => {
                if (node.id !== nodeId) {
                    return node;
                }

                return relabelNode({
                    ...node,
                    data: {
                        ...node.data,
                        component: cloneComponent(component),
                    },
                });
            }),
            edges: state.edges,
        };
        state.setGraph(graph, pushHistory);
    },
    updateNodePosition: (nodeId, position, isUserPositioned = true) => {
        const state = get();
        const nextNodes = state.nodes.map((node) => (node.id === nodeId ? updateNodePosition(node, position, isUserPositioned) : node));
        const graph = { nodes: nextNodes, edges: state.edges };

        const movedNode = nextNodes.find((node) => node.id === nodeId);
        if (state.teamId && movedNode) {
            saveNodePosition(state.teamId, movedNode.data.component, position, isUserPositioned);
        }

        state.setGraph(graph);
    },
    addComponentToNode: (nodeId, component) => {
        const state = get();
        const nextNodes = state.nodes.map((node) => {
            if (node.id !== nodeId) {
                return node;
            }

            const updated = cloneComponent(node.data.component);
            if (component.component_type === "termination") {
                assignTermination(updated as Component<TeamConfig>, component as Component<any>);
            }
            if (component.component_type === "model" && node.type === "team") {
                assignTeamModel(updated as Component<TeamConfig>, component as Component<any>);
            }
            if (component.component_type === "model" && node.type === "agent") {
                assignAgentModel(updated as Component<AgentConfig>, component as Component<any>);
            }
            if (component.component_type === "workbench" && node.type === "agent") {
                assignWorkbench(updated as Component<AgentConfig>, component as Component<any>);
            }
            if (component.component_type === "tool" && node.type === "agent") {
                assignToolToAgent(updated as Component<AgentConfig>, component as Component<any>);
            }

            return relabelNode({
                ...node,
                data: {
                    ...node.data,
                    component: updated,
                },
            });
        });

        state.setGraph({ nodes: nextNodes, edges: state.edges });
    },
    removeNode: (nodeId) => {
        const state = get();
        const graph = {
            nodes: state.nodes.filter((node) => node.id !== nodeId),
            edges: state.edges.filter((edge) => edge.target !== nodeId && edge.source !== nodeId),
        };
        state.setGraph(graph);
        if (state.selectedNodeId === nodeId) {
            set({ selectedNodeId: null });
        }
    },
    autoLayout: (preserveUserPositions = false) => {
        const state = get();
        state.setGraph(applyAutoLayout({ nodes: state.nodes, edges: state.edges }, { teamId: state.teamId, preserveUserPositions }));
    },
    undo: () => {
        const state = get();
        if (state.historyIndex <= 0) {
            return;
        }
        const graph = cloneGraph(state.history[state.historyIndex - 1]);
        set({ ...graph, historyIndex: state.historyIndex - 1 });
    },
    redo: () => {
        const state = get();
        if (state.historyIndex >= state.history.length - 1) {
            return;
        }
        const graph = cloneGraph(state.history[state.historyIndex + 1]);
        set({ ...graph, historyIndex: state.historyIndex + 1 });
    },
    syncToComponent: () => graphToTeamComponent(get().nodes, get().edges),
    resetHistory: () => {
        const state = get();
        const graph = { nodes: state.nodes, edges: state.edges };
        set({ history: [cloneGraph(graph)], historyIndex: 0 });
    },
}));
