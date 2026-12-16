"use client";

import { useFmt } from "@/lib/use-fmt";
import { CHIP_KEYS } from "@/openui/cache/chips";

// Each chip is a solid, deeper shade of its area's hue with white or black text, whichever reads better (D43).
const AREA_FILL = { sched: "sched", money: "money", cust: "cust", docs: "docs" } as const;
const fill = (area: string) => ({ backgroundColor: `var(--chip-${area})`, color: `var(--chip-${area}-ink)` });

// Each chip's area. The six keys come from the recordings' list (src/openui/cache, S6.2), so
// every chip on screen has a recorded answer: change one, re-record.
const AREA = {
  "ask.chip1": "money",
  "ask.chip2": "sched",
  "ask.chip3": "sched",
  "ask.chip4": "money",
  "ask.chip5": "docs",
  "ask.chip6": "cust",
} as const satisfies Record<(typeof CHIP_KEYS)[number], keyof typeof AREA_FILL>;

/** Suggested questions under the home ask bar. Tapping one asks it. */
export function SuggestionChips({
  onAsk,
  disabled,
  align = "center",
}: {
  onAsk: (q: string) => void;
  disabled?: boolean;
  align?: "center" | "start";
}) {
  const { t } = useFmt();
  return (
    <ul aria-label={t("ask.suggestions")} className={align === "center" ? "flex flex-wrap justify-center gap-2" : "flex flex-wrap gap-2"}>
      {CHIP_KEYS.map((key) => (
        <li key={key}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAsk(t(key))}
            style={fill(AREA_FILL[AREA[key]])}
            className="press min-h-11 rounded-control px-4 text-sm font-semibold shadow-lift hover:shadow-pop hover:brightness-105 disabled:opacity-50"
          >
            {t(key)}
          </button>
        </li>
      ))}
    </ul>
  );
}
