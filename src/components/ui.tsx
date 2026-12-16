"use client";

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowLeft, TriangleAlert, X } from "lucide-react";
import type { BookingStatus, DocStatus, PaymentState } from "@/lib/types";
import { useFmt } from "@/lib/use-fmt";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "ghost" | "danger";
export function Button({ variant = "primary", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={cx(
        "press inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-brand text-white hover:bg-brand-hover",
        variant === "secondary" && "bg-white text-ink shadow-soft hover:bg-fill",
        variant === "ghost" && "rounded-control text-ink hover:bg-fill",
        // No warning colour in this design: a destructive action is solid ink, behind a confirmation.
        variant === "danger" && "bg-ink text-white hover:bg-ink/85",
        className,
      )}
    />
  );
}

/** A white card. On the page it floats on a soft shadow; `flat` drops it for cards on a pastel panel (BRAND.md: shadow or border, never both). */
export function Card({ children, className, flat }: { children: ReactNode; className?: string; flat?: boolean }) {
  return <section className={cx("rounded-card bg-white", !flat && "shadow-soft", className)}>{children}</section>;
}

export function CardHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
      <h2 className="text-base font-medium">{title}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-base text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

/** A headline number. With `href` the whole tile is a link to where that number comes from. */
export function Stat({ label, value, hint, emphasis, href }: { label: string; value: ReactNode; hint?: string; emphasis?: boolean; href?: string }) {
  const cls = cx("block min-w-0 rounded-card p-4 shadow-soft sm:p-6", emphasis ? "bg-brand text-white" : "bg-white", href && "transition-shadow hover:shadow-pop");
  const body = (
    <>
      <p className={cx("text-sm", emphasis ? "text-white/80" : "text-muted")}>{label}</p>
      <p className="num mt-2 text-xl font-semibold sm:text-2xl">{value}</p>
      {hint && <p className={cx("mt-1 text-xs", emphasis ? "text-white/80" : "text-muted")}>{hint}</p>}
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
    expired: "bg-alert text-ink border-alert-deep",
    expiring: "bg-docs-tint text-ink border-docs-deep border-dashed",
    valid: "bg-money-tint text-ink border-money-deep",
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
  "min-h-11 w-full rounded-control border border-line-strong bg-white px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none focus:ring-2 focus:ring-brand-100";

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
  // Portalled to <body>: the page wrapper's entrance animation makes a stacking context, and inside it
  // even z-50 painted under the floating tab bar and top bar, hiding a sheet's buttons on phones.
  return createPortal(
    <div className="fixed inset-0 z-50 flex animate-fade items-end justify-center bg-scrim sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          // dvh, not vh: on phones vh includes the browser toolbar, which would hide the sheet's last row.
          "flex max-h-[calc(100dvh-env(safe-area-inset-top)-0.5rem)] w-full animate-sheet flex-col overflow-hidden bg-white shadow-pop sm:max-h-[92dvh]",
          side ? "rounded-t-card sm:m-3 sm:ms-auto sm:h-[calc(100%-1.5rem)] sm:max-h-none sm:max-w-md sm:rounded-card" : cx("rounded-t-card sm:rounded-card", wide ? "sm:max-w-2xl" : "sm:max-w-lg"),
        )}
      >
        <div className="flex items-center gap-1 border-b border-line py-3 ps-2 pe-4 sm:justify-between sm:py-4 sm:ps-6">
          {/* Phones: a back arrow at the start, where people look for it on a full-height sheet. */}
          <button type="button" onClick={onClose} aria-label={t("common.back")} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-fill sm:hidden">
            <ArrowLeft className="size-5 rtl:-scale-x-100" aria-hidden />
          </button>
          <h2 className="min-w-0 font-display text-2xl leading-tight">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="-me-2 hidden size-11 shrink-0 place-items-center rounded-full hover:bg-fill sm:grid">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {/* Bottom padding clears the iPhone home indicator so the last buttons stay tappable. */}
        <div className="overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">{children}</div>
      </div>
    </div>,
    document.body,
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

const TAB_COLS: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" };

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
    // Card corners, not a full pill: when the options wrap onto a second row a pill-shaped track
    // cuts through the end options' highlight. 24px track + 4px padding keeps the 22px pills concentric.
    // Phones get an even grid (two per row past three options), so nothing wraps unevenly.
    <div
      role="group"
      aria-labelledby={labelledBy}
      className={cx("grid w-full gap-1 rounded-card bg-fill p-1 sm:inline-flex sm:w-auto sm:flex-wrap", options.length >= 4 ? "grid-cols-2" : TAB_COLS[options.length])}
    >
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "press min-h-11 min-w-0 rounded-full px-4 text-sm font-medium",
            value === o.value ? "bg-white text-ink shadow-sm dark:bg-line-strong" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export { cx };
