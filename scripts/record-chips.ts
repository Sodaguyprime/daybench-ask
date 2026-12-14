/**
 * Records the real gateway answer to each suggestion chip, in English and Arabic, into
 * src/openui/cache/recordings.json (S6.2). Re-run it whenever a component's props change:
 * the recordings test fails until you do.
 *
 *   npm run record-chips                   all chips, recorded as of today
 *   npm run record-chips -- ask.chip3      just one chip (both languages)
 *
 * Uses 2 gateway calls per chip, plus retries. Not on a day when two placeholders share a date, such as a Wednesday (see dates.ts).
 */
import { writeFileSync } from "node:fs";
import { demoData } from "@/lib/demo";
import { localizeDemo } from "@/lib/demo-i18n";
import { today as todayIso } from "@/lib/format";
import { translate, type Lang } from "@/lib/i18n";
import type { Recordings } from "@/openui/cache";
import { recordingProblems } from "@/openui/cache/check";
import { CHIP_KEYS } from "@/openui/cache/chips";
import { toPlaceholders } from "@/openui/cache/dates";
import recorded from "@/openui/cache/recordings.json";
import { buildContext } from "@/openui/context";
import { SYSTEM_PROMPT } from "@/openui/system-prompt.generated";
import { questionMessage, streamAnswer } from "@/server/gateway";

const OUT = new URL("../src/openui/cache/recordings.json", import.meta.url);
const LANGS: Lang[] = ["en", "ar"];
const TRIES = 3;

async function record(question: string, lang: Lang, today: string): Promise<string> {
  // As a visitor in this language sends it: the sample business with its text in that language (D37).
  const context = buildContext(localizeDemo(demoData(today), lang), today, lang);
  for (let attempt = 1; ; attempt++) {
    let answer = "";
    for await (const text of streamAnswer(SYSTEM_PROMPT, questionMessage(context, question))) answer += text;
    const saved = toPlaceholders(answer, today, lang);
    const problems = recordingProblems(saved);
    if (problems.length === 0) return saved;
    console.warn(`  try ${attempt}: ${problems.join("; ")}`);
    if (attempt === TRIES) throw new Error(`"${question}" (${lang}) gave no usable answer in ${TRIES} tries`);
  }
}

async function main() {
  const only = process.argv.slice(2);
  const keys = only.length ? CHIP_KEYS.filter((k) => only.includes(k)) : CHIP_KEYS;
  if (only.length && keys.length !== only.length) throw new Error(`Unknown chip. Use one of: ${CHIP_KEYS.join(", ")}`);
  const today = todayIso();
  for (const lang of LANGS) toPlaceholders("", today, lang); // fails fast on a day dates would clash (see dates.ts)

  const out: Recordings = { ...(recorded as Recordings), recordedOn: today, model: process.env.OPENUI_MODEL || "google/gemini-3.6-flash-free" };
  out.answers = { ...out.answers };
  for (const key of keys) {
    const answers = {} as Record<Lang, string>;
    for (const lang of LANGS) {
      const question = translate(lang, key);
      console.log(`\n── ${key} (${lang}): ${question}`);
      answers[lang] = await record(question, lang, today);
      console.log(answers[lang]);
    }
    out.answers[key] = answers;
    writeFileSync(OUT, `${JSON.stringify(out, null, 2)}\n`); // after each chip, so a failure keeps the rest
  }
  console.log(`\nRecorded ${keys.length} chip(s) as of ${today}. Read each answer above before committing.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
