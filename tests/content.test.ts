import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { fileTypeFromName, packContent, unpackContent } from "@/lib/content";
import { HttpError } from "@/lib/http-error";

describe("packContent", () => {
  it("round-trips text including unicode", () => {
    const text = "<h1>Plan - café ✓</h1>".repeat(50);
    expect(unpackContent(packContent(text).data)).toBe(text);
  });

  it("gives identical text an identical hash and different text a different one", () => {
    expect(packContent("a").hash).toBe(packContent("a").hash);
    expect(packContent("a").hash).not.toBe(packContent("b").hash);
  });

  it("reports the original size in bytes", () => {
    expect(packContent("é").size).toBe(2);
  });

  it("rejects content that stays too large after compression", () => {
    const incompressible = randomBytes(1_500_000).toString("base64");
    expect(() => packContent(incompressible)).toThrow(HttpError);
  });
});

describe("fileTypeFromName", () => {
  it("detects html and md", () => {
    expect(fileTypeFromName("a.html")).toBe("html");
    expect(fileTypeFromName("a.MD")).toBe("md");
    expect(fileTypeFromName("a.txt")).toBeNull();
  });
});
