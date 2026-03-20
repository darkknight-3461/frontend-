import { Navigate, createRoutesFromElements, Route, useRoutes } from "react-router-dom";
import { AgentBuilderLayout } from "../agent-builder/components/AgentBuilderLayout";
import { AgentBuilderBuildPage } from "../agent-builder/pages/AgentBuilderBuildPage";
import { AgentBuilderPlaceholderPage } from "../agent-builder/pages/AgentBuilderPlaceholderPage";

export function AgentBuilderPage() {
    return useRoutes(
        createRoutesFromElements(
            <Route element={<AgentBuilderLayout />}>
                <Route index element={<Navigate to="build" replace />} />
                <Route path="build" element={<AgentBuilderBuildPage />} />
                <Route
                    path="playground"
                    element={
                        <AgentBuilderPlaceholderPage
                            title="Playground"
                            description="The exact AutoGen playground route is being ported next into the `/agent-builder` sub-app."
                        />
                    }
                />
                <Route
                    path="gallery"
                    element={
                        <AgentBuilderPlaceholderPage
                            title="Gallery"
                            description="The exact AutoGen gallery route is being ported into the `/agent-builder` route tree."
                        />
                    }
                />
                <Route
                    path="deploy"
                    element={
                        <AgentBuilderPlaceholderPage
                            title="Deploy"
                            description="The exact AutoGen deploy route is queued after the builder and shared layout port."
                        />
                    }
                />
                <Route
                    path="settings"
                    element={
                        <AgentBuilderPlaceholderPage
                            title="Settings"
                            description="The AutoGen settings route will be added under the same `/agent-builder` root structure."
                        />
                    }
                />
            </Route>
        )
    );
}
