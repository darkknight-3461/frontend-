import { AlertTriangle, CheckCircle2, CircleX, X } from "lucide-react";
import { Button, Drawer, Empty, Tag } from "antd";
import type { TeamBuilderValidationResult } from "../api/teamBuilderValidation";

interface ValidationPanelProps {
    open: boolean;
    validation: TeamBuilderValidationResult | null;
    onClose: () => void;
}

export function ValidationPanel({ open, validation, onClose }: ValidationPanelProps) {
    const errors = validation?.errors ?? [];
    const warnings = validation?.warnings ?? [];
    const hasIssues = errors.length > 0 || warnings.length > 0;

    return (
        <Drawer
            title="Validation issues"
            placement="right"
            open={open}
            onClose={onClose}
            width={440}
            extra={<Button type="text" icon={<X className="h-4 w-4" />} onClick={onClose} />}
        >
            {validation && validation.is_valid ? (
                <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                        <CheckCircle2 className="h-4 w-4" />
                        Validation passed
                    </div>
                    <div className="mt-1 text-xs text-emerald-800">No blocking issues were found in the current team configuration.</div>
                </div>
            ) : null}

            {!validation || !hasIssues ? (
                <Empty description="No validation issues to display" />
            ) : (
                <div className="space-y-6">
                    {errors.length > 0 ? (
                        <section className="space-y-3">
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                                <CircleX className="h-4 w-4 text-red-500" />
                                Errors
                                <Tag color="red">{errors.length}</Tag>
                            </div>
                            {errors.map((issue, index) => (
                                <div key={`${issue.field}-${index}`} className="rounded-lg border border-red-200 bg-red-50 p-4">
                                    <div className="text-xs font-semibold uppercase tracking-wide text-red-700">{issue.field}</div>
                                    <div className="mt-1 text-sm text-red-950">{issue.error}</div>
                                    {issue.suggestion ? <div className="mt-2 text-xs text-red-800">Suggestion: {issue.suggestion}</div> : null}
                                </div>
                            ))}
                        </section>
                    ) : null}

                    {warnings.length > 0 ? (
                        <section className="space-y-3">
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                                <AlertTriangle className="h-4 w-4 text-amber-500" />
                                Warnings
                                <Tag color="gold">{warnings.length}</Tag>
                            </div>
                            {warnings.map((issue, index) => (
                                <div key={`${issue.field}-${index}`} className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                                    <div className="text-xs font-semibold uppercase tracking-wide text-amber-700">{issue.field}</div>
                                    <div className="mt-1 text-sm text-amber-950">{issue.error}</div>
                                    {issue.suggestion ? <div className="mt-2 text-xs text-amber-800">Suggestion: {issue.suggestion}</div> : null}
                                </div>
                            ))}
                        </section>
                    ) : null}
                </div>
            )}
        </Drawer>
    );
}
