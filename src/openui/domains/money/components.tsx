"use client";

import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { useState } from "react";
import { z } from "zod/v4";
import { IncomeChart as Chart } from "@/components/income-chart";
import { whatsappLink } from "@/lib/contact";
import { fromAmountInput, today } from "@/lib/format";
import { EXPENSE_CATEGORIES } from "@/lib/money";
import { useStore } from "@/lib/store";
import type { PaymentMethod } from "@/lib/types";
import { useFmt } from "@/lib/use-fmt";
import { expenseBreakdown, incomeSeries, matchCategory, profitSummary, reminderText, unpaidJobs, type Owing } from "./queries";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
const CARD = "rounded-xl border border-line bg-white";
const PRIMARY = "min-h-11 rounded-lg bg-navy px-4 text-sm font-medium text-white hover:bg-navy-hover disabled:opacity-50";
const SECONDARY = "min-h-11 rounded-lg border border-line bg-white px-4 text-sm font-medium hover:bg-surface";
const INPUT = "min-h-11 rounded-lg border border-line bg-white px-3 text-sm";

function Problem({ text }: { text: string }) {
  return <p className={cx(CARD, "p-5 text-muted")}>{text}</p>;
}

const range = z.object({ from: z.string(), to: z.string() });

export const ProfitSummary = defineComponent({
  name: "ProfitSummary",
  description:
    "Income (payments received), expenses and profit between two dates (YYYY-MM-DD, inclusive), computed live, with completed jobs and progress against the target for that stretch. Use for 'how did <period> go' questions.",
  props: range,
  component: function ProfitSummaryView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const s = profitSummary(store, props.from, props.to);
    if (!s) return <Problem text="Couldn't read those dates." />;
    const ratio = s.target > 0 ? s.income / s.target : 0;
    const rows: [string, number][] = [
      ["Income", s.income],
      ["Expenses", s.expenses],
      ["Profit", s.profit],
    ];
    return (
      <section className={cx(CARD, "flex flex-col gap-4 p-4 sm:p-5")} aria-label="Profit summary">
        <p className="text-sm text-muted">
          {fmt.date(props.from)} – {fmt.date(props.to)} · {fmt.n(s.jobs)} jobs done
        </p>
        <dl className="grid gap-3 sm:grid-cols-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="num font-display text-2xl font-bold tracking-tight">{fmt.moneyText(value)}</dd>
            </div>
          ))}
        </dl>
        <div>
          <div className="flex justify-between text-sm">
            <span>Income against target</span>
            <span className="num">
              {fmt.percent(ratio)} of {fmt.moneyText(s.target)}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow={Math.round(ratio * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Income against target">
            <div className="h-full rounded-full bg-navy" style={{ width: `${Math.min(100, ratio * 100)}%` }} />
          </div>
        </div>
      </section>
    );
  },
});

export const IncomeChart = defineComponent({
  name: "IncomeChart",
  description:
    "Running income total for the week, month or year holding a date (YYYY-MM-DD), computed live, compared with the previous period up to the same point. period: week | month | year. Use today's date for 'this week/month/year'.",
  props: z.object({ period: z.enum(["week", "month", "year"]), date: z.string() }),
  component: function IncomeChartView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const s = incomeSeries(store, props.period, props.date, today());
    if (!s) return <Problem text="Couldn't chart that period." />;
    const diff = s.total - s.prevTotal;
    const ongoing = s.points.some((p) => p.value === null) || s.points.at(-1)?.key === today();
    return (
      <section className={cx(CARD, "p-4 sm:p-5")} aria-label="Income">
        <p className="text-sm text-muted">{ongoing ? "Income so far" : "Income"}</p>
        <p className="num font-display text-2xl font-bold tracking-tight">{fmt.moneyText(s.total)}</p>
        <p className="num mt-1 text-sm text-muted">
          {diff >= 0 ? `${fmt.moneyText(diff)} more` : `${fmt.moneyText(-diff)} less`} than the {props.period} before
          {ongoing && " at this point"}
        </p>
        <div className="mt-4">
          <Chart data={s.points} period={props.period} />
        </div>
      </section>
    );
  },
});

