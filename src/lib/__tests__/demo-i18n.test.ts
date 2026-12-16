import { describe, expect, it } from "vitest";
import { demoData } from "../demo";
import { DEMO_AR, localizeDemo } from "../demo-i18n";

const TODAY = "2026-12-14";
const ARABIC = /[؀-ۿ]/;

describe("localizeDemo", () => {
  const en = demoData(TODAY);
  const ar = localizeDemo(en, "ar");

  it("writes the sample business's own text in Arabic", () => {
    expect(ar.settings.businessName).toMatch(ARABIC);
    for (const e of ar.employees) {
      expect(e.name).toMatch(ARABIC);
      expect(e.role).toMatch(ARABIC);
    }
    for (const s of ar.services) expect(s.name).toMatch(ARABIC);
    for (const c of ar.customers) {
      expect(c.name).toMatch(ARABIC);
      expect(c.area).toMatch(ARABIC);
      expect(c.address).toMatch(ARABIC);
      if (c.notes) expect(c.notes).toMatch(ARABIC);
    }
    for (const x of ar.expenses) expect(x.note).toMatch(ARABIC);
  });

  it("names the Handyman service as work, and Tom's Handyman role as a person", () => {
    expect(ar.services.find((s) => s.id === en.services[4].id)!.name).toBe("أعمال الصيانة العامة");
    expect(ar.employees[4].role).toBe("فني صيانة عامة");
  });

  it("switches back to exactly the English sample", () => {
    expect(localizeDemo(ar, "en")).toEqual(en);
  });

  it("changes nothing when the language already matches", () => {
    expect(localizeDemo(en, "en")).toEqual(en);
    expect(localizeDemo(ar, "ar")).toEqual(ar);
  });

  it("leaves text the owner typed alone", () => {
    const edited = { ...en, customers: [{ ...en.customers[0], name: "My own customer", notes: "Ring the bell" }, ...en.customers.slice(1)] };
    const out = localizeDemo(edited, "ar");
    expect(out.customers[0].name).toBe("My own customer");
    expect(out.customers[0].notes).toBe("Ring the bell");
    expect(out.customers[1].name).toMatch(ARABIC);
  });

  it("gives every English sample string one Arabic text, so switching back is never ambiguous", () => {
    const arabic = Object.values(DEMO_AR);
    expect(new Set(arabic).size).toBe(arabic.length);
  });
});
