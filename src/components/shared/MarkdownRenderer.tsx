import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Props {
  content: string;
}

export function MarkdownRenderer({ content }: Props) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h3: ({ node, ...props }) => <h3 className="text-lg font-display text-white mt-4 border-b border-zinc pb-2" {...props} />,
        p: ({ node, ...props }) => <p className="text-chalk leading-relaxed mb-4" {...props} />,
        strong: ({ node, ...props }) => <strong className="font-semibold text-white" {...props} />,
        code: ({ node, inline, ...props }: any) => 
          inline 
            ? <code className="bg-ash px-1.5 py-0.5 rounded text-sm text-crimson font-mono border border-zinc/50" {...props} />
            : <pre className="bg-ash p-4 rounded-xl text-sm font-mono overflow-x-auto border border-zinc my-4"><code className="text-chalk" {...props} /></pre>,
        table: ({ node, ...props }) => (
          <div className="w-full overflow-x-auto my-6 border border-zinc rounded-xl bg-ash/50">
            <table className="w-full text-left border-collapse text-sm" {...props} />
          </div>
        ),
        th: ({ node, ...props }) => <th className="border-b border-zinc bg-zinc/30 px-4 py-3 font-medium text-cloud uppercase tracking-wider text-xs" {...props} />,
        td: ({ node, ...props }) => <td className="border-b border-zinc/50 px-4 py-3 text-chalk" {...props} />,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
