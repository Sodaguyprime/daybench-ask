"use client";

import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { useState } from "react";
import { z } from "zod/v4";
import { today } from "@/lib/format";
import { useStore, type Store } from "@/lib/store";
import { staffTone } from "@/lib/color";
import { useFmt, type Fmt } from "@/lib/use-fmt";
import type { Booking } from "@/lib/types";
import { resolveAlias } from "@/openui/context";
import { closedReason, dayJobs, findJob, freeWindows, weekCounts, type Closed, type Window } from "./queries";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

/** A staff member's soft tint and ring (BRAND.md staff colours), for their jobs and free windows. */
const toneOf = (store: Store, employeeId: string) => {
  const t = staffTone(employeeId, store.employees);
  return cx(t.tint, t.ring);
};
const CARD = "rounded-xl border border-line bg-white";
const PRIMARY = "min-h-11 rounded-lg bg-navy px-4 text-sm font-medium text-white hover:bg-navy-hover";
const SECONDARY = "min-h-11 rounded-lg border border-line bg-white px-4 text-sm font-medium hover:bg-fill";
const INPUT = "min-h-11 rounded-lg border border-line bg-white px-3 text-sm";

const staffProp = z.array(z.string()).optional();

/** Half-hour start times within opening hours, for the pickers. */
const halfHours = (from: number, to: number) => Array.from({ length: Math.max(0, (to - from) * 2) }, (_, i) => from + i / 2);

function Problem({ text }: { text: string }) {
  return <p className={cx(CARD, "p-5 text-muted")}>{text}</p>;
}

function closedText(closed: Exclude<Closed, null>) {
  return closed === "dayOff" ? "The business is closed that day." : "That isn't a working day.";
}

function jobLine(store: Store, b: Booking) {
  return `${store.customer(b.customerId)?.name ?? "—"} · ${store.service(b.serviceId)?.name ?? "—"}`;
}

