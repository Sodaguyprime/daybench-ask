"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { REPEATS, findClash, seriesDates, type Clash, type Repeat } from "@/lib/scheduling";
import { fromAmountInput, parseDate, toAmountInput, today } from "@/lib/format";
import { useFmt } from "@/lib/use-fmt";
import type { Booking, PaymentMethod } from "@/lib/types";
import { ContactLinks } from "./contact-links";
import { Money } from "./money";
import { Button, ConfirmDialog, Empty, Field, Input, Modal, PayBadge, Select, StatusBadge, Textarea, cx } from "./ui";

const START_TIMES = Array.from({ length: 35 }, (_, i) => 5 + i * 0.5); // 5:00 – 22:00
const METHODS: PaymentMethod[] = ["cash", "transfer", "card"];
const NEW = "__new";

/** Toggle chips for choosing who works a booking. */
export function EmployeePicker({ value, onChange, labelId }: { value: string[]; onChange: (ids: string[]) => void; labelId?: string }) {
  const store = useStore();
  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-2">
      {store.employees.map((e) => {
        const on = value.includes(e.id);
        return (
          <button
            key={e.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== e.id) : [...value, e.id])}
            className={cx(
              "min-h-11 rounded-full border px-3.5 text-sm font-medium",
              on ? "border-navy bg-navy text-white" : "border-line bg-white hover:bg-fill",
            )}
          >
            {e.name}
          </button>
        );
      })}
    </div>
  );
}

function useClashText() {
  const store = useStore();
  const f = useFmt();
  return (c: Clash) => {
    const vars = { name: store.customer(c.booking.customerId)?.name ?? "", time: f.timeRange(c.booking.startHour, c.booking.hours) };
    return c.employeeId ? f.t("bf.clashEmp", { ...vars, emp: store.employee(c.employeeId)?.name ?? "" }) : f.t("bf.clash", vars);
  };
}

export function NewBookingModal({ open, onClose, date, startHour, customerId }: { open: boolean; onClose: () => void; date?: string; startHour?: number; customerId?: string }) {
  const { t } = useFmt();
  // Remount on open so the form starts fresh with the clicked slot.
  return (
    <Modal open={open} onClose={onClose} title={t("common.newBooking")}>
      {open && <BookingForm key={`${date}-${startHour}-${customerId}`} onDone={onClose} date={date} startHour={startHour} customerId={customerId} />}
    </Modal>
  );
}

/** New booking, or with `booking` set, changes to an existing one. */
type FormProps = { onDone: () => void; date?: string; startHour?: number; customerId?: string; booking?: Booking };

function BookingForm(props: FormProps) {
  const store = useStore();
  const { t } = useFmt();
  // A brand-new business has no services yet, and a booking needs one for its price.
  if (!store.services.some((s) => s.active || s.id === props.booking?.serviceId)) {
    return (
      <Empty
        title={t("bf.noServices")}
        text={t("bf.noServicesText")}
        action={
          <Link href="/app/settings#services" onClick={props.onDone} className="inline-flex min-h-11 items-center rounded-lg bg-navy px-4 text-sm font-medium text-white hover:bg-navy-hover">
            {t("bf.goSettings")}
          </Link>
        }
      />
    );
  }
  return <BookingFields {...props} />;
}

