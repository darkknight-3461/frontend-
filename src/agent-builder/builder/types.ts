import type { Edge, Node } from "@xyflow/react";
import type { BuilderComponentConfig, Component, ComponentTypes, TeamConfig } from "../types/autogen";

export interface BuilderNodeMetadata {
    dimensions?: {
        width: number;
        height: number;
    };
    isUserPositioned: boolean;
    lastAutoLayoutAt: number | null;
    lastManualPositionAt: number | null;
}

export interface BuilderNodeData extends Record<string, unknown> {
    component: Component<BuilderComponentConfig>;
    type: ComponentTypes;
    label?: string;
    metadata?: BuilderNodeMetadata;
}

export type BuilderNode = Node<BuilderNodeData>;

export type BuilderEdgeType = "agent-connection";

export interface BuilderEdge extends Edge {
    type: BuilderEdgeType;
}

export interface BuilderGraphState {
    nodes: BuilderNode[];
    edges: BuilderEdge[];
}

export interface BuilderDragItem {
    type: ComponentTypes;
    component: Component<BuilderComponentConfig>;
    label: string;
    id?: string;
}

export type BuilderDropZone = "agent-zone" | "model-zone" | "termination-zone" | "workbench-zone" | "tool-zone";

export interface BuilderDropTarget {
    nodeId: string;
    nodeType: ComponentTypes;
    zone: BuilderDropZone;
}

export interface BuilderDropFeedback {
    targetId: string;
    target: BuilderDropTarget;
    accepts: ComponentTypes[];
    draggedType: ComponentTypes | null;
    isValid: boolean;
}

export interface TeamBuilderCanvasProps {
    teamComponent: Component<TeamConfig>;
    selectedGalleryLabel?: string;
    onChange: (component: Component<TeamConfig>) => void;
    onDirtyStateChange?: (isDirty: boolean) => void;
    onValidationStateChange?: (summary: {
        hasRunValidation: boolean;
        isValid: boolean | null;
        errors: number;
        warnings: number;
    }) => void;
}
