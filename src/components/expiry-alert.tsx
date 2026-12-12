"use client";

import Link from "next/link";
import { ChevronRight, TriangleAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import { today } from "@/lib/format";
import { docStatus, flaggedDocuments } from "@/lib/documents";
import { Card, DocBadge } from "./ui";

const SHOW = 3;

/** Home-page nudge for staff documents that are expired or about to expire. */
export function ExpiryAlert() {
  const store = useStore();
  const f = useFmt();
  const { t } = f;
  const now = today();
  const warn = store.settings.docWarnDays;
  const flagged = flaggedDocuments(store.documents, now, warn);
  if (flagged.length === 0) return null;

  return (
    <Card className="mb-3 border-ink">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold">
          <TriangleAlert className="size-5" aria-hidden /> {t("home.docs", { n: flagged.length })}
        </h2>
        <Link href="/team" className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-medium text-navy hover:bg-surface">
          {t("home.openTeam")} <ChevronRight className="size-4 rtl:rotate-180" aria-hidden />
        </Link>
      </div>
      <ul className="divide-y divide-line text-sm">
        {flagged.slice(0, SHOW).map((d) => (
          <li key={d.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
            <span className="min-w-0">
              <span className="font-medium">{store.employee(d.employeeId)?.name}</span>
              <span className="text-muted">
                {" "}
                · {t(`doc.${d.type}`)}, {f.expiryWhen(d.expiry, now)}
              </span>
            </span>
            <DocBadge status={docStatus(d.expiry, now, warn)} />
          </li>
        ))}
      </ul>
      {flagged.length > SHOW && <p className="border-t border-line px-5 py-2 text-xs text-muted">{t("home.moreDocs", { n: flagged.length - SHOW })}</p>}
    </Card>
  );
}
