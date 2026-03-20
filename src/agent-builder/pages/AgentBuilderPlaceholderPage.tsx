type AgentBuilderPlaceholderPageProps = {
    title: string;
    description: string;
};

export function AgentBuilderPlaceholderPage({ title, description }: AgentBuilderPlaceholderPageProps) {
    return (
        <div className="flex min-h-[calc(100vh-16px)] items-center justify-center rounded-lg border border-[#e5e7eb] bg-white">
            <div className="max-w-xl space-y-3 px-6 py-10 text-center">
                <h1 className="text-2xl font-semibold text-[#111827]">{title}</h1>
                <p className="text-sm leading-6 text-[#6b7280]">{description}</p>
            </div>
        </div>
    );
}
