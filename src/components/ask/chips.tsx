"use client";

import { useFmt } from "@/lib/use-fmt";
import type { TKey } from "@/lib/i18n";

// Each chip wears its area's pastel (BRAND.md, Chip button).
const AREA_FILL = { sched: "bg-sched", money: "bg-money", cust: "bg-cust", docs: "bg-docs" } as const;

// A fixed list for now. S6.2 picks the final six and serves them from recorded answers.
const CHIPS = [
  ["ask.chip1", "money"],
  ["ask.chip2", "sched"],
  ["ask.chip3", "sched"],
  ["ask.chip4", "money"],
  ["ask.chip5", "docs"],
  ["ask.chip6", "cust"],
] as const satisfies readonly (readonly [TKey, keyof typeof AREA_FILL])[];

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
      {CHIPS.map(([key, area]) => (
        <li key={key}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAsk(t(key))}
            className={`press min-h-11 rounded-control px-4 text-sm font-semibold text-ink hover:brightness-95 disabled:opacity-50 ${AREA_FILL[area]}`}
          >
            {t(key)}
          </button>
        </li>
      ))}
    </ul>
  );
}
