"use client";

import { useState } from "react";
import { Plus, TrendingDown, TrendingUp } from "lucide-react";
import { useStore } from "@/lib/store";
import { today } from "@/lib/format";
import { periodBuckets, rangeTotals, type Period } from "@/lib/money";
import { useFmt } from "@/lib/use-fmt";
import { BookingDetail, NewBookingModal } from "@/components/booking-forms";
import { ScheduleGlance } from "@/components/schedule-glance";
import { ExpiryAlert } from "@/components/expiry-alert";
import { IncomeChart } from "@/components/income-chart";
import { Money } from "@/components/money";
import { Button, Card, PageHeader, Stat, Tabs } from "@/components/ui";

export default function HomePage() {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const [period, setPeriod] = useState<Period>("month");
  const [newOpen, setNewOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const now = today();

  const range = periodBuckets(period, now);
  const totals = rangeTotals(store, range.start, range.end);
  const prev = rangeTotals(store, range.prevStart, range.prevEnd);
  const change = prev.income > 0 ? (totals.income - prev.income) / prev.income : null;
  const owed = store.bookings.reduce((s, b) => s + store.owedFor(b), 0);
  // Running total: the line climbs to the big number above it.
  const data = range.buckets.map((b) => ({
    key: b.key,
    value: b.future ? null : rangeTotals(store, range.start, b.end).income,
  }));
  const Trend = change !== null && change < 0 ? TrendingDown : TrendingUp;

  return (
    <>
      <PageHeader
        title={t("home.title")}
        subtitle={f.date(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        action={
          <Button onClick={() => setNewOpen(true)}>
            <Plus className="size-4" aria-hidden /> {t("common.newBooking")}
          </Button>
        }
      />

      <ExpiryAlert />
      <ScheduleGlance onOpen={setOpenId} />

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4 p-5 pb-2">
          <div>
            <p className="text-sm text-muted">{t("home.moneyIn")}</p>
            <p className="mt-1 font-display text-3xl font-bold tracking-tight md:text-4xl">
              <Money value={totals.income} short />
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
              {change === null ? (
                t("home.noPrev")
              ) : (
                <>
                  <span className="num inline-flex items-center gap-1 font-semibold text-ink">
                    <Trend className="size-4" aria-hidden />
                    <span className="sr-only">{t(change < 0 ? "home.down" : "home.up")}</span>
                    {f.percent(Math.abs(change))}
                  </span>
                  {t(`home.vs.${period}`)}
                </>
              )}
            </p>
          </div>
          <Tabs
            value={period}
            onChange={setPeriod}
            options={[
              { value: "week", label: t("period.week") },
              { value: "month", label: t("period.month") },
              { value: "year", label: t("period.year") },
            ]}
          />
        </div>
        <div className="px-2 pb-4 md:px-4">
          <IncomeChart key={period} data={data} period={period} />
        </div>
      </Card>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("home.moneyOut")} value={<Money value={totals.expenses} short />} />
        <Stat label={t("home.profit")} value={<Money value={totals.income - totals.expenses} short />} />
        <Stat label={t("home.jobsDone")} value={f.n(totals.jobs)} />
        <Stat label={t("mo.owed")} value={<Money value={owed} short />} href={owed > 0 ? "/bookings?show=unpaid" : undefined} />
      </div>

      <NewBookingModal open={newOpen} onClose={() => setNewOpen(false)} />
      <BookingDetail bookingId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
