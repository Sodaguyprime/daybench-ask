"use client";

// S10: what a customer sees on a shared booking link. Pick a service, a day and a time,
// leave a name and phone, done. English only for now (D13); it has no store, so no Settings.
import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, Loader2 } from "lucide-react";
import type { DaySlots, PublicService } from "@/lib/booking-link";
import { parseDate } from "@/lib/format";
import { Button, Field, Input, Textarea, cx } from "./ui";

type Page = { businessName: string; brandColor: string; services: (PublicService & { days: DaySlots[] })[] };
type Done = { service: string; date: string; startHour: number };

const LOCALE = "en-US";
const dayLabel = (iso: string, opts: Intl.DateTimeFormatOptions) => parseDate(iso).toLocaleDateString(LOCALE, opts);
const timeLabel = (hour: number) =>
  new Date(2000, 0, 1, Math.floor(hour), Math.round((hour % 1) * 60)).toLocaleTimeString(LOCALE, { hour: "numeric", minute: "2-digit" });
const hoursLabel = (h: number) => `${h} hr${h === 1 ? "" : "s"}`;

/** A row of pill buttons where one can be picked. */
function Choice({ on, disabled, onClick, children, className }: { on: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "press flex min-h-11 flex-col items-center justify-center rounded-control px-4 py-2 text-sm font-medium",
        on ? "bg-brand text-white" : "bg-white text-ink hover:bg-fill",
        disabled && "cursor-not-allowed bg-white/50 text-muted hover:bg-white/50",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function BookingPage({ token }: { token: string }) {
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [start, setStart] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", notes: "" });
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/book/${encodeURIComponent(token)}`, { cache: "no-store" }).catch(() => null);
    if (!res) return setError("We couldn't reach the booking page. Check your connection and try again.");
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return setError(res.status === 404 ? "This booking link isn't active. Ask the business for a new one." : body.error);
    setPage(body as Page);
    setServiceId((id) => id ?? (body as Page).services[0]?.id ?? null);
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads once on mount
    load();
  }, [load]);

  // The business's colour drives the primary buttons, as in the dashboard.
  useEffect(() => {
    if (page) document.documentElement.style.setProperty("--brand", page.brandColor);
  }, [page]);

  const service = page?.services.find((s) => s.id === serviceId) ?? null;
  const days = service?.days ?? [];
  const day = days.find((d) => d.date === date) ?? null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service || !date || start === null) return;
    setSending(true);
    setNotice(null);
    const res = await fetch(`/api/book/${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId: service.id, date, startHour: start, ...form }),
    }).catch(() => null);
    setSending(false);
    if (res?.status === 201) return setDone({ service: service.name, date, startHour: start });
    const body = await res?.json().catch(() => ({}));
    setNotice(body?.error ?? "Something went wrong. Please try again.");
    if (res?.status === 409) {
      setStart(null);
      load();
    }
  };

  return (
    <main className="min-h-screen bg-page px-4 py-8 sm:py-14">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        {error ? (
          <section className="animate-rise rounded-card bg-white p-6 shadow-soft sm:p-8">
            <h1 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em]">
              Booking <em>unavailable</em>
            </h1>
            <p className="mt-2 text-base text-muted">{error}</p>
          </section>
        ) : !page ? (
          <div className="grid min-h-60 place-items-center text-muted" aria-busy="true">
            <Loader2 className="size-6 animate-spin" aria-label="Loading" />
          </div>
        ) : done ? (
          <section className="animate-rise rounded-panel bg-money p-6 sm:p-10" aria-live="polite">
            <CalendarCheck className="size-6" aria-hidden />
            <h1 className="mt-4 font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] md:text-4xl">
              You&apos;re <em>booked</em>
            </h1>
            <p className="mt-2 text-base">
              {done.service} with {page.businessName} on {dayLabel(done.date, { weekday: "long", month: "long", day: "numeric" })} at {timeLabel(done.startHour)}.
              They&apos;ll contact you on the number you gave if anything changes.
            </p>
            <Button
              variant="secondary"
              className="mt-6"
              onClick={() => {
                setDone(null);
                setStart(null);
                setDate(null);
                load();
              }}
            >
              Book another visit
            </Button>
          </section>
        ) : (
          <>
            <header>
              <p className="text-[13px] font-medium uppercase tracking-[0.02em] text-muted">{page.businessName}</p>
              <h1 className="mt-1 font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] md:text-4xl">
                Book a <em>visit</em>
              </h1>
            </header>

            <section aria-labelledby="pick-service" className="animate-rise rounded-panel bg-sched p-4 sm:p-8">
              <h2 id="pick-service" className="text-sm font-medium">
                1. What do you need?
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {page.services.map((s) => (
                  <Choice
                    key={s.id}
                    on={s.id === serviceId}
                    onClick={() => {
                      setServiceId(s.id);
                      setStart(null);
                    }}
                  >
                    <span>{s.name}</span>
                    <span className={cx("text-xs font-normal", s.id === serviceId ? "text-white/80" : "text-ink-soft")}>{hoursLabel(s.hours)}</span>
                  </Choice>
                ))}
              </div>

              <h2 className="mt-6 text-sm font-medium">2. Pick a day</h2>
              {days.length === 0 ? (
                <p className="mt-3 text-sm">No days are open in the next two weeks.</p>
              ) : (
                <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {days.map((d) => (
                    <Choice
                      key={d.date}
                      on={d.date === date}
                      disabled={d.full}
                      onClick={() => {
                        setDate(d.date);
                        setStart(null);
                      }}
                      className="px-2"
                    >
                      <span className="text-xs font-normal">{dayLabel(d.date, { weekday: "short" })}</span>
                      <span className="num whitespace-nowrap">{dayLabel(d.date, { month: "short", day: "numeric" })}</span>
                      {d.full && <span className="text-xs font-normal">Full</span>}
                    </Choice>
                  ))}
                </div>
              )}
              {days.length > 0 && days.every((d) => d.full) && <p className="mt-3 text-sm">Fully booked for the next two weeks. Please check back soon.</p>}

              {day && !day.full && (
                <>
                  <h2 className="mt-6 text-sm font-medium">3. Pick a time</h2>
                  <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {day.starts.map((h) => (
                      <Choice key={h} on={h === start} onClick={() => setStart(h)}>
                        <span className="num">{timeLabel(h)}</span>
                      </Choice>
                    ))}
                  </div>
                </>
              )}
            </section>

            {service && date && start !== null && (
              <form onSubmit={submit} className="animate-rise flex flex-col gap-4 rounded-card bg-white p-4 shadow-soft sm:p-6">
                <p className="text-sm text-muted">
                  {service.name}, {dayLabel(date, { weekday: "long", month: "short", day: "numeric" })} at {timeLabel(start)}
                </p>
                <Field label="Your name">
                  {(id) => <Input id={id} required maxLength={80} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
                </Field>
                <Field label="Phone" hint="So they can confirm or reach you on the day.">
                  {(id) => (
                    <Input id={id} required type="tel" minLength={5} maxLength={30} autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  )}
                </Field>
                <Field label="Anything they should know? (optional)">
                  {(id) => <Textarea id={id} maxLength={300} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />}
                </Field>
                {notice && (
                  <p role="alert" className="rounded-control border border-ink px-3 py-2 text-sm">
                    {notice}
                  </p>
                )}
                <Button type="submit" disabled={sending} className="self-start">
                  {sending && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  Book {timeLabel(start)}
                </Button>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
}
