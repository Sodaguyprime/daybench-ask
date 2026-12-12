import { describe, expect, it } from "vitest";
import { SYSTEM_PROMPT } from "../prompt";
import { SYSTEM_PROMPT as GENERATED } from "../system-prompt.generated";

describe("generated system prompt", () => {
  it("matches the library (run `npm run prompt` after changing a domain)", () => {
    expect(GENERATED).toBe(SYSTEM_PROMPT);
  });
});
