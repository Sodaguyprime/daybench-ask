import { describe, expect, it, vi } from "vitest";
import { demoData } from "@/lib/demo";
import { dispatch, type ActionContext } from "@/openui/actions";

const TODAY = "2026-12-12";

/** A store double over the real demo data: same reads as the app, recorded writes. */
function fakeStore() {
  const data = demoData(TODAY);
  const store = { ...data, saveDocument: vi.fn() };
  const ctx = { store, today: TODAY } as unknown as ActionContext;
  return { store, ctx };
}

const ravisVisa = (s: ReturnType<typeof fakeStore>["store"]) => s.documents.find((d) => d.employeeId === s.employees[3].id && d.type === "visa")!;

describe("markDocumentRenewed", () => {
  it("saves the new expiry on the same document, keeping everything else, and undo puts the old one back", () => {
    const { store, ctx } = fakeStore();
    const doc = ravisVisa(store);
    const result = dispatch("markDocumentRenewed", { documentId: doc.id, expiry: "2028-12-01" }, ctx);
    expect(store.saveDocument).toHaveBeenCalledWith({ id: doc.id, employeeId: doc.employeeId, type: doc.type, number: doc.number, expiry: "2028-12-01" });
    if (!result.ok || !result.undo) throw new Error("no undo");
    const fresh = fakeStore();
    result.undo(fresh.ctx);
    expect(fresh.store.saveDocument).toHaveBeenCalledWith(expect.objectContaining({ id: doc.id, expiry: doc.expiry }));
  });

  it("refuses an expiry that isn't after today and after the current one, an unknown document, or a bad payload", () => {
    const { store, ctx } = fakeStore();
    const doc = ravisVisa(store);
    for (const bad of [
      { documentId: doc.id, expiry: TODAY },
      { documentId: doc.id, expiry: "2026-12-15" }, // before the current expiry (in 9 days)
      { documentId: doc.id, expiry: "next year" },
      { documentId: "nope", expiry: "2028-12-01" },
      { documentId: doc.id },
    ]) {
      expect(dispatch("markDocumentRenewed", bad, ctx).ok, JSON.stringify(bad)).toBe(false);
    }
    expect(store.saveDocument).not.toHaveBeenCalled();
  });
});

describe("sendDocumentReminder", () => {
  it("is allowed when the staff member has a phone, and changes nothing", () => {
    const { store, ctx } = fakeStore();
    expect(dispatch("sendDocumentReminder", { documentId: ravisVisa(store).id }, ctx)).toEqual({ ok: true });
    expect(store.saveDocument).not.toHaveBeenCalled();
  });

  it("refuses an unknown document or a staff member with no phone", () => {
    const { store, ctx } = fakeStore();
    expect(dispatch("sendDocumentReminder", { documentId: "nope" }, ctx).ok).toBe(false);
    const doc = ravisVisa(store);
    store.employees = store.employees.map((e) => (e.id === doc.employeeId ? { ...e, phone: " " } : e));
    expect(dispatch("sendDocumentReminder", { documentId: doc.id }, ctx).ok).toBe(false);
  });
});
