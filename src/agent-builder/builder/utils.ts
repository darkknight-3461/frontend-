import type { XYPosition } from "@xyflow/react";
import type {
    AgentConfig,
    AssistantAgentConfig,
    BuilderComponentConfig,
    Component,
    ComponentTypes,
    ModelConfig,
    RoundRobinGroupChatConfig,
    SelectorGroupChatConfig,
    StaticWorkbenchConfig,
    SwarmConfig,
    TeamConfig,
    TerminationConfig,
    ToolConfig,
    WorkbenchConfig,
} from "../types/autogen";
import { clearUserPositionedFlags, getStoredPosition, isComponentUserPositioned, saveNodePosition } from "./layoutStorage";
import type { BuilderDropTarget, BuilderDropZone, BuilderEdge, BuilderGraphState, BuilderNode, BuilderNodeMetadata } from "./types";

const TEAM_NODE_ID = "team-root";
const TEAM_POSITION = { x: 120, y: 220 };
const AGENT_START = { x: 520, y: 140 };
const AGENT_GAP_Y = 220;
const DEFAULT_NODE_DIMENSIONS = { width: 272, height: 140 };

export interface LayoutOptions {
    teamId?: string | null;
    preserveUserPositions?: boolean;
}

function cloneValue<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

export function cloneComponent<TConfig>(component: Component<TConfig>): Component<TConfig> {
    return cloneValue(component);
}

export function cloneTeamComponent(component: Component<TeamConfig>): Component<TeamConfig> {
    return cloneComponent(component);
}

export function isSelectorTeam(component: Component<TeamConfig>): component is Component<SelectorGroupChatConfig> {
    return component.provider.includes("SelectorGroupChat");
}

export function isSwarmTeam(component: Component<TeamConfig>): component is Component<SwarmConfig> {
    return component.provider.includes("Swarm");
}

export function isRoundRobinTeam(component: Component<TeamConfig>): component is Component<RoundRobinGroupChatConfig> {
    return component.provider.includes("RoundRobinGroupChat");
}

export function isAssistantAgent(component: Component<AgentConfig>): component is Component<AssistantAgentConfig> {
    return component.provider.includes("AssistantAgent");
}

export function isStaticWorkbench(component: Component<WorkbenchConfig>): component is Component<StaticWorkbenchConfig> {
    return component.provider.includes("StaticWorkbench");
}

export function hasAgentModelClient(component: Component<AgentConfig>): component is Component<AssistantAgentConfig> {
    return isAssistantAgent(component);
}

export function componentDisplayName(component: Component<BuilderComponentConfig>) {
    if (component.label) {
        return component.label;
    }

    if (typeof component.config === "object" && component.config) {
        const config = component.config as Record<string, unknown>;
        if (typeof config.name === "string" && config.name.trim()) {
            return config.name;
        }
        if (typeof config.model === "string" && config.model.trim()) {
            return config.model;
        }
    }

    return component.component_type;
}

export function supportsDrop(targetType: ComponentTypes, incomingType: ComponentTypes) {
    const compatibility: Record<ComponentTypes, ComponentTypes[]> = {
        team: ["agent", "termination", "model"],
        agent: ["model", "tool", "workbench"],
        model: [],
        tool: [],
        termination: [],
        workbench: ["tool"],
    };

    return compatibility[targetType]?.includes(incomingType) ?? false;
}

export function parseDropTarget(dropTargetId: string, nodes: BuilderNode[]): BuilderDropTarget | null {
    const [nodeId, zone] = dropTargetId.split("@@@");

    if (!nodeId || !zone) {
        return null;
    }

    if (!["agent-zone", "model-zone", "termination-zone", "workbench-zone", "tool-zone"].includes(zone)) {
        return null;
    }

    const node = nodes.find((entry) => entry.id === nodeId);
    if (!node) {
        return null;
    }

    return {
        nodeId,
        nodeType: node.type as ComponentTypes,
        zone: zone as BuilderDropZone,
    };
}

