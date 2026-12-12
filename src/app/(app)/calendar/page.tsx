"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { addDays, initials, parseDate, startOfWeek, today } from "@/lib/format";
import { useFmt } from "@/lib/use-fmt";
import { layoutDay } from "@/lib/scheduling";
import { BookingDetail, NewBookingModal } from "@/components/booking-forms";
import { Button, PageHeader, Select, cx } from "@/components/ui";

const HOUR_PX = 56;
const HATCH = "bg-[repeating-linear-gradient(45deg,#f1f2f4_0_6px,#fff_6px_12px)]";

export default function CalendarPage() {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const now = today();
  // ?day=YYYY-MM-DD opens the calendar on that day (used by Home).
  const wanted = useSearchParams().get("day");
  const initial = wanted && /^\d{4}-\d{2}-\d{2}$/.test(wanted) ? wanted : now;
  const [weekStart, setWeekStart] = useState(startOfWeek(initial));
  const [selected, setSelected] = useState(initial); // single-day view on phones
  const [slot, setSlot] = useState<{ date: string; hour: number } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [who, setWho] = useState(""); // "" = everyone
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Show the working day with an hour either side, stretched to fit any booking outside it.
  const inWeek = store.bookings.filter((b) => b.status !== "cancelled" && b.date >= days[0] && b.date <= days[6]);
  const FIRST = Math.max(0, Math.floor(Math.min(store.settings.dayStart, ...inWeek.map((b) => b.startHour))) - 1);
  const LAST = Math.min(24, Math.ceil(Math.max(store.settings.dayEnd, ...inWeek.map((b) => b.startHour + b.hours))) + 1);
  const HOURS = Array.from({ length: LAST - FIRST }, (_, i) => FIRST + i);

  const weekly = (d: string) => !store.settings.workingDays[parseDate(d).getDay()];
  const isOff = (d: string) => store.settings.daysOff.includes(d) || weekly(d);

  function go(weeks: number) {
    const ws = addDays(weekStart, weeks * 7);
    setWeekStart(ws);
    setSelected(ws);
  }

  return (
    <>
      <PageHeader
        title={t("nav.calendar")}
        subtitle={t("cal.subtitle")}
        action={
          <Button onClick={() => setSlot({ date: selected, hour: Math.max(9, store.settings.dayStart) })}>
            <Plus className="size-4" aria-hidden /> {t("common.newBooking")}
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => go(-1)} aria-label={t("common.prevWeek")} className="px-3">
          <ChevronLeft className="size-4 rtl:rotate-180" />
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setWeekStart(startOfWeek(now));
            setSelected(now);
          }}
        >
          {t("common.today")}
        </Button>
        <Button variant="secondary" onClick={() => go(1)} aria-label={t("common.nextWeek")} className="px-3">
          <ChevronRight className="size-4 rtl:rotate-180" />
        </Button>
        <p className="ms-2 font-display font-semibold">
          {f.date(days[0], { day: "numeric", month: "short" })} – {f.date(days[6], { day: "numeric", month: "short", year: "numeric" })}
        </p>
        {store.employees.length > 0 && (
          <Select aria-label={t("cal.showFor")} value={who} onChange={(e) => setWho(e.target.value)} className="max-w-56">
            <option value="">{t("cal.everyone")}</option>
            {store.employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </Select>
        )}
        <div className="ms-auto flex items-center gap-4 text-xs text-muted">
          <Legend className="bg-navy" label={t("cal.booked")} />
          <Legend className="border border-navy bg-white" label={t("cal.done")} />
          <Legend className={cx(HATCH, "border border-line")} label={t("cal.dayOff")} />
        </div>
      </div>

      {/* Phone: pick one day */}
      <div className="mb-3 grid grid-cols-7 gap-1 md:hidden">
        {days.map((d) => (
          <button
            type="button"
            key={d}
            onClick={() => setSelected(d)}
            aria-pressed={d === selected}
            className={cx(
              "flex min-h-14 flex-col items-center justify-center rounded-lg text-xs",
              d === selected ? "bg-navy text-white" : "border border-line bg-white",
              isOff(d) && d !== selected && "text-muted",
            )}
          >
            <span>{f.date(d, { weekday: "narrow" })}</span>
            <span className="num text-base font-semibold">{f.n(parseDate(d).getDate())}</span>
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <div className="flex">
          {/* Hour labels */}
          <div className="w-16 shrink-0 border-e border-line">
            <div className="h-16 border-b border-line" />
            {HOURS.map((h) => (
              <div key={h} className="num relative text-end text-[11px] text-muted" style={{ height: HOUR_PX }}>
                <span className="absolute -top-2 end-2 whitespace-nowrap">{f.time(h)}</span>
              </div>
            ))}
          </div>

          {days.map((d) => {
            const off = isOff(d);
            const list = store.bookings.filter(
              (b) => b.date === d && b.status !== "cancelled" && (!who || b.employeeIds.length === 0 || b.employeeIds.includes(who)),
            );
            const lanes = layoutDay(list);
            // An empty day off needs no room: give it a narrow column so working days get wider.
            const slim = off && list.length === 0;
            return (
              <div
                key={d}
                className={cx("min-w-0 border-e border-line last:border-e-0", slim ? "flex-1 md:flex-[0.5]" : "flex-1", d !== selected && "hidden md:block")}
              >
                <button
                  onClick={() => !weekly(d) && store.toggleDayOff(d)}
                  disabled={weekly(d)}
                  title={weekly(d) ? t("cal.weeklyOff") : off ? t("cal.makeWorking") : t("cal.markOff")}
                  className={cx("flex h-16 w-full flex-col items-center justify-center border-b border-line", !weekly(d) && "hover:bg-surface", d === now && "text-navy")}
                >
                  <span className="text-xs tracking-wide text-muted uppercase">{f.date(d, { weekday: "short" })}</span>
                  <span className={cx("num grid size-8 place-items-center rounded-full font-display font-semibold", d === now && "bg-navy text-white")}>
                    {f.n(parseDate(d).getDate())}
                  </span>
                </button>
                <div className={cx("relative", off && HATCH)} style={{ height: HOURS.length * HOUR_PX }}>
                  {HOURS.map((h) => {
                    const outside = h < store.settings.dayStart || h >= store.settings.dayEnd;
                    return (
                      <button
                        key={h}
                        aria-label={t("cal.bookAt", { date: f.date(d), time: f.time(h) })}
                        onClick={() => setSlot({ date: d, hour: h })}
                        className={cx("block w-full border-b border-line/70 hover:bg-navy-50", outside && !off && "bg-surface")}
                        style={{ height: HOUR_PX }}
                      />
                    );
                  })}
                  {off && list.length === 0 && (
                    <p className="pointer-events-none absolute inset-x-0 top-4 text-center text-xs font-medium text-muted">{t("cal.dayOff")}</p>
                  )}
                  {list.map((b) => {
                    const c = store.customer(b.customerId);
                    const done = b.status === "completed";
                    const { lane, lanes: n } = lanes.get(b.id)!;
                    const crew = b.employeeIds.map((id) => store.employee(id)?.name).filter((x): x is string => !!x);
                    // Three or more side by side: a card is too narrow for time and area, so it shows the first name only.
                    const compact = n >= 3;
                    const when = f.timeRange(b.startHour, b.hours);
                    return (
                      <button
                        key={b.id}
                        onClick={() => setOpenId(b.id)}
                        aria-label={[c?.name, when, c?.area, crew.join(t("common.listComma"))].filter(Boolean).join(", ")}
                        title={[c?.name, when, crew.join(t("common.listComma"))].filter(Boolean).join("\n")}
                        className={cx(
                          // Lines never shrink: a short job clips at the bottom instead of drawing lines over each other.
                          "absolute flex flex-col justify-start overflow-hidden rounded-md py-1 text-start text-xs shadow-sm *:shrink-0",
                          compact ? "px-1" : "px-2",
                          done ? "border border-navy bg-white text-navy" : "bg-navy text-white hover:bg-navy-hover",
                        )}
                        style={{
                          top: (b.startHour - FIRST) * HOUR_PX + 2,
                          height: b.hours * HOUR_PX - 4,
                          insetInlineStart: `calc(${(lane / n) * 100}% + 2px)`,
                          width: `calc(${100 / n}% - 4px)`,
                        }}
                      >
                        <span className="block truncate font-semibold" aria-hidden>
                          {compact ? c?.name.split(" ")[0] : c?.name}
                        </span>
                        {!compact && (
                          <>
                            <span className="num block truncate opacity-80" aria-hidden>
                              {when}
                            </span>
                            <span className="block truncate opacity-80" aria-hidden>
                              {c?.area}
                            </span>
                          </>
                        )}
                        {crew.length > 0 && (
                          <span className="mt-auto flex flex-wrap gap-0.5 pt-1" aria-hidden>
                            {crew.map((name) => (
                              <span
                                key={name}
                                className={cx(
                                  "grid size-5 place-items-center rounded-full text-[9px] font-bold",
                                  done ? "bg-navy-50 text-navy" : "bg-white/20 text-white",
                                )}
                              >
                                {initials(name)}
                              </span>
                            ))}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <NewBookingModal open={!!slot} onClose={() => setSlot(null)} date={slot?.date} startHour={slot?.hour} />
      <BookingDetail bookingId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cx("size-3 rounded-sm", className)} aria-hidden /> {label}
    </span>
  );
}
