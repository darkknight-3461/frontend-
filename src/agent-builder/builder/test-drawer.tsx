import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Checkbox, Drawer, Input, Spin, Tag } from "antd";
import { PlayCircle } from "lucide-react";
import type { TeamBuilderRunResult, TeamBuilderValidationResult } from "../api/teamBuilderValidation";
import { teamBuilderValidationApi } from "../api/teamBuilderValidation";
import type { Component, TeamConfig } from "../types/autogen";

interface TeamBuilderTestDrawerProps {
    open: boolean;
    teamComponent: Component<TeamConfig>;
    teamName: string;
    latestValidation: TeamBuilderValidationResult | null;
    onClose: () => void;
}

const DEFAULT_PROMPT = "Run a quick validation smoke test for this team and summarize how the configured participants would respond.";

export function TeamBuilderTestDrawer(props: TeamBuilderTestDrawerProps) {
    const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
    const [deleteOnClose, setDeleteOnClose] = useState(true);
    const [isRunning, setIsRunning] = useState(false);
    const [result, setResult] = useState<TeamBuilderRunResult | null>(null);

    useEffect(() => {
        if (!props.open) {
            if (deleteOnClose) {
                setResult(null);
                setPrompt(DEFAULT_PROMPT);
            }
            return;
        }
        setResult(null);
    }, [deleteOnClose, props.open]);

    const validationSummary = useMemo(() => {
        const validation = result?.validation ?? props.latestValidation;
        if (!validation) {
            return "No validation has been run yet.";
        }
        return `${validation.errors.length} errors • ${validation.warnings.length} warnings`;
    }, [props.latestValidation, result?.validation]);

    const handleRun = async () => {
        setIsRunning(true);
        try {
            const runResult = await teamBuilderValidationApi.runComponent({ component: props.teamComponent, input: prompt });
            setResult(runResult);
        } finally {
            setIsRunning(false);
        }
    };

    return (
        <Drawer
            title={`Run team: ${props.teamName}`}
            placement="right"
            size="large"
            open={props.open}
            onClose={props.onClose}
            extra={
                <Checkbox checked={deleteOnClose} onChange={(event) => setDeleteOnClose(event.target.checked)}>
                    Reset preview on close
                </Checkbox>
            }
        >
            <div className="space-y-4">
                <Alert
                    type="info"
                    showIcon
                    message="Phase 4 local run drawer"
                    description="This drawer mirrors AutoGen’s run/test affordance using a local simulation adapter. It previews validation-aware execution flow without requiring full runtime backend parity."
                />

                <div className="rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-4">
                    <div className="mb-2 text-sm font-semibold text-[#111827]">Validation snapshot</div>
                    <div className="text-sm text-[#4b5563]">{validationSummary}</div>
                </div>

                <div className="space-y-2">
                    <div className="text-sm font-semibold text-[#111827]">Test input</div>
                    <Input.TextArea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} />
                    <div className="flex justify-end">
                        <Button type="primary" icon={<PlayCircle className="h-4 w-4" />} loading={isRunning} onClick={() => void handleRun()}>
                            Run Preview
                        </Button>
                    </div>
                </div>

                {isRunning ? (
                    <div className="flex items-center gap-3 rounded-lg border border-[#e5e7eb] p-4">
                        <Spin />
                        <span className="text-sm text-[#4b5563]">Preparing simulated team run...</span>
                    </div>
                ) : null}

                {result ? (
                    <div className="space-y-4">
                        <div className="rounded-lg border border-[#e5e7eb] bg-white p-4">
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                                Run status
                                <Tag color={result.status === "completed" ? "green" : "red"}>{result.status}</Tag>
                                {result.simulated ? <Tag color="blue">simulated</Tag> : null}
                            </div>
                            <div className="mt-2 text-sm text-[#4b5563]">{result.summary}</div>
                            {result.output ? <pre className="mt-3 whitespace-pre-wrap rounded-md bg-[#0f172a] p-3 text-xs text-[#e2e8f0]">{result.output}</pre> : null}
                        </div>

                        <div className="rounded-lg border border-[#e5e7eb] bg-white p-4">
                            <div className="mb-3 text-sm font-semibold text-[#111827]">Conversation preview</div>
                            <div className="space-y-3">
                                {result.turns.map((turn) => (
                                    <div key={turn.id} className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-3">
                                        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-[#6b7280]">
                                            <span>{turn.role}</span>
                                            <span>•</span>
                                            <span>{turn.source}</span>
                                            {turn.status ? <Tag color={turn.status === "warning" ? "gold" : "green"}>{turn.status}</Tag> : null}
                                        </div>
                                        <div className="mt-2 text-sm text-[#111827]">{turn.content}</div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="rounded-lg border border-[#e5e7eb] bg-white p-4">
                            <div className="mb-3 text-sm font-semibold text-[#111827]">Known limitations</div>
                            <ul className="list-disc space-y-2 pl-5 text-sm text-[#4b5563]">
                                {result.limitations.map((limitation) => (
                                    <li key={limitation}>{limitation}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ) : null}
            </div>
        </Drawer>
    );
}