export function isDropZoneCompatible(target: BuilderDropTarget, draggedType: ComponentTypes) {
    if (!supportsDrop(target.nodeType, draggedType)) {
        return false;
    }

    if (target.nodeType === "team") {
        return (
            (target.zone === "agent-zone" && draggedType === "agent") ||
            (target.zone === "termination-zone" && draggedType === "termination") ||
            (target.zone === "model-zone" && draggedType === "model")
        );
    }

    if (target.nodeType === "agent") {
        return (
            (target.zone === "model-zone" && draggedType === "model") ||
            (target.zone === "workbench-zone" && (draggedType === "workbench" || draggedType === "tool")) ||
            (target.zone === "tool-zone" && draggedType === "tool")
        );
    }

    return false;
}

function createNodeMetadata(partial?: Partial<BuilderNodeMetadata>): BuilderNodeMetadata {
    return {
        dimensions: DEFAULT_NODE_DIMENSIONS,
        isUserPositioned: false,
        lastAutoLayoutAt: null,
        lastManualPositionAt: null,
        ...partial,
    };
}

function createNode(id: string, component: Component<BuilderComponentConfig>, position: XYPosition, metadata?: Partial<BuilderNodeMetadata>): BuilderNode {
    return {
        id,
        position,
        type: component.component_type,
        data: {
            component: cloneComponent(component),
            type: component.component_type,
            label: componentDisplayName(component),
            metadata: createNodeMetadata(metadata),
        },
    };
}

function defaultAgentPosition(index: number): XYPosition {
    return {
        x: AGENT_START.x,
        y: AGENT_START.y + index * AGENT_GAP_Y,
    };
}

function sortAgentsByGraph(nodes: BuilderNode[], edges: BuilderEdge[]) {
    return edges
        .filter((edge) => edge.source === TEAM_NODE_ID && edge.type === "agent-connection")
        .map((edge) => nodes.find((node) => node.id === edge.target))
        .filter((node): node is BuilderNode => Boolean(node))
        .sort((left, right) => {
            if (left.position.y !== right.position.y) {
                return left.position.y - right.position.y;
            }
            return left.id.localeCompare(right.id);
        });
}

function getStoredOrFallbackPosition(teamId: string | null | undefined, component: Component<BuilderComponentConfig>, fallback: XYPosition, preserveUserPositions = true) {
    if (!teamId) {
        return { position: fallback, isUserPositioned: false };
    }

    const stored = getStoredPosition(teamId, component);
    if (!stored) {
        return { position: fallback, isUserPositioned: false };
    }

    if (preserveUserPositions || !stored.isUserPositioned) {
        return { position: stored.position, isUserPositioned: stored.isUserPositioned };
    }

    return { position: fallback, isUserPositioned: false };
}

export function teamComponentToGraph(component: Component<TeamConfig>, options: LayoutOptions = {}): BuilderGraphState {
    const { teamId = null, preserveUserPositions = true } = options;

    const participantNodes = component.config.participants.map((participant, index) => {
        const fallback = defaultAgentPosition(index);
        const stored = getStoredOrFallbackPosition(teamId, participant as Component<BuilderComponentConfig>, fallback, preserveUserPositions);
        return createNode(`agent-${index + 1}`, participant as Component<BuilderComponentConfig>, stored.position, {
            isUserPositioned: stored.isUserPositioned,
        });
    });

    const averageAgentY = participantNodes.length > 0 ? participantNodes.reduce((sum, node) => sum + node.position.y, 0) / participantNodes.length : TEAM_POSITION.y;
    const teamFallback = { ...TEAM_POSITION, y: Math.max(TEAM_POSITION.y, averageAgentY) };
    const teamStored = getStoredOrFallbackPosition(teamId, component as Component<BuilderComponentConfig>, teamFallback, preserveUserPositions);
    const teamNode = createNode(TEAM_NODE_ID, component as Component<BuilderComponentConfig>, teamStored.position, {
        isUserPositioned: teamStored.isUserPositioned,
    });

    const edges: BuilderEdge[] = participantNodes.map((agentNode) => ({
        id: `edge-${TEAM_NODE_ID}-${agentNode.id}`,
        source: TEAM_NODE_ID,
        target: agentNode.id,
        sourceHandle: "team-agents-out",
        targetHandle: `${agentNode.id}-agent-in`,
        type: "agent-connection",
    }));

    return { nodes: [teamNode, ...participantNodes], edges };
}

