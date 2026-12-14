"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useFmt } from "@/lib/use-fmt";
import { cx } from "../ui";

/** `onUndo` adds an Undo button (for actions that changed data). */
export type ToastMsg = { text: string; ok: boolean; onUndo?: () => void };

/** One toast at a time: a new one replaces the old. It hides itself after a few seconds. */
export function useToast(ms = 5000) {
  const [toast, setToast] = useState<(ToastMsg & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const next = useRef(0);

  const show = useCallback(
    (msg: ToastMsg) => {
      clearTimeout(timer.current);
      setToast({ ...msg, id: ++next.current });
      timer.current = setTimeout(() => setToast(null), ms);
    },
    [ms],
  );
  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return { toast, show, hide };
}

/** Sits above the phone tab bar. Announced politely to screen readers. */
export function Toast({ toast, onClose }: { toast: ToastMsg | null; onClose: () => void }) {
  const { t } = useFmt();
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-4 md:bottom-8">
      {toast && (
        <div
          className={cx(
            "pointer-events-auto flex min-h-12 max-w-md animate-enter items-center gap-3 rounded-full py-1.5 ps-5 pe-1.5 text-sm shadow-pop",
            toast.ok ? "bg-ink text-white" : "border border-ink bg-white text-ink",
          )}
        >
          <p className="min-w-0 flex-1">{toast.text}</p>
          {toast.onUndo && (
            <button type="button" onClick={toast.onUndo} className="press min-h-11 shrink-0 rounded-full px-4 font-semibold underline-offset-4 hover:bg-white/15 hover:underline">
              {t("ask.undo")}
            </button>
          )}
          <button type="button" onClick={onClose} aria-label={t("ask.dismiss")} className={cx("press grid size-11 shrink-0 place-items-center rounded-full", toast.ok ? "hover:bg-white/15" : "hover:bg-fill")}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
