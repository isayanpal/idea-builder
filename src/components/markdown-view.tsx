"use client";

import type { Element } from "hast";
import { memo, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { OUTLINE_SELECTOR, prefersReducedMotion } from "@/lib/outline";
import { splitFrontmatter } from "@/lib/scan";
import { MermaidBlock } from "./mermaid-block";
import { LoaderPane } from "./spinner";
import type { ViewerHandle } from "./viewer-handle";

function textOf(node: Element): string {
  return node.children.map((c) => (c.type === "text" ? c.value : "")).join("");
}

const components: Components = {
  a({ href, children }) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  },
  pre({ node, children }) {
    const code = node?.children[0];
    if (code?.type === "element" && code.tagName === "code") {
      const classes = code.properties?.className;
      if (Array.isArray(classes) && classes.includes("language-mermaid")) {
        return <MermaidBlock chart={textOf(code)} />;
      }
    }
    return <pre>{children}</pre>;
  },
};

/**
 * Raw HTML inside markdown is not enabled, and the output is sanitized,
 * so a .md file cannot run script in the app.
 */
export const MarkdownView = memo(function MarkdownView({ source }: { source: string }) {
  const { body } = splitFrontmatter(source);

  return (
    <article className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize, [rehypeHighlight, { ignoreMissing: true }]]}
        components={components}
      >
        {body}
      </ReactMarkdown>
    </article>
  );
});

/**
 * Rendering a big file blocks the page for a moment. Above this size the loader is painted
 * first and the render starts on the next frame. Smaller files render at once, with no flash.
 */
const DEFERRED_RENDER_CHARS = 60_000;

/** Scrolling container for a Markdown file. Reports the reading position and scrolls to headings. */
export function MarkdownPane({
  source,
  ref,
  onActive,
}: {
  source: string;
  ref?: Ref<ViewerHandle>;
  onActive: (index: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const deferred = source.length > DEFERRED_RENDER_CHARS;
  const [rendered, setRendered] = useState(!deferred);

  useEffect(() => {
    if (!deferred) return;
    // Two frames: the first paints the loader, the second starts the heavy render.
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setRendered(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [deferred]);

  useImperativeHandle(
    ref,
    () => ({
      scrollToHeading(index: number) {
        const target = box.current?.querySelectorAll(OUTLINE_SELECTOR)[index];
        target?.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "start",
        });
      },
    }),
    [],
  );

  function onScroll() {
    const root = box.current;
    if (!root) return;
    const heads = root.querySelectorAll(OUTLINE_SELECTOR);
    const line = root.getBoundingClientRect().top + 24;
    let current = 0;
    heads.forEach((h, i) => {
      if (h.getBoundingClientRect().top <= line) current = i;
    });
    const atBottom = root.scrollTop + root.clientHeight >= root.scrollHeight - 2;
    if (atBottom && root.scrollTop > 0) current = heads.length - 1;
    onActive(current);
  }

  return (
    <div className="relative h-full">
      <div ref={box} onScroll={onScroll} className="h-full overflow-y-auto">
        {rendered && <MarkdownView source={source} />}
      </div>
      {!rendered && <LoaderPane label="Rendering Markdown" />}
    </div>
  );
}