function normalizeWorkbenches(workbench: Component<WorkbenchConfig> | Component<WorkbenchConfig>[] | undefined) {
    if (!workbench) {
        return [];
    }
    return Array.isArray(workbench) ? [...workbench] : [workbench];
}

export function normalizeAgentWorkbenches(workbench: Component<WorkbenchConfig> | Component<WorkbenchConfig>[] | undefined) {
    return normalizeWorkbenches(workbench);
}

export function normalizeWorkbenchTools(tools: Component<ToolConfig>[] | undefined) {
    return Array.isArray(tools) ? [...tools] : [];
}

function ensureStaticWorkbench(agent: Component<AssistantAgentConfig>) {
    const workbenches = normalizeWorkbenches(agent.config.workbench);
    const existingIndex = workbenches.findIndex((workbench) => isStaticWorkbench(workbench));

    if (existingIndex >= 0) {
        return { workbenches, index: existingIndex };
    }

    const staticWorkbench: Component<StaticWorkbenchConfig> = {
        provider: "autogen_core.tools.StaticWorkbench",
        component_type: "workbench",
        version: 1,
        label: "Static Workbench",
        description: "Auto-generated static workbench for attached tools",
        config: { tools: [] },
    };

    workbenches.push(staticWorkbench);
    return { workbenches, index: workbenches.length - 1 };
}

export function graphToTeamComponent(nodes: BuilderNode[], edges: BuilderEdge[]): Component<TeamConfig> | null {
    const teamNode = nodes.find((node) => node.id === TEAM_NODE_ID);
    if (!teamNode) {
        return null;
    }

    const teamComponent = cloneComponent(teamNode.data.component as Component<TeamConfig>);
    teamComponent.config.participants = sortAgentsByGraph(nodes, edges).map((node) => cloneComponent(node.data.component as Component<AgentConfig>));
    return teamComponent;
}

export function assignTeamModel(target: Component<TeamConfig>, model: Component<ModelConfig>) {
    if (isSelectorTeam(target)) {
        target.config.model_client = cloneComponent(model);
    }
}

export function assignAgentModel(target: Component<AgentConfig>, model: Component<ModelConfig>) {
    if (hasAgentModelClient(target)) {
        target.config.model_client = cloneComponent(model);
    }
}

export function assignTermination(team: Component<TeamConfig>, termination: Component<TerminationConfig>) {
    team.config.termination_condition = cloneComponent(termination);
}

export function assignWorkbench(agent: Component<AgentConfig>, workbench: Component<WorkbenchConfig>) {
    if (!isAssistantAgent(agent)) {
        return;
    }
    const current = normalizeWorkbenches((agent.config as AssistantAgentConfig).workbench);
    current.push(cloneComponent(workbench));
    (agent.config as AssistantAgentConfig).workbench = current;
}

export function assignToolToAgent(agent: Component<AgentConfig>, tool: Component<ToolConfig>) {
    if (!isAssistantAgent(agent)) {
        return;
    }

    const { workbenches, index } = ensureStaticWorkbench(agent);
    const targetWorkbench = workbenches[index];
    if (isStaticWorkbench(targetWorkbench)) {
        const tools = targetWorkbench.config.tools ? [...targetWorkbench.config.tools] : [];
        tools.push(cloneComponent(tool));
        targetWorkbench.config.tools = tools;
    }
    agent.config.workbench = workbenches;
}

