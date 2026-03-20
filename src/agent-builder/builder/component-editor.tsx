import { useEffect, useMemo, useState } from "react";
import { Button, Collapse, Drawer, Empty, Input, InputNumber, Select, Switch, Tag } from "antd";
import { ChevronLeft, Plus, Settings2, Trash2 } from "lucide-react";
import type {
    AgentConfig,
    AssistantAgentConfig,
    BuilderComponentConfig,
    Component,
    ModelConfig,
    TeamConfig,
    TerminationConfig,
    ToolConfig,
    WorkbenchConfig,
} from "../types/autogen";
import {
    componentDisplayName,
    hasAgentModelClient,
    isAssistantAgent,
    isSelectorTeam,
    isStaticWorkbench,
    isSwarmTeam,
    normalizeAgentWorkbenches,
    normalizeWorkbenchTools,
    removeDirectToolFromAgent,
    removeToolFromWorkbench,
    removeWorkbenchFromAgent,
} from "./utils";

type EditableComponent = Component<BuilderComponentConfig>;

interface EditPathItem {
    parentField: string;
    index?: number;
    label: string;
}

interface ComponentEditorDrawerProps {
    component: EditableComponent | null;
    open: boolean;
    onClose: () => void;
    onChange: (component: EditableComponent) => void;
}

function cloneValue<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

function normalizeWorkbenches(workbench: Component<WorkbenchConfig> | Component<WorkbenchConfig>[] | undefined) {
    return normalizeAgentWorkbenches(workbench);
}

function createFunctionToolComponent(): Component<ToolConfig> {
    return {
        provider: "autogen_core.tools.FunctionTool",
        component_type: "tool",
        version: 1,
        label: "new_function_tool",
        description: "New function tool",
        config: {
            name: "new_function_tool",
            description: "",
            source_code: "def new_function_tool():\n    return \"todo\"",
            source_code_language: "python",
            global_imports: [],
            strict: false,
            has_cancellation_support: false,
            parameters: {
                type: "object",
                properties: {},
            },
            return_type: "str",
        },
    };
}

function createStaticWorkbenchComponent(): Component<WorkbenchConfig> {
    return {
        provider: "autogen_core.tools.StaticWorkbench",
        component_type: "workbench",
        version: 1,
        label: "Static Workbench",
        description: "Locally configured static workbench",
        config: {
            tools: [],
        },
    };
}

function createMcpWorkbenchComponent(): Component<WorkbenchConfig> {
    return {
        provider: "autogen_ext.tools.mcp.McpWorkbench",
        component_type: "workbench",
        version: 1,
        label: "MCP Workbench",
        description: "Local-first MCP configuration surface",
        config: {
            server_label: "local-mcp-server",
            session_timeout_seconds: 60,
            timeout: 30,
            tool_filter: {
                include: [],
                exclude: [],
            },
            metadata: {},
            server_params: {
                type: "StdioServerParams",
                command: "python",
                args: [],
                env: {},
                cwd: "",
            },
        },
    };
}

function getNestedComponent(root: EditableComponent, path: EditPathItem[]): EditableComponent {
    return path.reduce<EditableComponent>((current, segment) => {
        const field = (current.config as Record<string, unknown>)[segment.parentField];

        if (segment.parentField === "workbench") {
            const normalized = normalizeWorkbenches(field as Component<WorkbenchConfig> | Component<WorkbenchConfig>[] | undefined);
            return (normalized[segment.index ?? 0] as EditableComponent | undefined) ?? current;
        }

        if (segment.parentField === "tools") {
            const items = Array.isArray(field) ? field : [];
            return (items[segment.index ?? 0] as EditableComponent | undefined) ?? current;
        }

        return (field as EditableComponent | undefined) ?? current;
    }, root);
}

function updateNestedComponent(root: EditableComponent, path: EditPathItem[], updates: EditableComponent): EditableComponent {
    if (path.length === 0) {
        return cloneValue(updates);
    }

    const [current, ...rest] = path;
    const config = root.config as Record<string, unknown>;

    if (current.parentField === "workbench") {
        const workbenches = normalizeWorkbenches(config.workbench as Component<WorkbenchConfig> | Component<WorkbenchConfig>[] | undefined);
        const index = current.index ?? 0;
        workbenches[index] = updateNestedComponent(workbenches[index] as EditableComponent, rest, updates) as Component<WorkbenchConfig>;
        return {
            ...root,
            config: {
                ...config,
                workbench: workbenches,
            } as BuilderComponentConfig,
        };
    }

    if (current.parentField === "tools") {
        const tools = Array.isArray(config.tools) ? [...(config.tools as Component<ToolConfig>[])] : [];
        const index = current.index ?? 0;
        tools[index] = updateNestedComponent(tools[index] as EditableComponent, rest, updates) as Component<ToolConfig>;
        return {
            ...root,
            config: {
                ...config,
                tools,
            } as BuilderComponentConfig,
        };
    }

    const nested = config[current.parentField] as EditableComponent | undefined;
    if (!nested) {
        return root;
    }

    return {
        ...root,
        config: {
            ...config,
            [current.parentField]: updateNestedComponent(nested, rest, updates),
        } as BuilderComponentConfig,
    };
}

