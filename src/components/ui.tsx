"use client";

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import Link from "next/link";
import { TriangleAlert, X } from "lucide-react";
import type { BookingStatus, DocStatus, PaymentState } from "@/lib/types";
import { useFmt } from "@/lib/use-fmt";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "ghost" | "danger";
export function Button({ variant = "primary", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-navy text-white hover:bg-navy-hover",
        variant === "secondary" && "border border-line bg-white text-ink hover:bg-surface",
        variant === "ghost" && "text-ink hover:bg-surface",
        // No warning colour in this design: a destructive action is solid black, behind a confirmation.
        variant === "danger" && "bg-ink text-white hover:bg-ink/85",
        className,
      )}
    />
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("rounded-xl border border-line bg-white", className)}>{children}</section>;
}

export function CardHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-5 py-3">
      <h2 className="font-display text-base font-semibold">{title}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

/** A headline number. With `href` the whole tile is a link to where that number comes from. */
export function Stat({ label, value, hint, emphasis, href }: { label: string; value: ReactNode; hint?: string; emphasis?: boolean; href?: string }) {
  const cls = cx("block min-w-0 rounded-xl border p-4 sm:p-5", emphasis ? "border-navy bg-navy text-white" : "border-line bg-white", href && "hover:border-navy-300");
  const body = (
    <>
      <p className={cx("text-sm", emphasis ? "text-navy-100" : "text-muted")}>{label}</p>
      <p className="num mt-2 font-display text-xl font-bold tracking-tight sm:text-2xl">{value}</p>
      {hint && <p className={cx("mt-1 text-xs", emphasis ? "text-navy-100" : "text-muted")}>{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  const { t } = useFmt();
  const map = {
    scheduled: "border-navy text-navy bg-white",
    completed: "border-navy bg-navy text-white",
    cancelled: "border-line bg-surface text-muted line-through",
  } as const;
  const [label, cls] = [t(`status.${status}`), map[status]];
  return <span className={cx("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium", cls)}>{label}</span>;
}

export function PayBadge({ state }: { state: PaymentState }) {
  const { t } = useFmt();
  const map = {
    paid: "bg-ink text-white border-ink",
    partial: "bg-navy-50 text-navy border-navy-100",
    unpaid: "bg-white text-ink border-ink border-dashed",
  } as const;
  const [label, cls] = [t(`pay.${state}`), map[state]];
  return <span className={cx("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium", cls)}>{label}</span>;
}

/** Expiry urgency without a warning colour: solid = expired, dashed = expiring soon. */
export function DocBadge({ status }: { status: DocStatus }) {
  const { t } = useFmt();
  const map = {
    expired: "bg-ink text-white border-ink",
    expiring: "bg-white text-ink border-ink border-dashed",
    valid: "bg-navy-50 text-navy border-navy-100",
  } as const;
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", map[status])}>
      {status !== "valid" && <TriangleAlert className="size-3" aria-hidden />}
      {t(`dst.${status}`)}
    </span>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

const inputCls =
  "min-h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-muted/70 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy-100";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputCls, props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(inputCls, "pe-8", props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputCls, "min-h-20 py-2", props.className)} />;
}

/** Accessible dialog: Escape closes, focus moves inside, backdrop click closes. */
export function Modal({
  open,
  onClose,
  title,
  children,
  side,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  side?: boolean;
  wide?: boolean;
}) {
  const { t } = useFmt();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      const box = ref.current;
      // With a dialog on top of a dialog (a confirmation), only the top one reacts.
      if (!box || [...document.querySelectorAll('[role="dialog"]')].at(-1) !== box) return;
      if (e.key === "Escape") closeRef.current();
      if (e.key !== "Tab") return;
      // Keep Tab inside the dialog.
      const items = [...box.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input:not(:disabled), select, textarea")];
      const first = items[0];
      const last = items.at(-1);
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    // The page behind must not scroll while a dialog is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          "flex max-h-[92vh] w-full flex-col overflow-hidden bg-white shadow-xl",
          side ? "rounded-t-2xl sm:ms-auto sm:h-full sm:max-h-none sm:max-w-md sm:rounded-none" : cx("rounded-t-2xl sm:rounded-2xl", wide ? "sm:max-w-2xl" : "sm:max-w-lg"),
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="-me-2 grid size-11 place-items-center rounded-lg hover:bg-surface">
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

/** "Are you sure?" for anything that can't be undone. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  text,
  confirmLabel,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  text: string;
  confirmLabel: string;
}) {
  const { t } = useFmt();
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm">{text}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted">{text}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** A segmented control: pick one of a few options. */
export function Tabs<T extends string>({
  value,
  onChange,
  options,
  labelledBy,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  labelledBy?: string;
}) {
  return (
    <div role="group" aria-labelledby={labelledBy} className="inline-flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1">
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "min-h-9 rounded-md px-3 text-sm font-medium",
            value === o.value ? "bg-white text-navy shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export { cx };
