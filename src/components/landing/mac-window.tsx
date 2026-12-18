import type { ReactNode } from "react";

const LIGHTS = ["--window-close", "--window-min", "--window-max"];

/**
 * A macOS-style app window around a screenshot, so a picture of the app never passes for the live demo
 * in the hero. The captures already carry the page colour round their corners, so the body is the page.
 */
export function MacWindow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-control bg-page shadow-lift dark:shadow-none dark:ring-1 dark:ring-line-strong">
      <div className="relative flex h-10 items-center border-b border-line bg-white px-4" aria-hidden>
        <span className="flex gap-2">
          {LIGHTS.map((v) => (
            <i key={v} style={{ backgroundColor: `var(${v})` }} className="size-3 rounded-full ring-1 ring-line ring-inset" />
          ))}
        </span>
        <p className="pointer-events-none absolute inset-x-20 truncate text-center text-xs font-medium text-muted">{title}</p>
      </div>
      <div className="p-3 sm:p-5">{children}</div>
    </div>
  );
}
