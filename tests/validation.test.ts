import { describe, expect, it } from "vitest";
import { fileCreateSchema, ideaCreateSchema, passwordSchema, usernameSchema } from "@/lib/validation";

describe("usernameSchema", () => {
  it("lowercases and trims", () => {
    expect(usernameSchema.parse("  Sayan ")).toBe("sayan");
  });
  it("rejects short or odd usernames", () => {
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(usernameSchema.safeParse("a b c").success).toBe(false);
    expect(usernameSchema.safeParse("../x").success).toBe(false);
  });
  it("rejects names Firestore cannot use as document IDs", () => {
    expect(usernameSchema.safeParse("__abc__").success).toBe(false);
    expect(usernameSchema.safeParse("...").success).toBe(false);
    expect(usernameSchema.safeParse("a_b.c-d").success).toBe(true);
  });
});

describe("passwordSchema", () => {
  it("needs 6+ characters", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
    expect(passwordSchema.safeParse("sixsix").success).toBe(true);
    expect(passwordSchema.safeParse("long-enough-pass").success).toBe(true);
  });
  it("rejects more than 72 bytes, which bcrypt would silently truncate", () => {
    expect(passwordSchema.safeParse("a".repeat(73)).success).toBe(false);
    expect(passwordSchema.safeParse("a".repeat(72)).success).toBe(true);
  });
});

describe("ideaCreateSchema", () => {
  it("applies defaults", () => {
    expect(ideaCreateSchema.parse({ title: " Idea " })).toEqual({
      title: "Idea",
      tags: [],
      status: "idea",
    });
  });
  it("rejects an unknown status", () => {
    expect(ideaCreateSchema.safeParse({ title: "x", status: "nope" }).success).toBe(false);
  });
});

describe("fileCreateSchema", () => {
  it("rejects path separators in names", () => {
    expect(fileCreateSchema.safeParse({ name: "a/b.md", content: "x" }).success).toBe(false);
    expect(fileCreateSchema.safeParse({ name: "..\\b.md", content: "x" }).success).toBe(false);
  });
  it("rejects empty content", () => {
    expect(fileCreateSchema.safeParse({ name: "a.md", content: "" }).success).toBe(false);
  });
});
