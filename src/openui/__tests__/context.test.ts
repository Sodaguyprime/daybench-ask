import { describe, expect, it } from "vitest";
import { demoData } from "@/lib/demo";
import { buildContext, CONTEXT_BUDGET, resolveAlias } from "../context";

const TODAY = "2026-12-12"; // a Saturday
const data = demoData(TODAY);
const text = buildContext(data, TODAY, "en");

describe("buildContext", () => {
  it("gives today's date with its weekday, the currency and the UI language", () => {
    expect(text).toContain("today: 2026-12-12 (Saturday)");
    expect(text).toContain("currency: USD");
    expect(text).toContain("lang: en");
  });

  it("lists every staff member, active service and customer by short alias and name", () => {
    data.employees.forEach((e, i) => expect(text).toContain(`s${i + 1} ${e.name}`));
    data.services.forEach((v, i) => v.active && expect(text).toContain(`v${i + 1} ${v.name}`));
    data.customers.forEach((c, i) => expect(text).toContain(`c${i + 1} ${c.name}`));
    expect(text).not.toContain(data.customers[0].id); // no long ids
  });

  it("resolves an alias back to the real record id, and rejects unknown ones", () => {
    expect(resolveAlias(data, "s4")).toBe(data.employees[3].id);
    expect(resolveAlias(data, "v3")).toBe(data.services[2].id);
    expect(resolveAlias(data, "c40")).toBe(data.customers[39].id);
    expect(resolveAlias(data, "c41")).toBeNull();
    expect(resolveAlias(data, "x1")).toBeNull();
    expect(resolveAlias(data, "s0")).toBeNull();
  });

  it("leaves out contact details and money figures", () => {
    for (const c of data.customers) {
      expect(text).not.toContain(c.phone);
      if (c.address) expect(text).not.toContain(c.address);
    }
    expect(text).not.toMatch(/\$\d/);
  });

  it(`stays within the size budget (${CONTEXT_BUDGET} chars) for the demo business`, () => {
    expect(text.length).toBeLessThanOrEqual(CONTEXT_BUDGET);
  });
});
