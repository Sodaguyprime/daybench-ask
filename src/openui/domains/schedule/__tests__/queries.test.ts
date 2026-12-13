import { describe, expect, it } from "vitest";
import { demoData } from "@/lib/demo";
import { addDays } from "@/lib/format";
import { dayJobs, findJob, freeWindows, weekCounts } from "../queries";

const TODAY = "2026-12-12"; // a Saturday
const data = demoData(TODAY);
const TUESDAY = "2026-12-15";
const DAY_OFF = addDays(TODAY, 9); // the demo's blocked Monday
const RAVI = data.employees[3]; // s4, the AC technician
const NEXT_THURSDAY = "2026-12-17"; // Ravi only works mornings that day

describe("dayJobs", () => {
  it("lists every staff member with that day's live jobs, earliest first", () => {
    const rows = dayJobs(data, TUESDAY)!;
    expect(rows.map((r) => r.employee.name)).toEqual(data.employees.map((e) => e.name));
    const live = data.bookings.filter((b) => b.date === TUESDAY && b.status !== "cancelled");
    for (const row of rows) {
      const expected = live.filter((b) => b.employeeIds.includes(row.employee.id));
      expect(row.jobs.map((j) => j.id).sort()).toEqual(expected.map((b) => b.id).sort());
      expect(row.jobs.map((j) => j.startHour)).toEqual([...row.jobs.map((j) => j.startHour)].sort((a, b) => a - b));
    }
  });

  it("leaves out cancelled jobs", () => {
    const cancelled = data.bookings.find((b) => b.status === "cancelled")!;
    const ids = dayJobs(data, cancelled.date)!.flatMap((r) => r.jobs.map((j) => j.id));
    expect(ids).not.toContain(cancelled.id);
  });

  it("narrows to the staff aliases given", () => {
    const rows = dayJobs(data, TUESDAY, ["s4"])!;
    expect(rows).toHaveLength(1);
    expect(rows[0].employee.id).toBe(RAVI.id);
  });

  it("shows nobody busy on the day off", () => {
    expect(dayJobs(data, DAY_OFF)!.every((r) => r.jobs.length === 0)).toBe(true);
  });

  it("returns null for a malformed date or an unknown staff alias", () => {
    expect(dayJobs(data, "Tuesday")).toBeNull();
    expect(dayJobs(data, TUESDAY, ["s99"])).toBeNull();
    expect(dayJobs(data, TUESDAY, ["c1"])).toBeNull();
  });
});

describe("freeWindows", () => {
  it("finds the AC technician free all of next Thursday afternoon", () => {
    const { closed, rows } = freeWindows(data, NEXT_THURSDAY, 12, 18, ["s4"])!;
    expect(closed).toBeNull();
    expect(rows[0].employee.id).toBe(RAVI.id);
    expect(rows[0].windows).toEqual([{ start: 12, end: 18 }]);
  });

  it("never offers time that overlaps a live job, and stays inside the asked hours", () => {
    const { rows } = freeWindows(data, TUESDAY, 9, 17)!;
    for (const { employee, windows } of rows) {
      const jobs = data.bookings.filter((b) => b.date === TUESDAY && b.status !== "cancelled" && b.employeeIds.includes(employee.id));
      for (const w of windows) {
        expect(w.start).toBeGreaterThanOrEqual(9);
        expect(w.end).toBeLessThanOrEqual(17);
        expect(w.end - w.start).toBeGreaterThanOrEqual(1);
        expect(jobs.some((b) => b.startHour < w.end && w.start < b.startHour + b.hours)).toBe(false);
      }
    }
  });

  it("clips the hours to when the business is open", () => {
    expect(freeWindows(data, NEXT_THURSDAY, 6, 22, ["s4"])!.rows[0].windows.at(-1)!.end).toBe(data.settings.dayEnd);
  });

  it("says why nobody is free on a closed day", () => {
    expect(freeWindows(data, TODAY, 8, 18)!.closed).toBe("notWorkingDay");
    const off = freeWindows(data, DAY_OFF, 8, 18)!;
    expect(off.closed).toBe("dayOff");
    expect(off.rows.every((r) => r.windows.length === 0)).toBe(true);
  });

  it("returns null for a backwards range, a malformed date or an unknown alias", () => {
    expect(freeWindows(data, TUESDAY, 15, 12)).toBeNull();
    expect(freeWindows(data, "next week", 9, 12)).toBeNull();
    expect(freeWindows(data, TUESDAY, 9, 12, ["s0"])).toBeNull();
  });
});