function LogExpenseForm({ category, onDone }: { category: string | null; onDone: () => void }) {
  const store = useStore();
  const fmt = useFmt();
  const trigger = useTriggerAction();
  const [cat, setCat] = useState(category ?? EXPENSE_CATEGORIES[0]);
  const [amountText, setAmountText] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const amount = fromAmountInput(amountText);
  return (
    <form
      className="flex flex-wrap items-end gap-2 rounded-lg bg-surface p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!(amount > 0)) return;
        trigger(`Log ${fmt.moneyText(amount)} for ${cat}`, undefined, { type: "logExpense", params: { category: cat, amount, date, note } });
        onDone();
      }}
    >
      <label className="flex flex-col gap-1 text-sm">
        Category
        <select className={INPUT} value={cat} onChange={(e) => setCat(e.target.value)}>
          {[...new Set([...EXPENSE_CATEGORIES, ...store.expenses.map((x) => x.category)])].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Amount
        <input className={cx(INPUT, "num w-28")} inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)} required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Date
        <input type="date" className={INPUT} value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Note
        <input className={INPUT} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <button type="submit" className={PRIMARY} disabled={!(amount > 0)}>
        Save
      </button>
      <button type="button" className={SECONDARY} onClick={onDone}>
        Cancel
      </button>
    </form>
  );
}

