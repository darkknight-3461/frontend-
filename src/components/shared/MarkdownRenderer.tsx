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
        h1: ({ node, ...props }) => <h1 className="text-2xl font-display text-chalk dark:text-white mt-3 mb-2" {...props} />,
        h2: ({ node, ...props }) => <h2 className="text-xl font-display text-chalk dark:text-white mt-3 mb-2" {...props} />,
        h3: ({ node, ...props }) => <h3 className="text-lg font-display text-chalk dark:text-white mt-2 mb-2 border-b border-zinc pb-1.5" {...props} />,
        p: ({ node, ...props }) => <p className="text-chalk leading-relaxed mb-2.5" {...props} />,
        strong: ({ node, ...props }) => <strong className="font-semibold text-chalk dark:text-white" {...props} />,
        code: ({ node, inline, ...props }: any) => 
          inline 
            ? <code className="bg-ash px-1.5 py-0.5 rounded text-[12px] text-crimson font-mono border border-zinc/50 inline-block max-w-full overflow-hidden text-ellipsis whitespace-nowrap align-baseline" {...props} />
            : <pre className="bg-ash p-3 rounded-lg text-[13px] font-mono overflow-x-auto border border-zinc my-3"><code className="text-chalk" {...props} /></pre>,
        table: ({ node, ...props }) => (
          <div className="w-full overflow-x-auto my-3 border border-zinc rounded-xl bg-ash/50">
            <table className="w-full table-fixed text-left border-collapse text-[13px]" {...props} />
          </div>
        ),
        th: ({ node, ...props }) => <th className="border-b border-zinc bg-zinc/30 px-2 py-1.5 font-medium text-cloud uppercase tracking-wider text-[11px]" {...props} />,
        td: ({ node, ...props }) => <td className="border-b border-zinc/50 px-2 py-1.5 text-chalk align-top whitespace-normal break-words leading-tight overflow-hidden" {...props} />,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
