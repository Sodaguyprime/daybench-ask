import { describe, expect, it } from "vitest";
import { cachedAnswer, type Recordings } from "..";
import { fillDates, spelledDates, strayDates, toPlaceholders } from "../dates";
import { replay } from "../replay";

/** Reads a byte stream to the end, keeping each chunk. */
async function readAll(stream: ReadableStream<Uint8Array>): Promise<string[]> {
  const chunks: string[] = [];
  const reader = stream.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return chunks;
    chunks.push(new TextDecoder().decode(value));
  }
}

const ANSWER = 'root = Stack([title])\ntitle = Heading("من المتاح بعد ظهر الخميس؟")\n';

describe("replay", () => {
  it("streams the recording back exactly, in several chunks", async () => {
    const chunks = await readAll(replay(ANSWER, { chunkSize: 8, delayMs: 0 }));
    expect(chunks.join("")).toBe(ANSWER);
    expect(chunks.length).toBeGreaterThan(5);
  });

  it("never splits a character in two", async () => {
    const chunks = await readAll(replay("😀😀😀", { chunkSize: 1, delayMs: 0 }));
    expect(chunks).toEqual(["😀", "😀", "😀"]);
  });
});

// Monday 14 December 2026.
const MON = "2026-12-14";

describe("fillDates", () => {
  it("puts the visitor's dates into the placeholders", () => {
    expect(fillDates("{{today}} {{tomorrow}} {{nextThursday}} {{month}}", MON, "en")).toBe("2026-12-14 2026-12-15 2026-12-17 2026-12");
    expect(fillDates("{{monthStart}} {{monthEnd}}", "2027-02-10", "en")).toBe("2027-02-01 2027-02-28");
  });

  it("writes dates in words in the visitor's language", () => {
    expect(fillDates("{{tomorrow:long}} · {{tomorrow:md}} · {{tomorrow:wd}}", MON, "en")).toBe("Tuesday, December 15 · December 15 · Tuesday");
    expect(fillDates("{{tomorrow:long}}", MON, "ar")).toBe("الثلاثاء، 15 ديسمبر");
    expect(fillDates("{{month:long}}", "2027-01-04", "en")).toBe("January 2027");
  });

  it("takes next week's Thursday when today is Thursday, as the demo data does", () => {
    expect(fillDates("{{nextThursday}}", "2026-12-17", "en")).toBe("2026-12-24");
  });

  it("crosses into the next month and year", () => {
    expect(fillDates("{{tomorrow}} {{month}}", "2026-12-31", "en")).toBe("2027-01-01 2026-12");
  });
});

describe("toPlaceholders", () => {
  const recorded = 'a = DayTimeline("2026-12-15")\nb = StaffAvailability("2026-12-17", 12, 18)\nc = MonthSummary("2026-12")\nd = Range("2026-12-01", "2026-12-31")';

  it("swaps the recording day's dates for placeholders", () => {
    expect(toPlaceholders(recorded, MON, "en")).toBe(
      'a = DayTimeline("{{tomorrow}}")\nb = StaffAvailability("{{nextThursday}}", 12, 18)\nc = MonthSummary("{{month}}")\nd = Range("{{monthStart}}", "{{monthEnd}}")',
    );
  });

  it("round-trips: filled on the recording day, the answer is unchanged", () => {
    expect(fillDates(toPlaceholders(recorded, MON, "en"), MON, "en")).toBe(recorded);
  });

  it("swaps dates written in words, longest form first", () => {
    expect(toPlaceholders('Heading("Schedule for Tuesday, December 15")\nHeading("Free on Thursday")', MON, "en")).toBe(
      'Heading("Schedule for {{tomorrow:long}}")\nHeading("Free on {{nextThursday:wd}}")',
    );
    expect(toPlaceholders('Heading("جدول الثلاثاء، 15 ديسمبر")', MON, "ar")).toBe('Heading("جدول {{tomorrow:long}}")');
    expect(toPlaceholders('Heading("Performance for December 2026")', MON, "en")).toBe('Heading("Performance for {{month:long}}")');
  });

  it("refuses a Wednesday, when tomorrow and next Thursday are the same date", () => {
    expect(() => toPlaceholders('DayTimeline("2026-12-17")', "2026-12-16", "en")).toThrow(/Wednesday/);
  });

  it("refuses a day when two placeholders fall on the same date, such as the last of the month", () => {
    expect(() => toPlaceholders("", "2026-12-31", "en")).toThrow(/same date/);
  });
});

describe("strayDates", () => {
  it("finds dates no placeholder covers", () => {
    expect(strayDates('x("{{today}}") y("2026-12-21") z("2026-11")')).toEqual(["2026-12-21", "2026-11"]);
  });
});

describe("cachedAnswer", () => {
  const recordings: Recordings = {
    recordedOn: MON,
    model: "test",
    answers: { "ask.chip2": { en: 'DayTimeline("{{tomorrow}}")', ar: 'Heading("غداً")\nDayTimeline("{{tomorrow}}")' } },
  };
  const context = (today: string, lang: "en" | "ar") => `business: Brightside\ntoday: ${today} (Thursday)\ncurrency: USD\nlang: ${lang}\nstaff: s1 Sara`;

  it("answers a chip's exact text with the recording, dated for the visitor", () => {
    expect(cachedAnswer("What's on tomorrow?", context("2027-01-07", "en"), recordings)).toBe('DayTimeline("2027-01-08")');
  });

  it("ignores spaces around the question", () => {
    expect(cachedAnswer("  What's on tomorrow? ", context(MON, "en"), recordings)).toBe('DayTimeline("2026-12-15")');
  });

  it("uses the recording in the visitor's language", () => {
    expect(cachedAnswer("ما المواعيد غداً؟", context(MON, "ar"), recordings)).toBe('Heading("غداً")\nDayTimeline("2026-12-15")');
  });

  it("leaves anything else to the live model", () => {
    expect(cachedAnswer("What's on tomorrow for Maya?", context(MON, "en"), recordings)).toBeNull();
    expect(cachedAnswer("Who still owes me money?", context(MON, "en"), recordings)).toBeNull(); // a chip with no recording
    expect(cachedAnswer("What's on tomorrow?", "no dates here", recordings)).toBeNull();
  });
});

describe("spelledDates", () => {
  it("finds calendar dates left in words, which a replay can't move", () => {
    expect(spelledDates('Heading("Jobs on December 21")')).toEqual(["December 21"]);
    expect(spelledDates('Heading("Performance for November 2026")')).toEqual(["November 2026"]);
    expect(spelledDates('Heading("مواعيد 21 ديسمبر")')).toEqual(["ديسمبر"]);
  });

  it("leaves weekdays and ordinary words alone", () => {
    expect(spelledDates('FollowUpChips(["Who is free on Friday?", "You may want to follow up"])')).toEqual([]);
  });
});
