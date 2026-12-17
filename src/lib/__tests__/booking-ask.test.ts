import { describe, expect, it } from "vitest";
import type { DaySlots } from "../booking-link";
import { bookingContext, closestTimes, matchTimes, type PublicPage } from "../booking-ask";

// 2026-12-17 is a Thursday.
const days: DaySlots[] = [
  { date: "2026-12-16", full: false, starts: [8, 11] }, // Wed
  { date: "2026-12-17", full: false, starts: [8, 9, 14] }, // Thu: 11 is taken
  { date: "2026-12-18", full: true, starts: [] }, // Fri: full
  { date: "2026-12-21", full: false, starts: [11, 12] }, // Mon
];

describe("closestTimes", () => {
  it("puts the wished time first when it is open", () => {
    expect(closestTimes(days, { date: "2026-12-16", hour: 11 }, 3)[0]).toEqual({ date: "2026-12-16", startHour: 11 });
  });

  it("offers the nearest open times when the wish is taken: a day away counts like 3 hours, at most 2 a day", () => {
    // Thu 9 is 2 away; Wed 11, Thu 8 and Thu 14 are each 3 away (earlier first), and Thu already has two.
    expect(closestTimes(days, { date: "2026-12-17", hour: 11 }, 3)).toEqual([
      { date: "2026-12-17", startHour: 9 },
      { date: "2026-12-16", startHour: 11 },
      { date: "2026-12-17", startHour: 8 },
    ]);
  });

  it("offers about the wished hour on nearby days rather than a whole day of other hours", () => {
    const week: DaySlots[] = [
      { date: "2026-12-18", full: false, starts: [9, 10, 11, 12, 13, 14, 15] }, // Fri
      { date: "2026-12-21", full: false, starts: [8, 9, 10, 11, 12, 13, 14, 15] }, // Mon
    ];
    // Saturday 11 when weekends are closed.
    expect(closestTimes(week, { date: "2026-12-19", hour: 11 }, 4)).toEqual([
      { date: "2026-12-18", startHour: 11 },
      { date: "2026-12-18", startHour: 10 },
      { date: "2026-12-21", startHour: 11 },
      { date: "2026-12-21", startHour: 10 },
    ]);
  });

  it("breaks a tie with the earlier time", () => {
    // 8 and 14 are both 3 hours from 11.
    const tie: DaySlots[] = [{ date: "2026-12-17", full: false, starts: [8, 14] }];
    expect(closestTimes(tie, { date: "2026-12-17", hour: 11 }, 2)).toEqual([
      { date: "2026-12-17", startHour: 8 },
      { date: "2026-12-17", startHour: 14 },
    ]);
  });

  it("returns nothing when no day has an open time", () => {
    expect(closestTimes([{ date: "2026-12-18", full: true, starts: [] }], { date: "2026-12-18", hour: 9 }, 3)).toEqual([]);
  });
});

describe("matchTimes", () => {
  it("keeps only open times inside the hour window, and drops days left empty", () => {
    // Mornings: starts from 8 up to (not including) 12.
    expect(matchTimes(days, { fromHour: 8, toHour: 12 })).toEqual([
      { date: "2026-12-16", full: false, starts: [8, 11] },
      { date: "2026-12-17", full: false, starts: [8, 9] },
      { date: "2026-12-21", full: false, starts: [11] },
    ]);
  });

  it("keeps only the dates in range and the weekdays asked for", () => {
    expect(matchTimes(days, { from: "2026-12-17", to: "2026-12-31" }).map((d) => d.date)).toEqual(["2026-12-17", "2026-12-21"]);
    // 1 = Monday.
    expect(matchTimes(days, { weekdays: [1] }).map((d) => d.date)).toEqual(["2026-12-21"]);
  });

  it("returns every open day when nothing narrows it", () => {
    expect(matchTimes(days, {}).map((d) => d.date)).toEqual(["2026-12-16", "2026-12-17", "2026-12-21"]);
  });
});

describe("bookingContext", () => {
  const page: PublicPage = {
    businessName: "Brightside",
    lang: "en",
    services: [
      { id: "svc-9f2c-long-id", name: "AC servicing", hours: 2, days },
      { id: "svc-77aa-long-id", name: "Deep clean", hours: 4, days: [{ date: "2026-12-16", full: false, starts: [8, 9, 10, 12] }] },
    ],
  };
  const ctx = bookingContext(page, "2026-12-17");

  it("names today with its weekday, so the model can work out 'next Thursday'", () => {
    expect(ctx).toContain("today: 2026-12-17 (Thursday)");
  });

  it("lists services under short aliases, never their real ids", () => {
    expect(ctx).toContain("v1 AC servicing (2h)");
    expect(ctx).toContain("v2 Deep clean (4h)");
    expect(ctx).not.toContain("svc-");
  });

  it("gives each service's open start hours per day, runs as ranges, and marks full days", () => {
    expect(ctx).toContain("v1 Wed 2026-12-16: 8,11");
    expect(ctx).toContain("v1 Thu 2026-12-17: 8-9,14");
    expect(ctx).toContain("v1 Fri 2026-12-18: full");
    expect(ctx).toContain("v2 Wed 2026-12-16: 8-10,12");
  });
});
