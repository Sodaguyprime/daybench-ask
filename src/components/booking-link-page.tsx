"use client";

// S10: what a customer sees on a shared booking link. Pick a service, a day and a time,
// leave a name and phone, done. It speaks the owner's app language, which the owner's
// browser publishes with the link (D37); English until the page knows it, or for older links.
import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarCheck, Languages, Loader2, Moon, Sun } from "lucide-react";
import type { DaySlots, PublicService } from "@/lib/booking-link";
import { parseDate } from "@/lib/format";
import { localeFor, translate, type Lang, type TKey } from "@/lib/i18n";
import { DEFAULT_BRAND_COLOR } from "@/lib/color";
import { applyBrand } from "@/lib/theme";
import { useTheme } from "@/lib/use-theme";
import { Button, Field, Input, Textarea, cx } from "./ui";
// S12 · the customer ask box
import { BookingAsk, type Pick } from "./booking-ask";

type Page = { businessName: string; brandColor: string; lang?: Lang; services: (PublicService & { days: DaySlots[] })[] };
type Done = { service: string; date: string; startHour: number };

/** The server's refusal codes, as this page's own strings. */
const ERRORS: Record<string, TKey> = {
  inactive: "bpg.inactive",
  details: "bpg.err.details",
  tooMany: "bpg.err.tooMany",
  taken: "bpg.err.taken",
  paused: "bpg.err.paused",
  unavailable: "bpg.err.unavailable",
};
const errorKey = (body: unknown): TKey => {
  const code = body && typeof body === "object" && "code" in body ? String(body.code) : "";
  return ERRORS[code] ?? "bpg.wrong";
};

/** Strings, dates and times in one language. English is the page's own default (en-US, as the demo's dollar business). */
function labels(lang: Lang) {
  const locale = lang === "en" ? "en-US" : localeFor(lang);
  return {
    t: (key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars, locale),
    dayLabel: (iso: string, opts: Intl.DateTimeFormatOptions) => parseDate(iso).toLocaleDateString(locale, opts),
    timeLabel: (hour: number) =>
      new Date(2000, 0, 1, Math.floor(hour), Math.round((hour % 1) * 60)).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" }),
  };
}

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

const TOGGLE = "press inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-white text-ink shadow-soft hover:bg-fill";

/** One tap flips the page to the other theme. Shows the theme it switches to. */
function ThemeToggle({ theme, label, onFlip }: { theme: "light" | "dark"; label: string; onFlip: () => void }) {
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <button type="button" onClick={onFlip} aria-label={label} title={label} className={TOGGLE}>
      <Icon className="size-5" strokeWidth={1.5} aria-hidden />
    </button>
  );
}

// Each language's own name, as in Settings.
const LANG_NAME: Record<Lang, string> = { en: "English", ar: "العربية" };

/** Switches the page to the other language. Names the language it switches to, in that language. */
function LangToggle({ lang, label, onFlip }: { lang: Lang; label: string; onFlip: () => void }) {
  const next: Lang = lang === "ar" ? "en" : "ar";
  return (
    <button type="button" onClick={onFlip} title={label} className={cx(TOGGLE, "px-4 text-sm font-medium")}>
      <Languages className="size-4" strokeWidth={1.5} aria-hidden />
      <span lang={next}>{LANG_NAME[next]}</span>
    </button>
  );
}

