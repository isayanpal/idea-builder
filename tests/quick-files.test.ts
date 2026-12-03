import { describe, expect, it } from "vitest";
import { MAX_QUICK_FILES, mergeQuickFiles, type QuickFile } from "@/lib/quick-files";
import type { PickedFile } from "@/lib/read-files";

function picked(name: string, content = "x"): PickedFile {
  return {
    name,
    type: name.endsWith(".md") ? "md" : "html",
    content,
    size: content.length,
    title: null,
    tags: [],
    warnings: [],
  };
}

describe("mergeQuickFiles", () => {
  it("appends new files in order", () => {
    const { files, skipped } = mergeQuickFiles([], [picked("a.md"), picked("b.html")]);
    expect(files.map((f) => f.name)).toEqual(["a.md", "b.html"]);
    expect(files.every((f) => f.rev === 0)).toBe(true);
    expect(skipped).toBe(0);
  });

  it("replaces a file with the same name in place and bumps its revision", () => {
    const first = mergeQuickFiles([], [picked("a.md", "one"), picked("b.md")]).files;
    const { files } = mergeQuickFiles(first, [picked("a.md", "two")]);
    expect(files.map((f) => f.name)).toEqual(["a.md", "b.md"]);
    expect(files[0]).toMatchObject({ content: "two", rev: 1 });
  });

  it("does not mutate the list it was given", () => {
    const current: QuickFile[] = [{ name: "a.md", type: "md", content: "one", size: 3, rev: 0 }];
    mergeQuickFiles(current, [picked("a.md", "two"), picked("b.md")]);
    expect(current).toEqual([{ name: "a.md", type: "md", content: "one", size: 3, rev: 0 }]);
  });

  it("stops at the file limit but still replaces existing names", () => {
    const names = Array.from({ length: MAX_QUICK_FILES }, (_, i) => `f${i}.md`);
    const full = mergeQuickFiles([], names.map((n) => picked(n))).files;
    const { files, skipped } = mergeQuickFiles(full, [picked("extra.md"), picked("f0.md", "new")]);
    expect(files).toHaveLength(MAX_QUICK_FILES);
    expect(skipped).toBe(1);
    expect(files[0]).toMatchObject({ content: "new", rev: 1 });
  });
});
