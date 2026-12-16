import { describe, expect, it } from "vitest";
import { parsePref, resolveTheme, THEME_KEY, THEME_SCRIPT } from "../theme";

describe("theme preference", () => {
  it("defaults anything unknown to following the system", () => {
    expect(parsePref(null)).toBe("system");
    expect(parsePref("purple")).toBe("system");
    expect(parsePref("dark")).toBe("dark");
    expect(parsePref("light")).toBe("light");
  });

  it("follows the system only when asked to", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("the head script reads the same key the settings write", () => {
    expect(THEME_SCRIPT).toContain(JSON.stringify(THEME_KEY));
    expect(() => new Function(THEME_SCRIPT)).not.toThrow();
  });
});