export const ExpenseBreakdown = defineComponent({
  name: "ExpenseBreakdown",
  description:
    "Spending per category between two dates (YYYY-MM-DD, inclusive), computed live, largest first, with a Log expense button. category: optional (Supplies, Fuel, Car, Phone, Equipment, Salary, Other) to also list that category's entries, for 'what did I spend on X' questions.",
  props: range.extend({ category: z.string().nullish() }),
  component: function ExpenseBreakdownView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const [logging, setLogging] = useState(false);
    const b = expenseBreakdown(store, props.from, props.to, props.category);
    if (!b) return <Problem text="Couldn't read those dates or that category." />;
    const focus = props.category == null ? null : matchCategory(store, props.category);
    const focusTotal = focus ? (b.categories.find((c) => c.category === focus)?.amount ?? 0) : null;
    return (
      <section className={cx(CARD, "flex flex-col gap-4 p-4 sm:p-5")} aria-label="Expenses">
        <div>
          <p className="text-sm text-muted">
            {focus ?? "All expenses"} · {fmt.date(props.from)} – {fmt.date(props.to)}
          </p>
          <p className="num font-display text-2xl font-bold tracking-tight">{fmt.moneyText(focusTotal ?? b.total)}</p>
        </div>
        {b.entries ? (
          b.entries.length === 0 ? (
            <p className="text-sm text-muted">Nothing spent on {focus} in that time.</p>
          ) : (
            <ul className="divide-y divide-line">
              {b.entries.map((e) => (
                <li key={e.id} className="flex justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate">
                    {fmt.date(e.date)}
                    {e.note && <span className="text-muted"> · {e.note}</span>}
                  </span>
                  <span className="num">{fmt.moneyText(e.amount)}</span>
                </li>
              ))}
            </ul>
          )
        ) : b.categories.length === 0 ? (
          <p className="text-sm text-muted">No expenses in that time.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {b.categories.map((c) => (
              <li key={c.category} className="text-sm">
                <div className="flex justify-between gap-3">
                  <span>{c.category}</span>
                  <span className="num">{fmt.moneyText(c.amount)}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface" aria-hidden>
                  <div className="h-full rounded-full bg-navy" style={{ width: `${(c.amount / b.total) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {logging ? (
          <LogExpenseForm category={focus} onDone={() => setLogging(false)} />
        ) : (
          <button type="button" className={cx(SECONDARY, "w-fit")} onClick={() => setLogging(true)}>
            Log expense
          </button>
        )}
      </section>
    );
  },
});

const METHODS: PaymentMethod[] = ["cash", "transfer", "card"];

/** Mark paid with a different amount or method. */
function PayForm({ row, onDone }: { row: Owing; onDone: () => void }) {
  const store = useStore();
  const fmt = useFmt();
  const trigger = useTriggerAction();
  const [amountText, setAmountText] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const amount = amountText.trim() ? fromAmountInput(amountText) : row.owed;
  const name = store.customer(row.booking.customerId)?.name ?? "—";
  const valid = amount > 0 && amount <= row.owed;
  return (
    <form
      className="mt-2 flex flex-wrap items-end gap-2 rounded-lg bg-surface p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        trigger(`Record ${fmt.moneyText(amount)} from ${name}`, undefined, { type: "markPaid", params: { bookingId: row.booking.id, amount, method } });
        onDone();
      }}
    >
      <label className="flex flex-col gap-1 text-sm">
        Amount
        <input className={cx(INPUT, "num w-28")} inputMode="decimal" placeholder={fmt.number(row.owed)} value={amountText} onChange={(e) => setAmountText(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Method
        <select className={INPUT} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {m[0].toUpperCase() + m.slice(1)}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className={PRIMARY} disabled={!valid}>
        Save
      </button>
      <button type="button" className={SECONDARY} onClick={onDone}>
        Cancel
      </button>
    </form>
  );
}

export const UnpaidList = defineComponent({
  name: "UnpaidList",
  description: "Completed jobs not fully paid yet, computed live, newest first, each with Mark paid (full, part, any method) and Send reminder (WhatsApp).",
  props: z.object({}),
  component: function UnpaidListView() {
    const store = useStore();
    const fmt = useFmt();
    const trigger = useTriggerAction();
    const [open, setOpen] = useState<string | null>(null);
    const owing = unpaidJobs(store);
    if (owing.length === 0) return <p className={cx(CARD, "p-5 text-muted")}>Everyone has paid.</p>;
    return (
      <ul className={cx(CARD, "divide-y divide-line")}>
        {owing.map((row) => {
          const b = row.booking;
          const customer = store.customer(b.customerId);
          const name = customer?.name ?? "—";
          const service = store.service(b.serviceId)?.name ?? "";
          const text = reminderText({ customer: name, amount: fmt.moneyText(row.owed), service, date: fmt.date(b.date), business: store.settings.businessName });
          const link = customer ? whatsappLink(customer.phone, store.settings.currency, text) : null;
          return (
            <li key={b.id} className="px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{name}</p>
                  <p className="text-sm text-muted">
                    {fmt.date(b.date)} · {service}
                    {row.paid > 0 && ` · ${fmt.moneyText(row.paid)} paid`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="num font-medium">{fmt.moneyText(row.owed)}</span>
                  <button type="button" className={PRIMARY} onClick={() => trigger(`Mark ${name} paid`, undefined, { type: "markPaid", params: { bookingId: b.id } })}>
                    Mark paid
                  </button>
                  <button type="button" className={SECONDARY} aria-expanded={open === b.id} onClick={() => setOpen(open === b.id ? null : b.id)}>
                    Other amount
                  </button>
                  {link && (
                    <button
                      type="button"
                      className={SECONDARY}
                      onClick={() => {
                        window.open(link, "_blank", "noopener");
                        trigger(`Send ${name} a reminder`, undefined, { type: "sendPaymentReminder", params: { bookingId: b.id } });
                      }}
                    >
                      Send reminder
                    </button>
                  )}
                </div>
              </div>
              {open === b.id && <PayForm row={row} onDone={() => setOpen(null)} />}
            </li>
          );
        })}
      </ul>
    );
  },
});
