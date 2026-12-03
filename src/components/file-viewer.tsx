"use client";

import { useMemo, useRef, useState } from "react";
import { markdownOutline, type OutlineItem } from "@/lib/outline";
import { OUTLINE_COOKIE, savePref } from "@/lib/ui-prefs";
import type { FileType } from "@/lib/types";
import { HtmlFrame } from "./html-frame";
import { MarkdownPane } from "./markdown-view";
import { OutlinePanel } from "./outline-panel";
import type { ViewerHandle } from "./viewer-handle";

/**
 * Picks the renderer by file type and shows the outline of its headings on the right.
 * Add a new type by adding one case in `renderer` and, if it has headings, a way to list them.
 */
export function FileViewer({
  type,
  name,
  content,
  outlineOpen,
}: {
  type: FileType;
  name: string;
  content: string;
  outlineOpen: boolean;
}) {
  const viewer = useRef<ViewerHandle>(null);
  const [open, setOpen] = useState(outlineOpen);
  const [frameItems, setFrameItems] = useState<OutlineItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  // Markdown headings are known up front. HTML headings are reported by the frame once it loads.
  const markdownItems = useMemo(() => (type === "md" ? markdownOutline(content) : []), [type, content]);
  const items = type === "md" ? markdownItems : frameItems;

  function setOutlineOpen(next: boolean) {
    setOpen(next);
    savePref(OUTLINE_COOKIE, next ? "open" : "hidden");
  }

  const renderer =
    type === "html" ? (
      <HtmlFrame
        ref={viewer}
        html={content}
        title={name}
        onOutline={setFrameItems}
        onActive={setActiveIndex}
      />
    ) : (
      <MarkdownPane ref={viewer} source={content} onActive={setActiveIndex} />
    );

  return (
    <div className="relative flex h-full min-h-0">
      <div className="h-full min-w-0 flex-1">{renderer}</div>

      {items.length > 0 &&
        (open ? (
          <OutlinePanel
            items={items}
            activeIndex={activeIndex}
            onJump={(index) => viewer.current?.scrollToHeading(index)}
            onHide={() => setOutlineOpen(false)}
          />
        ) : (
          <button
            className="btn absolute right-4 top-3 z-10 hidden shadow-sm lg:inline-flex"
            onClick={() => setOutlineOpen(true)}
          >
            Outline
          </button>
        ))}
    </div>
  );
}
