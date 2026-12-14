import { describe, expect, it } from "vitest";
import { errorState } from "../states-error";
import { AskError } from "../stream";

describe("errorState", () => {
  it("a visitor over their daily limit: no Retry, chips still work", () => {
    expect(errorState(new AskError(429, "visitor"))).toEqual({ kind: "limited", retry: false });
  });

  it("the daily cap: no Retry", () => {
    expect(errorState(new AskError(429, "cap"))).toEqual({ kind: "cap", retry: false });
  });

  it("a 429 without a reason (e.g. the gateway's own limit) counts as limited", () => {
    expect(errorState(new AskError(429))).toEqual({ kind: "limited", retry: false });
  });

  it("the kill switch: paused, no Retry", () => {
    expect(errorState(new AskError(503, "off"))).toEqual({ kind: "paused", retry: false });
  });

  it.each([new AskError(503, "unavailable"), new AskError(500), new AskError(502), new TypeError("Failed to fetch"), "weird"])(
    "anything else is a plain error with Retry (%s)",
    (e) => {
      expect(errorState(e)).toEqual({ kind: "error", retry: true });
    },
  );
});
