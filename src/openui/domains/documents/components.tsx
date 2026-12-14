"use client";

import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { useState } from "react";
import { z } from "zod/v4";
import { whatsappLink } from "@/lib/contact";
import { addDays, today } from "@/lib/format";
import type { TKey } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import type { DocStatus } from "@/lib/types";
import { useFmt, type Fmt } from "@/lib/use-fmt";
import { docReminderText, documentGroups, staffSummary, type DocRow } from "./queries";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
const CARD = "rounded-xl border border-line bg-white";
const PRIMARY = "min-h-11 rounded-lg bg-navy px-4 text-sm font-medium text-white hover:bg-navy-hover disabled:opacity-50";
const SECONDARY = "min-h-11 rounded-lg border border-line bg-white px-4 text-sm font-medium hover:bg-fill";
const INPUT = "min-h-11 rounded-lg border border-line bg-white px-3 text-sm";

const STATUS_TEXT: Record<DocStatus, TKey> = { expired: "dst.expired", expiring: "dst.expiring", valid: "dst.valid" };
const STATUS_TONE: Record<DocStatus, string> = { expired: "bg-ink text-white", expiring: "bg-navy-50 text-navy", valid: "bg-surface text-ink" };

const docName = (fmt: Fmt, type: string) => fmt.t(`doc.${type}` as TKey);

function Problem({ text }: { text: string }) {
  return <p className={cx(CARD, "p-5 text-muted")}>{text}</p>;
}

function StatusTag({ status }: { status: DocStatus }) {
  const { t } = useFmt();
  return <span className={cx("rounded-full px-3 py-1 text-xs font-medium", STATUS_TONE[status])}>{t(STATUS_TEXT[status])}</span>;
}

