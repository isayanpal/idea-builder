import { describe, expect, it } from "vitest";
import { pageHref, pageSlots, paginate, parsePage } from "@/lib/pagination";

describe("parsePage", () => {
  it("reads a positive whole number", () => {
    expect(parsePage("3")).toBe(3);
  });

  it("falls back to 1 for anything else", () => {
    for (const bad of [undefined, "", "0", "-2", "1.5", "abc", "2abc", "99999999999999999999"]) {
      expect(parsePage(bad)).toBe(1);
    }
  });

  it("uses the first value when the param is repeated", () => {
    expect(parsePage(["4", "9"])).toBe(4);
  });
});

describe("paginate", () => {
  const all = Array.from({ length: 30 }, (_, i) => i + 1);

  it("returns the requested slice", () => {
    const p = paginate(all, 2, 12);
    expect(p.items).toEqual(all.slice(12, 24));
    expect(p).toMatchObject({ page: 2, totalPages: 3 });
  });

  it("keeps a short last page", () => {
    expect(paginate(all, 3, 12).items).toHaveLength(6);
  });

  it("clamps a page past the end or before the start", () => {
    expect(paginate(all, 99, 12).page).toBe(3);
    expect(paginate(all, 0, 12).page).toBe(1);
  });

  it("is one empty page for no items", () => {
    expect(paginate([], 1, 12)).toEqual({ items: [], page: 1, totalPages: 1 });
  });

  it("fits exactly on one page at the boundary", () => {
    expect(paginate(all.slice(0, 12), 1, 12).totalPages).toBe(1);
    expect(paginate(all.slice(0, 13), 1, 12).totalPages).toBe(2);
  });
});

describe("pageSlots", () => {
  it("lists every page when there are few", () => {
    expect(pageSlots(1, 3)).toEqual([1, 2, 3]);
    expect(pageSlots(1, 1)).toEqual([1]);
  });

  it("collapses the far end", () => {
    expect(pageSlots(1, 10)).toEqual([1, 2, "gap", 10]);
  });

  it("collapses both sides in the middle", () => {
    expect(pageSlots(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
  });

  it("fills a one-page hole instead of showing a gap", () => {
    expect(pageSlots(4, 10)).toEqual([1, 2, 3, 4, 5, "gap", 10]);
  });

  it("collapses the start near the end", () => {
    expect(pageSlots(10, 10)).toEqual([1, "gap", 9, 10]);
  });
});

describe("pageHref", () => {
  it("keeps page 1 on the clean URL", () => {
    expect(pageHref(1)).toBe("/ideas");
    expect(pageHref(3)).toBe("/ideas?page=3");
  });
});