function updateComponentConfig<T extends BuilderComponentConfig>(component: Component<T>, patch: Partial<T>): Component<T> {
    return {
        ...component,
        config: {
            ...component.config,
            ...patch,
        },
    };
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
    return (
        <div>
            <div className="text-sm font-medium text-[#111827]">{title}</div>
            {subtitle ? <div className="text-xs text-[#6b7280]">{subtitle}</div> : null}
        </div>
    );
}

function TextField({ label, value, onChange, placeholder, multiline = false }: { label: string; value?: string | null; onChange: (value: string) => void; placeholder?: string; multiline?: boolean }) {
    return (
        <label className="block space-y-1">
            <span className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">{label}</span>
            {multiline ? (
                <Input.TextArea value={value ?? ""} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={4} />
            ) : (
                <Input value={value ?? ""} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
            )}
        </label>
    );
}

function NumberField({ label, value, onChange, min, max, step }: { label: string; value?: number; onChange: (value: number | undefined) => void; min?: number; max?: number; step?: number }) {
    return (
        <label className="block space-y-1">
            <span className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">{label}</span>
            <InputNumber className="w-full" value={value} onChange={(next) => onChange(typeof next === "number" ? next : undefined)} min={min} max={max} step={step} />
        </label>
    );
}

function BooleanField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
    return (
        <div className="flex items-center justify-between rounded-md border border-[#e5e7eb] px-3 py-2">
            <span className="text-sm text-[#111827]">{label}</span>
            <Switch checked={checked} onChange={onChange} />
        </div>
    );
}

function JsonField({ label, value, onChange, rows = 6 }: { label: string; value: unknown; onChange: (value: unknown) => void; rows?: number }) {
    const serialized = typeof value === "string" ? value : JSON.stringify(value ?? {}, null, 2);

    return (
        <label className="block space-y-1">
            <span className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">{label}</span>
            <Input.TextArea
                value={serialized}
                rows={rows}
                onChange={(event) => {
                    const nextValue = event.target.value;
                    try {
                        onChange(nextValue.trim() ? JSON.parse(nextValue) : {});
                    } catch {
                        onChange(nextValue);
                    }
                }}
            />
        </label>
    );
}

function TeamFields({ component, onChange, onNavigate }: { component: Component<TeamConfig>; onChange: (component: Component<TeamConfig>) => void; onNavigate: (item: EditPathItem) => void }) {
    const teamName = component.label ?? "";
    const panels = [
        {
            key: "details",
            label: <SectionTitle title="Component details" subtitle="Identity and description" />,
            children: (
                <div className="space-y-3">
                    <TextField label="Label" value={teamName} onChange={(label) => onChange({ ...component, label })} placeholder="Team label" />
                    <TextField label="Description" value={component.description} onChange={(description) => onChange({ ...component, description })} placeholder="Describe the team" multiline />
                    <NumberField label="Max turns" value={component.config.max_turns} onChange={(max_turns) => onChange(updateComponentConfig(component, { max_turns }))} min={1} />
                </div>
            ),
        },
    ];

    if (isSelectorTeam(component)) {
        panels.push({
            key: "selector",
            label: <SectionTitle title="Selector settings" subtitle="Model-backed speaker selection" />,
            children: (
                <div className="space-y-3">
                    <TextField label="Selector prompt" value={component.config.selector_prompt} onChange={(selector_prompt) => onChange(updateComponentConfig(component, { selector_prompt }))} multiline />
                    <BooleanField label="Allow repeated speaker" checked={component.config.allow_repeated_speaker} onChange={(allow_repeated_speaker) => onChange(updateComponentConfig(component, { allow_repeated_speaker }))} />
                    <div className="rounded-md border border-[#e5e7eb] p-3">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <div className="text-sm font-medium text-[#111827]">Model client</div>
                                <div className="text-xs text-[#6b7280]">{componentDisplayName(component.config.model_client)}</div>
                            </div>
                            <Button size="small" onClick={() => onNavigate({ parentField: "model_client", label: componentDisplayName(component.config.model_client) })}>Edit</Button>
                        </div>
                    </div>
                </div>
            ),
        });
    }

    if (isSwarmTeam(component)) {
        panels.push({
            key: "swarm",
            label: <SectionTitle title="Swarm settings" subtitle="Swarm-specific runtime behavior" />,
            children: <BooleanField label="Emit team events" checked={Boolean(component.config.emit_team_events)} onChange={(emit_team_events) => onChange(updateComponentConfig(component, { emit_team_events }))} />,
        });
    }

    panels.push({
        key: "termination",
        label: <SectionTitle title="Termination condition" subtitle="Open nested termination editor" />,
        children: component.config.termination_condition ? (
            <div className="rounded-md border border-[#e5e7eb] p-3">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <div className="text-sm font-medium text-[#111827]">{componentDisplayName(component.config.termination_condition)}</div>
                        <div className="text-xs text-[#6b7280]">{component.config.termination_condition.provider}</div>
                    </div>
                    <Button size="small" onClick={() => component.config.termination_condition && onNavigate({ parentField: "termination_condition", label: componentDisplayName(component.config.termination_condition) })}>Edit</Button>
                </div>
            </div>
        ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No termination condition attached" />
        ),
    });

    return <Collapse bordered={false} defaultActiveKey={panels.map((panel) => panel.key)} items={panels} />;
}