export function removeWorkbenchFromAgent(agent: Component<AgentConfig>, index: number) {
    if (!isAssistantAgent(agent)) {
        return;
    }

    const current = normalizeWorkbenches(agent.config.workbench);
    current.splice(index, 1);
    agent.config.workbench = current;
}

export function removeDirectToolFromAgent(agent: Component<AgentConfig>, index: number) {
    if (!isAssistantAgent(agent)) {
        return;
    }

    const tools = Array.isArray(agent.config.tools) ? [...agent.config.tools] : [];
    tools.splice(index, 1);
    agent.config.tools = tools;
}

export function removeToolFromWorkbench(workbench: Component<WorkbenchConfig>, index: number) {
    const config = workbench.config as StaticWorkbenchConfig;
    const tools = normalizeWorkbenchTools(config.tools);
    tools.splice(index, 1);
    config.tools = tools;
}

export function relabelNode(node: BuilderNode): BuilderNode {
    return {
        ...node,
        data: {
            ...node.data,
            label: componentDisplayName(node.data.component as Component<BuilderComponentConfig>),
        },
    };
}

export function updateNodePosition(node: BuilderNode, position: XYPosition, isUserPositioned: boolean): BuilderNode {
    return {
        ...node,
        position,
        data: {
            ...node.data,
            metadata: createNodeMetadata({
                ...node.data.metadata,
                isUserPositioned,
                lastManualPositionAt: isUserPositioned ? Date.now() : node.data.metadata?.lastManualPositionAt ?? null,
                lastAutoLayoutAt: isUserPositioned ? node.data.metadata?.lastAutoLayoutAt ?? null : Date.now(),
            }),
        },
    };
}

export function applyAutoLayout(graph: BuilderGraphState, options: LayoutOptions = {}): BuilderGraphState {
    const { teamId = null, preserveUserPositions = true } = options;
    const orderedAgents = sortAgentsByGraph(graph.nodes, graph.edges);

    const nextAgentNodes = orderedAgents.map((node, index) => {
        const fallback = defaultAgentPosition(index);
        const shouldKeepCurrent = preserveUserPositions && (node.data.metadata?.isUserPositioned || (teamId ? isComponentUserPositioned(teamId, node.data.component as Component<BuilderComponentConfig>) : false));
        const position = shouldKeepCurrent ? node.position : getStoredOrFallbackPosition(teamId, node.data.component as Component<BuilderComponentConfig>, fallback, preserveUserPositions).position;
        return updateNodePosition(node, position, shouldKeepCurrent);
    });

    const stationaryNodes = graph.nodes.filter((node) => node.id !== TEAM_NODE_ID && !nextAgentNodes.find((agentNode) => agentNode.id === node.id));
    const averageAgentY = nextAgentNodes.length > 0 ? nextAgentNodes.reduce((sum, node) => sum + node.position.y, 0) / nextAgentNodes.length : TEAM_POSITION.y;
    const teamNode = graph.nodes.find((node) => node.id === TEAM_NODE_ID);
    const nextTeamNode = teamNode
        ? updateNodePosition(
            teamNode,
            preserveUserPositions && teamNode.data.metadata?.isUserPositioned ? teamNode.position : { ...TEAM_POSITION, y: Math.max(TEAM_POSITION.y, averageAgentY) },
            preserveUserPositions && Boolean(teamNode.data.metadata?.isUserPositioned)
        )
        : createNode(TEAM_NODE_ID, graphToTeamComponent(graph.nodes, graph.edges) as Component<BuilderComponentConfig>, TEAM_POSITION);

    if (teamId) {
        if (!preserveUserPositions) {
            clearUserPositionedFlags(teamId);
        }
        [nextTeamNode, ...nextAgentNodes, ...stationaryNodes].forEach((node) => {
            saveNodePosition(teamId, node.data.component as Component<BuilderComponentConfig>, node.position, Boolean(node.data.metadata?.isUserPositioned));
        });
    }

    return {
        nodes: [nextTeamNode, ...nextAgentNodes, ...stationaryNodes].map(relabelNode),
        edges: cloneValue(graph.edges),
    };
}
