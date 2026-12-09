import { describe, expect, it } from "vitest";
import { parseServiceAccount } from "@/lib/env";

const json = '{"type":"service_account","project_id":"demo","private_key":"a\\nb"}';

describe("parseServiceAccount", () => {
  it("parses plain JSON", () => {
    expect(parseServiceAccount(json)).toMatchObject({ project_id: "demo" });
  });
  it("accepts JSON wrapped in single quotes, as copied from .env.local", () => {
    expect(parseServiceAccount(`'${json}'`)).toMatchObject({ project_id: "demo" });
  });
  it("ignores surrounding whitespace", () => {
    expect(parseServiceAccount(`  ${json}\n`)).toMatchObject({ project_id: "demo" });
  });
  it("explains what is wrong when the value is not JSON", () => {
    expect(() => parseServiceAccount("not json")).toThrow(/not valid JSON/);
  });
});