function BookingFields({ onDone, date: initialDate, startHour, customerId: presetCustomer, booking }: FormProps) {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const services = store.services.filter((s) => s.active || s.id === booking?.serviceId);
  const customers = [...store.customers].sort((a, b) => a.name.localeCompare(b.name, f.locale));
  const staff = new Set(store.employees.map((e) => e.id));

  const [customerId, setCustomerId] = useState(booking?.customerId ?? presetCustomer ?? (customers.length === 0 ? NEW : ""));
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [serviceId, setServiceId] = useState(booking?.serviceId ?? services[0].id);
  const service = store.service(serviceId) ?? services[0];
  const [date, setDate] = useState(booking?.date ?? initialDate ?? today());
  const [start, setStart] = useState(booking?.startHour ?? startHour ?? Math.max(9, store.settings.dayStart));
  const [hours, setHours] = useState(booking?.hours ?? service.minHours);
  const [priceOverride, setPriceOverride] = useState<string | null>(booking ? toAmountInput(booking.price, f.currency) : null);
  const [notes, setNotes] = useState(booking?.notes ?? "");
  const [employeeIds, setEmployeeIds] = useState<string[]>(
    // Someone who has since left can't be picked again. A one-person team is picked for you.
    booking ? booking.employeeIds.filter((id) => staff.has(id)) : store.employees.length === 1 ? [store.employees[0].id] : [],
  );
  const [repeat, setRepeat] = useState<Repeat>("none");
  const [visits, setVisits] = useState(8);
  const clashText = useClashText();

  const autoPrice = service.pricing === "fixed" ? service.price : Math.round(service.price * hours);
  const price = priceOverride === null ? autoPrice : fromAmountInput(priceOverride);
  const visitsOf = seriesDates(date, repeat, visits).map((d) => ({
    date: d,
    clash: findClash(store.bookings, { date: d, startHour: start, hours, employeeIds }, booking?.id),
  }));
  const free = visitsOf.filter((v) => !v.clash).map((v) => v.date);
  const skipped = visitsOf.filter((v) => v.clash).map((v) => v.date);
  const series = repeat !== "none";
  const clash = series ? null : visitsOf[0].clash;
  const dayOff = !!date && (store.settings.daysOff.includes(date) || !store.settings.workingDays[parseDate(date).getDay()]);
  const isNew = customerId === NEW;
  const needTeam = store.employees.length > 0 && employeeIds.length === 0;
  const valid = !!date && free.length > 0 && !needTeam && hours > 0 && price > 0 && (isNew ? !!newName.trim() && !!newPhone.trim() : !!customerId);
  const short = (d: string) => f.date(d, { day: "numeric", month: "short" });
  const times = START_TIMES.includes(start) ? START_TIMES : [...START_TIMES, start].sort((a, b) => a - b);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    if (booking) {
      store.updateBooking(booking.id, { serviceId, date, startHour: start, hours, price, notes: notes.trim(), employeeIds });
      onDone();
      return;
    }
    const cid = isNew ? store.addCustomer({ name: newName.trim(), phone: newPhone.trim(), area: "", address: "", notes: "" }).id : customerId;
    const seriesId = series ? store.newSeriesId() : null;
    store.addBookings(free.map((d) => ({ customerId: cid, serviceId, date: d, startHour: start, hours, price, notes: notes.trim(), employeeIds, seriesId })));
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {booking ? (
        <p className="font-display text-lg font-semibold">{store.customer(booking.customerId)?.name}</p>
      ) : (
        <Field label={t("bf.customer")}>
          {(id) => (
            <Select id={id} value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
              <option value="" disabled>
                {t("bf.chooseCustomer")}
              </option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {(c.area || c.phone) && ` · ${c.area || c.phone}`}
                </option>
              ))}
              <option value={NEW}>{t("bf.newCustomer")}</option>
            </Select>
          )}
        </Field>
      )}
      {isNew && (
        <div className="grid gap-4 rounded-lg bg-navy-50 p-4 sm:grid-cols-2">
          <Field label={t("bf.name")}>{(id) => <Input id={id} value={newName} onChange={(e) => setNewName(e.target.value)} autoComplete="off" required />}</Field>
          <Field label={t("bf.phone")}>
            {(id) => <Input id={id} type="tel" dir="ltr" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} autoComplete="off" required />}
          </Field>
        </div>
      )}
      <Field label={t("bf.service")}>
        {(id) => (
          <Select
            id={id}
            value={serviceId}
            onChange={(e) => {
              const s = store.service(e.target.value)!;
              setServiceId(s.id);
              setHours(s.minHours);
              setPriceOverride(null);
            }}
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {f.moneyText(s.price)} {s.pricing === "hourly" ? t("bf.perHour") : t("bf.fixed")}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Field label={t("bf.date")}>{(id) => <Input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />}</Field>
        <Field label={t("bf.start")}>
          {(id) => (
            <Select id={id} value={start} onChange={(e) => setStart(Number(e.target.value))}>
              {times.map((h) => (
                <option key={h} value={h}>
                  {f.time(h)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("bf.hours")}>
          {(id) => (
            <Input
              id={id}
              type="number"
              inputMode="decimal"
              min={0.5}
              max={16}
              step={0.5}
              value={hours || ""}
              onChange={(e) => {
                setHours(Number(e.target.value) || 0);
                setPriceOverride(null);
              }}
              required
            />
          )}
        </Field>
      </div>
      {store.employees.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p id="bf-team" className="text-sm font-medium">
            {t("bf.team")}
          </p>
          <EmployeePicker value={employeeIds} onChange={setEmployeeIds} labelId="bf-team" />
          {needTeam && <p className="text-xs text-muted">{t("bf.teamHint")}</p>}
        </div>
      )}
      {!booking && (
        <div className="grid grid-cols-2 gap-4">
          <Field label={t("bf.repeat")}>
            {(id) => (
              <Select id={id} value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)}>
                {REPEATS.map((r) => (
                  <option key={r} value={r}>
                    {t(`rep.${r}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {series && (
            <Field label={t("bf.visits")}>
              {(id) => (
                <Input id={id} type="number" inputMode="numeric" min={2} max={52} value={visits} onChange={(e) => setVisits(Math.min(52, Math.max(2, Number(e.target.value) || 2)))} />
              )}
            </Field>
          )}
        </div>
      )}
      {(clash || (dayOff && !series)) && (
        <p role="alert" className="rounded-lg border border-ink px-3 py-2 text-sm">
          {clash ? clashText(clash) : t("bf.dayOff")}
        </p>
      )}
      {series && (
        <div role="status" className={cx("rounded-lg px-3 py-2 text-sm", free.length ? "bg-navy-50 text-navy" : "border border-ink")}>
          {free.length ? (
            <>
              <p>{t("bf.seriesOk", { n: free.length, date: f.date(free.at(-1)!, { day: "numeric", month: "long", year: "numeric" }) })}</p>
              {skipped.length > 0 && <p className="mt-1">{t("bf.seriesSkip", { dates: skipped.map(short).join(t("common.listComma")) })}</p>}
            </>
          ) : (
            t("bf.seriesNone")
          )}
        </div>
      )}
      <Field
        label={t(series ? "bf.priceEach" : "bf.price", { cur: f.currency })}
        hint={service.pricing === "hourly" ? t("bf.priceHourly", { n: hours }) : t("bf.priceFixed")}
      >
        {(id) => (
          <Input
            id={id}
            dir="ltr"
            className="num"
            inputMode="decimal"
            value={priceOverride ?? toAmountInput(autoPrice, f.currency)}
            onChange={(e) => setPriceOverride(e.target.value)}
          />
        )}
      </Field>
      <Field label={t("bf.notes")}>{(id) => <Textarea id={id} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("bf.notesPh")} />}</Field>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={!valid}>
          {t(booking ? "common.saveChanges" : "bf.save")}
        </Button>
      </div>
    </form>
  );
}

export function BookingDetail({ bookingId, onClose }: { bookingId: string | null; onClose: () => void }) {
  const store = useStore();
  const { t } = useFmt();
  const [editing, setEditing] = useState(false);
  // The booking can vanish while open (deleted here, or its customer deleted).
  const booking = bookingId ? store.bookings.find((x) => x.id === bookingId) : undefined;
  const close = () => {
    setEditing(false);
    onClose();
  };
  return (
    <Modal open={!!booking} onClose={close} title={t(editing ? "bd.editTitle" : "bd.title")} side>
      {booking &&
        (editing ? (
          <BookingForm key={`edit-${booking.id}`} booking={booking} onDone={() => setEditing(false)} />
        ) : (
          <BookingDetailBody key={booking.id} b={booking} onEdit={() => setEditing(true)} onClose={close} />
        ))}
    </Modal>
  );
}

type Ask = "cancel" | "cancelLater" | "delete" | { payment: string };

function BookingDetailBody({ b, onEdit, onClose }: { b: Booking; onEdit: () => void; onClose: () => void }) {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const c = store.customer(b.customerId);
  const s = store.service(b.serviceId);
  const paid = store.paidFor(b.id);
  const left = Math.max(0, b.price - paid);
  const payments = store.payments.filter((p) => p.bookingId === b.id);
  const [amount, setAmount] = useState(toAmountInput(left, f.currency));
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [team, setTeam] = useState<string[] | null>(null); // non-null while editing
  const [ask, setAsk] = useState<Ask | null>(null);
  const clashText = useClashText();
  const teamClash = team && findClash(store.bookings, { ...b, employeeIds: team }, b.id);
  const restoreClash = b.status === "cancelled" ? findClash(store.bookings, b, b.id) : null;
  const visits = b.seriesId ? store.bookings.filter((x) => x.seriesId === b.seriesId).sort((x, y) => x.date.localeCompare(y.date)) : [];
  const laterCount = visits.filter((x) => x.status === "scheduled" && x.date >= b.date).length;
  const crew = b.employeeIds.map((id) => store.employee(id)?.name).filter(Boolean);
  const longDate = f.date(b.date, { weekday: "long", day: "numeric", month: "long" });

  // A ready-to-send WhatsApp message that fits where the booking is at.
  const vars = { name: c?.name ?? "", business: store.settings.businessName, service: s?.name ?? "", date: longDate, time: f.time(b.startHour), amount: f.moneyText(left) };
  const message = b.status === "scheduled" ? t("wa.confirm", vars) : b.status === "completed" && left > 0 ? t("wa.remind", vars) : b.status === "completed" ? t("wa.thanks", vars) : "";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={b.status} />
          {b.status !== "cancelled" && <PayBadge state={store.paymentState(b)} />}
        </div>
        <p className="mt-3 font-display text-xl font-semibold">{c?.name}</p>
        <p className="text-sm text-muted">
          {s?.name} · {longDate} · {f.timeRange(b.startHour, b.hours)}
        </p>
        {c && <ContactLinks customer={c} message={message} className="mt-3" />}
        {b.notes && (
          <p className="mt-3 text-sm">
            <span className="text-muted">{t("bd.note")}:</span> <span dir="auto">{b.notes}</span>
          </p>
        )}
      </div>

      {store.employees.length > 0 && (
        <div className="rounded-xl border border-line p-4 text-sm">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 id="bd-team" className="font-semibold">
              {t("bd.team")}
            </h3>
            {team === null && b.status === "scheduled" && (
              <Button variant="ghost" className="min-h-11 px-2 text-navy" onClick={() => setTeam(b.employeeIds.filter((id) => store.employee(id)))}>
                {t("bd.changeTeam")}
              </Button>
            )}
          </div>
          {team === null ? (
            <p>{crew.join(t("common.listComma")) || <span className="text-muted">{t("bd.noTeam")}</span>}</p>
          ) : (
            <div className="flex flex-col gap-3">
              <EmployeePicker value={team} onChange={setTeam} labelId="bd-team" />
              {teamClash && (
                <p role="alert" className="rounded-lg border border-ink px-3 py-2">
                  {clashText(teamClash)}
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  className="min-h-11"
                  disabled={!!teamClash || team.length === 0}
                  onClick={() => {
                    store.setBookingEmployees(b.id, team);
                    setTeam(null);
                  }}
                >
                  {t("bd.saveTeam")}
                </Button>
                <Button variant="secondary" className="min-h-11" onClick={() => setTeam(null)}>
                  {t("common.cancel")}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {b.seriesId && <p className="text-sm text-muted">{t("bd.series", { i: visits.findIndex((x) => x.id === b.id) + 1, n: visits.length })}</p>}

      <dl className="grid grid-cols-3 gap-3 rounded-xl border border-line p-4 text-sm">
        <div>
          <dt className="text-muted">{t("bd.price")}</dt>
          <dd className="mt-1 font-semibold">
            <Money value={b.price} />
          </dd>
        </div>
        <div>
          <dt className="text-muted">{t("bd.paid")}</dt>
          <dd className="mt-1 font-semibold">
            <Money value={paid} />
          </dd>
        </div>
        <div>
          <dt className="text-muted">{t("bd.left")}</dt>
          <dd className="mt-1 font-semibold">
            <Money value={left} />
          </dd>
        </div>
      </dl>

      {payments.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">{t("bd.payments")}</h3>
          <ul className="divide-y divide-line rounded-xl border border-line text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center gap-2 py-1 ps-4 pe-1">
                <span className="flex-1">
                  {t(`method.${p.method}`)} <span className="text-muted">· {f.date(p.date)}</span>
                </span>
                <Money value={p.amount} className="font-medium" />
                <button
                  type="button"
                  onClick={() => setAsk({ payment: p.id })}
                  aria-label={t("bd.removePayment")}
                  title={t("bd.removePayment")}
                  className="grid size-11 place-items-center rounded-lg text-muted hover:bg-fill hover:text-ink"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {b.status !== "cancelled" && left > 0 && (
        <form
          className="flex flex-col gap-3 rounded-xl bg-surface p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const amt = fromAmountInput(amount);
            if (amt <= 0) return;
            store.addPayment({ bookingId: b.id, amount: amt, method, date: today() });
            setAmount(toAmountInput(Math.max(0, left - amt), f.currency));
          }}
        >
          <h3 className="text-sm font-semibold">{t("bd.record")}</h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("bd.amount", { cur: f.currency })}>
              {(id) => <Input id={id} dir="ltr" className="num" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />}
            </Field>
            <Field label={t("bd.method")}>
              {(id) => (
                <Select id={id} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {t(`method.${m}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
          <Button type="submit" disabled={fromAmountInput(amount) <= 0}>
            {t("bd.savePayment")}
          </Button>
          <p className="text-xs text-muted">{t("bd.splitHint")}</p>
        </form>
      )}

      {restoreClash && (
        <p role="alert" className="rounded-lg border border-ink px-3 py-2 text-sm">
          {clashText(restoreClash)}
        </p>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {b.status === "scheduled" && <Button onClick={() => store.setBookingStatus(b.id, "completed")}>{t("bd.markDone")}</Button>}
        {b.status !== "cancelled" && (
          <Button variant="secondary" onClick={onEdit}>
            <Pencil className="size-4" aria-hidden /> {t("common.edit")}
          </Button>
        )}
        {b.status === "scheduled" && (
          <Button variant="secondary" onClick={() => setAsk("cancel")}>
            {t("bd.cancelBooking")}
          </Button>
        )}
        {b.status === "scheduled" && b.seriesId && laterCount > 1 && (
          <Button variant="ghost" onClick={() => setAsk("cancelLater")}>
            {t("bd.cancelLater")}
          </Button>
        )}
        {b.status === "completed" && (
          <Button variant="secondary" onClick={() => store.setBookingStatus(b.id, "scheduled")}>
            {t("bd.reopen")}
          </Button>
        )}
        {b.status === "cancelled" && (
          <Button variant="secondary" disabled={!!restoreClash} onClick={() => store.setBookingStatus(b.id, "scheduled")}>
            {t("bd.restore")}
          </Button>
        )}
        <Button variant="ghost" className="ms-auto text-muted" onClick={() => setAsk("delete")}>
          <Trash2 className="size-4" aria-hidden /> {t("common.delete")}
        </Button>
      </div>

      <ConfirmDialog
        open={ask === "cancel"}
        onClose={() => setAsk(null)}
        onConfirm={() => store.setBookingStatus(b.id, "cancelled")}
        title={t("bd.cancelTitle")}
        text={t("bd.cancelText")}
        confirmLabel={t("bd.cancelBooking")}
      />
      <ConfirmDialog
        open={ask === "cancelLater"}
        onClose={() => setAsk(null)}
        onConfirm={() => store.cancelFromHere(b.id)}
        title={t("bd.cancelLater")}
        text={t("bd.cancelLaterText", { n: laterCount })}
        confirmLabel={t("bd.cancelVisits")}
      />
      <ConfirmDialog
        open={ask === "delete"}
        onClose={() => setAsk(null)}
        onConfirm={() => {
          onClose();
          store.removeBooking(b.id);
        }}
        title={t("bd.deleteTitle")}
        text={t("bd.deleteText")}
        confirmLabel={t("common.delete")}
      />
      <ConfirmDialog
        open={typeof ask === "object" && ask !== null}
        onClose={() => setAsk(null)}
        onConfirm={() => typeof ask === "object" && ask && store.removePayment(ask.payment)}
        title={t("bd.removePayment")}
        text={t("bd.removePaymentText")}
        confirmLabel={t("common.remove")}
      />
    </div>
  );
}
