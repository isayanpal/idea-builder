"use client";

import { useEffect, useId, useState } from "react";
import { Spinner } from "./spinner";
import { useTheme } from "./theme-provider";

const MERMAID_THEMES = {
  light: {
    fontFamily: "ui-sans-serif, system-ui, sans-serif",
    primaryColor: "#eaf7d9",
    primaryBorderColor: "#84d230",
    primaryTextColor: "#122107",
    secondaryColor: "#f8fdf4",
    tertiaryColor: "#ffffff",
    lineColor: "#56664a",
    textColor: "#122107",
    noteBkgColor: "#eaf7d9",
    noteBorderColor: "#84d230",
  },
  dark: {
    fontFamily: "ui-sans-serif, system-ui, sans-serif",
    primaryColor: "#14230a",
    primaryBorderColor: "#80cd2d",
    primaryTextColor: "#e8f8dd",
    secondaryColor: "#0e1608",
    tertiaryColor: "#070d02",
    lineColor: "#9db090",
    textColor: "#e8f8dd",
    noteBkgColor: "#14230a",
    noteBorderColor: "#80cd2d",
  },
} as const;

export function MermaidBlock({ chart }: { chart: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { theme } = useTheme();
  const [result, setResult] = useState<{ chart: string; theme: string; svg?: string; error?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        // "strict" makes mermaid sanitize the diagram text and its output.
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          themeVariables: MERMAID_THEMES[theme],
        });
        const { svg } = await mermaid.render(`mmd-${id}`, chart);
        if (!cancelled) setResult({ chart, theme, svg });
      } catch (err) {
        if (!cancelled) {
          setResult({ chart, theme, error: err instanceof Error ? err.message : "Invalid diagram" });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [chart, id, theme]);

  const current = result?.chart === chart && result.theme === theme ? result : null;

  if (current?.error) {
    return (
      <div className="my-4">
        <p className="error-text">Could not render this diagram: {current.error}</p>
        <pre>
          <code>{chart}</code>
        </pre>
      </div>
    );
  }

  if (!current?.svg) {
    return (
      <div role="status" className="mermaid-block items-center gap-2 text-mut">
        <Spinner size={14} />
        Rendering diagram
      </div>
    );
  }

  return <div className="mermaid-block" dangerouslySetInnerHTML={{ __html: current.svg }} />;
}
