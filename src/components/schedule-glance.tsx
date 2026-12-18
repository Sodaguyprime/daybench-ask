"use client";

import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";
import { useStore } from "@/lib/store";
import { addDays, parseDate, startOfWeek, today } from "@/lib/format";
import { useFmt } from "@/lib/use-fmt";
import { Card, cx } from "./ui";

/**
 * A calm look at the schedule: the one next job, plus a single row for the
 * week with dots for how busy each day is. Details live in the Calendar.
 */
export function ScheduleGlance({ onOpen, flat }: { onOpen: (id: string) => void; flat?: boolean }) {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const now = today();
  const d = new Date();
  const hourNow = d.getHours() + d.getMinutes() / 60;

  const next = store.bookings
    .filter((b) => b.status === "scheduled" && (b.date > now || (b.date === now && b.startHour + b.hours > hourNow)))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startHour - b.startHour)[0];
  const inProgress = next && next.date === now && next.startHour <= hourNow;
  const c = next && store.customer(next.customerId);

  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(now), i));
  const count = (day: string) => store.bookings.filter((b) => b.date === day && b.status !== "cancelled").length;
  const isOff = (day: string) => store.settings.daysOff.includes(day) || !store.settings.workingDays[parseDate(day).getDay()];

  return (
    <Card flat={flat} className="grid md:grid-cols-[minmax(0,1fr)_auto]">
      {next && c ? (
        <button onClick={() => onOpen(next.id)} className="flex items-center gap-4 rounded-t-card p-5 text-start transition-colors hover:bg-fill sm:p-6 md:rounded-e-none md:rounded-s-card">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted">
              {t("home.nextJob")} ·{" "}
              <span className={cx("font-medium", inProgress ? "text-navy" : "text-ink")}>
                {inProgress ? t("home.now") : next.date === now ? t("common.today") : f.date(next.date)}, {f.time(next.startHour)}
              </span>
            </p>
            <p className="mt-1 truncate font-display text-2xl leading-tight">{c.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              {[c.area, store.service(next.serviceId)?.name].filter(Boolean).join(" · ")}
            </p>
          </div>
          <ChevronRight className="size-5 shrink-0 text-muted rtl:rotate-180" aria-hidden />
        </button>
      ) : (
        <div className="p-5 sm:p-6">
          <p className="font-medium">{t("home.noNext")}</p>
          <p className="text-sm text-muted">{t("home.noNextText")}</p>
        </div>
      )}

      <nav aria-label={t("period.week")} className="flex items-center gap-1 border-t border-line p-3 md:border-t-0 md:border-s">
        {week.map((day) => {
          const n = count(day);
          const isToday = day === now;
          return (
            <Link
              key={day}
              href={`/app/calendar?day=${day}`}
              aria-label={t("home.dayJobs", { date: f.date(day), n })}
              className={cx(
                "flex min-h-16 flex-1 flex-col items-center justify-center gap-1 rounded-control px-2 md:w-12 md:flex-none",
                isToday ? "bg-brand text-white" : "hover:bg-fill",
                !isToday && isOff(day) && "text-muted",
              )}
            >
              <span className="text-xs">{f.date(day, { weekday: "narrow" })}</span>
              <span className="num text-sm font-semibold">{f.n(parseDate(day).getDate())}</span>
              <span className="flex h-1.5 gap-0.5" aria-hidden>
                {Array.from({ length: Math.min(n, 3) }, (_, i) => (
                  <span key={i} className={cx("size-1.5 rounded-full", isToday ? "bg-white" : "bg-ink")} />
                ))}
              </span>
            </Link>
          );
        })}
      </nav>
    </Card>
  );
}
