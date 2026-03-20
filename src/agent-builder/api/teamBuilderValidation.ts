import type {
    AgentConfig,
    AssistantAgentConfig,
    Component,
    ComponentTypes,
    ModelConfig,
    TeamConfig,
    TerminationConfig,
    ToolConfig,
    WorkbenchConfig,
} from "../types/autogen";

export type TeamBuilderValidationSeverity = "error" | "warning";

export interface TeamBuilderValidationIssue {
    severity: TeamBuilderValidationSeverity;
    field: string;
    error: string;
    suggestion?: string;
}

export interface TeamBuilderValidationResult {
    is_valid: boolean;
    errors: TeamBuilderValidationIssue[];
    warnings: TeamBuilderValidationIssue[];
    validated_at: string;
}

export interface TeamBuilderRunRequest {
    component: Component<TeamConfig>;
    input: string;
}

export interface TeamBuilderRunTurn {
    id: string;
    role: "user" | "system" | "agent";
    source: string;
    content: string;
    status?: "ok" | "warning";
}

export interface TeamBuilderRunResult {
    status: "completed" | "blocked";
    summary: string;
    output?: string;
    turns: TeamBuilderRunTurn[];
    validation: TeamBuilderValidationResult;
    limitations: string[];
    simulated: boolean;
}

function pushIssue(
    issues: TeamBuilderValidationIssue[],
    severity: TeamBuilderValidationSeverity,
    field: string,
    error: string,
    suggestion?: string
) {
    issues.push({ severity, field, error, suggestion });
}

function asAssistantAgentConfig(config: AgentConfig): AssistantAgentConfig | null {
    return "model_client" in config ? (config as AssistantAgentConfig) : null;
}

function hasNamedComponent(component: Component<any> | undefined, type: ComponentTypes) {
    return Boolean(component && component.component_type === type);
}

function validateModel(component: Component<ModelConfig> | undefined, fieldPrefix: string, errors: TeamBuilderValidationIssue[], warnings: TeamBuilderValidationIssue[]) {
    if (!component) {
        pushIssue(errors, "error", fieldPrefix, "Missing model component", "Attach a model client before validating or running the team.");
        return;
    }

    const modelName = typeof component.config?.model === "string" ? component.config.model.trim() : "";
    if (!modelName) {
        pushIssue(errors, "error", `${fieldPrefix}.config.model`, "Model name is required", "Set a concrete model identifier such as gpt-4o-mini or another supported model.");
    }

    const apiKey = typeof component.config?.api_key === "string" ? component.config.api_key.trim() : "";
    if (!apiKey) {
        pushIssue(
            warnings,
            "warning",
            `${fieldPrefix}.config.api_key`,
            "Model API key is not present in the saved config",
            "Provide credentials through environment-backed backend configuration if direct keys should not be stored in JSON."
        );
    }
}

function validateTool(component: Component<ToolConfig>, fieldPrefix: string, warnings: TeamBuilderValidationIssue[]) {
    const name = typeof component.config?.name === "string" ? component.config.name.trim() : "";
    if (!name) {
        pushIssue(warnings, "warning", `${fieldPrefix}.config.name`, "Tool name is missing", "Assign a stable tool name so prompts and traces are easier to interpret.");
    }

    const sourceCode = typeof component.config?.source_code === "string" ? component.config.source_code.trim() : "";
    if (!sourceCode) {
        pushIssue(
            warnings,
            "warning",
            `${fieldPrefix}.config.source_code`,
            "Tool source code is empty",
            "Populate the function body or connect the tool to a backend executor before expecting runtime behavior."
        );
    }
}

function validateWorkbench(component: Component<WorkbenchConfig>, fieldPrefix: string, warnings: TeamBuilderValidationIssue[]) {
    const tools = Array.isArray((component.config as { tools?: Component<ToolConfig>[] }).tools)
        ? ((component.config as { tools?: Component<ToolConfig>[] }).tools ?? [])
        : [];

    if (tools.length === 0) {
        pushIssue(
            warnings,
            "warning",
            `${fieldPrefix}.config.tools`,
            "Workbench has no tools configured",
            "Add at least one tool or remove the workbench if it is not required for this agent."
        );
    }
}

function validateTermination(component: Component<TerminationConfig> | undefined, fieldPrefix: string, warnings: TeamBuilderValidationIssue[]) {
    if (!component) {
        pushIssue(
            warnings,
            "warning",
            fieldPrefix,
            "Termination condition is not configured",
            "Add a termination condition to avoid unbounded conversation loops during execution."
        );
        return;
    }

    if ("max_messages" in component.config && typeof component.config.max_messages !== "number") {
        pushIssue(warnings, "warning", `${fieldPrefix}.config.max_messages`, "Termination max_messages should be a number", "Set max_messages to a positive integer.");
    }
}

