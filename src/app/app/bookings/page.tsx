"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { today } from "@/lib/format";
import { useFmt } from "@/lib/use-fmt";
import { BookingDetail, NewBookingModal } from "@/components/booking-forms";
import { Money } from "@/components/money";
import { Button, Card, Empty, Input, PageHeader, PayBadge, StatusBadge, Tabs } from "@/components/ui";

const FILTERS = ["upcoming", "unpaid", "done", "cancelled"] as const;
type Filter = (typeof FILTERS)[number];
const PAGE = 50;

export default function BookingsPage() {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  // ?show=unpaid opens on that tab (used by Home).
  const wanted = useSearchParams().get("show") as Filter | null;
  const [filter, setFilter] = useState<Filter>(wanted && FILTERS.includes(wanted) ? wanted : "upcoming");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [newOpen, setNewOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const now = today();
  const needle = q.trim().toLowerCase();

  const rows = store.bookings
    .filter((b) => {
      // A job whose day has passed but was never marked done still needs dealing with, so it stays here.
      if (filter === "upcoming") return b.status === "scheduled";
      if (filter === "unpaid") return store.owedFor(b) > 0;
      if (filter === "done") return b.status === "completed";
      return b.status === "cancelled";
    })
    .filter((b) => {
      if (!needle) return true;
      const c = store.customer(b.customerId);
      return `${c?.name} ${c?.phone} ${c?.area} ${store.service(b.serviceId)?.name}`.toLowerCase().includes(needle);
    })
    .sort((a, b) => (filter === "upcoming" ? 1 : -1) * (a.date.localeCompare(b.date) || a.startHour - b.startHour));

  const unpaidCount = store.bookings.filter((b) => store.owedFor(b) > 0).length;
  const th = "px-5 py-3 font-medium";

  return (
    <>
      <PageHeader
        title={t("nav.bookings")}
        subtitle={t("bk.subtitle")}
        action={
          <Button onClick={() => setNewOpen(true)}>
            <Plus className="size-4" aria-hidden /> {t("common.newBooking")}
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setShown(PAGE);
          }}
          options={[
            { value: "upcoming", label: t("bk.upcoming") },
            { value: "unpaid", label: t("bk.unpaid", { n: unpaidCount }) },
            { value: "done", label: t("bk.done") },
            { value: "cancelled", label: t("bk.cancelled") },
          ]}
        />
        <div className="relative w-full sm:ms-auto sm:w-64">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" aria-label={t("bk.search")} placeholder={t("bk.search")} value={q} onChange={(e) => setQ(e.target.value)} className="ps-9" />
        </div>
      </div>

      <Card>
        {rows.length === 0 ? (
          store.bookings.length === 0 ? (
            <Empty
              title={t("bk.noneTitle")}
              text={t("bk.noneText")}
              action={
                <Button onClick={() => setNewOpen(true)}>
                  <Plus className="size-4" aria-hidden /> {t("common.newBooking")}
                </Button>
              }
            />
          ) : (
            <Empty title={t("bk.emptyTitle")} text={t("bk.emptyText")} />
          )
        ) : (
          <div className="overflow-x-auto rounded-card">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-start text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className={`${th} text-start`}>{t("bk.colDate")}</th>
                  <th className={`${th} text-start`}>{t("bk.colCustomer")}</th>
                  <th className={`${th} hidden text-start md:table-cell`}>{t("bk.colService")}</th>
                  <th className={`${th} text-end`}>{t("bk.colPrice")}</th>
                  <th className={`${th} hidden text-start sm:table-cell`}>{t("bk.colStatus")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.slice(0, shown).map((b) => {
                  const c = store.customer(b.customerId);
                  const owes = store.owedFor(b);
                  const overdue = b.status === "scheduled" && b.date < now;
                  return (
                    <tr key={b.id} onClick={() => setOpenId(b.id)} className="cursor-pointer hover:bg-fill">
                      <td className="num px-5 py-3 whitespace-nowrap">
                        <button type="button" className="text-start font-medium">
                          {f.date(b.date)}
                        </button>
                        <p className="text-muted">{f.timeRange(b.startHour, b.hours)}</p>
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium">{c?.name}</p>
                        <p className="text-muted">{c?.area}</p>
                      </td>
                      <td className="hidden px-5 py-3 md:table-cell">
                        {store.service(b.serviceId)?.name} · {t("common.hours", { n: b.hours })}
                      </td>
                      <td className="px-5 py-3 text-end whitespace-nowrap">
                        <Money value={b.price} />
                        {owes > 0 && (
                          <p className="text-xs text-muted">
                            {t("bk.owes")} <Money value={owes} />
                          </p>
                        )}
                      </td>
                      <td className="hidden px-5 py-3 sm:table-cell">
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge status={b.status} />
                          {b.status === "completed" && <PayBadge state={store.paymentState(b)} />}
                          {overdue && <span className="inline-flex rounded-full border border-dashed border-ink px-2.5 py-0.5 text-xs font-medium">{t("bk.notClosed")}</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length > shown && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted">
                <span>{t("bk.showing", { shown, n: rows.length })}</span>
                <Button variant="secondary" className="min-h-11" onClick={() => setShown(shown + PAGE)}>
                  {t("bk.showMore")}
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      <NewBookingModal open={newOpen} onClose={() => setNewOpen(false)} />
      <BookingDetail bookingId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
