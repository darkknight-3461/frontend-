import { useEffect, useMemo, useRef, useState } from "react";
import type { MCPAgent } from "../../types";
import { AgentCard } from "./AgentCard";

export function AgentConveyorBelt({
  agents,
}: {
  agents: MCPAgent[];
}) {
  const doubled = agents.concat(agents);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [cardW, setCardW] = useState(340);

  const gapPx = 16;

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const compute = () => {
      const w = el.clientWidth;
      const next = (w - gapPx) / 2;
      const clamped = Math.max(180, Math.min(400, next));
      setCardW(clamped);
    };

    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const styleVars = useMemo(() => {
    return {
      ["--cardW" as any]: `${cardW}px`,
      ["--gap" as any]: `${gapPx}px`,
    } as React.CSSProperties;
  }, [cardW]);

  return (
    <div className="w-full flex justify-center">
      <div ref={viewportRef} className="agentBeltViewport" style={styleVars}>
        <div className="agentBeltTrack">
          {doubled.map((agent, idx) => (
            <AgentCard
              key={`${agent.id}_${idx}`}
              agent={agent}
            />
          ))}
        </div>

        <style>{`
          .agentBeltViewport{
            --cardW: 340px;
            --gap: 16px;
            width: 100%;
            overflow: hidden;
            border-radius: 28px;
            position: relative;
          }
          .agentBeltTrack{
            display: flex;
            gap: var(--gap);
            animation: agentBeltMove 32s linear infinite;
            will-change: transform;
          }
          .agentBeltViewport:hover .agentBeltTrack{
            animation-play-state: paused;
          }
          .agentBeltCard{
            flex: 0 0 var(--cardW);
            width: var(--cardW);
          }
          @keyframes agentBeltMove{
            from { transform: translateX(0); }
            to { transform: translateX(-50%); }
          }
        `}</style>
      </div>
    </div>
  );
}