/** One document with its expiry, plus Renewed (asks for the new date) and Remind (WhatsApp) when it needs attention. */
function DocItem({ row, showName }: { row: DocRow; showName: boolean }) {
  const store = useStore();
  const fmt = useFmt();
  const trigger = useTriggerAction();
  const [renewing, setRenewing] = useState(false);
  const [expiry, setExpiry] = useState(() => addDays(row.doc.expiry > today() ? row.doc.expiry : today(), 365));
  const name = docName(fmt, row.doc.type);
  const who = row.employee.name;
  const when = fmt.expiryWhen(row.doc.expiry, today());
  const text = docReminderText(store.settings.lang, {
    name: who,
    document: name,
    when: row.days < 0 ? fmt.t("gen.daysAgo", { n: -row.days }) : when,
    business: store.settings.businessName,
    expired: row.days < 0,
  });
  const link = whatsappLink(row.employee.phone, store.settings.currency, text);
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{showName ? `${who} · ${name}` : name}</p>
          <p className="num text-sm text-muted">
            {fmt.date(row.doc.expiry, { day: "numeric", month: "short", year: "numeric" })} · {when}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusTag status={row.status} />
          {row.status !== "valid" && !renewing && (
            <>
              <button type="button" className={SECONDARY} onClick={() => setRenewing(true)}>
                {fmt.t("gen.renewed")}
              </button>
              {link && (
                <button
                  type="button"
                  className={SECONDARY}
                  onClick={() => {
                    window.open(link, "_blank", "noopener");
                    trigger(fmt.t("gen.remindMsg", { name: who, document: name }), undefined, { type: "sendDocumentReminder", params: { documentId: row.doc.id } });
                  }}
                >
                  {fmt.t("gen.remind")}
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {renewing && (
        <form
          className="mt-2 flex flex-wrap items-end gap-2 rounded-lg bg-surface p-3"
          onSubmit={(e) => {
            e.preventDefault();
            trigger(fmt.t("gen.renewMsg", { name: who, document: name, date: fmt.date(expiry, { day: "numeric", month: "short", year: "numeric" }) }), undefined, { type: "markDocumentRenewed", params: { documentId: row.doc.id, expiry } });
            setRenewing(false);
          }}
        >
          <label className="flex flex-col gap-1 text-sm">
            {fmt.t("gen.newExpiry")}
            <input type="date" className={INPUT} value={expiry} min={addDays(today(), 1)} onChange={(e) => setExpiry(e.target.value)} required />
          </label>
          <button type="submit" className={PRIMARY}>
            {fmt.t("gen.save")}
          </button>
          <button type="button" className={SECONDARY} onClick={() => setRenewing(false)}>
            {fmt.t("common.cancel")}
          </button>
        </form>
      )}
    </li>
  );
}

const GROUPS: DocStatus[] = ["expired", "expiring", "valid"];

export const DocumentExpiryList = defineComponent({
  name: "DocumentExpiryList",
  description:
    "Staff documents (passport, visa, health card...) grouped into expired, expiring soon and valid, computed live, with Renewed and Remind buttons on the ones that need attention. staff: optional staff aliases to show only those people. includeValid: also list documents that are fine (leave out to show only problems).",
  props: z.object({ staff: z.array(z.string()).nullish(), includeValid: z.boolean().nullish() }),
  component: function DocumentExpiryListView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const g = documentGroups(store, today(), props.staff);
    if (!g) return <Problem text={fmt.t("gen.badStaff")} />;
    const shown = GROUPS.filter((s) => s !== "valid" || props.includeValid);
    if (shown.every((s) => g[s].length === 0)) return <p className={cx(CARD, "p-5 text-muted")}>{fmt.t("gen.allValid")}</p>;
    const single = (props.staff?.length ?? 0) === 1;
    return (
      <div className="flex flex-col gap-4">
        {shown.map((status) =>
          g[status].length === 0 ? null : (
            <section key={status} aria-label={fmt.t(STATUS_TEXT[status])}>
              <p className="mb-2 text-sm font-medium text-muted">{fmt.t(STATUS_TEXT[status])}</p>
              <ul className={cx(CARD, "divide-y divide-line")}>
                {g[status].map((row) => (
                  <DocItem key={row.doc.id} row={row} showName={!single} />
                ))}
              </ul>
            </section>
          ),
        )}
      </div>
    );
  },
});

export const StaffCard = defineComponent({
  name: "StaffCard",
  description: "One staff member (alias, e.g. s4), computed live: role, phone, every document with its status (Renewed and Remind on problems), and this week's jobs.",
  props: z.object({ staff: z.string() }),
  component: function StaffCardView({ props }) {
    const store = useStore();
    const fmt = useFmt();
    const s = staffSummary(store, props.staff ?? "", today());
    if (!s) return <Problem text={fmt.t("gen.badOneStaff")} />;
    return (
      <article className={cx(CARD, "flex flex-col gap-4 p-4 sm:p-5")}>
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-medium">{s.employee.name}</p>
            <p className="text-sm text-muted">
              {[s.employee.role, s.employee.phone].filter(Boolean).join(" · ")}
            </p>
          </div>
          {s.worst && <StatusTag status={s.worst} />}
        </header>
        <section aria-label={fmt.t("gen.documents")}>
          <p className="mb-2 text-sm font-medium text-muted">{fmt.t("gen.documents")}</p>
          {s.documents.length === 0 ? (
            <p className="text-sm text-muted">{fmt.t("gen.noDocs")}</p>
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {s.documents.map((row) => (
                <DocItem key={row.doc.id} row={row} showName={false} />
              ))}
            </ul>
          )}
        </section>
        <section aria-label={fmt.t("gen.weekJobsLabel")}>
          <p className="mb-2 text-sm font-medium text-muted">{fmt.t("gen.thisWeek")}</p>
          {s.weekJobs.length === 0 ? (
            <p className="text-sm text-muted">{fmt.t("gen.noJobsWeek")}</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {s.weekJobs.map((b) => (
                <li key={b.id} className="flex flex-wrap justify-between gap-2">
                  <span className="num">
                    {fmt.date(b.date)} · {fmt.timeRange(b.startHour, b.hours)}
                  </span>
                  <span className="truncate text-muted">{store.customer(b.customerId)?.name}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </article>
    );
  },
});
