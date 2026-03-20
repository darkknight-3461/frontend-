import type { Gallery } from "../types/autogen";

export const defaultGallery: Gallery = {
    id: 1,
    config: {
        id: "default-autogen-gallery",
        name: "Default AutoGen Templates",
        metadata: {
            author: "KineticAI",
            created_at: new Date(0).toISOString(),
            updated_at: new Date(0).toISOString(),
            version: "0.1.0",
            description: "Minimal AutoGen-style starter gallery for the first Team Builder integration slice.",
        },
        components: {
            teams: [
                {
                    provider: "autogen_agentchat.teams.RoundRobinGroupChat",
                    component_type: "team",
                    label: "round_robin_team",
                    description: "A basic round robin team template.",
                    config: {
                        participants: [
                            {
                                provider: "autogen_agentchat.agents.AssistantAgent",
                                component_type: "agent",
                                label: "assistant_agent",
                                description: "Assistant agent template",
                                config: {
                                    name: "assistant_agent",
                                    description: "A helpful AI assistant",
                                    system_message: "You are a helpful AI assistant.",
                                    reflect_on_tool_use: true,
                                    tool_call_summary_format: "default",
                                    model_client_stream: false,
                                    model_client: {
                                        provider: "autogen_ext.models.openai.OpenAIChatCompletionClient",
                                        component_type: "model",
                                        label: "gpt-4o-mini",
                                        config: {
                                            model: "gpt-4o-mini",
                                            temperature: 0.7,
                                        },
                                    },
                                },
                            },
                        ],
                        termination_condition: {
                            provider: "autogen_agentchat.conditions.MaxMessageTermination",
                            component_type: "termination",
                            label: "max_messages_10",
                            config: {
                                max_messages: 10,
                            },
                        },
                        max_turns: 10,
                    },
                },
            ],
            agents: [
                {
                    provider: "autogen_agentchat.agents.AssistantAgent",
                    component_type: "agent",
                    label: "assistant_agent",
                    description: "Assistant agent template",
                    config: {
                        name: "assistant_agent",
                        description: "A helpful AI assistant",
                        system_message: "You are a helpful AI assistant.",
                        reflect_on_tool_use: true,
                        tool_call_summary_format: "default",
                        model_client_stream: false,
                        model_client: {
                            provider: "autogen_ext.models.openai.OpenAIChatCompletionClient",
                            component_type: "model",
                            label: "gpt-4o-mini",
                            config: {
                                model: "gpt-4o-mini",
                                temperature: 0.7,
                            },
                        },
                    },
                },
            ],
            models: [
                {
                    provider: "autogen_ext.models.openai.OpenAIChatCompletionClient",
                    component_type: "model",
                    label: "gpt-4o-mini",
                    config: {
                        model: "gpt-4o-mini",
                        temperature: 0.7,
                    },
                },
            ],
            tools: [
                {
                    provider: "autogen_core.tools.FunctionTool",
                    component_type: "tool",
                    label: "fetch_project_context",
                    description: "Fetch local project context for prompt grounding.",
                    config: {
                        name: "fetch_project_context",
                        description: "Fetch local project context for prompt grounding.",
                        source_code: "def fetch_project_context(topic: str) -> str:\n    return f'Context for {topic}'",
                        source_code_language: "python",
                        global_imports: [],
                        strict: false,
                        has_cancellation_support: false,
                        parameters: {
                            type: "object",
                            properties: {
                                topic: {
                                    type: "string",
                                },
                            },
                            required: ["topic"],
                        },
                        return_type: "str",
                    },
                },
            ],
            workbenches: [
                {
                    provider: "autogen_core.tools.StaticWorkbench",
                    component_type: "workbench",
                    label: "Starter Static Workbench",
                    description: "Static local tool bundle for builder parity.",
                    config: {
                        tools: [
                            {
                                provider: "autogen_core.tools.FunctionTool",
                                component_type: "tool",
                                label: "lookup_documentation",
                                description: "Lookup local docs before answering.",
                                config: {
                                    name: "lookup_documentation",
                                    description: "Lookup local docs before answering.",
                                    source_code: "def lookup_documentation(query: str) -> str:\n    return f'Documentation for {query}'",
                                    source_code_language: "python",
                                    global_imports: [],
                                    strict: false,
                                    has_cancellation_support: false,
                                    parameters: {
                                        type: "object",
                                        properties: {
                                            query: {
                                                type: "string",
                                            },
                                        },
                                        required: ["query"],
                                    },
                                    return_type: "str",
                                },
                            },
                        ],
                    },
                },
                {
                    provider: "autogen_ext.tools.mcp.McpWorkbench",
                    component_type: "workbench",
                    label: "Starter MCP Workbench",
                    description: "Local-first MCP configuration surface.",
                    config: {
                        server_label: "local-mcp",
                        session_timeout_seconds: 60,
                        timeout: 30,
                        tool_filter: {
                            include: ["search_docs"],
                            exclude: [],
                        },
                        metadata: {
                            phase: "phase-5",
                        },
                        server_params: {
                            type: "StdioServerParams",
                            command: "python",
                            args: ["-m", "local_mcp_server"],
                            env: {},
                            cwd: ".",
                        },
                    },
                },
            ],
            terminations: [
                {
                    provider: "autogen_agentchat.conditions.MaxMessageTermination",
                    component_type: "termination",
                    label: "max_messages_10",
                    config: {
                        max_messages: 10,
                    },
                },
            ],
        },
    },
};
