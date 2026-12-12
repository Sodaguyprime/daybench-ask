import { describe, expect, it } from "vitest";
import { localeFor } from "../i18n";

describe("localeFor", () => {
  it("gives a dollar business US English, so money reads $4,833.00", () => {
    expect(localeFor("en", "latn", "USD")).toBe("en-US");
    expect(new Intl.NumberFormat(localeFor("en", "latn", "USD"), { style: "currency", currency: "USD" }).format(4833)).toBe("$4,833.00");
  });

  it("keeps British English for the Gulf currencies", () => {
    expect(localeFor("en", "latn", "OMR")).toBe("en-GB");
    expect(localeFor("en")).toBe("en-GB");
  });

  it("uses Arabic with the chosen digits whatever the currency", () => {
    expect(localeFor("ar", "arab", "USD")).toBe("ar-OM-u-nu-arab");
    expect(localeFor("ar", "latn")).toBe("ar-OM-u-nu-latn");
  });
});
