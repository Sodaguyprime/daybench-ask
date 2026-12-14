"use client";

import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { useFmt } from "@/lib/use-fmt";
import { cx } from "../ui";

/** The question box. Enter asks, Esc clears. `big` is the home version. */
export function AskBar({ onAsk, disabled, big }: { onAsk: (q: string) => void; disabled?: boolean; big?: boolean }) {
  const { t } = useFmt();
  const [value, setValue] = useState("");
  const q = value.trim();

  return (
    <form
      role="search"
      className={cx(
        "flex items-center gap-2 rounded-full bg-white ps-6 pe-2 shadow-bar focus-within:ring-2 focus-within:ring-ink",
        big ? "min-h-16" : "min-h-14",
      )}
      onSubmit={(e) => {
        e.preventDefault();
        if (!q || disabled) return;
        onAsk(q);
        setValue("");
      }}
    >
      {/* No square outline inside the rounded bar: the form's ring shows focus. The global :focus-visible rule is unlayered, so only `!` beats it. */}
      <input
        id={big ? "ask-home" : "ask-answer"}
        aria-label={t("ask.label")}
        placeholder={t("ask.placeholder")}
        value={value}
        maxLength={500}
        autoComplete="off"
        enterKeyHint="send"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setValue("");
        }}
        className={cx("min-w-0 flex-1 bg-transparent text-ink placeholder:text-muted focus:outline-none focus-visible:outline-none!", big ? "text-lg" : "text-base")}
      />
      <button
        type="submit"
        disabled={!q || disabled}
        aria-label={t("ask.submit")}
        className={cx(
          "press grid shrink-0 place-items-center rounded-full bg-brand text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-30",
          big ? "size-12" : "size-11",
        )}
      >
        <ArrowUp className="size-5 rtl:-scale-x-100" aria-hidden />
      </button>
    </form>
  );
}