export function BookingPage({ token }: { token: string }) {
  // Follows the visitor's device theme until they pick one with the toggle, like the dashboard.
  const { theme, setPref } = useTheme();
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<TKey | null>(null);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [start, setStart] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", notes: "" });
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<TKey | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  // S12: a time picked from the ask box scrolls to the form once it shows.
  const formRef = useRef<HTMLFormElement>(null);
  const [picked, setPicked] = useState(0);

  const load = useCallback(async () => {
    const res = await fetch(`/api/book/${encodeURIComponent(token)}`, { cache: "no-store" }).catch(() => null);
    if (!res) return setError("bpg.noReach");
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return setError(res.status === 404 ? "bpg.inactive" : errorKey(body));
    setPage(body as Page);
    setServiceId((id) => id ?? (body as Page).services[0]?.id ?? null);
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads once on mount
    load();
  }, [load]);

  // The business's colour drives the primary buttons, as in the dashboard.
  useEffect(() => {
    if (page) applyBrand(page.brandColor, DEFAULT_BRAND_COLOR);
  }, [page]);

  // The visitor can switch language; until they do, the page speaks the owner's.
  const [langPick, setLangPick] = useState<Lang | null>(null);
  const lang: Lang = langPick ?? page?.lang ?? "en";
  const { t, dayLabel, timeLabel } = labels(lang);
  // The page reads right to left in Arabic, like the dashboard.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const service = page?.services.find((s) => s.id === serviceId) ?? null;

  const pick = (p: Pick) => {
    setServiceId(p.serviceId);
    setDate(p.date);
    setStart(p.startHour);
    setNotice(null);
    setPicked((n) => n + 1);
  };
  useEffect(() => {
    if (picked) formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [picked]);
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
    setNotice(errorKey(body));
    if (res?.status === 409) {
      setStart(null);
      load();
    }
  };

  return (
    <main className="min-h-screen bg-page px-4 py-8 sm:py-14">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        {/* Language and light / dark toggles at the top end, on every state of the page. */}
        <div className="-mb-4 -mt-4 flex justify-end gap-2 sm:-mt-8">
          <LangToggle lang={lang} label={t("st.language")} onFlip={() => setLangPick(lang === "ar" ? "en" : "ar")} />
          <ThemeToggle theme={theme} label={t(theme === "dark" ? "theme.toLight" : "theme.toDark")} onFlip={() => setPref(theme === "dark" ? "light" : "dark")} />
        </div>
        {error ? (
          <section className="animate-rise rounded-card bg-white p-6 shadow-soft sm:p-8">
            <h1 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em]">
              {t("bpg.unavailable1")} <em>{t("bpg.unavailable2")}</em>
            </h1>
            <p className="mt-2 text-base text-muted">{t(error)}</p>
          </section>
        ) : !page ? (
          <div className="grid min-h-60 place-items-center text-muted" aria-busy="true">
            <Loader2 className="size-6 animate-spin" aria-label={t("bpg.loading")} />
          </div>
        ) : done ? (
          <section className="animate-rise rounded-panel bg-money p-6 sm:p-10" aria-live="polite">
            <CalendarCheck className="size-6" aria-hidden />
            <h1 className="mt-4 font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] md:text-4xl">
              {t("bpg.booked1")} <em>{t("bpg.booked2")}</em>
            </h1>
            <p className="mt-2 text-base">
              {t("bpg.doneText", {
                service: done.service,
                business: page.businessName,
                date: dayLabel(done.date, { weekday: "long", month: "long", day: "numeric" }),
                time: timeLabel(done.startHour),
              })}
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
              {t("bpg.another")}
            </Button>
          </section>
        ) : (
          <>
            <header>
              <p className="text-[13px] font-medium uppercase tracking-[0.02em] text-muted">{page.businessName}</p>
              <h1 className="mt-1 font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] md:text-4xl">
                {t("bpg.title1")} <em>{t("bpg.title2")}</em>
              </h1>
            </header>

            {/* S12 · the customer ask box */}
            <BookingAsk token={token} page={page} labels={{ t, dayLabel, timeLabel }} onPick={pick} />

            <section aria-labelledby="pick-service" className="animate-rise rounded-panel bg-sched p-4 sm:p-8">
              <h2 id="pick-service" className="text-sm font-medium">
                {t("bpg.step1")}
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
                    <span className={cx("text-xs font-normal", s.id === serviceId ? "text-white/80" : "text-ink-soft")}>{t("bpg.hours", { n: s.hours })}</span>
                  </Choice>
                ))}
              </div>

              <h2 className="mt-6 text-sm font-medium">{t("bpg.step2")}</h2>
              {days.length === 0 ? (
                <p className="mt-3 text-sm">{t("bpg.noDays")}</p>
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
                      {d.full && <span className="text-xs font-normal">{t("bpg.full")}</span>}
                    </Choice>
                  ))}
                </div>
              )}
              {days.length > 0 && days.every((d) => d.full) && <p className="mt-3 text-sm">{t("bpg.allFull")}</p>}

              {day && !day.full && (
                <>
                  <h2 className="mt-6 text-sm font-medium">{t("bpg.step3")}</h2>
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
              <form ref={formRef} onSubmit={submit} className="animate-rise flex flex-col gap-4 rounded-card bg-white p-4 shadow-soft sm:p-6">
                <p className="text-sm text-muted">
                  {t("bpg.summary", { service: service.name, date: dayLabel(date, { weekday: "long", month: "short", day: "numeric" }), time: timeLabel(start) })}
                </p>
                <Field label={t("bpg.name")}>
                  {(id) => <Input id={id} required maxLength={80} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
                </Field>
                <Field label={t("bpg.phone")} hint={t("bpg.phoneHint")}>
                  {(id) => (
                    <Input id={id} required type="tel" minLength={5} maxLength={30} autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  )}
                </Field>
                <Field label={t("bpg.notes")}>
                  {(id) => <Textarea id={id} maxLength={300} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />}
                </Field>
                {notice && (
                  <p role="alert" className="rounded-control border border-ink px-3 py-2 text-sm">
                    {t(notice)}
                  </p>
                )}
                <Button type="submit" disabled={sending} className="self-start">
                  {sending && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  {t("bpg.book", { time: timeLabel(start) })}
                </Button>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
}
