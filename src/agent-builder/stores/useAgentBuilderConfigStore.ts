import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface AgentBuilderBreadcrumb {
    name: string;
    href: string;
    current?: boolean;
}

interface AgentBuilderHeaderState {
    title: string;
    breadcrumbs: AgentBuilderBreadcrumb[];
}

interface AgentBuilderSidebarState {
    isExpanded: boolean;
    isPinned: boolean;
}

interface AgentBuilderConfigState {
    header: AgentBuilderHeaderState;
    sidebar: AgentBuilderSidebarState;
    setHeader: (header: Partial<AgentBuilderHeaderState>) => void;
    setSidebarState: (state: Partial<AgentBuilderSidebarState>) => void;
}

export const useAgentBuilderConfigStore = create<AgentBuilderConfigState>()(
    persist(
        (set) => ({
            header: {
                title: "Team Builder",
                breadcrumbs: [],
            },
            sidebar: {
                isExpanded: true,
                isPinned: false,
            },
            setHeader: (header) =>
                set((state) => ({
                    header: {
                        ...state.header,
                        ...header,
                        breadcrumbs: header.breadcrumbs ?? state.header.breadcrumbs,
                    },
                })),
            setSidebarState: (nextState) =>
                set((state) => ({
                    sidebar: {
                        ...state.sidebar,
                        ...nextState,
                    },
                })),
        }),
        {
            name: "agent-builder-config",
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                sidebar: state.sidebar,
            }),
        }
    )
);