describe("weekCounts", () => {
  it("gives the seven days of the week holding the date, Sunday first, with live job counts", () => {
    const week = weekCounts(data, TUESDAY)!;
    expect(week.map((d) => d.date)).toEqual(Array.from({ length: 7 }, (_, i) => addDays("2026-12-13", i)));
    for (const d of week) {
      expect(d.count).toBe(data.bookings.filter((b) => b.date === d.date && b.status !== "cancelled").length);
    }
    expect(week[2].count).toBeGreaterThan(0);
  });

  it("marks weekends and the day off as closed", () => {
    const week = weekCounts(data, DAY_OFF)!;
    expect(week.map((d) => d.closed)).toEqual(["notWorkingDay", "dayOff", null, null, null, null, "notWorkingDay"]);
  });

  it("returns null for a malformed date", () => {
    expect(weekCounts(data, "2026-13-01")).toBeNull();
  });
});

describe("findJob", () => {
  const alias = (list: { id: string }[], prefix: string, id: string) => `${prefix}${list.findIndex((x) => x.id === id) + 1}`;
  const job = data.bookings.find((b) => b.date === TUESDAY && b.status === "scheduled" && b.employeeIds.length === 1)!;
  const staff = alias(data.employees, "s", job.employeeIds[0]);
  const customer = alias(data.customers, "c", job.customerId);

  it("finds the one job a staff member is on at that hour", () => {
    expect(findJob(data, { date: TUESDAY, staff, hour: job.startHour })?.id).toBe(job.id);
    expect(findJob(data, { date: TUESDAY, staff, hour: job.startHour + job.hours / 2 })?.id).toBe(job.id);
  });

  it("finds a customer's job on a day", () => {
    const hits = data.bookings.filter((b) => b.date === TUESDAY && b.customerId === job.customerId && b.status !== "cancelled");
    expect(findJob(data, { date: TUESDAY, customer })?.id).toBe(hits.length === 1 ? job.id : undefined);
  });

  it("returns null when nothing matches or more than one job does, so the card never guesses", () => {
    expect(findJob(data, { date: TUESDAY, staff, hour: 7 })).toBeNull();
    expect(findJob(data, { date: TUESDAY })).toBeNull();
    expect(findJob(data, { date: DAY_OFF, staff })).toBeNull();
  });

  it("treats null like a left-out filter (the model writes null to skip a positional prop)", () => {
    expect(findJob(data, { date: TUESDAY, staff, hour: job.startHour, customer: null })?.id).toBe(job.id);
    expect(findJob(data, { date: TUESDAY, staff: null, customer, hour: null })?.id).toBe(findJob(data, { date: TUESDAY, customer })?.id);
  });

  it("ignores cancelled jobs", () => {
    const cancelled = data.bookings.find((b) => b.status === "cancelled")!;
    const c = alias(data.customers, "c", cancelled.customerId);
    expect(findJob(data, { date: cancelled.date, customer: c, hour: cancelled.startHour })?.id).not.toBe(cancelled.id);
  });

  it("returns null for a malformed date or alias", () => {
    expect(findJob(data, { date: "Tue", staff })).toBeNull();
    expect(findJob(data, { date: TUESDAY, staff: "s42" })).toBeNull();
    expect(findJob(data, { date: TUESDAY, customer: "s1" })).toBeNull();
  });
});
