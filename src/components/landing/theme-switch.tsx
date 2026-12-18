"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/use-theme";

/** Light or dark, right on the landing page. The same choice the app's own toggle keeps. */
export function ThemeSwitch() {
  const { theme, setPref } = useTheme();
  const options = [
    { value: "light", label: "Light", Icon: Sun },
    { value: "dark", label: "Dark", Icon: Moon },
  ] as const;
  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-2 gap-1 rounded-control bg-fill p-1">
      {options.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          onClick={() => setPref(value)}
          className="press flex min-h-11 items-center justify-center gap-2 rounded-[10px] text-sm font-medium text-ink-soft aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-bar"
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
