import { describe, expect, it } from "vitest";
import { scanContent, splitFrontmatter, typeFromFileName } from "@/lib/scan";

describe("typeFromFileName", () => {
  it("maps supported extensions case-insensitively", () => {
    expect(typeFromFileName("plan.HTML")).toBe("html");
    expect(typeFromFileName("a.htm")).toBe("html");
    expect(typeFromFileName("notes.md")).toBe("md");
    expect(typeFromFileName("notes.markdown")).toBe("md");
  });

  it("rejects everything else", () => {
    expect(typeFromFileName("x.pdf")).toBeNull();
    expect(typeFromFileName("html")).toBeNull();
  });
});

describe("scanContent html", () => {
  it("takes the title from <title>", () => {
    const r = scanContent("html", "<html><head><title>My &amp; Plan</title></head></html>");
    expect(r.title).toBe("My & Plan");
    expect(r.warnings).toEqual([]);
  });

  it("falls back to the first h1", () => {
    expect(scanContent("html", "<body><h1>Hello <b>there</b></h1></body>").title).toBe("Hello there");
  });

  it("warns about external scripts, styles and css imports", () => {
    const r = scanContent(
      "html",
      `<script src="https://cdn.example.com/a.js"></script>
       <link rel="stylesheet" href="https://fonts.example.org/x.css">
       <style>@import url("https://cdn.example.com/y.css");</style>`,
    );
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]).toContain("3 external files");
    expect(r.warnings[0]).toContain("cdn.example.com");
  });

  it("does not warn about inline scripts or relative links", () => {
    const r = scanContent("html", `<script>1+1</script><a href="#x">x</a>`);
    expect(r.warnings).toEqual([]);
  });

  it("warns about Claude runtime APIs", () => {
    expect(scanContent("html", "<script>window.claude.complete()</script>").warnings[0]).toContain(
      "runtime API",
    );
  });
});

describe("scanContent markdown", () => {
  it("reads title and tags from frontmatter", () => {
    const r = scanContent("md", `---\ntitle: "Ledger"\ntags: [fintech, node]\n---\n# Other\n`);
    expect(r.title).toBe("Ledger");
    expect(r.tags).toEqual(["fintech", "node"]);
  });

  it("falls back to the first heading", () => {
    expect(scanContent("md", "intro\n\n# Real Title\n").title).toBe("Real Title");
  });

  it("warns about local images only", () => {
    expect(scanContent("md", "![a](./a.png)").warnings).toHaveLength(1);
    expect(scanContent("md", "![a](https://x.com/a.png)").warnings).toEqual([]);
  });
});

describe("splitFrontmatter", () => {
  it("returns the body without the block", () => {
    const { meta, body } = splitFrontmatter("---\ntitle: T\n---\nbody");
    expect(meta.title).toBe("T");
    expect(body).toBe("body");
  });

  it("leaves plain markdown alone", () => {
    expect(splitFrontmatter("# hi").body).toBe("# hi");
  });
});
