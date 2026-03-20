import { Outlet } from "react-router-dom";
import { ConfigProvider, theme } from "antd";
import { AgentBuilderSidebar } from "./AgentBuilderSidebar";
import { useAgentBuilderConfigStore } from "../stores/useAgentBuilderConfigStore";

export function AgentBuilderLayout() {
    const isExpanded = useAgentBuilderConfigStore((state) => state.sidebar.isExpanded);

    return (
        <div className="min-h-screen flex bg-[#f9fafb] text-[#111827]">
            <div className="hidden md:flex md:fixed md:inset-y-0">
                <AgentBuilderSidebar />
            </div>

            <div
                className={`flex min-h-screen flex-1 flex-col transition-all duration-300 ease-in-out ${isExpanded ? "md:pl-72" : "md:pl-16"
                    }`}
            >
                <ConfigProvider
                    theme={{
                        token: {
                            borderRadius: 4,
                            colorBgBase: "#ffffff",
                        },
                        algorithm: theme.defaultAlgorithm,
                    }}
                >
                    <main className="flex-1 p-2 text-[#111827]">
                        <Outlet />
                    </main>
                </ConfigProvider>
            </div>
        </div>
    );
}
