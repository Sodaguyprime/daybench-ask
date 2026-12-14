import { describe, expect, it } from "vitest";
import { translate, type Lang } from "@/lib/i18n";
import type { Recordings } from "..";
import { recordingProblems } from "../check";
import { CHIP_KEYS as CHIPS } from "../chips";
import recorded from "../recordings.json";

const recordings = recorded as Recordings;
const LANGS: Lang[] = ["en", "ar"];

describe("recorded chip answers", () => {
  it("has a recording for every chip in both languages", () => {
    for (const key of CHIPS) for (const lang of LANGS) expect(recordings.answers[key]?.[lang], `${key} ${lang}`).toBeTruthy();
  });

  it.each(CHIPS.flatMap((key) => LANGS.map((lang) => [key, lang] as const)))(
    "%s (%s) still parses with today's components and keeps no real dates",
    (key, lang) => {
      const answer = recordings.answers[key]?.[lang] ?? "";
      expect(recordingProblems(answer), translate(lang, key)).toEqual([]);
    },
  );

  it("catches a broken recording", () => {
    expect(recordingProblems('root = Stack([x])\nx = NoSuchThing("2026-12-15")')).not.toEqual([]);
  });
});
