import { describe, expect, it } from "vitest";
import { demoData } from "@/lib/demo";
import { addDays, startOfWeek } from "@/lib/format";
import { docReminderText, documentGroups, staffSummary } from "../queries";

const TODAY = "2026-12-12";
const data = demoData(TODAY);
const label = (r: { doc: { type: string }; employee: { name: string } }) => `${r.employee.name} ${r.doc.type}`;

describe("documentGroups", () => {
  it("sorts the demo's documents into expired, expiring (within the warning days) and valid, soonest first", () => {
    const g = documentGroups(data, TODAY)!;
    expect(g.expired.map(label)).toEqual(["Maya Chen visa"]);
    expect(g.expired[0].days).toBe(-5);
    expect(g.expiring.map(label)).toEqual(["Ravi Patel visa", "Grace Okafor healthCard"]);
    expect(g.expiring.map((r) => r.days)).toEqual([9, 22]);
    expect(g.valid).toHaveLength(data.documents.length - 3);
    expect(g.valid.map((r) => r.days)).toEqual([...g.valid.map((r) => r.days)].sort((a, b) => a - b));
  });

  it("uses the business's warning days", () => {
    const g = documentGroups({ ...data, settings: { ...data.settings, docWarnDays: 7 } }, TODAY)!;
    expect(g.expiring).toHaveLength(0);
  });

  it("narrows to the staff aliases given, and treats null as everyone (D32)", () => {
    const g = documentGroups(data, TODAY, ["s4"])!;
    expect([...g.expired, ...g.expiring, ...g.valid].every((r) => r.employee.name === "Ravi Patel")).toBe(true);
    expect(g.expiring.map(label)).toEqual(["Ravi Patel visa"]);
    expect(documentGroups(data, TODAY, null)!.expired).toHaveLength(1);
  });

  it("returns null for an unknown staff alias", () => {
    expect(documentGroups(data, TODAY, ["s9"])).toBeNull();
    expect(documentGroups(data, TODAY, ["c1"])).toBeNull();
  });
});

describe("staffSummary", () => {
  it("gives a person's documents, most urgent first, their worst status and this week's live jobs", () => {
    const s = staffSummary(data, "s4", TODAY)!;
    expect(s.employee.name).toBe("Ravi Patel");
    expect(s.documents.map((r) => r.doc.type)).toEqual(["visa", "drivingLicence", "passport"]);
    expect(s.worst).toBe("expiring");
    const weekStart = startOfWeek(TODAY);
    const expected = data.bookings.filter(
      (b) => b.employeeIds.includes(s.employee.id) && b.status !== "cancelled" && b.date >= weekStart && b.date <= addDays(weekStart, 6),
    );
    expect(s.weekJobs.map((b) => b.id).sort()).toEqual(expected.map((b) => b.id).sort());
  });

  it("returns null for an unknown or missing alias", () => {
    expect(staffSummary(data, "s99", TODAY)).toBeNull();
    expect(staffSummary(data, "", TODAY)).toBeNull();
  });
});

describe("docReminderText", () => {
  it("names the person, the document and when it expires", () => {
    expect(docReminderText("en", { name: "Ravi Patel", document: "Visa", when: "in 9 days", business: "Brightside Home Services" })).toBe(
      "Hi Ravi Patel, your Visa expires in 9 days. Please renew it and send me the new copy. Thank you, Brightside Home Services",
    );
  });

  it("is written in Arabic when the app is, and says when it already expired", () => {
    expect(docReminderText("ar", { name: "رافي باتيل", document: "التأشيرة", when: "منذ 5 أيام", business: "برايتسايد", expired: true })).toBe(
      "مرحباً رافي باتيل، انتهت صلاحية وثيقتك (التأشيرة) منذ 5 أيام. يُرجى تجديدها وإرسال النسخة الجديدة. شكراً لك، برايتسايد",
    );
  });
});
