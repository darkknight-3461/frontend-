export type ComponentTypes = "team" | "agent" | "model" | "tool" | "termination" | "workbench";

export interface Component<TConfig = Record<string, unknown>> {
    provider: string;
    component_type: ComponentTypes;
    version?: number;
    component_version?: number;
    description?: string | null;
    config: TConfig;
    label?: string;
}

export interface BaseNamedConfig {
    name?: string;
}

export interface RoundRobinGroupChatConfig {
    participants: Component<AgentConfig>[];
    termination_condition?: Component<TerminationConfig>;
    max_turns?: number;
}

export interface SelectorGroupChatConfig {
    participants: Component<AgentConfig>[];
    model_client: Component<ModelConfig>;
    termination_condition?: Component<TerminationConfig>;
    max_turns?: number;
    selector_prompt: string;
    allow_repeated_speaker: boolean;
}

export interface SwarmConfig {
    participants: Component<AgentConfig>[];
    termination_condition?: Component<TerminationConfig>;
    max_turns?: number;
    emit_team_events?: boolean;
}

export interface AssistantAgentConfig extends BaseNamedConfig {
    name: string;
    model_client: Component<ModelConfig>;
    description: string;
    system_message?: string;
    reflect_on_tool_use: boolean;
    tool_call_summary_format: string;
    model_client_stream: boolean;
    workbench?: Component<WorkbenchConfig> | Component<WorkbenchConfig>[];
    tools?: Component<ToolConfig>[];
}

export interface UserProxyAgentConfig extends BaseNamedConfig {
    name: string;
    description: string;
}

export interface OpenAIClientConfig extends BaseNamedConfig {
    model: string;
    api_key?: string;
    base_url?: string;
    temperature?: number;
    top_p?: number;
    timeout?: number;
    max_tokens?: number;
    organization?: string;
    tool_choice?: string | Record<string, unknown>;
    tools?: unknown[];
    metadata?: Record<string, unknown>;
}

export interface FunctionToolConfig extends BaseNamedConfig {
    name: string;
    description?: string;
    source_code?: string;
    source_code_language?: string;
    global_imports?: string[];
    has_cancellation_support?: boolean;
    strict?: boolean;
    parameters?: Record<string, unknown>;
    return_type?: string;
}

export interface MaxMessageTerminationConfig {
    max_messages: number;
    include_agent_event?: boolean;
}

export interface TextMentionTerminationConfig {
    text: string;
    sources?: string[];
}

export interface TokenUsageTerminationConfig {
    max_total_token?: number;
    max_prompt_token?: number;
    max_completion_token?: number;
}

export interface TimeoutTerminationConfig {
    timeout_seconds: number;
}

export interface HandoffTerminationConfig {
    target: string;
}

export interface SourceMatchTerminationConfig {
    source_names: string[];
    filter?: string;
}

export interface StaticWorkbenchConfig {
    tools?: Component<ToolConfig>[];
}

export interface McpWorkbenchServerParams {
    type?: string;
    command?: string;
    args?: string[];
    url?: string;
    headers?: Record<string, unknown>;
    env?: Record<string, unknown>;
    cwd?: string;
    encoding?: string;
    read_timeout_seconds?: number;
    connect_timeout_seconds?: number;
    [key: string]: unknown;
}

export interface McpWorkbenchConfig {
    server_label?: string;
    server_params?: McpWorkbenchServerParams;
    session_timeout_seconds?: number;
    timeout?: number;
    tool_filter?: {
        include?: string[];
        exclude?: string[];
    };
    metadata?: Record<string, unknown>;
}

export type WorkbenchConfig = StaticWorkbenchConfig | McpWorkbenchConfig | Record<string, unknown>;

export type TeamConfig = RoundRobinGroupChatConfig | SelectorGroupChatConfig | SwarmConfig;
export type AgentConfig = AssistantAgentConfig | UserProxyAgentConfig;
export type ModelConfig = OpenAIClientConfig | Record<string, unknown>;
export type ToolConfig = FunctionToolConfig | Record<string, unknown>;
export type TerminationConfig =
    | MaxMessageTerminationConfig
    | TextMentionTerminationConfig
    | TokenUsageTerminationConfig
    | TimeoutTerminationConfig
    | HandoffTerminationConfig
    | SourceMatchTerminationConfig;

export type BuilderComponentConfig = TeamConfig | AgentConfig | ModelConfig | ToolConfig | TerminationConfig | WorkbenchConfig | Record<string, unknown>;

export interface DBModel {
    id?: number;
    user_id?: string;
    created_at?: string;
    updated_at?: string;
    version?: number;
}

export interface Team extends DBModel {
    component: Component<TeamConfig>;
}

export interface GalleryMetadata {
    author: string;
    created_at: string;
    updated_at: string;
    version: string;
    description?: string;
}

export interface GalleryConfig {
    id: string;
    name: string;
    metadata: GalleryMetadata;
    components: {
        teams: Component<TeamConfig>[];
        agents: Component<AgentConfig>[];
        models: Component<ModelConfig>[];
        tools: Component<ToolConfig>[];
        workbenches: Component<WorkbenchConfig>[];
        terminations: Component<TerminationConfig>[];
    };
}

export interface Gallery extends DBModel {
    config: GalleryConfig;
}
