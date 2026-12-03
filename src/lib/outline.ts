import type { Nodes, Root } from "mdast";
import { toString } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { splitFrontmatter } from "./scan";

/**
 * One heading of a file. `index` is its position among all h1-h4 elements of the
 * rendered page, so a viewer can find it again with `querySelectorAll("h1,h2,h3,h4")[index]`.
 */
export interface OutlineItem {
  index: number;
  level: number;
  text: string;
}

export const OUTLINE_SELECTOR = "h1,h2,h3,h4";
const MAX_ITEMS = 300;
const MAX_TEXT = 120;

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
}

/**
 * Headings of a Markdown file, in document order.
 * The rendered article contains exactly these headings and no others (raw HTML is off),
 * so list position equals DOM position.
 */
export function markdownOutline(source: string): OutlineItem[] {
  const tree: Root = unified().use(remarkParse).use(remarkGfm).parse(splitFrontmatter(source).body);
  const items: OutlineItem[] = [];
  let index = 0;

  const walk = (node: Nodes) => {
    if (node.type === "heading") {
      if (node.depth <= 4 && items.length < MAX_ITEMS) {
        items.push({ index, level: node.depth, text: clean(toString(node)) });
      }
      // Count every h1-h4 so positions keep matching the DOM, even past the item cap.
      if (node.depth <= 4) index += 1;
      return;
    }
    if ("children" in node) for (const child of node.children) walk(child);
  };
  walk(tree);

  return items.filter((i) => i.text.length > 0);
}

/** Validates headings that arrive from an untrusted frame. */
export function parseFrameOutline(raw: unknown): OutlineItem[] {
  if (!Array.isArray(raw)) return [];
  const items: OutlineItem[] = [];
  for (const entry of raw.slice(0, MAX_ITEMS)) {
    if (!entry || typeof entry !== "object") continue;
    const { index, level, text } = entry as Record<string, unknown>;
    if (!Number.isInteger(index) || (index as number) < 0) continue;
    if (!Number.isInteger(level) || (level as number) < 1 || (level as number) > 4) continue;
    if (typeof text !== "string" || !clean(text)) continue;
    items.push({ index: index as number, level: level as number, text: clean(text) });
  }
  return items;
}

/** The heading to highlight: the last one at or above the reading position. */
export function activeItem(items: OutlineItem[], activeIndex: number): number {
  let found = items.length > 0 ? items[0].index : -1;
  for (const item of items) if (item.index <= activeIndex) found = item.index;
  return found;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
