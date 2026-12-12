"use client";

import { ChevronRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { useFmt } from "@/lib/use-fmt";
import { Money } from "./money";
import { PayBadge, StatusBadge } from "./ui";

/** One booking in a list. Inside a customer's own history, pass `ownHistory` to lead with the service instead of repeating their name. */
export function BookingRow({ id, onOpen, showDate, ownHistory }: { id: string; onOpen: (id: string) => void; showDate?: boolean; ownHistory?: boolean }) {
  const store = useStore();
  const f = useFmt();
  const b = store.bookings.find((x) => x.id === id)!;
  const c = store.customer(b.customerId);
  const s = store.service(b.serviceId);
  return (
    <li>
      <button type="button" onClick={() => onOpen(b.id)} className="flex w-full items-center gap-4 px-5 py-3.5 text-start hover:bg-surface">
        <div className="num w-24 shrink-0 text-sm">
          {showDate && <p className="font-medium">{f.date(b.date)}</p>}
          <p className={showDate ? "text-muted" : "font-medium"}>{f.time(b.startHour)}</p>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{ownHistory ? s?.name : c?.name}</p>
          <p className="truncate text-sm text-muted">
            {(ownHistory ? [f.t("common.hours", { n: b.hours })] : [s?.name, f.t("common.hours", { n: b.hours }), c?.area]).filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Money value={b.price} className="text-sm font-medium" />
          {b.status === "completed" ? <PayBadge state={store.paymentState(b)} /> : <StatusBadge status={b.status} />}
        </div>
        <ChevronRight className="size-4 text-muted rtl:rotate-180" aria-hidden />
      </button>
    </li>
  );
}
