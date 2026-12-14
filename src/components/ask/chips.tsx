"use client";

import { useFmt } from "@/lib/use-fmt";
import type { TKey } from "@/lib/i18n";

// A fixed list for now. S6.2 picks the final six and serves them from recorded answers.
const CHIPS = ["ask.chip1", "ask.chip2", "ask.chip3", "ask.chip4", "ask.chip5", "ask.chip6"] as const satisfies readonly TKey[];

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
      {CHIPS.map((key) => (
        <li key={key}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAsk(t(key))}
            className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink hover:border-navy-300 hover:bg-surface disabled:opacity-50"
          >
            {t(key)}
          </button>
        </li>
      ))}
    </ul>
  );
}