export const DayTimeline = defineComponent({
  name: "DayTimeline",
  description:
    "One day's jobs (YYYY-MM-DD), grouped by staff member, computed live. staff: optional staff aliases (s1, s4) to show only those people; leave out for everyone.",
  props: z.object({ date: z.string(), staff: staffProp }),
  component: function DayTimelineView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const rows = dayJobs(store, props.date, props.staff);
    if (!rows) return <Problem text="Couldn't read that day or those staff." />;
    const closed = closedReason(store, props.date);
    return (
      <section className={CARD} aria-label={fmt.date(props.date, { weekday: "long", day: "numeric", month: "long" })}>
        <p className="border-b border-line px-4 py-3 font-medium">
          {fmt.date(props.date, { weekday: "long", day: "numeric", month: "long" })}
          {closed && <span className="ms-2 text-sm font-normal text-muted">{closedText(closed)}</span>}
        </p>
        <ul className="divide-y divide-line">
          {rows.map(({ employee, jobs }) => (
            <li key={employee.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:gap-4">
              <p className="w-32 shrink-0 font-medium">{employee.name}</p>
              {jobs.length === 0 ? (
                <p className="text-sm text-muted">No jobs</p>
              ) : (
                <ul className="flex min-w-0 flex-1 flex-col gap-2">
                  {jobs.map((b) => (
                    <li key={b.id} className={cx("rounded-block px-3 py-2 text-sm ring-1 ring-inset", toneOf(store, employee.id))}>
                      <p className="num font-medium">{fmt.timeRange(b.startHour, b.hours)}</p>
                      <p className="truncate">
                        {jobLine(store, b)}
                        {b.status === "completed" && <span className="ms-2 text-muted">Done</span>}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </section>
    );
  },
});

/** The inline form behind an Assign button when the question didn't name the customer or service. */
function AssignForm(props: { employeeId: string; date: string; window: Window; serviceId: string | null; customerId: string | null; onDone: () => void }) {
  const store = useStore();
  const fmt = useFmt();
  const trigger = useTriggerAction();
  const [customerId, setCustomerId] = useState(props.customerId ?? "");
  const [serviceId, setServiceId] = useState(props.serviceId ?? "");
  const [startHour, setStartHour] = useState(props.window.start);
  const employee = store.employee(props.employeeId);
  const customer = store.customer(customerId);
  const service = store.service(serviceId);
  const ready = customer && service;
  return (
    <form
      className="mt-2 flex flex-wrap items-end gap-2 rounded-lg bg-surface p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        trigger(`Book ${customer.name} with ${employee?.name} at ${fmt.time(startHour)}`, undefined, {
          type: "assignJob",
          params: { employeeId: props.employeeId, customerId, serviceId, date: props.date, startHour },
        });
        props.onDone();
      }}
    >
      {!props.customerId && (
        <label className="flex flex-col gap-1 text-sm">
          Customer
          <select className={INPUT} value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
            <option value="">Choose…</option>
            {store.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {!props.serviceId && (
        <label className="flex flex-col gap-1 text-sm">
          Service
          <select className={INPUT} value={serviceId} onChange={(e) => setServiceId(e.target.value)} required>
            <option value="">Choose…</option>
            {store.services
              .filter((s) => s.active)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm">
        Start
        <select className={cx(INPUT, "num")} value={startHour} onChange={(e) => setStartHour(Number(e.target.value))}>
          {halfHours(props.window.start, props.window.end - (service?.minHours ?? 1) + 0.5).map((h) => (
            <option key={h} value={h}>
              {fmt.time(h)}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={!ready} className={cx(PRIMARY, "disabled:opacity-50")}>
        Book
      </button>
      <button type="button" onClick={props.onDone} className={SECONDARY}>
        Cancel
      </button>
    </form>
  );
}

export const StaffAvailability = defineComponent({
  name: "StaffAvailability",
  description:
    "Who is free on one day (YYYY-MM-DD) between two hours (24h numbers, 13.5 = 1:30 pm), computed live, with an Assign button on each free slot that books a job. staff: optional staff aliases to check (e.g. only the AC technician); service and customer: optional aliases (v3, c12) to pre-fill the booking.",
  props: z.object({
    date: z.string(),
    fromHour: z.number(),
    toHour: z.number(),
    staff: staffProp,
    service: z.string().optional(),
    customer: z.string().optional(),
  }),
  component: function StaffAvailabilityView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const [open, setOpen] = useState<string | null>(null);
    const result = freeWindows(store, props.date, props.fromHour, props.toHour, props.staff);
    if (!result) return <Problem text="Couldn't read that day, those hours or those staff." />;
    const serviceId = props.service ? resolveAlias(store, props.service) : null;
    const customerId = props.customer ? resolveAlias(store, props.customer) : null;
    const day = fmt.date(props.date, { weekday: "long", day: "numeric", month: "long" });
    if (result.closed) return <Problem text={`${day}: ${closedText(result.closed)}`} />;
    return (
      <section className={CARD} aria-label={`Free time on ${day}`}>
        <p className="border-b border-line px-4 py-3 font-medium">
          {day}
          <span className="num ms-2 text-sm font-normal text-muted">
            {fmt.time(props.fromHour)} – {fmt.time(props.toHour)}
          </span>
        </p>
        <ul className="divide-y divide-line">
          {result.rows.map(({ employee, windows }) => (
            <li key={employee.id} className="px-4 py-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
                <div className="w-32 shrink-0">
                  <p className="font-medium">{employee.name}</p>
                  {employee.role && <p className="text-sm text-muted">{employee.role}</p>}
                </div>
                {windows.length === 0 ? (
                  <p className="text-sm text-muted">Busy the whole time</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {windows.map((w) => {
                      const key = `${employee.id}-${w.start}`;
                      return (
                        <li key={key} className={cx("flex items-center gap-2 rounded-control py-1 ps-3 pe-1 text-sm ring-1 ring-inset", toneOf(store, employee.id))}>
                          <span className="num">{fmt.timeRange(w.start, w.end - w.start)}</span>
                          <button type="button" aria-expanded={open === key} onClick={() => setOpen(open === key ? null : key)} className={SECONDARY}>
                            Assign
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              {windows.map((w) =>
                open === `${employee.id}-${w.start}` ? (
                  <AssignForm
                    key={w.start}
                    employeeId={employee.id}
                    date={props.date}
                    window={w}
                    serviceId={serviceId}
                    customerId={customerId}
                    onDone={() => setOpen(null)}
                  />
                ) : null,
              )}
            </li>
          ))}
        </ul>
      </section>
    );
  },
});

const PAID_TEXT = { paid: "Paid", partial: "Part paid", unpaid: "Not paid" } as const;

function RescheduleForm({ job, onDone }: { job: Booking; onDone: () => void }) {
  const store = useStore();
  const fmt = useFmt();
  const trigger = useTriggerAction();
  const [date, setDate] = useState(job.date);
  const [startHour, setStartHour] = useState(job.startHour);
  const { dayStart, dayEnd } = store.settings;
  return (
    <form
      className="flex flex-wrap items-end gap-2 rounded-lg bg-surface p-3"
      onSubmit={(e) => {
        e.preventDefault();
        trigger(`Move ${store.customer(job.customerId)?.name}'s job to ${fmt.date(date)} ${fmt.time(startHour)}`, undefined, {
          type: "rescheduleJob",
          params: { bookingId: job.id, date, startHour },
        });
        onDone();
      }}
    >
      <label className="flex flex-col gap-1 text-sm">
        Day
        <input type="date" className={INPUT} value={date} min={today()} onChange={(e) => setDate(e.target.value)} required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Start
        <select className={cx(INPUT, "num")} value={startHour} onChange={(e) => setStartHour(Number(e.target.value))}>
          {halfHours(dayStart, dayEnd - job.hours + 0.5).map((h) => (
            <option key={h} value={h}>
              {fmt.time(h)}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className={PRIMARY}>
        Move
      </button>
      <button type="button" onClick={onDone} className={SECONDARY}>
        Cancel
      </button>
    </form>
  );
}

function JobDetails({ job, store, fmt }: { job: Booking; store: Store; fmt: Fmt }) {
  const staff = job.employeeIds.map((id) => store.employee(id)?.name).filter(Boolean).join(", ") || "Whole team";
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt className="text-muted">When</dt>
      <dd className="num">
        {fmt.date(job.date)} · {fmt.timeRange(job.startHour, job.hours)}
      </dd>
      <dt className="text-muted">Staff</dt>
      <dd>{staff}</dd>
      <dt className="text-muted">Price</dt>
      <dd className="num">
        {fmt.moneyText(job.price)}
        {job.status === "completed" && <span className="ms-2 text-muted">{PAID_TEXT[store.paymentState(job)]}</span>}
      </dd>
    </dl>
  );
}

export const JobCard = defineComponent({
  name: "JobCard",
  description:
    "One job, found live from the day (YYYY-MM-DD) plus a staff alias, a customer alias and/or an hour the job covers (24h number). Shows customer, service, time, staff, price and paid state, with Reschedule, Cancel and Mark done buttons. moveToDate / moveToHour: when the owner asked to move the job, the new day and/or start hour; the card then offers a one-tap Move button.",
  props: z.object({
    date: z.string(),
    staff: z.string().optional(),
    hour: z.number().optional(),
    customer: z.string().optional(),
    moveToDate: z.string().optional(),
    moveToHour: z.number().optional(),
  }),
  component: function JobCardView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const trigger = useTriggerAction();
    const [editing, setEditing] = useState(false);
    // Remember the job once found, so the card keeps showing it after it's moved or cancelled.
    const found = findJob(store, props);
    const [pinned, setPinned] = useState<string | null>(null);
    if (found && pinned === null) setPinned(found.id);
    const job = pinned ? store.bookings.find((b) => b.id === pinned) : found;
    if (!job) return <Problem text="Couldn't find exactly one job matching that." />;

    const name = store.customer(job.customerId)?.name ?? "—";
    const scheduled = job.status === "scheduled";
    const moveDate = props.moveToDate ?? job.date;
    const moveHour = props.moveToHour ?? job.startHour;
    const wantsMove = (props.moveToDate != null || props.moveToHour != null) && (moveDate !== job.date || moveHour !== job.startHour);
    const act = (message: string, type: string, params: Record<string, unknown>) => trigger(message, undefined, { type, params });

    return (
      <article className={cx(CARD, "flex flex-col gap-4 p-4 sm:p-5")}>
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-medium">{name}</p>
            <p className="text-sm text-muted">{store.service(job.serviceId)?.name}</p>
          </div>
          {!scheduled && (
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium">{job.status === "completed" ? "Done" : "Cancelled"}</span>
          )}
        </header>
        <JobDetails job={job} store={store} fmt={fmt} />
        {scheduled &&
          (editing ? (
            <RescheduleForm job={job} onDone={() => setEditing(false)} />
          ) : (
            <div className="flex flex-wrap gap-2">
              {wantsMove && (
                <button
                  type="button"
                  className={PRIMARY}
                  onClick={() => act(`Move ${name}'s job to ${fmt.date(moveDate)} ${fmt.time(moveHour)}`, "rescheduleJob", { bookingId: job.id, date: moveDate, startHour: moveHour })}
                >
                  Move to {fmt.date(moveDate)} {fmt.time(moveHour)}
                </button>
              )}
              <button type="button" className={SECONDARY} onClick={() => setEditing(true)}>
                Reschedule
              </button>
              {job.date <= today() && (
                <button type="button" className={SECONDARY} onClick={() => act(`Mark ${name}'s job done`, "completeJob", { bookingId: job.id })}>
                  Mark done
                </button>
              )}
              <button type="button" className={SECONDARY} onClick={() => act(`Cancel ${name}'s job`, "cancelJob", { bookingId: job.id })}>
                Cancel job
              </button>
            </div>
          ))}
      </article>
    );
  },
});

export const WeekStrip = defineComponent({
  name: "WeekStrip",
  description: "The week (Sunday first) holding a date (YYYY-MM-DD), with a live job count per day. Tapping a day asks what's on that day.",
  props: z.object({ date: z.string() }),
  component: function WeekStripView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const trigger = useTriggerAction();
    const week = weekCounts(store, props.date);
    if (!week) return <Problem text="Couldn't read that week." />;
    const now = today();
    return (
      <ul className="grid grid-cols-7 gap-1 sm:gap-2" aria-label="Jobs this week">
        {week.map((d) => {
          const long = fmt.date(d.date, { weekday: "long", day: "numeric", month: "long" });
          const question = `What's on ${long}?`;
          return (
            <li key={d.date}>
              <button
                type="button"
                onClick={() => trigger(question, undefined, { type: "ask", params: { question } })}
                aria-label={d.closed ? `${long}: closed` : `${long}: ${d.count} jobs`}
                className={cx(
                  "flex min-h-20 w-full flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 text-center hover:bg-fill",
                  d.date === now ? "border-navy" : "border-line",
                  d.closed ? "bg-surface text-muted" : "bg-white",
                )}
              >
                <span className="text-xs">{fmt.date(d.date, { weekday: "short" })}</span>
                <span className="num font-medium">{fmt.n(Number(d.date.slice(8)))}</span>
                <span className="num text-xs text-muted">{d.closed ? "Off" : d.count}</span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  },
});
