import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Tooltip } from "antd";
import {
    Bot,
    GalleryHorizontalEnd,
    MessagesSquare,
    PanelLeftClose,
    PanelLeftOpen,
    Rocket,
    Settings,
} from "lucide-react";
import { useAgentBuilderConfigStore, type AgentBuilderBreadcrumb } from "../stores/useAgentBuilderConfigStore";

type NavItem = {
    name: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    breadcrumbs: AgentBuilderBreadcrumb[];
};

const navigation: NavItem[] = [
    {
        name: "Team Builder",
        href: "/agent-builder/build",
        icon: Bot,
        breadcrumbs: [{ name: "Team Builder", href: "/agent-builder/build", current: true }],
    },
    {
        name: "Playground",
        href: "/agent-builder/playground",
        icon: MessagesSquare,
        breadcrumbs: [{ name: "Playground", href: "/agent-builder/playground", current: true }],
    },
    {
        name: "Gallery",
        href: "/agent-builder/gallery",
        icon: GalleryHorizontalEnd,
        breadcrumbs: [{ name: "Gallery", href: "/agent-builder/gallery", current: true }],
    },
    {
        name: "Deploy",
        href: "/agent-builder/deploy",
        icon: Rocket,
        breadcrumbs: [{ name: "Deploy", href: "/agent-builder/deploy", current: true }],
    },
];

const cn = (...parts: Array<string | false | undefined>) => parts.filter(Boolean).join(" ");

export function AgentBuilderSidebar() {
    const location = useLocation();
    const { sidebar, setHeader, setSidebarState } = useAgentBuilderConfigStore();
    const showFull = sidebar.isExpanded;

    useEffect(() => {
        const navItem = navigation.find((item) => item.href === location.pathname);
        if (navItem) {
            setHeader({ title: navItem.name, breadcrumbs: navItem.breadcrumbs });
            return;
        }

        if (location.pathname === "/agent-builder/settings") {
            setHeader({
                title: "Settings",
                breadcrumbs: [{ name: "Settings", href: "/agent-builder/settings", current: true }],
            });
        }
    }, [location.pathname, setHeader]);

    return (
        <div
            className={cn(
                "flex grow z-50 flex-col gap-y-5 overflow-y-auto border-r border-[#e5e7eb] bg-white transition-all duration-300 ease-in-out",
                showFull ? "w-72 px-6" : "w-16 px-2"
            )}
        >
            <div className={cn("flex h-16 items-center", showFull ? "gap-x-3" : "ml-2")}>
                <Link
                    to="/agent-builder/build"
                    className="flex h-8 w-8 items-center justify-center rounded-md bg-[#111827] text-sm font-semibold text-white"
                >
                    A
                </Link>
                {showFull && (
                    <div className="flex min-w-[200px] flex-col">
                        <span className="text-base font-semibold text-[#111827]">AutoGen Studio</span>
                        <span className="text-xs text-[#6b7280]">An open-source ecosystem for AI agents</span>
                    </div>
                )}
            </div>

            <nav className="flex flex-1 flex-col">
                <ul role="list" className="flex flex-1 flex-col gap-y-7">
                    <li>
                        <ul role="list" className={cn("-mx-2 space-y-1", !showFull && "items-center")}>
                            {navigation.map((item) => {
                                const isActive = location.pathname === item.href;
                                const IconComponent = item.icon;
                                const navLink = (
                                    <div className="relative">
                                        {isActive && <div className="absolute left-0.5 top-1 z-50 h-8 w-1 rounded bg-[#2563eb]" />}
                                        <Link
                                            to={item.href}
                                            onClick={() => setHeader({ title: item.name, breadcrumbs: item.breadcrumbs })}
                                            className={cn(
                                                "group ml-1 mr-2 flex gap-x-3 rounded-md p-2 text-sm font-medium",
                                                !showFull && "justify-center",
                                                isActive
                                                    ? "bg-[#f3f4f6] text-[#111827]"
                                                    : "text-[#6b7280] hover:bg-[#f9fafb] hover:text-[#2563eb]"
                                            )}
                                        >
                                            <IconComponent
                                                className={cn(
                                                    "h-6 w-6 shrink-0",
                                                    isActive ? "text-[#2563eb]" : "text-[#6b7280] group-hover:text-[#2563eb]"
                                                )}
                                            />
                                            {showFull && item.name}
                                        </Link>
                                    </div>
                                );

                                return (
                                    <li key={item.name}>
                                        {!showFull ? <Tooltip title={item.name} placement="right">{navLink}</Tooltip> : navLink}
                                    </li>
                                );
                            })}
                        </ul>
                    </li>

                    <li className={cn("mt-auto -mx-2 mb-4", !showFull && "flex flex-col items-center gap-1")}>
                        {!showFull ? (
                            <>
                                <Tooltip title="Settings" placement="right">
                                    <Link
                                        to="/agent-builder/settings"
                                        onClick={() =>
                                            setHeader({
                                                title: "Settings",
                                                breadcrumbs: [{ name: "Settings", href: "/agent-builder/settings", current: true }],
                                            })
                                        }
                                        className="group flex justify-center rounded-md p-2 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6] hover:text-[#2563eb]"
                                    >
                                        <Settings className="h-6 w-6 shrink-0 text-[#6b7280] group-hover:text-[#2563eb]" />
                                    </Link>
                                </Tooltip>
                                <Tooltip title={showFull ? "Close Sidebar" : "Open Sidebar"} placement="right">
                                    <button
                                        onClick={() => setSidebarState({ isExpanded: !sidebar.isExpanded })}
                                        className="rounded-md p-2 text-[#6b7280] transition-colors hover:bg-[#f3f4f6] hover:text-[#2563eb]"
                                    >
                                        {sidebar.isExpanded ? <PanelLeftClose className="h-6 w-6" /> : <PanelLeftOpen className="h-6 w-6" />}
                                    </button>
                                </Tooltip>
                            </>
                        ) : (
                            <div className="flex items-center gap-2">
                                <div className="w-full">
                                    <Link
                                        to="/agent-builder/settings"
                                        onClick={() =>
                                            setHeader({
                                                title: "Settings",
                                                breadcrumbs: [{ name: "Settings", href: "/agent-builder/settings", current: true }],
                                            })
                                        }
                                        className="group flex gap-x-3 rounded-md p-2 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6] hover:text-[#2563eb]"
                                    >
                                        <Settings className="h-6 w-6 shrink-0 text-[#6b7280] group-hover:text-[#2563eb]" />
                                        Settings
                                    </Link>
                                </div>
                                <Tooltip title={sidebar.isExpanded ? "Close Sidebar" : "Open Sidebar"} placement="right">
                                    <button
                                        onClick={() => setSidebarState({ isExpanded: !sidebar.isExpanded })}
                                        className="rounded-md p-2 text-[#6b7280] transition-colors hover:bg-[#f3f4f6] hover:text-[#2563eb]"
                                    >
                                        {sidebar.isExpanded ? <PanelLeftClose className="h-6 w-6" /> : <PanelLeftOpen className="h-6 w-6" />}
                                    </button>
                                </Tooltip>
                            </div>
                        )}
                    </li>
                </ul>
            </nav>
        </div>
    );
}
