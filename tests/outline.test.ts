import { describe, expect, it } from "vitest";
import { activeItem, markdownOutline, parseFrameOutline } from "@/lib/outline";

describe("markdownOutline", () => {
  it("lists h1-h4 in order with their levels", () => {
    const md = "# Title\n\ntext\n\n## Overview\n\n### Detail\n\n#### Deep\n\n##### Too deep\n\n## Requirements\n";
    expect(markdownOutline(md)).toEqual([
      { index: 0, level: 1, text: "Title" },
      { index: 1, level: 2, text: "Overview" },
      { index: 2, level: 3, text: "Detail" },
      { index: 3, level: 4, text: "Deep" },
      { index: 4, level: 2, text: "Requirements" },
    ]);
  });

  it("ignores headings inside code fences and strips frontmatter", () => {
    const md = "---\ntitle: X\n---\n# Real\n\n```md\n# Not a heading\n```\n";
    expect(markdownOutline(md).map((i) => i.text)).toEqual(["Real"]);
  });

  it("uses plain text for formatted headings and finds nested ones", () => {
    const md = "## The `code` and **bold** heading\n\n> ### Quoted\n";
    expect(markdownOutline(md).map((i) => i.text)).toEqual(["The code and bold heading", "Quoted"]);
  });

  it("returns nothing for a file without headings", () => {
    expect(markdownOutline("just text\n")).toEqual([]);
  });
});

describe("parseFrameOutline", () => {
  it("keeps well-formed items and drops everything else", () => {
    const raw = [
      { index: 0, level: 1, text: "  Hello   world " },
      { index: -1, level: 1, text: "negative" },
      { index: 1, level: 9, text: "bad level" },
      { index: 2, level: 2, text: "   " },
      { index: 3, level: 2, text: 42 },
      "nope",
      null,
    ];
    expect(parseFrameOutline(raw)).toEqual([{ index: 0, level: 1, text: "Hello world" }]);
  });

  it("rejects non-arrays and caps the length", () => {
    expect(parseFrameOutline({ a: 1 })).toEqual([]);
    const many = Array.from({ length: 1000 }, (_, i) => ({ index: i, level: 2, text: `h${i}` }));
    expect(parseFrameOutline(many)).toHaveLength(300);
  });
});

describe("activeItem", () => {
  const items = [
    { index: 0, level: 1, text: "a" },
    { index: 2, level: 2, text: "b" },
    { index: 5, level: 2, text: "c" },
  ];
  it("picks the last heading at or above the reading position", () => {
    expect(activeItem(items, 0)).toBe(0);
    expect(activeItem(items, 1)).toBe(0);
    expect(activeItem(items, 4)).toBe(2);
    expect(activeItem(items, 99)).toBe(5);
  });
  it("falls back to the first heading, and to none when empty", () => {
    expect(activeItem([{ index: 3, level: 2, text: "x" }], 0)).toBe(3);
    expect(activeItem([], 0)).toBe(-1);
  });
});
