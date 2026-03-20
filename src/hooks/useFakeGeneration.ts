import { useEffect, useRef, useState } from "react";

export function useFakeGeneration(
  fullText: string,
  {
    enabled = true,
    speedMs = 12,
  }: {
    enabled?: boolean;
    speedMs?: number;
  } = {},
) {
  const [displayText, setDisplayText] = useState("");
  const displayedRef = useRef("");

  useEffect(() => {
    if (!enabled) {
      setDisplayText(fullText);
      displayedRef.current = fullText;
      return;
    }

    // New generation start
    if (!fullText) {
      setDisplayText("");
      displayedRef.current = "";
      return;
    }

    // If the fullText shrank (rare), snap back to avoid stale text.
    if (fullText.length < displayedRef.current.length) {
      setDisplayText(fullText);
      displayedRef.current = fullText;
      return;
    }

    const startLen = displayedRef.current.length;
    const targetLen = fullText.length;
    if (targetLen === startLen) return;

    let i = startLen;
    const interval = window.setInterval(() => {
      i += 1;
      const next = fullText.slice(0, i);
      displayedRef.current = next;
      setDisplayText(next);
      if (i >= targetLen) {
        window.clearInterval(interval);
      }
    }, speedMs);

    return () => window.clearInterval(interval);
  }, [fullText, enabled, speedMs]);

  return displayText;
}

