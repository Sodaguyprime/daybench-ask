import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extractOpenUI } from "../extract";

// A real gateway answer recorded in the S0.2 spike (cloud mode).
const wrapped = readFileSync(join(__dirname, "cloud-answer.fixture.txt"), "utf8");

describe("extractOpenUI", () => {
  it("unwraps a complete cloud answer to bare OpenUI Lang", () => {
    const out = extractOpenUI(wrapped);
    expect(out.startsWith("root = Stack(")).toBe(true);
    expect(out).not.toMatch(/openui:|```/);
    expect(out.trim().endsWith('"])')).toBe(true);
  });

  it("passes bare OpenUI Lang through unchanged", () => {
    const bare = 'root = Stack([h])\nh = Heading("Hi")';
    expect(extractOpenUI(bare)).toBe(bare);
  });

  it("handles a half-streamed answer: no wrapper text, no fence, no cut marker", () => {
    const cut = wrapped.indexOf("avail =");
    const out = extractOpenUI(wrapped.slice(0, cut + 3), { streaming: true });
    expect(out.startsWith("root = Stack(")).toBe(true);
    expect(out).not.toMatch(/openui:|```/);
  });

  it("returns empty while only the opening marker has arrived", () => {
    expect(extractOpenUI("]]>openui:content?thesys=tr", { streaming: true })).toBe("");
    expect(extractOpenUI("]]>openui:content?thesys=true\n```openui-", { streaming: true })).toBe("");
  });
});
