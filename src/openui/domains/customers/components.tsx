"use client";

import { useState } from "react";
import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { CalendarPlus, ChevronRight, StickyNote } from "lucide-react";
import { z } from "zod/v4";
import { ContactLinks } from "@/components/contact-links";
import { EmployeePicker } from "@/components/booking-forms";
import { Button, Field, Input, Select, StatusBadge } from "@/components/ui";
import { addDays, today } from "@/lib/format";
import { findClash } from "@/lib/scheduling";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import { resolveAlias } from "../../context";
import { bookingPrice, customerHistory, customerList, customerRow, rebookDefaults, type CustomerSort } from "./queries";

const box = "rounded-xl border border-line bg-white";
const problem = "rounded-xl border border-line p-5 text-muted";

export const CustomerList = defineComponent({
  name: "CustomerList",
  description:
    "Customers with last visit, number of jobs and total paid, computed live. sort: spent (best customers) | lapsed (longest since last visit first) | recent | name. notSinceDays: only customers not seen in that many days and with nothing booked ahead ('who hasn't booked in 2 months' = 60); 0 = no filter. limit: how many to show. Tapping a row asks about that customer.",
  props: z.object({
    sort: z.enum(["spent", "lapsed", "recent", "name"]),
    notSinceDays: z.number().optional(),
    limit: z.number().optional(),
  }),
  component: function CustomerListView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const { t } = fmt;
    const trigger = useTriggerAction();
    const now = today();
    const rows = customerList(store, now, { sort: props.sort as CustomerSort, notSinceDays: props.notSinceDays, limit: props.limit });
    if (!rows) return <p className={problem}>{t("cust.badList")}</p>;
    if (rows.length === 0) return <p className={problem}>{t("cust.noneMatch")}</p>;
    return (
      <ul className={`divide-y divide-line ${box}`}>
        {rows.map((r) => {
          const q = t("cust.aboutQ", { name: r.name });
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => trigger(q, undefined, { type: "ask", params: { question: q } })}
                className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-start hover:bg-surface"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.name}</span>
                  <span className="block text-sm text-muted">
                    {r.lastVisit ? t("cust.lastVisit", { date: fmt.date(r.lastVisit) }) : t("cust.neverVisited")}
                    {" · "}
                    {t("cust.jobs", { n: r.jobs })}
                  </span>
                </span>
                <span className="num font-medium">{fmt.moneyText(r.spent)}</span>
                <ChevronRight className="size-5 shrink-0 text-muted rtl:-scale-x-100" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    );
  },
});

export const CustomerCard = defineComponent({
  name: "CustomerCard",
  description:
    "One customer in full: contact buttons (Call, WhatsApp, map), notes, jobs, total paid, last and next visit, recent history, and Rebook and Add note buttons. customer: alias from the context index (c12).",
  props: z.object({ customer: z.string() }),
  component: function CustomerCardView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const { t } = fmt;
    const [open, setOpen] = useState<"rebook" | "note" | null>(null);
    const id = resolveAlias(store, props.customer);
    const c = id ? store.customer(id) : undefined;
    const row = id ? customerRow(store, today(), id) : null;
    if (!c || !row) return <p className={problem}>{t("cust.unknown", { alias: props.customer })}</p>;
    const history = customerHistory(store, c.id).slice(0, 5);
    const facts: [string, string][] = [
      [t("cust.factJobs"), fmt.n(row.jobs)],
      [t("cust.factPaid"), fmt.moneyText(row.spent)],
      [t("cust.factLast"), row.lastVisit ? fmt.date(row.lastVisit) : "—"],
      [t("cust.factNext"), row.nextVisit ? fmt.date(row.nextVisit) : "—"],
    ];
    return (
      <div className={`${box} flex flex-col gap-4 p-5`}>
        <div>
          <p className="font-display text-lg font-semibold">{c.name}</p>
          {c.area && <p className="text-sm text-muted">{c.area}</p>}
        </div>
        <ContactLinks customer={c} />
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-surface px-3 py-2">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="num font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {history.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium text-muted">{t("cust.history")}</p>
            <ul className="divide-y divide-line text-sm">
              {history.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    {fmt.date(b.date)} · {store.service(b.serviceId)?.name}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="num">{fmt.moneyText(b.price)}</span>
                    <StatusBadge status={b.status} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setOpen(open === "rebook" ? null : "rebook")} aria-expanded={open === "rebook"}>
            <CalendarPlus className="size-4" aria-hidden /> {t("cust.rebook")}
          </Button>
          <Button variant="secondary" onClick={() => setOpen(open === "note" ? null : "note")} aria-expanded={open === "note"}>
            <StickyNote className="size-4" aria-hidden /> {t("cust.addNote")}
          </Button>
        </div>
        {open === "rebook" && <RebookForm customerId={c.id} onDone={() => setOpen(null)} />}
        {open === "note" && <NoteForm customerId={c.id} name={c.name} onDone={() => setOpen(null)} />}
      </div>
    );
  },
});

export const RebookSheet = defineComponent({
  name: "RebookSheet",
  description:
    "A form to book a customer again: service, date, time, length and staff, then Confirm. Starts from their last booking. customer: alias (c12). Optional suggestions: service (v3), date (YYYY-MM-DD), startHour (e.g. 14 or 9.5), staff (s4).",
  props: z.object({
    customer: z.string(),
    service: z.string().optional(),
    date: z.string().optional(),
    startHour: z.number().optional(),
    staff: z.string().optional(),
  }),
  component: function RebookSheetView({ props }) {
    const store = useStore();
    const { t } = useFmt();
    const id = resolveAlias(store, props.customer);
    const c = id ? store.customer(id) : undefined;
    if (!c) return <p className={problem}>{t("cust.unknown", { alias: props.customer })}</p>;
    const staff = props.staff ? resolveAlias(store, props.staff) : null;
    return (
      <div className={`${box} p-5`}>
        <p className="mb-3 font-medium">{t("cust.rebookTitle", { name: c.name })}</p>
        <RebookForm
          customerId={c.id}
          serviceId={props.service ? (resolveAlias(store, props.service) ?? undefined) : undefined}
          date={props.date}
          startHour={props.startHour}
          employeeIds={staff ? [staff] : undefined}
        />
      </div>
    );
  },
});

/** Service, date, time, length and staff for one new visit; Confirm fires rebookCustomer. */
function RebookForm(props: {
  customerId: string;
  serviceId?: string;
  date?: string;
  startHour?: number;
  employeeIds?: string[];
  onDone?: () => void;
}) {
  const store = useStore();
  const fmt = useFmt();
  const { t } = fmt;
  const trigger = useTriggerAction();
  const { dayStart, dayEnd } = store.settings;
  const services = store.services.filter((s) => s.active);
  const last = rebookDefaults(store, props.customerId);
  const now = today();
  const [serviceId, setServiceId] = useState(
    [props.serviceId, last?.serviceId].find((x) => x && services.some((s) => s.id === x)) ?? services[0]?.id ?? "",
  );
  const service = services.find((s) => s.id === serviceId);
  const [date, setDate] = useState(props.date && props.date >= now ? props.date : addDays(now, 1));
  const [start, setStart] = useState(props.startHour ?? dayStart + 1);
  const [hours, setHours] = useState(last && last.serviceId === serviceId ? last.hours : (service?.minHours ?? 1));
  const [employeeIds, setEmployeeIds] = useState(props.employeeIds ?? last?.employeeIds ?? []);
  const [sent, setSent] = useState(false);
  if (!service) return <p className="text-sm text-muted">{t("cust.noServices")}</p>;

  const name = store.customer(props.customerId)?.name ?? "";
  const clash = findClash(store.bookings, { date, startHour: start, hours, employeeIds });
  const clashName = clash ? (clash.employeeId ? store.employee(clash.employeeId)?.name : t("cust.team")) : null;
  const fits = start >= dayStart && start + hours <= dayEnd && date >= now && hours > 0;
  const times: number[] = [];
  for (let h = dayStart; h < dayEnd; h += 0.5) times.push(h);

  if (sent) return <p className="text-sm text-muted">{t("cust.booked", { name, date: fmt.date(date), time: fmt.time(start) })}</p>;

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!fits || clash) return;
        trigger(t("cust.rebookMsg", { name, date: fmt.date(date) }), undefined, {
          type: "rebookCustomer",
          params: { customerId: props.customerId, serviceId, date, startHour: start, hours, employeeIds },
        });
        setSent(true);
        props.onDone?.();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("cust.fService")}>
          {(fid) => (
            <Select
              id={fid}
              value={serviceId}
              onChange={(e) => {
                setServiceId(e.target.value);
                setHours(services.find((s) => s.id === e.target.value)?.minHours ?? 1);
              }}
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("cust.fDate")}>
          {(fid) => <Input id={fid} type="date" min={now} value={date} onChange={(e) => setDate(e.target.value)} />}
        </Field>
        <Field label={t("cust.fTime")}>
          {(fid) => (
            <Select id={fid} value={start} onChange={(e) => setStart(Number(e.target.value))}>
              {times.map((h) => (
                <option key={h} value={h}>
                  {fmt.time(h)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("cust.fHours")}>
          {(fid) => (
            <Input id={fid} type="number" min={0.5} max={12} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value))} />
          )}
        </Field>
      </div>
      <div>
        <p id={`rebook-staff-${props.customerId}`} className="mb-1.5 text-sm font-medium">
          {t("cust.fStaff")}
        </p>
        <EmployeePicker value={employeeIds} onChange={setEmployeeIds} labelId={`rebook-staff-${props.customerId}`} />
      </div>
      <p className="text-sm text-muted" role="status">
        {clashName
          ? t("cust.busy", { name: clashName })
          : !fits
            ? t("cust.outside")
            : t("cust.price", { price: fmt.moneyText(bookingPrice(service, hours)) })}
      </p>
      <div>
        <Button type="submit" disabled={!fits || !!clash}>
          {t("cust.confirm")}
        </Button>
      </div>
    </form>
  );
}

/** One line added to the customer's notes. */
function NoteForm({ customerId, name, onDone }: { customerId: string; name: string; onDone: () => void }) {
  const { t } = useFmt();
  const trigger = useTriggerAction();
  const [note, setNote] = useState("");
  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        if (!note.trim()) return;
        trigger(t("cust.noteMsg", { name }), undefined, { type: "addCustomerNote", params: { customerId, note: note.trim() } });
        onDone();
      }}
    >
      <Input
        aria-label={t("cust.addNote")}
        placeholder={t("cust.notePlaceholder")}
        value={note}
        maxLength={300}
        onChange={(e) => setNote(e.target.value)}
        className="flex-1"
      />
      <Button type="submit" disabled={!note.trim()}>
        {t("cust.save")}
      </Button>
    </form>
  );
}
