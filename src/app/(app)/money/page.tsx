"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Target, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { addMonths, fromAmountInput, monthKey, today } from "@/lib/format";
import { monthTotals } from "@/lib/money";
import { EXPENSE_CATEGORIES } from "@/lib/money";
import { useFmt } from "@/lib/use-fmt";
import type { TKey } from "@/lib/i18n";
import type { Expense, PaymentMethod } from "@/lib/types";
import { Money } from "@/components/money";
import { Button, Card, CardHeader, ConfirmDialog, Empty, Field, Input, Modal, PageHeader, Select, Stat } from "@/components/ui";

const METHODS: PaymentMethod[] = ["cash", "transfer", "card"];
const catKey = (c: string) => `cat.${c}` as TKey;

export default function MoneyPage() {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const current = monthKey(today());
  const [month, setMonth] = useState(current);
  const [addOpen, setAddOpen] = useState(false);
  const [removing, setRemoving] = useState<Expense | null>(null);
  const m = monthTotals(store, month);
  const profit = m.income - m.expenses;
  const target = store.settings.monthlyTarget;

  // Last 6 months, for comparing in and out side by side
  const history = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5)).map((k) => ({ k, ...monthTotals(store, k) }));
  const max = Math.max(1, ...history.map((h) => Math.max(h.income, h.expenses)));

  const perCustomer = new Map<string, number>();
  for (const p of m.payments) {
    const b = store.bookings.find((x) => x.id === p.bookingId);
    if (b) perCustomer.set(b.customerId, (perCustomer.get(b.customerId) ?? 0) + p.amount);
  }
  const topCustomers = [...perCustomer.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  const expenses = store.expenses.filter((e) => e.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
  const byCategory = new Map<string, number>();
  for (const e of expenses) byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);

  return (
    <>
      <PageHeader
        title={t("nav.money")}
        subtitle={t("mo.subtitle")}
        action={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden /> {t("mo.addExpense")}
          </Button>
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <Button variant="secondary" className="px-3" aria-label={t("common.prevMonth")} onClick={() => setMonth(addMonths(month, -1))}>
          <ChevronLeft className="size-4 rtl:rotate-180" />
        </Button>
        <p className="min-w-40 text-center font-display font-semibold">{f.month(month)}</p>
        <Button variant="secondary" className="px-3" aria-label={t("common.nextMonth")} onClick={() => setMonth(addMonths(month, 1))} disabled={month >= current}>
          <ChevronRight className="size-4 rtl:rotate-180" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat emphasis label={t("home.moneyIn")} value={<Money value={m.income} short />} hint={t("mo.jobsHint", { n: m.jobs })} />
        <Stat label={t("home.moneyOut")} value={<Money value={m.expenses} short />} hint={t("mo.expensesHint", { n: expenses.length })} />
        <Stat label={t("home.profit")} value={<Money value={profit} short />} hint={profit < 0 ? t("mo.lossHint") : t("mo.profitHint")} />
        <Stat label={t("mo.owed")} value={<Money value={m.owedAll} short />} hint={t("mo.owedHint")} />
      </div>

      {target <= 0 ? (
        <Link href="/settings" className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-navy-300 bg-white p-5 text-sm hover:border-navy">
          <Target className="size-5 shrink-0 text-navy" aria-hidden />
          <span className="flex-1">
            <span className="block font-medium">{t("mo.noGoal")}</span>
            <span className="block text-muted">{t("mo.noGoalText")}</span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted rtl:rotate-180" aria-hidden />
        </Link>
      ) : (
      <Card className="mt-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <p className="font-medium">{t("mo.goal")}</p>
          <p className="text-muted">
            <Money value={m.income} /> / <Money value={target} />
          </p>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-navy-50">
          <div className="h-full rounded-full bg-navy" style={{ width: `${Math.min(100, (m.income / target) * 100)}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted">
          {m.income >= target ? (
            t("mo.goalReached")
          ) : (
            <>
              {t("mo.goalLeft")} <Money value={target - m.income} className="font-medium text-ink" />
            </>
          )}
        </p>
      </Card>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title={t("mo.last6")} action={<ChartLegend inLabel={t("mo.in")} outLabel={t("mo.out")} />} />
          <div className="flex h-56 items-end gap-3 px-5 pt-6 pb-2">
            {history.map((h) => (
              <div key={h.k} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-44 w-full items-end justify-center gap-0.5">
                  <div className="w-1/3 max-w-6 rounded-t bg-navy" style={{ height: `${(h.income / max) * 100}%` }} title={`${t("mo.in")}: ${f.moneyText(h.income)}`} />
                  <div className="w-1/3 max-w-6 rounded-t bg-ink/70" style={{ height: `${(h.expenses / max) * 100}%` }} title={`${t("mo.out")}: ${f.moneyText(h.expenses)}`} />
                  <span className="sr-only">
                    {f.month(h.k)}: {t("mo.in")} {f.moneyText(h.income)}, {t("mo.out")} {f.moneyText(h.expenses)}
                  </span>
                </div>
                <span className={h.k === month ? "text-xs font-semibold text-navy" : "text-xs text-muted"}>{f.month(h.k, { month: "short" })}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={t("mo.howPaid")} />
          <ul className="flex flex-col gap-4 p-5">
            {METHODS.map((k) => (
              <li key={k}>
                <div className="flex justify-between text-sm">
                  <span>{t(`method.${k}`)}</span>
                  <Money value={m.byMethod[k]} className="font-medium" />
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-navy-50">
                  <div className="h-full bg-navy" style={{ width: `${m.income ? (m.byMethod[k] / m.income) * 100 : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={t("mo.top")} />
          {topCustomers.length === 0 ? (
            <Empty title={t("mo.noPayments")} text={t("mo.noPaymentsText")} />
          ) : (
            <ol className="divide-y divide-line">
              {topCustomers.map(([cid, amt], i) => (
                <li key={cid} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <span className="num w-4 text-muted">{f.n(i + 1)}</span>
                  <span className="flex-1 truncate">{store.customer(cid)?.name}</span>
                  <Money value={amt} className="font-medium" />
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader title={t("mo.expenses")} />
          {expenses.length === 0 ? (
            <Empty title={t("mo.noExpenses")} text={t("mo.noExpensesText")} />
          ) : (
            <>
              <div className="flex flex-wrap gap-2 border-b border-line px-5 py-3">
                {[...byCategory.entries()].map(([cat, amt]) => (
                  <span key={cat} className="inline-flex items-baseline gap-1 rounded-full bg-navy-50 px-3 py-1 text-xs text-navy">
                    {t(catKey(cat))}: <Money value={amt} />
                  </span>
                ))}
              </div>
              <ul className="divide-y divide-line">
                {expenses.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 py-1.5 ps-5 pe-2 text-sm">
                    <span className="num w-16 shrink-0 text-muted">{f.date(e.date, { day: "numeric", month: "short" })}</span>
                    <span className="min-w-0 flex-1">
                      {t(catKey(e.category))}
                      {e.note && <span className="text-muted"> · {e.note}</span>}
                    </span>
                    <Money value={e.amount} className="font-medium" />
                    <button
                      type="button"
                      onClick={() => setRemoving(e)}
                      aria-label={t("mo.removeExpense")}
                      title={t("mo.removeExpense")}
                      className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface hover:text-ink"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={t("mo.addExpense")}>
        {addOpen && <ExpenseForm onDone={() => setAddOpen(false)} />}
      </Modal>
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && store.removeExpense(removing.id)}
        title={t("mo.removeExpense")}
        text={removing ? `${t(catKey(removing.category))} · ${f.moneyText(removing.amount)} · ${f.date(removing.date)}` : ""}
        confirmLabel={t("common.remove")}
      />
    </>
  );
}

function ChartLegend({ inLabel, outLabel }: { inLabel: string; outLabel: string }) {
  return (
    <div className="flex gap-4 text-xs text-muted">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-sm bg-navy" aria-hidden /> {inLabel}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-sm bg-ink/70" aria-hidden /> {outLabel}
      </span>
    </div>
  );
}

function ExpenseForm({ onDone }: { onDone: () => void }) {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const value = fromAmountInput(amount);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (value <= 0) return;
        store.addExpense({ category, amount: value, date, note: note.trim() });
        onDone();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("mo.category")}>
          {(id) => (
            <Select id={id} value={category} onChange={(e) => setCategory(e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(catKey(c))}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("mo.amount", { cur: f.currency })}>
          {(id) => <Input id={id} dir="ltr" className="num" inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} required />}
        </Field>
        <Field label={t("mo.date")}>{(id) => <Input id={id} type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />}</Field>
        <Field label={t("mo.note")}>{(id) => <Input id={id} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="secondary" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={value <= 0}>
          {t("mo.saveExpense")}
        </Button>
      </div>
    </form>
  );
}
