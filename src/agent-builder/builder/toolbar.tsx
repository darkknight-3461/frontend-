import { Button, Dropdown, Tooltip } from "antd";
import { CircleX, Code2, Crosshair, Grid2x2, LayoutGrid, ListChecks, Map, Maximize2, MoreHorizontal, PlayCircle, Redo2, Undo2 } from "lucide-react";

interface TeamBuilderToolbarProps {
    isJsonMode: boolean;
    isFullscreen: boolean;
    canUndo: boolean;
    canRedo: boolean;
    showGrid: boolean;
    showMiniMap: boolean;
    isValidating?: boolean;
    validationStatus?: {
        hasRunValidation: boolean;
        isValid: boolean | null;
        errors: number;
        warnings: number;
    };
    onToggleView: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onToggleFullscreen: () => void;
    onAutoLayout: () => void;
    onToggleGrid: () => void;
    onToggleMiniMap: () => void;
    onFitView: () => void;
    onValidate: () => void;
    onOpenValidation: () => void;
    onRun: () => void;
}

export function TeamBuilderToolbar(props: TeamBuilderToolbarProps) {
    const validationTone = props.validationStatus?.hasRunValidation
        ? props.validationStatus.isValid
            ? "text-emerald-600"
            : "text-red-600"
        : "text-[#111827]";

    return (
        <div className="absolute right-5 top-5 z-20 rounded-2xl border border-[#dbe3ef] bg-white/95 p-1.5 shadow-[0_14px_30px_rgba(15,23,42,0.1)] backdrop-blur">
            <div className="flex items-center gap-1">
                {!props.isJsonMode ? (
                    <>
                        <Tooltip title="Undo"><Button type="text" icon={<Undo2 className="h-4 w-4" />} disabled={!props.canUndo} onClick={props.onUndo} /></Tooltip>
                        <Tooltip title="Redo"><Button type="text" icon={<Redo2 className="h-4 w-4" />} disabled={!props.canRedo} onClick={props.onRedo} /></Tooltip>
                        <Tooltip title="Fit graph to viewport"><Button type="text" icon={<Crosshair className="h-4 w-4" />} onClick={props.onFitView} /></Tooltip>
                        <Tooltip title={props.isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}><Button type="text" icon={<Maximize2 className="h-4 w-4" />} onClick={props.onToggleFullscreen} /></Tooltip>
                        <Tooltip title="Validate team configuration"><Button type="text" loading={props.isValidating} icon={<ListChecks className="h-4 w-4" />} onClick={props.onValidate} /></Tooltip>
                        <Tooltip title={props.validationStatus?.hasRunValidation ? `${props.validationStatus.errors} errors • ${props.validationStatus.warnings} warnings` : "Open validation issues"}>
                            <Button type="text" icon={<CircleX className={`h-4 w-4 ${validationTone}`} />} onClick={props.onOpenValidation} />
                        </Tooltip>
                        <Tooltip title="Open run drawer"><Button type="primary" icon={<PlayCircle className="h-4 w-4" />} onClick={props.onRun}>Run</Button></Tooltip>
                    </>
                ) : null}
                <Tooltip title={props.isJsonMode ? "Switch to visual builder" : "Switch to JSON"}><Button type="text" icon={<Code2 className="h-4 w-4" />} onClick={props.onToggleView} /></Tooltip>
                {!props.isJsonMode ? (
                    <Dropdown
                        trigger={["click"]}
                        menu={{
                            items: [
                                { key: "layout", label: "Auto layout", icon: <LayoutGrid className="h-4 w-4" />, onClick: props.onAutoLayout },
                                { key: "grid", label: props.showGrid ? "Hide grid" : "Show grid", icon: <Grid2x2 className="h-4 w-4" />, onClick: props.onToggleGrid },
                                { key: "map", label: props.showMiniMap ? "Hide mini map" : "Show mini map", icon: <Map className="h-4 w-4" />, onClick: props.onToggleMiniMap },
                            ],
                        }}
                    >
                        <Button type="text" icon={<MoreHorizontal className="h-4 w-4" />} />
                    </Dropdown>
                ) : null}
            </div>
        </div>
    );
}