function AgentFields({ component, onChange, onNavigate }: { component: Component<AgentConfig>; onChange: (component: Component<AgentConfig>) => void; onNavigate: (item: EditPathItem) => void }) {
    const workbenches = isAssistantAgent(component) ? normalizeWorkbenches(component.config.workbench) : [];
    const tools: Component<ToolConfig>[] = isAssistantAgent(component) && Array.isArray(component.config.tools) ? component.config.tools : [];

    return (
        <Collapse
            bordered={false}
            defaultActiveKey={["details", "model", "capabilities"]}
            items={[
                {
                    key: "details",
                    label: <SectionTitle title="Agent details" subtitle="Name, label and prompting" />,
                    children: (
                        <div className="space-y-3">
                            <TextField label="Name" value={component.config.name} onChange={(name) => onChange(updateComponentConfig(component, { name }))} placeholder="Agent name" />
                            <TextField label="Label" value={component.label} onChange={(label) => onChange({ ...component, label })} placeholder="Canvas label" />
                            <TextField label="Description" value={component.description ?? component.config.description} onChange={(description) => onChange({ ...updateComponentConfig(component, { description } as Partial<AssistantAgentConfig>), description })} multiline />
                            {isAssistantAgent(component) ? <TextField label="System message" value={component.config.system_message} onChange={(system_message) => onChange(updateComponentConfig(component, { system_message }))} multiline /> : null}
                        </div>
                    ),
                },
                {
                    key: "model",
                    label: <SectionTitle title="Model" subtitle="Navigate into attached model client" />,
                    children: hasAgentModelClient(component) ? (
                        <div className="rounded-md border border-[#e5e7eb] p-3">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <div className="text-sm font-medium text-[#111827]">{componentDisplayName(component.config.model_client)}</div>
                                    <div className="text-xs text-[#6b7280]">{component.config.model_client.provider}</div>
                                </div>
                                <Button size="small" onClick={() => onNavigate({ parentField: "model_client", label: componentDisplayName(component.config.model_client) })}>Edit</Button>
                            </div>
                        </div>
                    ) : (
                        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="This agent type has no model client" />
                    ),
                },
                {
                    key: "capabilities",
                    label: <SectionTitle title="Capabilities" subtitle="Tool and workbench behavior" />,
                    children: (
                        <div className="space-y-3">
                            {isAssistantAgent(component) ? (
                                <>
                                    <BooleanField label="Reflect on tool use" checked={component.config.reflect_on_tool_use} onChange={(reflect_on_tool_use) => onChange(updateComponentConfig(component, { reflect_on_tool_use }))} />
                                    <BooleanField label="Stream model client" checked={component.config.model_client_stream} onChange={(model_client_stream) => onChange(updateComponentConfig(component, { model_client_stream }))} />
                                    <TextField label="Tool call summary format" value={component.config.tool_call_summary_format} onChange={(tool_call_summary_format) => onChange(updateComponentConfig(component, { tool_call_summary_format }))} />
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-[#6b7280]">
                                            <span>Workbenches</span>
                                            <div className="flex gap-2">
                                                <Button size="small" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onChange(updateComponentConfig(component, { workbench: [...workbenches, createStaticWorkbenchComponent()] }))}>Static</Button>
                                                <Button size="small" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onChange(updateComponentConfig(component, { workbench: [...workbenches, createMcpWorkbenchComponent()] }))}>MCP</Button>
                                            </div>
                                        </div>
                                        {workbenches.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No workbenches attached" /> : workbenches.map((workbench, index) => (
                                            <div key={`${workbench.label ?? workbench.provider}-${index}`} className="flex items-center justify-between rounded-md border border-[#e5e7eb] px-3 py-2">
                                                <div>
                                                    <div className="text-sm font-medium text-[#111827]">{componentDisplayName(workbench)}</div>
                                                    <div className="text-xs text-[#6b7280]">{workbench.provider}</div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Button size="small" onClick={() => onNavigate({ parentField: "workbench", index, label: componentDisplayName(workbench) })}>Edit</Button>
                                                    <Button
                                                        size="small"
                                                        danger
                                                        icon={<Trash2 className="h-3.5 w-3.5" />}
                                                        onClick={() => {
                                                            const next = cloneValue(component);
                                                            removeWorkbenchFromAgent(next, index);
                                                            onChange(next);
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <div className="text-sm text-[#6b7280]">User proxy agents currently expose a reduced editable surface in this parity phase.</div>
                            )}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-[#6b7280]">
                                    <span>Direct tools</span>
                                    <Button size="small" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onChange(updateComponentConfig(component, { tools: [...tools, createFunctionToolComponent()] }))}>Add tool</Button>
                                </div>
                                {tools.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No direct tools configured" /> : tools.map((tool: Component<ToolConfig>, index: number) => (
                                    <div key={`${tool.label ?? tool.provider}-${index}`} className="flex items-center justify-between rounded-md border border-[#e5e7eb] px-3 py-2">
                                        <div>
                                            <div className="text-sm font-medium text-[#111827]">{componentDisplayName(tool)}</div>
                                            <div className="text-xs text-[#6b7280]">{tool.provider}</div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button size="small" onClick={() => onNavigate({ parentField: "tools", index, label: componentDisplayName(tool) })}>Edit</Button>
                                            <Button
                                                size="small"
                                                danger
                                                icon={<Trash2 className="h-3.5 w-3.5" />}
                                                onClick={() => {
                                                    const next = cloneValue(component);
                                                    removeDirectToolFromAgent(next, index);
                                                    onChange(next);
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ),
                },
            ]}
        />
    );
}

function ModelFields({ component, onChange }: { component: Component<ModelConfig>; onChange: (component: Component<ModelConfig>) => void }) {
    const config = component.config;

    return (
        <Collapse
            bordered={false}
            defaultActiveKey={["details", "parameters"]}
            items={[
                {
                    key: "details",
                    label: <SectionTitle title="Model details" subtitle="Provider metadata and endpoint identity" />,
                    children: (
                        <div className="space-y-3">
                            <TextField label="Label" value={component.label} onChange={(label) => onChange({ ...component, label })} placeholder="Model label" />
                            <TextField label="Description" value={component.description} onChange={(description) => onChange({ ...component, description })} multiline />
                            <TextField label="Model" value={typeof config.model === "string" ? config.model : ""} onChange={(model) => onChange(updateComponentConfig(component, { model }))} placeholder="gpt-4o-mini" />
                            <TextField label="Base URL" value={typeof config.base_url === "string" ? config.base_url : ""} onChange={(base_url) => onChange(updateComponentConfig(component, { base_url }))} placeholder="https://api.openai.com/v1" />
                            <TextField label="Organization" value={typeof config.organization === "string" ? config.organization : ""} onChange={(organization) => onChange(updateComponentConfig(component, { organization }))} />
                            <TextField label="API key" value={typeof config.api_key === "string" ? config.api_key : ""} onChange={(api_key) => onChange(updateComponentConfig(component, { api_key }))} />
                        </div>
                    ),
                },
                {
                    key: "parameters",
                    label: <SectionTitle title="Inference parameters" subtitle="Common OpenAI-compatible options" />,
                    children: (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <NumberField label="Temperature" value={typeof config.temperature === "number" ? config.temperature : undefined} onChange={(temperature) => onChange(updateComponentConfig(component, { temperature }))} min={0} max={2} step={0.1} />
                            <NumberField label="Top P" value={typeof config.top_p === "number" ? config.top_p : undefined} onChange={(top_p) => onChange(updateComponentConfig(component, { top_p }))} min={0} max={1} step={0.1} />
                            <NumberField label="Timeout" value={typeof config.timeout === "number" ? config.timeout : undefined} onChange={(timeout) => onChange(updateComponentConfig(component, { timeout }))} min={1} />
                            <NumberField label="Max tokens" value={typeof config.max_tokens === "number" ? config.max_tokens : undefined} onChange={(max_tokens) => onChange(updateComponentConfig(component, { max_tokens }))} min={1} />
                            <JsonField label="Tool choice" value={config.tool_choice ?? "auto"} onChange={(tool_choice) => onChange(updateComponentConfig(component, { tool_choice }))} rows={4} />
                            <JsonField label="Metadata" value={config.metadata ?? {}} onChange={(metadata) => onChange(updateComponentConfig(component, { metadata: typeof metadata === "string" ? { raw: metadata } : (metadata as Record<string, unknown>) }))} rows={4} />
                        </div>
                    ),
                },
            ]}
        />
    );
}

function TerminationFields({ component, onChange }: { component: Component<TerminationConfig>; onChange: (component: Component<TerminationConfig>) => void }) {
    const provider = component.provider;
    const config = component.config as Record<string, unknown>;

    return (
        <Collapse
            bordered={false}
            defaultActiveKey={["details", "config"]}
            items={[
                {
                    key: "details",
                    label: <SectionTitle title="Termination details" subtitle="Basic component identity" />,
                    children: (
                        <div className="space-y-3">
                            <TextField label="Label" value={component.label} onChange={(label) => onChange({ ...component, label })} />
                            <TextField label="Description" value={component.description} onChange={(description) => onChange({ ...component, description })} multiline />
                            <div className="rounded-md border border-[#e5e7eb] px-3 py-2 text-sm text-[#374151]">Provider: <span className="font-mono text-xs">{provider}</span></div>
                        </div>
                    ),
                },
                {
                    key: "config",
                    label: <SectionTitle title="Configuration" subtitle="Typed fields by termination subtype" />,
                    children: (
                        <div className="space-y-3">
                            {"max_messages" in config ? <NumberField label="Max messages" value={typeof config.max_messages === "number" ? config.max_messages : undefined} onChange={(max_messages) => onChange(updateComponentConfig(component, { max_messages }))} min={1} /> : null}
                            {"include_agent_event" in config ? <BooleanField label="Include agent event" checked={Boolean(config.include_agent_event)} onChange={(include_agent_event) => onChange(updateComponentConfig(component, { include_agent_event }))} /> : null}
                            {"text" in config ? <TextField label="Text mention" value={typeof config.text === "string" ? config.text : ""} onChange={(text) => onChange(updateComponentConfig(component, { text }))} /> : null}
                            {"sources" in config ? <Select mode="tags" value={Array.isArray(config.sources) ? (config.sources as string[]) : []} onChange={(sources) => onChange(updateComponentConfig(component, { sources }))} placeholder="Add sources" /> : null}
                            {"source_names" in config ? <Select mode="tags" value={Array.isArray(config.source_names) ? (config.source_names as string[]) : []} onChange={(source_names) => onChange(updateComponentConfig(component, { source_names }))} placeholder="Add source names" /> : null}
                            {"filter" in config ? <TextField label="Filter" value={typeof config.filter === "string" ? config.filter : ""} onChange={(filter) => onChange(updateComponentConfig(component, { filter }))} /> : null}
                            {"timeout_seconds" in config ? <NumberField label="Timeout seconds" value={typeof config.timeout_seconds === "number" ? config.timeout_seconds : undefined} onChange={(timeout_seconds) => onChange(updateComponentConfig(component, { timeout_seconds }))} min={1} /> : null}
                            {"target" in config ? <TextField label="Target" value={typeof config.target === "string" ? config.target : ""} onChange={(target) => onChange(updateComponentConfig(component, { target }))} /> : null}
                            {"max_total_token" in config ? <NumberField label="Max total token" value={typeof config.max_total_token === "number" ? config.max_total_token : undefined} onChange={(max_total_token) => onChange(updateComponentConfig(component, { max_total_token }))} min={1} /> : null}
                            {"max_prompt_token" in config ? <NumberField label="Max prompt token" value={typeof config.max_prompt_token === "number" ? config.max_prompt_token : undefined} onChange={(max_prompt_token) => onChange(updateComponentConfig(component, { max_prompt_token }))} min={1} /> : null}
                            {"max_completion_token" in config ? <NumberField label="Max completion token" value={typeof config.max_completion_token === "number" ? config.max_completion_token : undefined} onChange={(max_completion_token) => onChange(updateComponentConfig(component, { max_completion_token }))} min={1} /> : null}
                        </div>
                    ),
                },
            ]}
        />
    );
}

function ToolFields({ component, onChange }: { component: Component<ToolConfig>; onChange: (component: Component<ToolConfig>) => void }) {
    const config = component.config as Record<string, unknown>;

    return (
        <div className="space-y-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                Local-first tool editing is available for metadata, schema, and source payloads. Live execution parity remains intentionally deferred beyond Phase 5.
            </div>
            <Collapse
                bordered={false}
                defaultActiveKey={["details"]}
                items={[
                    {
                        key: "details",
                        label: <SectionTitle title="Tool details" subtitle="Safe editable metadata and payload" />,
                        children: (
                            <div className="space-y-3">
                                <TextField label="Name" value={typeof config.name === "string" ? config.name : component.label} onChange={(name) => onChange(updateComponentConfig(component, { name }))} />
                                <TextField label="Label" value={component.label} onChange={(label) => onChange({ ...component, label })} />
                                <TextField label="Description" value={typeof config.description === "string" ? config.description : component.description} onChange={(description) => onChange({ ...updateComponentConfig(component, { description }), description })} multiline />
                                <TextField label="Return type" value={typeof config.return_type === "string" ? config.return_type : ""} onChange={(return_type) => onChange(updateComponentConfig(component, { return_type }))} />
                                {"source_code_language" in config ? <TextField label="Source language" value={typeof config.source_code_language === "string" ? config.source_code_language : ""} onChange={(source_code_language) => onChange(updateComponentConfig(component, { source_code_language }))} /> : null}
                                {"source_code" in config ? <TextField label="Source code" value={typeof config.source_code === "string" ? config.source_code : ""} onChange={(source_code) => onChange(updateComponentConfig(component, { source_code }))} multiline /> : null}
                                {Array.isArray(config.global_imports) ? <Select mode="tags" value={config.global_imports as string[]} onChange={(global_imports) => onChange(updateComponentConfig(component, { global_imports }))} placeholder="Add import strings" /> : null}
                                {"strict" in config ? <BooleanField label="Strict" checked={Boolean(config.strict)} onChange={(strict) => onChange(updateComponentConfig(component, { strict }))} /> : null}
                                {"has_cancellation_support" in config ? <BooleanField label="Cancellation support" checked={Boolean(config.has_cancellation_support)} onChange={(has_cancellation_support) => onChange(updateComponentConfig(component, { has_cancellation_support }))} /> : null}
                                {"parameters" in config ? <JsonField label="Parameters schema" value={config.parameters ?? {}} onChange={(parameters) => onChange(updateComponentConfig(component, { parameters: typeof parameters === "string" ? { raw: parameters } : parameters as Record<string, unknown> }))} rows={8} /> : null}
                            </div>
                        ),
                    },
                ]}
            />
        </div>
    );
}

function WorkbenchFields({ component, onChange, onNavigate }: { component: Component<WorkbenchConfig>; onChange: (component: Component<WorkbenchConfig>) => void; onNavigate: (item: EditPathItem) => void }) {
    const config = component.config as Record<string, unknown>;
    const staticTools = isStaticWorkbench(component) ? normalizeWorkbenchTools(config.tools as Component<ToolConfig>[] | undefined) : [];
    const serverParams = (config.server_params ?? {}) as Record<string, unknown>;

    return (
        <Collapse
            bordered={false}
            defaultActiveKey={["details", "config"]}
            items={[
                {
                    key: "details",
                    label: <SectionTitle title="Workbench details" subtitle="Identity and runtime type" />,
                    children: (
                        <div className="space-y-3">
                            <TextField label="Label" value={component.label} onChange={(label) => onChange({ ...component, label })} />
                            <TextField label="Description" value={component.description} onChange={(description) => onChange({ ...component, description })} multiline />
                            <div className="flex flex-wrap gap-2">
                                <Tag color={isStaticWorkbench(component) ? "blue" : "green"}>{isStaticWorkbench(component) ? "Static workbench" : "MCP workbench"}</Tag>
                                <Tag>{component.provider}</Tag>
                            </div>
                        </div>
                    ),
                },
                {
                    key: "config",
                    label: <SectionTitle title="Configuration" subtitle="Typed fields for static or MCP workbench modes" />,
                    children: isStaticWorkbench(component) ? (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between gap-3">
                                <div className="text-sm text-[#6b7280]">Static workbench tools are editable through nested tool entries.</div>
                                <Button size="small" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onChange(updateComponentConfig(component, { tools: [...staticTools, createFunctionToolComponent()] }))}>Add tool</Button>
                            </div>
                            {staticTools.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No tools in static workbench" /> : staticTools.map((tool, index) => (
                                <div key={`${tool.label ?? tool.provider}-${index}`} className="flex items-center justify-between rounded-md border border-[#e5e7eb] px-3 py-2">
                                    <div>
                                        <div className="text-sm font-medium text-[#111827]">{componentDisplayName(tool)}</div>
                                        <div className="text-xs text-[#6b7280]">{tool.provider}</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button size="small" onClick={() => onNavigate({ parentField: "tools", index, label: componentDisplayName(tool) })}>Edit</Button>
                                        <Button
                                            size="small"
                                            danger
                                            icon={<Trash2 className="h-3.5 w-3.5" />}
                                            onClick={() => {
                                                const next = cloneValue(component);
                                                removeToolFromWorkbench(next, index);
                                                onChange(next);
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">MCP runtime execution is not wired in this phase. These values remain editable and will round-trip through builder JSON unchanged.</div>
                            <TextField label="Server label" value={typeof config.server_label === "string" ? config.server_label : ""} onChange={(server_label) => onChange(updateComponentConfig(component, { server_label }))} />
                            <NumberField label="Session timeout seconds" value={typeof config.session_timeout_seconds === "number" ? config.session_timeout_seconds : undefined} onChange={(session_timeout_seconds) => onChange(updateComponentConfig(component, { session_timeout_seconds }))} min={1} />
                            {"timeout" in config ? <NumberField label="Request timeout" value={typeof config.timeout === "number" ? config.timeout : undefined} onChange={(timeout) => onChange(updateComponentConfig(component, { timeout }))} min={1} /> : null}
                            <label className="block space-y-1">
                                <span className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">Server type</span>
                                <Select
                                    value={typeof serverParams.type === "string" ? serverParams.type : undefined}
                                    onChange={(type) => onChange(updateComponentConfig(component, { server_params: { ...serverParams, type } }))}
                                    options={[
                                        { label: "StdioServerParams", value: "StdioServerParams" },
                                        { label: "SseServerParams", value: "SseServerParams" },
                                        { label: "StreamableHttpServerParams", value: "StreamableHttpServerParams" },
                                    ]}
                                />
                            </label>
                            {"command" in serverParams ? <TextField label="Command" value={typeof serverParams.command === "string" ? serverParams.command : ""} onChange={(command) => onChange(updateComponentConfig(component, { server_params: { ...serverParams, command } }))} /> : null}
                            {"url" in serverParams ? <TextField label="URL" value={typeof serverParams.url === "string" ? serverParams.url : ""} onChange={(url) => onChange(updateComponentConfig(component, { server_params: { ...serverParams, url } }))} /> : null}
                            {"cwd" in serverParams ? <TextField label="Working directory" value={typeof serverParams.cwd === "string" ? serverParams.cwd : ""} onChange={(cwd) => onChange(updateComponentConfig(component, { server_params: { ...serverParams, cwd } }))} /> : null}
                            {"encoding" in serverParams ? <TextField label="Encoding" value={typeof serverParams.encoding === "string" ? serverParams.encoding : ""} onChange={(encoding) => onChange(updateComponentConfig(component, { server_params: { ...serverParams, encoding } }))} /> : null}
                            {"args" in serverParams ? <Select mode="tags" value={Array.isArray(serverParams.args) ? serverParams.args as string[] : []} onChange={(args) => onChange(updateComponentConfig(component, { server_params: { ...serverParams, args } }))} placeholder="Add process args" /> : null}
                            {"read_timeout_seconds" in serverParams ? <NumberField label="Read timeout seconds" value={typeof serverParams.read_timeout_seconds === "number" ? serverParams.read_timeout_seconds : undefined} onChange={(read_timeout_seconds) => onChange(updateComponentConfig(component, { server_params: { ...serverParams, read_timeout_seconds } }))} min={1} /> : null}
                            {"connect_timeout_seconds" in serverParams ? <NumberField label="Connect timeout seconds" value={typeof serverParams.connect_timeout_seconds === "number" ? serverParams.connect_timeout_seconds : undefined} onChange={(connect_timeout_seconds) => onChange(updateComponentConfig(component, { server_params: { ...serverParams, connect_timeout_seconds } }))} min={1} /> : null}
                            {"headers" in serverParams ? <JsonField label="Headers" value={serverParams.headers ?? {}} onChange={(headers) => onChange(updateComponentConfig(component, { server_params: { ...serverParams, headers: typeof headers === "string" ? { raw: headers } : headers as Record<string, unknown> } }))} rows={6} /> : null}
                            {"env" in serverParams ? <JsonField label="Environment" value={serverParams.env ?? {}} onChange={(env) => onChange(updateComponentConfig(component, { server_params: { ...serverParams, env: typeof env === "string" ? { raw: env } : env as Record<string, unknown> } }))} rows={6} /> : null}
                            {"tool_filter" in config ? (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <label className="block space-y-1">
                                        <span className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">Included tools</span>
                                        <Select mode="tags" value={Array.isArray((config.tool_filter as { include?: string[] } | undefined)?.include) ? ((config.tool_filter as { include?: string[] }).include ?? []) : []} onChange={(include) => onChange(updateComponentConfig(component, { tool_filter: { ...((config.tool_filter as Record<string, unknown>) ?? {}), include } }))} placeholder="Tool names" />
                                    </label>
                                    <label className="block space-y-1">
                                        <span className="text-xs font-medium uppercase tracking-wide text-[#6b7280]">Excluded tools</span>
                                        <Select mode="tags" value={Array.isArray((config.tool_filter as { exclude?: string[] } | undefined)?.exclude) ? ((config.tool_filter as { exclude?: string[] }).exclude ?? []) : []} onChange={(exclude) => onChange(updateComponentConfig(component, { tool_filter: { ...((config.tool_filter as Record<string, unknown>) ?? {}), exclude } }))} placeholder="Tool names" />
                                    </label>
                                </div>
                            ) : null}
                            {"metadata" in config ? <JsonField label="Workbench metadata" value={config.metadata ?? {}} onChange={(metadata) => onChange(updateComponentConfig(component, { metadata: typeof metadata === "string" ? { raw: metadata } : metadata as Record<string, unknown> }))} rows={6} /> : null}
                        </div>
                    ),
                },
            ]}
        />
    );
}

export function ComponentEditorDrawer({ component, open, onClose, onChange }: ComponentEditorDrawerProps) {
    const [workingCopy, setWorkingCopy] = useState<EditableComponent | null>(component ? cloneValue(component) : null);
    const [editPath, setEditPath] = useState<EditPathItem[]>([]);

    useEffect(() => {
        setWorkingCopy(component ? cloneValue(component) : null);
        setEditPath([]);
    }, [component]);

    const currentComponent = useMemo(() => {
        if (!workingCopy) {
            return null;
        }
        return getNestedComponent(workingCopy, editPath);
    }, [editPath, workingCopy]);

    const breadcrumb = useMemo(() => {
        const rootLabel = workingCopy ? componentDisplayName(workingCopy) : "Editor";
        return [rootLabel, ...editPath.map((item) => item.label)];
    }, [editPath, workingCopy]);

    const applyUpdate = (updatedComponent: EditableComponent) => {
        if (!workingCopy) {
            return;
        }

        const nextRoot = updateNestedComponent(workingCopy, editPath, updatedComponent);
        setWorkingCopy(nextRoot);
        onChange(nextRoot);
    };

    const renderFields = () => {
        if (!currentComponent) {
            return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Select a node to edit" />;
        }

        switch (currentComponent.component_type) {
            case "team":
                return <TeamFields component={currentComponent as Component<TeamConfig>} onChange={(next) => applyUpdate(next as EditableComponent)} onNavigate={(item) => setEditPath((existing) => [...existing, item])} />;
            case "agent":
                return <AgentFields component={currentComponent as Component<AgentConfig>} onChange={(next) => applyUpdate(next as EditableComponent)} onNavigate={(item) => setEditPath((existing) => [...existing, item])} />;
            case "model":
                return <ModelFields component={currentComponent as Component<ModelConfig>} onChange={(next) => applyUpdate(next as EditableComponent)} />;
            case "termination":
                return <TerminationFields component={currentComponent as Component<TerminationConfig>} onChange={(next) => applyUpdate(next as EditableComponent)} />;
            case "tool":
                return <ToolFields component={currentComponent as Component<ToolConfig>} onChange={(next) => applyUpdate(next as EditableComponent)} />;
            case "workbench":
                return <WorkbenchFields component={currentComponent as Component<WorkbenchConfig>} onChange={(next) => applyUpdate(next as EditableComponent)} onNavigate={(item) => setEditPath((existing) => [...existing, item])} />;
            default:
                return <JsonField label="Component config" value={currentComponent.config} onChange={(config) => applyUpdate({ ...currentComponent, config: (typeof config === "string" ? { raw: config } : config) as BuilderComponentConfig })} rows={12} />;
        }
    };

    return (
        <Drawer
            title={null}
            open={open}
            onClose={onClose}
            width={460}
            mask={false}
            placement="right"
            styles={{ body: { padding: 0 }, header: { display: "none" } }}
        >
            <div className="flex h-full flex-col bg-white">
                <div className="border-b border-[#e5e7eb] px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs text-[#6b7280]">
                                {editPath.length > 0 ? <button type="button" className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[#2563eb] hover:bg-[#eff6ff]" onClick={() => setEditPath((existing) => existing.slice(0, -1))}><ChevronLeft className="h-3.5 w-3.5" />Back</button> : null}
                                <span className="truncate">{breadcrumb.join(" / ")}</span>
                            </div>
                            <div className="mt-2 flex items-center gap-2">
                                <Settings2 className="h-4 w-4 text-[#2563eb]" />
                                <h2 className="truncate text-base font-semibold text-[#111827]">{currentComponent ? componentDisplayName(currentComponent) : "Component editor"}</h2>
                            </div>
                            {currentComponent ? <div className="mt-1 text-xs text-[#6b7280]">{currentComponent.component_type} · {currentComponent.provider}</div> : null}
                        </div>
                        <Button onClick={onClose}>Close</Button>
                    </div>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{renderFields()}</div>
            </div>
        </Drawer>
    );
}