function validateTeamComponent(component: Component<TeamConfig>): TeamBuilderValidationResult {
    const errors: TeamBuilderValidationIssue[] = [];
    const warnings: TeamBuilderValidationIssue[] = [];
    const participants = Array.isArray(component.config?.participants) ? component.config.participants : [];

    const teamLabel = typeof component.label === "string" ? component.label.trim() : "";
    if (!teamLabel) {
        pushIssue(warnings, "warning", "team.label", "Team label is empty", "Provide a label so the builder, exports, and run drawer have a stable name.");
    }

    if (participants.length === 0) {
        pushIssue(errors, "error", "team.config.participants", "A team requires at least one participant", "Add one or more agents to the team root before validating or running.");
    }

    if (participants.length < 2) {
        pushIssue(
            warnings,
            "warning",
            "team.config.participants",
            "Single-agent teams have limited collaborative behavior",
            "Add more participants if you expect group orchestration or selector routing."
        );
    }

    if ("model_client" in component.config) {
        validateModel(component.config.model_client, "team.config.model_client", errors, warnings);
    }

    validateTermination(component.config.termination_condition, "team.config.termination_condition", warnings);

    const seenNames = new Set<string>();
    participants.forEach((participant, index) => {
        const fieldPrefix = `team.config.participants[${index}]`;
        const name = typeof participant.config?.name === "string" ? participant.config.name.trim() : "";

        if (!name) {
            pushIssue(errors, "error", `${fieldPrefix}.config.name`, "Agent name is required", "Give each participant a unique name.");
        } else if (seenNames.has(name)) {
            pushIssue(errors, "error", `${fieldPrefix}.config.name`, `Duplicate agent name: ${name}`, "Rename the agent so every participant name is unique.");
        } else {
            seenNames.add(name);
        }

        const description = typeof participant.config?.description === "string" ? participant.config.description.trim() : "";
        if (!description) {
            pushIssue(warnings, "warning", `${fieldPrefix}.config.description`, "Agent description is empty", "Add a short responsibility description so the team intent is clearer.");
        }

        const assistantConfig = asAssistantAgentConfig(participant.config as AgentConfig);
        if (assistantConfig) {
            validateModel(assistantConfig.model_client, `${fieldPrefix}.config.model_client`, errors, warnings);

            const tools = Array.isArray(assistantConfig.tools) ? assistantConfig.tools : [];
            tools.forEach((tool, toolIndex) => validateTool(tool, `${fieldPrefix}.config.tools[${toolIndex}]`, warnings));

            const workbenches = Array.isArray(assistantConfig.workbench)
                ? assistantConfig.workbench
                : assistantConfig.workbench
                    ? [assistantConfig.workbench]
                    : [];
            workbenches.forEach((workbench, workbenchIndex) => validateWorkbench(workbench, `${fieldPrefix}.config.workbench[${workbenchIndex}]`, warnings));

            const systemMessage = typeof assistantConfig.system_message === "string" ? assistantConfig.system_message.trim() : "";
            if (!systemMessage) {
                pushIssue(
                    warnings,
                    "warning",
                    `${fieldPrefix}.config.system_message`,
                    "Assistant system message is empty",
                    "Add a system message if the agent needs clearer operating instructions."
                );
            }
        }
    });

    return {
        is_valid: errors.length === 0,
        errors,
        warnings,
        validated_at: new Date().toISOString(),
    };
}

function summarizeParticipants(component: Component<TeamConfig>) {
    const participants = Array.isArray(component.config.participants) ? component.config.participants : [];
    return participants
        .map((participant) => participant.config?.name || participant.label || participant.component_type)
        .join(", ");
}

export const teamBuilderValidationApi = {
    async validateComponent(component: Component<TeamConfig>): Promise<TeamBuilderValidationResult> {
        return validateTeamComponent(component);
    },
    async runComponent(request: TeamBuilderRunRequest): Promise<TeamBuilderRunResult> {
        const validation = validateTeamComponent(request.component);
        const participantsSummary = summarizeParticipants(request.component);
        const limitations = [
            "Run results are simulated locally because Phase 4 does not yet include full backend workbench/session parity.",
            "Tool execution, MCP workbench execution, and multi-turn agent inference are represented as builder previews rather than live runtime outputs.",
        ];

        if (!validation.is_valid) {
            return {
                status: "blocked",
                summary: "Run blocked by validation errors.",
                turns: [
                    {
                        id: "validation-block",
                        role: "system",
                        source: "validation",
                        content: "The current team configuration has blocking validation errors. Resolve the listed issues before running the team.",
                        status: "warning",
                    },
                ],
                validation,
                limitations,
                simulated: true,
            };
        }

        const teamName = request.component.label || request.component.config.participants?.[0]?.config?.name || "Team";
        const prompt = request.input.trim() || "Run a smoke test for the configured team.";

        return {
            status: "completed",
            summary: `Simulated run prepared for ${teamName}.`,
            output: `Prompt received: ${prompt}\n\nPlanned participants: ${participantsSummary || "none"}\nValidation status: clean enough to simulate.`,
            turns: [
                {
                    id: "user-input",
                    role: "user",
                    source: "tester",
                    content: prompt,
                },
                {
                    id: "team-plan",
                    role: "system",
                    source: teamName,
                    content: `This local Phase 4 drawer simulates execution for the team with participants: ${participantsSummary || "none"}.`,
                },
                {
                    id: "team-output",
                    role: "agent",
                    source: teamName,
                    content: "Execution preview completed. Full conversational runtime parity remains out of scope until later phases.",
                },
            ],
            validation,
            limitations,
            simulated: true,
        };
    },
};
