"use client";

import { useState } from "react";
import { CalendarPlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import type { Customer } from "@/lib/types";
import { BookingDetail, NewBookingModal } from "@/components/booking-forms";
import { BookingRow } from "@/components/booking-row";
import { ContactLinks } from "@/components/contact-links";
import { Money } from "@/components/money";
import { Button, Card, ConfirmDialog, Empty, Field, Input, Modal, PageHeader, Textarea } from "@/components/ui";

export default function CustomersPage() {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const [q, setQ] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [bookFor, setBookFor] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);

  const rows = store.customers
    .map((c) => {
      const bs = store.bookings.filter((b) => b.customerId === c.id && b.status !== "cancelled");
      const paid = bs.reduce((s, b) => s + store.paidFor(b.id), 0);
      const owes = bs.reduce((s, b) => s + store.owedFor(b), 0);
      const last = bs.filter((b) => b.status === "completed").map((b) => b.date).sort().at(-1);
      return { c, jobs: bs.length, paid, owes, last };
    })
    .filter(({ c }) => `${c.name} ${c.phone} ${c.area}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => b.paid - a.paid || a.c.name.localeCompare(b.c.name, f.locale));

  const viewing = rows.find((r) => r.c.id === viewId) ?? null;
  const history = viewing ? store.bookings.filter((b) => b.customerId === viewing.c.id).sort((a, b) => b.date.localeCompare(a.date) || b.startHour - a.startHour) : [];
  const th = "px-5 py-3 font-medium";
  const closeView = () => {
    setViewId(null);
    setEditing(false);
  };

  return (
    <>
      <PageHeader
        title={t("nav.customers")}
        subtitle={t("cu.subtitle")}
        action={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden /> {t("cu.add")}
          </Button>
        }
      />
      {store.customers.length > 0 && (
        <div className="relative mb-4 sm:w-72">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" aria-label={t("cu.search")} placeholder={t("cu.search")} value={q} onChange={(e) => setQ(e.target.value)} className="ps-9" />
        </div>
      )}

      <Card>
        {store.customers.length === 0 ? (
          <Empty
            title={t("cu.noneTitle")}
            text={t("cu.noneText")}
            action={
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="size-4" aria-hidden /> {t("cu.add")}
              </Button>
            }
          />
        ) : rows.length === 0 ? (
          <Empty title={t("cu.emptyTitle")} text={t("cu.emptyText")} />
        ) : (
          <div className="overflow-x-auto rounded-card">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className={`${th} text-start`}>{t("cu.colCustomer")}</th>
                  <th className={`${th} hidden text-start md:table-cell`}>{t("cu.colPhone")}</th>
                  <th className={`${th} hidden text-end sm:table-cell`}>{t("cu.colJobs")}</th>
                  <th className={`${th} text-end`}>{t("cu.colPaid")}</th>
                  <th className={`${th} text-end`}>{t("cu.colOwes")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map(({ c, jobs, paid, owes }) => (
                  <tr key={c.id} onClick={() => setViewId(c.id)} className="cursor-pointer hover:bg-fill">
                    <td className="px-5 py-3">
                      <button type="button" className="text-start font-medium">
                        {c.name}
                      </button>
                      <p className="text-muted">{c.area || "—"}</p>
                    </td>
                    <td className="num hidden px-5 py-3 md:table-cell">
                      <span dir="ltr">{c.phone}</span>
                    </td>
                    <td className="num hidden px-5 py-3 text-end sm:table-cell">{f.n(jobs)}</td>
                    <td className="px-5 py-3 text-end font-medium whitespace-nowrap">
                      <Money value={paid} />
                    </td>
                    <td className="px-5 py-3 text-end whitespace-nowrap">
                      {owes > 0 ? <Money value={owes} className="font-semibold" /> : <span className="text-muted">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!viewing} onClose={closeView} title={t(editing ? "cu.edit" : "cu.detail")} side>
        {viewing &&
          (editing ? (
            <CustomerForm key={viewing.c.id} customer={viewing.c} onDone={() => setEditing(false)} />
          ) : (
            <div className="flex flex-col gap-5">
              <div>
                <p className="font-display text-xl font-semibold">{viewing.c.name}</p>
                <ContactLinks customer={viewing.c} className="mt-3" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setBookFor(viewing.c.id)}>
                  <CalendarPlus className="size-4" aria-hidden /> {t("common.newBooking")}
                </Button>
                <Button variant="secondary" onClick={() => setEditing(true)}>
                  <Pencil className="size-4" aria-hidden /> {t("common.edit")}
                </Button>
              </div>
              <dl className="grid grid-cols-3 gap-3 rounded-xl border border-line p-4 text-sm">
                <div>
                  <dt className="text-muted">{t("cu.colJobs")}</dt>
                  <dd className="num mt-1 font-semibold">{f.n(viewing.jobs)}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t("bd.paid")}</dt>
                  <dd className="mt-1 font-semibold">
                    <Money value={viewing.paid} />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t("cu.colOwes")}</dt>
                  <dd className="mt-1 font-semibold">
                    <Money value={viewing.owes} />
                  </dd>
                </div>
              </dl>
              {viewing.last && <p className="text-sm text-muted">{t("cu.lastJob", { date: f.date(viewing.last, { day: "numeric", month: "long", year: "numeric" }) })}</p>}
              <div>
                <h3 className="mb-2 text-sm font-semibold">{t("cu.history")}</h3>
                {history.length === 0 ? (
                  <p className="text-sm text-muted">{t("cu.noHistory")}</p>
                ) : (
                  <ul className="-mx-5 divide-y divide-line border-y border-line">
                    {history.map((b) => (
                      <BookingRow key={b.id} id={b.id} onOpen={setBookingId} showDate ownHistory />
                    ))}
                  </ul>
                )}
              </div>
              <Button variant="ghost" className="self-start text-muted" onClick={() => setDeleting(true)}>
                <Trash2 className="size-4" aria-hidden /> {t("cu.delete")}
              </Button>
            </div>
          ))}
      </Modal>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={t("cu.add")}>
        {addOpen && <CustomerForm onDone={() => setAddOpen(false)} />}
      </Modal>
      <ConfirmDialog
        open={deleting && !!viewing}
        onClose={() => setDeleting(false)}
        onConfirm={() => {
          if (!viewing) return;
          const { id } = viewing.c;
          closeView();
          store.removeCustomer(id);
        }}
        title={t("cu.deleteTitle", { name: viewing?.c.name ?? "" })}
        text={history.length > 0 ? t("cu.deleteTextBookings", { n: history.length }) : t("cu.deleteText")}
        confirmLabel={t("cu.delete")}
      />
      <NewBookingModal open={!!bookFor} onClose={() => setBookFor(null)} customerId={bookFor ?? undefined} />
      <BookingDetail bookingId={bookingId} onClose={() => setBookingId(null)} />
    </>
  );
}

/** Add a customer, or with `customer` set, change one. */
function CustomerForm({ customer, onDone }: { customer?: Customer; onDone: () => void }) {
  const store = useStore();
  const { t } = useFmt();
  const [v, setV] = useState({
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    area: customer?.area ?? "",
    address: customer?.address ?? "",
    notes: customer?.notes ?? "",
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.name.trim() || !v.phone.trim()) return;
        const clean = { name: v.name.trim(), phone: v.phone.trim(), area: v.area.trim(), address: v.address.trim(), notes: v.notes.trim() };
        if (customer) store.updateCustomer(customer.id, clean);
        else store.addCustomer(clean);
        onDone();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("bf.name")}>{(id) => <Input id={id} value={v.name} onChange={set("name")} autoComplete="off" required />}</Field>
        <Field label={t("bf.phone")}>{(id) => <Input id={id} type="tel" dir="ltr" value={v.phone} onChange={set("phone")} autoComplete="off" required />}</Field>
        <Field label={t("cu.area")}>{(id) => <Input id={id} value={v.area} onChange={set("area")} />}</Field>
        <Field label={t("cu.address")}>{(id) => <Input id={id} value={v.address} onChange={set("address")} placeholder={t("cu.addressPh")} />}</Field>
      </div>
      <Field label={t("cu.notes")} hint={t("cu.notesHint")}>
        {(id) => <Textarea id={id} value={v.notes} onChange={set("notes")} />}
      </Field>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button type="submit">{t(customer ? "common.saveChanges" : "cu.save")}</Button>
      </div>
    </form>
  );
}
